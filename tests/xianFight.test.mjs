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

test('众仙分流派：攻伐道攻高、坚守气血护体高，五个流派互打胜率接近', async () => {
  const X = await import('../src/engine/xian.js');
  const { NPC_ARCHES } = await import('../src/data/xianSkills.js');
  const g = buildFighter(X.levelSpec(5, { arch: 'gong', seed: 'x' }));
  const s = buildFighter(X.levelSpec(5, { arch: 'shou', seed: 'x' }));
  assert.ok(g.atk > s.atk * 1.3 && s.def > g.def * 1.2 && s.maxHp > g.maxHp * 1.2);
  assert.equal(g.archName, '攻伐');
  const ids = NPC_ARCHES.map((a) => a.id);
  for (const a of ids) {
    let w = 0; let t = 0;
    for (const b of ids) {
      if (a === b) continue;
      for (let k = 0; k < 16; k++) {
        const A = buildFighter(X.levelSpec(5, { arch: a, seed: `a${k}` }));
        const B = buildFighter(X.levelSpec(5, { arch: b, seed: `b${k}` }));
        w += fight(A, B, `t|${a}|${b}|${k}`, { keepLog: false }).win ? 1 : 0;
        w += fight(B, A, `t2|${a}|${b}|${k}`, { keepLog: false }).win ? 0 : 1;
        t += 2;
      }
    }
    assert.ok(w / t > 0.38 && w / t < 0.64, `${a} ${w / t}`);
  }
  // 神庭众仙带流派
  const x = X.createXian({ now: Date.now(), name: '测' });
  const kinds = new Set(Array.from({ length: 30 }, (_, i) => X.npcOf(x, `6:${i}`).archName));
  assert.ok(kinds.size >= 4, [...kinds].join(','));
});

test('战报回放：只记录不改结果，最后一帧气血和结算一致，回合打满按气血判', () => {
  const a = spec('star', ['thunder', 'space'], { mainLv: 7 });
  const b = spec('array', ['pill', 'time'], { mainLv: 6 });
  for (let i = 0; i < 20; i++) {
    const fa = buildFighter(a); const fb = buildFighter(b);
    const withLog = fight(fa, fb, `pl|${i}`);
    const noLog = fight(fa, fb, `pl|${i}`, { keepLog: false });
    assert.equal(withLog.win, noLog.win);
    assert.deepEqual(withLog.stats, noLog.stats);
    assert.equal(noLog.play, undefined);
    const fr = withLog.play.frames;
    assert.equal(fr.length, withLog.actions + 1);
    const last = fr[fr.length - 1];
    assert.ok(Math.abs(last.a - withLog.stats.A.hp * 100) < 0.1);
    assert.ok(Math.abs(last.b - withLog.stats.B.hp * 100) < 0.1);
    assert.ok(fr.slice(1).every((f) => f.who === 'A' || f.who === 'B'));
    assert.equal(fr.flatMap((f) => f.t).length, withLog.log.length);
  }
  const t = fight(buildFighter(a), buildFighter(b), 'pl|time', { maxRounds: 2 });
  assert.equal(t.reason, 'time');
  assert.equal(t.play.reason, 'time');
  assert.ok(t.log.some((l) => l.who && l.text.startsWith('2 回合未分胜负')));
});

test('修补：回合数不再多报一回合（双方各一手算一回合，打满 N 回合就报 N）', () => {
  const laws = Object.fromEntries(IDS.map((k) => [k, 5]));
  const a = { name: '甲', level: 5, laws, main: 'array', subs: ['pill'], mech: { regen: 0.05 } };
  const b = { ...a, name: '乙' };
  for (const n of [2, 10, 20]) {
    const r = fight(buildFighter(a), buildFighter(b), `rd|${n}`, { maxRounds: n });
    assert.equal(r.reason, 'time');
    assert.equal(r.rounds, n, `打满 ${n} 回合报成了 ${r.rounds}`);
    assert.ok(r.log.every((l) => l.r <= n) && r.play.frames.every((f) => f.r <= n), '战报和回放里也没有第 N+1 回合');
    assert.equal(r.play.frames.filter((f) => f.who && f.r === 1).length, 2, '第 1 回合双方各出一手');
  }
});
