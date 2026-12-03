import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine/game.js';
import { recomputeDerived, sectTechMult, techStatMult, gainLawExp } from '../src/engine/state.js';
import { worldYear } from '../src/engine/history.js';
import { lawTideMult, tideStatusLine } from '../src/engine/tides.js';
import { hongchenLevel, pickInvite, INVITE_GAP } from '../src/engine/invites.js';
import { NPCS } from '../src/data/npcs.js';
import { WORLD_TECH_BY_ID } from '../src/data/techniques.js';

const pick = (g, re) => {
  const x = g.choices().find((ch) => re.test(ch.label) && !ch.disabled);
  assert.ok(x, `找不到选项 ${re}：${g.choices().map((ch) => ch.label).join('/')}`);
  g.choose(x.index);
};

/** 第一纪元第 year 年、境界 realm 的新规矩角色，停在主界。 */
function lateGame({ year = 5000, realm = 9, pace = true, seed = 31 } = {}) {
  const g = new Game();
  g.newRun({ seed, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  const s = g.state;
  const c = s.char;
  s.flags.__paceV981 = pace;
  c.realm = realm; c.layer = 0;
  c.age = 192 + (year - 1) * 12;
  c.bonusLifespan = (c.bonusLifespan || 0) + 12 * 80000;
  recomputeDerived(c);
  c.hp = c.maxHp;
  c.stones = 1e9;
  // 之前的大事一律当作已经过去，只看往后
  s.history = {};
  for (const ev of g.registry.values()) {
    if (ev.history?.key && ev.history.window[1] < year) s.history[ev.history.key] = { outcome: 'baseline', year: ev.history.window[1], source: '风闻' };
  }
  s.counters.e1_tides = 99;
  s.calamity = { at: c.age + 12 * 5000, lead: 120, type: null, done: {} };
  s.scene = { id: 'hub', result: null };
  g.pendingStory = () => null; // 剧情插播另有测试，这里只看来信
  return g;
}
function hubTick(g) {
  g.state.scene = { id: 'hub', result: null };
  g.afterAction();
}

test('v9.11 故人传功：玄品要筑基、地品结丹、天品元婴、仙品炼虚', () => {
  const g = lateGame({ year: 50, realm: 0, pace: true });
  const c = g.state.char;
  const need = { 玄: 1, 地: 2, 天: 3, 仙: 5 };
  let checked = 0;
  for (const npc of NPCS) {
    const t = WORLD_TECH_BY_ID[npc.teachTechId];
    if (!t || !need[t.grade]) continue;
    c.relations[npc.relationKey || npc.id] = 100;
    for (const [realm, ok] of [[need[t.grade] - 1, false], [need[t.grade], true]]) {
      c.realm = realm; recomputeDerived(c);
      g.act_openNpc({ params: { npcId: npc.id } });
      const ch = g.choices().find((x) => x.label.includes('求教独门功法'));
      if (!ch) continue; // 有的故人要先结识、或别的条件，这里只管境界门槛
      assert.equal(!ch.disabled, ok, `${npc.id} ${t.grade}品 境界 ${realm}`);
      checked++;
    }
  }
  assert.ok(checked >= 12, `只核对了 ${checked} 处`);
});

test('v9.11 本门功法加成随职阶：外门 +20%，每阶 +6%，太上长老 +50%', () => {
  const g = lateGame({ year: 50, realm: 3 });
  const c = g.state.char;
  c.sectId = 'taixuan';
  c.techniques = [{ id: 'tx_lib_1', name: '《青锋养剑诀》', speed: 0.08, atk: 0.1, def: 0.02, sectId: 'taixuan', grade: '黄' }];
  for (const [rank, m] of [[0, 1.2], [1, 1.26], [3, 1.38], [5, 1.5]]) {
    c.sectRank = rank;
    assert.equal(sectTechMult(c), m);
    assert.equal(techStatMult(c, 'tx_lib_1'), m);
  }
  c.sectId = 'qingyun';
  assert.equal(techStatMult(c, 'tx_lib_1'), 1, '离了本门不加');
  c.sectId = 'player_sect'; c.sectRank = 5; c.playerSectLevel = 1;
  assert.equal(sectTechMult(c), 1.2, '自创宗门按门户等级');
  c.playerSectLevel = 7;
  assert.equal(sectTechMult(c), 1.5);
  c.sectId = 'sanxiu'; c.sectRank = 5;
  assert.equal(sectTechMult(c), 1.3, '散修最多 30%');
});

test('v9.11 书肆：天品、仙品每三十年五域同一批货，天三仙二，只挑没学过的；买走不补货；下个三十年换货；没进货的买不到', () => {
  const g = lateGame({ year: 3000, realm: 9 });
  const s = g.state;
  const a = g.techShopHighStock();
  assert.equal(a.size, 5);
  assert.equal([...a].filter((id) => WORLD_TECH_BY_ID[id].grade === '天').length, 3);
  g.act_openTechShop({ params: { tier: 'high' } });
  const listed = g.currentNode().choices.filter((x) => x.action === 'buyWorldTech').map((x) => x.params.techId);
  assert.ok(listed.length <= 5 && listed.every((id) => a.has(id)), listed.join(','));
  for (const rid of ['qingniu', 'luoxia', 'yaosen', 'zhongzhou']) { s.char.regionId = rid; assert.deepEqual([...g.techShopHighStock()].sort(), [...a].sort(), '各地同一批货'); }
  const first = [...a][0];
  const r0 = g.act_buyWorldTech({ params: { techId: first, price: 1 } });
  assert.ok(!r0?.error, r0?.error);
  assert.deepEqual([...g.techShopHighStock()].sort(), [...a].sort(), '买走不补货');
  const before = [...a].sort().join();
  s.char.age += 12 * 30;
  const b = g.techShopHighStock();
  assert.notEqual([...b].sort().join(), before, '下一个三十年换货');
  assert.ok(!b.has(first), '学过的不再进货');
  const out = Object.values(WORLD_TECH_BY_ID).find((t) => (t.grade === '仙') && !b.has(t.id) && !NPCS.some((n) => n.teachTechId === t.id) && !s.char.techniques.some((x) => x.id === t.id));
  const r = g.act_buyWorldTech({ params: { techId: out.id, price: 1 } });
  assert.ok(r?.error, '没进货的不能买');
});

test('v9.11 传书相邀：化神以后才来，五十年左右一封；赴约到当地亲历其事、得法则感悟；婉拒的不再来；可以让一百年不来信', () => {
  const g = lateGame({ year: 5000, realm: 9 });
  const s = g.state;
  hubTick(g);
  assert.equal(s.scene.id, 'histInvite', `该来信，却是 ${s.scene.id}`);
  const key = s.scene.key;
  const ev = [...g.registry.values()].find((e) => e.history?.key === key);
  assert.ok(ev.history.window[0] <= worldYear(s) + 30 && ev.history.window[1] >= worldYear(s));
  const text = g.currentText();
  assert.ok(text.includes(ev.title));
  const law0 = Object.values(s.char.lawExps || {}).reduce((a, b) => a + b, 0) + Object.values(s.char.laws || {}).reduce((a, b) => a + b, 0) * 1000;
  pick(g, /^赴约/);
  assert.equal(s.scene.id, ev.id, '赴约后直接进那件事');
  assert.equal(s.history[key].source, '亲历');
  assert.ok(worldYear(s) >= ev.history.window[0] && worldYear(s) <= ev.history.window[1]);
  if (ev.history.regions?.length) assert.equal(s.char.regionId, ev.history.regions[0]);
  assert.equal(s.e1inv.count, 1);
  const law1 = Object.values(s.char.lawExps || {}).reduce((a, b) => a + b, 0) + Object.values(s.char.laws || {}).reduce((a, b) => a + b, 0) * 1000;
  assert.ok(law1 > law0, '法则感悟要涨');
  assert.ok((s.scene.preface || '').includes('之邀'));
  // 五十年内不再来信
  hubTick(g);
  assert.notEqual(s.scene.id, 'histInvite');
  // 婉拒
  s.char.age += 12 * INVITE_GAP;
  hubTick(g);
  assert.equal(s.scene.id, 'histInvite');
  const key2 = s.scene.key;
  pick(g, /婉拒/);
  assert.ok(s.e1inv.declined.includes(key2));
  s.e1inv.last = -Infinity;
  const nxt = pickInvite(s, g.registry);
  assert.ok(!nxt || nxt.history.key !== key2, '婉拒的不再来');
  // 一百年不来信
  hubTick(g);
  assert.equal(s.scene.id, 'histInvite');
  pick(g, /一百年/);
  s.char.age += 12 * 99;
  s.e1inv.last = -Infinity;
  hubTick(g);
  assert.notEqual(s.scene.id, 'histInvite');
  s.char.age += 12 * 2;
  hubTick(g);
  assert.equal(s.scene.id, 'histInvite');
});

test('v9.11 传书相邀不来的情形：化神以前、旧规矩的存档、第二纪元以后', () => {
  const low = lateGame({ year: 5000, realm: 3 });
  hubTick(low);
  assert.notEqual(low.state.scene.id, 'histInvite');
  const old = lateGame({ year: 5000, realm: 9, pace: false });
  hubTick(old);
  assert.notEqual(old.state.scene.id, 'histInvite');
  const late = lateGame({ year: 9995, realm: 9 });
  late.state.char.age = 192 + 10500 * 12;
  late.state.flags.e1d_end = 'era1_xiezuo';
  assert.equal(pickInvite(late.state, late.registry), null);
});

test('v9.11 红尘历练：赴约满 10/25/50 回各一层，每层法则感悟 +10%，主界写明', () => {
  const g = lateGame();
  const s = g.state;
  s.e1inv = { last: 0, muteUntil: 0, declined: [], count: 9 };
  assert.equal(hongchenLevel(s), 0);
  const m0 = lawTideMult(s);
  s.e1inv.count = 10;
  assert.equal(hongchenLevel(s), 1);
  assert.ok(Math.abs(lawTideMult(s) / m0 - 1.1) < 1e-9);
  s.e1inv.count = 50;
  assert.equal(hongchenLevel(s), 3);
  assert.ok(tideStatusLine(s).includes('红尘历练 3 层'));
  const before = s.char.lawExps?.sword || 0;
  s.char.mainLawId = 'sword';
  s.char.laws.sword = 0;
  gainLawExp(s, 10, 'sword');
  assert.ok((s.char.lawExps.sword || 0) + (s.char.laws.sword || 0) * 60 - before >= 13 - 1);
});

test('v9.11 存读档：停在来信画面，读回来还能赴约', async () => {
  const { SaveStore } = await import('../src/engine/save.js');
  const mem = new Map();
  const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const store = new SaveStore(storage);
  const g = lateGame();
  hubTick(g);
  assert.equal(g.state.scene.id, 'histInvite');
  const key = g.state.scene.key;
  assert.ok(store.save(0, g));
  const g2 = new Game();
  g2.setState(store.load(0).state);
  assert.equal(g2.state.scene.id, 'histInvite');
  assert.equal(g2.state.scene.key, key);
  pick(g2, /^赴约/);
  assert.equal(g2.state.history[key].source, '亲历');
  assert.equal(g2.state.e1inv.count, 1);
});

test('v9.12 赴约门槛：余寿不够、大劫等不到、封闭自守都不能去，并写明原因', () => {
  const g = lateGame();
  const s = g.state;
  hubTick(g);
  assert.equal(s.scene.id, 'histInvite');
  const go = () => g.currentNode().choices.find((x) => x.id === 'inv_go');
  assert.ok(!go().disabled);
  const life0 = s.char.lifespan;
  s.char.lifespan = s.char.age + 12 * 3;
  assert.ok(go().disabled && /余寿/.test(go().reason), go().reason);
  s.char.lifespan = life0;
  s.calamity = { at: s.char.age + 1, lead: 120, type: null, done: {} };
  assert.ok(go().disabled && /大劫/.test(go().reason), go().reason);
  assert.ok(g.act_histInvite({ params: { go: 'yes' } })?.error);
  s.calamity = { at: s.char.age + 12 * 5000, lead: 120, type: null, done: {} };
  assert.ok(!go().disabled);
});

test('v9.12 斗法：以静制动只有防守才对峙，服丹照样挨打；敌人出招冷却不占你的重击按钮', () => {
  const g = lateGame({ year: 300, realm: 3 });
  const s = g.state;
  g.startCombat({ enemy: 'cultivator', matchRealm: 'player', nonLethal: true, win: { text: 'w', effects: {} }, lose: { text: 'l', effects: {} } });
  const cb = s.combat;
  cb.intent = { kind: 'parry', label: 'x', mult: 1.2 };
  const hp0 = s.char.hp;
  g.choose(g.choices().find((x) => /防守/.test(x.label)).index);
  assert.equal(s.char.hp, hp0, '防守对峙不掉血');
  if (s.combat) {
    s.combat.intent = { kind: 'heavy', label: 'y', mult: 1.75, hidden: true };
    s.combat.eHeavyCd = 3;
    s.combat.heavyCd = 0;
    const heavy = g.currentNode().choices.find((x) => x.action === 'combatHeavy');
    assert.ok(!/调息/.test(heavy.label), '敌人的冷却不该让你的重击显示调息');
  }
});
