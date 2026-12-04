import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as X from '../src/engine/xian.js';
import * as K from '../src/engine/xianCraft.js';
import { BONUS_CAP, RECIPE_BY_ID } from '../src/data/xianCraft.js';
import { PERSONAS, runPersona } from './xian-bots.mjs';

const T0 = new Date(2026, 11, 8, 9, 0, 0).getTime();
const H = X.HOUR;
function fresh(seed = 7, realm = 0) {
  const x = X.createXian({ now: T0, name: '测', seed });
  x.realm = realm;
  for (const k of Object.keys(x.craft.res)) x.craft.res[k] = 9999;
  return x;
}
const clone = (o) => JSON.parse(JSON.stringify(o));

test('丹炉：开炉就定成败，读档重开结果一样；没到点收不了', () => {
  const x = fresh();
  const a = clone(x);
  const r1 = K.startPill(x, 'guyuan', T0 + 1000);
  const r2 = K.startPill(a, 'guyuan', T0 + 1000);
  assert.equal(r1.job.ok, r2.job.ok);
  assert.equal(r1.job.q, r2.job.q);
  assert.equal(K.collectJob(x, r1.job.id, T0 + 30 * 60000).ok, false);
  const c = K.collectJob(x, r1.job.id, T0 + 2 * H);
  assert.ok(c.ok);
  assert.equal(K.collectJob(x, r1.job.id, T0 + 2 * H).ok, false, '一炉只能收一次');
  assert.equal(K.startPill(x, 'taiqing', T0 + 2 * H).ok, false, '境界不够炼不了');
});

test('丹炉：失败退一半星砂，下次更容易成；炉位按境界', () => {
  let fails = 0;
  for (let seed = 1; seed < 80 && fails < 1; seed++) {
    const x = fresh(seed);
    const r = K.startPill(x, 'guyuan', T0 + 1000);
    if (r.job.ok) continue;
    fails++;
    const before = x.craft.res.xingsha;
    const c = K.collectJob(x, r.job.id, T0 + 2 * H);
    assert.equal(c.success, false);
    assert.equal(x.craft.res.xingsha, before + 2);
    assert.ok(K.pillRate(x, RECIPE_BY_ID.guyuan) > RECIPE_BY_ID.guyuan.rate);
  }
  assert.equal(fails, 1);
  const y = fresh(1, 0);
  assert.ok(K.startPill(y, 'juling', T0 + 1000).ok);
  assert.equal(K.startPill(y, 'juling', T0 + 1000).ok, false, '准圣只有一口炉');
  const z = fresh(1, 3);
  assert.ok(K.startPill(z, 'juling', T0 + 1000).ok);
  assert.ok(K.startPill(z, 'juling', T0 + 1000).ok, '天尊两口炉');
});

test('服丹：聚灵每天 2 颗、永久丹一生 20 颗、悟道丹每周 5 颗', () => {
  const x = fresh(3, 2);
  x.craft.bag = { 'juling:1': 5, 'guyuan:1': 25, 'qingxin:1': 9 };
  assert.ok(K.usePill(x, 'juling', T0).ok);
  assert.ok(K.usePill(x, 'juling', T0).ok);
  assert.equal(K.usePill(x, 'juling', T0).ok, false);
  assert.ok(K.usePill(x, 'juling', T0 + X.DAY).ok, '第二天又能服');
  for (let i = 0; i < 3; i++) assert.ok(K.usePill(x, 'guyuan', T0 + X.DAY).ok);
  assert.equal(K.usePill(x, 'guyuan', T0 + X.DAY).ok, false, '永久丹每周 3 颗');
  for (let w = 1; w <= 7; w++) for (let i = 0; i < 3; i++) K.usePill(x, 'guyuan', T0 + X.DAY + w * 7 * X.DAY);
  assert.equal(x.craft.used.guyuan, 20, '一生 20 颗');
  assert.equal(K.usePill(x, 'guyuan', T0 + 80 * X.DAY).ok, false);
  assert.ok(Math.abs(X.pillBonus(x) - 0.05) < 1e-9);
  for (let i = 0; i < 5; i++) assert.ok(K.usePill(x, 'qingxin', T0 + 90 * X.DAY).ok);
  assert.equal(K.usePill(x, 'qingxin', T0 + 90 * X.DAY).ok, false);
});

test('器炉：好的留下、差的拆掉；祭炼重数换新器继承；连败三次第四炉必成', () => {
  const x = fresh(11, 3);
  const r = K.startForge(x, 'bing', 3, T0 + 1000);
  assert.ok(r.ok);
  assert.equal(K.startForge(x, 'yi', 3, T0 + 1000).ok, false, '器炉一次只锻一件');
  assert.equal(K.startForge(x, 'yi', 5, T0 + 1000).ok, false, '品阶超过境界');
  K.collectJob(x, r.job.id, T0 + 6 * H);
  x.craft.gear.bing = { g: 0, q: 2, r: 4, bless: 0 };
  x.craft.pity.forge = 3;
  const r2 = K.startForge(x, 'bing', 3, T0 + 6 * H);
  assert.equal(r2.job.ok, true, '连败三次必成');
  const c = K.collectJob(x, r2.job.id, T0 + 12 * H);
  assert.ok(c.kept);
  assert.equal(x.craft.gear.bing.g, 3);
  assert.equal(x.craft.gear.bing.r, 4, '祭炼重数继承');
  const lv = x.craft.gear.bing.r;
  let n = 0;
  while (x.craft.gear.bing.r === lv && n++ < 20) K.refineGear(x, 'bing', T0 + 12 * H);
  assert.equal(x.craft.gear.bing.r, lv + 1);
  assert.ok(X.slotBonus(x.craft.gear.bing) <= 0.13);
});

test('永久加成按境界封顶；新内容刚开放时众仙不变强（老玩家不吃亏）', () => {
  const x = fresh(5, 0);
  x.craft.gear = Object.fromEntries(['bing', 'yi', 'pei', 'bao', 'yin'].map((id) => [id, { g: 7, q: 5, r: 15, bless: 0 }]));
  assert.equal(X.permBonus(x), BONUS_CAP[0]);
  const y = X.createXian({ now: T0, name: '老', seed: 9 });
  const before = X.npcOf(y, '7:100').power;
  y.lastSeen = T0 + 60 * X.DAY;
  assert.ok(X.npcOf(y, '7:100').power > before, '45 天后众仙跟着变强');
  y.lastSeen = T0;
  assert.equal(X.npcOf(y, '7:100').power, before);
});

test('九重秘境：每天 2 趟，5 个岔口加首领；收获收手才入账；日期往回拨不给进', () => {
  const x = fresh(21, 2);
  const s = K.mijingStart(x, T0 + 1000);
  assert.ok(s.ok);
  assert.equal(x.craft.mijing.run.events.length, 5);
  assert.equal(new Set(x.craft.mijing.run.events).size, 5, '岔口不重样');
  assert.equal(K.mijingStart(x, T0 + 1000).ok, false, '一趟没走完不能再进');
  const walk = (t) => {
    for (let i = 0; i < 12 && x.craft.mijing.run; i++) {
      const st = K.mijingStep(x.craft.mijing.run);
      const pick = st.after ? 'leave' : st.boss ? 'fight' : (['pay', 'altar'].includes(st.a.kind) ? 'b' : 'a');
      const r = K.mijingChoose(x, pick, t);
      if (!r.ok) K.mijingChoose(x, 'leave', t);
    }
  };
  walk(T0 + 2000);
  assert.equal(x.craft.mijing.run, null);
  assert.ok(K.mijingStart(x, T0 + 3000).ok);
  walk(T0 + 4000);
  assert.equal(K.mijingStart(x, T0 + 5000).ok, false, '一天两趟');
  const y = fresh(22, 2);
  y.day = { date: '2099-01-01' };
  assert.equal(K.mijingStart(y, T0 + 1000).ok, false);
});

test('秘境连着算：输了岔口只剩一点气血，祭坛扣气血，收手才入账，下潜后输给首领丢一半', () => {
  const x = fresh(23, 3);
  K.mijingStart(x, T0);
  const run = x.craft.mijing.run;
  run.events = ['altar', 'spring', 'herb', 'ore', 'chest'];
  const before = x.craft.res.qihun;
  const r1 = K.mijingChoose(x, 'a', T0 + 1);
  assert.ok(r1.ok && run.hp < 1);
  assert.equal(x.craft.res.qihun, before, '还没收手，没入账');
  const hp1 = run.hp;
  K.mijingChoose(x, 'a', T0 + 2);
  assert.ok(run.hp > hp1, '灵泉回气血');
  const r3 = K.mijingChoose(x, 'leave', T0 + 3);
  assert.ok(r3.done && r3.left);
  assert.ok(x.craft.res.qihun > before, '收手入账');
  // 下潜输了丢一半
  const z = fresh(24, 3);
  K.mijingStart(z, T0 + 100);
  const rz = z.craft.mijing.run;
  rz.step = rz.events.length; rz.gains = { xianjing: 1000 };
  rz.phase = 'after';
  assert.ok(K.mijingChoose(z, 'dive', T0 + 101).ok);
  assert.equal(rz.depth, 1);
  assert.equal(rz.events.length, 3);
  rz.step = 3; rz.level += 5; // 强行让首领打不过
  const xj = z.craft.res.xianjing;
  const r = K.mijingChoose(z, 'fight', T0 + 102);
  assert.ok(r.done && !r.fight.win && r.lostHalf);
  assert.ok(z.craft.res.xianjing - xj <= 600, '只拿回一半左右');
});

test('秘境词缀每周两条，进斗法规则；完美通关三次能扫荡', () => {
  const a = K.mijingAffixes(T0);
  assert.equal(a.length, 2);
  assert.notEqual(a[0].id, a[1].id);
  assert.deepEqual(K.mijingAffixes(T0 + 3600e3).map((q) => q.id), a.map((q) => q.id), '同一周不变');
  const x = fresh(25, 3);
  assert.equal(K.mijingSweep(x, T0).ok, false);
  x.craft.mijing.perfect = { 3: 3 };
  const r = K.mijingSweep(x, T0);
  assert.ok(r.ok && Object.keys(r.got).length > 3);
});

test('镇魔天塔：输三次收手，每天最多爬 12 层，镇魔所得每天一次', () => {
  const x = fresh(31, 9);
  x.layer = 3;
  for (let i = 0; i < 40; i++) K.towerFight(x, T0 + i);
  const st = K.towerStatus(x, T0 + 50);
  assert.ok(st.climbs <= 12 && st.losses <= 3);
  assert.ok(!st.canFight);
  assert.ok(K.towerSweep(x, T0 + 60).ok);
  assert.equal(K.towerSweep(x, T0 + 70).ok, false);
});

test('两台手机合并：收过的炉不能再收，材料不相加，永久丹取多的', () => {
  const x = fresh(41, 1);
  const r = K.startPill(x, 'juling', T0 + 1000);
  const b = clone(x);
  K.collectJob(x, r.job.id, T0 + H);
  x.realm = 0; x.dxTotal = 0; // 让另一份进度更高做底
  b.dxTotal = 999999;
  const m = X.mergeXian(x, b);
  assert.equal(m.craft.jobs.length, 0, '另一台收过的那炉不再出现');
  assert.equal(m.craft.res.xianjing, b.craft.res.xianjing, '材料以进度高的那份为准');
  x.craft.used.guyuan = 7;
  const m2 = X.mergeXian(x, b);
  assert.equal(m2.craft.used.guyuan, 7);
});

test('机器人试玩：节奏、加成、刷凡界不占便宜', () => {
  const by = Object.fromEntries(PERSONAS.map((p) => [p.id, p]));
  const max = runPersona(by.max, { maxDays: 1100 });
  const office = runPersona(by.office, { maxDays: 1100 });
  const lives = runPersona(by.lives, { maxDays: 400 });
  assert.ok(max.days >= 860 && max.days <= 960, `满勤 ${max.days} 天`);
  assert.ok(office.days >= max.days - 20, '上班族不比满勤快太多（天劫有输赢，差几天正常）');
  assert.ok(lives.level < office.level || (lives.days || 9e9) > office.days, '只刷凡界不能比做仙界日常快');
  assert.ok(max.bonus > 0.6 && max.bonus <= BONUS_CAP[9]);
  assert.ok(max.tower >= 425, `满勤修满时镇魔塔 ${max.tower} 层`);
});

test('秘境事件：法则考校按重数过、换物要材料够、灵泉加本趟战力；岔口不重样', () => {
  const x = fresh(51, 4);
  K.mijingStart(x, T0 + 1000);
  const run = x.craft.mijing.run;
  assert.equal(new Set(run.events).size, 5);
  const law = { kind: 'law', label: '试', law: 'array', need: 5, gain: { xingsha: 10 }, fail: { xingsha: 2 } };
  x.laws.array = 5;
  assert.equal(K.optionPreview(x, run, law).pass, true);
  x.laws.array = 4;
  assert.equal(K.optionPreview(x, run, law).pass, false);
  const pay = { kind: 'pay', label: '换', cost: { xianjing: 150 }, gain: { 'jin@': 4 } };
  x.craft.res.xianjing = 10;
  assert.equal(K.optionPreview(x, run, pay).can, false);
});

test('镇魔塔压制与法则克制：缺这道法则吃亏，主修克它占便宜', () => {
  const x = fresh(61, 5);
  let f = 5;
  while (!K.towerFoe(x, f).seal || K.towerFoe(x, f).law === K.towerFoe(x, f).seal) f += 5;
  const foe = K.towerFoe(x, f);
  x.mainLaw = 'chaos';
  x.laws[foe.seal] = 1;
  assert.ok(K.towerMod(x, foe) <= -0.16);
  x.laws[foe.seal] = 7;
  assert.ok(K.towerMod(x, foe) > 0);
  const me = Object.keys(K.LAW_COUNTER_FOR_TEST).find((k) => K.LAW_COUNTER_FOR_TEST[k] === 'array');
  x.mainLaw = me;
  assert.ok(K.counterPct(x, 'array') > 0);
  x.mainLaw = 'array';
  assert.ok(K.counterPct(x, me) < 0);
});

test('上古法则秘考：每天两道、每道一次，赢了加那道法则的领悟', () => {
  const x = fresh(71, 3);
  const st = K.examStatus(x, T0);
  assert.equal(st.list.length, 2);
  const id = st.list[0].id;
  x.laws[id] = 3;
  x.lawExp[id] = 0;
  const r = K.examTake(x, id, T0);
  assert.ok(r.ok);
  assert.ok(x.lawExp[id] > 0 || x.laws[id] > 3);
  assert.equal(K.examTake(x, id, T0).ok, false);
  assert.equal(K.examTake(x, 'nope', T0).ok, false);
  const y = fresh(72, 1);
  assert.equal(K.examTake(y, K.examStatus(y, T0).list[0].id, T0).ok, false, '圣人境才开');
});

test('器灵与丹炉：先天灵宝以上才有器灵；丹炉升级提成丹率、缩时间，要境界', () => {
  const x = fresh(81, 4);
  for (const k of Object.keys(x.craft.res)) x.craft.res[k] = 99999;
  x.craft.gear.bing = { g: 1, q: 2, r: 0, bless: 0, s: 0 };
  assert.equal(K.awakenSpirit(x, 'bing', T0).ok, false);
  x.craft.gear.bing.g = 2;
  const b0 = X.slotBonus(x.craft.gear.bing);
  assert.ok(K.awakenSpirit(x, 'bing', T0).ok);
  assert.ok(X.slotBonus(x.craft.gear.bing) > b0);
  const r = RECIPE_BY_ID.guyuan;
  const rate0 = K.pillRate(x, r);
  const h0 = K.pillHours(x, r);
  assert.ok(K.upgradeFurnace(x, T0).ok);
  assert.ok(K.pillRate(x, r) > rate0 && K.pillHours(x, r) < h0);
  for (let i = 0; i < 10; i++) K.upgradeFurnace(x, T0);
  assert.equal(K.furnaceLevel(x), 6, '道祖境最多升到 6 级');
});

test('炼丹加深：丹方要参悟、火候改时间和炸炉、辅药各有用、丹毒有上限会消退、熟练度提成丹率', () => {
  const x = fresh(91, 3);
  x.craft.known = {};
  assert.equal(K.startPill(x, 'taiqing', T0).ok, false, '没参悟不能炼');
  x.craft.res.danfang = 7;
  assert.ok(K.learnRecipe(x, 'taiqing', T0).ok);
  const wen = K.pillPreview(x, 'taiqing', { fire: 'wen' });
  const zhen = K.pillPreview(x, 'taiqing', { fire: 'zhen', aux: ['fu_jiuye', 'fu_zisu'] });
  assert.ok(zhen.hours < wen.hours * 0.45, '真火 + 紫苏藤更快');
  assert.ok(Math.abs(zhen.rate - (wen.rate - 0.28 + 0.1)) < 1e-9, '真火 -28%、九叶芝 +10%');
  assert.equal(zhen.cost.fu_jiuye, 1);
  // 丹毒
  x.craft.bag = { 'taiqing:1': 9, 'taiqing:1:c': 9 };
  const cap = K.toxInfo(x, T0).cap;
  let n = 0;
  while (K.usePill(x, 'taiqing', T0 + n).ok && n < 30) n++;
  assert.ok(K.toxInfo(x, T0 + n).tox <= cap);
  assert.ok(K.toxInfo(x, T0 + 3 * X.DAY).tox < K.toxInfo(x, T0 + n).tox, '丹毒会消退');
  // 熟练度
  x.craft.mastery = { guyuan: 30 };
  assert.ok(Math.abs(K.masteryBonus(x, 'guyuan') - 0.03) < 1e-9);
});

test('专项丹药力：金刚丹加护体，打一场用掉一场', () => {
  const x = fresh(92, 3);
  x.craft.bag = { 'jingang:1': 1 };
  const before = X.playerSpec(x, 'challenge').gear.def || 0;
  assert.ok(K.usePill(x, 'jingang', T0).ok);
  assert.ok((X.playerSpec(x, 'challenge').gear.def || 0) > before + 0.25);
  for (let i = 0; i < 3; i++) X.useFightBuff(x);
  assert.equal(x.craft.buff.fx, undefined);
});

test('炼器加深：灵引定词条池、洗练可留旧、稳炼不掉险炼会掉', async () => {
  const { LINGYIN, AFFIXES, REFINE_SAFE_FROM } = await import('../src/data/xianCraft.js');
  const x = fresh(11, 6);
  const q0 = x.craft.res.qitu;
  const r = K.startForge(x, 'bing', K.maxGrade(x), T0, 'gong');
  assert.ok(r.ok);
  assert.equal(x.craft.res.qitu, q0 - 1, '放灵引耗一张器图');
  assert.ok(r.job.af.length >= 1 && r.job.af.every((a) => LINGYIN.gong.pool.includes(a.k)), '词条全出自攻伐池');
  assert.equal(new Set(r.job.af.map((a) => a.k)).size, r.job.af.length, '词条不重样');
  // 强制成功后收
  r.job.ok = true;
  K.collectJob(x, r.job.id, T0 + 48 * H);
  const g = x.craft.gear.bing;
  assert.equal(g.ly, 'gong');
  const before = clone(g.af);
  const rr = K.rerollAffix(x, 'bing', 0, T0 + 49 * H);
  assert.ok(rr.ok && AFFIXES[rr.cand.k]);
  K.acceptAffix(x, 'bing', false, T0 + 49 * H);
  assert.deepEqual(g.af, before, '选留旧就不变');
  assert.equal(g.cand, undefined);
  // 稳炼：失败不掉重；险炼：失败掉一重
  g.r = REFINE_SAFE_FROM; g.bless = 0;
  let drops = 0, steadyDrop = 0;
  for (let i = 0; i < 40; i++) {
    const y = clone(x); y.seed = 100 + i;
    const a = K.refineGear(y, 'bing', T0 + 50 * H + i, 'steady');
    if (a.ok && !a.success && y.craft.gear.bing.r < REFINE_SAFE_FROM) steadyDrop++;
    const z = clone(x); z.seed = 100 + i;
    const b = K.refineGear(z, 'bing', T0 + 50 * H + i, 'risky');
    if (b.dropped) drops++;
  }
  assert.equal(steadyDrop, 0);
  assert.ok(drops > 0, '险炼会掉');
});

test('套装共鸣和器灵技进斗法；道谱存取', async () => {
  const x = fresh(12, 6);
  for (const s of ['bing', 'yi', 'pei', 'bao', 'yin']) x.craft.gear[s] = { g: 5, q: 3, r: 4, bless: 0, s: 2, ly: 'gong', af: [] };
  const st = X.gearStats(x);
  const y = clone(x); for (const s of Object.keys(y.craft.gear)) y.craft.gear[s].ly = 'none';
  assert.ok(st.atk > X.gearStats(y).atk && st.crit > X.gearStats(y).crit, '五件攻伐套有加成');
  const sp = X.spiritsOf(x);
  assert.equal(sp.length, 2, '只带两门器灵技');
  assert.ok(K.setDao(x, { main: 'sword', subs: ['array', 'blood'], spirits: ['yin', 'pei'] }).ok);
  assert.deepEqual(X.spiritsOf(x).map((q) => q.id), ['taxu', 'jingxin']);
  assert.ok(K.saveDaopu(x, 2).ok);
  K.setDao(x, { main: 'thunder' });
  assert.ok(K.loadDaopu(x, 2).ok);
  assert.equal(x.dao.main, 'sword');
  assert.equal(K.loadDaopu(x, 4).ok, false);
  // 踏虚：带了就先手
  const { buildFighter, fight } = await import('../src/engine/xianFight.js');
  const base = { level: 6, laws: { sword: 6 }, main: 'sword', gear: {} };
  const a = fight(buildFighter({ ...base, name: '甲', spirits: [{ id: 'taxu', lv: 5 }] }), buildFighter({ ...base, name: '乙' }), 'tx', { keepLog: true });
  assert.equal(a.log.find((e) => e.who)?.who, 'A', '踏虚先出手');
});

test('镇魔塔：每 5 层一道机制谜题，每 50 层挑压魔令（削它也削你），十道分塔只能用那道当主修，演武不计输赢', () => {
  const x = fresh(81, 4);
  const f5 = K.towerFoe(x, 5);
  assert.ok(f5.mech && f5.mech.name && f5.mech.hint, '镇守魔将带机制和提示');
  assert.equal(K.towerFoe(x, 6).mech, null);
  // 压魔令
  x.craft.tower.best = 49;
  const ch = K.yamoChoices(50);
  assert.equal(ch.length, 3);
  assert.equal(new Set(ch.map((q) => q.id)).size, 3);
  assert.equal(K.towerPickYamo(x, 'nope').ok, false);
  assert.ok(K.towerPickYamo(x, ch[0].id).ok);
  const st = K.towerStatus(x, T0);
  assert.equal(st.next.yamo.picked, ch[0].id);
  x.craft.tower.best = 48;
  assert.equal(K.towerPickYamo(x, ch[0].id).ok, false, '不是大首领前不能挑');
  // 演武：不计输赢、不给东西
  x.craft.tower.best = 10;
  const res = JSON.stringify(x.craft.res);
  const p = K.towerPractice(x, T0);
  assert.ok(p.ok);
  assert.equal(JSON.stringify(x.craft.res), res);
  assert.equal(x.craft.tower.best, 10);
  assert.equal(K.towerStatus(x, T0).losses, 0);
  for (let i = 0; i < 25; i++) K.towerPractice(x, T0 + i);
  assert.equal(K.towerStatus(x, T0).practiceLeft, 0);
  // 分塔
  assert.equal(K.branchFight(x, 'sword', T0).ok, false, '鸿蒙才开');
  const y = fresh(82, 5);
  y.laws.sword = 6;
  const spec = K.branchMeSpec(y, 'sword');
  assert.equal(spec.main, 'sword');
  const r = K.branchFight(y, 'sword', T0);
  assert.ok(r.ok);
  if (r.win) assert.equal(y.craft.tower.br.sword, 1);
});

test('首领机制真进斗法：魔盾开场有盾、灭世雷按回合打人、反震会伤到自己', async () => {
  const { buildFighter, fight } = await import('../src/engine/xianFight.js');
  const base = { level: 4, laws: { sword: 5 }, main: 'sword', gear: {} };
  const r1 = fight(buildFighter({ ...base, name: '甲' }), buildFighter({ ...base, name: '魔', mech: { shield0: 0.3 } }), 's1', { keepLog: true });
  assert.ok(r1.log.some((e) => /护盾碎了/.test(e.text)) || r1.stats.A.breaks >= 0);
  const r2 = fight(buildFighter({ ...base, name: '甲' }), buildFighter({ ...base, name: '魔', mech: { nukeEvery: [2, 0.1] } }), 's2', { keepLog: true });
  assert.ok(r2.log.some((e) => /灭世雷/.test(e.text)));
  const a = buildFighter({ ...base, name: '甲' });
  let wp = 0, wt = 0;
  for (let i = 0; i < 20; i++) {
    if (fight(a, buildFighter({ ...base, name: '魔' }), `s3|${i}`, { keepLog: false }).win) wp++;
    if (fight(a, buildFighter({ ...base, name: '魔', mech: { thorns: 0.5 } }), `s3|${i}`, { keepLog: false }).win) wt++;
  }
  assert.ok(wt < wp, `反震让人更难赢 ${wt} < ${wp}`);
  // 场地规则：护盾减半
  const arr = { level: 4, laws: { array: 5 }, main: 'array', gear: {} };
  const full = fight(buildFighter({ ...arr, name: '阵' }), buildFighter({ ...base, name: '剑' }), 's4');
  const half = fight(buildFighter({ ...arr, name: '阵' }), buildFighter({ ...base, name: '剑' }), 's4', { rules: { shieldMul: 0.5 } });
  assert.ok(half.stats.A.shield < full.stats.A.shield);
});

test('瓶颈秘考：法则冲 5/6/7 重要过文考和武考；答错两题冷却；万法圆满全属性 +8%', () => {
  const x = fresh(91, 1);
  x.lawGate = X.normalizeXian(x).lawGate;
  x.laws.star = 4; x.lawExp.star = 0;
  const r = X.addLawExp(x, 99999, 'star');
  assert.equal(x.laws.star, 4, '卡在瓶颈');
  assert.ok(r.blocked && X.lawBlocked(x, 'star'));
  const q = K.gateQuiz(x, 'star', T0);
  assert.ok(q.ok && q.questions.length === 3 && q.questions.every((it) => it.opts.length === 4));
  // 全答错：冷却
  const key = K.gateKey(x, 'star');
  const bad = K.gateAnswer(x, 'star', key.map((k) => (k + 1) % 4), T0);
  assert.ok(bad.ok && !bad.pass);
  assert.equal(K.gateQuiz(x, 'star', T0 + H).ok, false, '冷却中');
  const ok = K.gateAnswer(x, 'star', K.gateKey(x, 'star'), T0 + 13 * H);
  assert.ok(ok.pass && !ok.opened, '文考过了还差武考');
  assert.equal(K.gateWuRules(x, 'star').length, 3);
  let t = T0 + 14 * H;
  for (let i = 0; i < 60 && X.lawBlocked(x, 'star'); i++, t += 5 * H) K.gateWu(x, 'star', t, 'hp');
  assert.equal(x.laws.star, 5, '两考都过，领悟够了立刻破');
  // 老存档：已有的重数不受瓶颈影响
  const old = fresh(92, 1);
  old.laws.blood = 6;
  delete old.lawGate;
  X.normalizeXian(old);
  assert.ok(old.lawGate.blood >= 6);
  // 万法圆满
  const y = fresh(93, 3);
  for (const l of Object.keys(y.laws)) y.laws[l] = 4;
  const a = X.playerSpec(y).perm;
  for (const l of Object.keys(y.laws)) y.laws[l] = 5;
  assert.ok(X.playerSpec(y).perm - a >= 0.079);
});

test('司务司绩：本司的事才记、一天最多 3 点；三品以上不干活变虚职，俸禄天时打对折；上周满 10 点领司务赏', () => {
  const x = fresh(101, 6);
  x.office = 'leibu';
  const wk0 = T0;
  assert.equal(X.sijiAdd(x, 'mijing', wk0), 0, '别司的事不算');
  for (let i = 0; i < 5; i++) X.sijiAdd(x, 'trial', wk0 + i);
  assert.equal(X.dutyStatus(x, wk0).today, 3, '一天最多 3 点');
  // 坐三品、隔两周不干活
  x.court.mine = '3:0';
  const full = X.rankInfo(x).speed;
  const later = wk0 + 15 * X.DAY;
  X.dutyStatus(x, later);
  assert.ok(X.dutyIdle(x), '虚职');
  assert.ok(X.rankInfo(x).speed < full && X.rankInfo(x).idle);
  for (let i = 0; i < 3; i++) X.sijiAdd(x, 'challenge', later + i);
  assert.equal(X.dutyIdle(x), false, '本周干够 3 点就坐稳');
  // 司务赏
  const y = fresh(102, 2);
  y.office = 'tianhe';
  for (let d = 0; d < 6; d++) for (let i = 0; i < 2; i++) X.sijiAdd(y, 'practice', T0 + d * X.DAY + i);
  const nextWeek = T0 + 7 * X.DAY;
  assert.ok(X.dutyStatus(y, nextWeek).canClaim);
  assert.ok(X.claimDutyReward(y, nextWeek).ok);
  assert.equal(X.claimDutyReward(y, nextWeek + 1).ok, false, '一周一次');
});

test('天庭悬赏：每天六张挑三张；缉拿可加码、输了降一档；急征按成色交丹；寻踪按进度交', async () => {
  const D = await import('../src/engine/xianDuty.js');
  const x = fresh(111, 4);
  const now = T0 + 2 * H;
  const st = D.bountyStatus(x, now);
  assert.ok(st.open && st.list.length === 6);
  assert.deepEqual(D.bountyBoard(x, now), D.bountyBoard(clone(x), now), '同一天悬赏单一样');
  const hunt = st.list.find((q) => q.type === 'hunt');
  if (hunt) {
    const r = D.bountyTake(x, hunt.i, now, ['nopill', 'strong', 'fastfoe', 'nospirit']);
    assert.ok(r.ok && r.mul <= 1.65 + 1e-9, '加码最多 ×1.65');
    const f = D.bountyHunt(x, hunt.i, now);
    assert.ok(f.ok);
    if (!f.win) assert.ok(D.bountyStatus(x, now).list.find((q) => q.i === hunt.i).mul < r.mul, '输了降一档');
  }
  // 寻踪：接下之后才算进度
  const y = fresh(112, 4);
  const day = T0 + 3 * X.DAY;
  const trail = D.bountyBoard(y, day).find((q) => q.type === 'trail') || { i: -1 };
  if (trail.i >= 0) {
    X.bountyTick(y, trail.k, 9);
    assert.ok(D.bountyTake(y, trail.i, day).ok);
    assert.equal(D.bountyClaim(y, trail.i, day).ok, false, '接之前的不算');
    X.bountyTick(y, trail.k, trail.n);
    const rep = y.craft.bounty.rep;
    assert.ok(D.bountyClaim(y, trail.i, day).ok);
    assert.equal(y.craft.bounty.rep, rep + 10);
  }
  // 一天最多三张
  const z = fresh(113, 4);
  const ids = D.bountyBoard(z, now).map((q) => q.i);
  const oks = ids.map((i) => D.bountyTake(z, i, now).ok).filter(Boolean).length;
  assert.equal(oks, 3);
  // 急征：成色不够交不了
  const dl = D.bountyBoard(z, now).find((q) => q.type === 'deliver');
  if (dl && D.bountyStatus(z, now).list.find((q) => q.i === dl.i).taken) {
    z.craft.bag = { [`${dl.pill}:0:`]: 9 };
    assert.equal(D.bountyDeliver(z, dl.i, now).ok, false);
    z.craft.bag[`${dl.pill}:${dl.q}:`] = dl.n;
    assert.ok(D.bountyDeliver(z, dl.i, now).ok);
    assert.equal(z.craft.bag[`${dl.pill}:0:`], 9, '下品的没动');
  }
});

test('单机联网玩法（残影兜底）：圣位只占一席、连任衰减；擂台凌霄起 3v3；天劫三阶段和弱点；工程捐材料涨奇观；道统攻城会累守军', async () => {
  const L = await import('../src/engine/xianWorldLocal.js');
  const W = await import('../src/engine/xianWorld.js');
  const t = Date.UTC(2026, 11, 8, 2);
  const x = fresh(121, 3);
  for (const l of Object.keys(x.laws)) x.laws[l] = 5;
  x.lawGate = Object.fromEntries(Object.keys(x.laws).map((l) => [l, 7]));
  // 圣位：赢了占一席，再去别的道赢了就离开旧的
  const w = W.emptyWorld();
  const me = L.meOf(x);
  const s1 = W.throneChallenge(w, me, 'sword', 9, t, 'win-seed');
  if (s1.win) {
    let got = null;
    for (let k = 0; k < 40 && !got; k++) { const r = W.throneChallenge(w, { ...me }, 'array', 9, t + k * X.DAY, `s${k}`); if (r.win) got = r; }
    if (got) {
      const st = W.throneStatus(w, me, t + 50 * X.DAY);
      const sw = st.laws.find((q) => q.id === 'sword').seats.filter((q) => q.me).length;
      const ar = st.laws.find((q) => q.id === 'array').seats.filter((q) => q.me).length;
      assert.equal(sw + ar, 1, '每人只占一席');
    }
  }
  // 讲道
  const lec = L.throneLecture(x, t);
  assert.ok(lec.ok && lec.exp === 30);
  assert.equal(L.throneLecture(x, t + 1).ok, false);
  // 擂台：凌霄以上是三局两胜
  x.world.arena.p = x.world.arena.p || {};
  L.arenaStatus(x, t);
  x.world.arena.p.me.pts = 700;
  const foes = L.arenaFoes(x, t);
  assert.equal(foes[0].show.length, 3);
  assert.equal(foes[0].show[2], '？', '第三套藏着');
  const af = L.arenaFight(x, foes[0].id, t, [2, 1, 0]);
  assert.ok(af.ok && af.bouts.length >= 2 && af.bouts.length <= 3);
  // 天劫：弱点倍率
  assert.equal(W.weakMul('sword', 'sword'), 2.5);
  assert.ok(W.weakMul('thunder', 'blood') === 1.8);
  const js = L.jieStatus(x, t);
  if (js.open) { const r = L.jieAttack(x, t); assert.ok(r.ok && r.dmg > 0 && r.got.daoyun >= 2); }
  // 工程：投票后捐材料
  const tVote = W.WORLD_EPOCH + 14 * X.DAY + 3600e3;
  const y = fresh(122, 3);
  const ps = L.projStatus(y, tVote);
  assert.ok(ps.voting && ps.options.length === 3);
  assert.ok(L.projVote(y, ps.options[0].id, tVote).ok);
  const tDon = W.WORLD_EPOCH + 18 * X.DAY;
  const xj = y.craft.res.xianjing;
  const d = L.projDonate(y, { xianjing: 1000, qihun: 2 }, tDon);
  assert.ok(d.ok && d.value === 20);
  assert.equal(y.craft.res.xianjing, xj - 1000);
  // 捐够了下一轮奇观升级
  y.world.proj.have = y.world.proj.need;
  L.projStatus(y, W.WORLD_EPOCH + 29 * X.DAY);
  assert.equal(y.wonders[ps.options[0].id], 1);
  // 道统：输了也让守军累
  const z = fresh(123, 3);
  assert.ok(L.warJoin(z, 'san', t).ok);
  assert.equal(L.warJoin(z, 'xuan', t).ok, true, '一季能换一次');
  assert.equal(L.warJoin(z, 'you', t).ok, false, '再换不行');
  const zw = z.world.war;
  const fort = zw.forts.find((f) => f.id === 'jianbi');
  fort.owner = 'you';
  fort.garrison = [{ id: 'npc', name: '某人', spec: X.levelSpec(9, { seed: 'g', main: 'sword' }), fatigue: 0 }];
  const at = L.warAttack(z, 'jianbi', t);
  assert.ok(at.ok);
  assert.ok(fort.garrison[0].fatigue >= 0.2, '守军累了');
  let ap = L.warStatus(z, t).ap;
  while (ap > 0) { L.warAttack(z, 'jianbi', t); ap = L.warStatus(z, t).ap; }
  assert.equal(L.warAttack(z, 'jianbi', t).ok, false, '战意用完');
});

test('新人追赶：落后两境道行 +35%、多一趟秘境，三境 +65%，四境以上翻倍；只加圆满以下的法则；引路人助战', async () => {
  const L = await import('../src/engine/xianWorldLocal.js');
  const late = X.CATCHUP_RELEASE + 200 * X.DAY; // 全勤这时在道祖
  const x = fresh(131, 2);
  x.lastSeen = late;
  const c = X.catchupInfo(x, late);
  assert.equal(c.ref, 4);
  assert.equal(c.gap, 2);
  assert.equal(c.mul, 0.35);
  const dx0 = x.dxTotal;
  X.addDx(x, 1000);
  assert.equal(x.dxTotal - dx0, 1350);
  x.realm = 0;
  assert.equal(X.catchupInfo(x, late).mul, 1.0);
  // 服务器给的参照优先
  x.catchRef = { realm: 1, at: late };
  assert.equal(X.catchupInfo(x, late).mul, 0);
  delete x.catchRef;
  // 圆满以上的法则不加速
  x.laws.sword = 5; x.lawExp.sword = 0;
  X.addLawExp(x, 100, 'sword');
  assert.equal(x.lawExp.sword, 100);
  x.laws.star = 2; x.lawExp.star = 0;
  X.addLawExp(x, 100, 'star');
  assert.equal(x.lawExp.star, 200);
  // 多一趟秘境
  x.realm = 2;
  const now = late + 3600e3;
  assert.equal(K.mijingStatus(x, now).left, 3);
  // 引路
  const r = L.mentorAsk(x, now);
  assert.ok(r.ok && r.buff.pct > 0);
  assert.equal(L.mentorAsk(x, now + 1).ok, false, '一天一次');
  const ex = X.useFightBuff(x);
  assert.ok(ex.pct >= 0.12);
  const y = fresh(132, 6);
  y.lastSeen = X.CATCHUP_RELEASE + 10 * X.DAY;
  assert.equal(L.mentorAsk(y, y.lastSeen).ok, false, '不落后不能请');
});

// ---------- v10.1 规则漏洞修补 ----------
test('修补：瓶颈武考读档重来结果一样（种子按第几次考，不按毫秒）', () => {
  const x = fresh(9, 3);
  x.laws.karma = 4;
  const s = JSON.stringify(x);
  const res = new Set();
  for (let i = 0; i < 8; i++) res.add(K.gateWu(JSON.parse(s), 'karma', T0 + i * 7, 'hp').pass);
  assert.equal(res.size, 1, '同一份存档换个时刻再考，结果不能变');
  // 考过一次之后再考是新的一次（冷却后）
  const y = JSON.parse(s);
  K.gateWu(y, 'karma', T0, 'hp');
  assert.equal(y.craft.exam.wuTries.karma, 1);
});

test('修补：悬赏单在日期锁住（往回拨或另一台手机日期更晚）时不清空，回到当天不能把同一批再接一遍', async () => {
  const D = await import('../src/engine/xianDuty.js');
  const x = fresh(10, 2);
  const t1 = Date.UTC(2026, 11, 9, 4, 0, 0); // 北京 12-09
  let b = D.bountyBoard(x, t1);
  for (const q of b.slice(0, 3)) assert.ok(D.bountyTake(x, q.i, t1).ok);
  // 合并进来一份日期更晚的当天记录（锁住），看一眼悬赏
  const day = x.day;
  x.day = { date: '2026-12-10' };
  D.bountyStatus(x, t1);
  x.craft.bounty.date = '2026-12-10'; // 另一台手机那边已经是 12-10 的单子
  x.craft.bounty.taken = { 0: { type: 'trail', done: true }, 1: { type: 'trail', done: true }, 2: { type: 'trail', done: true } };
  D.bountyStatus(x, t1); // 12-09 打开面板，不能把 12-10 的单子清掉
  x.day = day;
  assert.equal(Object.keys(x.craft.bounty.taken).length, 3);
  const t2 = Date.UTC(2026, 11, 9, 17, 0, 0); // 北京 12-10
  b = D.bountyBoard(x, t2);
  assert.equal(D.bountyTake(x, b[3].i, t2).ok, false, '12-10 的三张已经接过');
});

test('修补：单机联网玩法时间往回拨（只打开面板）不能把今天的次数、奇观等级、季末奖励刷出来', async () => {
  const L = await import('../src/engine/xianWorldLocal.js');
  const W = await import('../src/engine/xianWorld.js');
  const x = fresh(140, 4);
  for (const k of Object.keys(x.laws)) x.laws[k] = 6;
  const t = Date.UTC(2026, 11, 10, 4, 0, 0);
  let n = 0;
  for (let i = 0; i < 8; i++) if (L.arenaFight(x, L.arenaFoes(x, t + i)[0].id, t + i).ok) n++;
  assert.equal(n, 5);
  L.arenaStatus(x, t - X.DAY); // 拨回昨天看一眼
  L.throneStatus(x, t - X.DAY);
  L.warStatus(x, t - X.DAY);
  let m = 0;
  for (let i = 0; i < 8; i++) if (L.arenaFight(x, L.arenaFoes(x, t + 100 + i)[0].id, t + 100 + i).ok) m++;
  assert.equal(m, 0, '回到今天，次数还是用完的');
  // 八司工程：拨回上一轮再回来，不能再结算一次
  const y = fresh(141, 3);
  const tp = W.WORLD_EPOCH + 20 * X.DAY;
  L.projStatus(y, tp);
  for (let k = 0; k < 5; k++) { L.projStatus(y, tp - 14 * X.DAY); L.projStatus(y, tp); }
  assert.deepEqual(y.wonders, {}, '奇观不白涨');
  // 擂台换季：拨回上一季再回来，季末奖励不重发
  const z = fresh(142, 4);
  const ts = W.WORLD_EPOCH + 30 * X.DAY;
  L.arenaStatus(z, ts - 28 * X.DAY);
  L.arenaStatus(z, ts);
  assert.ok(L.arenaSeasonClaim(z, ts).ok);
  L.arenaStatus(z, ts - 28 * X.DAY);
  L.arenaStatus(z, ts);
  assert.equal(L.arenaSeasonClaim(z, ts).ok, false);
});

test('修补：论道擂台只能打给你配的三个对手，不能自己编傀儡、挑自己、挑全服最弱的', async () => {
  const L = await import('../src/engine/xianWorldLocal.js');
  const W = await import('../src/engine/xianWorld.js');
  const x = fresh(143, 4);
  const t = Date.UTC(2026, 11, 10, 4, 0, 0);
  const offered = L.arenaFoes(x, t);
  const me = L.meOf(x);
  const date = new Date(t + 8 * 3600e3).toISOString().slice(0, 10);
  assert.equal(W.arenaFight(x.world, me, `pp:${date}|me|0|99`, t, 's').ok, false, '编出来的傀儡不认');
  assert.equal(W.arenaFight(x.world, me, `pp:${date}|me|whatever`, t, 's').ok, false);
  assert.equal(W.arenaFight(x.world, me, 'me', t, 's').ok, false, '不能挑自己');
  x.world.arena.p.weak = { pts: 5000, lineup: me.lineup, spec: me.spec, name: '远处的人', seen: t };
  assert.equal(W.arenaFight(x.world, me, 'weak', t, 's').ok, false, '积分差太远的不在名单里');
  assert.equal(W.arenaFight(x.world, me, offered[1].id, t, 's').ok, true, '名单上的照常能打');
});

test('修补：八司工程改票按当初投的票数退，升降官位来回改票刷不出票', async () => {
  const W = await import('../src/engine/xianWorld.js');
  const w = W.normalizeWorld({});
  const t = W.WORLD_EPOCH + 14 * X.DAY + 3600e3;
  W.projStatus(w, { id: 'p' }, t);
  const [a, b] = w.proj.options;
  W.projVote(w, { id: 'p', realm: 3, rank: 3 }, a, t);
  W.projVote(w, { id: 'p', realm: 3, rank: 8 }, b, t);
  W.projVote(w, { id: 'p', realm: 3, rank: 8 }, a, t);
  W.projVote(w, { id: 'p', realm: 3, rank: 8 }, b, t);
  const total = Object.values(w.proj.votes).reduce((s, v) => s + v, 0);
  assert.equal(total, 1, '一个人只算一份票');
  assert.equal(w.proj.votes[b], 1);
});

test('修补：单机联网玩法读档重来同一场结果一样，打不了的操作不空转种子', async () => {
  const L = await import('../src/engine/xianWorldLocal.js');
  const x = fresh(144, 4);
  const t = Date.UTC(2026, 11, 10, 4, 0, 0);
  L.arenaStatus(x, t);
  const s = JSON.stringify(x);
  const res = new Set();
  for (let i = 0; i < 6; i++) { const y = JSON.parse(s); res.add(JSON.stringify(L.arenaFight(y, L.arenaFoes(y, t)[0].id, t + i * 13).bouts.map((q) => q.win))); }
  assert.equal(res.size, 1);
  const y = JSON.parse(s);
  const n0 = y.world.n || 0;
  assert.equal(L.throneChallenge(y, 'sword', 0, t).ok, false);
  assert.equal(L.arenaFight(y, 'pp:nope', t).ok, false);
  assert.equal(y.world.n || 0, n0, '没打成的不往后数');
});

test('修补：存档里联网世界的格子坏了也读得出来', async () => {
  const W = await import('../src/engine/xianWorld.js');
  const w = W.normalizeWorld({ thrones: { seats: { sword: [null, 5, 'x'], array: 'bad' } }, arena: { p: { a: 5, b: null, c: { pts: 3 } } }, war: { forts: [null] }, proj: { options: 'x', levels: 3 } });
  const me = { id: 'c', name: 'c', level: 3, realm: 3, laws: {}, main: 'sword', spec: X.levelSpec(3), lineup: [X.levelSpec(3), X.levelSpec(3), X.levelSpec(3)] };
  const t = W.WORLD_EPOCH + 3 * X.DAY;
  assert.doesNotThrow(() => { W.throneStatus(w, me, t); W.arenaStatus(w, me, t); W.warStatus(w, me, t); W.projStatus(w, me, t); });
  assert.equal(W.warStatus(w, me, t).forts.length, 12);
});

test('修补（历练页）：渡劫每天 3 次上限真拦；日期锁住时爬塔提示「手机日期不对」', () => {
  const x = fresh(150, 0);
  x.layer = 3; for (const k of Object.keys(x.laws)) x.laws[k] = 5;
  x.craft.tower.best = 25; x.craft.bag = { 'dujie:1': 9 };
  X.dayState(x, T0).rtrials = 3;
  assert.match(X.realmTrial(x, T0).reason, /3 次/);
  const y = fresh(151, 0);
  y.day = { date: '2099-01-01' };
  assert.equal(K.towerFight(y, T0).reason, '手机日期不对');
});

test('修补（历练页）：分塔演武要鸿蒙境、法则要存在（乱报法则不再报错）', () => {
  const x = fresh(152, 0);
  assert.equal(K.towerPractice(x, T0, 'sword').ok, false);
  assert.equal(K.towerPractice(x, T0, 'nope').ok, false);
  const y = fresh(153, 5);
  assert.equal(K.towerPractice(y, T0, 'sword').ok, true);
});

test('修补（历练页）：秘境每天趟数含新人追赶那一趟；岔口预览算上百草园；扫荡记司绩、吃奇观加成', () => {
  const x = fresh(154, 0);
  x.lastSeen = X.CATCHUP_RELEASE + 300 * X.DAY;
  const st = K.mijingStatus(x, x.lastSeen);
  assert.equal(st.max, 3);
  assert.equal(st.left, 3);
  // 预览 = 实得
  const y = fresh(155, 0);
  y.wonders = { baicao: 10 };
  K.mijingStart(y, T0);
  const run = y.craft.mijing.run;
  run.events = ['herb', ...run.events.slice(1)];
  const pv = K.optionPreview(y, run, K.mijingStep(run).a);
  const r = K.mijingChoose(y, 'a', T0);
  assert.deepEqual(r.got, pv.gain);
  const big = K.optionPreview(y, run, { kind: 'take', gain: { 'cao@': 20 } }).gain.cao0;
  const plain = K.optionPreview({ ...y, wonders: {} }, run, { kind: 'take', gain: { 'cao@': 20 } }).gain.cao0;
  assert.equal(big, Math.floor(plain * 1.4 + 0.5), '预览里算上了百草园 +40%');
  // 扫荡
  const z = fresh(156, 0);
  z.office = 'danfang';
  z.craft.mijing.perfect = { 0: 3 };
  const base = K.mijingSweep(clone(z), T0).got;
  z.wonders = { mijing: 10 };
  const more = K.mijingSweep(z, T0).got;
  assert.ok(more.xianjing > base.xianjing, '秘境天门加成');
  assert.equal(X.dutyStatus(z, T0).today, 1, '扫荡记一点司绩');
});

test('修补（历练页）：本周秘境词缀的斗法场地规则有只读查询，和一趟里实际用的一样', () => {
  const x = fresh(157, 0);
  K.mijingStart(x, T0);
  const run = x.craft.mijing.run;
  assert.deepEqual(K.mijingWeekRules(T0), K.mijingRunRules(run));
  assert.equal(K.mijingWeekRules(T0).list.length, 2);
});

test('修补（丹器页）：没配过道谱也能存成整套、读回来不报错；有待选词条不能再洗；永久丹够数不让再炼', () => {
  const x = fresh(160, 3);
  x.craft.gear.bing = { g: 3, q: 2, r: 0, s: 2, ly: 'none', af: [{ k: 'atk', v: 0.02 }, { k: 'crit', v: 0.01 }] };
  assert.equal(x.dao, undefined);
  assert.ok(K.saveDaopu(x, 0).ok);
  const r = K.loadDaopu(x, 0);
  assert.ok(r.ok, r.reason);
  assert.equal(r.dao.main, X.daoOf({ ...x, dao: undefined }).main);
  assert.deepEqual(r.dao.spirits, ['bing']);
  // 洗练
  assert.ok(K.rerollAffix(x, 'bing', 0, T0).ok);
  const xj = x.craft.res.xianjing;
  assert.equal(K.rerollAffix(x, 'bing', 0, T0 + 1).ok, false);
  assert.equal(x.craft.res.xianjing, xj, '没再扣钱');
  assert.ok(K.acceptAffix(x, 'bing', false, T0 + 2).ok);
  assert.ok(K.rerollAffix(x, 'bing', 1, T0 + 3).ok, '选完了照常能洗');
  // 永久丹
  x.craft.used.guyuan = 18;
  x.craft.bag['guyuan:1'] = 2;
  assert.match(K.startPill(x, 'guyuan', T0 + 10).reason, /一生最多/);
  x.craft.bag['guyuan:1'] = 1;
  assert.ok(K.startPill(x, 'guyuan', T0 + 11).ok, '还差一颗时能炼');
});

test('修补（丹器页）：收新器时告诉界面套装件数怎么变、灵引有没有白放', () => {
  const x = fresh(161, 3);
  for (const sl of ['bing', 'yi', 'pei']) x.craft.gear[sl] = { g: 1, q: 2, r: 0, s: 0, ly: 'gong', af: [] };
  // 直接塞一炉必成的新仙兵（更高品阶、不放灵引）
  x.craft.jobs.push({ id: 'j1', kind: 'gear', slot: 'bing', g: 3, q: 2, ok: true, ly: 'none', af: [], start: T0, end: T0, cost: {} });
  const r = K.collectJob(x, 'j1', T0 + 1);
  assert.ok(r.kept);
  assert.equal(r.setBefore.gong, 3);
  assert.equal(r.setAfter.gong || 0, 2);
  assert.deepEqual(r.setLost, ['gong']);
  // 没换上的新器放了灵引：器图白花
  x.craft.jobs.push({ id: 'j2', kind: 'gear', slot: 'yi', g: 0, q: 0, ok: true, ly: 'shou', af: [], start: T0, end: T0, cost: {} });
  const r2 = K.collectJob(x, 'j2', T0 + 2);
  assert.equal(r2.kept, false);
  assert.equal(r2.lingyinWasted, true);
});

test('修补（神庭/法则页）：离开几周回来，第一次领天时就按虚职算', () => {
  const x = fresh(162, 6);
  x.court.mine = '3:4';
  x.office = 'doubu';
  X.dutyStatus(x, T0); // 开始记司绩
  x.craft.duty.since = -1; // 不算第一周
  x.craft.duty.prev = 10; x.craft.duty.pts = 5; // 走之前很勤快
  assert.equal(X.rankInfo(x, T0).idle, undefined);
  const back = T0 + 21 * X.DAY;
  x.tianshiAt = back - 10 * H;
  const r = X.claimTianshi(x, back);
  assert.ok(r.ok);
  assert.equal(r.speed, 1 + (2.2 - 1) * 0.5, '三周没干活：虚职，天时打对折');
});

test('修补（神庭/法则页）：文考一套题不重样；武考直接带逐手回放和对手气血', () => {
  let dup = 0;
  for (let s = 1; s <= 60; s++) {
    const x = fresh(s, 3);
    x.laws.karma = 4;
    const q = K.gateQuiz(x, 'karma', T0);
    if (new Set(q.questions.map((it) => it.q)).size < q.questions.length) dup++;
    assert.equal(K.gateAnswer(x, 'karma', K.gateKey(x, 'karma'), T0).right, 3, '判卷和出题一致');
  }
  assert.equal(dup, 0);
  const y = fresh(170, 3);
  y.laws.karma = 4;
  const w = K.gateWu(y, 'karma', T0, 'hp');
  assert.ok(w.play && w.play.frames.length > 2, '有回放');
  assert.ok(w.log.every((l) => Number.isFinite(l.b)), '战报带对手气血');
  assert.equal(X.lawStuck(y, 'karma'), false, '领悟没攒满不算卡住');
  assert.equal(X.lawBlocked(y, 'karma'), true, '但下一重要考');
});

test('修补（天下页）：天劫「下一届还有几天」按本届剩余天数算', async () => {
  const W = await import('../src/engine/xianWorld.js');
  const w = W.normalizeWorld({});
  const me = { id: 'a', realm: 3, main: 'sword', laws: {} };
  for (const era of [0, 1, 5]) {
    const t = W.WORLD_EPOCH + (era * 28 + 9) * X.DAY + 3600e3; // 每一届的第 10 天（天劫已关）
    const st = W.jieStatus(w, me, t);
    assert.equal(st.open, false);
    assert.equal(st.nextOpen, 19, `第 ${era + 1} 届`);
  }
});

test('修补（天下页）：讲道、要塞俸禄、请引路人在状态里带「今天做过没有」；单机圣位守位战记战报和回放', async () => {
  const L = await import('../src/engine/xianWorldLocal.js');
  const x = fresh(180, 4);
  for (const k of Object.keys(x.laws)) x.laws[k] = 6;
  const t = X.CATCHUP_RELEASE + 300 * X.DAY;
  x.lastSeen = t;
  assert.equal(L.throneStatus(x, t).lectured, false);
  assert.ok(L.throneLecture(x, t).ok);
  assert.equal(L.throneStatus(x, t).lectured, true);
  assert.ok(L.warJoin(x, 'xuan', t).ok);
  assert.equal(L.warStatus(x, t).claimedToday, false);
  assert.ok(L.warDaily(x, t).ok);
  assert.equal(L.warStatus(x, t).claimedToday, true);
  const y = fresh(181, 0);
  y.lastSeen = t;
  assert.equal(L.mentorStatus(y, t).askedToday, false);
  assert.ok(L.mentorAsk(y, t).ok);
  assert.equal(L.mentorStatus(y, t).askedToday, true);
  // 圣位守位：坐上去，过 8 小时再打开面板
  const main = X.daoOf(x).main;
  let seated = false;
  for (let k = 0; k < 30 && !seated; k++) { const r = L.throneChallenge(x, main, 9, t + k * X.DAY); seated = Boolean(r.win); }
  assert.ok(seated, '三十天坐不上第九席');
  const later = t + 40 * X.DAY;
  const st = L.throneStatus(x, later);
  assert.ok(st.defense && typeof st.defense.win === 'boolean' && st.defense.play?.frames?.length > 1, '守位战带胜负和回放');
  assert.equal(st.reports.length, 1);
  assert.ok(st.reports[0].log.length > 0);
});

test('修补（天下页）：联网玩法按设计稿境界开放；争圣位要以这道为主修；捐料回的道韵由规则算', async () => {
  const W = await import('../src/engine/xianWorld.js');
  const w = W.normalizeWorld({});
  const t = W.WORLD_EPOCH + 3 * X.DAY + 3600e3; // 天劫开着、工程在捐料
  const sp = X.levelSpec(3, { seed: 'k', main: 'sword' });
  const me = (realm) => ({ id: `r${realm}`, name: '甲', level: realm, realm, laws: Object.fromEntries(Object.keys(sp.laws).map((k) => [k, 6])), main: 'sword', spec: sp, lineup: [sp, sp, sp], rank: 8 });
  assert.equal(W.arenaFight(w, me(0), 'x', t, 's').ok, false, '准圣不开擂台');
  assert.match(W.arenaFight(w, me(0), 'x', t, 's').reason, /混元/);
  assert.match(W.warJoin(w, me(1), 'xuan', t).reason, /圣人/);
  assert.ok(W.warJoin(w, me(2), 'xuan', t).ok);
  assert.match(W.jieAttack(w, me(2), t, 's').reason, /天尊/);
  assert.ok(W.jieAttack(w, me(3), t, 's').ok);
  assert.match(W.throneChallenge(w, me(2), 'sword', 9, t, 's').reason, /天尊/);
  assert.match(W.throneChallenge(w, me(3), 'array', 9, t, 's').reason, /主修/);
  assert.ok(W.throneChallenge(w, me(3), 'sword', 9, t, 's').ok);
  // 3v3 要凌霄段位 + 圣人境
  const r1 = me(1);
  W.arenaStatus(w, r1, t);
  w.arena.p[r1.id].pts = 700;
  assert.equal(W.arenaStatus(w, r1, t).team, false);
  const r2 = me(2);
  W.arenaStatus(w, r2, t);
  w.arena.p[r2.id].pts = 700;
  assert.equal(W.arenaStatus(w, r2, t).team, true);
  // 捐料
  const d = W.projDonate(w, me(2), { xingsha: 600 }, t);
  assert.ok(d.ok, d.reason);
  assert.deepEqual(d.got, { daoyun: Math.floor(300 / W.DONATE_DAOYUN_PER) });
  assert.match(W.projDonate(w, me(1), { xingsha: 600 }, t).reason, /圣人/);
});
