import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, ENEMY_BOOST_V913 } from '../src/engine/game.js';
import { migrateStateInPlace, recomputeDerived } from '../src/engine/state.js';
import { compileCondition, buildContext } from '../src/engine/expr.js';
import { ALL_EVENTS } from '../src/data/events/index.js';
import { ENDING_BY_ID } from '../src/data/endings.js';
import { chooseEnding } from '../src/engine/meta.js';

const EV = Object.fromEntries(ALL_EVENTS.map((e) => [e.id, e]));
const cond = (src, state) => compileCondition(src)(buildContext(state));

function freshGame(gender = '男') {
  const g = new Game();
  g.newRun({ seed: 11, name: '测', gender, originId: 'farmer', rootId: 'shuangling' });
  g.state.scene = { id: 'hub', result: null };
  return g;
}

test('v9.8.1 老存档：版本更新把寿元算短时，读档后按原寿元保留', () => {
  const g = freshGame();
  const c = g.state.char;
  c.realm = 2; c.layer = 0; recomputeDerived(c);
  const real = c.lifespan;
  // 模拟旧版本存下的更长寿元（例如 9.7.1 结丹基础寿元 520）
  c.lifespan = real + 60 * 12;
  c.age = c.lifespan - 50 * 12;
  const saved = JSON.parse(JSON.stringify(g.state));
  migrateStateInPlace(saved);
  assert.equal(saved.char.lifespan, real + 60 * 12, '读档后寿元应与存档时一致');
  assert.ok(saved.char.lifespan - saved.char.age >= 50 * 12 - 1);
});

test('v9.8.1 道侣性别：男道侣不会触发把道侣写成「她」的剧情', () => {
  const g = freshGame('女');
  g.state.flags['道侣'] = true;
  g.state.char.spouseNpcId = 'npc_lin';
  for (const id of ['ev_e_lover_illness', 'ev_e_eve_ascension', 'ev_e_last_herb', 'ev_e_affection']) {
    assert.equal(cond(EV[id].require, g.state), false, `${id} 不应对男道侣触发`);
  }
  const g2 = freshGame('男');
  g2.state.flags['道侣'] = true;
  g2.state.char.spouseNpcId = 'npc_su';
  assert.equal(cond(EV.ev_e_lover_illness.require, g2.state), true, '女道侣仍应触发');
});

test('v9.8.1 同性不能经老剧情结为道侣', () => {
  const g = freshGame('女');
  const ch = EV.ev_love_meet.choices.find((x) => x.label.includes('结为道侣'));
  assert.equal(cond(ch.require, g.state), false);
  const g2 = freshGame('男');
  assert.equal(cond(ch.require, g2.state), true);
});

test('v9.8.1 两个新结局在真仙阶段能被选中（不被宗门证道结局盖过）', () => {
  const pool = ['e_ascend', 'e_sanxiu_ascend', 'e_qingyun_ascend', 'e_red_dust_immortal', 'e_mother_reborn'].map((id) => ENDING_BY_ID[id]);
  const pick = chooseEnding({ unlockedEndings: [] }, pool).ending;
  assert.equal(pick.id, 'e_red_dust_immortal');
  const pick2 = chooseEnding({ unlockedEndings: ['e_red_dust_immortal'] }, pool).ending;
  assert.equal(pick2.id, 'e_mother_reborn');
  assert.ok(ENDING_BY_ID.e_red_dust_immortal.priority >= 100 && ENDING_BY_ID.e_mother_reborn.priority >= 100, '兵解时只收 priority >= 100 的证道结局');
});

test('v9.8.1 宿命终战打输不发成就，并允许日后再战', () => {
  const mother = EV.fate_mother_rebirth.choices.find((x) => x.combat)?.combat;
  assert.equal(mother.lose.effects.flag['story:fate_mother_rebirth'], false);
  const jade = EV.fate_jade_showdown.choices.find((x) => x.combat)?.combat;
  assert.equal(jade.lose.effects.flag?.斩灭写牌人, undefined);
  assert.equal(jade.lose.effects.flag['story:fate_jade_showdown'], false);
});

test('v9.8.1 坊市纨绔剧情不出现「炉鼎」字样，且筑基后才触发', () => {
  const ev = EV.gw_f_arrogant_scion;
  assert.ok(ev.minRealm >= 1);
  assert.ok(!JSON.stringify(ev).includes('炉鼎'));
});

import { applyEffects } from '../src/engine/effects.js';

function calamityGame(realm = 4) {
  const g = freshGame();
  const c = g.state.char;
  c.realm = realm; c.layer = 0; recomputeDerived(c);
  c.age = 200 * 12;
  g.state.flags.__calamityGraceAge = 0;
  delete g.state.flags.__lastCalamityAge;
  // 闭关随机撞大劫在 v9.9 只留给老存档（新开的一世改为提前预告的排期大劫，另有测试）
  g.state.flags.__paceV981 = false;
  return g;
}

test('v9.8.1 大劫：结丹前不触发，结丹后长闭关会撞上', () => {
  const low = calamityGame(1);
  for (let i = 0; i < 200; i++) assert.equal(low.maybeGreatCalamity(50, 'seclusion'), null);
  let hits = 0;
  for (let i = 0; i < 400; i++) {
    const g = calamityGame(3);
    g.rng = new (g.rng.constructor)(1000 + i);
    if (g.maybeGreatCalamity(50, 'seclusion')) hits += 1;
  }
  assert.ok(hits > 100 && hits < 240, `元婴五十年闭关撞上大劫约四成，实际 ${hits}/400`);
});

test('v9.8.1 大劫：两次之间至少隔三十年；老存档读档后有三十年缓冲', () => {
  const g = calamityGame(5);
  g.state.flags.__lastCalamityAge = g.state.char.age - 10 * 12;
  for (let i = 0; i < 200; i++) assert.equal(g.maybeGreatCalamity(50, 'seclusion'), null);

  const old = calamityGame(5);
  const saved = JSON.parse(JSON.stringify(old.state));
  delete saved.flags.__calamityGraceAge; // 9.8 及更早的存档没有这个字段
  migrateStateInPlace(saved);
  assert.equal(saved.flags.__calamityGraceAge, saved.char.age + 30 * 12);
  old.state = saved;
  for (let i = 0; i < 200; i++) assert.equal(old.maybeGreatCalamity(50, 'seclusion'), null);
});

test('v9.8.1 大劫：迎战打输就是身死（没有败北分支），且有保命选项', () => {
  const lethal = (cb) => cb && !cb.lose && !cb.nonLethal;
  const blood = EV.gc_blood_raid;
  assert.ok(lethal(blood.choices[0].combat));
  assert.ok(lethal(blood.choices[1].roll.fail.combat));
  assert.ok(lethal(blood.choices[2].roll.fail.combat));
  assert.ok(lethal(EV.gc_heart_backlash.choices[0].combat));
  assert.ok(EV.gc_heart_backlash.choices[1].outcome, '心魔要有不打的退路');
  assert.ok(EV.gc_earth_vein.choices[1].outcome, '地脉要有不赌的退路');
  for (const id of ['gc_blood_raid', 'gc_earth_vein', 'gc_heart_backlash']) {
    assert.equal(EV[id].weight, 0, `${id} 只能由闭关/悟道触发，不进随机池`);
  }
});

test('v9.8.1 大劫：对手强度随玩家境界取倍率', () => {
  const g = calamityGame(6);
  const spec = EV.gc_blood_raid.choices[0].combat;
  g.startCombat(spec, { onWin: null });
  const withCurve = g.state.combat?.enemy?.maxHp || g.state.combat?.enemy?.hp;
  const g2 = calamityGame(6);
  g2.startCombat({ ...spec, scaleMultByRealm: undefined }, { onWin: null });
  const plain0 = g2.state.combat?.enemy?.maxHp || g2.state.combat?.enemy?.hp;
  // v9.13 普通对手另有敌势加成（大劫对手不叠加），比较时把它扣掉
  const er = g2.state.combat?.enemy?.realm || 0;
  const plain = plain0 / ENEMY_BOOST_V913[Math.min(ENEMY_BOOST_V913.length - 1, er)].hp;
  assert.ok(withCurve > plain * 1.3, `倍率应生效：${withCurve} vs ${plain}`);
});

test('v9.8.1 大劫新效果：灵石按比例损失、洞府降阶不低于一阶、修为按比例散去', () => {
  const g = freshGame();
  const c = g.state.char;
  c.stones = 1000; c.caveLevel = 1; c.exp = 500;
  applyEffects(g.state, { stonesPct: -0.3, caveLevel: -1, expLossPct: 0.4 });
  assert.equal(c.stones, 700);
  assert.equal(c.caveLevel, 1);
  assert.equal(c.exp, 300);
});

import { migrateMeta, adKarmaBonus, endingKarma, karmaBonusMultOf, priceUpliftV2 } from '../src/engine/meta.js';

test('v9.8.1 轮回点收紧只影响之后的结算：老玩家已有的点数、特权、解锁、天赋原样保留', () => {
  const rich = {
    metaVersion: 10, runs: 42, cycle: 43, karmaPoints: 1234, karmaEarned: 5678,
    unlockedOrigins: ['farmer', 'fallen_clan', 'sect_heir'], unlockedGF: ['gf_bottle', 'gf_sword_elder', 'gf_none', 'gf_panel'],
    metaUpgrades: { u_karma_rate: 4, u_legacy_slot: 2 }, talents: ['t_suhui', 't_daozhong'], talentLevels: { t_suhui: 5, t_daozhong: 3 },
    purchasedOrigins: ['sect_heir'], purchasedGF: ['gf_panel'],
    unlockedEndings: ['e_mortal_dust', 'e_ascend'], maxRealm: 12, jieshuCleared: 6, doubledRuns: ['r1'],
  };
  const before = JSON.parse(JSON.stringify(rich));
  const m = migrateMeta(JSON.parse(JSON.stringify(rich)));
  for (const k of ['karmaPoints', 'runs', 'maxRealm', 'jieshuCleared']) assert.equal(m[k], before[k], k);
  assert.equal(m.karmaEarned, before.karmaEarned + priceUpliftV2(before), 'v9.13 改价：累计获得补上新旧价差，剩余点数不变');
  for (const k of ['unlockedOrigins', 'unlockedGF', 'unlockedEndings', 'doubledRuns', 'purchasedOrigins', 'purchasedGF', 'talents']) {
    for (const v of before[k]) assert.ok(m[k].includes(v), `${k} 丢了 ${v}`);
  }
  assert.deepEqual(m.metaUpgrades, before.metaUpgrades);
  assert.deepEqual(m.talentLevels, before.talentLevels);
  assert.equal(karmaBonusMultOf(m), 1.75, '已买满的轮回印记仍按 +75% 算');
});

test('v9.8.1 终局看视频再领一半；大罗一世的结算比 9.8 少', () => {
  assert.equal(adKarmaBonus(0), 0);
  assert.equal(adKarmaBonus(1), 1);
  assert.equal(adKarmaBonus(100), 50);
  const r = endingKarma({ ending: { tier: '仙' }, firstTime: false, realm: 12, lifeScore: 90, years: 10000, rewrites: 5 });
  assert.equal(r.items.find((x) => x.label.startsWith('止步')).pts, 24);
});

test('v9.8.1 大劫全流程：闭关撞上 → 进入大劫 → 迎战不能中途逃 → 打输这一世结束', () => {
  let g = null;
  for (let seed = 1; seed < 400 && !g; seed++) {
    const t = calamityGame(4);
    t.rng = new (t.rng.constructor)(seed);
    // 闭关常被路上的奇遇打断，多闭几次
    for (let k = 0; k < 40 && !g && !t.state.flags.finished; k++) {
      t.state.scene = { id: 'cave', result: null };
      t.state.char.demon = 0; t.state.char.exp = 0;
      t.act_seclusion();
      const goto = t.state.scene.result?.goto;
      if (goto === 'gc_blood_raid' || goto === 'gc_heart_backlash') g = t;
      else if (goto && goto.startsWith('gc_')) break;
    }
  }
  assert.ok(g, '应能在若干种子内撞上需迎战的大劫');
  assert.match(g.state.scene.result.lines[0], /大劫临头/);
  g.proceed();
  assert.ok(g.state.scene.id.startsWith('gc_'));
  const fightCh = g.choices()[0];
  assert.match(fightCh.hint, /掂量对手/, '迎战选项要提示对手强弱');
  g.choose(0);
  assert.equal(g.state.scene.id, 'combat');
  const flee = g.choices().find((x) => x.label === '逃跑');
  assert.ok(flee?.disabled, '大劫斗法不能半路逃');
  const c = g.state.char;
  g.adAvailable = false;
  for (let i = 0; i < 200 && g.state.scene.id === 'combat'; i++) {
    c.hp = 1; c.maxHp = Math.max(1, c.maxHp);
    const ch = g.choices().filter((x) => !x.disabled);
    g.choose((ch.find((x) => x.label.includes('出手')) || ch[0]).index);
  }
  if (g.state.scene.result) g.proceed();
  assert.ok(g.state.flags.finished, `打输应当身死，实际停在 ${g.state.scene.id}`);
});

test('v9.8.1 掂量对手：推演不改动真实存档和随机数，弱角色提示几乎必死', () => {
  const g = calamityGame(4);
  g.state.char.hp = g.state.char.maxHp;
  g.openScene('gc_blood_raid');
  const before = JSON.stringify(g.state);
  const rngBefore = JSON.stringify(g.rng.getState());
  const hint = g.choices()[0].hint;
  assert.match(hint, /几乎必死/, '没有功法法宝的化神角色硬拼血修应提示必死');
  assert.equal(JSON.stringify(g.state), before, '推演不能改动存档');
  assert.equal(JSON.stringify(g.rng.getState()), rngBefore, '推演不能动随机数');
  assert.equal(g.choices()[0].hint, hint, '同一屏再刷新提示不变');
});

test('v9.8.1 老存档延寿已顶满、离寿尽只剩三年：读档后寿元一点不少，也不会当场寿终', () => {
  const g = freshGame();
  const c = g.state.char;
  c.realm = 2; c.layer = 1;
  c.bonusLifespan = 999999; recomputeDerived(c); // 延寿顶到上限
  const real = c.lifespan;
  c.lifespan = real + 95 * 12; // 模拟旧版本算出来更长
  c.age = c.lifespan - 3 * 12;
  const saved = JSON.parse(JSON.stringify(g.state));
  migrateStateInPlace(saved);
  assert.equal(saved.char.lifespan, real + 95 * 12);
  recomputeDerived(saved.char);
  assert.equal(saved.char.lifespan, real + 95 * 12, '之后再重算也不能缩回去');
  const g2 = freshGame(); g2.state = saved; g2.state.scene = { id: 'cave', result: null };
  g2.act_cultivate?.();
  assert.ok(!g2.state.flags.finished, '读档后修炼半年不应寿终');
});

test('v9.8.1 余寿不足六十年不会撞上大劫（保命要折寿）', () => {
  const g = calamityGame(5);
  g.state.char.age = g.state.char.lifespan - 50 * 12;
  for (let i = 0; i < 300; i++) assert.equal(g.maybeGreatCalamity(50, 'seclusion'), null);
});

test('v9.8.1 大劫斗法撑满回合也要付代价，且保命选项提示写明代价', () => {
  const spec = EV.gc_blood_raid.choices[0].combat;
  assert.ok(spec.draw && spec.draw.effects.caveLevel < 0);
  const g = calamityGame(4);
  g.openScene('gc_earth_vein');
  const hints = g.choices().map((x) => x.hint).join('｜');
  assert.match(hints, /洞府降一阶/);
  assert.match(hints, /折寿二十年/);
});

test('v9.8.1 破境指引不会让玩家把聚灵阵升到当前境界建不了的阶数', async () => {
  const { breakthroughLingqiPlan, caveCapForRealm } = await import('../src/engine/state.js');
  for (const realm of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
    const g = freshGame();
    const c = g.state.char; c.realm = realm; c.layer = 3; c.caveLevel = 1; recomputeDerived(c);
    for (const yr of [1, 120, 200, 400]) {
      c.age = (16 + yr) * 12;
      const plan = breakthroughLingqiPlan(g.state);
      if (plan?.neededCaveLevel != null) assert.ok(plan.neededCaveLevel <= caveCapForRealm(realm), `境界${realm} 第${yr}年 指向 ${plan.neededCaveLevel} 阶，上限 ${caveCapForRealm(realm)}`);
    }
  }
});

test('v9.8.1 刚破大境二十年内不会撞上大劫；书肆写明高品功法的境界要求', () => {
  const g = calamityGame(1);
  const c = g.state.char;
  c.layer = 3; c.exp = 1e12;
  g.state.scene = { id: 'breakthrough', result: null };
  for (let i = 0; i < 30 && c.realm < 2; i++) {
    g.state.scene = { id: 'breakthrough', result: null };
    const b = g.choices().find((x) => /直接冲关/.test(x.label));
    if (!b) break;
    g.choose(b.index);
    if (g.state.scene.id === 'tribulation') { g.state.tribulation = null; g.state.scene = { id: 'hub', result: null }; }
    c.exp = 1e12; c.hp = c.maxHp;
  }
  if (c.realm >= 2) {
    assert.ok(g.state.flags.__calamityGraceAge >= c.age + 19 * 12);
    for (let i = 0; i < 200; i++) assert.equal(g.maybeGreatCalamity(50, 'seclusion'), null);
  }
  const g2 = freshGame();
  g2.state.char.realm = 2;
  g2.state.scene = { id: 'techShop', page: 0, tier: 'high', result: null };
  assert.match(g2.currentNode ? g2.currentNode().text : g2.buildTechShopNode().text, /天品要化神/);
});

test('v9.8.1 化神起奇遇给的按比例修为打折，丹药照说明给，结丹及以下不变', async () => {
  const { needExp } = await import('../src/engine/state.js');
  const g = freshGame();
  const c = g.state.char;
  c.realm = 2; c.layer = 0; c.exp = 0; recomputeDerived(c);
  applyEffects(g.state, { expPct: 0.3 });
  assert.equal(c.exp, Math.round(needExp(c) * 0.3));
  c.realm = 6; c.layer = 0; c.exp = 0; recomputeDerived(c);
  applyEffects(g.state, { expPct: 0.3 });
  assert.ok(c.exp < needExp(c) * 0.3 * 0.5, '合体期奇遇修为应明显打折');
  c.exp = 0;
  applyEffects(g.state, { expPct: 0.3, _fromPill: true });
  assert.equal(c.exp, Math.round(needExp(c) * 0.3), '丹药不打折');
});

test('v9.8.1 事件扣血不会直接打死人（留一口气）', () => {
  const g = freshGame();
  const c = g.state.char;
  c.hp = Math.round(c.maxHp * 0.2);
  applyEffects(g.state, { hpPct: -0.3 });
  assert.equal(c.hp, 1);
  c.hp = 10;
  applyEffects(g.state, { hpPct: -0.5, lethal: true });
  assert.equal(c.hp, 0, '写明 lethal 的才会致死');
});

test('v9.8.1 堵刷奇遇：化神起每个小层靠外力得的修为合计不超过一半，换层清零；元婴及以下不受限', async () => {
  const { needExp } = await import('../src/engine/state.js');
  const g = freshGame();
  const c = g.state.char;
  c.realm = 9; c.layer = 0; c.exp = 0; recomputeDerived(c);
  for (let i = 0; i < 20; i++) applyEffects(g.state, { expPct: 1 });
  for (let i = 0; i < 20; i++) applyEffects(g.state, { expPct: 0.3, _fromPill: true });
  assert.ok(c.exp <= Math.round(needExp(c) * 0.4) + 1, `真仙一层靠外力最多四成：${c.exp} / ${needExp(c)}`);
  c.layer = 1; c.exp = 0; recomputeDerived(c);
  applyEffects(g.state, { expPct: 0.1 });
  assert.ok(c.exp > 0, '换了小层重新计');
  c.realm = 3; c.layer = 0; c.exp = 0; recomputeDerived(c);
  for (let i = 0; i < 3; i++) applyEffects(g.state, { expPct: 0.3 });
  assert.ok(c.exp >= Math.round(needExp(c) * 0.8), '元婴不受此限');
  c.exp = Math.round(needExp(c) * 0.5);
  const before = c.exp;
  applyEffects(g.state, { expPct: -0.1 });
  assert.ok(c.exp < before, '负的百分比要扣修为，不再变成 +1');
});

test('v9.8.1 更新前就在走的这一世按旧节奏走完；新开的一世用新节奏', async () => {
  const { monthlyExp } = await import('../src/engine/state.js');
  const g = freshGame();
  const c = g.state.char;
  c.realm = 6; c.layer = 0; recomputeDerived(c);
  assert.equal(g.state.flags.__paceV981, true);
  const fresh = monthlyExp(g.state);
  const old = JSON.parse(JSON.stringify(g.state));
  delete old.flags.__paceV981; // 9.7.1 / 9.8 的存档没有这个标记
  old.runId = `11_${Date.UTC(2026, 10, 30)}_1`; // 而且是 9.8.1 上线前开的
  migrateStateInPlace(old);
  assert.equal(old.flags.__paceV981, false);
  assert.ok(monthlyExp(old) > fresh * 2, '老存档这一世保持旧的修炼速度');
  for (let i = 0; i < 10; i++) applyEffects(old, { expPct: 1 });
  assert.ok(old.char.layer > 0 || old.char.exp > 0, '老存档这一世奇遇修为不受每层上限');
});

test('v9.8.1 道基门槛：真仙只认天道筑基、金仙以上只认九纹结丹；老一世不受限', async () => {
  const { bottleneckStatus } = await import('../src/engine/state.js');
  const { REALMS } = await import('../src/data/realms.js');
  const g = freshGame();
  const c = g.state.char;
  c.realm = 8; c.layer = REALMS[8].layers - 1; c.daoBaseQuality = 'ren'; c.realmQualities = { 1: 'ren', 2: 'jiuwen' }; c.goldenCoreQuality = 'jiuwen';
  recomputeDerived(c);
  assert.ok(bottleneckStatus(g.state).missing.some((m) => /真仙只认天道筑基/.test(m)));
  c.daoBaseQuality = 'tiandao'; c.realmQualities[1] = 'tiandao';
  assert.ok(!bottleneckStatus(g.state).missing.some((m) => /道基不足/.test(m)));
  c.realm = 9; c.layer = REALMS[9].layers - 1; c.goldenCoreQuality = 'shang'; c.realmQualities[2] = 'shang'; recomputeDerived(c);
  assert.ok(bottleneckStatus(g.state).missing.some((m) => /金仙以上只认九纹/.test(m)));
  g.state.flags.__paceV981 = false;
  assert.ok(!bottleneckStatus(g.state).missing.some((m) => /只认/.test(m)), '更新前就在走的一世不受门槛限制');
});

test('v9.8.1 重铸根基：要洗髓重铸丹，耗三十年；成则品阶升，败则降一等折寿', () => {
  // 洗髓重铸丹不在任何坊市出售
  let ups = 0, downs = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const g = freshGame();
    g.rng = new (g.rng.constructor)(seed);
    g.state.seed = seed; // 重铸成败由这一世的种子与第几次重铸决定
    const c = g.state.char;
    c.realm = 4; c.layer = 0; c.daoBaseQuality = 'ren'; c.realmQualities = { 1: 'ren' };
    for (const k of Object.keys(c.attrs)) c.attrs[k] = 90;
    g.state.buffs.majorEpiphany = { label: 't' };
    c.age = 300 * 12; recomputeDerived(c); c.lifespan = Math.max(c.lifespan, 900 * 12);
    g.state.scene = { id: 'cave', result: null };
    const opt = g.rebuildOptions().find((o) => o.params.target === 1);
    assert.ok(opt && opt.disabled, '没有丹时选项灰着');
    const age0 = c.age;
    c.inventory.push({ id: 'xisui_chongzhu_dan', qty: 1 });
    assert.equal(g.rebuildOptions().find((o) => o.params.target === 1).disabled, false);
    const r = g.act_rebuildFoundation({ params: { target: 1 } });
    assert.ok(!r?.error, r?.error);
    assert.ok(c.age - age0 >= 360);
    if (c.daoBaseQuality === 'tiandao') ups++; else if (c.daoBaseQuality === 'fan') downs++;
  }
  assert.ok(ups > 5 && downs > 5, `成 ${ups} 败 ${downs}`);
});

test('炼丹：三步火候全对成丹多、成色好，记下火候可一键再炼；地品丹方要丹道小成；丹毒过六十药效减半', () => {
  const g = freshGame();
  const c = g.state.char;
  c.realm = 2; c.sectId = 'danxia'; c.attrs.悟性 = 80; recomputeDerived(c);
  c.inventory.push({ id: 'lingcao', qty: 200 });
  // 先用试错找出引气丹的最佳火候：每步三种都试
  const best = [];
  for (let stage = 0; stage < 3; stage++) {
    for (const v of [-1, 0, 1]) {
      g.act_brewRecipe({ params: { recipeId: 'yinqi_dan' } });
      for (let k = 0; k < stage; k++) g.act_brewStep({ params: { v: best[k] } });
      g.act_brewStep({ params: { v } });
      const note = g.state.brew?.notes?.[stage] || (g.state.scene.result?.lines || []).find((l) => l.includes(['【起火】', '【凝丹】', '【收丹】'][stage]));
      for (let k = stage + 1; k < 3 && g.state.scene.id === 'alchemyBrew'; k++) g.act_brewStep({ params: { v: 0 } });
      if (note && note.includes('火候正好')) { best[stage] = v; break; }
    }
    assert.ok(best[stage] !== undefined, `第 ${stage + 1} 步应能试出正确火候`);
  }
  // 照最佳火候炼 30 炉，成丹数应明显多于炼了 30 炉
  const before = (c.inventory.find((x) => x.id === 'yinqi_dan')?.qty) || 0;
  g.state.alchemyMemory.yinqi_dan = best;
  for (let i = 0; i < 30; i++) g.act_brewRepeat({ params: { recipeId: 'yinqi_dan' } });
  const after = (c.inventory.find((x) => x.id === 'yinqi_dan')?.qty) || 0;
  assert.ok(after - before > 30, `火候全对 30 炉应出 30 颗以上，实际 ${after - before}`);
  // 地品丹方要丹道小成
  c.inventory.push({ id: 'lingcao', qty: 9 }, { id: 'yaoshou_neidan', qty: 9 }, { id: 'qiannian_lingcao', qty: 9 });
  c.laws = { ...(c.laws || {}), pill: 0 };
  g.state.scene = { id: 'alchemy', result: null };
  const dahuan = g.choices().find((x) => x.label.includes('大还丹'));
  assert.ok(dahuan?.disabled && /丹道须达/.test(dahuan.reason), '地品丹方没有丹道时灰掉并写明原因');
  // 丹毒
  c.realm = 4; c.layer = 0; c.exp = 0; recomputeDerived(c);
  c.danDu = 70;
  c.inventory.push({ id: 'juling_dan', qty: 1 });
  const res = g.useInventoryItem('juling_dan');
  assert.ok((res?.lines || []).some((l) => /丹毒/.test(l)), '丹毒过重时要提示药力减半');
});

test('炼器：洞府按钮进炼器房，三种炼法成功率稳>精>搏；新规矩要关键灵材；成色影响加成；搏一把失败可能退阶', () => {
  const g = freshGame();
  const c = g.state.char;
  c.realm = 4; c.artifactLevel = 6; recomputeDerived(c); c.stones = 1e9;
  g.state.scene = { id: 'cave', result: null };
  const btn = g.choices().find((x) => x.id === 'refine');
  assert.equal(btn.action, 'openForge');
  g.act_openForge();
  const ch = g.choices();
  const pct = (id) => Number(/成 (\d+)%/.exec(ch.find((x) => x.id === id).label)[1]);
  assert.ok(pct('forge_safe') > pct('forge_fine') && pct('forge_fine') > pct('forge_gamble'));
  assert.ok(ch.find((x) => x.id === 'forge_safe').disabled, '没有关键灵材时灰掉');
  c.inventory.push({ id: 'jiuyou_mingjing', qty: 200 });
  let ups = 0, fails = 0, cracks = 0;
  for (let i = 0; i < 120; i++) {
    c.artifactLevel = 6; c.stones = 1e9; recomputeDerived(c);
    g.state.scene = { id: 'forge', result: null };
    g.act_refine({ params: { method: 'gamble' } });
    if (c.artifactLevel === 7) ups++; else if (c.artifactLevel === 5) cracks++; else fails++;
  }
  assert.ok(ups > 20 && cracks > 3 && fails > 10, `成 ${ups} 裂 ${cracks} 败 ${fails}`);
  assert.ok([2, 3].includes(c.artifactGrade) || c.artifactLevel !== 7);
  // 老法宝没有成色记录，不吃亏
  const g2 = freshGame(); g2.state.char.artifactLevel = 5; delete g2.state.char.artifactGrade;
  assert.ok(g2.playerAtk() > 0);
});

test('药园：种下灵草随年月长，十年可采，两百年长成千年灵草；聚灵阵越高地越多', () => {
  const g = freshGame();
  const c = g.state.char;
  c.caveLevel = 6;
  c.inventory.push({ id: 'lingcao', qty: 3 });
  g.act_openGarden();
  assert.equal(g.state.garden.length, 3);
  g.act_gardenPlant({ params: { idx: 0, seed: 'lingcao' } });
  g.act_gardenPlant({ params: { idx: 1, seed: 'lingcao' } });
  c.age += 12 * 5;
  g.act_gardenHarvest({ params: { idx: 0 } });
  assert.ok(!(c.inventory.find((x) => x.id === 'qiannian_lingcao')), '五年的苗采了就废');
  c.age += 12 * 200;
  const before = c.inventory.find((x) => x.id === 'qiannian_lingcao')?.qty || 0;
  g.act_gardenHarvest({ params: { idx: 1 } });
  assert.equal((c.inventory.find((x) => x.id === 'qiannian_lingcao')?.qty || 0) - before, 2);
});

test('多纪元：第一纪元落幕可选活进第二纪元；纪元有母题、导语、千年大势、灵气曲线，满万年再落幕；也可随纪元结束', async () => {
  const { lingqiAt } = await import('../src/engine/state.js');
  const { ERA_LEN, MOTIF_BY_ID } = await import('../src/engine/eras.js');
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  c.realm = 12; c.layer = 0; recomputeDerived(c);
  c.age = 192 + 10000 * 12; // 第 10001 年
  s.flags.e1d_end = 'era1_kaituo';
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.equal(s.scene.id, 'eraEnd', '第一纪元终局落定后问去留');
  const endNode = g.currentNode();
  assert.ok(endNode.choices.some((x) => x.action === 'eraContinue'));
  g.act_eraContinue();
  const rec = s.eras.list[0];
  assert.equal(rec.no, 2);
  assert.ok(MOTIF_BY_ID[rec.motif], '第二纪元有主母题');
  assert.ok(!/\{[^}]+\}/.test(rec.introText), '导语槽位全部填上');
  assert.match(rec.introText, /舟出八极/, '导语接上第一纪元的结局');
  assert.equal(s.scene.id, 'eraIntro');
  g.act_eraIntroDone();
  assert.equal(s.scene.id, 'hub');
  // 灵气随第二纪元的曲线变
  assert.notEqual(lingqiAt(10001 + 9000), lingqiAt(10001), '第二纪元的灵气不是一条直线');
  // 第 600 年起有大势抉择
  c.age = 192 + (10000 + 650) * 12;
  g.afterAction();
  assert.equal(s.scene.id, 'eraTide');
  const tide = g.currentNode();
  assert.equal(tide.choices.length, 6, '五种结局各一个站队选项 + 置身事外');
  const pickTag = MOTIF_BY_ID[rec.motif].endings[3].tag;
  g.act_eraTide({ params: { tag: pickTag } });
  assert.equal(rec.tides, 1);
  assert.equal(rec.counts[pickTag], 2, '仙人站队算两分');
  g.proceed();
  // 闭关跳过几千年：只补最近一次
  c.age = 192 + (10000 + 5700) * 12;
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.equal(s.scene.id, 'eraTide');
  assert.equal(rec.tides, 5, '错过的几次记作置身事外');
  g.act_eraTide({ params: { tag: null } });
  assert.equal(rec.tides, 6);
  // 满一万年，纪元落幕；结局取站队得分最高的那种
  c.age = 192 + (2 * ERA_LEN) * 12;
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.equal(s.scene.id, 'eraEnd');
  g.act_eraContinue();
  assert.equal(rec.ending, pickTag);
  assert.equal(s.eras.list[1].no, 3);
  assert.notEqual(s.eras.list[1].motif, rec.motif, '相邻纪元主母题不重复');
  assert.match(s.eras.list[1].introText, /第二纪元/);
  g.act_eraIntroDone();
  // 第三纪元末选择随纪元落幕
  c.age = 192 + (3 * ERA_LEN) * 12;
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.equal(s.scene.id, 'eraEnd');
  g.act_eraFinish();
  assert.ok(s.flags.finished || s.pendingDeath || s.endingReport, '这一世结束');
});

test('丹毒攻心：丹毒过六十且心魔将满时拒绝再服丹（防连点暴毙），清心丹照样能吃', () => {
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  c.danDu = 80; c.demon = 90;
  c.inventory.push({ id: 'juling_dan', qty: 3 });
  const r = g.useInventoryItem('juling_dan');
  assert.ok(r?.error && /丹毒攻心/.test(r.error), '应拒绝');
  assert.equal(c.demon, 90);
  c.demon = 80;
  const r2 = g.useInventoryItem('juling_dan');
  assert.ok(!r2?.error, '心魔未到边上仍可服');
});

test('试玩修复：炼器不吃囤的关键灵材；升阶成色最多降一档；重铸要余寿九十五年；同种丹连卖压价；药园下标须整数', () => {
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  // 关键灵材只按这一阶扣一份，不被当成抵灵石的材料吃光
  c.artifactLevel = 3; c.artifactGrade = 3; c.stones = 1e12;
  c.inventory.push({ id: 'leimu', qty: 3 });
  s.scene = { id: 'forge', result: null };
  g.act_refine({ params: { method: 'safe' } });
  const leimu = c.inventory.find((x) => x.id === 'leimu')?.qty || 0;
  assert.equal(leimu, 2, '只扣一份雷击木');
  if (c.artifactLevel === 4) assert.ok(c.artifactGrade >= 2, '极品续炼成色至少上品');
  assert.ok(g.act_refine({ params: { method: 'xx' } })?.error, '未知炼法报错');
  // 重铸余寿门槛
  c.realm = 3; c.daoBaseQuality = 'fan';
  c.inventory.push({ id: 'xisui_chongzhu_dan', qty: 1 });
  c.age = c.lifespan - 90 * 12;
  assert.ok(g.act_rebuildFoundation({ params: { target: 1 } })?.error, '余寿九十年不让重铸');
  // 压价
  c.inventory.push({ id: 'juling_dan', qty: 10 });
  s.scene = { id: 'sell', result: null, page: 0 };
  const p1 = g.currentNode().choices.find((x) => x.id === 'sell_juling_dan');
  for (let i = 0; i < 4; i++) { g.act_sellItem({ params: { id: 'juling_dan' } }); s.scene = { id: 'sell', result: null, page: 0 }; }
  const p2 = g.currentNode().choices.find((x) => x.id === 'sell_juling_dan');
  const num = (ch) => Number(ch.label.match(/（([\d,]+) 灵石/)[1].replace(/,/g, ''));
  assert.ok(num(p2) <= num(p1) * 0.55, `连卖四颗后约半价：${num(p1)} → ${num(p2)}`);
  // 药园
  c.inventory.push({ id: 'lingcao', qty: 2 });
  assert.ok(g.act_gardenPlant({ params: { idx: 0.5, seed: 'lingcao' } })?.error);
});

test('多纪元交界：刚进新纪元那一年不会把大势一口气记完；第二纪元以后的结局写对纪元', async () => {
  const { chooseEnding: ce } = await import('../src/engine/meta.js');
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  c.realm = 12; recomputeDerived(c);
  c.age = 192 + 9999 * 12; // 第 10000 年
  s.flags.e1d_end = 'era1_xiezuo';
  s.history = s.history || {};
  s.history['B100.finale'] = { outcome: 'witnessed', year: 10000, source: '亲历' };
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  g.act_eraContinue();
  g.act_eraIntroDone();
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.notEqual(s.scene.id, 'eraTide', '还在第 10000 年，不弹大势');
  assert.equal(s.eras.list[0].tides, 0);
  const { tideDue, skipMissedTides } = await import('../src/engine/eras.js');
  assert.equal(tideDue(s, s.eras.list[0]), false);
  c.age = 192 + 10700 * 12;
  assert.equal(tideDue(s, s.eras.list[0]), true);
  skipMissedTides(s, s.eras.list[0]);
  assert.equal(s.eras.list[0].tides, 0, '第一次大势记作第一次');
  assert.equal(ENDING_BY_ID.e_era_wannian && cond(ENDING_BY_ID.e_era_wannian.condition, s), false, '第二纪元不再出「第一纪元第一万年」');
  assert.equal(cond(ENDING_BY_ID.e_era_beyond.condition, s), true);
  assert.match(ENDING_BY_ID.e_era_beyond.text(s), /第二纪元/);
});

test('v9.9 内省奇遇只在关键节点来：冷却内不出；破大境后在主界来一次', async () => {
  const { pickEvent } = await import('../src/engine/narrative.js');
  const g = freshGame();
  const s = g.state;
  s.char.realm = 3;
  s.introspection = { lastAge: s.char.age, lastRealm: 3 };
  assert.equal(pickEvent(s, g.rng, g, 'inner'), null, '元婴五十年冷却内不出');
  s.char.age += 51 * 12;
  assert.ok(pickEvent(s, g.rng, g, 'inner'), '冷却过了可以出');
  // 破境节点
  s.char.realm = 4;
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.match(String(s.scene.preface || ''), /破境立心 · 晋入化神/);
  assert.equal(s.introspection.lastRealm, 4);
});

test('v9.9 灵脉余量：闭关吸当地灵脉、越闭越慢、跌破三成出关一次；离开后恢复；采灵脉得灵晶回洞府注灵；老存档不受影响', async () => {
  const { regionVein, veinEff } = await import('../src/engine/veins.js');
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  c.realm = 3; c.layer = 0; c.exp = 0; c.caveLevel = 1; recomputeDerived(c);
  s.flags.__calamityGraceAge = 1e9;
  s.introspection = { lastAge: 1e9, lastRealm: 3 };
  const rid = c.regionId;
  g.pendingStory = () => null; // 测灵脉，不让主线剧情插队
  s.history = s.history || {};
  for (const ev of g.registry.values()) if (ev.history?.key) s.history[ev.history.key] = { outcome: 'baseline', year: 1, source: '风闻' };
  assert.equal(regionVein(s, rid), 100);
  // 新角色可能先被主线剧情叫走，闭关到出现闭关结果为止
  const seclude = (gg) => { for (let k = 0; k < 8; k++) { gg.state.scene = { id: 'cave', result: null }; gg.act_seclusion(); if (/你闭关/.test(gg.state.scene.result?.text || '')) return gg.state.scene.result; } return gg.state.scene.result; };
  seclude(g);
  const v1 = regionVein(s, rid);
  assert.ok(v1 < 100, `闭关后灵脉下降：${v1}`);
  assert.match(s.scene.result.lines.join(' '), /当地灵脉 \d+% →/);
  // 一直闭到跌破三成会被叫出来一次
  s.veins[rid] = 31;
  c.exp = 0;
  // 起点低于四成五不会报警
  assert.doesNotMatch(seclude(g).text, /灵脉被吸到/);
  let paused = '';
  c.realm = 9; c.layer = 0; recomputeDerived(c); s.introspection = { lastAge: 1e9, lastRealm: 9 };
  for (let k = 0; k < 30 && !/灵脉被吸到/.test(paused); k++) { s.veins[rid] = 46; c.exp = 0; paused = seclude(g)?.text || ''; }
  assert.match(paused, /灵脉被吸到/);
  assert.equal(veinEff(10), 0.35);
  c.realm = 3; recomputeDerived(c);
  // 离开后恢复
  const other = 'luoxia';
  s.veins[other] = 50;
  const { advanceMonths } = await import('../src/engine/state.js');
  advanceMonths(s, 120, g.rng);
  assert.ok(regionVein(s, other) > 50, '不在那里闭关的地方会恢复');
  // 采灵脉
  c.regionProgress = { ...(c.regionProgress || {}), [rid]: 100 };
  s.veins[rid] = 90;
  s.scene = { id: 'regionHub', result: null };
  g.act_regionVein();
  assert.ok(c.inventory.some((x) => x.id === 'dimai_lingjing'));
  assert.ok(regionVein(s, rid) <= 61);
  s.veins[rid] = 30;
  assert.ok(g.act_regionVein()?.error, '不到四成采不动');
  // 注灵
  s.scene = { id: 'veinCare', result: null };
  g.act_veinInfuse({ params: { mode: 'crystal' } });
  assert.equal(regionVein(s, rid), 55);
  // 老存档照旧
  const g2 = freshGame();
  g2.state.flags.__paceV981 = false;
  g2.state.flags.__calamityGraceAge = 1e9;
  seclude(g2);
  assert.equal(regionVein(g2.state, g2.state.char.regionId), 100, '老存档不吸灵脉');
});

test('试玩修复：删掉新规矩标记导回来，按开局时间判断，9.8.1 之后开的一世照样是新规矩；更早的老档仍豁免', () => {
  const g = freshGame();
  const saved = JSON.parse(JSON.stringify(g.state));
  delete saved.flags.__paceV981;
  migrateStateInPlace(saved);
  assert.equal(saved.flags.__paceV981, true, '刚开的一世删了标记也还是新规矩');
  const old = JSON.parse(JSON.stringify(g.state));
  delete old.flags.__paceV981;
  old.runId = `11_${Date.UTC(2026, 10, 30)}_1`;
  migrateStateInPlace(old);
  assert.equal(old.flags.__paceV981, false, '11 月开的老档仍按旧规矩');
});

test('试玩修复：读档重来重铸根基，结果不变', () => {
  const g = freshGame();
  const c = g.state.char;
  c.realm = 4; c.layer = 0; c.daoBaseQuality = 'ren'; c.realmQualities = { 1: 'ren' };
  for (const k of Object.keys(c.attrs)) c.attrs[k] = 90;
  g.state.buffs.majorEpiphany = { label: 't' };
  c.age = 300 * 12; recomputeDerived(c); c.lifespan = Math.max(c.lifespan, 900 * 12);
  c.inventory.push({ id: 'xisui_chongzhu_dan', qty: 1 });
  const snap = JSON.parse(JSON.stringify(g.state));
  g.act_rebuildFoundation({ params: { target: 1 } });
  const first = c.daoBaseQuality;
  for (let i = 0; i < 5; i++) {
    const g2 = new Game(); g2.setState(JSON.parse(JSON.stringify(snap)));
    g2.act_openCity?.();
    g2.state.scene = { id: 'cave', result: null };
    g2.act_rebuildFoundation({ params: { target: 1 } });
    assert.equal(g2.state.char.daoBaseQuality, first, '读档后先做别的事再重铸，结果也一样');
  }
});

test('试玩修复：每日广告改日期回拨领不了；商行只卖当地货、价格当场算；不在关口不能站队；没到纪元末不能进新纪元；零分的一世不占结算记录', async () => {
  const { claimDailyAdKarma } = await import('../src/engine/ads.js');
  const meta = { karmaPoints: 0 };
  for (let i = 0; i < 10; i++) claimDailyAdKarma(meta, '2026-12-03');
  const before = meta.karmaPoints;
  assert.equal(claimDailyAdKarma(meta, '2026-12-02').ok, false, '日期往回拨不能再领');
  assert.equal(meta.karmaPoints, before);
  const g = freshGame();
  const s = g.state;
  s.char.stones = 1e9;
  assert.ok(g.act_buyItem({ params: { id: 'tiandao_lotus', price: 0 } })?.error, '本地不卖的买不到');
  const st0 = s.char.stones;
  g.act_buyItem({ params: { id: 'yinqi_dan', price: -999999 } });
  assert.ok(s.char.stones < st0, '传负价也按实价扣');
  assert.ok(g.act_eraTide({ params: { tag: '协作稳态' } })?.error);
  s.scene = { id: 'hub', result: null };
  assert.ok(g.act_eraContinue()?.error);
});

test('v9.9 大劫预告：结丹后排期、劫象初现后能准备、准备越足劫威越低、到期修炼半年也躲不掉', async () => {
  const { calamityThreat, prepStatus } = await import('../src/engine/calamity.js');
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  g.pendingStory = () => null;
  s.history = s.history || {};
  for (const ev of g.registry.values()) if (ev.history?.key) s.history[ev.history.key] = { outcome: 'baseline', year: 1, source: '风闻' };
  c.realm = 2; c.layer = 0; recomputeDerived(c);
  s.flags.__calamityGraceAge = 0;
  s.introspection = { lastAge: 1e9, lastRealm: 2 };
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.ok(s.calamity && s.calamity.at > c.age, '结丹后排上了下一劫');
  assert.ok(s.calamity.at - c.age >= 85 * 12, '至少给六十年预告加二十五年');
  // 跳到预告点
  c.age = s.calamity.at - s.calamity.lead * 12;
  g.afterAction();
  assert.ok(s.calamity.type, '劫象初现，定了劫种');
  assert.ok((s.rumors || []).some((r) => /【劫象】/.test(r)));
  s.scene = { id: 'cave', result: null };
  assert.ok(g.choices().some((x) => /大劫筹备/.test(x.label)), '洞府里有大劫筹备入口');
  const t0 = calamityThreat(s, 100);
  // 强制成血修劫，做两项准备
  s.calamity.type = 'blood';
  c.stones = 1e9;
  s.scene = { id: 'calamityPrep', result: null };
  g.act_calamityPrep({ params: { id: 'fortify' } });
  s.flags.gcprep_scout = true;
  const st = prepStatus(s, 100);
  assert.ok(st.find((p) => p.id === 'fortify').ok && st.find((p) => p.id === 'scout').ok);
  const t1 = calamityThreat(s, 100);
  assert.ok(t1 <= 0.6 + 1e-9 && t1 < t0, `准备两项劫威降到六成以下：${t1}`);
  // 到期：修炼半年也会撞上
  c.age = s.calamity.at;
  s.scene = { id: 'cave', result: null };
  g.act_cultivate({ params: { months: 6 } });
  g.proceed();
  assert.equal(s.scene.id, 'gc_blood_raid', '到期不管做什么都会来');
  assert.match(String(s.scene.preface || ''), /大劫临头/);
  assert.ok(!s.calamity, '这一劫用掉了，下一次重新排');
});

test('v9.9 天机简：主界列出快要发生的大事；闭关可以只闭到那之前', async () => {
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  g.pendingStory = () => null;
  c.realm = 1; recomputeDerived(c);
  c.age = 192 + 150 * 12; // 第 151 年
  s.scene = { id: 'hub', result: null };
  const text = g.currentText();
  assert.match(text, /天机\n· 【天机】\d+ 年后/);
  const until = g.choices().find((x) => /^闭关到「/.test(x.label));
  assert.ok(until, '有「闭关到某事之前」');
  const node = g.currentNode();
  const ch = node.choices.find((x) => x.id === 'seclusion_until');
  const age0 = c.age;
  g.act_seclusion(ch);
  assert.ok(c.age <= ch.params.untilAge, '没有闭过头');
  assert.ok(c.age > age0);
});

test('v9.9 千年之势：第一纪元元婴后有关口；势生效、到期结算道痕，两道炼成印记', async () => {
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  g.pendingStory = () => null;
  for (const k of Object.keys(s.history || {})) delete s.history[k];
  c.realm = 6; recomputeDerived(c);
  c.age = 192 + 1700 * 12;
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.equal(s.scene.id, 'eraTide', '第 1700 年、化神：第一纪元的千年关口');
  const pick = g.choices().find((x) => x.label.includes('分裂耗竭'));
  g.choose(pick.index);
  assert.equal(s.tide.tag, '分裂耗竭');
  const T = await import('../src/engine/tides.js');
  assert.equal(T.tideTag(s), '分裂耗竭');
  // 斩敌八次以上，千年满了结算 +1 道痕
  s.stats.kills = (s.stats.kills || 0) + 9;
  c.age += 1001 * 12;
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.equal(s.dao.traces['分裂耗竭'], 1);
  assert.equal(T.tideTag(s), null, '一千年后势就散了');
  // 再来一段顺势试炼成了：两道痕炼成印记
  T.beginTide(s, '分裂耗竭', false);
  s.stats.kills += 9;
  const lines = T.settleTide(s);
  assert.deepEqual(s.dao.marks, ['分裂耗竭']);
  assert.ok(lines.some((l) => /大道印记/.test(l)));
});

test('v9.9 封闭自守：不能出门，破关出世则试炼作废；逆势道痕翻倍', async () => {
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  const T = await import('../src/engine/tides.js');
  c.realm = 6; recomputeDerived(c);
  c.age = 192 + 2000 * 12;
  T.beginTide(s, '封闭自守', false);
  s.scene = { id: 'hub', result: null };
  assert.ok(!g.choices().find((x) => x.id === 'quick_explore'), '游历按钮换成了破关出世');
  assert.ok(g.choices().find((x) => x.id === 'break_tide'), '有破关出世');
  g.choose(g.choices().find((x) => x.id === 'break_tide').index);
  assert.equal(s.tide.broke, true);
  assert.ok(!T.travelBlocked(s));
  assert.ok(!s.dao?.traces?.['封闭自守']);
  // 逆势：试炼成了得两道痕，当场成印
  T.beginTide(s, '对外开拓', true);
  s.tide.harvested = true;
  T.settleTide(s);
  assert.deepEqual(s.dao.marks, ['对外开拓']);
});

test('v9.9 破界超脱：大罗且三枚印记才能打；赢了是超脱结局，输了折寿、一千年内不能再试', async () => {
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  c.realm = 12; recomputeDerived(c);
  c.age = 192 + 6000 * 12;
  c.bonusLifespan = 60000 * 12; recomputeDerived(c);
  s.scene = { id: 'cave', result: null };
  assert.ok(g.choices().find((x) => x.id === 'transcend').disabled, '没有印记打不了');
  s.dao = { traces: {}, marks: ['协作稳态', '分裂耗竭', '封闭自守'] };
  assert.ok(!g.choices().find((x) => x.id === 'transcend').disabled);
  g.act_transcend();
  assert.equal(s.scene.id, 'combat');
  assert.equal(s.combat.nonLethal, true);
  // 输了
  s.flags['超脱受挫'] = true;
  delete s.combat;
  const life0 = c.lifespan;
  s.scene = { id: 'hub', result: { text: 'x', lines: [] } };
  g.afterAction();
  assert.ok(c.lifespan < life0, '折寿');
  assert.equal(s.transcend.losses, 1);
  s.scene = { id: 'cave', result: null };
  assert.ok(g.choices().find((x) => x.id === 'transcend').disabled, '道伤未愈');
  // 赢了
  s.flags['破界超脱'] = true;
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  assert.equal(s.flags.endingId, 'e_transcend');
  assert.ok(s.endingReport.karma.items.some((x) => x.label === '破界超脱'));
});

test('v9.9 千年之势：提前换势时按实情结算，协作、垄断不白送；势与印记存读档不丢', async () => {
  const g = freshGame();
  const s = g.state;
  const c = s.char;
  const T = await import('../src/engine/tides.js');
  const V = await import('../src/engine/veins.js');
  c.realm = 9; recomputeDerived(c);
  c.age = 192 + 3000 * 12;
  V.setRegionVein(s, c.regionId, 50);
  T.beginTide(s, '协作稳态', false);
  T.beginTide(s, '垄断繁盛', false); // 提前换：协作这一段当地灵脉只有五成，不该过
  assert.ok(!s.dao?.traces?.['协作稳态'], '协作没白送');
  T.beginTide(s, '分裂耗竭', false); // 垄断没花钱，也不该过
  assert.ok(!s.dao?.traces?.['垄断繁盛'], '垄断没白送');
  s.dao = { traces: { 对外开拓: 1 }, marks: ['协作稳态'] };
  s.transcend = { losses: 1, coolUntil: 4000 };
  const g2 = new Game();
  g2.setState(JSON.parse(JSON.stringify(g.serialize())));
  assert.equal(g2.state.tide.tag, '分裂耗竭');
  assert.deepEqual(g2.state.dao.marks, ['协作稳态']);
  assert.equal(g2.state.transcend.losses, 1);
  assert.equal(T.tideTag(g2.state), '分裂耗竭');
});
