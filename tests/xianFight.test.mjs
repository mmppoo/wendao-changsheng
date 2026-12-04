import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFighter, fight, ringCounter } from '../src/engine/xianFight.js';
import { roundRobin, ringEqual, crossRealm, spec, IDS } from './fight-sim.mjs';

test('斗法确定：同一对快照 + 同一个种子，战报一模一样', () => {
  const a = buildFighter(spec('sword', ['space', 'thunder']));
  const b = buildFighter(spec('array', ['pill', 'karma']));
  const r1 = fight(a, b, 'same');
  const r2 = fight(a, b, 'same');
  assert.deepEqual(r1, r2);
  assert.ok(r1.log.length > 5);
  assert.ok(r1.rounds >= 1 && r1.rounds <= 21);
});

test('神通按法则重数解锁：1 重一门、3 重两门、5 重被动；入道、合道只看主修', () => {
  const base = { level: 3, main: 'sword', subs: ['pill', 'array'] };
  const f0 = buildFighter({ ...base, laws: { sword: 2, pill: 0, array: 0 } });
  assert.deepEqual(f0.order, ['sword_1']);
  const f1 = buildFighter({ ...base, laws: { sword: 5, pill: 3, array: 1 } });
  assert.equal(f1.order.length, 3);
  assert.ok(f1.passives.includes('sword_p'));
  assert.equal(f1.ru, false);
  const f2 = buildFighter({ ...base, laws: { sword: 7, pill: 7, array: 5 } });
  assert.ok(f2.ru && f2.he);
});

test('双环克制：雷→血→丹→剑→阵→雷、空间→光阴→星辰→因果→空间，混沌不入环，有形无形不互克', () => {
  assert.equal(ringCounter('thunder', 'blood'), 1);
  assert.equal(ringCounter('array', 'thunder'), 1);
  assert.equal(ringCounter('karma', 'space'), 1);
  assert.equal(ringCounter('blood', 'thunder'), -1);
  assert.equal(ringCounter('chaos', 'sword'), 0);
  assert.equal(ringCounter('sword', 'time'), 0);
});

test('入道质变、合道领域会在战斗里出现', () => {
  const sw = buildFighter(spec('sword', ['thunder', 'space'], { mainLv: 7 }));
  const ar = buildFighter(spec('array', ['pill', 'karma'], { mainLv: 7 }));
  const r = fight(sw, ar, 'domain');
  const text = r.log.map((l) => l.text).join('\n');
  assert.match(text, /展开万剑归宗域/);
  assert.match(text, /展开混元两仪阵/);
});

test('机器人：十道主修总胜率接近、克制占便宜、低一大境难赢、回合数合适', () => {
  const rr = roundRobin({ n: 8 });
  for (const id of IDS) assert.ok(rr.rates[id] > 0.38 && rr.rates[id] < 0.62, `${id} ${rr.rates[id]}`);
  assert.ok(rr.rounds > 6.5 && rr.rounds < 12.5, `回合 ${rr.rounds}`);
  assert.ok(rr.timeRate < 0.05);
  const re = ringEqual({ n: 24 });
  const avg = re.reduce((a, b) => a + b.rate, 0) / re.length;
  assert.ok(avg > 0.65 && avg < 0.92, `克制同战力 ${avg}`);
  const cr = crossRealm({ n: 24 });
  const c = cr.reduce((a, b) => a + b.rate, 0) / cr.length;
  assert.ok(c < 0.3, `低一大境 ${c}`);
});
