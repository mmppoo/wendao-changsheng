import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine/game.js';
import { recomputeDerived } from '../src/engine/state.js';
import { currentEraRec, eraRule, pickHappenings } from '../src/engine/eras.js';
import { stonesGainMult, tideStatusLine } from '../src/engine/tides.js';
import { tianjiEntries } from '../src/engine/tianji.js';
import { ERA_RULES, ERA_HAPPENINGS, HAPPENING_BY_ID } from '../src/data/history/era_happenings.js';
import { ERA_MOTIFS } from '../src/data/history/era_motifs.js';
import { evaluateRealmQuality } from '../src/engine/state.js';

/** 一个刚走到第一纪元末、新规矩的大罗角色，停在纪元落幕画面。 */
function eraEndGame(pace = true) {
  const g = new Game();
  g.newRun({ seed: 21, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  const s = g.state;
  const c = s.char;
  s.flags.__paceV981 = pace;
  c.realm = 12; c.layer = 0; recomputeDerived(c);
  c.age = 192 + 10000 * 12;
  c.bonusLifespan = (c.bonusLifespan || 0) + 12 * 60000;
  recomputeDerived(c);
  c.stones = 1e12;
  s.flags.e1d_end = 'era1_xiezuo';
  s.scene = { id: 'eraEnd', result: null };
  return g;
}
const pick = (g, re) => {
  const x = g.choices().find((ch) => re.test(ch.label) && !ch.disabled);
  assert.ok(x, `找不到选项 ${re}：${g.choices().map((ch) => ch.label).join('/')}`);
  g.choose(x.index);
};
function toEraYear(g, ey) {
  const s = g.state;
  const rec = currentEraRec(s);
  s.char.age = 192 + ((rec.no - 1) * 10000 + ey - 1) * 12;
  s.scene = { id: 'hub', result: null };
  g.afterAction();
  for (let i = 0; i < 12 && s.scene.id === 'eraTide'; i++) { pick(g, /置身事外/); s.scene = { id: 'hub', result: null }; g.afterAction(); }
}

test('v9.10 数据：每个母题都有天时；纪元大事每类至少五件，每件至少三种做法，都能找到', () => {
  for (const m of ERA_MOTIFS) assert.ok(ERA_RULES[m.id], `${m.id} 缺天时`);
  for (const [cat, list] of Object.entries(ERA_HAPPENINGS)) {
    assert.ok(list.length >= 5, `${cat} 只有 ${list.length} 件`);
    for (const h of list) {
      assert.ok(Object.keys(h.ways).length >= 3, `${h.id} 做法太少`);
      assert.ok(HAPPENING_BY_ID[h.id]?.cat === cat);
    }
  }
});

test('v9.10 新进的纪元有天时和三件大事；按时找上门，闭关越过的回主界依次补上', () => {
  const g = eraEndGame();
  const s = g.state;
  pick(g, /活下去/);
  const rec = currentEraRec(s);
  assert.equal(rec.rulesV, 1);
  assert.equal(rec.hapIds.length, 3);
  assert.ok(eraRule(s));
  assert.match(g.currentText(), /天时/);
  pick(g, /入第/);
  assert.ok(tianjiEntries(s, g.registry, 5).some((e) => e.kind === '纪元'));
  assert.match(tideStatusLine(s), /纪元天时/);
  toEraYear(g, 1999);
  assert.notEqual(s.scene.id, 'eraHap', '没到年份不该来');
  toEraYear(g, 8100);
  const titles = [];
  for (let i = 0; i < 12; i++) {
    if (s.scene.id === 'eraTide') pick(g, /置身事外/);
    else if (s.scene.id === 'eraHap') { titles.push(g.currentNode().title); pick(g, /置身事外/); }
    else break;
    s.scene = { id: 'hub', result: null };
    g.afterAction();
  }
  assert.equal(titles.length, 3, `应依次补上三件：${titles.join('/')}`);
  assert.equal(rec.haps, 3);
});

test('v9.10 纪元大事：调停花灵石、借势得灵石、远行耗十年得灵晶、动手进斗法；都给大势记分', () => {
  for (const [way, check] of [
    ['协作稳态', (s, b) => assert.ok(s.char.stones < b.stones)],
    ['垄断繁盛', (s, b) => assert.ok(s.char.stones > b.stones)],
    ['对外开拓', (s, b) => assert.ok(s.char.age - b.age >= 119)],
    ['分裂耗竭', (s) => assert.equal(s.scene.id, 'combat')],
  ]) {
    const g = eraEndGame();
    const s = g.state;
    pick(g, /活下去/);
    const rec = currentEraRec(s);
    // 换成有这种做法的事
    const id = Object.values(HAPPENING_BY_ID).find((h) => h.ways[way]).id;
    rec.hapIds[0] = id;
    pick(g, /入第/);
    toEraYear(g, 2001);
    assert.equal(s.scene.id, 'eraHap');
    const ch = g.choices().find((x) => x.id === `hap_${way}`);
    assert.ok(ch && !ch.disabled, `${way} 应可选`);
    const before = { stones: s.char.stones, age: s.char.age };
    g.choose(ch.index);
    assert.ok((rec.counts[way] || 0) >= 1, `${way} 应给大势记分`);
    assert.equal(rec.haps, 1);
    check(s, before);
  }
});

test('v9.10 旧档：9.9 时就进入的纪元、老规矩的一世，都没有天时和纪元大事', () => {
  for (const pace of [true, false]) {
    const g = eraEndGame(pace);
    const s = g.state;
    pick(g, /活下去/);
    const rec = currentEraRec(s);
    if (pace) { delete rec.rulesV; delete rec.haps; delete rec.hapIds; }
    const g2 = new Game();
    g2.setState(JSON.parse(JSON.stringify(s)));
    pick(g2, /入第/);
    const before = stonesGainMult(g2.state);
    toEraYear(g2, 5001);
    assert.equal(eraRule(g2.state), null);
    assert.notEqual(g2.state.scene.id, 'eraHap');
    assert.equal(before, 1);
  }
});

test('v9.10 同一世连着几个纪元，大事先不重样', () => {
  const used = [];
  for (const [no, m, mi] of [[2, 'M01', null], [3, 'M02', null], [4, 'M05', 'M23']]) {
    const ids = pickHappenings(7, { no, motif: m, minor: mi }, used);
    for (const id of ids) assert.ok(!used.includes(id), `第 ${no} 纪元重复了 ${id}`);
    used.push(...ids);
  }
});

test('v9.10 天道筑基的提示点名筑基丹和去哪买', () => {
  const g = new Game();
  g.newRun({ seed: 5, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  g.state.flags.__paceV981 = true;
  const ev = evaluateRealmQuality(g.state, 1, 0);
  assert.match(ev.topNeed, /筑基丹（临河城、青崖谷集市有卖）/);
});
