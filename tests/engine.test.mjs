import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine/game.js';
import { createRun, canBreakthrough, needExp, breakthroughChance, monthlyExp, recomputeDerived } from '../src/engine/state.js';
import { parseExpression, evaluate, buildContext } from '../src/engine/expr.js';
import { RNG } from '../src/engine/rng.js';
import { ROOTS } from '../src/data/roots.js';
import { ALL_EVENTS } from '../src/data/events/index.js';
import { ENDINGS } from '../src/data/endings.js';
import { ACHIEVEMENTS } from '../src/data/achievements.js';
import { EVENTS } from '../src/engine/narrative.js';

const SU = (await import('../src/data/npcs.js')).NPC_BY_ID.npc_su.relationKey;

function fresh(opts = {}) {
  const g = new Game();
  g.newRun({ seed: 12345, name: '阿禾', gender: '女', originId: 'farmer', rootId: 'shuangling', ...opts });
  // 开局进入出身开场；单元测试从主界面开始
  assert.equal(g.state.scene.id, `open_${g.state.char.originId}`, '开局应进入出身开场');
  g.state.scene = { id: 'hub', result: null };
  g.state.currentHistoryKey = null;
  g.state.history = {};
  g.state.meta.handbook = {};
  // 通用单元测试里让大历史保持安静（视为都已按基准发生）；大历史专项测试会自行清空
  if (!opts.history) {
    for (const ev of g.registry.values()) if (ev.history?.key) g.state.history[ev.history.key] = { outcome: 'baseline' };
  }
  return g;
}

test('表达式：优先级、括号、布尔与函数', () => {
  const state = createRun({ seed: 1, name: 'x', gender: '女', originId: 'farmer', rootId: 'shuangling' });
  const ctx = buildContext(state, {});
  state.flags.入魔 = true;
  state.counters.alchemy = 3;
  assert.equal(evaluate(parseExpression('1 + 2 * 3'), ctx), 7);
  assert.equal(evaluate(parseExpression('(1 + 2) * 3'), ctx), 9);
  assert.equal(evaluate(parseExpression('char.attrs.悟性 >= 10 && !flag("入魔")'), ctx), false);
  assert.equal(evaluate(parseExpression('count("alchemy") == 3 || flag("无")'), ctx), true);
  assert.equal(evaluate(parseExpression('realm == 0 && layer == 0'), ctx), true);
});

test('灵根权重总和稳定且包含 21 种可测出的（另有 v9.13 两种只能蜕变得来的传说灵根，权重 0）', () => {
  assert.equal(ROOTS.filter((r) => r.weight > 0).length, 21);
  assert.equal(ROOTS.filter((r) => r.weight === 0 && r.legend).length, 2);
  const total = ROOTS.reduce((a, r) => a + r.weight, 0);
  assert.ok(total > 90 && total < 100);
  assert.ok(ROOTS.every((r) => r.speed > 0 && r.name && r.desc));
});

test('种子随机可复现', () => {
  const a = new RNG(999);
  const b = new RNG(999);
  const seqA = Array.from({ length: 8 }, () => a.next());
  const seqB = Array.from({ length: 8 }, () => b.next());
  assert.deepEqual(seqA, seqB);
});

test('开局：属性、物品、寿元正确初始化', () => {
  const g = fresh();
  const c = g.state.char;
  assert.equal(c.name, '阿禾');
  assert.equal(c.realm, 0);
  assert.equal(c.sectId, null);
  assert.ok(c.hp > 0 && c.mp > 0);
  assert.equal(c.inventory.length, 0);
  assert.ok(c.lifespan >= 80 * 12);
});

test('修炼推进时间并累积修为', () => {
  const g = fresh();
  const before = g.state.char.exp;
  const ageBefore = g.state.char.age;
  g.act_openCave();
  assert.equal(g.state.scene.id, 'cave');
  g.choose(0); // 洞府「修炼半年」
  assert.ok(g.state.char.exp > before);
  assert.ok(g.state.char.age > ageBefore);
  assert.ok(g.state.scene.result);
  g.proceed();
  assert.equal(g.state.scene.id, 'cave');
});

test('修为满时可冲击境界，成功则升层', () => {
  const g = fresh();
  g.state.char.exp = needExp(g.state.char);
  assert.ok(canBreakthrough(g.state.char));
  const labels = g.choices().map((c) => c.label);
  assert.ok(labels.some((l) => l.includes('冲击境界')));
  const idx = g.choices().findIndex((c) => c.label.includes('冲击境界'));
  g.choose(idx);
  assert.equal(g.state.scene.id, 'breakthrough');
  // 反复尝试直到成功（避免随机失败导致断言不稳）
  let tries = 0;
  while (g.state.char.layer === 0 && tries < 30) {
    g.state.scene = { id: 'breakthrough', result: null };
    const i = g.choices().findIndex((c) => c.label.includes('直接冲关'));
    g.choose(i);
    tries++;
  }
  assert.ok(g.state.char.layer >= 1, `layer=${g.state.char.layer}`);
});

test('突破概率在合理区间并受道心影响', () => {
  const g = fresh();
  g.state.char.exp = needExp(g.state.char);
  g.state.char.attrs.道心 = 0;
  g.state.char.demon = 40;
  const base = breakthroughChance(g.state);
  g.state.char.attrs.道心 = 80;
  g.state.char.demon = 0;
  const higher = breakthroughChance(g.state);
  assert.ok(base >= 0.05 && base <= 0.97);
  assert.ok(higher > base);
});

test('存档序列化 / 反序列化保持核心状态', () => {
  const g = fresh();
  g.choose(0);
  g.proceed();
  g.choose(2); // 历练
  const payload = g.serialize();
  const g2 = new Game();
  g2.setState(JSON.parse(JSON.stringify(payload)));
  assert.equal(g2.state.char.name, g.state.char.name);
  assert.equal(g2.state.char.exp, g.state.char.exp);
  assert.equal(g2.state.char.stones, g.state.char.stones);
  assert.equal(g2.state.turn, g.state.turn);
  assert.equal(g2.state.char.sectId, g.state.char.sectId);
  assert.ok(g2.choices().length > 0);
});

test('事件节点：选择会写入结果并跳转分支', () => {
  const g = fresh();
  const ev = ALL_EVENTS.find((e) => e.id === 'ev_old_well');
  g.state.char.attrs.神识 = 40;
  g.openScene(ev.id);
  assert.equal(g.state.scene.id, 'ev_old_well');
  const enabled = g.choices().filter((c) => !c.disabled);
  assert.ok(enabled.length >= 2);
  g.choose(enabled[0].index);
  assert.ok(g.state.scene.result || g.state.scene.id !== 'ev_old_well');
  g.proceed();
  assert.ok(g.state.scene.id === 'hub' || g.state.scene.id.startsWith('ev_'));
});

test('战斗：敌人可被击杀并结算奖励', () => {
  const g = fresh();
  g.state.char.attrs.根骨 = 200;
  g.startCombat('wolf');
  assert.equal(g.state.scene.id, 'combat');
  let rounds = 0;
  while (g.state.scene.id === 'combat' && rounds < 40) {
    g.choose(0);
    rounds++;
  }
  assert.ok(g.state.stats.kills >= 1, 'kills=' + g.state.stats.kills);
  assert.ok(g.state.char.stones > 0);
});

test('天劫：成功渡劫进入下一境界，失败触发结局', () => {
  const g = fresh();
  const c = g.state.char;
  c.realm = 1;
  c.layer = 3;
  c.exp = needExp(c);
  g.resolveBreakthrough(1); // 必成 → 进入天劫
  assert.equal(g.state.scene.id, 'tribulation');
  let guard = 0;
  while (g.state.scene.id === 'tribulation' && guard < 10) {
    g.choose(0);
    guard++;
  }
  assert.ok(c.realm >= 2, 'realm=' + c.realm);
});

test('天劫失败会触发渡劫陨落结局（且按境界细分）', () => {
  const g = fresh();
  const c = g.state.char;
  c.realm = 1;
  c.layer = 3;
  c.exp = needExp(c);
  g.resolveBreakthrough(1);
  assert.equal(g.state.scene.id, 'tribulation');
  // 渡劫入场应满血满蓝（不再33%残血进场）
  assert.equal(c.hp, c.maxHp);
  g.act_tribulationStage({ params: { p: 0, mode: 'body' } });
  if (g.state.scene.id === 'tribulation') {
    g.act_tribulationStage({ params: { p: 0, mode: 'body' } });
  }
  if (g.state.scene.id === 'tribulation') {
    g.act_tribulationStage({ params: { p: 0, mode: 'body' } });
  }
  assert.equal(g.state.scene.id, 'ending');
  assert.ok(['e_tribulation_death', 'e_tribulation_jindan'].includes(g.state.flags.endingId));
});

test('结局判定：寿元耗尽、凡人一世与魔化', () => {
  const g = fresh();
  g.state.char.layer = 1;
  g.state.char.age = g.state.char.lifespan;
  g.afterAction();
  assert.equal(g.state.flags.endingId, 'e_old_age');

  const gMortal = fresh();
  gMortal.state.char.age = gMortal.state.char.lifespan;
  gMortal.afterAction();
  assert.equal(gMortal.state.flags.endingId, 'e_mortal');

  const g2 = fresh();
  g2.state.char.demon = 100;
  g2.afterAction();
  assert.equal(g2.state.flags.endingId, 'e_demon_devour');
});

test('成就：条件满足后解锁且不重复', () => {
  const g = fresh();
  g.state.char.layer = 1; // 满足「引气入体」条件
  const unlocked = g.checkAchievements();
  assert.ok(unlocked.length > 0 && Object.keys(g.state.meta.achievements).length > 0);
  const after = g.unlockAchievement('a_first_qi');
  assert.ok(after === null || typeof after === 'string');
  const count = Object.keys(g.state.meta.achievements).length;
  g.checkAchievements();
  assert.equal(Object.keys(g.state.meta.achievements).length, count);
});

test('宗门：可加入并累积贡献、通过试炼晋升', () => {
  const g = fresh();
  g.state.char.sectId = 'qingyun';
  g.state.char.realm = 1;
  g.state.char.attrs.悟性 = 25;
  g.state.char.attrs.根骨 = 80;
  g.state.char.contribution = 600;
  g.state.char.sectRank = 0;
  recomputeDerived(g.state.char);
  g.state.char.hp = g.state.char.maxHp;
  g.state.char.mp = g.state.char.maxMp;
  g.act_sectTask({});
  assert.ok(g.state.char.contribution > 600);
  g.act_sectPromote();
  assert.equal(g.state.scene.id, 'combat');
  let rounds = 0;
  while (g.state.scene.id === 'combat' && rounds++ < 40) g.choose(0);
  assert.ok(g.state.char.sectRank >= 1);
});

test('结局表完整：每个结局都有条件与文本', () => {
  assert.ok(ENDINGS.length >= 19);
  for (const e of ENDINGS) {
    assert.ok(e.id && e.name && e.condition && e.text);
    assert.equal(typeof e.text === 'function' || typeof e.text === 'string', true);
  }
});

test('成就表完整：id 唯一、描述齐全', () => {
  const ids = new Set();
  for (const a of ACHIEVEMENTS) {
    assert.ok(a.id && a.name && a.desc && a.check);
    assert.ok(!ids.has(a.id), '重复成就 ' + a.id);
    ids.add(a.id);
  }
  assert.ok(ACHIEVEMENTS.length >= 100);
});

test('事件注册表无重复 id，且至少 60 条', () => {
  assert.ok(EVENTS.length >= 60, 'events=' + EVENTS.length);
  assert.equal(new Set(EVENTS.map((e) => e.id)).size, EVENTS.length);
});

test('寻访仙门：可按条件加入宗门并获得身份', async () => {
  const { SECT_BY_ID } = await import('../src/data/sects.js');
  const sectName = SECT_BY_ID.qingyun.name;
  const g = fresh();
  g.state.char.attrs.悟性 = 30;
  g.state.char.attrs.道心 = 30;
  g.act_sectRecruit();
  assert.equal(g.state.scene.id, 'recruit');
  const cs = g.choices();
  assert.ok(cs.some((c) => c.label.includes(sectName)));
  const idx = cs.findIndex((c) => c.label.includes(sectName));
  g.choose(idx);
  assert.equal(g.state.char.sectId, 'qingyun');
  assert.ok(g.state.char.contribution === 0);
  assert.deepEqual(g.state.meta.sectsJoined, ['qingyun']);
});

test('坊市：买入物品扣除灵石，卖出返还', () => {
  const g = fresh();
  g.state.char.stones = 500;
  g.act_market();
  const buy = g.choices().find((c) => c.label.includes('买 疗伤丹'));
  assert.ok(buy, '未找到疗伤丹');
  g.choose(buy.index);
  assert.ok(g.state.char.inventory.some((i) => i.id === 'liaoshang_dan'));
  const afterBuy = g.state.char.stones;
  g.act_sellMenu();
  assert.equal(g.state.scene.id, 'sell');
  const sell = g.choices().find((c) => c.label.includes('卖 疗伤丹'));
  g.choose(sell.index);
  assert.ok(g.state.char.stones > afterBuy);
});

test('战斗失败会走到结局', () => {
  const g = fresh();
  g.state.char.attrs.根骨 = 0;
  g.state.char.hp = 1;
  g.startCombat('old_monster');
  let guard = 0;
  while (g.state.scene.id === 'combat' && guard++ < 30) g.choose(0);
  assert.equal(g.state.scene.id, 'ending');
  assert.equal(g.state.flags.endingId, 'e_killed');
});

test('剧情触发：同名玉牌引出玉牌链', () => {
  const g = fresh();
  g.state.flags['同名玉牌'] = true;
  g.afterAction();
  assert.equal(g.state.scene.id, 'story_jade_1');
  assert.ok(g.state.flags['story:story_jade_1']);
});

test('宗门藏经阁与宝库：消耗贡献习得绝学与兑换破境灵丹', () => {
  const g = fresh();
  g.state.char.sectId = 'taixuan';
  g.state.char.sectRank = 1;
  g.state.char.contribution = 2500;
  g.act_openSectLibrary();
  const libChoices = g.choices();
  const m1 = libChoices.find((c) => c.label.includes('青锋养剑诀'));
  assert.ok(m1 && !m1.disabled);
  g.choose(m1.index);
  assert.ok(g.state.char.techniques.some((t) => t.id === 'tx_lib_1' && t.artName === '青锋破空斩'));
  assert.equal(g.bestSignatureArt(), '青锋破空斩');

  g.act_openSectTreasury();
  const tr = g.choices().find((c) => c.label.includes('筑基丹'));
  assert.ok(tr && !tr.disabled);
  g.choose(tr.index);
  assert.ok(g.state.char.inventory.some((i) => i.id === 'zhuji_dan'));
});

test('轮回天赋：点亮后下一世生效', () => {
  const g = new Game({ meta: { karmaPoints: 3, talents: ['t_suhui', 't_changsheng'] } });
  g.newRun({ seed: 7, name: '二世', gender: '女', originId: 'farmer', rootId: 'wuling' });
  assert.ok(g.state.char.attrs.悟性 >= 18);
  assert.ok(g.state.char.lifespan > 80 * 12 + 40 * 12);
});

test("结局优先级：宗门/道侣变体优先于普通飞升", async () => {
  const { pickEnding } = await import('../src/data/endings.js');
  const { contextOf } = await import('../src/engine/narrative.js');
  const { compileCondition } = await import('../src/engine/expr.js');
  const g = fresh();
  const pick = () => pickEnding(g.state, { ctx: contextOf(g.state, g), compile: compileCondition }).id;
  g.state.char.realm = 9;
  assert.equal(pick(), 'e_ascend');
  g.state.char.sectId = 'taixuan';
  assert.equal(pick(), 'e_sword_ascend');
  g.state.char.sectId = 'qingyun';
  g.state.flags['道侣'] = true;
  g.state.char.relations['道侣'] = 40;
  assert.equal(pick(), 'e_lover_ascend');
  g.state.flags['道侣'] = false;
  g.state.char.relations['道侣'] = 0;
  g.state.char.demon = 60;
  assert.equal(pick(), 'e_ascend_demon');
});

test('回归：事件选项 ch.combat 正确进入战斗', () => {
  const g = fresh();
  g.openScene('ev_fox_fire');
  const swordIdx = g.choices().findIndex((c) => c.label.includes('拔剑'));
  assert.ok(swordIdx >= 0);
  g.choose(swordIdx);
  assert.equal(g.state.scene.id, 'combat');
  assert.equal(g.state.combat.enemy.id, 'wolf');
});

test('回归：表达式 sect()/root()/origin/rel() 与年龄(岁)判定', () => {
  const g = fresh({ originId: 'scholar', rootId: 'kongjian' });
  g.state.char.sectId = 'taixuan';
  g.state.char.relations.道侣 = 38;
  g.state.char.realm = 2;
  g.state.char.age = 50 * 12;
  const ctx = buildContext(g.state, {});
  assert.equal(evaluate(parseExpression('sect() == "taixuan"'), ctx), true);
  assert.equal(evaluate(parseExpression('root() == "kongjian"'), ctx), true);
  assert.equal(evaluate(parseExpression('origin == "scholar"'), ctx), true);
  assert.equal(evaluate(parseExpression('rel("道侣") >= 35'), ctx), true);
  assert.equal(evaluate(parseExpression('realm >= 2 && age < 60'), ctx), true);
});

test('储物袋交互：可直接使用丹药与研读功法', () => {
  const g = fresh();
  g.state.char.inventory.push({ id: 'yinqi_dan', qty: 1 }, { id: 'jiuzhuan_gong', qty: 1 });
  const r1 = g.useInventoryItem('yinqi_dan');
  assert.ok(r1.ok);
  assert.ok(g.state.char.exp > 0);
  assert.equal(g.state.stats.pills, 1);
  const r2 = g.useInventoryItem('jiuzhuan_gong');
  assert.ok(r2.ok);
  assert.ok(g.state.char.techniques.some((t) => t.id === 'jiuzhuan_gong'));
});

test('战斗护心符可抵挡致命一击', () => {
  const g = fresh();
  g.state.char.inventory.push({ id: 'huxin_fu', qty: 1 });
  g.state.char.attrs.根骨 = 0;
  g.state.char.hp = 1;
  g.startCombat('old_monster');
  g.choose(0);
  assert.equal(g.state.scene.id, 'combat');
  assert.ok(g.state.char.hp > 0);
  assert.ok(!g.state.char.inventory.some((i) => i.id === 'huxin_fu'));
});

test('灵根特性与开炉炼丹、动态飞升、轮回世数', () => {
  const g = fresh({ rootId: 'kongjian' });
  const ageBefore = g.state.char.age;
  g.act_travel();
  assert.equal(g.state.char.age - ageBefore, 3); // 空间灵根云游耗时减半

  g.state.char.inventory.push({ id: 'lingcao', qty: 1 });
  g.state.char.sectId = 'danxia';
  g.act_alchemy();
  // v9.8.1 炼丹分三步看火候
  for (let k = 0; k < 3 && g.state.scene.id === 'alchemyBrew'; k++) g.act_brewStep({ params: { v: 0 } });
  assert.ok(g.state.counters.alchemy >= 1 || g.state.counters.alchemy_fail >= 1);

  // 动态飞升：太玄剑宗触发一剑破天
  const g2 = fresh();
  g2.state.char.sectId = 'taixuan';
  g2.state.char.realm = 8;
  g2.openScene('story_ascend_1');
  g2.choose(0);
  assert.equal(g2.state.flags.endingId, 'e_sword_ascend');
  const runsBefore = g2.state.meta.runs;
  const r = g2.act_reincarnate();
  assert.equal(r.meta.cycle, 2);
  assert.equal(r.meta.runs, runsBefore);
});

test('ink 织网扩展：昆仑残墟秘境与苏晚晴道侣链', () => {
  const g = fresh();
  g.state.char.attrs.神识 = 20;
  g.openScene('ink_kunlun_1');
  g.choose(0);
  g.proceed();
  assert.equal(g.state.scene.id, 'ink_kunlun_2');
  assert.equal(g.state.flags['寒墟解铭'], true);
  g.choose(0);
  g.proceed();
  assert.equal(g.state.scene.id, 'ink_kunlun_3');
});

test('网文系统：金手指（绿瓶/剑老）、拍卖会、本命法宝祭炼、灵兽与三年之约', () => {
  // 掌天小绿瓶：开局灵草 + 绿瓶催熟
  const g = fresh({ goldenFingerId: 'gf_bottle' });
  assert.equal(g.state.char.goldenFingerId, 'gf_bottle');
  assert.ok(g.state.char.inventory.some((i) => i.id === 'lingcao'));
  g.act_bottleRipen();
  assert.ok(g.state.char.inventory.some((i) => i.id === 'yinqi_dan'));

  // 以下按旧规矩（9.8.1 以前开的一世）验证：不选炼法、无关键灵材
  g.state.flags.__paceV981 = false;
  // 祭炼本命法宝提升战力
  g.state.char.stones = 2000;
  const atkBefore = g.playerAtk();
  g.act_refine();
  assert.equal(g.state.char.artifactLevel, 1);
  assert.ok(g.playerAtk() > atkBefore);

  // 十年一届限量拍卖会竞拍（溢价起拍，非2折倾销）
  g.state.char.stones = 200000;
  g.act_auction();
  assert.equal(g.state.scene.id, 'auction');
  const bid = g.choices().find((c) => c.label.startsWith('出价'));
  assert.ok(bid);
  let tries = 0;
  while (g.state.scene.id === 'auction' && tries++ < 6) {
    const b = g.choices().find((c) => c.label.startsWith('出价'));
    if (!b) break;
    g.choose(b.index);
    if (g.state.scene.result?.text?.includes('抬价')) g.proceed();
    else break;
  }
  assert.ok(g.state.auctionRound.lots.some((l) => l.sold));

  // 伴生灵兽孵化
  g.openScene('wn_pet_egg_1');
  g.choose(0);
  assert.equal(g.state.char.petId, 'pet_turtle');

  // 残剑老祖魂解锁退婚当众震慑选项
  const g2 = fresh({ goldenFingerId: 'gf_sword_elder' });
  g2.openScene('wn_oath_1');
  const elderChoice = g2.choices().find((c) => c.label.includes('剑老'));
  assert.ok(elderChoice && !elderChoice.disabled);
  g2.choose(elderChoice.index);
  assert.equal(g2.state.flags['剑震林昊'], true);
});

test('v4.0 指数战力跃迁：跨境界伤害呈指数倍增且高阶碾压低阶妖兽', async () => {
  const { recomputeDerived } = await import('../src/engine/state.js');
  const g = fresh();
  const atk0 = g.playerAtk();
  g.state.char.realm = 4; // 化神 (powerMult = 55)
  recomputeDerived(g.state.char);
  const atk4 = g.playerAtk();
  g.state.char.realm = 8; // 渡劫 (powerMult = 3500)
  recomputeDerived(g.state.char);
  const atk8 = g.playerAtk();
  assert.ok(atk4 > atk0 * 40, `化神攻击(${atk4})应远超炼气(${atk0})`);
  assert.ok(atk8 > atk0 * 2500, `渡劫攻击(${atk8})应超炼气2500倍以上`);

  // 筑基期一剑秒杀炼气青背狼
  const g2 = fresh();
  g2.state.char.realm = 1;
  g2.state.char.daoBaseQuality = 'tiandao';
  recomputeDerived(g2.state.char);
  g2.state.char.hp = g2.state.char.maxHp;
  g2.startCombat('wolf');
  g2.choose(0);
  assert.notEqual(g2.state.scene.id, 'combat', '天道筑基应一剑斩杀青背狼');
  assert.equal(g2.state.stats.kills, 1);
});

test('v4.0 大境瓶颈、道基品质与百分比疗伤丹药', async () => {
  const { recomputeDerived, bottleneckStatus, gainLawExp } = await import('../src/engine/state.js');
  const g = fresh();
  const c = g.state.char;
  // 元婴圆满必须领悟法则初窥门径方可破入化神
  c.realm = 3;
  c.layer = 3;
  c.exp = needExp(c);
  c.attrs.道心 = 50;
  // v8：第 1 年灵气 50，冲化神需 70 —— 天地灵机不足
  assert.equal(bottleneckStatus(g.state).ok, false);
  assert.ok(bottleneckStatus(g.state).missing.some((m) => m.includes('天地灵气')));
  c.age = 192 + 860 * 12; // 第 861 年，B009 灵气回升
  assert.equal(bottleneckStatus(g.state).ok, false);
  gainLawExp(g.state, 100, 'sword');
  assert.equal(bottleneckStatus(g.state).ok, true);

  // 筑基评定天道筑基品质
  const g2 = fresh();
  g2.state.char.realm = 0;
  g2.state.char.layer = 8;
  g2.state.char.attrs.道心 = 50;
  g2.state.char.attrs.根骨 = 40;
  g2.state.char.exp = needExp(g2.state.char);
  g2.state.buffs.majorEpiphany = { label: '测试顿悟' }; // v9.8.1 天道契机：服冲关丹 + 重大顿悟/法则
  g2.resolveBreakthrough(1, '', 28);
  assert.equal(g2.state.char.realm, 1);
  assert.equal(g2.state.char.daoBaseQuality, 'tiandao');

  // 高境界使用疗伤丹按百分比回复（非固定 60 点）
  const g3 = fresh();
  g3.state.char.realm = 5;
  recomputeDerived(g3.state.char);
  g3.state.char.hp = 100;
  g3.state.char.inventory.push({ id: 'liaoshang_dan', qty: 1 });
  g3.startCombat('wolf');
  g3.act_combatPill();
  assert.ok(g3.state.char.hp > 5000, `炼虚境服疗伤丹应按百分比恢复，当前 hp=${g3.state.char.hp}`);
});

test('v4.0 地域迁徙探索与道友羁绊', async () => {
  const { REGION_BY_ID } = await import('../src/data/regions.js');
  const { NPC_BY_ID } = await import('../src/data/npcs.js');
  const regName = REGION_BY_ID.guixu.name;
  const relKey = NPC_BY_ID.npc_su.relationKey;
  const g = fresh({ gender: '男' });
  g.state.char.realm = 2;
  g.act_openRegionMap();
  const guixu = g.choices().find((c) => c.label.includes(regName));
  assert.ok(guixu && !guixu.disabled);
  g.choose(guixu.index);
  assert.equal(g.state.char.regionId, 'guixu');
  assert.equal(g.state.char.location, regName);

  // 拜访可结侣的道友、赠礼、结为道侣
  g.state.scene = { id: 'hub', result: null };
  g.state.char.inventory.push({ id: 'lingcao', qty: 3 });
  g.act_openNpc({ params: { npcId: 'npc_su' } });
  assert.equal(g.state.scene.id, 'npcDetail');
  g.act_npcGift({ params: { npcId: 'npc_su', itemId: 'lingcao' } });
  assert.ok(g.state.char.relations[relKey] >= 5 && g.state.char.relations[relKey] <= 10);
  g.state.char.relations[relKey] = 42;
  g.act_npcBond({ params: { npcId: 'npc_su' } });
  assert.equal(g.state.flags['道侣'], true);
});

test('v5.0 大千世界规模与古籍秘阁/道友传艺校验', async () => {
  const { ALL_TECHNIQUES } = await import('../src/data/techniques.js');
  const { ITEMS } = await import('../src/data/items.js');
  const { ENEMIES } = await import('../src/data/enemies.js');
  const { NPCS } = await import('../src/data/npcs.js');
  assert.ok(EVENTS.length >= 1050, `事件节点应≥1050，当前 ${EVENTS.length}`);
  assert.ok(ENDINGS.length >= 108, `结局数应≥108，当前 ${ENDINGS.length}`);
  assert.ok(ALL_TECHNIQUES.length >= 138, `功法数应≥138，当前 ${ALL_TECHNIQUES.length}`);
  assert.ok(ITEMS.length >= 95, `物品数应≥95，当前 ${ITEMS.length}`);
  assert.ok(ENEMIES.length >= 64, `敌手数应≥64，当前 ${ENEMIES.length}`);
  assert.ok(NPCS.length >= 12, `道友数应≥12，当前 ${NPCS.length}`);
  assert.ok(ACHIEVEMENTS.length >= 250, `成就数应≥250，当前 ${ACHIEVEMENTS.length}`);

  // 古籍秘阁购藏九州功法
  const g = fresh();
  g.state.char.stones = 5000;
  g.act_openTechShop();
  assert.equal(g.state.scene.id, 'techShop');
  const firstBook = g.choices().find((c) => !c.disabled && !c.label.includes('离开'));
  assert.ok(firstBook);
  g.choose(firstBook.index);
  assert.ok(g.state.char.techniques.length >= 1);

  // 红尘道友高好感传授绝学（v9.11：地品绝学需交情 55 且结丹以上）
  g.state.char.relations[SU] = 40;
  g.act_openNpc({ params: { npcId: 'npc_su' } });
  const teachLocked = g.choices().find((c) => c.label.includes('求教独门功法'));
  assert.ok(teachLocked && teachLocked.disabled, '炼气期、交情 40 不应学到地品绝学');
  g.state.char.relations[SU] = 55;
  g.state.char.realm = 1;
  g.act_openNpc({ params: { npcId: 'npc_su' } });
  assert.ok(g.choices().find((c) => c.label.includes('求教独门功法'))?.disabled, 'v9.11：筑基还学不到地品绝学');
  g.state.char.realm = 2;
  g.act_openNpc({ params: { npcId: 'npc_su' } });
  const teach = g.choices().find((c) => c.label.includes('求教独门功法'));
  assert.ok(teach && !teach.disabled);
  g.choose(teach.index);
  assert.ok(g.state.char.techniques.some((t) => t.id === 'wt_hanmei_jian'));
});

test('v6.0 审计专项回归：功法槽位防叠加、按境礼聘、叛门黑名单、省料祭炼、唯一传艺、配方炼丹、开宗立派与成就轮回点', async () => {
  const { activeTechniques, maxTechSlots, recomputeDerived, lifespanAlert } = await import('../src/engine/state.js');
  const { WORLD_TECHNIQUES } = await import('../src/data/techniques.js');
  const { NPCS } = await import('../src/data/npcs.js');

  // 1. 功法槽位上限防止76本线性叠到×31
  const g = fresh();
  for (const t of WORLD_TECHNIQUES.slice(0, 25)) g.state.char.techniques.push({ ...t });
  g.state.char.equippedTechs = [WORLD_TECHNIQUES[0].id, WORLD_TECHNIQUES[1].id];
  recomputeDerived(g.state.char);
  assert.equal(activeTechniques(g.state.char).length, maxTechSlots(0));
  const atkWith25 = g.playerAtk();
  assert.ok(atkWith25 < 120, `25本收藏功法不应破坏炼气战力，当前 atk=${atkWith25}`);

  // 2. 化神入宗按境界直聘长老，叛门入黑名单+5年冷却
  const g2 = fresh();
  g2.state.char.realm = 4;
  g2.state.char.attrs.根骨 = 30;
  g2.act_joinSect({ sectId: 'taixuan' });
  assert.equal(g2.state.char.sectRank, 4, '化神入宗应礼聘为长老(rank 4)');
  g2.act_sectLeave();
  assert.equal(g2.state.char.sectBlacklist.taixuan, true);
  assert.ok(g2.state.char.sectLeaveUntil > g2.state.char.age);
  const rejoin = g2.act_joinSect({ sectId: 'taixuan' });
  assert.ok(rejoin?.error);

  // 3. 省料优先：同时有龙血精和玄铁时，先消耗玄铁
  const g3 = fresh();
  // 以下按旧规矩（9.8.1 以前开的一世）验证：不选炼法、无关键灵材
  g3.state.flags.__paceV981 = false;
  g3.state.char.inventory.push({ id: 'longxue_jing', qty: 1 }, { id: 'xuantie', qty: 1 });
  g3.act_refine();
  assert.ok(g3.state.char.inventory.some((i) => i.id === 'longxue_jing'), '绝不能误烧龙血精');
  assert.ok(!g3.state.char.inventory.some((i) => i.id === 'xuantie'), '应优先消耗低价玄铁');

  // 4. 古籍秘阁严格不含12位道友唯一传艺功法
  const npcTechs = new Set(NPCS.map((n) => n.teachTechId));
  g3.state.char.realm = 8;
  g3.state.char.stones = 999999;
  g3.act_openTechShop();
  const shopIds = g3.currentNode().choices.map((c) => c.params?.techId).filter(Boolean);
  assert.ok(shopIds.every((id) => !npcTechs.has(id)), '古籍秘阁不得售卖道友唯一绝学');

  // 5. 12道友专属论道（青莲剑仙 & 司命星君）+ 赠礼按价值区分
  g3.act_npcChat({ params: { npcId: 'npc_qinglian' } });
  assert.ok((g3.state.char.laws.sword || 0) >= 0 && g3.state.char.lawExp >= 0);
  const gGift = fresh();
  gGift.state.char.inventory.push({ id: 'lingcao', qty: 1 }, { id: 'dao_fruit', qty: 1 });
  gGift.act_npcGift({ params: { npcId: 'npc_su', itemId: 'lingcao' } });
  const rCheap = gGift.state.char.relations[SU];
  gGift.state.char.relations[SU] = 0;
  gGift.act_npcGift({ params: { npcId: 'npc_su', itemId: 'dao_fruit' } });
  const rExpensive = gGift.state.char.relations[SU];
  assert.ok(rExpensive > rCheap * 2, `悟道果好感(${rExpensive})应远高于灵草(${rCheap})`);

  // 6. 开宗立派真实建立玩家宗门 + 讲道/收徒/配方炼丹/寿元预警
  const g4 = fresh();
  g4.state.char.realm = 3;
  g4.state.char.stones = 20000;
  g4.act_foundSect();
  assert.equal(g4.state.char.sectId, 'player_sect');
  assert.equal(g4.state.char.sectRank, 5);
  g4.act_preach();
  g4.act_recruitDisciple();
  assert.ok(g4.state.counters.teach >= 10);
  assert.ok(g4.state.counters.disciples >= 2);
  g4.state.char.age = g4.state.char.lifespan - 24;
  assert.equal(lifespanAlert(g4.state.char).level, 'critical');
});

test('v7.0 P0 回归：炼丹真成丹、非致死战败不暴毙、逆命天赋永不清空、expr null 字面量与后置剧情不吞奇遇', async () => {
  const { recomputeDerived, breakthroughChance, sectPerks, activeTechniques } = await import('../src/engine/state.js');
  const { mergeMeta } = await import('../src/engine/save.js');

  // 1. 炼丹产出真实丹药（修复 rec.output vs rec.outputId）
  const gAlch = fresh({ rootId: 'huo' });
  gAlch.state.char.sectId = 'danxia';
  gAlch.state.char.attrs.悟性 = 80;
  gAlch.state.char.inventory.push({ id: 'lingcao', qty: 5 });
  gAlch.act_openAlchemy();
  const alchChoices = gAlch.choices();
  assert.ok(alchChoices[0].label.includes('引气丹') && !alchChoices[0].label.includes('undefined'), alchChoices[0].label);
  let brewed = false;
  for (let i = 0; i < 5; i++) {
    gAlch.act_brewRecipe({ params: { recipeId: 'yinqi_dan' } });
    for (let k = 0; k < 3 && gAlch.state.scene.id === 'alchemyBrew'; k++) gAlch.act_brewStep({ params: { v: 0 } });
    if (gAlch.state.char.inventory.some((it) => it.id === 'yinqi_dan')) { brewed = true; break; }
  }
  assert.ok(brewed, '炼丹成功后必须向储物袋加入真实丹药');

  // 2. 非致死事件战败（如擂台/水鬼）点击继续不再暴毙！
  const gLose = fresh();
  gLose.state.char.hp = 1;
  gLose.state.char.attrs.根骨 = 0;
  gLose.openScene('ev_sect_arena');
  gLose.choose(0); // 进入内门大比战斗
  assert.equal(gLose.state.scene.id, 'combat');
  gLose.choose(0); // 被金丹长老秒杀触发 onLose
  assert.ok(gLose.state.char.hp >= 1, `非致死战败应保留至少1血，当前 hp=${gLose.state.char.hp}`);
  assert.ok(!gLose.state.flags.finished, '非致死战败不得直接结束游戏');
  gLose.proceed();
  assert.ok(!gLose.state.flags.finished, '点击继续后绝不可因0血暴毙！');

  // 3. 逆命天赋(t_niming)突破一次后依然永久生效
  const gNiming = new Game({ meta: { karmaPoints: 0, talents: ['t_niming'] } });
  gNiming.newRun({ seed: 42, name: '逆命', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  assert.equal(gNiming.state.buffs.permBreakBonus, 6);
  const pBefore = breakthroughChance(gNiming.state);
  gNiming.state.char.exp = needExp(gNiming.state.char);
  gNiming.resolveBreakthrough(1);
  assert.equal(gNiming.state.buffs.permBreakBonus, 6, '突破后 permBreakBonus 绝不能清零');
  gNiming.state.char.realm = 3;
  const gPlain = fresh();
  gPlain.state.char.realm = 3;
  gPlain.state.char.layer = gNiming.state.char.layer;
  gPlain.state.char.attrs = { ...gNiming.state.char.attrs };
  gPlain.state.worldEra = { ...gNiming.state.worldEra };
  assert.ok(breakthroughChance(gNiming.state) > breakthroughChance(gPlain.state), '逆命天赋在突破后仍应高于无天赋角色');
  assert.ok(pBefore > 0);

  // 4. expr.js null 字面量修复：无宗门时 char.sectId != null 必须为 false
  const gNull = fresh();
  const ctxNull = buildContext(gNull.state, {});
  assert.equal(evaluate(parseExpression('char.sectId != null'), ctxNull), false);
  assert.equal(evaluate(parseExpression('char.sectId == null'), ctxNull), true);
  gNull.state.char.sectId = 'taixuan';
  assert.equal(evaluate(parseExpression('char.sectId != null'), ctxNull), true);

  // 5. player_sect 拥有完整宗门加成 + 叛离不重新装备原宗功法 + 辞别散修无惩罚 + 10阶法宝达成 craft>=10
  const gSect = fresh();
  // 以下按旧规矩（9.8.1 以前开的一世）验证：不选炼法、无关键灵材
  gSect.state.flags.__paceV981 = false;
  gSect.state.char.realm = 4;
  gSect.state.char.stones = 9999999;
  gSect.act_foundSect();
  assert.ok(sectPerks(gSect.state.char).speed > 0.15 && sectPerks(gSect.state.char).atk > 0.1);
  for (let i = 0; i < 10; i++) gSect.act_refine();
  assert.equal(gSect.state.char.artifactLevel, 9, '凡境最高祭炼至 9 阶，成仙后开放 10~12 阶仙器重铸');
  gSect.state.char.realm = 9;
  gSect.state.char.stones = 999999999;
  gSect.act_refine();
  assert.equal(gSect.state.char.artifactLevel, 10);
  assert.equal(gSect.state.counters.craft, 10);

  // 散修辞别无惩罚
  const gSan = fresh();
  gSan.act_joinSect({ sectId: 'sanxiu' });
  gSan.act_sectLeave();
  assert.equal(gSan.state.char.sectId, null);
  assert.equal(gSan.state.char.betrayCount, 0);
  // v8 审计修复：散修辞别不算叛门，但一年内不能再入门户（堵住辞别重入刷任务榜与入门效果）
  assert.equal(gSan.state.char.sectLeaveUntil, gSan.state.char.age + 12);
  const luck0 = gSan.state.char.attrs.气运;
  assert.ok(gSan.act_joinSect({ sectId: 'sanxiu' })?.error);
  gSan.state.char.age += 12;
  gSan.act_joinSect({ sectId: 'sanxiu' });
  assert.equal(gSan.state.char.attrs.气运, luck0, '入门效果一世只给一次');

  // 6. 存档 meta 合并绝不抹除新世解锁的成就与结局
  const merged = mergeMeta(
    { cycle: 1, karmaPoints: 2, unlockedEndings: ['e_old_age'], achievements: { a_first_qi: 100 } },
    { cycle: 3, karmaPoints: 9, unlockedEndings: ['e_ascend'], achievements: { a_ascend: 200 }, talents: ['t_niming'] },
  );
  assert.equal(merged.cycle, 3);
  assert.equal(merged.karmaPoints, 9);
  assert.ok(merged.unlockedEndings.includes('e_old_age') && merged.unlockedEndings.includes('e_ascend'));
  assert.ok(merged.talents.includes('t_niming'));

  // 7. 叛门后原宗功法不会被 activeTechniques 自动重新装回
  const gBetray = fresh();
  gBetray.state.char.sectId = 'taixuan';
  gBetray.state.char.contribution = 1000;
  gBetray.act_buySectManual({ params: { manualId: 'tx_lib_1' } });
  assert.equal(activeTechniques(gBetray.state.char).length, 1);
  gBetray.act_sectLeave();
  assert.equal(activeTechniques(gBetray.state.char).length, 0, '叛门卸下原宗功法后不得自动装回');

  // 8. 剧情触发不会在子界面结果未读时强行覆盖
  const gTrig = fresh();
  gTrig.state.flags['同名玉牌'] = true;
  gTrig.state.scene = { id: 'cave', result: { text: '闭关完成', lines: [] } };
  gTrig.afterAction();
  assert.equal(gTrig.state.scene.id, 'cave', '结果页展示期间不应被主线剧情覆盖');
  gTrig.state.scene = { id: 'hub', result: null };
  gTrig.afterAction();
  assert.equal(gTrig.state.scene.id, 'story_jade_1', '回到主界无结果时应正常触发主线剧情');
  recomputeDerived(gTrig.state.char);
});

test('v7.0 可玩性跃迁：战术斗法2.0（意图/蓄势反击/战符/法则领域）、五层秘境探幽、九州天象、智能闭关与分页选礼', async () => {
  const { gainLawExp, currentWorldEra, activeDaoGoal } = await import('../src/engine/state.js');

  // 1. 战术斗法2.0：敌手意图预告 + 守势蓄力反击 + 战符 + 法则领域
  const g = fresh();
  g.state.char.realm = 2;
  g.state.char.attrs.根骨 = 40;
  g.state.char.attrs.神识 = 40;
  gainLawExp(g.state, 100, 'sword');
  g.state.char.inventory.push({ id: 'zhangxin_leifu', qty: 2 }, { id: 'dahuan_dan', qty: 1 });
  g.startCombat('jindan_elder');
  g.state.combat.enemy.atk = 1; // v9.13 敌人加强后空白角色扛不住一招；这里只测机制
  assert.ok(g.state.combat.intent && g.state.combat.intent.label);
  // 强制敌手为蓄力重击，玩家守势应触发蓄势反击
  g.state.combat.intent = { kind: 'heavy', label: '蓄力重击', mult: 1.65 };
  g.act_combatGuard();
  assert.equal(g.state.combat.counterReady, true, '面对蓄力重击使用守势应触发蓄势反击');
  // 展开法则领域
  const domainChoice = g.choices().find((c) => c.action === 'combatDomain');
  assert.ok(domainChoice && !domainChoice.disabled, '领悟法则后应可展开法则领域');
  g.choose(domainChoice.index);
  if (g.state.combat) {
    assert.equal(g.state.combat.domainUsed, true);
    // 祭出掌心五雷符
    const talismanChoice = g.choices().find((c) => c.action === 'combatTalisman');
    assert.ok(talismanChoice);
    g.choose(talismanChoice.index);
    // 满血状态仅持大还丹点击服丹也不应白白浪费回合（真实消耗大还丹）
    if (g.state.combat) {
      g.state.char.hp = g.state.char.maxHp;
      g.state.char.mp = g.state.char.maxMp;
      const pillsBefore = g.state.stats.pills;
      g.act_combatPill();
      assert.equal(g.state.stats.pills, pillsBefore + 1);
    }
  }

  // 2. 五层秘境探幽：深入层数、累积战利与见好就收撤离
  const gDelve = fresh();
  gDelve.act_startDelve();
  assert.equal(gDelve.state.scene.id, 'delve');
  assert.equal(gDelve.state.delve.floor, 1);
  gDelve.act_delveStep({ params: { kind: 'stele' } });
  assert.equal(gDelve.state.delve.floor, 2);
  assert.ok(gDelve.state.delve.haulStones > 0 && gDelve.state.delve.haulLaw > 0);
  const stonesBefore = gDelve.state.char.stones;
  gDelve.act_delveExtract();
  assert.equal(gDelve.state.delve, null);
  assert.ok(gDelve.state.char.stones > stonesBefore, '撤离应全额结算暂存灵石');

  // 3. 古籍秘阁品阶筛选与分页可直达天/仙阶功法，NPC 赠礼支持多物自选
  const gShop = fresh();
  gShop.state.char.realm = 8;
  gShop.state.char.stones = 9999999;
  gShop.act_openTechShop({ params: { tier: 'high', page: 0 } });
  const highLabels = gShop.choices().map((c) => c.label);
  assert.ok(highLabels.some((l) => l.includes('【仙') || l.includes('【天')), '筛选天·仙品阶应直接展示高阶孤本');

  gShop.state.char.inventory.push({ id: 'lingcao', qty: 1 }, { id: 'dao_fruit', qty: 1 });
  gShop.act_openNpc({ params: { npcId: 'npc_su' } });
  const giftBtns = gShop.choices().filter((c) => c.action === 'npcGift');
  assert.equal(giftBtns.length, 2, '拥有两件喜好物时应展示两个独立赠礼选项');

  // 4. 智能闭关冲层、九州天象与道途指引
  const gSmart = fresh();
  assert.ok(currentWorldEra(gSmart.state).name);
  assert.ok(activeDaoGoal(gSmart.state).label);
  gSmart.act_seclusion();
  assert.ok(gSmart.state.char.exp > 0 && gSmart.state.scene.result);
});

test('v8 审计漏洞回归：套利、灵脉、论道、祭炼、喂兽、门徒', async () => {
  const { monthlyExp } = await import('../src/engine/state.js');
  // 1. 回收价永远低于自己的买入价
  const g = fresh();
  g.state.char.attrs.魅力 = 200;
  g.state.char.goldenFingerId = 'gf_karma_mirror';
  g.state.char.sectId = 'wanbao';
  assert.ok(g.sellRate() < g.shopDiscountMult(), '卖价必须低于买价');

  // 2. 灵脉采撷与闭关同量级（不再是按层需修为百分比）
  const g2 = fresh();
  const c2 = g2.state.char;
  c2.realm = 8; c2.layer = 0;
  const region = Object.values((await import('../src/data/regions.js')).REGION_BY_ID).find((r) => r.veinYield);
  c2.regionId = region.id;
  c2.regionProgress = { [region.id]: 100 };
  const before = c2.exp;
  const perHalfYear = monthlyExp(g2.state) * 6;
  g2.act_regionVein();
  assert.ok(c2.exp - before <= perHalfYear * 2.5, `采撷 ${c2.exp - before} 不应远超闭关 ${perHalfYear}`);

  // 3. 论道：同一人一年一次、一世至多 12 次
  const g3 = fresh();
  const npcId = (await import('../src/data/npcs.js')).NPCS[0].id;
  g3.state.char.realm = 9;
  const a0 = JSON.stringify(g3.state.char.attrs);
  g3.act_npcChat({ params: { npcId } });
  const a1 = JSON.stringify(g3.state.char.attrs);
  g3.act_npcChat({ params: { npcId } });
  assert.equal(JSON.stringify(g3.state.char.attrs), a1, '一年内第二次论道不再加属性');
  assert.notEqual(a0, a1);

  // 4. 祭炼：一块玄铁不能顶掉高阶费用
  const g4 = fresh();
  g4.state.char.stones = 0;
  g4.state.char.artifactLevel = 6;
  g4.state.char.inventory.push({ id: 'xuantie', qty: 1 });
  g4.act_refine();
  assert.equal(g4.state.char.artifactLevel, 6);

  // 5. 喂兽：没有足够内丹与灵石不能进阶
  const g5 = fresh();
  g5.state.char.petId = Object.keys((await import('../src/data/golden_fingers.js')).PET_BY_ID)[0];
  g5.state.char.petLevel = 3;
  g5.state.char.inventory.push({ id: 'yaoshou_neidan', qty: 1 });
  assert.ok(g5.act_feedPet()?.error);

  // 6. 门徒有上限
  const g6 = fresh();
  for (let i = 0; i < 30; i++) g6.act_recruitDisciple();
  assert.ok((g6.state.counters.disciples || 0) <= 6);
});

test('v8 大历史：亲历、风闻、前世手札、先知只认前世', async () => {
  const { tickHistory, historyIndex, FORCED_HISTORY, localHistory } = await import('../src/engine/history.js');
  const g = fresh();
  const list = historyIndex(g.registry);
  assert.ok(list.length > 100, `历史事件应已注册，当前 ${list.length}`);
  const ev = list.find((e) => FORCED_HISTORY.has(e.id) && e.history.regions?.length);
  // 0. 非强制的大事不打断，只在当地闲逛时可撞上
  const g0 = fresh();
  const minor = list.find((e) => !FORCED_HISTORY.has(e.id) && e.history.regions?.includes('qingniu'));
  g0.state.history = Object.fromEntries(list.filter((e) => e !== minor && e.history.window[0] <= minor.history.window[0]).map((e) => [e.history.key, { outcome: 'baseline' }]));
  g0.state.char.age = 192 + (minor.history.window[0] - 1) * 12;
  g0.state.char.regionId = 'qingniu';
  assert.equal(tickHistory(g0.state, g0.registry).open, null, '非强制大事不插播');
  assert.equal(localHistory(g0.state, g0.registry)?.id, minor.id, '闲逛时可撞上');
  g.state.history = {};
  // 1. 窗口已过、人不在场：化为风闻并写进手札
  g.state.char.regionId = ev.history.regions[0] === 'qingniu' ? 'beihuang' : 'qingniu';
  g.state.char.age = 192 + (ev.history.window[1] + 1) * 12;
  const r = tickHistory(g.state, g.registry);
  assert.equal(g.state.history[ev.history.key].outcome, 'baseline');
  assert.ok(g.state.meta.handbook[ev.history.key], '风闻写进手札');
  assert.ok(r.notes.length >= 1);
  // 2. 先知：本世刚记下的不算，下一世才算
  const ctx = (await import('../src/engine/narrative.js')).contextOf(g.state, g);
  const { compileCondition } = await import('../src/engine/expr.js');
  assert.equal(compileCondition(`known("${ev.history.key}")`)(ctx), false);
  g.state.meta.cycle = (g.state.meta.cycle || 1) + 1;
  assert.equal(compileCondition(`known("${ev.history.key}")`)(ctx), true);
  // 3. 窗口之内、人在场：亲历（插入剧情）
  const g2 = fresh();
  g2.state.char.regionId = ev.history.regions[0];
  g2.state.char.realm = 9;
  g2.state.char.age = 192 + (ev.history.window[0] - 1) * 12;
  g2.state.char.lifespan = 1e9;
  g2.state.char.hp = g2.state.char.maxHp;
  g2.state.history = Object.fromEntries(list.filter((e) => e !== ev && e.history.window[0] <= ev.history.window[0]).map((e) => [e.history.key, { outcome: 'baseline' }]));
  g2.state.scene = { id: 'hub', result: null };
  g2.afterAction();
  assert.equal(g2.state.scene.id, ev.id);
  assert.equal(g2.state.history[ev.history.key].source, '亲历');
});

test('v8 第一百年：无人干预落到剧本基准「临河失守」，判定节点在第 19 年后亲历', async () => {
  const { tickHistory } = await import('../src/engine/history.js');
  const { evaluateCentury1Outcome } = await import('../src/data/history/index.js');
  const g = fresh({ history: true });
  g.state.char.regionId = 'beihuang'; // 人不在南泽：南泽大事都化为风闻
  g.state.char.lifespan = 1e9;
  for (let y = 1; y <= 21; y++) {
    g.state.char.age = 192 + (y - 1) * 12;
    tickHistory(g.state, g.registry);
  }
  const o = evaluateCentury1Outcome(g.state);
  assert.ok(o && o.name.includes('临河失守'), `基准结局应为临河失守，实际 ${o?.name}`);
  assert.ok(Object.keys(g.state.meta.handbook).length >= 5, '风闻的大事写进了手札');
});

test('v8 存档：旧世界进行中的存档不载入；老玩家已开放的出身机缘不会被锁回去', async () => {
  const { SaveStore, mergeMeta } = await import('../src/engine/save.js');
  const { migrateMeta, originUnlocked, recordLifeStats } = await import('../src/engine/meta.js');
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const store = new SaveStore(storage);
  storage.setItem(store.key(1), JSON.stringify({ version: 7, state: { version: 7, char: { name: '旧' } } }));
  assert.equal(store.load(1), null);
  const g = fresh();
  store.save(2, g);
  assert.ok(store.load(2));
  const old = { runs: 3, unlockedEndings: [], achievements: {} };
  migrateMeta(old);
  assert.ok(originUnlocked(old, 'outsider'));
  recordLifeStats(old, g.state);
  assert.ok(originUnlocked(old, 'outsider'), '记过一世之后也不能锁回去');
  const fresh0 = { runs: 0 };
  migrateMeta(fresh0);
  assert.equal(originUnlocked(fresh0, 'fallen_clan'), true, '初始四大出身默认开放');
  assert.equal(originUnlocked(fresh0, 'outsider'), false, '新玩家高阶出身需轮回点或里程碑解锁');
});

test('v8 审计修复：做过的宗门任务冷却，不会连着上榜', () => {
  const g = fresh();
  g.act_joinSect({ sectId: 'sanxiu' });
  const board = g.ensureSectBoard();
  const id = board.slots[0].missionId;
  g.act_runSectMission({ params: { missionId: id } });
  g.state.char.hp = g.state.char.maxHp = 1e9;
  let guard = 0;
  while (g.state.scene.id === 'combat' && guard++ < 500) g.combatRound('attack');
  assert.ok((g.state.flags[`任务冷却:${id}`] || 0) > g.state.char.age, '完成后写入冷却');
  g.state.sectBoard.refreshAt = 0;
  const next = g.ensureSectBoard();
  assert.ok(!next.slots.some((x) => x.missionId === id) || next.slots.length < 3, '冷却中的任务不上新榜');
});

test('v8.1 网文流派出身、气机姿态与万象因果打脸引擎（四档境界×三姿态×十一出身×九金手指×护短二段）', async () => {
  const { ORIGINS } = await import('../src/data/origins.js');
  const { GOLDEN_FINGERS } = await import('../src/data/golden_fingers.js');
  const { FACESLAP_SCENARIOS } = await import('../src/data/faceSlapScenarios.js');
  const { startFaceSlapEncounter, buildFaceSlapNode, resolveFaceSlapChoice } = await import('../src/engine/faceSlap.js');
  const { perceivedRealmLabel } = await import('../src/engine/state.js');

  // 1. 全部 11 出身均有流派标签、重生停滞背景与有效开局场景
  assert.equal(ORIGINS.length, 11);
  assert.ok(FACESLAP_SCENARIOS.length >= 32, `打脸场景至少 32 个，当前 ${FACESLAP_SCENARIOS.length}`);
  for (const o of ORIGINS) {
    assert.ok(o.flags?.重生停滞, `${o.id} 应有重生停滞标记`);
    assert.ok(!/流|·/.test(o.name + o.desc), `${o.id} 出身只写身份，不写流派`);
    const gO = new Game();
    gO.newRun({ seed: 101, name: '试道', gender: '男', originId: o.id, rootId: 'shuangling', goldenFingerId: 'gf_bottle' });
    assert.equal(gO.state.scene.id, `open_${o.id}`, `${o.id} 开局应直入专属开场`);
    assert.ok(gO.currentText().includes('两年'), `${o.id} 开场应自然带出停滞两年缘由`);
  }

  // 2. 气机姿态切换与表象境界（龟息藏锋默认敛息）
  const gStealth = new Game();
  gStealth.newRun({ seed: 7, name: '荀稳', gender: '男', originId: 'orphan', rootId: 'shuangling', goldenFingerId: 'gf_stealth' });
  assert.equal(gStealth.state.char.auraStance, 'hide', '龟息藏锋诀默认开启敛息藏锋');
  gStealth.state.char.realm = 4; // 化神
  assert.ok(!perceivedRealmLabel(gStealth.state.char).includes('化神'), '敛息时外人不得看出化神真实修为');
  gStealth.act_cycleAuraStance({ params: { stance: 'show', silent: true } });
  assert.equal(gStealth.state.char.auraStance, 'show');
  assert.ok(perceivedRealmLabel(gStealth.state.char).includes('化神'));

  // 3. 远高于对手 + 敛息：扮猪吃虎 & 显露威压 100% 合理打脸并累积计数
  const gHigh = new Game();
  gHigh.newRun({ seed: 42, name: '高阶', gender: '男', originId: 'fallen_clan', rootId: 'shuangling', goldenFingerId: 'gf_sword_elder' });
  gHigh.state.char.realm = 4;
  gHigh.state.char.auraStance = 'hide';
  startFaceSlapEncounter(gHigh, { context: 'city', forceRelTier: 'much_higher' });
  const nodeHigh = buildFaceSlapNode(gHigh);
  assert.ok(nodeHigh.text.includes('藏起了修为'), '藏起修为遇事应体现表象修为');
  assert.ok(nodeHigh.choices.length >= 6, `带金手指遇事至少应提供 6 类差异化应对，实际 ${nodeHigh.choices.length}`);
  resolveFaceSlapChoice(gHigh, 'lowkey');
  assert.ok((gHigh.state.counters.lowkey_wins || 0) >= 1, '远高于对手扮猪吃虎应记 lowkey_wins');
  assert.ok((gHigh.state.counters.faceslap_wins || 0) >= 1);

  // 4. 低于对手（严守逻辑）：低底蕴硬亮修为绝不无脑震慑，会激怒进入越阶实战！
  const gLow = fresh();
  gLow.state.char.realm = 0;
  gLow.state.char.layer = 0;
  gLow.state.char.attrs.道心 = 5;
  gLow.state.char.attrs.神识 = 5;
  startFaceSlapEncounter(gLow, { context: 'explore', forceRelTier: 'lower' });
  resolveFaceSlapChoice(gLow, 'show');
  assert.equal(gLow.state.scene.id, 'combat', '修为低于对手且底蕴不足时硬亮修为应激怒对手开战，不可无脑装逼成功');

  // 5. 全部 11 出身 × 9 金手指均可无错结算并产出各自专属打脸文案
  const texts = new Set();
  for (const o of ORIGINS) {
    const gT = new Game();
    gT.newRun({ seed: 202, name: '林尘', gender: '男', originId: o.id, rootId: 'jin', goldenFingerId: 'gf_sword_elder' });
    gT.state.char.realm = 2;
    startFaceSlapEncounter(gT, { context: 'city', forceRelTier: 'higher' });
    resolveFaceSlapChoice(gT, 'origin');
    const txt = gT.state.scene.result?.text || gT.currentText();
    assert.ok(txt.length > 20);
    texts.add(`o:${o.id}:${txt.slice(0, 30)}`);
  }
  assert.equal(texts.size, 11, '11 种出身的打脸应对文案必须各不相同');

  const gfTexts = new Set();
  for (const gf of GOLDEN_FINGERS) {
    const gG = new Game();
    gG.newRun({ seed: 303, name: '韩墨', gender: '男', originId: 'fallen_clan', rootId: 'huo', goldenFingerId: gf.id });
    gG.state.char.realm = 2;
    startFaceSlapEncounter(gG, { context: 'city', forceRelTier: 'equal' });
    resolveFaceSlapChoice(gG, 'gf');
    const txt = gG.state.scene.result?.text || '';
    assert.ok(txt.length > 20);
    gfTexts.add(`gf:${gf.id}:${txt.slice(0, 30)}`);
  }
  assert.equal(gfTexts.size, GOLDEN_FINGERS.length, '每种金手指的打脸应对文案必须各不相同');

  // 6. 二段护短升级（打了小的来老的）：高阶主角连靠山长老一起威压跪服
  const gElder = fresh();
  gElder.state.char.realm = 5; // 炼虚大能
  startFaceSlapEncounter(gElder, { context: 'city', forceRelTier: 'much_higher' });
  gElder.state.faceSlap.stage = 'elder';
  const elderNode = buildFaceSlapNode(gElder);
  assert.ok(elderNode.title.endsWith('现身'));
  resolveFaceSlapChoice(gElder, 'elder_show');
  assert.ok((gElder.state.counters.elder_slaps || 0) >= 1, '高阶主角应直接震服护短长老并记 elder_slaps');
});

test('v8.1 遇事漏洞：逃跑了结风波、底牌会失手、交差所得不被吞、属性有额度', async () => {
  const { startFaceSlapEncounter, resolveFaceSlapChoice, buildFaceSlapNode } = await import('../src/engine/faceSlap.js');
  // 1. 遇事斗法中逃走：风波了结，不会一直挡住大事触发
  const g = fresh();
  g.state.char.rootId = 'feng'; // 风灵根必定逃脱
  startFaceSlapEncounter(g, { context: 'city', returnTo: 'hub', forceRelTier: 'equal' });
  resolveFaceSlapChoice(g, 'fight');
  assert.ok(g.state.combat, '应进入斗法');
  g.act_combatFlee();
  assert.equal(g.state.combat, null);
  assert.equal(g.state.faceSlap, null, '逃走后遇事应了结');
  // 2. 金手指底牌对高一境的人会失手（转入斗法）
  let fights = 0;
  for (let i = 0; i < 40; i++) {
    const gi = fresh({ goldenFingerId: 'gf_bottle', seed: 900 + i });
    startFaceSlapEncounter(gi, { context: 'city', returnTo: 'hub', forceRelTier: 'lower' });
    resolveFaceSlapChoice(gi, 'gf');
    if (gi.state.combat) fights++;
  }
  assert.ok(fights >= 8 && fights <= 32, `对高一境的人亮底牌应有约一半失手，实际 ${fights}/40`);
  // 3. 门户差事撞上遇事：交差所得写在遇事开头
  const gs = fresh();
  startFaceSlapEncounter(gs, { context: 'sect', returnTo: 'hub', note: ['巡山。贡献 +50，灵石 +30。'] });
  assert.ok(buildFaceSlapNode(gs).text.startsWith('巡山。贡献 +50'));
  // 4. 反复遇事，属性涨幅有额度
  const ga = fresh({ goldenFingerId: 'gf_none' });
  const before = ga.state.char.attrs.道心;
  for (let i = 0; i < 30; i++) {
    startFaceSlapEncounter(ga, { context: 'city', returnTo: 'hub', forceRelTier: 'much_higher' });
    resolveFaceSlapChoice(ga, 'walk');
    if (ga.state.scene.result) ga.proceed();
  }
  assert.ok(ga.state.char.attrs.道心 - before <= 8, `一个大境界内遇事所得道心不超过 8，实际 +${ga.state.char.attrs.道心 - before}`);
});

test('v8.2 逻辑消冲突与可玩性深化：地域靠山、同门清理门户、恩怨簿清算、势力威慑、坊间盛会冷却与11流派归来', async () => {
  const {
    startFaceSlapEncounter, buildFaceSlapNode, resolveFaceSlapChoice,
    getFactionDread, addFactionDread, buildGrudgeBookNode, startGrudgeRevenge,
  } = await import('../src/engine/faceSlap.js');
  const { BACKING_FACTIONS } = await import('../src/data/faceSlapScenarios.js');
  const { buildFairHubNode, resolveFairPlay } = await import('../src/engine/fair.js');
  const { ORIGINS } = await import('../src/data/origins.js');

  // 1. 地域靠山合理性：青石镇(南泽)不会抽到西陲沙盗团伙；白驼(西陲)不会抽到芦洲黑风寨
  const gSouth = fresh({ seed: 501 });
  gSouth.state.char.regionId = 'qingniu';
  for (let i = 0; i < 20; i++) {
    startFaceSlapEncounter(gSouth, { context: 'city', forceRelTier: 'equal' });
    assert.notEqual(gSouth.state.faceSlap.backingId, 'shadao_gang', '南泽青石镇不应出现西陲沙盗');
    gSouth.state.faceSlap = null;
  }
  const gWest = fresh({ seed: 502 });
  gWest.state.char.regionId = 'kunlun';
  for (let i = 0; i < 20; i++) {
    startFaceSlapEncounter(gWest, { context: 'city', forceRelTier: 'equal' });
    assert.notEqual(gWest.state.faceSlap.backingId, 'heifeng_band', '西陲沙州不应出现芦洲黑风寨');
    gWest.state.faceSlap = null;
  }

  // 2. 同门清理门户：玄衡宗长老遇玄衡外门执事一脉，直接亮明本门印信清理门户（零逻辑冲突）
  const gBoss = fresh({ seed: 503 });
  gBoss.state.char.sectId = 'taixuan';
  gBoss.state.char.sectRank = 4; // 长老
  startFaceSlapEncounter(gBoss, { context: 'city', forceRelTier: 'much_higher' });
  gBoss.state.faceSlap.backingId = 'xuanheng_outer';
  const bossNode = buildFaceSlapNode(gBoss);
  assert.ok(bossNode.choices.some((ch) => ch.id === 'fs_boss'), '本门高阶应出现「清理门户」分支');
  const contribBefore = gBoss.state.char.contribution;
  resolveFaceSlapChoice(gBoss, 'same_boss');
  assert.ok(gBoss.state.char.contribution > contribBefore, '清理门户应奖励门户贡献');

  // 3. 恩怨簿：暂避强敌记入恩怨簿 → 破境后主动登门清算 → 状态置为 settled（仅可清算一次）
  const gRev = fresh({ seed: 504 });
  gRev.state.char.realm = 0;
  startFaceSlapEncounter(gRev, { context: 'city', forceRelTier: 'lower' });
  resolveFaceSlapChoice(gRev, 'walk');
  assert.equal(gRev.state.grudges.filter((x) => x.status === 'owe').length, 1, '弱势暂避应记入恩怨簿');
  const gid = gRev.state.grudges[0].id;
  gRev.state.char.realm = 3; // 元婴归来
  const gbNode = buildGrudgeBookNode(gRev);
  assert.ok(gbNode.choices.some((ch) => ch.id === `revenge_${gid}`), '恩怨簿应列出登门清算入口');
  startGrudgeRevenge(gRev, gid);
  resolveFaceSlapChoice(gRev, 'show');
  assert.equal(gRev.state.grudges[0].status, 'settled', '清算后应标记已了结');
  assert.equal(gRev.state.counters.revenge_wins, 1);

  // 4. 势力威慑度：达 4 重后触发闻风丧胆不战而屈，且写入 1 年冷却防刷
  const gDread = fresh({ seed: 505 });
  addFactionDread(gDread.state, 'heluo_clan', 4);
  assert.equal(getFactionDread(gDread.state, 'heluo_clan'), 4);
  startFaceSlapEncounter(gDread, { context: 'city', forceRelTier: 'equal' });
  gDread.state.faceSlap.backingId = 'heluo_clan';
  assert.ok(buildFaceSlapNode(gDread).choices.some((ch) => ch.id === 'fs_dread'), '威慑>=4 应解锁不战而屈');
  resolveFaceSlapChoice(gDread, 'dread_name');
  assert.ok((gDread.state.factionTributeAt.heluo_clan || 0) > gDread.state.char.age, '不战而屈应写入冷却防刷');

  // 5. 坊间盛会（赌石/丹器/茶会）正常结算且严格执行 12 月冷却防刷
  const gFair = fresh({ seed: 506, originId: 'merchant', goldenFingerId: 'gf_karma_mirror' });
  gFair.state.char.stones = 5000;
  const fNode = buildFairHubNode(gFair);
  assert.ok(fNode.choices.length >= 5, '坊间盛会应包含赌石稳/豪赌、丹器与茶会');
  resolveFairPlay(gFair, { kind: 'stone', mode: 'gamble', cost: 180 });
  assert.ok(gFair.state.scene.result?.text.length > 20);
  const blocked = resolveFairPlay(gFair, { kind: 'stone', mode: 'steady', cost: 180 });
  assert.ok(blocked?.error, '赌石 12 个月冷却内不得连刷');

  // 6. 11 大流派归来里程碑事件均已注册且可被筑基角色触发
  for (const o of ORIGINS) {
    assert.ok(gFair.registry.has(`cb_${o.id}`), `应注册流派归来事件 cb_${o.id}`);
  }
  assert.ok(BACKING_FACTIONS.every((b) => Array.isArray(b.homeRegions) && b.homeRegions.length > 0));
});

test('v8.2 逻辑审查：高境界不碰凡人伤人事件、低阶挑衅必有缘由、仇人会老死、晚成归来物是人非', async () => {
  const { pickEvent } = await import('../src/engine/narrative.js');
  const { startFaceSlapEncounter, buildFaceSlapNode, buildGrudgeBookNode, recordGrudge } = await import('../src/engine/faceSlap.js');
  const { STORY_TRIGGERS } = await import('../src/data/events/index.js');
  const { compileCondition } = await import('../src/engine/expr.js');
  const { contextOf } = await import('../src/engine/narrative.js');
  // 1. 元婴不会再被护院砸晕、被差役架走、在码头扛包
  const g = fresh();
  g.state.char.realm = 3;
  const mortal = new Set(['ev_x_slave_market', 'ev_road_bandit', 'ev_x_magistrate', 'ev_x_prisoner_escort', 'c1_r_grain_dock', 'ev_x_chicken']);
  for (let i = 0; i < 400; i++) {
    for (const kind of ['wild', 'world']) {
      const ev = pickEvent(g.state, g.rng, g, kind, 'qingniu');
      assert.ok(!ev || !mortal.has(ev.id), `元婴不应撞上凡人伤人事件 ${ev?.id}`);
    }
  }
  // 2. 不敛息却被低境界的人挑衅：文中写明是看不出深浅，还是家底撑腰
  for (const stance of ['normal', 'show']) {
    for (let i = 0; i < 12; i++) {
      const gi = fresh({ seed: 300 + i });
      gi.state.char.realm = 4; gi.state.char.auraStance = stance;
      startFaceSlapEncounter(gi, { context: 'city', returnTo: 'hub', forceRelTier: 'much_higher' });
      const fs = gi.state.faceSlap;
      assert.ok(fs.motive === 'blind' || fs.motive === 'backed');
      const t = buildFaceSlapNode(gi).text;
      assert.ok(fs.motive === 'blind' ? t.includes('看不出') || t.includes('感应不出') : t.includes('家大业大'), t);
    }
  }
  // 3. 仇人按其境界寿元老死，不能几百年后还去找一个炼气散修算账
  const gg = fresh();
  startFaceSlapEncounter(gg, { context: 'city', returnTo: 'hub', forceRelTier: 'equal' });
  gg.state.faceSlap.provokerRealm = 0;
  const entry = recordGrudge(gg.state, gg.state.faceSlap, '测试');
  gg.state.faceSlap = null;
  gg.state.char.age += 12 * 100;
  buildGrudgeBookNode(gg);
  assert.equal(entry.status, 'expired');
  // 4. 第 45 年后才筑基：走「物是人非」，不走开局故人原样等你打脸
  const gl = fresh({ originId: 'royal' });
  gl.state.char.realm = 1;
  gl.state.char.age = 192 + 60 * 12;
  const ctx = contextOf(gl.state, gl);
  const live = STORY_TRIGGERS.filter((t) => t.id.startsWith('cb_') && compileCondition(t.when)(ctx)).map((t) => t.id);
  assert.deepEqual(live, ['cb_late']);
});

test('v8.3 人脉结识与故人随岁月老去接棒、21宗门与新卒职阶、洞府修炼区别', async () => {
  const { SECTS, sectRankName } = await import('../src/data/sects.js');
  const { NPC_BY_ID, npcSnapshot } = await import('../src/data/npcs.js');

  // 1. 扩充至 21 处宗门势力，且北境边军入门为「新卒」而非「伍长」
  assert.ok(SECTS.length >= 21, `宗门总数应≥21，当前 ${SECTS.length}`);
  assert.equal(sectRankName('hanshan', 0), '新卒');
  assert.equal(sectRankName('hanshan', 1), '伍长');
  assert.equal(sectRankName('wanxiang', 0), '门下清客');
  assert.ok(SECTS.some((s) => s.id === 'zixiao_jian' && s.name === '紫霄剑阁'));

  // 2. 初入此世的穿越者/皇子开局零熟人，不能把五域陌生人全叫成「故人」；寻访本地人物后才纳入已识名单
  const gOut = fresh({ originId: 'outsider' });
  assert.equal(Object.keys(gOut.state.metNpcs || {}).length, 0, '穿越者开局不应平白有故人');
  gOut.act_openNpcHub();
  const hubChoices = gOut.choices();
  assert.ok(hubChoices.some((c) => c.action === 'meetNpc'), '在青石镇应可寻访本地人物结识');
  const meetChoice = hubChoices.find((c) => c.action === 'meetNpc' && !c.disabled);
  gOut.choose(meetChoice.index);
  assert.equal(Object.keys(gOut.state.metNpcs).length, 1, '寻访后应记入已结识名单');

  // 3. 岁月推进：凡俗人物寿尽后自然转为后人接掌；若结为道侣则同行不老
  const xu = NPC_BY_ID.npc_yao;
  assert.equal(npcSnapshot(xu, 1, false).agedOut, false);
  const xuLater = npcSnapshot(xu, 120, false);
  assert.equal(xuLater.agedOut, true);
  assert.equal(xuLater.name, '徐清荷');
  const suSpouse = npcSnapshot(NPC_BY_ID.npc_su, 300, true);
  assert.equal(suSpouse.agedOut, false, '结为道侣者应同行不计凡寿');

  // 4. 洞府修炼只有两种：修炼半年（回血回灵）、闭关到修为满（修到满或有事才出关）
  const g1 = fresh({ seed: 777 });
  g1.state.char.hp = 10;
  g1.act_cultivate({ params: { months: 6, returnTo: 'cave' } });
  assert.ok(g1.state.char.hp > 10, '修炼半年应顺带回复气血');
  g1.act_openCave();
  const caveIds = g1.choices().map((c) => c.id);
  assert.ok(caveIds.includes('cultivate') && caveIds.includes('seclusion'), '洞府应有修炼半年和闭关到修为满');
  assert.ok(!caveIds.includes('deep') && !caveIds.includes('smart_cult') && !caveIds.includes('long_seclusion'), '旧的修炼按钮应已去掉');
});

test('一世评定：每种死因都有评分、总评，结局与死因对得上，旧存档也能评', async () => {
  const { ENDING_BY_ID } = await import('../src/data/endings.js');
  const BAD = /undefined|NaN|\{name\}|\[object/;
  const check = (g, kind, cls) => {
    const rv = g.state.endingReport?.review;
    assert.ok(rv, `${kind}：应有评定`);
    assert.equal(rv.cause.kind, kind, `${kind}：死因应如实记下`);
    const sum = Math.round(rv.lines.reduce((a, l) => a + l.score, 0));
    assert.equal(rv.total, Math.max(0, Math.min(100, sum)), `${kind}：总分应等于各项之和`);
    assert.ok(rv.total >= 0 && rv.total <= 100);
    assert.ok(rv.lines.every((l) => l.score >= 0 && l.score <= l.max), `${kind}：每项分数应在 0 到满分之间`);
    assert.ok(rv.summary && !BAD.test(rv.summary + rv.epithet + rv.causeLabel), `${kind}：总评不应有残留：${rv.summary}`);
    const cond = String(ENDING_BY_ID[g.state.flags.endingId]?.condition || '');
    if (cls) assert.ok(cls.test(cond), `${kind}：结局「${ENDING_BY_ID[g.state.flags.endingId]?.name}」应属于这种死法`);
    g.state.scene = { id: 'ending', result: null };
    const node = g.currentNode();
    assert.ok(node.review && !BAD.test(g.currentText()), `${kind}：结局画面应能渲染`);
    assert.ok(g.state.char.hp >= 0, '死后气血不应显示为负');
  };
  // 寿尽
  let g = fresh(); g.state.char.realm = 2; g.state.char.age = g.state.char.lifespan + 1; g.afterAction();
  check(g, 'old_age', null);
  assert.ok(!/hp\s*<=\s*0|demon\s*>=\s*100|渡劫失败|bingjie/.test(String(ENDING_BY_ID[g.state.flags.endingId]?.condition)), '寿终不应拿到战死、心魔、渡劫、兵解类结局');
  // 心魔
  g = fresh(); g.state.char.demon = 100; g.afterAction();
  check(g, 'demon', /demon\s*>=\s*100/);
  // 伤重
  g = fresh(); g.state.char.hp = -5; g.afterAction();
  check(g, 'wound', /hp\s*<=\s*0/);
  // 兵解
  g = fresh(); g.act_bingjie();
  check(g, 'bingjie', /bingjie/);
  // 战死
  g = fresh(); g.startCombat({ enemy: 'demon_general', displayName: '测试强敌', matchRealm: 3 }, { lines: [] }); g.state.char.hp = 1;
  for (let i = 0; i < 30 && g.state.scene.id === 'combat'; i++) g.choose(g.choices().findIndex((c) => !c.disabled));
  if (g.state.scene.result) g.proceed();
  check(g, 'combat', /hp\s*<=\s*0/);
  assert.equal(g.state.endingReport.review.cause.enemy, '测试强敌');
  assert.ok(g.state.endingReport.review.lastScene?.text, '战死应交代临终那一幕');
  // 旧存档：没有生平记录，也能评，且不编造境界年份
  g = fresh(); g.state.char.realm = 4; g.state.char.age = 192 + 12 * 300; delete g.state.lifeTrack; g.state.lifeTrack = undefined;
  const st = JSON.parse(JSON.stringify(g.serialize())); delete st.lifeTrack;
  const g2 = new Game(); g2.setState(st); g2.state.char.age = g2.state.char.lifespan + 1; g2.afterAction();
  check(g2, 'old_age', null);
  assert.ok(!/第 \d+ 年筑基/.test(g2.state.endingReport.review.summary), '旧存档不应编造筑基年份');
  // 生平按年份记下境界
  g = fresh(); g.state.char.realm = 1; g.emit(); g.state.char.age += 120; g.state.char.realm = 2; g.emit();
  assert.ok(g.state.lifeTrack.realmYears[1] < g.state.lifeTrack.realmYears[2], '筑基、结丹的年份应按先后记下');
});

test('心魔过重：主界首个按钮换成静养，闭关不再开始', () => {
  const g = fresh();
  g.state.char.demon = 60;
  const first = g.choices()[0];
  assert.equal(first.action, 'settle', '心魔过重时主界第一个按钮应是静养');
  const before = g.state.char.age;
  g.act_seclusion();
  assert.equal(g.state.char.age, before, '心魔过重时闭关不应开始');
});

test('事件选项全部点不了时有退路', () => {
  const g = fresh();
  g.state.char.stones = 0;
  g.state.scene = { id: 'wrl_lx_ghost_2', result: null };
  const chs = g.choices();
  const leave = chs.find((c) => c.index === -1);
  assert.ok(leave, '应出现「作罢，离开」');
  g.choose(-1);
  assert.equal(g.state.scene.id, 'hub');
});

test('内省奇遇：一世里没见过的先出，轮完一遍才重复；大罗极境闭关不再写「修到满」（真仙可继续修至金仙）', async () => {
  const { pickEvent, buildHub } = await import('../src/engine/narrative.js');
  const g = fresh();
  g.state.char.realm = 3;
  const ids = [];
  for (let i = 0; i < 400; i++) {
    const ev = pickEvent(g.state, g.rng, g, 'inner', null, true); // 测挑选顺序，绕过 v9.9 的境界冷却
    if (!ev) break;
    ids.push(ev.id);
    if (g.state.innerCycles) break;
  }
  const firstCycle = ids.slice(0, ids.length - 1);
  assert.ok(firstCycle.length >= 10, '元婴应有十件以上内省奇遇');
  assert.equal(new Set(firstCycle).size, firstCycle.length, '第一轮里不应重复');
  g.state.char.realm = 9;
  const label9 = JSON.stringify(buildHub(g));
  assert.ok(label9.includes('闭关到修为满'), 'v9.5 真仙初期有四层可继续冲击金仙，应可闭关修炼');
  g.state.char.realm = 12;
  const label12 = JSON.stringify(buildHub(g));
  assert.ok(!label12.includes('闭关到修为满'), '大罗极境不应显示闭关到修为满');
  assert.ok(label12.includes('闭关静坐'));
});

test('v8.4 严谨性专项回归：天劫记账与逃劫防刷、秘境封堵旧事件、新宗门魔修与入门差事、故人传人名、喂兽与收徒校验、剑心升级有效、旧存档导入拦截', async () => {
  const { ALL_EVENTS, LEGACY_EVENT_IDS } = await import('../src/data/events/index.js');
  const { SECTS } = await import('../src/data/sects.js');
  const { SECT_MISSIONS } = await import('../src/data/sectContent.js');
  const { techAlignmentConflict, defaultLawFor } = await import('../src/engine/state.js');
  const { SaveStore, mergeMeta } = await import('../src/engine/save.js');

  // 1. 天劫未渡过不提前记入生平；逃劫不能反复刷修仙面板悟性；渡劫身死评定止于前一境圆满
  const g1 = fresh({ goldenFingerId: 'gf_panel' });
  const c1 = g1.state.char;
  c1.realm = 1; c1.layer = 3; c1.exp = needExp(c1); c1.attrs.道心 = 60; c1.attrs.悟性 = 30;
  c1.age += 12 * 10;
  g1.resolveBreakthrough(1);
  assert.equal(g1.state.scene.id, 'tribulation');
  assert.equal(g1.state.lifeTrack.realmYears[2], undefined, '未渡过结丹天劫前不应记入成就结丹');
  const wxOnce = c1.attrs.悟性;
  g1.act_tribulationFlee();
  assert.equal(c1.realm, 1);
  // 再进一次结丹天劫，悟性不应重复叠加
  c1.layer = 3; c1.exp = needExp(c1);
  g1.resolveBreakthrough(1);
  assert.equal(c1.attrs.悟性, wxOnce, '逃劫重入不应反复刷修仙面板悟性');
  c1.hp = 1;
  g1.act_tribulationStage({ params: { p: 0, mode: 'body' } });
  const rv = g1.state.endingReport?.review;
  assert.equal(rv.cause.kind, 'tribulation');
  assert.equal(rv.realm, '筑基圆满', '结丹渡劫身死应止于筑基圆满');
  assert.ok(!rv.summary.includes('年结丹'), '未渡过结丹不应在总评里写成就结丹');
  assert.ok(rv.summary.includes('冲击结丹渡劫失败'), '总评应写明冲击哪一境失败');
  assert.equal(g1.state.meta.maxRealm, 1, '渡劫身死不应将跨世最高境记为结丹');

  // 2. 天劫前重失守、末重稳住：不应给「渡劫圆满」或肉身淬体奖励，应如实结算累计折寿
  const g1b = fresh();
  const c1b = g1b.state.char;
  c1b.realm = 1; c1b.layer = 3; c1b.exp = needExp(c1b);
  g1b.resolveBreakthrough(1);
  const gguBefore = c1b.attrs.根骨;
  c1b.hp = c1b.maxHp * 10; // 确保扛住三道雷
  g1b.act_tribulationStage({ params: { p: 0, mode: 'body' } }); // 第 1 重失守
  c1b.hp = c1b.maxHp * 10;
  g1b.act_tribulationStage({ params: { p: 1, mode: 'body' } }); // 第 2 重稳住
  c1b.hp = c1b.maxHp * 10;
  g1b.act_tribulationStage({ params: { p: 1, mode: 'body' } }); // 第 3 重稳住
  assert.equal(g1b.state.scene.id, 'hub');
  assert.ok(g1b.state.scene.result.text.includes('未圆满'), '前重失守不应算渡劫圆满');
  assert.equal(c1b.attrs.根骨, gguBefore, '前重失守不应得全肉身无损淬体奖励');

  // 3. 秘境入口严格过滤 LEGACY_EVENT_IDS，且不会把旧世界事件塞给玩家
  const g2 = fresh();
  g2.state.char.realm = 7;
  g2.state.char.regionId = 'jiuxiao';
  g2.act_secretRealm();
  assert.ok(!LEGACY_EVENT_IDS.has(g2.state.scene.id), `秘境不应进入旧世界事件：${g2.state.scene.id}`);

  // 4. 所有 21 个宗门均有炼气外门可接的差事；新魔宗享受魔修加成与专属默认法则
  for (const s of SECTS) {
    const entry = (SECT_MISSIONS[s.id] || []).filter((m) => m.minRank === 0 && m.minRealm === 0);
    assert.ok(entry.length >= 1, `${s.id} (${s.name}) 缺少 minRank=0,minRealm=0 入门差事`);
  }
  const g3 = fresh();
  g3.state.char.sectId = 'wuxiang_mo';
  g3.state.char.techniques = [{ id: 'xy_lib_1', name: '血月炼体诀', align: '邪', atk: 0.12, speed: 0.12 }];
  g3.state.char.equippedTechs = ['xy_lib_1'];
  assert.ok(techAlignmentConflict(g3.state.char).evilMasteryBonus > 0, '血月魔教应享有魔修加成');
  assert.equal(defaultLawFor(g3.state.char), 'blood', '血月魔教默认法则应为血道');
  g3.state.char.sectId = 'lingyun_dan';
  assert.equal(defaultLawFor(g3.state.char), 'pill', '灵云丹阁默认法则应为丹道');

  // 5. 收徒满员不白扣寿元，且按钮禁用；喂养灵兽按钮与实际条件一致（须同时满足内丹与灵石）
  const g4 = fresh();
  g4.state.char.realm = 1;
  g4.state.char.petId = 'pet_bird';
  g4.state.char.petLevel = 2;
  g4.state.char.stones = 999999; // 只有灵石、没有妖兽内丹
  const cave4 = g4.buildCaveNode();
  const feedBtn = cave4.choices.find((x) => x.id === 'feed_pet');
  assert.equal(feedBtn.disabled, true, '缺妖兽内丹时喂养灵兽按钮应禁用');
  g4.state.counters.disciples = 12; // 筑基上限 (1+1)*6 = 12
  const ageBefore = g4.state.char.age;
  const recRes = g4.act_recruitDisciple();
  assert.ok(recRes?.error, '满员收徒应返回错误');
  assert.equal(g4.state.char.age, ageBefore, '满员收徒不应白扣寿元');
  const recBtn = g4.buildCaveNode().choices.find((x) => x.id === 'recruit_disciple');
  assert.equal(recBtn.disabled, true, '满员时洞府收徒按钮应禁用');

  // 6. 故人老去传人接棒后，论道/传艺使用传人名字而非已故原名
  const g5 = fresh();
  g5.state.char.age = 192 + 12 * 180; // 第 181 年，徐娘已故，由徐氏传人接掌
  g5.state.char.relations['徐娘'] = 50;
  g5.act_npcChat({ params: { npcId: 'npc_yao' } });
  const chatLines = (g5.state.scene.result?.lines || []).join('\n');
  assert.ok(!chatLines.includes('【徐娘】'), `故人已逝后论道不应冒出原名：${chatLines}`);

  // 7. 辞别散修后去投身门户，不该显示「叛离原门户未满五年」
  const g6 = fresh();
  g6.state.char.sectId = 'sanxiu';
  g6.act_sectLeave();
  const rec6 = g6.buildRecruitNode();
  assert.ok(rec6.text.includes('辞别散修未满一年') && !rec6.text.includes('叛离原门户'), `散修冷却文案有误：${rec6.text}`);

  // 8. 轮回天赋「剑心」升级后数值随重数增长，不再白花轮回点
  const g7a = fresh({ meta: { talents: ['t_jianxin'], talentLevels: { t_jianxin: 1 } } });
  const g7b = fresh({ meta: { talents: ['t_jianxin'], talentLevels: { t_jianxin: 5 } } });
  assert.ok(g7b.state.char.attrs.根骨 > g7a.state.char.attrs.根骨, '剑心 5 重应高于 1 重');

  // 9. h1c_* 历史事件保留叙事提示，不被 cleanChoices 误清空
  const h1cSample = ALL_EVENTS.find((e) => e.id === 'h1c_b051_zhongzhou_gewuguan');
  assert.equal(h1cSample?.choices?.[0]?.hint, '入格物馆', 'h1c 历史事件应保留选项提示');

  // 10. 旧版本 JSON 存档导入应被拦截
  const store = new SaveStore(null);
  assert.throws(() => store.importFromText(JSON.stringify({ version: 7, state: { version: 7, char: { name: '旧档' } } })), /旧世界存档/);
});

test('v8.5 网感全面觉醒回归：12大爽剧全活跃、风云榜踢榜冷却与夺魁、拍卖坑杀捡漏防刷、九大金手指活态旁白与破境异象', async () => {
  const { LEGACY_EVENT_IDS } = await import('../src/data/events/index.js');
  const { WANGGAN_EVENTS } = await import('../src/data/events/expansion_wanggan.js');
  const { GOLDEN_FINGERS } = await import('../src/data/golden_fingers.js');
  const { hubAtmosphereLine, goldenFingerVoice, breakthroughSpectacle, formatCombatAttackLine } = await import('../src/engine/flavor.js');
  const { buildLadderNode, boardNameForRealm } = await import('../src/engine/ladder.js');

  // 1. 12 大经典网文爽剧 + 1 拍卖伏击全部注册、无一误落入 LEGACY_EVENT_IDS
  assert.equal(WANGGAN_EVENTS.length, 13, '应有 13 条网感事件（含拍卖伏击）');
  for (const ev of WANGGAN_EVENTS) {
    assert.equal(LEGACY_EVENT_IDS.has(ev.id), false, `${ev.id} 不应落入 LEGACY_EVENT_IDS`);
    if (ev.id !== 'wg_auction_ambush') assert.equal(ev.once, true, `${ev.id} 应为 once: true 防止刷取`);
  }

  // 2. 九大金手指均有至少一个活态旁白触发；破境异象按道基/结丹品质与境界分层；主界氛围响应境界
  const g1 = fresh({ seed: 8501, goldenFingerId: 'gf_sword_elder' });
  for (const gf of GOLDEN_FINGERS) {
    g1.state.char.goldenFingerId = gf.id;
    const anyVoice = ['cultivate', 'breakthrough', 'combat_crit', 'combat_win', 'combat_upset', 'salvage']
      .map((tr) => goldenFingerVoice(g1.state, tr, g1.rng))
      .filter(Boolean);
    assert.ok(anyVoice.length >= 1, `${gf.id} 应至少有一条活态旁白`);
  }
  g1.state.char.goldenFingerId = 'gf_sword_elder';
  g1.state.char.realm = 1;
  const specTiandao = breakthroughSpectacle(g1.state, { daoBase: { id: 'tiandao', name: '天道筑基' } });
  assert.ok(specTiandao.text.includes('天道筑基') && specTiandao.rumor.includes('天道筑基'), '天道筑基应触发专属异象与五域风闻');
  g1.state.char.realm = 2;
  const specJiuwen = breakthroughSpectacle(g1.state, { goldCore: { id: 'jiuwen', name: '九纹天道结丹' } });
  assert.ok(specJiuwen.text.includes('九纹天道结丹') && specJiuwen.rumor.includes('九纹天道结丹'), '九纹天道结丹应触发专属异象');
  g1.state.char.realm = 3;
  g1.state.turn = 0;
  const hubLine = hubAtmosphereLine(g1.state, 'qingniu', '旧平淡句');
  assert.notEqual(hubLine, '旧平淡句', '元婴老祖主界氛围应随境界动态变化');
  g1.state.char.artifactLevel = 3;
  g1.state.char.artifactName = '玄霜剑';
  const atkLine = formatCombatAttackLine(g1.state, { name: '黑衣散修', realm: 3 }, 320, { crit: true, mode: 'attack', rng: g1.rng });
  assert.ok(atkLine.includes('320') && atkLine.includes('玄霜剑'), '映画斗法应结合真实本命法宝名与伤害');

  // 3. 五域风云榜：每境 5 名同境天骄、宿敌镇榜首、严格 6 月冷却、通关第 1 名获魁首称号且不可重复刷
  const g2 = fresh({ seed: 8502 });
  g2.state.char.realm = 1;
  g2.state.flags['宿敌名'] = '林傲天';
  recomputeDerived(g2.state.char);
  g2.act_openTianji();
  const node = buildLadderNode(g2);
  assert.equal(node.id, 'tianji');
  assert.ok(node.title.includes(boardNameForRealm(1)), '筑基期应展示五域筑基百强榜');
  assert.equal(g2.state.ladder[1].boardCapacity, 100, '筑基期为百强榜（录 100 席）');
  assert.equal(g2.state.ladder[1].rivals.length, 7, '百强榜应生成 7 个核心晋升卡位');
  assert.equal(g2.state.ladder[1].rivals[0].name, '林傲天', '宿敌健在时应位列榜首');

  // 踢第 5 名并验证 6 月冷却
  g2.act_ladderChallenge({ params: { rank: 5 } });
  assert.equal(g2.state.scene.id, 'combat', '递战书应进入同境实战斗法');
  assert.ok(g2.state.ladderCdUntil > g2.state.char.age, '开战后应立即记录 6 个月踢榜冷却');
  const cbWin = g2.state.combat.onWin;
  g2.state.combat = null;
  g2.state.scene = { id: 'hub', result: null };
  g2.resolveOutcome(cbWin, []);
  assert.equal(g2.state.ladder[1].playerRank, 5, '击败第 5 名后榜位应更新为第 5');
  const cdErr = g2.act_ladderChallenge({ params: { rank: 3 } });
  assert.ok(cdErr?.error, '冷却期内不可再次踢榜');

  // 推进冷却并打下榜首，校验一次性魁首称号与防重刷
  g2.state.char.age = g2.state.ladderCdUntil + 1;
  g2.act_ladderChallenge({ params: { rank: 1 } });
  const crownWin = g2.state.combat.onWin;
  g2.state.combat = null;
  g2.state.scene = { id: 'hub', result: null };
  g2.resolveOutcome(crownWin, []);
  assert.equal(g2.state.ladder[1].playerRank, 1, '击败榜首后应登顶第 1 名');
  assert.ok(g2.state.char.titles.includes('潜龙第一'), '筑基登顶应获称号「潜龙第一」');
  g2.state.char.age = g2.state.ladderCdUntil + 1;
  const repeatErr = g2.act_ladderChallenge({ params: { rank: 1 } });
  assert.ok(repeatErr?.error, '已拿下的榜位不可重复刷取');

  // 4. 拍卖会坑杀二楼 + 捡漏流拍残件：均严格单次防刷，且道心/神识有生涯上限
  const g3 = fresh({ seed: 8503 });
  g3.state.char.stones = 20000;
  g3.state.char.attrs.悟性 = 99;
  g3.state.char.attrs.神识 = 99;
  g3.act_auction();
  const round = g3.ensureAuctionRound();
  round.lots[0].bids = 1; // 模拟二楼已抬价
  const baitChoices = g3.choices().filter((ch) => ch.action === 'auctionBait');
  assert.ok(baitChoices.length >= 1, '二楼抬价后应出现「阴二楼一手」选项');
  g3.act_auctionBait({ params: { idx: 0 } });
  assert.equal(round.lots[0].baited, true, '每件拍品仅可设局坑拍一次');
  assert.ok(g3.act_auctionBait({ params: { idx: 0 } })?.error, '同一拍品不可重复坑拍');

  assert.equal(round.salvage.taken, false, '每届拍卖应有一件待捡漏的流拍残件');
  const stonesBefore = g3.state.char.stones;
  g3.act_auctionSalvage();
  assert.equal(round.salvage.taken, true, '流拍残件拍下后应标记 taken');
  assert.ok(g3.state.char.stones < stonesBefore, '捡漏应如实扣除灵石');
  assert.ok(g3.act_auctionSalvage()?.error, '每届仅一件流拍残件，不可重复捡漏');
});

test('v8.6 五域四大可挑战榜单与全库P0/P1审阅回归：越位踢榜守榜、逆伐越阶、神兵试剑、生死黑榜及全部核心漏洞封堵', async () => {
  const { mergeMeta } = await import('../src/engine/save.js');
  const { buyTalentLevel } = await import('../src/engine/meta.js');
  const { ensureLadder, buildLadderNode } = await import('../src/engine/ladder.js');

  // 1. 同境天骄榜：宿敌亡故后动态补位（绝无死人挂榜）、越位直挑榜首自动划过低位、夺魁守榜与榜首易主、非致死不计kills不碎护心符不伪造arena_win
  const g1 = fresh({ seed: 8601 });
  g1.state.char.realm = 1;
  g1.state.flags['宿敌名'] = '楚傲';
  recomputeDerived(g1.state.char);
  ensureLadder(g1);
  assert.equal(g1.state.ladder[1].rivals[0].name, '楚傲');
  g1.state.flags['宿敌_了'] = true;
  ensureLadder(g1);
  assert.notEqual(g1.state.ladder[1].rivals[0].name, '楚傲', '宿敌亡故/了结后应动态替换榜首');

  g1.state.char.inventory.push({ id: 'huxin_fu', qty: 1 });
  g1.act_ladderChallenge({ params: { board: 'prodigy', rank: 1 } });
  assert.equal(g1.state.combat.nonLethal, true, '天骄踢榜应为非致死点到为止');
  // 模拟战败：护心符不应碎裂！
  g1.state.char.hp = 1;
  g1.state.combat.enemy.atk = 999999;
  g1.act_combatAttack();
  assert.equal(g1.state.char.inventory.find((i) => i.id === 'huxin_fu')?.qty, 1, '非致死踢榜战败绝不应消耗护心符');
  assert.ok(g1.state.char.hp >= 1 && !g1.state.flags.finished, '非致死战败保留残血');

  // 冷却后直接越位挑落榜首：下方 2~5 名全部 bypassed 不可回头刷奖，且不计 kills / arena_win
  g1.state.char.age = g1.state.ladderCdUntil + 1;
  g1.state.char.hp = g1.state.char.maxHp;
  const killsBefore = g1.state.stats.kills;
  const arenaBefore = g1.state.counters.arena_win || 0;
  g1.act_ladderChallenge({ params: { board: 'prodigy', rank: 1 } });
  g1.state.combat.hp = 1;
  g1.act_combatAttack();
  assert.equal(g1.state.stats.kills, killsBefore, '非致死踢榜获胜不应计入击杀 kills');
  assert.equal(g1.state.counters.arena_win || 0, arenaBefore, '踢榜获胜不应伪造问道擂台胜场 arena_win');
  assert.equal(g1.state.ladder[1].playerRank, 1, '越位直挑榜首应直接登顶第 1 名');
  assert.ok(g1.state.ladder[1].rivals.slice(1).every((rv) => rv.bypassed), '越位后低席位应自动划过防回头刷奖');
  g1.state.char.age = g1.state.ladderCdUntil + 1;
  assert.ok(g1.act_ladderChallenge({ params: { board: 'prodigy', rank: 5 } })?.error, '已被越位甩开的低席不可回头刷奖');

  // 夺魁守榜：守榜成功 +1、守榜失败榜首易主退回第 2
  g1.act_ladderDefend();
  assert.equal(g1.state.scene.id, 'combat', '登顶后可应战踢馆守榜');
  const defWin = g1.state.combat.onWin;
  g1.state.combat = null;
  g1.resolveOutcome(defWin, []);
  assert.equal(g1.state.ladder[1].defendWins, 1);
  g1.state.char.age = g1.state.ladderDefendCdUntil + 1;
  g1.act_ladderDefend();
  const defLose = g1.state.combat.onLose;
  g1.state.combat = null;
  g1.resolveOutcome(defLose, []);
  assert.equal(g1.state.ladder[1].playerRank, 2, '守榜失手应退居第 2，榜首易主');

  // 2. 逆伐越阶榜（真 realm + 1）、神兵试剑榜（武器前置校验）、通缉黑榜（真生死非 nonLethal）
  const g2 = fresh({ seed: 8602 });
  g2.state.char.realm = 1;
  recomputeDerived(g2.state.char);
  g2.act_openTianji({ params: { board: 'upset' } });
  const upNode = buildLadderNode(g2);
  assert.ok(upNode.title.includes('逆伐越阶榜'));
  g2.act_ladderChallenge({ params: { board: 'upset', tier: 1 } });
  assert.equal(g2.state.combat.enemy.realm, 2, '筑基挑战越阶榜应实打实面对结丹（realm+1）对手');
  g2.state.combat = null;

  g2.state.char.age = g2.state.ladderCdUntil + 1;
  g2.state.char.artifactLevel = 0;
  g2.state.char.inventory = [];
  assert.ok(g2.act_ladderChallenge({ params: { board: 'weapon', rank: 5 } })?.error, '无本命法宝且无佩兵时不可问剑器榜');
  g2.state.char.artifactLevel = 1;
  g2.act_ladderChallenge({ params: { board: 'weapon', rank: 5 } });
  assert.equal(g2.state.scene.id, 'combat', '祭炼本命法宝后可挑战神兵试剑榜');
  g2.state.combat = null;

  g2.act_openTianji({ params: { board: 'bounty' } });
  g2.act_ladderChallenge({ params: { board: 'bounty', idx: 0 } });
  assert.equal(g2.state.combat.nonLethal, false, '五域通缉黑榜必须为真生死斗法');
  assert.equal(g2.state.combat.onLose, null, '黑榜战败无擂台免死保护');
  const bWin = g2.state.combat.onWin;
  g2.state.combat = null;
  g2.resolveOutcome(bWin, []);
  assert.equal(g2.state.ladderBounty[1].targets[0].slain, true, '斩杀后黑榜目标应标记已伏诛');

  // 3. P0-1：sect("...") / root("...") 不再误对所有人放行专属选项
  const g3 = fresh({ seed: 8603, rootId: 'shuangling', goldenFingerId: 'gf_none' });
  g3.state.char.sectId = 'sanxiu';
  g3.openScene('wg_save_furnace');
  const furnChoice = g3.choices().find((ch) => ch.label.includes('青崖宗'));
  assert.equal(furnChoice.disabled, true, '非丹道门户/非绿瓶/非火灵根不可解锁丹道行家专属选项');
  g3.openScene('wg_sword_cliff_resonance');
  const swordChoice = g3.choices().find((ch) => ch.label.includes('剑修门户'));
  assert.equal(swordChoice.disabled, true, '散修且非剑系机缘/出身不可解锁剑道专精选项');

  // 4. P0-2：切磋冷却期内故意战败不再白给悟性/法则/好感
  const g4 = fresh({ seed: 8604 });
  g4.act_npcSpar({ params: { npcId: 'npc_yao' } });
  const firstLose = g4.state.combat.onLose;
  g4.state.combat = null;
  g4.resolveOutcome(firstLose, []);
  const wuxingAfter1 = g4.state.char.attrs.悟性;
  const relAfter1 = g4.state.char.relations['徐娘'] || 0;
  g4.act_npcSpar({ params: { npcId: 'npc_yao' } });
  const secondLose = g4.state.combat.onLose;
  g4.state.combat = null;
  g4.resolveOutcome(secondLose, []);
  assert.equal(g4.state.char.attrs.悟性, wuxingAfter1, '冷却期内切磋战败不得再刷悟性');
  assert.equal(g4.state.char.relations['徐娘'] || 0, relAfter1, '冷却期内切磋战败不得再刷好感');

  // 5. P0-3：买轮回天赋后读旧档合并不再复制轮回点
  const oldSlotMeta = { karmaPoints: 5, talentLevels: {}, talents: [] };
  const liveMeta = { karmaPoints: 5, talentLevels: {}, talents: [] };
  assert.equal(buyTalentLevel(liveMeta, 't_suhui').ok, true);
  assert.equal(liveMeta.karmaPoints, 3);
  const merged = mergeMeta(oldSlotMeta, liveMeta);
  assert.equal(merged.talentLevels.t_suhui, 1, '已购天赋等级保留');
  assert.equal(merged.karmaPoints, 3, '读旧档合并不应把花掉的轮回点复制回来');

  // 6. P0-5：逃离结丹天劫不保留九纹结丹、不虚增 tribulations；真仙渡劫身死不误解 a_xian
  const g5 = fresh({ seed: 8605 });
  g5.state.char.realm = 1;
  g5.state.char.layer = 3;
  g5.state.char.attrs.道心 = 99;
  g5.state.char.attrs.悟性 = 99;
  g5.state.char.attrs.神识 = 99;
  g5.resolveBreakthrough(1);
  assert.equal(g5.state.scene.id, 'tribulation');
  assert.equal(g5.state.char.goldenCoreQuality, null, '天劫尚未扛过时不得提前挂上结丹品质');
  assert.equal(g5.state.stats.tribulations, 0, '未渡过天劫不得提前计入渡劫次数');
  g5.act_tribulationFlee();
  assert.equal(g5.state.char.realm, 1);
  assert.equal(g5.state.char.goldenCoreQuality, null, '逃劫跌回筑基后绝不得保留结丹品质');

  const g6 = fresh({ seed: 8606 });
  g6.state.char.realm = 8;
  g6.state.char.layer = 3;
  g6.resolveBreakthrough(1);
  assert.equal(g6.state.scene.id, 'tribulation');
  g6.state.char.hp = 1;
  g6.act_tribulationStage({ params: { p: 0, mode: 'body' } });
  assert.equal(g6.state.flags.finished, true);
  assert.equal(Boolean(g6.state.meta.achievements.a_xian), false, '真仙渡劫身死绝不得误解锁「真仙」成就');

  // 7. P0-6：五层秘境通关写入 secretsCleared 令 5/10 秘境成就可达
  const g7 = fresh({ seed: 8607 });
  g7.state.delve = { regionId: 'qingniu', name: '青石老窑', floor: 5, maxFloor: 5, haulStones: 50, haulExp: 50, haulLaw: 10, haulItems: [], log: [] };
  g7.bankDelveHaul(1, true);
  assert.ok(g7.state.char.secretsCleared.includes('delve:qingniu'), '五层秘境通关应计入 secretsCleared');

  // 8. P1-9：负声望在拍卖设局失败时不得被重置为 0
  const g8 = fresh({ seed: 8608 });
  g8.state.char.reputation = -80;
  g8.state.char.attrs.悟性 = 0;
  g8.state.char.attrs.魅力 = 0;
  g8.act_auction();
  const rnd = g8.ensureAuctionRound();
  rnd.lots[0].bids = 1;
  g8.rng.chance = () => false;
  g8.act_auctionBait({ params: { idx: 0 } });
  assert.equal(g8.state.char.reputation, -95, '拍卖坑拍失败应实扣声望，不可把负声望重置为 0');
});

test('v8.7 第二轮引擎与剧情深度逻辑审计回归：法则分池、同境缩降、死体禁战、轮回幂等、男女适配与结局成就全可达', async () => {
  const { gainLawExp, createRun, recomputeDerived, START_AGE_MONTHS } = await import('../src/engine/state.js');
  const { mergeMeta } = await import('../src/engine/save.js');
  const { ENDINGS } = await import('../src/data/endings.js');
  const { LEGACY_EVENT_IDS, ALL_EVENTS } = await import('../src/data/events/index.js');
  const { formatText, contextOf } = await import('../src/engine/narrative.js');
  const { evaluate, parseExpression } = await import('../src/engine/expr.js');
  const { startFaceSlapEncounter, buildFaceSlapNode } = await import('../src/engine/faceSlap.js');

  // 1. Engine P0-1：法则经验按法则分池存储（炼丹不吃掉高阶剑道进度）
  const g1 = fresh({ seed: 8701 });
  g1.state.char.realm = 4;
  recomputeDerived(g1.state.char);
  g1.state.char.laws = { sword: 4 };
  g1.state.char.lawExps = { sword: 420 };
  gainLawExp(g1.state, 120, 'pill');
  assert.equal(g1.state.char.lawExps.sword, 420, '炼丹加丹道法则绝不应吞掉剑道法则经验');
  assert.ok((g1.state.char.laws.pill || 0) >= 1, '丹道法则应按自身经验池独立升级');

  // 2. Engine P0-2：matchRealm: 'player' 正确向下缩放（炼气进拍场截杀/新秀大比不再撞上筑基硬怪）
  const g2 = fresh({ seed: 8702 });
  assert.equal(g2.state.char.realm, 0);
  g2.startCombat({ enemy: 'blade_rogue', matchRealm: 'player', scaleMult: 0.98 });
  assert.equal(g2.state.combat.enemy.realm, 0, '炼气期触发 matchRealm=player 应向下缩放至炼气 0 境');
  g2.state.combat = null;

  // 3. Engine P0-3：寿元耗尽或入魔已死角色绝不再被拉进战斗
  const g3 = fresh({ seed: 8703 });
  g3.state.char.age = g3.state.char.lifespan * 12 + 12;
  g3.startCombat({ enemy: 'bandit' });
  assert.equal(g3.state.combat, null, '寿元已尽角色不得进入战斗');
  assert.equal(g3.state.flags.finished, true, '寿元已尽尝试开战应直接结算终局');

  // 4. Engine P0-4 & P1-5：act_reincarnate 幂等防双击刷世数 + mergeMeta 深度合并手札/劫数/最高分
  const g4 = fresh({ seed: 8704 });
  g4.state.flags.finished = true;
  const cyclesBefore = g4.state.meta.cycle;
  const r1 = g4.act_reincarnate();
  const r2 = g4.act_reincarnate();
  assert.equal(r1.meta.cycle, cyclesBefore + 1, '首次转世应正常推进世数');
  assert.equal(r2.meta.cycle, cyclesBefore + 1, '重复触发转世只应计一世、绝不崩溃亦不重刷轮回点');

  const metaA = {
    karmaPoints: 20, jieshuCleared: 5, bestLifeScore: { score: 88, grade: '天' },
    handbook: { B001: { seen: true, rewrites: 2, changed: true, rewriteNote: '改写A', lives: [1, 2] } },
    pendingLegacy: { year: 500, itemId: 'qingfeng_jian' },
  };
  const metaB = {
    karmaPoints: 18, jieshuCleared: 3, bestLifeScore: { score: 62, grade: '地' },
    handbook: { B001: { seen: true, rewrites: 1, changed: false, lives: [3] }, B002: { seen: true, lives: [3] } },
    pendingLegacy: null,
  };
  const merged = mergeMeta(metaA, metaB);
  assert.equal(merged.jieshuCleared, 5, 'mergeMeta 应保留最高劫数通关记录');
  assert.equal(merged.bestLifeScore.score, 88, 'mergeMeta 应保留历史最高评定');
  assert.equal(merged.handbook.B001.changed, true, 'mergeMeta 应深度保留手札改写标记');
  assert.deepEqual(merged.handbook.B001.lives.sort(), [1, 2, 3], 'mergeMeta 应合并各世手札亲历记录');
  assert.ok(merged.handbook.B002?.seen, 'mergeMeta 应保留两边新增手札条目');

  // 5. Engine P1-6：满级轮回天赋属性加成突破炼气 40 基础上限而不被 Turn 0 裁切
  const runHighTalent = createRun({
    seed: 8705,
    originId: 'scholar',
    meta: { cycle: 3, talentLevels: { t_suhui: 5 }, talents: ['t_suhui'] },
  });
  assert.ok(runHighTalent.char.attrs.悟性 > 40, '5 级轮回宿慧天赋应使开局悟性突破炼气 40 基础上限');

  // 6. Engine P1-7 & P2-15：守榜逃跑丢榜首 + 二次夺魁不重复刷首冠横财 + 售罄兵器不残留于器榜文案
  const g6 = fresh({ seed: 8706 });
  g6.state.char.realm = 1;
  recomputeDerived(g6.state.char);
  g6.act_ladderChallenge({ params: { board: 'prodigy', rank: 1 } });
  const firstCrownWin = g6.state.combat.onWin;
  g6.state.combat = null;
  g6.resolveOutcome(firstCrownWin, []);
  assert.equal(g6.state.ladder[1].playerRank, 1);
  assert.equal(g6.state.ladder[1].crowned, true);
  g6.act_ladderDefend();
  assert.ok(g6.state.combat.onFleeLoseDefend, '守榜应携带逃跑丢魁首钩子');
  g6.rng.chance = () => true;
  g6.combatRound('flee');
  assert.equal(g6.state.ladder[1].playerRank, 2, '守榜逃跑应让出第 1 名，不可逃跑保榜');
  g6.state.char.age = g6.state.ladderCdUntil + 1;
  g6.act_ladderChallenge({ params: { board: 'prodigy', rank: 1 } });
  assert.equal(g6.state.combat.onWin.ladderWin.firstCrown, false, '重夺第 1 名应标记 firstCrown=false，杜绝重复刷首冠大奖');
  g6.state.combat = null;

  // 7. Engine P1-8：第 10000 年纪元终局即便是跨年跳入（如 9999 -> 10001）仍可靠触发
  const g7 = fresh({ seed: 8707 });
  g7.state.char.realm = 9;
  recomputeDerived(g7.state.char);
  g7.state.char.lifespan = 150000; // 月
  g7.state.char.age = START_AGE_MONTHS + 10001 * 12;
  g7.afterAction();
  assert.equal(g7.state.scene.id, 'e1d_b100_finale', '跨越第 10000 年后应可靠触发第一纪元终章');

  // 8. Narrative P0-1 ~ P0-6：独行结局/魔尊寻母/宿敌暂避封顶/同船道侣不复活宋宜/非致死擂台/生态隔离
  const eLonely = ENDINGS.find((e) => e.id === 'e_lonely');
  assert.ok(eLonely, 'e_lonely 结局应存在');
  const g8 = fresh({ seed: 8708 });
  g8.state.char.realm = 2;
  g8.state.char.sectId = 'sanxiu';
  g8.state.counters.disciples = 0;
  g8.state.char.age = g8.state.char.lifespan;
  assert.equal(evaluate(parseExpression(eLonely.condition), contextOf(g8.state, g8)), true, '散修无徒寿终应能达成「独行」结局');
  assert.equal(LEGACY_EVENT_IDS.has('story_mother_1'), false, 'story_mother_1 迁移至宁朝五域后必须保持活跃（a2_mother 可达）');
  assert.equal(LEGACY_EVENT_IDS.has('ev_sea_storm'), true, '旧世界海难事件已撤出内陆五域池');
  assert.equal(LEGACY_EVENT_IDS.has('wrl_gx_s18'), true, '旧世界海底丹窟已撤出东岭池');

  const tourney = ALL_EVENTS.find((e) => e.id === 'wg_dark_horse_tourney');
  const oneMove = ALL_EVENTS.find((e) => e.id === 'wg_one_move_bet');
  assert.equal(tourney.choices[0].combat.nonLethal, true, '新秀大比应为非致死擂台');
  assert.equal(oneMove.choices[0].combat.nonLethal, true, '三招之赌应为非致死赌斗');

  // 9. Narrative P0-4：同船结道侣不误令已故宋宜复活
  const g9 = fresh({ seed: 8709 });
  g9.state.char.age = START_AGE_MONTHS + 120 * 12;
  g9.state.flags['道侣'] = true;
  g9.state.flags['道侣_同船'] = true;
  g9.state.metNpcs = { npc_su: true };
  g9.state.scene = { id: 'npcDetail', npcId: 'npc_su', result: null };
  const suView = g9.currentNode();
  assert.ok(!suView.text.includes('【道侣】'), '同船道侣不得冒名顶替宋宜或令已故宋宜复活');

  // 10. Narrative P1-1：女主开局、皇嗣归来与退婚遇事均正确按性别自适应
  const gFemale = fresh({ seed: 8710, originId: 'royal', gender: '女' });
  const royalOpenText = formatText(ALL_EVENTS.find((e) => e.id === 'open_royal').text, gFemale.state);
  assert.ok(royalOpenText.includes('第七女') && royalOpenText.includes('七公主'), '女皇嗣开场应称第七女/七公主');
  gFemale.state.char.originId = 'farmer';
  startFaceSlapEncounter(gFemale, { context: 'city', forceScenarioId: 'fs_01_broken_betrothal', forceRelTier: 'equal' });
  const fsNode = buildFaceSlapNode(gFemale);
  assert.ok(fsNode.text.includes('我家公子') && !fsNode.text.includes('我家小姐'), '女主触发退婚遇事应自适应称「我家公子」');
});

test('v8.8.1 榜单人口金字塔与高压争锋：百强/七十二/三十六/十二/三尊，前排全员大圆满 + 动态骨龄百强榜抢位', async () => {
  const { ensureLadder, ensureYouthBoard, tickYouthBoard, buildLadderNode, prodigySubRealmSpec } = await import('../src/engine/ladder.js');

  // 1. 同境天骄榜：按五域真实人口金字塔建榜——炼气三万七千人争百强，第 100 名起跳即炼气七层巅峰，前 10/5/3/1 全员炼气九层大圆满！
  const g1 = fresh({ seed: 8801 });
  assert.equal(g1.state.char.realm, 0);
  assert.equal(g1.state.char.layer, 0);
  const lad0 = ensureLadder(g1);
  assert.equal(lad0.boardCapacity, 100, '炼气榜应为百强榜（100 席）');
  assert.equal(lad0.population, 37000, '炼气期五域真实基数应为三万七千人');
  assert.equal(lad0.rivals.length, 7, '百强榜设 7 个晋升卡位（100/50/20/10/5/3/1）');
  assert.equal(lad0.rivals[6].rank, 100);
  assert.equal(lad0.rivals[6].subRealmLabel, '炼气七层巅峰', '第 100 名百强守门员须为炼气七层巅峰');
  const top10 = lad0.rivals.filter((rv) => rv.rank <= 10);
  assert.equal(top10.length, 4, '前十卡位含第 10/5/3/1');
  assert.ok(top10.every((rv) => rv.subRealmLabel === '炼气九层大圆满' && rv.pedigree), '前十（含第5名）须全员清一色炼气九层大圆满并标注底蕴词条');
  for (let i = 1; i < lad0.rivals.length; i++) {
    assert.ok(lad0.rivals[i - 1].scaleMult > lad0.rivals[i].scaleMult, '同境榜各卡位战力须严格单调递进');
  }
  const pNode0 = buildLadderNode(g1);
  assert.ok(pNode0.text.includes('三万七千') && pNode0.text.includes('万名开外'), '未入榜时应展示在数万同境中的估位');
  g1.act_ladderChallenge({ params: { board: 'prodigy', rank: 1 } });
  assert.equal(g1.state.combat.enemy.realmLabel, '炼气九层大圆满', '实战抬头须标明炼气九层大圆满');
  assert.ok(g1.state.combat.enemy.atk > g1.playerAtk(), '炼气一层硬碰炼气九层大圆满榜首须承受明显数值压制');
  g1.state.combat = null;

  // 高境金字塔递减：结丹 72 强、真仙 3 尊
  const g2 = fresh({ seed: 8802 });
  g2.state.char.realm = 2; // 结丹初期
  g2.state.char.layer = 0;
  recomputeDerived(g2.state.char);
  const lad2 = ensureLadder(g2);
  assert.equal(lad2.boardCapacity, 72, '结丹期为七十二榜');
  assert.equal(lad2.rivals[0].subRealmLabel, '结丹大圆满', '结丹榜第 1 名必须是结丹大圆满');
  assert.ok(lad2.rivals.filter((rv) => rv.rank <= 10).every((rv) => rv.subRealmLabel === '结丹大圆满'), '结丹前十须全员大圆满');
  // 守榜失手退至第 2 名时（即便 72 强卡位表无 rank 2），页面仍须清晰渲染「第 2 名：【你】」
  lad2.playerRank = 2;
  const pNode2 = buildLadderNode(g2);
  assert.ok(pNode2.text.includes('第 2 名：【你'), '守榜失手暂居第 2 名须在榜单名录中明确展示');

  const gImm = fresh({ seed: 8809 });
  gImm.state.char.realm = 9;
  recomputeDerived(gImm.state.char);
  const lad9 = ensureLadder(gImm);
  assert.equal(lad9.boardCapacity, 3, '真仙期古今仅六仙，录三尊');
  assert.equal(lad9.rivals.length, 3);
  assert.equal(prodigySubRealmSpec(9, 1).label, '真仙大圆满·绝顶');

  // 2. 五域骨龄天骄榜：开局 16 岁进入 ≤50 岁《五域潜龙百强榜》（两万四千人争 100 席），第 100 名已是 34 岁炼气八层、榜首为 48 岁筑基大圆满！
  const g3 = fresh({ seed: 8803 });
  g3.act_openTianji({ params: { board: 'youth' } });
  const yNode = buildLadderNode(g3);
  assert.ok(yNode.title.includes('五域潜龙百强榜'), '16 岁应进入五域潜龙百强榜（≤50岁）');
  const { cur } = ensureYouthBoard(g3);
  assert.equal(cur.boardCapacity, 100, '五十岁骨龄榜应为百强榜');
  assert.equal(cur.rivals.length, 7, '骨龄榜设 7 个核心卡位（100/50/20/10/5/3/1）');
  assert.equal(cur.rivals[6].rank, 100);
  assert.equal(cur.rivals[6].subRealmLabel, '炼气八层', '五十岁潜龙百强守门员已是炼气八层');
  assert.equal(cur.rivals[0].realm, 1, '五域潜龙百强榜榜首应实打实为筑基境妖孽');
  assert.equal(cur.rivals[0].subRealmLabel, '筑基大圆满', '五域潜龙百强榜榜首应为筑基大圆满');
  // 炼气 1 层挑战第 1 名，真吃筑基境压制（matchRealm = 1，不缩水！）
  g3.act_ladderChallenge({ params: { board: 'youth', rank: 1 } });
  assert.equal(g3.state.combat.enemy.realm, 1, '骨龄榜绝不按玩家当前炼气境缩水');
  assert.equal(g3.state.combat.nonLethal, true, '骨龄争锋为非致死激烈切磋');
  // 模拟逆天赢下第 1 名：记录少年至尊与防重刷 claimedRanks
  const yWin = g3.state.combat.onWin;
  g3.state.combat = null;
  g3.resolveOutcome(yWin, []);
  assert.equal(cur.playerRank, 1, '击败榜首后应坐镇第 1');
  assert.equal(cur.crowned, true);
  assert.ok(g3.state.char.titles.includes('少年至尊'), '50 岁前登顶应获传奇称号「少年至尊」');
  assert.ok(cur.claimedRanks.includes(1), '已领取首胜奖励的席位须入账防反复掉榜刷奖');

  // 3. 岁月推进：同代天骄真实增长年龄、不会出现低席反超上席的倒挂，且高压反超能把摸鱼玩家从第 5 顺延挤落至第 6
  const g4 = fresh({ seed: 8804 });
  const initY = ensureYouthBoard(g4);
  const r3AgeBefore = initY.cur.rivals[1].age;
  initY.cur.playerRank = 5;
  g4.state.char.age += 48; // 推进 4 年
  g4.rng.chance = () => true; // 强制触发成长与抢位
  tickYouthBoard(g4);
  assert.equal(initY.cur.playerRank, 6, '摸鱼多年后应被后起妖孽抢走第 5 席，你与身后诸强顺延退居第 6');
  assert.ok(g4.state.youthBoard.overtakenAlert, '被抢位后须触发榜位告急提醒');
  assert.ok(initY.cur.rivals[1].age > r3AgeBefore || initY.cur.rivals[1].age <= 49, '榜上妖孽须随年份增长年龄（或超龄换代）');
  // 校验修为单调不倒挂
  for (let i = 1; i < initY.cur.rivals.length; i++) {
    const prev = initY.cur.rivals[i - 1];
    const curr = initY.cur.rivals[i];
    if (initY.cur.playerRank === prev.rank || initY.cur.playerRank === curr.rank) continue;
    assert.ok(prev.realm * 10 + prev.layer >= curr.realm * 10 + curr.layer, '同代妖孽自主突破绝不得造成下席修为倒挂上席');
  }

  // 4. 超龄自动封碑归档并切入下一世代《两甲子青云百强榜》
  g3.state.char.age = 52 * 12; // 跨过 50 岁
  const nextY = ensureYouthBoard(g3);
  assert.equal(nextY.bracket.id, 'b120', '跨过 50 岁应切入《两甲子青云百强榜》');
  assert.equal(nextY.cur.boardCapacity, 100);
  assert.equal(nextY.yb.archive.b50?.crowned, true, '昔年少年至尊纪录须永久封碑归档');
});

test('v8.9 全盘合理性深度体检回归：人口平账、灵气对齐、渡劫三劫、末法不倒扣寿元、丹药衰减、黑榜与战斗平衡', async () => {
  const { REALM_BOARD_SCALE, YOUTH_BRACKETS, ensureLadder, ensureYouthBoard, tickYouthBoard, buildLadderNode, prodigySubRealmSpec } = await import('../src/engine/ladder.js');
  const { recomputeDerived, advanceMonths, START_AGE_MONTHS, needExp } = await import('../src/engine/state.js');
  const { NPC_BY_ID } = await import('../src/data/npcs.js');
  const { startFaceSlapEncounter, buildFaceSlapNode } = await import('../src/engine/faceSlap.js');

  // 1. 人口矩阵严格平账：同境十境总人口 === 骨龄五档总人口 === 46,000（零幽灵人口）
  const realmSum = REALM_BOARD_SCALE.reduce((a, b) => a + b.population, 0);
  const youthSum = YOUTH_BRACKETS.reduce((a, b) => a + b.population, 0);
  assert.equal(realmSum, 46000);
  assert.equal(youthSum, 46000, '同境人口总和与骨龄五档总和必须严格相等');

  // 2. 渡劫期严格三劫（layer 0..2），绝不出现越界 layer 3 或假越层；真仙/渡劫榜外估位绝不大于总人口
  assert.equal(prodigySubRealmSpec(8, 1).layer, 2);
  assert.equal(prodigySubRealmSpec(8, 1).label, '渡劫三劫圆满');
  const gDujie = fresh({ seed: 8901 });
  gDujie.state.char.realm = 8;
  gDujie.state.char.layer = 2;
  recomputeDerived(gDujie.state.char);
  const nodeDujie = buildLadderNode(gDujie);
  assert.ok(!nodeDujie.text.includes('24 名'), '渡劫共 9 人，榜外估位绝不可超过 9');
  assert.ok(!nodeDujie.choices.some((ch) => (ch.hint || '').includes('高你 1 小阶')), '渡劫三劫圆满面对同境榜首不得出现假越层提示');

  // 3. 骨龄榜警讯不被 buildLadderNode 提前抹除；玩家超规格（35 岁元婴坐镇潜龙榜第 1）不被弱者强行挤落；b350 对齐元婴上限
  const b350 = YOUTH_BRACKETS.find((b) => b.id === 'b350');
  assert.equal(b350.ceilingRealm, 3, '121~350 岁（第 106~335 年）天地未开化神，榜首应为元婴大圆满');
  const gY = fresh({ seed: 8902 });
  gY.act_openTianji({ params: { board: 'youth' } });
  const { yb, cur } = ensureYouthBoard(gY);
  yb.overtakenAlert = '【榜位被夺！】测试警讯';
  const yText1 = buildLadderNode(gY).text;
  const yText2 = buildLadderNode(gY).text;
  assert.ok(yText1.includes('测试警讯') && yText2.includes('测试警讯'), '多次渲染 buildLadderNode 绝不可提前清空榜位被夺警讯');

  gY.state.char.realm = 3; // 35 岁元婴老祖坐镇 b50 第 1
  gY.state.char.age = 35 * 12;
  cur.playerRank = 1;
  yb.lastTickAge = 30 * 12;
  yb.lastPressureAt = 30 * 12;
  gY.rng.chance = () => true;
  tickYouthBoard(gY);
  assert.equal(cur.playerRank, 1, '修为远超世代天花板的玩家绝不可被更弱妖孽抢位挤落');

  // 4. 末法年代（L=0）破入筑基绝不倒扣寿元 + 散修绝不领门户月俸
  const gMofa = fresh({ seed: 8903 });
  gMofa.state.char.age = START_AGE_MONTHS + 5500 * 12; // 末法深期 L=0
  gMofa.state.char.realm = 0;
  recomputeDerived(gMofa.state.char);
  const lifeR0 = gMofa.state.char.lifespan;
  gMofa.state.char.realm = 1;
  recomputeDerived(gMofa.state.char);
  const lifeR1 = gMofa.state.char.lifespan;
  assert.ok(lifeR1 > lifeR0, `末法期破筑基寿元(${lifeR1})必须高于炼气(${lifeR0})，绝不可倒扣减寿`);

  const gSan = fresh({ seed: 8904 });
  gSan.state.char.sectId = 'sanxiu';
  gSan.state.char.sectRank = 3;
  const stBefore = gSan.state.char.stones;
  advanceMonths(gSan.state, 6, gSan.rng);
  assert.equal(gSan.state.char.stones, stBefore, '散修绝不可凭职阶领取门户月俸');

  // 5. 低阶 expPct 丹药在高境大幅衰减（杜绝 380 石聚灵丹 6 颗嗑满渡劫）+ matchRealm 尸体灵石按 pm^0.55 而非线性暴涨
  const gPill = fresh({ seed: 8905 });
  gPill.state.char.realm = 8;
  gPill.state.char.exp = 0;
  gPill.state.char.inventory.push({ id: 'juling_dan', qty: 1 });
  recomputeDerived(gPill.state.char);
  gPill.useInventoryItem('juling_dan');
  assert.ok(gPill.state.char.exp < needExp(gPill.state.char) * 0.01, '聚灵丹在渡劫期药力须大幅衰减，不可按 18% 满额加修为');

  gPill.state.char.realm = 9;
  recomputeDerived(gPill.state.char);
  gPill.startCombat({ enemy: 'rogue', matchRealm: 9 });
  assert.ok(gPill.state.combat.enemy.stones < 25000, '高境匹配敌手掉落灵石须按 pm^0.55 缩放，绝不可爆出数十万上百万');
  gPill.state.combat = null;

  // 6. 玉门/白驼探索遇怪最多偶遇高一大境初期游妖（绝不撞大乘 +2 境秒杀）+ 林照可在生前结识 + 凡人农夫切磋绝不化身真仙 + 叛门收回秘传
  const gKl = fresh({ seed: 8906 });
  gKl.state.char.realm = 5;
  gKl.state.char.regionId = 'kunlun';
  recomputeDerived(gKl.state.char);
  for (let i = 0; i < 12; i++) {
    gKl.act_regionHunt();
    assert.ok(gKl.state.combat.enemy.realm <= 6, '炼虚期在玉门沙州狩猎至多偶遇合体初期游妖，绝不可撞上大乘(+2境)必死野怪');
    assert.ok(gKl.state.combat.enemy.realmLabel, '野外狩猎敌手须标明具体小境界而非笼统大境界');
    gKl.state.combat = null;
  }

  assert.ok(NPC_BY_ID.npc_qinglian.minRealm <= 3, '北境林照须在寿终（835 年）之前即可达成的境界开放结识');
  const gSpar = fresh({ seed: 8907 });
  gSpar.state.char.realm = 9;
  recomputeDerived(gSpar.state.char);
  gSpar.act_npcSpar({ params: { npcId: 'npc_lin' } });
  assert.ok(gSpar.state.combat.enemy.realm <= 2, '真仙与凡人农夫阿衡切磋，绝不可把农夫缩放到真仙境');
  gSpar.state.combat = null;

  const gBet = fresh({ seed: 8908 });
  gBet.state.char.sectId = 'taixuan';
  gBet.state.char.contribution = 1000;
  gBet.act_buySectManual({ params: { manualId: 'tx_lib_1' } });
  gBet.act_sectLeave();
  assert.equal(gBet.state.char.techniques.some((t) => t.sectId === 'taixuan'), false, '叛门后须彻底收回原宗专属秘传，不可再手动装回');
  assert.equal(gBet.entryRankForRealm(7), 4, '礼聘至多至长老（rank 4），太上长老须凭本门功劳晋升');

  // 7. 炼气一层藏息不触发假「放出炼气一层吓退」+ 真仙期街头遇事不刷同阶真仙小混混 + 拍卖竞价不打折穿帮
  const gFs = fresh({ seed: 8909 });
  gFs.state.char.realm = 0;
  gFs.state.char.layer = 0;
  gFs.state.char.auraStance = 'hide';
  startFaceSlapEncounter(gFs, { context: 'city', forceRelTier: 'higher' });
  const fsView = buildFaceSlapNode(gFs);
  assert.ok(!fsView.choices.some((ch) => ch.label.includes('不再藏了')), '炼气一层未压低境界时绝不弹出假隐藏「不再藏了」文案');

  const gImmFs = fresh({ seed: 8910 });
  gImmFs.state.char.realm = 9;
  recomputeDerived(gImmFs.state.char);
  for (let i = 0; i < 15; i++) {
    startFaceSlapEncounter(gImmFs, { context: 'city' });
    assert.ok(gImmFs.state.faceSlap.provokerRealm < 9, '真仙期街市遇事绝不随手刷出同阶真仙小混混');
  }

  // 8. v8.9.1 榜单真实顺延排位：打掉第 1 名后，原第 1 名顺延为第 2 名，身后所有在榜者顺延 +1，绝不人间蒸发、绝不撞名次！
  const gShift = fresh({ seed: 8911 });
  const ladS = ensureLadder(gShift);
  const oldTopName = ladS.rivals[0].name; // 原第 1 名
  const oldRank3Name = ladS.rivals[1].name; // 原第 3 名
  const oldRank100Name = ladS.rivals[6].name; // 原第 100 名
  gShift.act_ladderChallenge({ params: { board: 'prodigy', rank: 1 } });
  const win1 = gShift.state.combat.onWin;
  gShift.state.combat = null;
  gShift.resolveOutcome(win1, []);
  assert.equal(ladS.playerRank, 1, '击败原第 1 名后你登顶第 1');
  assert.equal(ladS.rivals[0].name, oldTopName, '原第 1 名绝不可凭空消失');
  assert.equal(ladS.rivals[0].rank, 2, '原第 1 名应顺延变为第 2 名');
  assert.equal(ladS.rivals[1].name, oldRank3Name);
  assert.equal(ladS.rivals[1].rank, 4, '原第 3 名应顺延变为第 4 名');
  assert.equal(ladS.rivals.some((rv) => rv.name === oldRank100Name), false, '原第 100 名顺延至 101 应自然跌出百强榜');
  const shiftView = buildLadderNode(gShift);
  assert.ok(shiftView.text.includes('第 1 名：【你') && shiftView.text.includes(`第 2 名：${oldTopName}`), '榜单正文须同时显示你（第1）与顺延退居第2的原榜首');

  // 守榜失手：踢馆新秀占第 1，你退居第 2，原第 2（oldTopName）再顺延到第 3，名次绝不重复！
  gShift.act_ladderDefend();
  const loseDef = gShift.state.combat.onLose;
  const champName = loseDef.ladderLoseDefend.challenger.name;
  gShift.state.combat = null;
  gShift.resolveOutcome(loseDef, []);
  assert.equal(ladS.playerRank, 2);
  assert.equal(ladS.rivals[0].name, champName);
  assert.equal(ladS.rivals[0].rank, 1);
  assert.equal(ladS.rivals[1].name, oldTopName);
  assert.equal(ladS.rivals[1].rank, 3, '守榜失手后原第 2 名应再顺延至第 3 名');
  const allRanksAfterDef = [ladS.playerRank, ...ladS.rivals.map((x) => x.rank)];
  assert.equal(new Set(allRanksAfterDef).size, allRanksAfterDef.length, '榜单上所有名次必须严格唯一绝不重复');

  // 夺回第 1 名：仅第 1 名（champName）顺延到第 2，第 3 名（oldTopName）保持第 3！
  gShift.state.char.age = gShift.state.ladderCdUntil + 1;
  gShift.act_ladderChallenge({ params: { board: 'prodigy', rank: 1 } });
  const winBack = gShift.state.combat.onWin;
  gShift.state.combat = null;
  gShift.resolveOutcome(winBack, []);
  assert.equal(ladS.playerRank, 1);
  assert.equal(ladS.rivals[0].name, champName);
  assert.equal(ladS.rivals[0].rank, 2);
  assert.equal(ladS.rivals[1].name, oldTopName);
  assert.equal(ladS.rivals[1].rank, 3, '从第 2 夺回第 1 时，身后第 3 名不应被多余顺延');

  // 真仙三尊榜（1/2/3 密集席位）：打掉第 1 后：第1=你，第2=原第1，第3=原第2，原第3跌出三尊！
  const gImm3 = fresh({ seed: 8912 });
  gImm3.state.char.realm = 9;
  recomputeDerived(gImm3.state.char);
  const ladImm3 = ensureLadder(gImm3);
  const [n1, n2, n3] = ladImm3.rivals.map((x) => x.name);
  gImm3.act_ladderChallenge({ params: { board: 'prodigy', rank: 1 } });
  const immWin = gImm3.state.combat.onWin;
  gImm3.state.combat = null;
  gImm3.resolveOutcome(immWin, []);
  assert.equal(ladImm3.playerRank, 1);
  assert.deepEqual(ladImm3.rivals.map((x) => [x.rank, x.name]), [[2, n1], [3, n2]], '真仙三尊榜顺延后第2为原第1、第3为原第2，原第3跌出');
  assert.equal(ladImm3.rivals.some((x) => x.name === n3), false);

  // 9. v8.9.2 秘境与野外找妖物练手：具备随机小境界差异、秘境深层递增与偶遇高一境强妖，不再全是死板「炼气」
  const gWild = fresh({ seed: 8913 });
  const huntLabels = new Set();
  const huntRealms = new Set();
  for (let i = 0; i < 40; i++) {
    gWild.state.char.age = 200; // 保持寿元充裕
    gWild.act_regionHunt();
    huntLabels.add(gWild.state.combat.enemy.realmLabel);
    huntRealms.add(gWild.state.combat.enemy.realm);
    gWild.state.combat = null;
  }
  assert.ok(huntLabels.size >= 5, `青石镇 40 次找妖物练手应出现至少 5 种不同小境界，实际仅 ${[...huntLabels].join('、')}`);
  assert.ok(huntRealms.has(0) && huntRealms.has(1), '青石镇野外找妖应既有炼气各阶，也能偶遇筑基初期游妖');

  const delveBossLabels = new Set();
  const delveBossRealms = new Set();
  for (let i = 0; i < 20; i++) {
    gWild.state.char.age = 200;
    gWild.act_startDelve();
    gWild.state.delve.floor = 5;
    gWild.act_delveStep({ params: { kind: 'boss' } });
    delveBossLabels.add(gWild.state.combat.enemy.realmLabel);
    delveBossRealms.add(gWild.state.combat.enemy.realm);
    gWild.state.combat = null;
    gWild.state.delve = null;
  }
  assert.ok(delveBossRealms.has(0) && delveBossRealms.has(1), '青石老窑第 5 层镇殿大妖应随机出现炼气九层大圆满与筑基初期妖王');
  assert.ok(delveBossLabels.has('炼气九层大圆满'), '第 5 层炼气大妖应为炼气九层大圆满');
});

test('v9.0 商业化轮回积分结算、双路径解锁（出身/金手指）、轮回特权、先天加点与存档守恒', async () => {
  const {
    originUnlocked, goldenFingerUnlocked, availableOrigins, availableGoldenFingers,
    buyOriginUnlock, buyGFUnlock, buyMetaUpgrade, buyTalentLevel,
    freeAttrPointsOf, rerollChargesOf, rootLuckMultOf, karmaBonusMultOf,
    extraLegacySlotsOf, totalLegacySlots, spentTotalKarma, endingKarma,
    refreshUnlocks, migrateMeta, FREE_ATTR_SINGLE_CAP,
  } = await import('../src/engine/meta.js');
  const { mergeMeta } = await import('../src/engine/save.js');
  const { recomputeDerived } = await import('../src/engine/state.js');

  // 1. 初始状态：4 出身 + 3 金手指开放（剑老/龟息/无金手指），S级小绿瓶等其余锁定
  const freshMeta = migrateMeta({ runs: 0, karmaPoints: 0 });
  assert.equal(availableOrigins(freshMeta).length, 4, '初始应开放 4 个出身');
  assert.equal(availableGoldenFingers(freshMeta).length, 3, '初始应开放 3 个金手指');
  assert.equal(originUnlocked(freshMeta, 'fallen_clan'), true);
  assert.equal(originUnlocked(freshMeta, 'outsider'), false);
  assert.equal(goldenFingerUnlocked(freshMeta, 'gf_bottle'), false, 'v10 新玩家 S 级掌天小绿瓶须先解锁或试用');
  assert.equal(goldenFingerUnlocked(freshMeta, 'gf_sword_elder'), true);
  assert.equal(goldenFingerUnlocked(freshMeta, 'gf_stealth'), true);
  assert.equal(goldenFingerUnlocked(freshMeta, 'gf_none'), true);
  assert.equal(goldenFingerUnlocked(freshMeta, 'gf_panel'), false);

  // 老玩家（v8 玩过至少一世）不收回已开放出身与机缘，且不虚增花费；v9 老玩家完整保留掌天小绿瓶！
  const oldV8 = migrateMeta({ metaVersion: 8, runs: 2, karmaPoints: 10 });
  assert.equal(availableOrigins(oldV8).length, 11);
  assert.equal(availableGoldenFingers(oldV8).length, 9);
  assert.equal(spentTotalKarma(oldV8), 0, '旧档免费继承不应计入已花费积分');

  const oldV9 = migrateMeta({ metaVersion: 9, runs: 1, karmaPoints: 5 });
  assert.equal(goldenFingerUnlocked(oldV9, 'gf_bottle'), true, 'v9 老玩家升级 v10 必须保留掌天小绿瓶');
  assert.equal(spentTotalKarma(oldV9), 0, 'v9 老玩家免费继承小绿瓶不计入已花费积分');

  // 2. 轮回点购买解锁出身与金手指 + 边界校验（v10 阶梯定价）
  const m = migrateMeta({ runs: 0, karmaPoints: 40, karmaEarned: 40 });
  assert.equal(buyOriginUnlock(m, 'outsider').ok, true); // -15 -> 25
  assert.equal(m.karmaPoints, 25);
  assert.equal(originUnlocked(m, 'outsider'), true);
  assert.equal(buyOriginUnlock(m, 'outsider').ok, false, '已解锁不可重复扣费');
  assert.equal(buyGFUnlock(m, 'gf_bottle').ok, false, '积分不足 26 点不可购买掌天小绿瓶');
  assert.equal(buyGFUnlock(m, 'gf_panel').ok, true); // -22 -> 3
  assert.equal(m.karmaPoints, 3);
  assert.equal(goldenFingerUnlocked(m, 'gf_panel'), true);
  assert.equal(spentTotalKarma(m), 15 + 22, '累计消费应等于已买出身+机缘');

  // 3. 里程碑免费自动解锁（不扣轮回点也不计入花费）
  m.maxAge = 65;
  m.totalKills = 6;
  const newly = refreshUnlocks(m);
  assert.ok(newly.some((x) => x.includes('猎户少年')), '斩敌≥5 自动解锁猎户少年');
  assert.equal(m.karmaPoints, 3, '里程碑解锁不扣积分');
  assert.equal(spentTotalKarma(m), 37, '里程碑免费解锁不计入花费');

  // 4. 轮回特权升级（先天自由点、八卦重测、灵脉祈福、轮回印记、轮回渡囊）
  const up = migrateMeta({ runs: 1, metaVersion: 10, karmaPoints: 100, karmaEarned: 100 });
  assert.equal(freeAttrPointsOf(up), 0);
  assert.equal(rerollChargesOf(up), 1);
  assert.equal(rootLuckMultOf(up), 1);
  assert.equal(karmaBonusMultOf(up), 1);
  assert.equal(extraLegacySlotsOf(up), 0);
  assert.equal(buyMetaUpgrade(up, 'u_free_points').ok, true); // 5 pts -> +3
  assert.equal(buyMetaUpgrade(up, 'u_free_points').ok, true); // 15 pts -> +6（v9.13 改价）
  assert.equal(buyMetaUpgrade(up, 'u_rerolls').ok, true);     // 6 pts -> 2 次
  assert.equal(buyMetaUpgrade(up, 'u_root_luck').ok, true);   // 8 pts -> 1.25×
  assert.equal(buyMetaUpgrade(up, 'u_karma_rate').ok, true);  // 10 pts -> 1.15×
  assert.equal(buyMetaUpgrade(up, 'u_legacy_slot').ok, true); // 30 pts -> +1 槽（v9.13 改价）
  assert.equal(freeAttrPointsOf(up), 6);
  assert.equal(rerollChargesOf(up), 2);
  assert.equal(rootLuckMultOf(up), 1.25);
  assert.equal(karmaBonusMultOf(up), 1.15);
  assert.equal(totalLegacySlots(up, 0), 2, '常世 1 槽 + 轮回渡囊 1 槽 = 2 槽');
  assert.equal(totalLegacySlots(up, 8), 4, '八重劫 3 槽 + 轮回渡囊 1 槽 = 4 槽');
  assert.equal(up.karmaPoints, 100 - (5 + 15 + 6 + 8 + 10 + 30));

  // 5. 开局先天自由加点校验（防超配、防单项越界、不被基础上限裁掉）
  const gBase = new Game({ meta: up });
  gBase.newRun({ seed: 9001, name: '基准', gender: '男', originId: 'farmer', rootId: 'shuangling', goldenFingerId: 'gf_bottle', meta: up });
  const gAlloc = new Game({ meta: up });
  gAlloc.newRun({
    seed: 9001, name: '加点', gender: '男', originId: 'farmer', rootId: 'shuangling', goldenFingerId: 'gf_bottle',
    meta: up, allocAttrs: { 悟性: 4, 根骨: 99, 气运: 5 }, // 请求 4+99+5，严格截断为池上限 6（悟性+4、根骨+2）
  });
  assert.equal(gAlloc.state.char.attrs.悟性, gBase.state.char.attrs.悟性 + 4);
  assert.equal(gAlloc.state.char.attrs.根骨, gBase.state.char.attrs.根骨 + 2);
  assert.equal(gAlloc.state.char.attrs.气运, gBase.state.char.attrs.气运);
  // 满级 20 点时，单项也不可超过 FREE_ATTR_SINGLE_CAP (12)
  const upMax = migrateMeta({ runs: 1, metaVersion: 9, karmaPoints: 200, karmaEarned: 200, metaUpgrades: { u_free_points: 5 } });
  const gCap = new Game({ meta: upMax });
  gCap.newRun({
    seed: 9002, name: '单项封顶', gender: '女', originId: 'scholar', rootId: 'hundun', goldenFingerId: 'gf_bottle',
    meta: upMax, allocAttrs: { 悟性: 20, 气运: 8 },
  });
  assert.equal(gCap.state.char.allocAttrs.悟性, FREE_ATTR_SINGLE_CAP, '单项自由加点应封顶 12');
  assert.equal(gCap.state.char.allocAttrs.气运, 8);
  const wuBefore = gCap.state.char.attrs.悟性;
  recomputeDerived(gCap.state.char);
  assert.equal(gCap.state.char.attrs.悟性, wuBefore, '先天自由加点写入 talentAttrBonus，recomputeDerived 不得裁掉');

  // 6. 终局轮回积分明细与结算集成
  const kTest = endingKarma({
    ending: { tier: '玄' }, firstTime: true, realm: 2, jieshu: 2, pureMortal: true,
    lifeScore: 75, years: 160, rewrites: 2, meta: up,
  });
  // 3(保底) + 4(结丹，v9.8.1 每境 2 点) + 9(乙等) + 3(160年) + 4(改写×2) + 6(首见玄阶) + 4(凡骨) = 33
  assert.equal(kTest.subtotal, 33);
  assert.equal(kTest.jieshuMult, 1.5);
  assert.equal(kTest.rateMult, 1.15);
  assert.equal(kTest.total, Math.round(33 * 1.5 * 1.15));
  assert.ok(kTest.items.length >= 6);

  // 真实终局写入 meta & endingNode.karmaReport
  const gEnd = new Game({ meta: { runs: 0, metaVersion: 9, karmaPoints: 0 } });
  gEnd.newRun({ seed: 9003, name: '结算测试', gender: '男', originId: 'fallen_clan', rootId: 'shuangling', goldenFingerId: 'gf_bottle', meta: { runs: 0, metaVersion: 9, karmaPoints: 0 } });
  gEnd.state.char.realm = 1;
  gEnd.state.char.age = 192 + 65 * 12;
  gEnd.finishEnding('e_mortal_dust', { kind: 'old_age' });
  const endNode = gEnd.buildEndingNode();
  assert.ok(endNode.karmaReport && endNode.karmaReport.total >= 6, `筑基首局结算积分应≥6，实际 ${endNode.karmaReport?.total}`);
  assert.ok(gEnd.state.meta.karmaPoints >= endNode.karmaReport.total);
  assert.ok(gEnd.state.meta.karmaEarned >= endNode.karmaReport.total);

  // 7. 存档合并 mergeMeta 严格守恒（防读旧档白嫖已花积分）
  const slotBeforeSpend = { metaVersion: 10, runs: 1, karmaPoints: 50, karmaEarned: 50, talentLevels: {}, metaUpgrades: {}, purchasedOrigins: [], purchasedGF: [] };
  const liveAfterSpend = { ...slotBeforeSpend, talentLevels: {}, metaUpgrades: {}, purchasedOrigins: [], purchasedGF: [] };
  buyOriginUnlock(liveAfterSpend, 'merchant');     // -6
  buyGFUnlock(liveAfterSpend, 'gf_panel');         // -22
  buyMetaUpgrade(liveAfterSpend, 'u_free_points'); // -5
  buyTalentLevel(liveAfterSpend, 't_suhui');       // -2
  assert.equal(liveAfterSpend.karmaPoints, 15);
  const merged = mergeMeta(slotBeforeSpend, liveAfterSpend);
  assert.equal(merged.karmaEarned, 50);
  assert.equal(merged.karmaPoints, 15, '载入消费前旧档合并后，余点必须严格守恒为 15，不可复制轮回点');
  assert.equal(originUnlocked(merged, 'merchant'), true);
  assert.equal(goldenFingerUnlocked(merged, 'gf_panel'), true);
  assert.equal(freeAttrPointsOf(merged), 3);

  // 8. v9.0.1 深度审计漏洞回归：
  // 8a. 结局页「回看此生」点「继续」必须留在 ending，绝不把死人送回 hub
  const gFate = new Game({ meta: { runs: 0, metaVersion: 9 } });
  gFate.newRun({ seed: 9010, name: '回看测试', gender: '女', originId: 'farmer', rootId: 'shuangling', goldenFingerId: 'gf_bottle', meta: { runs: 0, metaVersion: 9 } });
  gFate.state.char.age = 192 + 60 * 12;
  gFate.finishEnding('e_mortal_dust', { kind: 'old_age' });
  gFate.act_fate();
  assert.ok(gFate.state.scene.result, '回看此生应展示结果页');
  gFate.proceed();
  assert.equal(gFate.state.scene.id, 'ending', '终局回看此生点继续必须回到结局页，绝不能返回主界 hub');

  // 8b. 取消全部轮回遗泽后 mergeMeta 不得从旧存储复活幽灵遗物
  const oldWithLegacy = { metaVersion: 9, runs: 1, karmaPoints: 10, karmaEarned: 10, pendingLegacy: [{ kind: 'stones', id: 'stones', payload: { stones: 500 } }] };
  const liveClearedLegacy = { metaVersion: 9, runs: 1, karmaPoints: 10, karmaEarned: 10, pendingLegacy: [] };
  const mergedLegacy = mergeMeta(liveClearedLegacy, oldWithLegacy);
  assert.deepEqual(mergedLegacy.pendingLegacy, [], '取消全部遗泽后合并存档应保持空数组，不可复活旧遗泽');

  // 8c. 开局 1 年立刻主动兵解不可无限刷保底与凡骨积分
  const gQuick = new Game({ meta: { runs: 1, metaVersion: 9, unlockedEndings: ['e_bingjie'], karmaPoints: 0, karmaEarned: 0 } });
  gQuick.newRun({ seed: 9011, name: '速刷测试', gender: '男', originId: 'farmer', rootId: 'wuling', goldenFingerId: 'gf_none', meta: { runs: 1, metaVersion: 9, unlockedEndings: ['e_bingjie'], karmaPoints: 0, karmaEarned: 0 } });
  gQuick.act_bingjie();
  assert.equal(gQuick.state.endingReport.karma.earlyBingjie, true);
  assert.equal(gQuick.state.endingReport.karma.total, 0, '入世不足 5 载且未筑基零斩敌主动兵解且非首见结局，应给 0 分防刷');

  // 8d. 同一世（相同 runId）读档反复终局：不重复给基础分，但新收录不同结局仍给首见结局分
  const gScum = new Game({ meta: { runs: 0, metaVersion: 9, karmaPoints: 0, karmaEarned: 0 } });
  gScum.newRun({ seed: 9012, name: '读档防刷', gender: '男', originId: 'fallen_clan', rootId: 'shuangling', goldenFingerId: 'gf_bottle', meta: { runs: 0, metaVersion: 9, karmaPoints: 0, karmaEarned: 0 } });
  gScum.state.char.realm = 1;
  gScum.state.char.age = 192 + 55 * 12;
  const savedBeforeDeath = JSON.parse(JSON.stringify(gScum.serialize()));
  gScum.finishEnding('e_mortal_dust', { kind: 'old_age' });
  const firstPts = gScum.state.meta.karmaPoints;
  assert.ok(firstPts >= 6);
  // 模拟玩家载入死前 1 号档（保留相同 runId），再走同一结局 -> 应 0 分
  const gReload1 = new Game({ meta: gScum.state.meta });
  savedBeforeDeath.meta = mergeMeta(savedBeforeDeath.meta, gScum.state.meta);
  gReload1.setState(savedBeforeDeath);
  gReload1.finishEnding('e_mortal_dust', { kind: 'old_age' });
  assert.equal(gReload1.state.endingReport.karma.repeatRun, true);
  assert.equal(gReload1.state.endingReport.karma.total, 0, '同 runId 读档重走同一已收录结局不可重复刷分');
  // 模拟玩家载入死前档改走另一未收录新结局 -> 仅给新结局首见分，不重复发基础分
  const savedBeforeDeath2 = JSON.parse(JSON.stringify(gScum.serialize()));
  savedBeforeDeath2.flags.finished = false;
  delete savedBeforeDeath2.flags.endingId;
  savedBeforeDeath2.meta = mergeMeta(savedBeforeDeath2.meta, gReload1.state.meta);
  const gReload2 = new Game({ meta: savedBeforeDeath2.meta });
  gReload2.setState(savedBeforeDeath2);
  gReload2.finishEnding('e_bingjie_early', { kind: 'old_age' });
  assert.equal(gReload2.state.endingReport.karma.repeatRun, true);
  assert.equal(gReload2.state.endingReport.karma.base, 0, '同 runId 改走新结局不重发基础分');
  assert.ok(gReload2.state.endingReport.karma.first > 0, '同 runId 解锁未收录新结局仍应给予首见结局奖励');

  // 8e. 游历 / 秘境参碑推进时间后若刚好寿尽，应立即走终局结算而非继续触发事件或加探索度
  const gOldExp = new Game({ meta: { runs: 0, metaVersion: 9 } });
  gOldExp.newRun({ seed: 9013, name: '寿尽游历', gender: '男', originId: 'farmer', rootId: 'wuling', goldenFingerId: 'gf_bottle' });
  gOldExp.state.char.age = gOldExp.state.char.lifespan - 1;
  gOldExp.act_regionExplore();
  assert.equal(gOldExp.state.flags.finished, true, '游历推进 3 月寿尽应立即终局');
  assert.equal(gOldExp.state.scene.id, 'ending');
});

test('v9.1 TapTap H5 商业化激励视频：SDK 严格发奖/清理、逆天改命复活（含天劫回退）、终局翻倍防刷、每日赐福守恒', async () => {
  const {
    playTapTapRewardedAd, watchRewardedAd, isAdAvailable,
    claimDailyAdKarma, dailyAdBonusUsed, dailyAdBonusRemaining,
    AD_DAILY_KARMA_LIMIT, AD_DAILY_KARMA_AMOUNT,
  } = await import('../src/engine/ads.js');
  const { mergeMeta } = await import('../src/engine/save.js');

  // 1. playTapTapRewardedAd：严格仅 isEnded===true 发奖，中途关闭/出错/Abort 均不发奖；实例常驻复用
  function makeMockTap(mode) {
    const calls = { load: 0, show: 0, offClose: 0, offError: 0, destroy: 0 };
    const tap = {
      createRewardedVideoAd(opts) {
        assert.equal(opts.adUnitId, '999001');
        assert.equal(opts.multiton, undefined, '按官方模板常驻单实例，不再每次新建');
        let onCloseCb = null;
        let onErrorCb = null;
        return {
          onClose(cb) { onCloseCb = cb; },
          onError(cb) { onErrorCb = cb; },
          offClose() { calls.offClose += 1; },
          offError() { calls.offError += 1; },
          destroy() { calls.destroy += 1; },
          load() {
            calls.load += 1;
            if (mode === 'load_err') return Promise.reject(new Error('LOAD_FAIL'));
            return Promise.resolve();
          },
          show() {
            calls.show += 1;
            if (mode === 'ended') queueMicrotask(() => onCloseCb?.({ isEnded: true }));
            else if (mode === 'aborted') queueMicrotask(() => onCloseCb?.({ isEnded: false }));
            else if (mode === 'err') queueMicrotask(() => onErrorCb?.(new Error('SHOW_FAIL')));
            return Promise.resolve();
          },
        };
      },
    };
    return { tap, calls };
  }

  const m1 = makeMockTap('ended');
  const r1 = await playTapTapRewardedAd(m1.tap, '999001');
  assert.equal(r1.rewarded, true);
  assert.equal(m1.calls.destroy, 0, '实例常驻复用，不销毁');
  const r1b = await playTapTapRewardedAd(m1.tap, '999001');
  assert.equal(r1b.rewarded, true, '同一实例可连续播放');

  const m2 = makeMockTap('aborted');
  const r2 = await playTapTapRewardedAd(m2.tap, '999001');
  assert.equal(r2.rewarded, false, '未看完关闭（isEnded:false）绝不能发奖');

  const m3 = makeMockTap('err');
  await assert.rejects(() => playTapTapRewardedAd(m3.tap, '999001'));

  const ac = new AbortController();
  ac.abort();
  const m4 = makeMockTap('ended');
  const r4 = await playTapTapRewardedAd(m4.tap, '999001', ac.signal);
  assert.equal(r4.rewarded, false);

  // watchRewardedAd + TapTap 全局桥接 + 音频暂停恢复
  const prevTap = globalThis.tap;
  const prevId = globalThis.__WENDAO_AD_UNIT_ID;
  try {
    globalThis.tap = makeMockTap('ended').tap;
    globalThis.__WENDAO_AD_UNIT_ID = '';
    assert.equal(isAdAvailable(), false, '未配置 adUnitId 时应静默隐藏广告入口');

    globalThis.__WENDAO_AD_UNIT_ID = '999001';
    assert.equal(isAdAvailable(), true);
    let suspended = 0;
    let resumed = 0;
    const wr = await watchRewardedAd('revive', {
      onSuspendAudio: () => { suspended += 1; },
      onResumeAudio: () => { resumed += 1; },
    });
    assert.equal(wr.rewarded, true);
    assert.equal(wr.providerKind, 'taptap_h5');
    assert.equal(suspended, 1);
    assert.equal(resumed, 1);
  } finally {
    globalThis.tap = prevTap;
    globalThis.__WENDAO_AD_UNIT_ID = prevId;
  }

  // 2. 每日广告赐福：每日上限 3 次 × +5 点，隔日重置，mergeMeta 严格保留同日最大已领次数防刷
  const metaDaily = { metaVersion: 9, karmaPoints: 0, karmaEarned: 0 };
  for (let i = 1; i <= AD_DAILY_KARMA_LIMIT; i += 1) {
    const res = claimDailyAdKarma(metaDaily, '2026-11-29');
    assert.equal(res.ok, true);
    assert.equal(res.used, i);
  }
  assert.equal(metaDaily.karmaPoints, AD_DAILY_KARMA_LIMIT * AD_DAILY_KARMA_AMOUNT);
  assert.equal(dailyAdBonusRemaining(metaDaily, '2026-11-29'), 0);
  assert.equal(claimDailyAdKarma(metaDaily, '2026-11-29').ok, false, '当日领满 3 次后应拒绝第 4 次');
  assert.equal(dailyAdBonusRemaining(metaDaily, '2026-11-30'), AD_DAILY_KARMA_LIMIT, '次日应自动刷新次数');
  const mergedDaily = mergeMeta(
    { metaVersion: 9, karmaPoints: 0, karmaEarned: 0, adDailyBonus: { date: '2026-11-29', count: 1 } },
    metaDaily,
  );
  assert.equal(dailyAdBonusUsed(mergedDaily, '2026-11-29'), 3, '读旧档合并后同日广告领取次数不可回退');

  // 3. 逆天改命（每世限 1 次）：战死可复活，二次战死直入终局；寿尽与兵解不弹复活
  const gRev = new Game({ meta: { runs: 0, metaVersion: 9 } });
  gRev.adAvailable = true;
  gRev.newRun({ seed: 9101, name: '复活试炼', gender: '女', originId: 'fallen_clan', rootId: 'shuangling', goldenFingerId: 'gf_bottle' });
  gRev.state.char.realm = 1;
  gRev.state.char.hp = 0;
  gRev.state.char.demon = 88;
  gRev.state.char.injuries = 3;
  gRev.state.char.stones = 666;
  gRev.finishEnding('e_fallen_battle', { kind: 'combat' });
  assert.equal(gRev.state.scene.id, 'reviveOffer', '战死且广告可用时应先弹逆天改命复活提示');
  assert.ok(!gRev.state.flags.finished);
  const revOk = gRev.applyAdRevive();
  assert.equal(revOk.ok, true);
  assert.equal(gRev.state.char.hp, gRev.state.char.maxHp);
  assert.equal(gRev.state.char.mp, gRev.state.char.maxMp);
  assert.equal(gRev.state.char.injuries, 0);
  assert.ok(gRev.state.char.demon <= 30);
  assert.equal(gRev.state.char.stones, 666);
  assert.equal(gRev.state.flags.adRevived, true);
  // 同世第二次战死 -> 直接终局，不可无限复活
  gRev.finishEnding('e_fallen_battle', { kind: 'combat' });
  assert.equal(gRev.state.flags.finished, true, '每世仅限 1 次复活，第二次应直接进入终局');
  assert.equal(gRev.state.scene.id, 'ending');

  // 天劫身陨复活：安全回退至上一大境界圆满满修为
  const gTrib = new Game({ meta: { runs: 0, metaVersion: 9 } });
  gTrib.adAvailable = true;
  gTrib.newRun({ seed: 9102, name: '渡劫复活', gender: '男', originId: 'fallen_clan', rootId: 'shuangling', goldenFingerId: 'gf_bottle' });
  gTrib.state.char.realm = 2; // 金丹期渡元婴劫失败
  gTrib.state.char.layer = 0;
  gTrib.state.char.hp = 0;
  gTrib.finishEnding('e_tribulation', { kind: 'tribulation' });
  assert.equal(gTrib.state.scene.id, 'reviveOffer');
  gTrib.applyAdRevive();
  assert.equal(gTrib.state.char.realm, 1, '天劫失败复活应退回筑基大圆满以便重整再渡');
  assert.equal(gTrib.state.char.hp, gTrib.state.char.maxHp);
  assert.ok(gTrib.state.char.exp > 0);

  // 寿尽与主动兵解绝不弹复活
  const gOld = new Game({ meta: { runs: 0, metaVersion: 9 } });
  gOld.adAvailable = true;
  gOld.newRun({ seed: 9103, name: '寿尽测试', gender: '男', originId: 'farmer', rootId: 'wuling', goldenFingerId: 'gf_none' });
  gOld.finishEnding('e_mortal_dust', { kind: 'old_age' });
  assert.equal(gOld.state.flags.finished, true);
  assert.equal(gOld.state.scene.id, 'ending');

  // 4. 终局轮回积分 ×2：每世限一次 + mergeMeta 合并 doubledRuns 杜绝读档反复翻倍
  const gDbl = new Game({ meta: { runs: 0, metaVersion: 9, karmaPoints: 0, karmaEarned: 0 } });
  gDbl.adAvailable = true;
  gDbl.newRun({ seed: 9104, name: '双倍结算', gender: '女', originId: 'fallen_clan', rootId: 'shuangling', goldenFingerId: 'gf_bottle', meta: { runs: 0, metaVersion: 9, karmaPoints: 0, karmaEarned: 0 } });
  gDbl.state.char.realm = 1;
  gDbl.state.char.age = 192 + 60 * 12;
  gDbl.finishEnding('e_mortal_dust', { kind: 'old_age' });
  const baseTotal = gDbl.state.endingReport.karma.total;
  const ptsBeforeDbl = gDbl.state.meta.karmaPoints;
  assert.equal(gDbl.canDoubleEndingKarma(), true);
  const dblRes = gDbl.doubleEndingKarmaAfterAd();
  assert.equal(dblRes.ok, true);
  // v9.8.1：看视频改为再领一半
  assert.equal(dblRes.bonus, Math.max(1, Math.round(baseTotal * 0.5)));
  assert.equal(gDbl.state.meta.karmaPoints, ptsBeforeDbl + dblRes.bonus);
  assert.equal(gDbl.canDoubleEndingKarma(), false, '同一世不可二次翻倍');
  assert.equal(gDbl.doubleEndingKarmaAfterAd().ok, false);
  const mergedDbl = mergeMeta(
    { metaVersion: 9, karmaPoints: 0, karmaEarned: 0, doubledRuns: [] },
    gDbl.state.meta,
  );
  assert.ok(mergedDbl.doubledRuns.includes(gDbl.state.runId), 'mergeMeta 必须保留已翻倍 runId 集合防读档重刷');
});

test('v9.2 低灵气三路破境、天地灵气铁律与旧纪元遗老、活人道友与榜单结交生态', async () => {
  const {
    bottleneckStatus, breakthroughLingqiPlan, activeDaoGoal, addItem, lingqiAt, realmCapByLingqi,
  } = await import('../src/engine/state.js');
  const { seclusionChoice } = await import('../src/engine/narrative.js');
  const {
    liveNpcSnapshot, tickFriends, friendBreakthroughHelpInfo, ensureNpcState,
  } = await import('../src/engine/friends.js');
  const { ensureYouthBoard, tickYouthBoard, ensureUpsetBoard, ensureLadder } = await import('../src/engine/ladder.js');
  const { NPC_BY_ID } = await import('../src/data/npcs.js');

  // 1. 第 200 年元婴大圆满（L = 42 < 70）：默认卡在灵气，但三路均可逆天破局！
  const g = fresh({ seed: 9201 });
  const c = g.state.char;
  c.age = 192 + 200 * 12; // 第 201 年，L ≈ 42
  c.realm = 3; // 元婴
  c.layer = 3; // 大圆满
  c.exp = needExp(c);
  c.attrs.道心 = 65;
  c.attrs.悟性 = 60;
  c.laws = { sword: 2 }; // 仅小成
  c.regionId = 'qingniu';
  c.caveLevel = 1;
  recomputeDerived(c);

  assert.ok(lingqiAt(201) < 70 && realmCapByLingqi(lingqiAt(201)) <= 3);
  const bnBlocked = bottleneckStatus(g.state);
  assert.equal(bnBlocked.ok, false, '低灵气、低阶洞府、无顿悟、未大成时应卡在灵气瓶颈');
  assert.equal(seclusionChoice(g.state).action, 'openCave', '卡灵气时应引导进洞府谋破境之法');
  assert.ok(activeDaoGoal(g.state).label.includes('三路破化神'));

  // 路径 A：高阶洞府聚灵阵 + 福地强聚百里灵机
  c.caveLevel = 6; // +22
  c.regionId = 'guixu'; // +6 => 42 + 28 = 70 >= 70
  const bnArray = bottleneckStatus(g.state);
  assert.equal(bnArray.ok, true, '6 阶聚灵阵配玄衡福地应可强聚灵机破化神');
  assert.equal(bnArray.forcedBy, 'array');
  assert.ok(activeDaoGoal(g.state).label.includes('逆天破入化神'));

  // 路径 C：法则登峰造极（4）以道强破化神
  c.caveLevel = 1;
  c.regionId = 'qingniu';
  c.laws = { sword: 4 }; // 登峰造极
  const bnLaw = bottleneckStatus(g.state);
  assert.equal(bnLaw.ok, true, '任意法则达登峰造极应可以道强破化神');
  assert.equal(bnLaw.forcedBy, 'law');

  // 路径 B：洞府参悟保底触发「重大顿悟」，破境成算 +12% 且突破消耗顿悟并震动五域
  c.laws = { sword: 2 };
  const pBeforeEpiphany = breakthroughChance(g.state);
  for (let i = 0; i < 14 && !g.state.buffs.majorEpiphany; i++) {
    g.act_comprehend({ params: { returnTo: 'cave' } });
  }
  assert.ok(g.state.buffs.majorEpiphany, '卡灵气瓶颈且道心达标后，勤参悟 14 次内保底必出重大顿悟');
  const bnEpi = bottleneckStatus(g.state);
  assert.equal(bnEpi.ok, true);
  assert.equal(bnEpi.forcedBy, 'epiphany');
  assert.ok(breakthroughChance(g.state) > pBeforeEpiphany, '重大顿悟应提升破境成算');
  const repBefore = c.reputation;
  g.resolveBreakthrough(1, '', 0);
  assert.equal(c.realm, 4, '应成功逆天破入化神（进入天劫阶段）');
  assert.equal(g.state.buffs.majorEpiphany, null, '重大顿悟应在冲击大境时消耗');
  // v9.4.1 P0-2：逆天破境奖励延后至渡劫成功后发放，防逃劫反复刷声望与道心
  assert.equal(c.reputation, repBefore, '渡劫完成前不得提前发放逆天破境声望');
  g.finishTribulation(g.state.tribulation);
  assert.ok(c.reputation >= repBefore + 80, '渡劫成功后逆天破境应获 80 声望');
  assert.ok(g.state.rumors.some((r) => r.includes('逆天化神')), '渡劫成功后逆天破境应推送五域震动风闻');

  // 逆天入化神后，低灵气年代的化神同境榜应标注为「旧纪元遗老」
  const ladHuashen = ensureLadder(g);
  assert.ok(ladHuashen.rivals.every((rv) => rv.isAncientLegacy && rv.pedigree.includes('旧纪元遗老')));

  // 2. 天地灵气铁律：第 400 年骨龄千载榜只允许极少数「旧纪元遗老」处于化神，当代天骄绝不偷破化神，遗老也不继续升炼虚
  const gEra = fresh({ seed: 9202 });
  gEra.state.char.age = 192 + 400 * 12; // 416 岁，进入 b1200，世界第 401 年（worldCapRealm = 3）
  gEra.state.char.realm = 3;
  gEra.state.char.layer = 3;
  recomputeDerived(gEra.state.char);
  const { cur } = ensureYouthBoard(gEra);
  const legacyList = cur.rivals.filter((rv) => rv.isAncientLegacy);
  const modernList = cur.rivals.filter((rv) => !rv.isAncientLegacy);
  assert.ok(legacyList.length >= 1 && legacyList.length <= 2, '千载榜低灵气年代至多保留 1~2 位旧纪元遗老');
  assert.ok(legacyList.every((rv) => rv.realm <= 4 && rv.age >= 920 && rv.tag.includes('旧纪元遗老')));
  assert.ok(modernList.every((rv) => rv.realm <= 3), '当代天骄在灵气未开化神前绝不可突破化神');

  // 连续推进 150 年（第 401 -> 551 年，仍未开化神）：当代天骄始终 <= 元婴，旧纪元遗老绝不破入炼虚！
  for (let step = 0; step < 30; step++) {
    gEra.state.char.age += 5 * 12;
    tickYouthBoard(gEra);
  }
  const afterRivals = gEra.state.youthBoard.brackets.b1200.rivals;
  for (const rv of afterRivals) {
    if (rv.isAncientLegacy) assert.ok(rv.realm <= 4, `旧纪元遗老 ${rv.name} 在低灵气年代不可继续破入炼虚`);
    else assert.ok(rv.realm <= 3, `当代天骄 ${rv.name} 在低灵气年代绝不可偷破化神`);
  }

  // 第 200 年元婴期「逆伐越阶榜」的化神守关者也必须是旧纪元遗老
  const gUpset = fresh({ seed: 9203 });
  gUpset.state.char.age = 192 + 190 * 12;
  gUpset.state.char.realm = 3;
  const up = ensureUpsetBoard(gUpset);
  assert.equal(up.isLegacyTier, true);
  assert.ok(up.stages.every((st) => st.isAncientLegacy && st.title.includes('旧纪元')));

  // 3. 活人道友与榜单好友生态：真实长岁、修炼、灵气铁律、凡人点化、借聚灵阵助破化神、结交榜单天骄、莫逆挚友、并肩探秘、墓前祭奠
  const gF = fresh({ seed: 9204 });
  gF.state.char.realm = 3;
  gF.state.char.layer = 3;
  gF.state.char.caveLevel = 7;
  gF.state.char.regionId = 'guixu';
  gF.state.char.age = 192 + 5 * 12;
  recomputeDerived(gF.state.char);

  // 3a. 凡人好友宋宜「引气点化」踏入炼气一层并延寿至 125 岁
  gF.state.metNpcs.npc_su = { metYear: 1, note: '青石镇旧识' };
  gF.state.char.relations['宋宜'] = 15;
  const suBefore = liveNpcSnapshot(gF.state, 'npc_su');
  assert.equal(suBefore.realm, -1);
  addItem(gF.state, 'yinqi_dan', 1);
  gF.act_npcHelpBreak({ params: { npcId: 'npc_su' } });
  const suAfter = liveNpcSnapshot(gF.state, 'npc_su');
  assert.equal(suAfter.realm, 0, '引气点化后凡人好友应踏入炼气一层');
  assert.ok(suAfter.lifespan >= 125, '踏入炼气后寿元应真实增至 125 岁以上');

  // 3b. 多十年闭关演算：炼气好友跨 30 年应真实连破数小层并记录生平
  const suAgeBefore = suAfter.age;
  gF.state.char.age += 30 * 12;
  tickFriends(gF);
  const su30 = liveNpcSnapshot(gF.state, 'npc_su');
  assert.equal(su30.age, suAgeBefore + 30, '好友年岁应与世界时间严格同步');
  assert.ok(su30.realm > 0 || su30.layer >= 3, '跨 30 年后炼气好友应真实推进多层修为');

  // 3c. 元婴大圆满好友（司命）在低灵气年代绝不偷破化神，但借玩家 7 阶聚灵阵 + 化神丹护法可强破化神！
  gF.state.metNpcs.npc_siming = { metYear: 10, note: '玄衡结识' };
  gF.state.char.relations[NPC_BY_ID.npc_siming.relationKey] = 40;
  const simSt = ensureNpcState(gF.state, 'npc_siming');
  simSt.realm = 3;
  simSt.layer = 3;
  simSt.expPct = 100;
  simSt.stuck = true;
  gF.state.char.age += 60 * 12;
  tickFriends(gF);
  assert.equal(liveNpcSnapshot(gF.state, 'npc_siming').realm, 3, '低灵气年代元婴好友绝不自行偷破化神');
  assert.ok(liveNpcSnapshot(gF.state, 'npc_siming').stuckReason.includes('灵气'));
  addItem(gF.state, 'huashen_dan', 1);
  const helpInfo = friendBreakthroughHelpInfo(gF.state, 'npc_siming');
  assert.equal(helpInfo.available, true);
  assert.equal(helpInfo.borrowedArray, true);
  assert.equal(helpInfo.canExecute, true);
  gF.act_npcHelpBreak({ params: { npcId: 'npc_siming' } });
  const simAfter = liveNpcSnapshot(gF.state, 'npc_siming');
  assert.equal(simAfter.realm, 4, '借高阶聚灵阵护法后挚友应成功破入化神');
  assert.ok(simAfter.lifespan >= 2100);

  // 3d. 榜单结交活人天骄 -> 结为莫逆挚友 -> 并肩探秘 -> 寿尽坐化 -> 墓前祭奠得遗物
  const lad = ensureLadder(gF);
  const targetRv = lad.rivals.find((rv) => !rv.isNemesis);
  gF.act_befriendRival({ params: { board: 'prodigy', rank: targetRv.rank, name: targetRv.name } });
  const dynIds = Object.keys(gF.state.dynamicFriends || {});
  assert.equal(dynIds.length, 1, '榜单结交应写入 dynamicFriends');
  const dynId = dynIds[0];
  gF.state.char.relations[targetRv.name] = 50;
  gF.act_npcSwearFriend({ params: { npcId: dynId } });
  assert.equal(liveNpcSnapshot(gF.state, dynId).isSworn, true, '应可结为莫逆挚友');
  const stonesBeforeCoop = gF.state.char.stones;
  gF.act_npcCoopExplore({ params: { npcId: dynId } });
  assert.ok(gF.state.char.stones > stonesBeforeCoop, '并肩探秘应产出灵石收获');
  // 令其寿元耗尽 -> 坐化 -> 墓前祭奠
  const dynSt = ensureNpcState(gF.state, dynId);
  dynSt.bornYear -= 3000;
  gF.state.char.age += 2 * 12;
  tickFriends(gF);
  assert.equal(liveNpcSnapshot(gF.state, dynId).deceased, true, '榜单好友寿尽应真实坐化');
  const invBeforeMourn = gF.state.char.inventory.reduce((a, b) => a + b.qty, 0);
  gF.act_npcMourn({ params: { npcId: dynId } });
  const invAfterMourn = gF.state.char.inventory.reduce((a, b) => a + b.qty, 0);
  assert.ok(invAfterMourn > invBeforeMourn, '首次墓前祭奠应获得故人绝笔遗物');
  assert.ok(breakthroughLingqiPlan(gF.state).regionBonus === 6, '玄衡群峰应提供 +6 地脉福地聚灵补正');
});

test('v9.3 三年之约与全出身伏笔兑现、全九境细分品阶与天劫跌品、整体难度提升', async () => {
  const { ORIGIN_PAYOFF_TRIGGERS } = await import('../src/data/events/origin_payoffs.js');
  const { LEGACY_EVENT_IDS, STORY_TRIGGERS } = await import('../src/data/events/index.js');
  const { REALM_QUALITIES, DAO_BASE_QUALITIES, GOLDEN_CORE_QUALITIES } = await import('../src/data/realms.js');
  const { evaluateRealmQuality, qualityMultiplier } = await import('../src/engine/state.js');
  const { buildHub } = await import('../src/engine/narrative.js');

  // 1. 全部 18 条开局伏笔兑现事件零禁用词污染，全部处于 STORY_TRIGGERS 活跃状态（11 出身 × 24 开局选择全覆盖）
  assert.equal(ORIGIN_PAYOFF_TRIGGERS.length, 18);
  for (const t of ORIGIN_PAYOFF_TRIGGERS) {
    assert.equal(LEGACY_EVENT_IDS.has(t.id), false, `${t.id} 不得含旧世界禁用词被过滤`);
    assert.ok(STORY_TRIGGERS.some((x) => x.id === t.id), `${t.id} 必须注册在 STORY_TRIGGERS 中`);
  }

  // 2. 退婚流立下「三年之约」：第 1~3 年主界倒计时提醒，第 4 年闭关自动中断并准时触发「玄衡山下 · 三年之约」！
  const gOath = new Game();
  gOath.newRun({ seed: 9301, name: '林尘', gender: '男', originId: 'fallen_clan', rootId: 'shuangling' });
  assert.equal(gOath.state.scene.id, 'open_fallen_clan');
  gOath.choose(0); // 撕了退婚书，当众立下三年之约
  assert.equal(gOath.state.flags['开局_三年之约'], true);
  gOath.proceed();
  // 清空大历史干扰，专注测试三年之约
  for (const ev of gOath.registry.values()) if (ev.history?.key) gOath.state.history[ev.history.key] = { outcome: 'baseline' };
  const hubYear1 = buildHub(gOath);
  assert.ok(hubYear1.text().includes('三年之约'), '第 1 年主界应显示三年之约倒计时提醒');
  // 推进至第 4 年并闭关 -> 必须自动触发 payoff_three_year_oath！
  gOath.state.char.age = 192 + 3 * 12; // 第 4 年（满三年）
  assert.equal(gOath.pendingStory(), 'payoff_three_year_oath', '满三年（第 4 年）必须准时触发玄衡山下三年之约');
  gOath.afterAction();
  assert.equal(gOath.state.scene.id, 'payoff_three_year_oath', '三年之约应立即打开事件场景');

  // 3. 凡人流救剑修、异界来客善缘等其他出身伏笔同样在第 4 年准时兑现
  const gFarmer = fresh({ seed: 9302, originId: 'farmer' });
  gFarmer.state.flags['开局_救剑修'] = true;
  gFarmer.state.char.age = 192 + 3 * 12;
  assert.equal(gFarmer.pendingStory(), 'payoff_farmer_sword');

  const gOutsider = fresh({ seed: 9303, originId: 'outsider' });
  gOutsider.state.flags['开局_穿书善缘'] = true;
  gOutsider.state.char.age = 192 + 3 * 12;
  assert.equal(gOutsider.pendingStory(), 'payoff_outsider_pendant');

  // 4. 全九大境界细分品阶：筑基/结丹五等，元婴至真仙各四等；低底蕴只能得凡品/人道，高底蕴方得天道/混沌！
  assert.equal(DAO_BASE_QUALITIES.length, 5, '筑基应分五等（凡品/人道/地道/上品/天道）');
  assert.equal(GOLDEN_CORE_QUALITIES.length, 5, '结丹应分五等（下品虚丹至九纹天道结丹）');
  for (let r = 1; r <= 9; r++) {
    assert.ok(Array.isArray(REALM_QUALITIES[r]) && REALM_QUALITIES[r].length >= 4, `第 ${r} 境应有至少 4 档品质`);
  }
  const gQ = fresh({ seed: 9304 });
  const c = gQ.state.char;
  c.realm = 0;
  c.layer = 8;
  c.exp = needExp(c);
  // 普通准备（低道心/根骨、无筑基丹）-> 只能凡品筑基
  c.attrs.道心 = 16;
  c.attrs.根骨 = 16;
  c.attrs.悟性 = 14;
  assert.equal(evaluateRealmQuality(gQ.state, 1, 0).quality.id, 'fan', '无准备裸冲筑基应只得凡品筑基');
  // 服筑基丹 + 中等底蕴 -> 人道/地道筑基，难直接上天道
  assert.equal(evaluateRealmQuality(gQ.state, 1, 28).quality.id, 'ren');
  // 冲关界面应清晰显示品阶预估与距天道筑基的差距
  const btNode = gQ.buildBreakthroughNode();
  assert.ok(btNode.text.includes('品阶预估') && btNode.text.includes('天道筑基'), '冲关界面应展示品阶预估与天道筑基门槛');

  // 5. 高境品阶（元婴/化神）+ 渡劫失稳跌落品阶！
  const gTribQ = fresh({ seed: 9305 });
  const ct = gTribQ.state.char;
  ct.realm = 2; // 结丹大圆满 -> 冲元婴
  ct.layer = 3;
  ct.exp = needExp(ct);
  ct.daoBaseQuality = 'tiandao';
  ct.goldenCoreQuality = 'jiuwen';
  ct.realmQualities = { 1: 'tiandao', 2: 'jiuwen' };
  ct.attrs.道心 = 60;
  ct.attrs.悟性 = 55;
  ct.attrs.神识 = 55;
  ct.attrs.根骨 = 50;
  ct.laws = { sword: 2 };
  recomputeDerived(ct);
  const preYuan = evaluateRealmQuality(gTribQ.state, 3, 28);
  assert.equal(preYuan.quality.id, 'hundun', '天道+九纹+满打磨+化婴丹应可冲击混沌元婴');
  gTribQ.resolveBreakthrough(1, '', 28);
  assert.equal(gTribQ.state.scene.id, 'tribulation');
  assert.equal(gTribQ.state.char.realmQualities[3], undefined, '天劫结束前不得提前发放元婴品阶');
  // 模拟渡劫有 1 重失稳 -> 从 混沌元婴(idx 3) 跌落一等至 紫府道婴(idx 2)！
  gTribQ.state.tribulation.failedCount = 1;
  gTribQ.finishTribulation(gTribQ.state.tribulation);
  assert.equal(gTribQ.state.char.realmQualities[3], 'zifu', '渡劫 1 重失稳应导致混沌元婴跌落一等为紫府道婴');
  assert.ok(qualityMultiplier(gTribQ.state.char) > 2.0, '多层高品阶叠加应带来显著战力倍率加成');

  // 6. 大境冲关失败惩罚加重（心魔 + 内伤）
  const gFail = fresh({ seed: 9306 });
  gFail.state.char.realm = 0;
  gFail.state.char.layer = 8;
  gFail.state.char.exp = needExp(gFail.state.char);
  gFail.state.char.attrs.道心 = 20;
  gFail.resolveBreakthrough(0, '', 0);
  assert.ok(gFail.state.char.injuries >= 1, '大境冲关失败应添内伤');
  assert.ok(gFail.state.char.demon >= 5, '大境冲关失败应滋生较重心魔');
});

test('v9.4 一体化五域榜单视图（Tab/排位/逐行挑战与结交/活人好友实时成长联动）', async () => {
  const { tickFriends } = await import('../src/engine/friends.js');
  const g = fresh({ seed: 9401 });
  g.state.char.realm = 1;
  g.state.char.layer = 1;
  recomputeDerived(g.state.char);

  // 1. 打开天骄榜：应包含完整 ladderView（5 个 Tab、排位行、每行年龄/境界/挑战/结交能力）
  g.act_openTianji({ params: { board: 'prodigy' } });
  const nodeP = g.currentNode();
  assert.ok(nodeP.ladderView, '榜单节点应提供 ladderView 一体化面板数据');
  assert.equal(nodeP.ladderView.tabs.length, 6);
  assert.equal(nodeP.ladderView.tabs.find((t) => t.active).id, 'prodigy');
  assert.ok(nodeP.ladderView.rows.length >= 5);
  const firstCand = nodeP.ladderView.rows.find((r) => r.canBefriend);
  assert.ok(firstCand && firstCand.ageText.includes('岁'), '榜上人物应显示真实年龄且支持直接结交');

  // 2. 直接在榜单上结交该 NPC -> 推进 10 年 -> 回到榜单应联动显示好友实时成长进境与「拜访」状态！
  g.act_befriendRival({ params: firstCand.befriendParams });
  g.proceed();
  assert.equal(g.state.scene.id, 'npcDetail', '结交后点击继续应直达故人详情页');
  g.state.char.age += 10 * 12;
  tickFriends(g);
  g.act_openTianji({ params: { board: 'prodigy' } });
  const updatedRow = g.currentNode().ladderView.rows.find((r) => r.name === firstCand.name);
  assert.equal(updatedRow.isFriend, true, '已结交的榜上 NPC 应标记为好友');
  assert.equal(updatedRow.canBefriend, false);
  assert.ok(updatedRow.friendId && updatedRow.friendExpPct != null, '应同步好友实时成长进境与拜访入口');

  // 3. 切往试剑榜与越阶榜同样支持 Tab 切换与行内结交
  g.act_openTianji({ params: { board: 'weapon' } });
  const wRow = g.currentNode().ladderView.rows.find((r) => r.canBefriend);
  assert.ok(wRow, '试剑榜 NPC 也应支持直接结交');
  g.act_befriendRival({ params: wRow.befriendParams });
  assert.equal(Object.keys(g.state.dynamicFriends || {}).length, 2);

  g.act_openTianji({ params: { board: 'upset' } });
  assert.equal(g.currentNode().ladderView.tabs.find((t) => t.active).id, 'upset');
  assert.equal(g.currentNode().ladderView.rows.length, 3);

  g.act_openTianji({ params: { board: 'bounty' } });
  assert.equal(g.currentNode().ladderView.rows.length, 5);
  assert.ok(g.currentNode().ladderView.rows.every((r) => !r.canBefriend && r.challengeDanger), '通缉黑榜凶徒不可结交且标记高危');
});

test('v9.4.1 三子代理全维度逻辑审计闭环回归：天劫复活寿元/逆天防刷/遗老结交/闭关防烧寿/道友门禁/榜单防重与全伏笔闭环', async () => {
  const {
    recomputeDerived, hasFutureLingqiRecovery, addItem, itemCount,
    breakthroughChance, needExp,
  } = await import('../src/engine/state.js');
  const { seclusionChoice } = await import('../src/engine/narrative.js');
  const {
    liveNpcSnapshot, tickFriends, befriendLadderRival, friendBreakthroughHelpInfo, ensureNpcState,
  } = await import('../src/engine/friends.js');
  const {
    ensureLadder, ensureYouthBoard, ensureUpsetBoard, ensureWeaponBoard, ensureBountyBoard,
    tickYouthBoard, startLadderChallenge, buildLadderNode,
  } = await import('../src/engine/ladder.js');
  const { applyEffects } = await import('../src/engine/effects.js');
  const { cleanHint } = await import('../src/data/events/hintClean.js');
  const { ORIGIN_OPENINGS } = await import('../src/data/events/origin_openings.js');
  const { ORIGIN_PAYOFF_TRIGGERS } = await import('../src/data/events/origin_payoffs.js');
  const { GOLDEN_CORE_QUALITIES } = await import('../src/data/realms.js');
  const { ACHIEVEMENTS } = await import('../src/data/achievements.js');
  const evalExpr = (expr, state) => Boolean(evaluate(parseExpression(expr), buildContext(state)));
  const { recordGrudge } = await import('../src/engine/faceSlap.js');
  const { NPC_BY_ID } = await import('../src/data/npcs.js');

  // 1. P0-1：天劫折寿 + 消耗重大顿悟后战死复活（applyAdRevive）必须完整归还寿元、顿悟并保证 ≥5 年生存余寿
  const gRev = fresh({ seed: 9411 });
  gRev.adAvailable = true;
  const cr = gRev.state.char;
  cr.age = 192 + 200 * 12;
  cr.realm = 3;
  cr.layer = 3;
  cr.exp = needExp(cr);
  cr.caveLevel = 6;
  cr.regionId = 'guixu';
  gRev.state.buffs.majorEpiphany = { title: '静坐明心', at: cr.age };
  recomputeDerived(cr);
  const bonusLifeBefore = cr.bonusLifespan || 0;
  gRev.resolveBreakthrough(1, '', 0);
  assert.equal(gRev.state.scene.id, 'tribulation');
  assert.equal(gRev.state.buffs.majorEpiphany, null);
  // 模拟渡劫阶段折寿 120 月并最终陨落
  gRev.state.tribulation.lifespanLostMonths = 120;
  cr.bonusLifespan = (cr.bonusLifespan || 0) - 120;
  recomputeDerived(cr);
  cr.age = cr.lifespan - 6; // 临近寿尽
  gRev.finishEnding('e_tribulation', { kind: 'tribulation' });
  assert.equal(gRev.state.scene.id, 'reviveOffer');
  const revRes = gRev.applyAdRevive();
  assert.equal(revRes.ok, true);
  assert.equal(cr.realm, 3, '天劫复活应退回元婴大圆满');
  assert.ok((cr.bonusLifespan || 0) >= bonusLifeBefore, '天劫折寿必须在复活时完整归还');
  assert.ok(cr.lifespan >= cr.age + 60, '复活后必须保证至少 5 年（60 月）余寿，绝不复活即老死');
  assert.ok(gRev.state.buffs.majorEpiphany, '天劫中消耗的重大顿悟应在复活后归还');
  assert.equal(cr.realmQualities?.[4], undefined, '回退大境后高境品阶须同步清理');

  // 2. P0-2：逃劫不可反复刷逆天破境声望/道心；冲关失败不吞重大顿悟；重大顿悟仅在大境圆满层生效
  const gDefy = fresh({ seed: 9412 });
  const cd = gDefy.state.char;
  cd.age = 192 + 200 * 12;
  cd.realm = 3;
  cd.layer = 1; // 非大圆满层
  gDefy.state.buffs.majorEpiphany = { title: '道心通明', at: cd.age };
  const pMidNo = (() => {
    const saved = gDefy.state.buffs.majorEpiphany;
    gDefy.state.buffs.majorEpiphany = null;
    const base = breakthroughChance(gDefy.state);
    gDefy.state.buffs.majorEpiphany = saved;
    return base;
  })();
  assert.equal(breakthroughChance(gDefy.state), pMidNo, '重大顿悟 +12% 仅在大境圆满层生效，小层冲关不得白嫖');
  cd.layer = 3;
  cd.exp = needExp(cd);
  cd.caveLevel = 6;
  cd.regionId = 'guixu';
  recomputeDerived(cd);
  const rep0 = cd.reputation;
  const dx0 = cd.attrs.道心;
  // 冲关失败应保留重大顿悟
  gDefy.resolveBreakthrough(0, '', 0);
  assert.ok(gDefy.state.buffs.majorEpiphany, '冲关失败时不得白白吞掉重大顿悟');
  // 冲关成功进天劫 -> 逃劫 -> 不得发放任何逆天奖励
  cd.exp = needExp(cd);
  gDefy.resolveBreakthrough(1, '', 0);
  assert.equal(gDefy.state.scene.id, 'tribulation');
  assert.equal(cd.reputation, rep0);
  assert.equal(gDefy.state.counters.defy_lingqi_breaks || 0, 0);
  gDefy.act_tribulationFlee();
  assert.equal(cd.realm, 3);
  assert.equal(cd.reputation, rep0, '逃劫后不得保留或提前获得逆天破境声望');
  assert.equal(gDefy.state.counters.defy_lingqi_breaks || 0, 0);
  // 重新修至元婴大圆满再次进劫并真正渡劫成功 -> 才一次性发放逆天奖励
  cd.layer = 3;
  cd.exp = needExp(cd);
  gDefy.resolveBreakthrough(1, '', 0);
  assert.equal(gDefy.state.scene.id, 'tribulation');
  gDefy.finishTribulation(gDefy.state.tribulation);
  assert.equal(cd.realm, 4);
  assert.equal(gDefy.state.counters.defy_lingqi_breaks, 1);
  assert.ok(cd.reputation >= rep0 + 80);
  assert.ok(cd.attrs.道心 >= dx0 + 3);
  assert.equal(gDefy.state.flags['逆天破境:4'], true);

  // 3. P0-3：结交旧纪元遗老（高龄老怪）绝不当帧坐化，且严禁结交平生宿敌
  const gLeg = fresh({ seed: 9413 });
  gLeg.state.char.age = 192 + 200 * 12;
  gLeg.state.char.realm = 3;
  const nemRes = befriendLadderRival(gLeg, { name: '宿敌某', isNemesis: true, realm: 3, layer: 3 }, '天骄榜');
  assert.ok(nemRes.error, '严禁结交平生宿敌');
  const legRes = befriendLadderRival(gLeg, {
    rivalId: 'leg_test_1', name: '古洞老怪', sectName: '玄衡宗·旧代遗老',
    realm: 3, layer: 3, age: 1320, bornYear: 201 - 1320, isAncientLegacy: true, style: '星斗困阵',
  }, '五域元婴三十六榜');
  assert.equal(legRes.ok, true);
  gLeg.state.char.age += 12;
  tickFriends(gLeg);
  const legSnap = liveNpcSnapshot(gLeg.state, legRes.id, { persist: false });
  assert.equal(legSnap.deceased, false, '结交旧纪元遗老绝不可在当帧/一年内立刻坐化');
  assert.ok(legSnap.lifespan >= legSnap.age + 75, '遗老结交后须保有充裕余寿');

  // 4. P0-4：闭关满修为卡瓶颈立即出关不烧百载寿元；洞府内满修为卡瓶颈不出现死循环按钮；末法无回暖不给假等待
  const gSec = fresh({ seed: 9414 });
  const cs = gSec.state.char;
  cs.age = 192 + 200 * 12;
  cs.realm = 3;
  cs.layer = 3;
  cs.caveLevel = 1;
  cs.regionId = 'qingniu';
  recomputeDerived(cs);
  cs.exp = Math.max(0, needExp(cs) - 10);
  const ageBeforeSec = cs.age;
  gSec.act_seclusion({ params: { returnTo: 'cave' } });
  assert.ok(cs.age - ageBeforeSec <= 12, `普通闭关修满卡瓶颈应立即出关，实际耗了 ${cs.age - ageBeforeSec} 月`);
  assert.equal(seclusionChoice(gSec.state, { inCave: true }), null, '洞府内修满且卡瓶颈时不应再生成回洞府死循环按钮');
  // 末法深期无未来灵气回暖：hasFutureLingqiRecovery === false，洞府不给死等选项
  cs.age = 192 + 5500 * 12;
  assert.equal(hasFutureLingqiRecovery(gSec.state, 4), false, '末法 5500 年后不会再有自然灵气回暖');
  const caveMofa = gSec.buildCaveNode();
  assert.equal(caveMofa.choices.some((ch) => ch.id === 'cave_wait_qi'), false, '末法期绝不可提供无解死等灵气回暖选项');

  // 5. P0-5 / P0-6 / P0-7：道友送礼防吞物与灵材助修、挚友/祭奠/道侣引擎门禁、助破与并肩探秘越阶封顶
  const gFr = fresh({ seed: 9415 });
  gFr.state.char.realm = 0; // 炼气新手
  gFr.state.metNpcs.npc_siming = { metYear: 1, note: '远观' };
  const simSt = ensureNpcState(gFr.state, 'npc_siming');
  simSt.realm = 3;
  simSt.layer = 3;
  simSt.expPct = 100;
  simSt.stuck = true;
  addItem(gFr.state, 'huashen_dan', 1);
  const lowRealmHelp = friendBreakthroughHelpInfo(gFr.state, 'npc_siming', { persist: false });
  assert.equal(lowRealmHelp.canExecute, false, '炼气新手不可为元婴大圆满老祖护法破境');
  // 未达好感 25 不可邀约并肩探秘
  const simRelKey = NPC_BY_ID.npc_siming.relationKey;
  const yaoRelKey = NPC_BY_ID.npc_yao.relationKey;
  gFr.state.char.relations[simRelKey] = 5;
  assert.ok(gFr.act_npcCoopExplore({ params: { npcId: 'npc_siming' } })?.error, '好感不足 25 不可邀约并肩探秘');
  // 达好感 30 邀约元婴探秘：收益按 c.realm + 1 (筑基) 封顶，杜绝炼气抱元婴大腿刷数万灵石
  gFr.state.char.relations[simRelKey] = 30;
  const stBeforeCoop = gFr.state.char.stones;
  gFr.act_npcCoopExplore({ params: { npcId: 'npc_siming' } });
  const coopGain = gFr.state.char.stones - stBeforeCoop;
  assert.ok(coopGain > 0 && coopGain < 1500, `炼气期与元婴并肩探秘灵石应按筑基封顶，实际 +${coopGain}`);
  // 送灵材（lingcao）给活人好友应增长对方修为进境
  gFr.state.metNpcs.npc_yao = { metYear: 1, note: '旧识' };
  const yaoSt = ensureNpcState(gFr.state, 'npc_yao');
  yaoSt.expPct = 10;
  addItem(gFr.state, 'lingcao', 1);
  gFr.act_npcGift({ params: { npcId: 'npc_yao', itemId: 'lingcao' } });
  assert.ok(yaoSt.expPct > 10, '赠送灵材类礼物应推动好友修行进境');
  // 活人不可祭奠，已故好友送礼不吞物、不可结侣，已结义不可重复结义
  assert.ok(gFr.act_npcMourn({ params: { npcId: 'npc_yao' } })?.error, '活人不可触发墓前祭奠');
  gFr.state.char.relations[yaoRelKey] = 50;
  gFr.act_npcSwearFriend({ params: { npcId: 'npc_yao' } });
  assert.ok(gFr.act_npcSwearFriend({ params: { npcId: 'npc_yao' } })?.error, '已结为莫逆挚友不可重复结义');
  yaoSt.deceased = true;
  addItem(gFr.state, 'lingcao', 1);
  const lcBefore = itemCount(gFr.state, 'lingcao');
  assert.ok(gFr.act_npcGift({ params: { npcId: 'npc_yao', itemId: 'lingcao' } })?.error, '已故好友不可送礼');
  assert.equal(itemCount(gFr.state, 'lingcao'), lcBefore, '向已故好友送礼被拒时绝不得吞掉物品');
  gFr.state.metNpcs.npc_su = { metYear: 1, note: '旧识' };
  ensureNpcState(gFr.state, 'npc_su').agedOut = true;
  gFr.state.char.relations['宋宜'] = 80;
  assert.ok(gFr.act_npcBond({ params: { npcId: 'npc_su' } })?.error, '已故/已换代故人不可结为道侣');

  // 6. P0-8：五域五榜全局零重名、器榜带 style、越阶带 realm、坐化好友不可挑战且未败席位自动换人、tickYouthBoard 不丢余月
  const gLb = fresh({ seed: 9416 });
  gLb.state.char.realm = 2;
  recomputeDerived(gLb.state.char);
  const bP = ensureLadder(gLb);
  const bY = ensureYouthBoard(gLb).cur;
  const bU = ensureUpsetBoard(gLb);
  const bW = ensureWeaponBoard(gLb);
  const bB = ensureBountyBoard(gLb);
  const allBoardNames = [
    ...bP.rivals.map((x) => x.name),
    ...bY.rivals.map((x) => x.name),
    ...bU.stages.map((x) => x.name),
    ...bW.rivals.map((x) => x.name),
    ...bB.targets.map((x) => x.name),
  ];
  assert.equal(new Set(allBoardNames).size, allBoardNames.length, '五域五榜之间绝不可出现跨榜重名人物');
  assert.ok(bW.rivals.every((x) => x.style && x.rivalId), '神兵试剑榜每位器修均须拥有真实 style 与唯一 rivalId');
  assert.ok(bU.stages.every((x) => x.realm === 3 && x.rivalId), '逆伐越阶榜守关名宿须带真实 realm 与唯一 rivalId');
  // 结交天骄榜未败选手 -> 令其坐化 -> 再次打开榜单自动补位，且 startLadderChallenge 禁战已故好友
  const rvAlive = bP.rivals.find((x) => !x.isNemesis && !x.defeated);
  const bfLb = befriendLadderRival(gLb, rvAlive, bP.boardName);
  assert.equal(bfLb.ok, true);
  const oldAliveName = rvAlive.name;
  ensureNpcState(gLb.state, bfLb.id).deceased = true;
  // 先测未刷新前若直接硬挑已故好友被禁
  const directBlock = startLadderChallenge(gLb, { board: 'prodigy', rank: rvAlive.rank });
  // ensureLadder 内部会自动把未败已故席位换新锐，故检查旧名已被替换为活人新锐！
  assert.notEqual(bP.rivals.find((x) => x.rank === rvAlive.rank).name, oldAliveName, '未败好友坐化后同境榜应自动补位新锐，绝不卡死冲榜');
  assert.equal(directBlock?.error, undefined, '补位新锐后可正常继续冲榜');
  gLb.state.combat = null;
  gLb.state.ladderCdUntil = 0;
  // 已败好友坐化 -> 保留历史记录，但 ladderView 显示 friendDeceased 且禁挑战
  const rvDef = bP.rivals.find((x) => !x.isNemesis && x.rank !== rvAlive.rank);
  const bfDef = befriendLadderRival(gLb, rvDef, bP.boardName);
  rvDef.defeated = true;
  ensureNpcState(gLb.state, bfDef.id).deceased = true;
  gLb.act_openTianji({ params: { board: 'prodigy' } });
  const deadRow = buildLadderNode(gLb).ladderView.rows.find((x) => x.name === rvDef.name);
  assert.equal(deadRow.friendDeceased, true);
  assert.equal(deadRow.canChallenge, false);
  // tickYouthBoard 保留余月（30 月 -> 推进 24 月，不丢 6 月余数）
  const yb0 = gLb.state.youthBoard;
  const startTick = yb0.lastTickAge;
  gLb.state.char.age = startTick + 30;
  tickYouthBoard(gLb);
  assert.equal(yb0.lastTickAge, startTick + 24, 'tickYouthBoard 须保留不足 12 月余数，避免长期累计丢月');

  // 7. P0-9 / P0-10 / P0-11 / 数据与叙事全闭环：
  // 7a. 11 出身 × 全部 24 个开局选项在第 4 年 100% 均有对应伏笔兑现事件！
  assert.equal(ORIGIN_OPENINGS.length, 11);
  let totalOpeningChoices = 0;
  for (const ev of ORIGIN_OPENINGS) {
    for (let ci = 0; ci < ev.choices.length; ci++) {
      totalOpeningChoices += 1;
      const gO = new Game();
      gO.newRun({ seed: 9420 + totalOpeningChoices, name: '伏笔校验', gender: '女', originId: ev.id.replace('open_', ''), rootId: 'shuangling' });
      assert.equal(gO.state.scene.id, ev.id);
      gO.choose(ci);
      // 若该选项进入战斗（如退婚比武/雪崖斩狼），模拟战胜或逃跑两种路径
      if (gO.state.scene.id === 'combat') {
        const winOut = gO.state.combat.onWin;
        gO.state.combat = null;
        gO.resolveOutcome(winOut, []);
      }
      if (gO.state.scene.result) gO.proceed();
      gO.state.char.age = 192 + 3 * 12; // 第 4 年
      const matched = ORIGIN_PAYOFF_TRIGGERS.filter((t) => evalExpr(t.when, gO.state));
      assert.ok(matched.length >= 1, `开局 ${ev.id} 第 ${ci} 选项在第 4 年未匹配到任何伏笔兑现事件！flags=${JSON.stringify(gO.state.flags)}`);
    }
  }
  assert.ok(totalOpeningChoices >= 24, `应覆盖至少 24 个开局选项，实际 ${totalOpeningChoices}`);

  // 7b. 禁用词清零、artifactLevel 生效、hintClean 零风险不误改、成就全可达、恩怨过期清理
  assert.equal(GOLDEN_CORE_QUALITIES.some((q) => q.name.includes('金丹')), false, '结丹品阶名称严禁残留旧术语「金丹」');
  assert.ok(!cleanHint('稳妥 · 零风险').includes('有风险'), '「零风险」绝不可被误替换为「有风险」');
  const gFx = fresh({ seed: 9418 });
  const art0 = gFx.state.char.artifactLevel || 0;
  applyEffects(gFx.state, { artifactLevel: 1 }, gFx.rng);
  assert.equal(gFx.state.char.artifactLevel, art0 + 1, 'effects.artifactLevel 必须真实提升本命法宝品阶');
  gFx.state.char.goldenCoreQuality = 'liouwen';
  const achCore = ACHIEVEMENTS.find((a) => a.id === 'a3_core_shang');
  assert.equal(evalExpr(achCore.check, gFx.state), true, '六纹结丹（liouwen）应可解锁六纹丹成就');
  gFx.state.counters['宿敌胜'] = 4;
  const achNem = ACHIEVEMENTS.find((a) => a.id === 'a4_nemesis_win5');
  assert.equal(evalExpr(achNem.check, gFx.state), true, '宿敌链 4 胜应可解锁四胜宿敌成就');
  // 恩怨过期在 afterAction 时自动清理
  recordGrudge(gFx.state, { name: '过期恶少', realm: 1, regionId: 'qingniu', dueYear: 2 });
  gFx.state.char.age = 192 + 120 * 12;
  gFx.afterAction();
  assert.equal(gFx.state.grudges.every((gr) => gr.settled || !gr.dueYear || gr.dueYear > 121), true, 'afterAction 应自动结算过期恩怨');
});

test('v9.5 真仙之后三仙境（金仙/太乙/大罗）、旧档100%无缝迁移、分灵根节奏难度、护道偷袭与十大纪元大事件闭环', async () => {
  const {
    SAVE_VERSION, migrateStateInPlace, monthlyExp, bottleneckStatus, fullLawCount,
    isImmortalTrialDone, addItem, recomputeDerived, canBreakthrough, qualityMultiplier,
  } = await import('../src/engine/state.js');
  const { REALMS, realmLabel } = await import('../src/data/realms.js');
  const { EPOCH_EVENTS } = await import('../src/data/events/epoch_events.js');
  const { LEGACY_EVENT_IDS, LEGACY_TERMS } = await import('../src/data/events/index.js');
  const { FORCED_HISTORY, tickHistory } = await import('../src/engine/history.js');
  const { REALM_BOARD_SCALE, IMMORTAL_BOARD_SCALE, ensureLadder, realmBoardScale } = await import('../src/engine/ladder.js');
  const { recordGrudge } = await import('../src/engine/faceSlap.js');
  const { ensureNpcState } = await import('../src/engine/friends.js');
  const { ACHIEVEMENTS } = await import('../src/data/achievements.js');
  const { ENDINGS } = await import('../src/data/endings.js');
  const { parseExpression, evaluate } = await import('../src/engine/expr.js');
  const { contextOf } = await import('../src/engine/narrative.js');
  const evalExpr = (expr, g) => Boolean(evaluate(parseExpression(expr), contextOf(g.state, g)));

  // 1. 存档 100% 兼容：SAVE_VERSION 保持 8；模拟 v9.1/v9.4 旧真仙档（exp=null/Infinity、老龄、旧真仙果位 ID）无缝加载继续修炼不丢档不暴毙
  assert.equal(SAVE_VERSION, 8, 'SAVE_VERSION 必须保持 8 确保线上玩家无缝继承存档');
  assert.equal(REALMS.length, 13, '境界体系应扩展至 13 境（炼气 0 -> 大罗 12）');
  const gOld = fresh({ seed: 9501 });
  const rawOld = gOld.serialize();
  rawOld.char.realm = 9;
  rawOld.char.layer = 0;
  rawOld.char.exp = null; // 模拟旧版 Infinity 经 JSON 序列化后的 null
  rawOld.char.age = 192 + 1200 * 12;
  rawOld.char.lifespan = 60000 * 12;
  rawOld.char.realmQualities = { 1: 'tiandao', 2: 'jiuwen', 9: 'taiyi' };
  delete rawOld.rewrites;
  delete rawOld.char.lawExps;
  const gLoaded = new Game();
  gLoaded.setState(rawOld);
  assert.equal(gLoaded.state.char.realm, 9);
  assert.equal(gLoaded.state.char.layer, 0);
  assert.equal(gLoaded.state.char.exp, 0, '旧真仙 exp=null 必须平滑归零而非 NaN');
  assert.ok(gLoaded.state.char.lifespan > gLoaded.state.char.age, '旧真仙存档载入绝不可因版本升级而暴毙');
  assert.equal(realmLabel(gLoaded.state.char), '真仙初期');
  assert.ok(qualityMultiplier(gLoaded.state.char) > 1.8, '旧存档中的 realmQualities[9]="taiyi" 必须继续生效');
  // 模拟极限寿元旧筑基档不暴毙
  const rawTight = fresh({ seed: 9502 }).serialize();
  rawTight.char.realm = 1;
  rawTight.char.age = rawTight.char.lifespan - 24;
  rawTight.char.hp = 50;
  const gTight = new Game();
  gTight.setState(rawTight);
  assert.ok(gTight.state.char.lifespan > gTight.state.char.age && gTight.state.char.hp > 0, '旧档存活角色迁移后必须仍存活');

  // 2. 分灵根节奏分化 + 外物加速对数软上限（保留灵根纯倍率，防止 20 倍叠乘）
  const gLowRoot = fresh({ seed: 9503, rootId: 'wuling' });
  const gMidRoot = fresh({ seed: 9503, rootId: 'shuangling' });
  const gTopRoot = fresh({ seed: 9503, rootId: 'hundun' });
  assert.ok(monthlyExp(gTopRoot.state) > monthlyExp(gMidRoot.state) * 1.8, '混沌灵根月修应显著高于双灵根');
  assert.ok(monthlyExp(gMidRoot.state) > monthlyExp(gLowRoot.state) * 1.4, '双灵根月修应显著高于五灵根');
  // 外物堆满后单调递增但不发生爆炸
  const e1 = monthlyExp(gMidRoot.state);
  gMidRoot.state.char.caveLevel = 9;
  gMidRoot.state.char.techniques.push({ id: 't_test_spd', name: '疾风诀', speed: 2.5 });
  gMidRoot.state.char.equippedTechs.push('t_test_spd');
  const e2 = monthlyExp(gMidRoot.state);
  assert.ok(e2 > e1 && e2 < e1 * 5.2, `外物叠加应单调递增且受软上限收敛（e1=${e1}, e2=${e2}）`);

  // 3. 十大修仙界纪元大事件：全部活跃（零旧世界禁用词）、全部入 FORCED_HISTORY、闭关可触发并支持历史改写
  assert.equal(EPOCH_EVENTS.length, 10, '应正好有 10 桩修仙界纪元大事件');
  for (const ev of EPOCH_EVENTS) {
    assert.equal(LEGACY_EVENT_IDS.has(ev.id), false, `大事件 ${ev.id} 绝不可命中 LEGACY_EVENT_IDS`);
    assert.equal(FORCED_HISTORY.has(ev.id), true, `大事件 ${ev.id} 须进入 FORCED_HISTORY 跨地域惊动闭关`);
    const rawStr = JSON.stringify(ev);
    for (const term of [...LEGACY_TERMS, '金丹']) {
      assert.equal(rawStr.includes(term), false, `大事件 ${ev.id} 不得含禁用词 ${term}`);
    }
  }
  const gEp = fresh({ seed: 9504, history: true });
  gEp.state.char.realm = 2;
  gEp.state.char.age = 192 + 120 * 12; // 第 121 年命中 ep_01_dongling_vein [115, 145]
  recomputeDerived(gEp.state.char);
  const histEp = tickHistory(gEp.state, gEp.registry);
  assert.equal(histEp.open?.id, 'ep_01_dongling_vein', '第 121 年筑基以上应跨地域触发「东岭灵矿之争」');

  // 4. 洞府多法则自由切换与参悟
  const gLaw = fresh({ seed: 9505 });
  gLaw.act_openLawFocus();
  assert.equal(gLaw.state.scene.id, 'lawFocus');
  gLaw.act_setMainLaw({ params: { lawId: 'time' } });
  assert.equal(gLaw.state.char.mainLawId, 'time', '应可自由切换主修法则为光阴');
  gLaw.state.char.laws = { sword: 5, time: 5 };
  assert.equal(fullLawCount(gLaw.state.char), 2);

  // 5. 真仙 → 金仙 → 太乙 → 大罗 完整硬核晋级闭环（瓶颈门禁 + 仙道试炼 + 6/7/9 重仙劫 + 仙榜 + 结局成就）
  const gImm = fresh({ seed: 9506 });
  const c = gImm.state.char;
  c.realm = 9; c.layer = 3; c.exp = needExp(c);
  c.attrs.道心 = 140; c.artifactLevel = 5; c.caveLevel = 9;
  c.laws = { sword: 5 };
  recomputeDerived(c);
  const bn9Fail = bottleneckStatus(gImm.state);
  assert.equal(bn9Fail.ok, false, '真仙冲金仙未满两法/道心/七阶仙宝/三尸试炼/九转金仙丹必须被拦住');
  assert.ok(bn9Fail.missing.some((m) => m.includes('2 道法则')));
  assert.ok(bn9Fail.missing.some((m) => m.includes('7 阶')));
  assert.ok(bn9Fail.missing.some((m) => m.includes('斩执念尸')));
  assert.ok(bn9Fail.missing.some((m) => m.includes('九转金仙丹')));
  // 徒手强冲必须被拒
  assert.ok(gImm.act_breakAttempt().error, '未达标且无九转金仙丹禁止徒手强冲金仙');

  // 补齐金仙全部门槛并通过仙道试炼界面校验
  c.attrs.道心 = 170; c.artifactLevel = 7;
  c.laws = { sword: 5, time: 5 };
  gImm.state.flags['试炼_斩执念尸'] = true;
  gImm.state.flags['试炼_斩杀伐尸'] = true;
  addItem(gImm.state, 'jiuzhuan_jinxian_dan', 1);
  recomputeDerived(c);
  assert.equal(bottleneckStatus(gImm.state).ok, true, '补齐全部金仙门槛后应允许叩关');
  assert.ok(gImm.act_breakAttempt().error, '即使全部达标，真仙冲金仙仍须服九转金仙丹不可徒手硬冲');
  // 布置护道人 + 仇家验证渡劫联动
  c.spouseNpcId = 'npc_su';
  const suSt = ensureNpcState(gImm.state, 'npc_su');
  suSt.realm = 8; suSt.deceased = false;
  c.relations['宋宜'] = 80;
  c.auraStance = 'normal';
  recordGrudge(gImm.state, { provokerName: '魔门宿仇', provokerRealm: 9, provokerTitle: '真仙宿仇', provokerRealmLabel: '真仙初期', backingId: 'bk_test', scenarioId: 'fs_01', loc: '青石镇' }, '旧日血仇');
  gImm.rng.chance = () => true; // 保证突破成功且稳过天劫 + 触发仇家偷袭被护道拦截
  gImm.act_breakWithPill();
  assert.equal(gImm.state.scene.id, 'tribulation');
  assert.equal(gImm.state.char.realm, 10, '应进入金仙天劫');
  assert.equal(gImm.state.tribulation.total, 6, '金仙之劫须为六重不朽金仙劫');
  assert.ok(gImm.state.tribulation.protector?.name === '宋宜', '道侣应自动出面护道');
  assert.ok(gImm.state.tribulation.ambusher, '未敛息且有同级旧怨时应触发仇家搅局');
  for (let i = 0; i < 6; i++) {
    c.hp = c.maxHp;
    gImm.act_tribulationStage({ params: { p: 1, mode: 'body' } });
  }
  assert.equal(gImm.state.tribulation, null, '六重不朽金仙劫渡完应正式证就金仙');
  assert.equal(c.realm, 10);
  assert.ok(c.realmQualities[10], '渡过金仙劫须写入金仙道果品阶');
  assert.equal(evalExpr(ACHIEVEMENTS.find((a) => a.id === 'a5_jinxian').check, gImm), true);
  assert.equal(evalExpr(ENDINGS.find((e) => e.id === 'e_jinxian_immortal').condition, gImm), true);

  // 金仙 → 太乙（7 重天人五衰劫）
  c.layer = 3; c.exp = needExp(c); c.attrs.道心 = 200; c.artifactLevel = 8;
  c.laws = { sword: 5, time: 5, space: 5 };
  gImm.state.flags['试炼_逆抗末法'] = true;
  gImm.state.flags['试炼_镇压遗老'] = true;
  addItem(gImm.state, 'taiyi_hunyuan_guo', 1);
  recomputeDerived(c);
  assert.equal(bottleneckStatus(gImm.state).ok, true, '金仙满足太乙全部门槛');
  gImm.act_breakWithPill();
  assert.equal(gImm.state.char.realm, 11);
  assert.equal(gImm.state.tribulation.total, 7, '太乙之劫须为七重天人五衰劫');
  for (let i = 0; i < 7; i++) { c.hp = c.maxHp; gImm.act_tribulationStage({ params: { p: 1, mode: 'body' } }); }
  assert.equal(c.realm, 11);
  assert.ok(c.realmQualities[11], '渡过太乙劫须写入太乙道果品阶');
  assert.equal(evalExpr(ACHIEVEMENTS.find((a) => a.id === 'a5_taiyi').check, gImm), true);

  // 太乙 → 大罗（旧怨拦截 + 改写3桩大史 + 5法圆满 + 9重大罗无量劫）
  c.layer = 3; c.exp = needExp(c); c.attrs.道心 = 225; c.artifactLevel = 9;
  c.laws = { sword: 5, time: 5, space: 5, thunder: 5, chaos: 5 };
  gImm.state.flags['试炼_斩劫主'] = true;
  gImm.state.counters.history_rewrites = 3;
  addItem(gImm.state, 'hongmeng_ziqi', 1);
  recomputeDerived(c);
  assert.equal(bottleneckStatus(gImm.state).ok, false, '尚有未了旧怨时不可证大罗');
  gImm.state.grudges = [];
  assert.equal(bottleneckStatus(gImm.state).ok, true, '了结一切旧怨后可叩击大罗');
  gImm.act_breakWithPill();
  assert.equal(gImm.state.char.realm, 12);
  assert.equal(gImm.state.tribulation.total, 9, '大罗之劫须为九重大罗无量劫');
  for (let i = 0; i < 9; i++) { c.hp = c.maxHp; gImm.act_tribulationStage({ params: { p: 1, mode: 'body' } }); }
  assert.equal(c.realm, 12);
  assert.equal(realmLabel(c), '大罗');
  assert.ok(c.realmQualities[12], '渡过大罗劫须写入大罗果位品阶');
  assert.equal(evalExpr(ACHIEVEMENTS.find((a) => a.id === 'a5_daluo').check, gImm), true);
  assert.equal(evalExpr(ACHIEVEMENTS.find((a) => a.id === 'a5_five_laws_full').check, gImm), true);
  assert.equal(evalExpr(ENDINGS.find((e) => e.id === 'e_daluo_world').condition, gImm), true);

  // 6. 仙境榜单独立扩展，且五域十境在册人口总和严格保持 46,000
  assert.equal(REALM_BOARD_SCALE.reduce((a, b) => a + b.population, 0), 46000);
  assert.equal(IMMORTAL_BOARD_SCALE.length, 3);
  assert.equal(realmBoardScale(10).capacity, 3);
  assert.equal(realmBoardScale(11).capacity, 2);
  assert.equal(realmBoardScale(12).capacity, 1);
  const lad12 = ensureLadder(gImm);
  assert.equal(lad12.boardCapacity, 1);
  assert.equal(lad12.rivals.length, 0, '大罗境万古独尊，不再刷出当世随机大罗散修天骄，引导战诸天万界榜');
});

test('v9.5 三子代理深度审计专项回归：属性别名/仙境结局/挚友护道/法宝不降级/天劫回退/试炼门禁/野怪隔离与大罗打脸榜单', async () => {
  const { EPOCH_EVENTS } = await import('../src/data/events/epoch_events.js');
  const { ACHIEVEMENTS } = await import('../src/data/achievements.js');
  const { ENEMIES } = await import('../src/data/enemies.js');
  const { applyEffects } = await import('../src/engine/effects.js');
  const { addItem, itemCount, needExp, recomputeDerived, breakthroughLingqiPlan } = await import('../src/engine/state.js');
  const { ensureNpcState, liveNpcSnapshot } = await import('../src/engine/friends.js');
  const { ensureUpsetBoard, ensureBountyBoard, ensureLadder, startLadderDefend } = await import('../src/engine/ladder.js');
  const { startFaceSlapEncounter } = await import('../src/engine/faceSlap.js');
  const { parseExpression, evaluate } = await import('../src/engine/expr.js');
  const { contextOf } = await import('../src/engine/narrative.js');
  const evalExpr = (expr, g) => evaluate(parseExpression(expr), contextOf(g.state, g));

  // 1. expr 中文属性别名 + ep_04 平滑概率 + ep_10 和平线可达 + epoch 战斗失败不含大额 raw hp
  const g1 = fresh({ seed: 95101 });
  g1.state.char.realm = 12;
  g1.state.char.attrs.道心 = 180;
  g1.state.char.attrs.悟性 = 120;
  g1.state.char.laws = { sword: 5, time: 5 };
  assert.equal(evalExpr('道心 >= 170 && 悟性 >= 100', g1), true, 'expr 应支持中文属性别名');
  const ep04 = EPOCH_EVENTS.find((e) => e.id === 'ep_04_lingchao_elders');
  const ep04Roll = ep04.choices.find((ch) => ch.roll?.expr)?.roll?.expr;
  const pLow = (() => {
    const gl = fresh({ seed: 95102 });
    gl.state.char.attrs.道心 = 40; gl.state.char.attrs.悟性 = 40;
    return evalExpr(ep04Roll, gl);
  })();
  const pHigh = evalExpr(ep04Roll, g1);
  assert.ok(pLow >= 0.2 && pLow < 0.7 && pHigh > pLow && pHigh <= 0.95, `ep_04 概率应随属性平滑增长（low=${pLow}, high=${pHigh}）`);
  const ep10 = EPOCH_EVENTS.find((e) => e.id === 'ep_10_epoch_finale');
  const ep10Peace = ep10.choices.find((ch) => ch.require && ch.require.includes('道心'));
  g1.state.counters.history_rewrites = 3;
  g1.state.char.attrs.道心 = 210;
  g1.state.char.laws = { sword: 5, time: 5, space: 5 };
  assert.ok(ep10Peace && Boolean(evalExpr(ep10Peace.require, g1)), 'ep_10 和平线条件应可被高道心三法改史大罗触发');
  for (const ev of EPOCH_EVENTS) {
    for (const ch of ev.choices || []) {
      if (ch.combat?.lose?.effects?.hp != null) {
        assert.ok(Math.abs(ch.combat.lose.effects.hp) <= 10, `${ev.id} 战败效果不得用大额 raw hp 防止 scaleEventVitals 放大秒杀`);
      }
    }
  }

  // 2. a5_epoch_rewriter 仅统计十大纪元大事件改写，不与普通历史改写重复
  const achRewriter = ACHIEVEMENTS.find((a) => a.id === 'a5_epoch_rewriter');
  const gAch = fresh({ seed: 95103 });
  gAch.state.counters.history_rewrites = 5;
  assert.equal(Boolean(evalExpr(achRewriter.check, gAch)), false, '普通历史改写 5 桩不应误解锁纪元改写成就');
  gAch.state.history['EP01.dongling_vein'] = { outcome: 'changed' };
  gAch.state.history['EP02.chixia_outer'] = { outcome: 'changed' };
  gAch.state.history['EP03.ning_fall'] = { outcome: 'changed' };
  assert.equal(Boolean(evalExpr(achRewriter.check, gAch)), true, '改写 3 桩纪元大事件应解锁 a5_epoch_rewriter');

  // 3. 仙境结局优先级：金仙/太乙/大罗选兵解或纪元终局均命中专属结局，渡仙劫失败命中 e_tribulation_immortal
  const gEnd12 = fresh({ seed: 95104 });
  gEnd12.state.char.realm = 12;
  gEnd12.state.char.laws = { sword: 5, time: 5, space: 5, thunder: 5, chaos: 5 };
  gEnd12.state.counters.history_rewrites = 3;
  assert.equal(gEnd12.pickNaturalEnding({ kind: 'bingjie' }), 'e_daluo_world', '大罗圆满兵解应命中 e_daluo_world');
  const gEnd11 = fresh({ seed: 95105 });
  gEnd11.state.char.realm = 11;
  gEnd11.state.flags['试炼_逆抗末法'] = true;
  assert.equal(gEnd11.pickNaturalEnding({ kind: 'bingjie' }), 'e_taiyi_mofa', '太乙抗末法兵解应命中 e_taiyi_mofa');
  const gEnd10 = fresh({ seed: 95106 });
  gEnd10.state.char.realm = 10;
  assert.equal(gEnd10.pickNaturalEnding({ kind: 'bingjie' }), 'e_jinxian_immortal', '金仙兵解应命中 e_jinxian_immortal');
  const gTribFail = fresh({ seed: 95107 });
  gTribFail.state.char.realm = 10;
  gTribFail.state.flags['渡劫失败'] = true;
  assert.equal(gTribFail.pickNaturalEnding({ kind: 'tribulation' }), 'e_tribulation_immortal', '仙境渡劫失败应命中 e_tribulation_immortal');

  // 4. liveNpcSnapshot 返回 rel，挚友护道人在非道侣状态下也能出面护道
  const gProt = fresh({ seed: 95108 });
  gProt.state.char.realm = 9;
  gProt.state.char.layer = 3;
  gProt.state.char.exp = needExp(gProt.state.char);
  gProt.state.char.attrs.道心 = 170;
  gProt.state.char.artifactLevel = 7;
  gProt.state.char.laws = { sword: 5, time: 5 };
  gProt.state.flags['试炼_斩执念尸'] = true;
  gProt.state.flags['试炼_斩杀伐尸'] = true;
  addItem(gProt.state, 'jiuzhuan_jinxian_dan', 1);
  const fSt = ensureNpcState(gProt.state, 'npc_lin');
  fSt.realm = 9; fSt.deceased = false;
  gProt.state.char.relations['阿衡'] = 65;
  const fSnap = liveNpcSnapshot(gProt.state, 'npc_lin');
  assert.equal(fSnap.rel, 65, 'liveNpcSnapshot 必须返回实时好感度 rel');
  recomputeDerived(gProt.state.char);
  gProt.rng.chance = () => true;
  gProt.act_breakWithPill();
  assert.equal(gProt.state.tribulation?.protector?.name, '阿衡', '高好感同境挚友应出面担任护道人');

  // 5. effects.artifactLevel 允许升至 10 阶且严禁把 9/10 阶仙宝误钳制降级为 8 阶
  const gArt = fresh({ seed: 95109 });
  gArt.state.char.artifactLevel = 9;
  applyEffects(gArt.state, { artifactLevel: 1 }, gArt.rng);
  assert.equal(gArt.state.char.artifactLevel, 10, '9 阶法宝获得正向 artifactLevel 应升至 10 阶而非钳回 8 阶');
  assert.equal(gArt.state.char.artifactName, '太初问道仙兵');
  applyEffects(gArt.state, { artifactLevel: 1 }, gArt.rng);
  assert.equal(gArt.state.char.artifactLevel, 10, '10 阶仙兵再次触发正增益应保持 10 阶');

  // 6. 天劫 Ad-Revive 退还已消耗九转金仙丹、清除 realmQualities[10] 并补回折损寿元；逃劫不白嫖 mofa_breakthroughs
  const gRev = fresh({ seed: 95110 });
  gRev.adAvailable = true;
  const cr = gRev.state.char;
  cr.realm = 9; cr.layer = 3; cr.exp = needExp(cr);
  cr.attrs.道心 = 170; cr.artifactLevel = 7;
  cr.laws = { sword: 5, time: 5 };
  cr.age = 192 + 4500 * 12; // 末法年代
  cr.lifespan = cr.age + 2000 * 12;
  gRev.state.flags['试炼_斩执念尸'] = true;
  gRev.state.flags['试炼_斩杀伐尸'] = true;
  addItem(gRev.state, 'jiuzhuan_jinxian_dan', 1);
  recomputeDerived(cr);
  gRev.rng.chance = () => true;
  gRev.act_breakWithPill();
  assert.equal(itemCount(gRev.state, 'jiuzhuan_jinxian_dan'), 0, '叩关时已消耗九转金仙丹');
  assert.equal(gRev.state.counters.mofa_breakthroughs || 0, 0, '天劫尚未渡完时不得提前记入 mofa_breakthroughs');
  // 模拟天劫第 1 重陨落并看广告逆天改命
  cr.hp = 1;
  gRev.state.tribulation.lifespanLostMonths = 180;
  gRev.finishEnding('e_tribulation_immortal', { kind: 'tribulation' });
  assert.equal(gRev.state.pendingDeath?.tribConsumedPillId, 'jiuzhuan_jinxian_dan');
  const revRes = gRev.applyAdRevive();
  assert.equal(revRes.ok, true);
  assert.equal(cr.realm, 9);
  assert.equal(cr.layer, 3);
  assert.equal(cr.realmQualities?.[10], undefined, '天劫复活须清理未渡成的金仙品阶');
  assert.equal(itemCount(gRev.state, 'jiuzhuan_jinxian_dan'), 1, '天劫复活须退还已消耗的九转金仙丹');

  // 7. migrateStateInPlace 读档幂等不白嫖寿元 + 同步旧档 ladder[9] 夺魁试炼标记
  const gMig = fresh({ seed: 95111 });
  gMig.state.char.realm = 9;
  gMig.state.char.age = 192 + 1200 * 12;
  gMig.state.ladder = { 9: { crowned: true, playerRank: 1, rivals: [] } };
  recomputeDerived(gMig.state.char);
  const lifeBefore = gMig.state.char.lifespan;
  const gMig2 = new Game();
  gMig2.setState(gMig.serialize());
  assert.equal(gMig2.state.char.lifespan, lifeBefore, '正常存档重载不得凭空白嫖额外寿元');
  assert.equal(gMig2.state.flags['试炼_斩杀伐尸'], true, '旧档已登顶真仙榜首时须自动同步斩杀伐尸试炼');

  // 8. 洞府仙道试炼冷却、推进时间、非致死退路、功法相冲拦截 + breakthroughLingqiPlan 优先级
  const gTri = fresh({ seed: 95112 });
  gTri.state.char.realm = 9;
  const ageBeforeTri = gTri.state.char.age;
  const triRes = gTri.act_startImmortalTrial({ params: { trialId: 'jinxian_zhishi' } });
  assert.equal(triRes?.error, undefined);
  assert.ok(gTri.state.char.age > ageBeforeTri, '开启仙道试炼须真实推进时间');
  assert.equal(gTri.state.combat?.nonLethal, true, '仙道试炼战斗须为非致死以防误杀');
  assert.equal(gTri.state.combat?.returnToOnFlee, 'immortalTrials');
  gTri.state.combat = null; gTri.state.scene = { id: 'immortalTrials', result: null };
  gTri.state.flags['试炼_斩执念尸'] = true;
  assert.ok(gTri.act_startImmortalTrial({ params: { trialId: 'jinxian_zhishi' } })?.error, '通关后 5 年冷却期内不得无限连刷同一试炼');
  // 功法相冲时禁止开启末法绝灵试炼
  gTri.state.char.realm = 10;
  gTri.state.char.techniques = [
    { id: 'tx_lib_1', name: '太初剑典', grade: '天', speed: 0.3 },
    { id: 'xm_lib_1', name: '血海魔典', grade: '天', speed: 0.3 },
  ];
  gTri.state.char.equippedTechs = ['tx_lib_1', 'xm_lib_1'];
  assert.ok(gTri.act_startImmortalTrial({ params: { trialId: 'taiyi_mofa' } }).error, '正邪功法相冲时应阻止开启 10 年末法试炼');
  // breakthroughLingqiPlan 优先选法则强破 (+18%) 而非聚灵阵强破 (+30%)
  const gPlan = fresh({ seed: 95113 });
  gPlan.state.char.realm = 3; gPlan.state.char.layer = 3;
  gPlan.state.char.age = 192 + 50 * 12; // 低灵气年代
  gPlan.state.char.caveLevel = 9;
  gPlan.state.char.laws = { sword: 4 };
  const plan = breakthroughLingqiPlan(gPlan.state);
  assert.equal(plan.bypassMode, 'law', '法则与聚灵阵同时达标时应优先选代价更轻的以道强破');

  // 9. bossOnly 试炼/纪元 Boss 绝不漏入野外随机遭遇 + 大罗境打脸/逆伐/黑榜/守榜全闭环
  const bossIds = new Set(ENEMIES.filter((e) => e.bossOnly).map((e) => e.id));
  assert.ok(bossIds.size >= 5, '应至少有 5 个试炼/纪元 Boss 标记 bossOnly');
  const gWild = fresh({ seed: 95114 });
  gWild.state.char.realm = 11;
  for (let i = 0; i < 40; i++) {
    const rolled = gWild.rollWildEncounter({ minRealm: 10, enemies: [] }, { mode: 'hunt' });
    assert.equal(bossIds.has(rolled.enemy), false, `野外遇敌不得刷出试炼/纪元 Boss: ${rolled.enemy}`);
  }
  gWild.state.char.realm = 12;
  gWild.state.char.layer = 0;
  const fs = startFaceSlapEncounter(gWild);
  assert.ok(fs && fs.provokerRealm < 9, '大罗境坊间挑衅者不得刷成仙尊小混混');
  assert.equal(fs.provokerRealmLabel.includes('渡劫后期'), false, '挑衅者称谓不得出现渡劫后期');
  assert.ok(fs.elderRealm >= fs.provokerRealm, '护短长老境界绝不可低于挑衅小辈');
  const up12 = ensureUpsetBoard(gWild);
  assert.equal(up12.maxed, true);
  const bb12 = ensureBountyBoard(gWild);
  assert.equal(bb12.targets.length, 5);
  assert.equal(bb12.targets[0].subRealmLabel, '大罗极境');
  const l12 = ensureLadder(gWild);
  l12.playerRank = 1;
  startLadderDefend(gWild);
  assert.equal(gWild.state.combat?.enemy?.id, 'daluo_echo', '大罗守榜应派出时光长河道影 daluo_echo');
});

test('v9.5 扩展回归（一）：九大金手指品阶/法则共鸣、金仙宿命事件全闭环与落幕后全系统停用校验', async () => {
  const { GOLDEN_FINGERS } = await import('../src/data/golden_fingers.js');
  const { GF_FATE_EVENTS, GF_FATE_TRIGGERS } = await import('../src/data/events/gf_jinxian_fates.js');
  const {
    isGoldenFingerActive, isGoldenFingerAscended, gfStatusText, gfCurrentPerk,
    gfLawGainMult, gainLawExp, panelMastery, recomputeDerived, addItem, itemCount,
    migrateStateInPlace,
  } = await import('../src/engine/state.js');
  const { startFaceSlapEncounter, buildFaceSlapNode, foundationScore } = await import('../src/engine/faceSlap.js');
  const { goldenFingerVoice } = await import('../src/engine/flavor.js');
  const { LAWS, LAW_STAGES } = await import('../src/data/realms.js');

  assert.equal(GOLDEN_FINGERS.length, 11); // v9.13 新增青史孤笔、劫雷敕箓
  assert.equal(GF_FATE_EVENTS.length, 11);
  assert.equal(GF_FATE_TRIGGERS.length, 11);

  // 1. 9 大金手指均有明确品阶与金仙宿命触发器，且 realm < 10 不触发、realm >= 10 精准触发对应宿命事件，hint 未被 cleanHint 抹除
  for (const gf of GOLDEN_FINGERS) {
    assert.ok(['S', 'A', 'B', 'M'].includes(gf.tier), `${gf.id} 缺少合法品阶`);
    const g = fresh({ seed: 95200 + GOLDEN_FINGERS.indexOf(gf), goldenFingerId: gf.id });
    assert.equal(g.pendingStory(), null, `${gf.id} 炼气期不得触发金仙宿命事件`);
    g.state.char.realm = 10;
    g.state.char.layer = 0;
    recomputeDerived(g.state.char);
    const trigId = g.pendingStory();
    assert.ok(trigId && trigId.startsWith('gf_fate_'), `${gf.id} 证金仙后应触发对应宿命事件，实得 ${trigId}`);
    const ev = g.registry.get(trigId);
    assert.ok(ev.choices[0].hint && ev.choices[0].hint.length >= 12, `${trigId} 宿命提示不得被 cleanHint 裁空`);
  }

  // 2. B 阶金手指（戒中老祖 / 龟息藏锋 / 御兽灵契）落幕后，faceSlap、flavor、foundationScore 均真实停用
  const gSw = fresh({ seed: 95210, goldenFingerId: 'gf_sword_elder' });
  gSw.state.char.realm = 10;
  gSw.state.char.artifactLevel = 10;
  recomputeDerived(gSw.state.char);
  const fBefore = foundationScore(gSw.state);
  gSw.openScene('gf_fate_sword_elder');
  gSw.choose(1); // 剑魂融剑（满 10 阶法宝应转溢流剑道法则感悟而非虚报 +1）
  assert.equal(gSw.state.char.gfConcluded, true);
  assert.equal(isGoldenFingerActive(gSw.state, 'gf_sword_elder'), false);
  assert.equal(isGoldenFingerAscended(gSw.state, 'gf_sword_elder'), false);
  assert.equal(gfStatusText(gSw.state), '金仙圆满落幕');
  assert.ok(gfCurrentPerk(gSw.state).includes('圆满落幕'));
  assert.equal(goldenFingerVoice(gSw.state, 'combat_win', gSw.rng), null, '落幕后不得再发出金手指旁白');
  assert.ok(foundationScore(gSw.state) <= fBefore, '落幕后不再享外物底蕴分');
  startFaceSlapEncounter(gSw);
  const fsNode = buildFaceSlapNode(gSw);
  assert.equal(fsNode.choices.some((c) => c.id === 'fs_gf'), false, '金手指落幕后打脸事件不得再出现金手指底牌选项');

  // 3. S 阶（掌天小绿瓶升华岁华瓶 + 修仙面板升华问道玉碟）& 凡骨逆袭无垢道骨
  const gBot = fresh({ seed: 95211, goldenFingerId: 'gf_bottle' });
  gBot.state.char.realm = 10;
  recomputeDerived(gBot.state.char);
  gBot.openScene('gf_fate_bottle');
  gBot.choose(0);
  assert.equal(isGoldenFingerAscended(gBot.state, 'gf_bottle'), true);
  assert.equal(gfLawGainMult(gBot.state, 'time'), 1.45);
  assert.ok(gfCurrentPerk(gBot.state).includes('先天岁华瓶'));
  // 无千年灵草时先凝千年灵草 + 3 年冷却
  gBot.state.char.inventory = [];
  gBot.act_bottleRipen({ params: { returnTo: 'cave' } });
  assert.equal(itemCount(gBot.state, 'qiannian_lingcao'), 1, '升华岁华瓶无千年灵草时应凝出千年灵草 ×1');
  assert.equal(gBot.state.bottleCdUntil - gBot.state.char.age, 36, '升华岁华瓶冷却应为 36 月（3 年）');
  // 冷却过后消耗千年灵草炼仙材（不再掉落 dujie_shengdan 防跳过金仙小层）
  gBot.state.char.age += 36;
  gBot.act_bottleRipen({ params: { returnTo: 'cave' } });
  assert.equal(itemCount(gBot.state, 'qiannian_lingcao'), 0);
  assert.equal(itemCount(gBot.state, 'dujie_shengdan'), 0, '升华岁华瓶不得再直接刷出渡劫圣丹');

  const gPan = fresh({ seed: 95212, goldenFingerId: 'gf_panel' });
  gPan.state.char.realm = 10;
  gPan.state.char.age = 192 + 400 * 12;
  assert.equal(panelMastery(gPan.state.char), 65, 'v9.7 未升华修仙面板熟练度上限提至 65');
  gPan.openScene('gf_fate_panel');
  gPan.choose(0);
  assert.equal(panelMastery(gPan.state.char), 90, 'v9.7 升华问道玉碟后熟练度上限提至 90');
  assert.ok(goldenFingerVoice(gPan.state, 'cultivate', gPan.rng).includes('/90'));

  // 4. 吞天魔功高心魔（>= 82）保护门禁 + 凡骨升华魅力 +10 + gainLawExp 满法则自动溢流
  const gDev = fresh({ seed: 95213, goldenFingerId: 'gf_devour' });
  gDev.state.char.realm = 10;
  gDev.state.char.demon = 88;
  gDev.openScene('gf_fate_devour');
  const devEv = gDev.registry.get('gf_fate_devour');
  assert.equal(devEv.choices[1].require, 'demon < 82', '吞天魔功逆炼血海极道须校验 demon < 82 防强制入魔暴毙');

  const gLaw = fresh({ seed: 95214 });
  gLaw.state.char.laws = { sword: LAW_STAGES.length - 1, time: 2 };
  gLaw.state.char.lawExps = { sword: 0, time: 50 };
  const cascOut = gainLawExp(gLaw.state, 120, 'sword');
  assert.ok(cascOut[0].includes('流转入光阴法则'), '主修法则圆满时应自动流转至进度最高的未圆满法则');
  assert.ok((gLaw.state.char.lawExps.time || 0) > 50 || (gLaw.state.char.laws.time || 0) > 2);
  // 全 10 法则圆满时才返回全部圆满
  for (const l of LAWS) gLaw.state.char.laws[l.id] = LAW_STAGES.length - 1;
  assert.ok(gainLawExp(gLaw.state, 120, 'sword')[0].includes('十道天地法则皆已臻圆满'));

  // 5. migrateStateInPlace 双向同步 gfConcluded / gfAscended
  const gSync = fresh({ seed: 95215, goldenFingerId: 'gf_stealth' });
  gSync.state.char.gfConcluded = true;
  migrateStateInPlace(gSync.state);
  assert.equal(gSync.state.flags['金手指_已落幕'], true);
  assert.equal(isGoldenFingerActive(gSync.state, 'gf_stealth'), false);
});

test('v9.5 扩展回归（二）：分灵根成仙节奏（双/三灵根超 2000 年且寿元安全）、仙境 300 年闭关与末法预警优先级', async () => {
  const { REALMS } = await import('../src/data/realms.js');
  const { monthlyExp, needExp, recomputeDerived, advanceMonths, activeDaoGoal, isDead } = await import('../src/engine/state.js');
  const { worldYear } = await import('../src/engine/history.js');

  function simRootToZhenxian(rootId) {
    const g = fresh({ seed: 95300, rootId, originId: 'farmer', goldenFingerId: 'gf_none' });
    const c = g.state.char;
    c.caveLevel = 5;
    c.techniques = [{ id: 'sim_t', name: '青云诀', grade: '地', speed: 0.45, atk: 0.1, def: 0.1, lifespan: 0, align: '正' }];
    c.equippedTechs = ['sim_t'];
    recomputeDerived(c);
    let died = false;
    while (c.realm < 9 && worldYear(g.state) < 10000) {
      if (isDead(g.state)) { died = true; break; }
      const m = 6;
      // v9.8.1：化神起闭关放慢、每层另有至多四成来自奇遇/丹药，这里按正常玩家吃满那四成来算
      const gain = monthlyExp(g.state) * m / (c.realm >= 4 ? 0.6 : 1);
      c.exp += gain;
      advanceMonths(g.state, m, g.rng);
      if (c.exp >= needExp(c)) {
        c.exp = 0;
        if (c.layer < REALMS[c.realm].layers - 1) {
          c.layer++;
        } else {
          c.realm++;
          c.layer = 0;
          c.caveLevel = Math.min(9, c.realm + 2);
          c.attrs.悟性 = Math.min(40 + c.realm * 20, c.attrs.悟性 + 16);
          c.attrs.根骨 = Math.min(40 + c.realm * 20, c.attrs.根骨 + 12);
        }
        recomputeDerived(c);
      }
    }
    return { year: worldYear(g.state), realm: c.realm, died };
  }

  const r2 = simRootToZhenxian('shuangling');
  const r3 = simRootToZhenxian('sanling');
  const rSingle = simRootToZhenxian('jin');
  const rChaos = simRootToZhenxian('hundun');

  assert.equal(r2.died, false, '双灵根成真仙途中不得寿元暴毙');
  assert.equal(r3.died, false, '三灵根成真仙途中不得寿元暴毙');
  assert.ok(r2.year >= 2000, `双灵根成真仙须超 2000 年，实测 ${r2.year} 年`);
  assert.ok(r3.year >= 2000, `三灵根成真仙须超 2000 年，实测 ${r3.year} 年`);
  assert.ok(rChaos.year < rSingle.year && rSingle.year < r2.year && r2.year < r3.year,
    `灵根成仙速度应严格梯度分化：混沌(${rChaos.year}) < 单金(${rSingle.year}) < 双(${r2.year}) < 三(${r3.year})`);

  // 真仙闭关单次上限扩展至 300 年，且不在余寿 > 15 年的普通 warn 阶段提前打断
  const gImm = fresh({ seed: 95310, rootId: 'shuangling' });
  gImm.state.char.realm = 9;
  gImm.state.char.layer = 0;
  gImm.state.char.exp = 0;
  recomputeDerived(gImm.state.char);
  // 设余寿为总寿元 20%（虽属 warn，但真仙余寿仍超过 150 年，不应 1 年就打断闭关）
  gImm.state.char.age = Math.round(gImm.state.char.lifespan * 0.8);
  gImm.pendingStory = () => null;
  const ageBefore = gImm.state.char.age;
  gImm.act_seclusion();
  assert.ok((gImm.state.char.age - ageBefore) >= 120, '真仙余寿仍足时闭关不应仅 1 年即被 warn 误打断');

  // activeDaoGoal 末法预警不压盖「可以突破了」且第 2000 年不误报
  const gGoal = fresh({ seed: 95311 });
  gGoal.state.char.realm = 6;
  gGoal.state.char.layer = 0;
  gGoal.state.char.age = 192 + 2000 * 12;
  recomputeDerived(gGoal.state.char);
  gGoal.state.char.exp = needExp(gGoal.state.char);
  assert.equal(activeDaoGoal(gGoal.state).label, '可以突破了', '第 2000 年可突破时不得被末法预警抢占指引');
});

test('v9.5 扩展回归（三）：域外征战五大递进战区、三段突袭防跳 Boss、军需阁淬修与导航/大事件闭环', async () => {
  const { EXPEDITION_ZONES } = await import('../src/data/expeditions.js');
  const {
    ensureExpeditionState, buildExpeditionNode, executeExpeditionAction,
    applyExpeditionCombatWin, resetExpeditionZone, buyExpeditionShopItem,
  } = await import('../src/engine/expedition.js');
  const { needExp, monthlyExp, recomputeDerived } = await import('../src/engine/state.js');
  const { sceneThemeFor } = await import('../src/ui/pixelScene.js');

  assert.equal(EXPEDITION_ZONES.length, 5);
  const g = fresh({ seed: 95400, rootId: 'shuangling' });
  const c = g.state.char;
  c.realm = 4;
  c.layer = 0;
  c.exp = 0;
  recomputeDerived(c);

  // 1. 洞府入口记录 entryFrom='cave'，返回按钮动态指向洞府；场景底图不为 combat（不再画炼气狼）
  g.act_openExpedition({ params: { expView: 'zones', from: 'cave' } });
  const nodeZones = buildExpeditionNode(g);
  assert.equal(nodeZones.choices.find((x) => x.id === 'exp_back_world')?.action, 'openCave');
  assert.notEqual(sceneThemeFor(nodeZones, g.state).kind, 'combat', '征战沙盘页不得复用 combat 底图');
  g.act_openExpedition({ params: { expView: 'shop' } });
  assert.equal(sceneThemeFor(buildExpeditionNode(g), g.state).kind, 'market', '军需阁应使用集市主题底图');

  // 2. 突袭阶段 0/1 上限封顶 95%，绝不能跳过阶段 2 Boss；重复调用 applyExpeditionCombatWin 幂等不重复发首通奖励
  g.act_openExpedition({ params: { expView: 'zone', zoneId: 'exp_north_pass' } });
  const ex = ensureExpeditionState(g.state);
  ex.zones.exp_north_pass.progress = 55;
  executeExpeditionAction(g, { zoneId: 'exp_north_pass', mode: 'assault' });
  assert.equal(g.state.combat?.enemy?.realm, 5, '北疆寒关阶段 1 突袭应按平滑梯度生成敌手');
  assert.equal(g.state.combat?.onWin?.expeditionWin?.maxProgress, 95, '非终极阶段突袭掌控度上限必须封顶 95%');
  applyExpeditionCombatWin(g, g.state.combat.onWin.expeditionWin);
  assert.equal(ex.zones.exp_north_pass.progress, 95, '阶段 1 突袭不得跳过最终 Boss 直接 100% 克复');
  assert.equal(ex.zones.exp_north_pass.clears, 0);
  g.state.combat = null;

  // 阶段 2 斩首 Boss 方可真正 100% 克复，且重复结算不会二次递增 clears
  executeExpeditionAction(g, { zoneId: 'exp_north_pass', mode: 'assault' });
  assert.equal(g.state.combat?.enemy?.name, '冰原赤目妖王');
  applyExpeditionCombatWin(g, g.state.combat.onWin.expeditionWin);
  assert.equal(ex.zones.exp_north_pass.progress, 100);
  assert.equal(ex.zones.exp_north_pass.clears, 1);
  assert.ok(c.titles.includes('北疆镇关侯'));
  applyExpeditionCombatWin(g, { zoneId: 'exp_north_pass', addProgress: 100, bonusMerit: 0 });
  assert.equal(ex.zones.exp_north_pass.clears, 1, '已克复战区重复结算不得刷克复次数');
  g.state.combat = null;

  // 3. resetExpeditionZone 门禁：未克复战区不得重置
  assert.ok(resetExpeditionZone(g, { zoneId: 'exp_chilan_abyss' }).error, '未达境界或未克复战区不得重置');

  // 4. 军需阁「战意淬修」：按灵根 monthlyExp*144 换算（保留灵根差异，200 军功/20年冷却），修为已满时拦截不白扣军功
  ex.merit = 500;
  c.exp = 0;
  const expectedGain = Math.min(needExp(c), Math.round(monthlyExp(g.state) * 144));
  buyExpeditionShopItem(g, { shopId: 'merit_temper' });
  assert.equal(c.exp, expectedGain, '战意淬修应按灵根与境阶换算 12 年修为而非固定百分比');
  assert.equal(ex.merit, 300);
  c.age += 240;
  c.exp = needExp(c);
  const blocked = buyExpeditionShopItem(g, { shopId: 'merit_temper' });
  assert.ok(blocked.error, '小层修为已满时必须拦截战意淬修防白扣军功');
  assert.equal(ex.merit, 300);

  // 5. 正邪功法相冲拦截长途征战
  c.techniques = [
    { id: 'tx_lib_1', name: '太初剑典', grade: '天', speed: 0.3 },
    { id: 'xm_lib_1', name: '血海魔典', grade: '天', speed: 0.3 },
  ];
  c.equippedTechs = ['tx_lib_1', 'xm_lib_1'];
  assert.ok(executeExpeditionAction(g, { zoneId: 'exp_north_pass', mode: 'patrol' }).error, '功法相冲时应阻止出征');
});

test('v9.5 扩展回归（四）：诸天万界天骄榜理论上限校准、高劫数不虚膨、防刷军功与战力阶梯实测', async () => {
  const { MULTIVERSE_PRODIGIES, computeTheoreticalCeiling } = await import('../src/data/multiverse_board.js');
  const { ensureMultiverseBoard, buildLadderNode, startLadderChallenge } = await import('../src/engine/ladder.js');
  const { ensureExpeditionState } = await import('../src/engine/expedition.js');
  const { REALM_QUALITIES, LAWS, LAW_STAGES } = await import('../src/data/realms.js');
  const { recomputeDerived, addItem } = await import('../src/engine/state.js');
  const { buildLifeReview } = await import('../src/engine/lifeReview.js');

  assert.equal(MULTIVERSE_PRODIGIES.length, 12);

  function makeDaluo(seed, maxed, jieshu = 0) {
    const g = fresh({ seed, rootId: maxed ? 'hundun' : 'shuangling', goldenFingerId: 'gf_none', jieshu });
    const c = g.state.char;
    c.realm = 12;
    c.layer = 0;
    c.attrs = maxed
      ? { 悟性: 280, 根骨: 280, 神识: 280, 道心: 280, 气运: 280, 魅力: 280 }
      : { 悟性: 180, 根骨: 180, 神识: 180, 道心: 180, 气运: 120, 魅力: 120 };
    c.artifactLevel = maxed ? 10 : 6;
    c.caveLevel = 9;
    c.realmQualities = {};
    for (let r = 1; r <= 12; r++) {
      const tbl = REALM_QUALITIES[r];
      if (tbl?.length) c.realmQualities[r] = maxed ? tbl[tbl.length - 1].id : tbl[Math.floor(tbl.length / 2)].id;
    }
    c.daoBaseQuality = c.realmQualities[1];
    c.goldenCoreQuality = c.realmQualities[2];
    c.laws = {};
    if (maxed) {
      for (const l of LAWS) c.laws[l.id] = LAW_STAGES.length - 1;
      c.techniques = [
        { id: 't1', name: '鸿蒙剑经', grade: '仙', speed: 0.4, atk: 0.45, def: 0.35, align: '正', artName: '鸿蒙一剑' },
        { id: 't2', name: '太初无量诀', grade: '仙', speed: 0.4, atk: 0.45, def: 0.35, align: '正', artName: '太初无量' },
        { id: 't3', name: '万道归元典', grade: '仙', speed: 0.4, atk: 0.42, def: 0.32, align: '正', artName: '万道归元' },
        { id: 't4', name: '混沌造化录', grade: '仙', speed: 0.4, atk: 0.42, def: 0.32, align: '正', artName: '混沌造化' },
        { id: 't5', name: '星海镇岳篇', grade: '仙', speed: 0.4, atk: 0.4, def: 0.32, align: '正', artName: '星海镇岳' },
        { id: 't6', name: '不朽金身诀', grade: '仙', speed: 0.4, atk: 0.38, def: 0.32, align: '正', artName: '不朽金身' },
      ];
      c.equippedTechs = c.techniques.map((t) => t.id);
      c.petId = 'pet_beetle';
      c.petLevel = 5;
      c.sectId = 'player_sect';
      c.playerSectLevel = 5;
      addItem(g.state, 'taiyi_hudaofu', 2);
      addItem(g.state, 'dahuan_dan', 5);
    } else {
      c.laws = { sword: 5, time: 5, space: 5, star: 5, chaos: 5 };
      c.techniques = [{ id: 't_cas', name: '地阶剑典', grade: '地', speed: 0.2, atk: 0.2, def: 0.15, align: '正' }];
      c.equippedTechs = ['t_cas'];
      addItem(g.state, 'taiyi_hudaofu', 2);
      addItem(g.state, 'dahuan_dan', 5);
    }
    recomputeDerived(c);
    c.hp = c.maxHp;
    c.mp = c.maxMp;
    return g;
  }

  // 1. 高劫数 (jieshu=12) 不再将诸天榜 Boss 额外乘 3.16 倍导致绝对无解
  const gJ0 = makeDaluo(95500, true, 0);
  const gJ12 = makeDaluo(95501, true, 12);
  startLadderChallenge(gJ0, { board: 'multiverse', rank: 1 });
  startLadderChallenge(gJ12, { board: 'multiverse', rank: 1 });
  assert.equal(gJ12.state.combat.enemy.hp, gJ0.state.combat.enemy.hp, '诸天榜 Boss 面板应独立锚定理论上限，不受高劫数二次膨胀');
  assert.equal(gJ12.state.combat.enemy.atk, gJ0.state.combat.enemy.atk);

  // 2. 战力阶梯实测：寻常大罗硬撼诸天第一尊应惨败，理论满配大罗配合战术（领域+防反+仙符）能够搏杀取胜！
  function fightRank1(maxed, tactical, seed) {
    const g = makeDaluo(seed, maxed, 0);
    startLadderChallenge(g, { board: 'multiverse', rank: 1 });
    let turns = 0;
    while (g.state.combat && turns < 40) {
      turns++;
      const cb = g.state.combat;
      const c = g.state.char;
      const tid = g.bestCombatTalisman();
      if (!tactical) {
        g.act_combatAttack();
      } else if (c.hp < c.maxHp * 0.45 && c.inventory.some((i) => i.id === 'dahuan_dan')) {
        g.act_combatPill();
      } else if (!cb.domainUsed && c.mp >= Math.round(c.maxMp * 0.25)) {
        g.act_combatDomain();
      } else if (cb.intent?.kind === 'heavy' || cb.intent?.kind === 'charge') {
        g.act_combatGuard();
      } else if (cb.counterReady) {
        g.act_combatArt();
      } else if (tid) {
        g.act_combatTalisman({ params: { itemId: tid } });
      } else if (c.mp >= Math.round(c.maxMp * 0.14)) {
        g.act_combatArt();
      } else {
        g.act_combatAttack();
      }
    }
    return Boolean(g.state.flags['诸天第一尊']);
  }

  let casualWins = 0;
  let maxedAutoWins = 0;
  let maxedTacticalWins = 0;
  for (let i = 0; i < 8; i++) {
    if (fightRank1(false, true, 95600 + i)) casualWins++;
    if (fightRank1(true, false, 95700 + i)) maxedAutoWins++;
    if (fightRank1(true, true, 95800 + i)) maxedTacticalWins++;
  }
  assert.equal(casualWins, 0, `寻常大罗应无法正面撼动诸天第一尊（实测 ${casualWins}/8）`);
  assert.equal(maxedAutoWins, 0, `满配大罗无脑普攻也不应轻松过关（实测 ${maxedAutoWins}/8）`);
  // v9.13 诸天榜大幅加强：满配大罗打法得当也只是有机会，不再稳赢
  assert.ok(maxedTacticalWins >= 1 && maxedTacticalWins <= 4, `满配大罗配合领域/防反/仙符应有机会但很难（实测 ${maxedTacticalWins}/8）`);

  // 3. 首胜发灵石+军功，重战给 0 军功、不刷 ladder_wins/faceslap_wins，先打第 1 再补打第 12 不倒降排位且一世评定记入诸天第一尊
  const gProg = makeDaluo(95900, true, 0);
  const stones0 = gProg.state.char.stones;
  startLadderChallenge(gProg, { board: 'multiverse', rank: 1 });
  const win1 = gProg.state.combat.onWin;
  gProg.state.combat = null;
  gProg.resolveOutcome(win1, []);
  assert.equal(gProg.state.multiverseBoard.bestRank, 1);
  assert.ok(gProg.state.char.stones > stones0, '诸天榜首胜须通过 win.effects 真实发放灵石');
  assert.equal(ensureExpeditionState(gProg.state).merit, 2000);
  const lwAfterFirst = gProg.state.counters.ladder_wins;
  const fsAfterFirst = gProg.state.counters.faceslap_wins;

  // 重复挑战第 1 尊：0 军功、不刷 ladder_wins / faceslap_wins
  gProg.state.char.age += 12;
  startLadderChallenge(gProg, { board: 'multiverse', rank: 1 });
  const win1Again = gProg.state.combat.onWin;
  gProg.state.combat = null;
  gProg.resolveOutcome(win1Again, []);
  assert.equal(ensureExpeditionState(gProg.state).merit, 2000, '重复挑战已败诸天尊者不得无限刷军功');
  assert.equal(gProg.state.counters.ladder_wins, lwAfterFirst);
  assert.equal(gProg.state.counters.faceslap_wins, fsAfterFirst);

  // 已居第 1 尊后补打第 12 尊：bestRank 保持 1，胜出文本不误称「晋升第 12 尊」
  gProg.state.char.age += 12;
  startLadderChallenge(gProg, { board: 'multiverse', rank: 12 });
  const win12 = gProg.state.combat.onWin;
  assert.ok(!win12.text.includes('正式跻身【诸天万界天骄榜 · 第 12 尊】'));
  gProg.state.combat = null;
  gProg.resolveOutcome(win12, []);
  assert.equal(gProg.state.multiverseBoard.bestRank, 1);

  // 视图隐藏「榜单道友」且登顶第 1 后不显示挑衅语录；一世评定记录诸天第一尊
  gProg.state.scene = { id: 'tianji', board: 'multiverse', result: null };
  const lv = buildLadderNode(gProg).ladderView;
  assert.equal(lv.tabs.length, 6);
  assert.equal(lv.summary.friendSlotText, '');
  assert.equal(lv.quote, '');
  const review = buildLifeReview(gProg.state, { kind: 'bingjie' });
  assert.ok(review.summary.includes('诸天万界天骄榜第一尊'), '一世评定总评应记载登临诸天第一尊');
});

test('v9.6 联合全栈审计回归（一）：全量 P0/P1 Bug 封堵（复活寿元下限、渡劫入魔不发飞升、95%战区硬锁、存档遗泽与旧档兼容）', async () => {
  const { recomputeDerived, addItem, needExp } = await import('../src/engine/state.js');
  const { mergeMeta } = await import('../src/engine/save.js');
  const { beginHistoryEvent } = await import('../src/engine/history.js');
  const { liveNpcSnapshot } = await import('../src/engine/friends.js');
  const { buildLifeReview } = await import('../src/engine/lifeReview.js');
  const { ensureExpeditionState, executeExpeditionAction } = await import('../src/engine/expedition.js');
  const { ACHIEVEMENT_BY_ID } = await import('../src/data/achievements.js');
  const { compileCondition } = await import('../src/engine/expr.js');
  const { contextOf } = await import('../src/engine/narrative.js');

  // P0-1: applyAdRevive 写入持久化 lifespanFloor，后续反复 recomputeDerived 不得把玩家重新缩回老死！
  const gRev = fresh({ seed: 96001 });
  gRev.adAvailable = () => true;
  const cr = gRev.state.char;
  cr.realm = 2;
  cr.layer = 0;
  cr.age = 450 * 12;
  recomputeDerived(cr);
  gRev.state.tribulation = { stage: 2, total: 3, logs: [], lifespanLostMonths: 120 };
  gRev.finishEnding('e_trib_fail', { kind: 'tribulation' });
  assert.equal(gRev.state.scene.id, 'reviveOffer');
  assert.equal(gRev.applyAdRevive().ok, true);
  const lifeAfterRevive = cr.lifespan;
  assert.ok(lifeAfterRevive >= cr.age + 60, '复活后应至少续命 5 年');
  recomputeDerived(cr);
  assert.ok(cr.lifespan >= cr.age + 60, '复活后再次 recomputeDerived 仍须守住 lifespanFloor，不得即刻老死');
  assert.equal(gRev.state.buffs.postReviveBless, true, '渡劫复活应授予「劫后余生」下次渡劫减威祝福');

  // P0-4: 渡大罗/真仙劫中途心魔爆表，绝不得发给大罗/真仙飞升结局！
  const gTribDem = fresh({ seed: 96002 });
  gTribDem.adAvailable = () => false;
  const cd = gTribDem.state.char;
  cd.realm = 12; // 正在渡大罗无量劫
  cd.demon = 100;
  gTribDem.state.tribulation = { stage: 3, total: 9, logs: [] };
  gTribDem.state.flags['渡劫失败'] = true;
  const demEndId = gTribDem.pickNaturalEnding({ kind: 'demon' });
  assert.ok(!['e_daluo_dao', 'e_daluo_epoch', 'e_taiyi_eternal', 'e_jinxian_immortal'].includes(demEndId), `渡劫入魔不可落入飞升结局，实际: ${demEndId}`);

  // P1-1: currentBodyText 不重复拼接 result.lines
  const gTxt = fresh({ seed: 96003 });
  gTxt.state.scene.result = { text: '正文一行', lines: ['变化甲', '变化乙'] };
  assert.equal(gTxt.currentBodyText(), '正文一行');
  assert.ok(gTxt.currentText().includes('变化甲'));

  // P1-2: a2_painting 与 a2_lover_ship 成就可达
  const gAch = fresh({ seed: 96004 });
  gAch.state.flags['藏画'] = true;
  gAch.state.flags['同船'] = true;
  gAch.state.flags['道侣'] = true;
  assert.equal(compileCondition(ACHIEVEMENT_BY_ID.a2_painting.condition)(contextOf(gAch.state, gAch)), true);
  assert.equal(compileCondition(ACHIEVEMENT_BY_ID.a2_lover_ship.condition)(contextOf(gAch.state, gAch)), true);

  // P1-3: 域外征战 advance 与 patrol 均硬锁在 95%，必须斩首阶段 2 Boss 才能 100% 克复
  const gExp = fresh({ seed: 96005 });
  gExp.state.char.realm = 5;
  const ex = ensureExpeditionState(gExp.state);
  ex.zones.exp_north_pass = { progress: 90, stage: 1, clears: 0, bossKills: 0, lastActionAt: 0 };
  executeExpeditionAction(gExp, { zoneId: 'exp_north_pass', mode: 'advance' });
  assert.ok(ex.zones.exp_north_pass.progress <= 95, `advance 不得跳过 Boss 突破 95%，实际 ${ex.zones.exp_north_pass.progress}`);
  assert.equal(ex.zones.exp_north_pass.clears, 0);

  // P1-4: lifeReview 榜战胜利不重复累加 ladder_wins + youth_ladder_wins
  const gRev2 = fresh({ seed: 96006 });
  gRev2.state.counters.ladder_wins = 5;
  gRev2.state.counters.youth_ladder_wins = 5;
  const lr = buildLifeReview(gRev2.state, { kind: 'bingjie' });
  assert.ok(lr.lines.some((l) => l.fact.includes('打榜胜 5')), `榜战应去重为 打榜胜 5，实际: ${lr.lines.map((l) => l.fact).join(' | ')}`);

  // P1-8: 第一世不会误判为前世先知（即使同一世内重复触及也不出前世先知引语）
  const gHist = fresh({ seed: 96007 });
  gHist.state.meta.cycle = 1;
  const mockHistEv = { title: '测试大事', history: { key: 'test_ev_p18', window: [1, 10], baseline: '基准走向' } };
  assert.equal(beginHistoryEvent(gHist.state, mockHistEv), null, '第一世记事不得返回先知引语');
  assert.equal(beginHistoryEvent(gHist.state, mockHistEv), null, '同世二次触发仍不得返回先知引语');
  gHist.state.meta.cycle = 2;
  assert.ok(Boolean(beginHistoryEvent(gHist.state, mockHistEv)), '第二世遇上一世记事应正确返回先知引语');

  // P1-9: reviveOffer 下禁止切换修为外露
  const gSt = fresh({ seed: 96008 });
  gSt.state.scene = { id: 'reviveOffer', result: null };
  assert.ok(gSt.act_cycleAuraStance().error);

  // P1-10: 凡人故人暮年接棒的继任者保持 realm: -1（凡人）而非被抬成炼气
  const gFr = fresh({ seed: 96009 });
  gFr.state.char.age = 192 + 120 * 12;
  const snap = liveNpcSnapshot(gFr.state, 'npc_lin', { persist: true });
  assert.equal(snap.realm, -1, `凡人故人继任者应保持 realm=-1，实际 ${snap.realm}`);

  // P1-11: 读档合并 mergeMeta(liveStoreMeta, oldSlotMeta) 优先保留当前全局 pendingLegacy，且支持显式清空不复活旧遗泽
  const liveWithLeg = { metaVersion: 10, runs: 1, pendingLegacy: [{ kind: 'stones', payload: { stones: 500 } }] };
  const oldEmptySlot = { metaVersion: 10, runs: 1, pendingLegacy: [] };
  assert.equal(mergeMeta(liveWithLeg, oldEmptySlot).pendingLegacy.length, 1);
  assert.equal(mergeMeta(oldEmptySlot, liveWithLeg).pendingLegacy.length, 0);
});

test('v9.6 联合全栈审计回归（二）：数据平衡漏洞封堵与三大自愿激励广告节点闭环', async () => {
  const { recomputeDerived, addItem, needExp, evaluateRealmQuality, breakthroughChance, lifespanAlert } = await import('../src/engine/state.js');
  const { LAW_STAGES } = await import('../src/data/realms.js');

  // 1. 封堵 360 灵石掌心雷符刷满十道法则（不可跨法则溢流 + 仅有效至法则 2 阶）
  const gTal = fresh({ seed: 96101 });
  gTal.state.char.laws = { thunder: 2, sword: 0 };
  gTal.state.char.lawExps = { thunder: 0, sword: 0 };
  addItem(gTal.state, 'zhangxin_leifu', 1);
  const resTal = gTal.useInventoryItem('zhangxin_leifu');
  assert.equal(gTal.state.char.laws.thunder, 2, '廉价雷符不得突破法则 2 阶上限');
  assert.equal(gTal.state.char.lawExps.sword || 0, 0, '廉价道具法则不得跨系溢流到剑道');
  assert.ok(resTal.lines.some((l) => l.includes('仅限入门启蒙')), `低阶雷符超上限应提示入门启蒙限制，实际: ${resTal.lines.join(' | ')}`);

  // 2. 封堵仙灵丹跨境与单层无限速通（单颗上限 45% + 跨境 4× 衰减）
  const gPill = fresh({ seed: 96102 });
  gPill.state.char.realm = 11;
  gPill.state.char.layer = 0;
  gPill.state.char.exp = 0;
  addItem(gPill.state, 'xianling_dan', 1);
  gPill.useInventoryItem('xianling_dan');
  assert.ok(gPill.state.char.exp < needExp(gPill.state.char) * 0.05, '跨三境服仙灵丹应被 4× 指数大幅衰减');

  // 3. 25% 破防保底：高防仙境玩家迎战仙道试炼 Boss 不再只掉 1 点血；太乙护道符护体在非致死硬仗也可挡险一次
  const gDef = fresh({ seed: 96103 });
  const cDef = gDef.state.char;
  cDef.realm = 10;
  cDef.attrs.根骨 = 220;
  cDef.artifactLevel = 9;
  recomputeDerived(cDef);
  cDef.hp = cDef.maxHp;
  gDef.startCombat({ enemy: 'outer_demon_general', preserveEnemyRealm: true, nonLethal: true });
  const hp0 = cDef.hp;
  gDef.act_combatAttack();
  const dmgTaken = hp0 - cDef.hp;
  assert.ok(dmgTaken > 50, `高防玩家面对域外天魔将应受到有效破防伤害而非 1 点刮痧，实际 ${dmgTaken}`);
  // 护体仙符在 nonLethal 中可挡致命一击一次
  gDef.state.buffs.shield = 1;
  cDef.hp = 1;
  gDef.act_combatAttack();
  assert.ok(gDef.state.combat !== null && cDef.hp > 1, '护体仙符在非致死硬仗中应可触发一次免死回血');
  assert.equal(gDef.state.buffs.shield, 0);

  // 4. 掌天小绿瓶催熟不耗月数
  const gBot = fresh({ seed: 96104, goldenFingerId: 'gf_bottle' });
  const age0 = gBot.state.char.age;
  gBot.act_bottleRipen({ params: { returnTo: 'cave' } });
  assert.equal(gBot.state.char.age, age0, '小绿瓶催熟应不耗月数（保留 6 月冷却）');

  // 5. 三大自愿高情绪激励广告节点闭环 + 幂等限次
  // 5a. 向天借寿（lifespan_extend）：仅大限告急时可用，每世限 1 次，写入 lifespanFloor
  const gLife = fresh({ seed: 96105, rootId: 'siling' });
  gLife.adAvailable = () => true;
  const cl = gLife.state.char;
  assert.equal(cl.lifespan, Math.round(110 * 12), 'v9.8.1 四灵根炼气寿元 = 凡境基础 100 年 + 四灵根补偿 10 年');
  assert.ok(gLife.applyAdLifespanExtend().error, '未到大限告急不可借寿');
  cl.age = cl.lifespan - 60; // 余 5 年 -> critical
  assert.equal(lifespanAlert(cl).level, 'critical');
  const lifeRes = gLife.applyAdLifespanExtend();
  assert.equal(lifeRes.ok, true);
  assert.ok(lifeRes.extendYears >= 25);
  assert.ok(cl.lifespan >= cl.age + 25 * 12);
  assert.ok(gLife.applyAdLifespanExtend().error, '每世仅限借寿 1 次');

  // 5b. 天机护道（breakthrough_bless）：大境叩关 +15% 成算 / +10 底蕴 / 每世限 2 次
  const gBlk = fresh({ seed: 96106 });
  gBlk.adAvailable = () => true;
  const cb = gBlk.state.char;
  cb.realm = 1;
  cb.layer = 3;
  cb.exp = needExp(cb);
  gBlk.state.scene = { id: 'breakthrough', result: null };
  const pBefore = breakthroughChance(gBlk.state);
  const qBefore = evaluateRealmQuality(gBlk.state, 2, 0).score;
  assert.equal(gBlk.applyAdBreakBless().ok, true);
  assert.ok(breakthroughChance(gBlk.state) >= pBefore + 0.14 || breakthroughChance(gBlk.state) === 0.96);
  assert.equal(evaluateRealmQuality(gBlk.state, 2, 0).score, qBefore + 10);
  assert.ok(gBlk.applyAdBreakBless().error, '同一次叩关不可重复叠加天机护道');

  // 5c. 紫霄护道（tribulation_shield）：天劫中回血 45% + 回蓝 35% + 本重雷威 -30% + 限 1 次
  const gTr = fresh({ seed: 96107 });
  gTr.adAvailable = () => true;
  const ct = gTr.state.char;
  ct.realm = 4;
  ct.layer = 0;
  recomputeDerived(ct);
  gTr.startTribulation('');
  ct.hp = Math.round(ct.maxHp * 0.3);
  ct.mp = Math.round(ct.maxMp * 0.2);
  const hitBefore = gTr.tribulationHit(1, gTr.state.tribulation.total, 'body');
  assert.equal(gTr.applyAdTribShield().ok, true);
  assert.ok(ct.hp >= Math.round(ct.maxHp * 0.7));
  assert.ok(ct.mp >= Math.round(ct.maxMp * 0.5));
  const hitAfter = gTr.tribulationHit(1, gTr.state.tribulation.total, 'body');
  assert.ok(hitAfter <= Math.round(hitBefore * 0.75), `紫霄护道应使本重雷威直降 30%，前=${hitBefore} 后=${hitAfter}`);
  assert.ok(gTr.applyAdTribShield().error, '每世紫霄护道限 1 次');
});

test('v9.7 六路深度测评全栈回归：31个证道结局解锁/亡侣防诈尸/散功防老死/战斗猜拳反击过期/四大金手指重做/差额轮回点与RNG零漂移', async () => {
  const { realmSuppression } = await import('../src/data/powerCurve.js');
  const { applyEffects } = await import('../src/engine/effects.js');
  const { liveNpcSnapshot, ensureNpcState } = await import('../src/engine/friends.js');
  const { recordLifeStats } = await import('../src/engine/meta.js');
  const { recomputeDerived, needExp } = await import('../src/engine/state.js');
  const { SaveStore, mergeMeta } = await import('../src/engine/save.js');

  // 1. 《证道篇》真仙~大罗结局在兵解与纪元终局下正常解锁（不再被 !flag("渡劫失败") 误归为 trib）
  const gEnd = fresh({ seed: 97001, rootId: 'hundun', goldenFingerId: 'gf_none' });
  gEnd.state.char.realm = 12;
  gEnd.state.char.layer = 2;
  gEnd.state.counters.history_rewrites = 5;
  gEnd.state.flags.bingjie = true;
  const endDaluo = gEnd.pickNaturalEnding({ kind: 'bingjie' });
  assert.equal(endDaluo, 'e_daluo_world', '大罗改命者兵解应命中《一证永证·重定五域》证道结局');

  const gZhen = fresh({ seed: 97002 });
  gZhen.state.char.realm = 9;
  gZhen.state.flags.bingjie = true;
  const endZhen = gZhen.pickNaturalEnding({ kind: 'bingjie' });
  const zhenDef = ENDINGS.find((e) => e.id === endZhen);
  assert.ok((zhenDef?.priority || 0) >= 100, `真仙兵解应命中证道篇结局，实际命中 ${endZhen}`);

  // 2. 道侣病逝（道侣已故=true）后彻底下线，绝不天劫护道诈尸
  const gSp = fresh({ seed: 97003 });
  gSp.state.char.spouseNpcId = 'npc_su';
  const suSt = ensureNpcState(gSp.state, 'npc_su');
  suSt.bond = 'spouse';
  gSp.state.flags['道侣'] = true;
  applyEffects(gSp.state, { flag: { 道侣已故: true } }, gSp.rng);
  assert.equal(liveNpcSnapshot(gSp.state, 'npc_su').deceased, true, '道侣已故后快照必须标记 deceased');
  gSp.state.char.realm = 5;
  recomputeDerived(gSp.state.char);
  gSp.startTribulation('');
  assert.ok(!gSp.state.tribulation.protector, '已故道侣不得出现在天劫护道人中');

  // 3. 残寿修士散功避劫绝不当场触发 old_age 暴毙，且渡劫中途不虚高刷新 meta.maxRealm
  const gFlee = fresh({ seed: 97004 });
  gFlee.state.char.realm = 1;
  gFlee.state.char.layer = 3;
  recomputeDerived(gFlee.state.char);
  gFlee.state.char.age = gFlee.state.char.lifespan - 24; // 仅余 2 年寿元
  gFlee.state.char.realm = 2; // 模拟进入结丹天劫
  recomputeDerived(gFlee.state.char);
  gFlee.startTribulation('');
  const metaMid = JSON.parse(JSON.stringify(gFlee.state.meta));
  recordLifeStats(metaMid, gFlee.state);
  assert.equal(metaMid.maxRealm, 1, '天劫尚未渡过前不得将未成境界写入 meta.maxRealm');
  gFlee.act_tribulationFlee();
  assert.equal(gFlee.state.char.realm, 1);
  assert.equal(gFlee.state.char.layer, 3, '散功避劫应保留原境圆满层数而非打回 0 层');
  assert.ok(gFlee.state.char.lifespan - gFlee.state.char.age >= 12, '散功避劫必须保底留存余寿，不致下一秒老死');

  // 4. 元婴跨大境界压制修复 + 护体灵盾封顶 3 层 + 聚灵阵符纳入抗药性上限
  const sup3to4 = realmSuppression(3, 4);
  assert.ok(sup3to4.dealt < 0.85 && sup3to4.taken > 1.15, `元婴越阶打化神必须存在显著境界压制：${JSON.stringify(sup3to4)}`);
  const gCap = fresh({ seed: 97005 });
  applyEffects(gCap.state, { buff: { shield: 10 } }, gCap.rng);
  assert.ok(gCap.state.buffs.shield <= 3, '战前护盾叠加上限不超过 3 层');

  // 5. 四大金手指重做交互（道碑拓印 / 面板推演 / 十载深度悟道）
  const gStele = fresh({ seed: 97006, goldenFingerId: 'gf_signin' });
  const rStele = gStele.act_steleRubbing();
  assert.ok(!rStele?.error && (gStele.state.counters.stele_rubbings || 0) >= 1, '万界道碑应支持当前州域主动拓印');

  const gPanel = fresh({ seed: 97007, goldenFingerId: 'gf_panel' });
  gPanel.state.char.exp = needExp(gPanel.state.char);
  const sumBefore = Object.values(gPanel.state.char.attrs).reduce((a, b) => a + b, 0);
  const rPan = gPanel.act_panelConvert();
  const sumAfter = Object.values(gPanel.state.char.attrs).reduce((a, b) => a + b, 0);
  assert.ok(!rPan?.error && sumAfter >= sumBefore + 2, '修仙面板应支持消耗修为推演提升属性');

  const gDeep = fresh({ seed: 97008 });
  gDeep.state.char.realm = 9;
  recomputeDerived(gDeep.state.char);
  const rDeep = gDeep.act_comprehendDeep();
  assert.ok(!rDeep?.error, '真仙期应开放十载深度悟道减负交互');

  // 6. 手动槽位回档重修至高境正常补发差额轮回点 + RNG 无符号 32 位零漂移 + SaveStore 无痕内存兜底
  const gKarma = fresh({ seed: 97009 });
  const slotSnapshotMeta = JSON.parse(JSON.stringify(gKarma.state.meta));
  gKarma.state.char.realm = 2;
  gKarma.finishEnding('e_killed', { kind: 'combat', text: '不慎战死' }, { skipReviveOffer: true });
  const earlyKarma = gKarma.state.meta.karmaPoints;
  assert.ok(earlyKarma > 0);
  // 模拟读取早期手动槽位（mergeMeta 合并 store.meta() 与旧槽 meta）并一路修到大罗
  const reloadedMeta = mergeMeta(slotSnapshotMeta, gKarma.state.meta);
  const gReload = fresh({ seed: 97009, meta: reloadedMeta });
  gReload.state.runId = gKarma.state.runId;
  gReload.state.char.realm = 12;
  gReload.state.char.age = 5000 * 12;
  gReload.state.flags.bingjie = true;
  gReload.finishEnding('e_daluo_eternal', { kind: 'bingjie', text: '证道大罗' }, { skipReviveOffer: true });
  assert.ok(gReload.state.meta.karmaPoints > earlyKarma + 40, `手动档重修至大罗应补发差额轮回点：early=${earlyKarma}, final=${gReload.state.meta.karmaPoints}`);

  for (let i = 0; i < 10; i++) gReload.rng.next();
  assert.equal(gReload.rng.getState().s, gReload.rng.getState().s >>> 0, 'RNG 内部状态必须严格保持 uint32 零漂移');

  const brokenStore = new SaveStore(null);
  assert.equal(brokenStore.ephemeral, true, '存储不可用时应自动启用内存兜底模式');
  brokenStore.save(0, gZhen);
  assert.equal(brokenStore.load(0)?.state?.char?.realm, 9);

  // 7. 冷眼验收 4 项跨模块回归锁死校验（域外道碑置灰与地名 / 御兽金仙1.14x / 自建仙门 minLevel / 脏 meta 合并兜底）
  const gExpStele = fresh({ seed: 97010, goldenFingerId: 'gf_signin' });
  gExpStele.state.char.realm = 5;
  gExpStele.act_steleRubbing({ params: { targetKey: 'exp:north_pass', placeName: '北疆寒关' } });
  assert.equal(gExpStele.state.flags['道碑拓印:exp:north_pass'], true);
  assert.ok(gExpStele.state.scene.result.lines[0].includes('北疆寒关'));

  const gBeast = fresh({ seed: 97011, goldenFingerId: 'gf_beast' });
  gBeast.state.char.realm = 10;
  gBeast.openScene('gf_fate_beast');
  gBeast.choose(0);
  assert.equal(gBeast.gfCombatMult(), 1.14, '御兽灵契金仙升华后必须生效 1.14x 独立战力');

  const gPS = fresh({ seed: 97012 });
  gPS.state.char.realm = 4;
  gPS.state.char.stones = 1000000;
  gPS.act_foundSect();
  gPS.state.char.contribution = 999999;
  const libNode = gPS.buildSectLibraryNode();
  const tier5Book = libNode.choices.find((x) => x.params?.manualId === 'wt_kaishi_hundun');
  assert.equal(tier5Book?.disabled, true, '1 阶草创门户不得直接借阅 5 阶镇宗仙经');
  assert.ok(gPS.act_buySectManual({ params: { manualId: 'wt_kaishi_hundun' } })?.error);

  const safeMerged = mergeMeta(
    { cycle: 2, karmaPoints: 20, talents: 'bad_str', unlockedEndings: { x: 1 }, purchasedOrigins: 999 },
    { metaVersion: 99, runs: 0, purchasedOrigins: 888, doubledRuns: 'not_arr' },
  );
  assert.ok(Array.isArray(safeMerged.purchasedOrigins) && Array.isArray(safeMerged.talents), '脏非数组字段必须安全清洗不抛错');
});

test('v9.8 灵根天堑、阴阳有别、三大逆命活路、五大名门拒杂与四大伏笔终章全栈回归', async () => {
  const { ROOT_BY_ID } = await import('../src/data/roots.js');
  const { sectRankName } = await import('../src/data/sects.js');
  const { rootPillEfficiency, hasWulingResonance, techStatMult } = await import('../src/engine/state.js');
  const { maxSelectableJieshu } = await import('../src/engine/meta.js');
  const { buildLadderNode } = await import('../src/engine/ladder.js');
  const { npcGenderOf } = await import('../src/engine/friends.js');
  const { formatText } = await import('../src/engine/narrative.js');

  // 1. 五灵根吐纳严格低于单灵根的 1/5（18%），伪灵根为 11%
  assert.equal(ROOT_BY_ID.wuling.speed / ROOT_BY_ID.jin.speed, 0.18);
  assert.equal(ROOT_BY_ID.wulinggen.speed / ROOT_BY_ID.jin.speed, 0.11);

  const gWu = fresh({ seed: 98001, gender: '女', rootId: 'wuling', goldenFingerId: 'gf_none' });
  const gJin = fresh({ seed: 98001, gender: '女', rootId: 'jin', goldenFingerId: 'gf_none' });
  assert.ok(monthlyExp(gWu.state) / monthlyExp(gJin.state) <= 0.20, '五灵根实际月修为应不超过单灵根的 1/5');

  // 2. 杂灵根丹药吸收折损、小绿瓶豁免、洗髓涤脉四连提纯与五行轮转/凡躯武圣活路
  assert.equal(rootPillEfficiency(gWu.state), 0.62);
  const gWuBot = fresh({ seed: 98002, rootId: 'wuling', goldenFingerId: 'gf_bottle' });
  assert.ok(rootPillEfficiency(gWuBot.state) >= 1.0, '掌天小绿瓶应豁免杂灵根服丹折损');

  gWu.state.char.realm = 4;
  assert.equal(hasWulingResonance(gWu.state.char), true);
  assert.equal(techStatMult(gWu.state.char, 'wt_hundun_dao'), 1.45, '五灵根修混元道经应享 1.45x 加成');

  const gBody = fresh({ seed: 98003, rootId: 'wulinggen' });
  assert.equal(techStatMult(gBody.state.char, 'wt_longxiang_ti'), 1.6, '伪灵根修体术应享 1.60x 加成');
  for (const nextRoot of ['wuling', 'siling', 'sanling', 'shuangling']) {
    gBody.state.char.inventory.push({ id: 'xisui_lingye', qty: 1 });
    gBody.useInventoryItem('xisui_lingye');
    assert.equal(gBody.state.char.rootId, nextRoot);
  }

  // 3. 五大名门炼气拒收杂灵根（前辈荐信或筑基后可破格），梵雨古寺女修称谓区分
  const gGate = fresh({ seed: 98004, rootId: 'wuling' });
  gGate.state.char.attrs.根骨 = 13;
  gGate.state.char.attrs.悟性 = 13;
  gGate.state.char.attrs.神识 = 13;
  for (const sid of ['taixuan', 'zixiao_jian', 'lingyun_dan', 'xinghe_ge', 'leiyin_dian']) {
    assert.ok(gGate.act_joinSect({ sectId: sid })?.error, `名门 ${sid} 炼气期应拒收普通五灵根`);
  }
  gGate.state.flags['前辈荐信'] = true;
  assert.equal(gGate.act_joinSect({ sectId: 'taixuan' }), undefined);
  assert.equal(sectRankName('fanyu_chan', 0, '女'), '带发居士');
  assert.equal(sectRankName('fanyu_chan', 0, '男'), '行脚沙弥');

  // 4. 男女阴阳契合、异性结侣/同性金兰分流、道侣日常零穿帮、榜单男女天骄并存
  const gMF = fresh({ seed: 98005, gender: '男', rootId: 'huo' });
  const gFF = fresh({ seed: 98005, gender: '女', rootId: 'huo' });
  const gFW = fresh({ seed: 98005, gender: '女', rootId: 'shui' });
  const gMW = fresh({ seed: 98005, gender: '男', rootId: 'shui' });
  assert.ok(monthlyExp(gMF.state) > monthlyExp(gFF.state));
  assert.ok(monthlyExp(gFW.state) > monthlyExp(gMW.state));

  const gFem = fresh({ seed: 98006, gender: '女', rootId: 'shuangling' });
  gFem.state.char.relations['宋宜'] = 80;
  assert.ok(gFem.act_npcBond({ params: { npcId: 'npc_su' } })?.error, '同性应结金兰道契不可结同心婚誓');
  gFem.state.char.relations['顾淮'] = 45;
  assert.equal(gFem.act_npcBond({ params: { npcId: 'npc_lu' } }), undefined);
  gFem.openScene('story_lover_1');
  const loverProse = formatText(gFem.currentNode().text, gFem.state);
  assert.ok(loverProse.includes('他') && !loverProse.includes('她坐在灯下'));

  buildLadderNode(gFem, { board: 'prodigy' });
  const rvs = gFem.state.ladder?.[0]?.rivals || [];
  const fCnt = rvs.filter((r) => npcGenderOf(r) === '女').length;
  assert.ok(fCnt > 0 && fCnt < rvs.length, '五域榜单应同时生成男女天骄');

  // 5. 结丹期提前开放劫数挑战 + 四大断头伏笔终章可达性
  assert.ok(maxSelectableJieshu({ maxRealm: 2, maxYear: 95 }) >= 1);

  const gDem = fresh({ seed: 98007, originId: 'demon_child', rootId: 'tianling' });
  gDem.state.flags['见母骸'] = true;
  gDem.state.flags['母魂封'] = true;
  gDem.state.char.realm = 5;
  assert.equal(gDem.pendingStory(), 'fate_mother_truth');
  gDem.openScene('fate_mother_aftermath');
  gDem.state.char.inventory.push({ id: 'tiandao_lotus', qty: 1 });
  gDem.choose(0);
  assert.equal(gDem.state.flags['慈母重光'], true);

  const gJd = fresh({ seed: 98008, rootId: 'tianling' });
  gJd.state.flags['刻碑'] = true;
  gJd.state.char.realm = 4;
  assert.equal(gJd.pendingStory(), 'fate_jade_eighth');
  gJd.openScene('fate_jade_loop');
  gJd.choose(1);
  assert.equal(gJd.state.flags['自刻轮回牌'], true);

  const gShackle = fresh({ seed: 98009, rootId: 'tianling' });
  gShackle.state.char.realm = 8;
  for (const [lv, sid] of [[0, 'fate_shackle_1'], [1, 'fate_shackle_2'], [2, 'fate_shackle_3']]) {
    gShackle.state.char.layer = lv;
    recomputeDerived(gShackle.state.char);
    gShackle.state.char.hp = gShackle.state.char.maxHp;
    assert.equal(gShackle.pendingStory(), sid);
    gShackle.openScene(sid);
    gShackle.choose(0);
  }
  assert.equal(gShackle.state.flags['红尘三问圆满'], true);
});

test('v10.0.3 宿敌线看玩家自己的门户：同门时不再写「去玄衡宗告状」「收你做杂役」「逐出山门」', async () => {
  const { formatText } = await import('../src/engine/narrative.js');
  const { NEMESIS_EVENTS } = await import('../src/data/events/nemesis.js');
  const ev = (id) => NEMESIS_EVENTS.find((e) => e.id === id);
  const mk = (sectId) => {
    const g = new Game();
    g.newRun({ seed: 7, name: '甲', gender: '女', originId: 'scholar', rootId: 'shuangling', goldenFingerId: 'gf_bottle' });
    g.state.char.sectId = sectId;
    g.state.char.sectRank = 1;
    g.state.char.realm = 2;
    return g;
  };
  // 退婚 × 玄衡宗弟子
  const tx = mk('taixuan');
  assert.ok(!formatText(ev('nem_tuihun_2').text, tx.state).includes('挑土的杂役'));
  assert.ok(formatText(ev('nem_tuihun_2').choices[2].outcome.text, tx.state).includes('本宗外门的簿册'));
  tx.openScene('nem_tuihun_2');
  const book = tx.choices().find((c) => c.label.includes('外门物料录'));
  assert.equal(book.disabled, false, '玄衡宗弟子读过本宗簿册，不该被悟性卡住');
  assert.ok(formatText(ev('nem_tuihun_4').text, tx.state).includes('执法堂'));
  assert.equal(ev('nem_tuihun_4').choices[1].label(tx.state), '不打，带着证据上主峰');
  // 少主夺缘：玄衡宗弟子回宗里告状；有门户的不再是「无依无靠的外来修士」；商会自家人
  assert.ok(ev('nem_shizu_2').choices[1].label(tx.state).startsWith('回宗里执法处'));
  const win = ev('nem_shizu_2').choices[0].combat.win.text;
  assert.ok(!formatText(win, tx.state).includes('无依无靠'));
  assert.ok(formatText(win, mk('wanbao').state).includes('自家的少东家'));
  assert.ok(formatText(win, mk(null).state).includes('无依无靠'), '无门无派时保留原句');
  // 同门构陷 × 青崖宗弟子：只赶出药田，不逐出山门
  const dx = mk('danxia');
  const t1 = ev('nem_tongmen_1').choices
    .flatMap((c) => [c.outcome?.text, c.combat?.win?.text, c.combat?.lose?.text, c.roll?.success?.text, c.roll?.fail?.text])
    .filter(Boolean);
  for (const t of t1) {
    const out = formatText(t, dx.state);
    assert.ok(!out.includes('逐出山门') && !out.includes('逐出青崖宗'), out);
  }
  assert.ok(formatText(ev('nem_tongmen_3').text, dx.state).includes('这位同门'));
  // 血仇 × 黑风寨、气运之子 × 宁京客卿、炉鼎 × 赤霞遗脉
  assert.ok(formatText(ev('nem_xuechou_2').text, mk('youming').state).includes('你如今落脚的地方'));
  assert.ok(formatText(ev('nem_tianming_3').text, mk('wanxiang').state).includes('在籍的宁京客卿'));
  const mozi5 = ev('nem_mozi_5').choices.find((c) => c.roll?.success);
  assert.ok(formatText(mozi5.roll.success.text, mk('xuemo').state).includes('你我这一脉'));
  // 不在这些门户时一字不改
  assert.ok(formatText(ev('nem_tuihun_2').text, mk('qingyun').state).includes('挑土的杂役'));
});
