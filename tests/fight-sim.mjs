/**
 * 斗法平衡机器人：十道主修互相打，看胜率、回合数、以弱胜强、跨境压制。
 * 用法：node tests/fight-sim.mjs [n]
 */
import { buildFighter, fight, winRate, ringCounter } from '../src/engine/xianFight.js';
import { LAWS } from '../src/data/realms.js';

export const IDS = LAWS.map((l) => l.id);
export function spec(main, subs, { level = 5, lv = 5, mainLv = null, mult = 1, pills = 1, name = null } = {}) {
  const laws = Object.fromEntries(IDS.map((id) => [id, lv]));
  if (mainLv != null) laws[main] = mainLv;
  return { name: name || main, level, laws, main, subs, mult, pills };
}
/** 给某道主修挑两道辅修（按种子，排除自己）。 */
export function subsFor(main, k) {
  const others = IDS.filter((id) => id !== main);
  const a = others[(k * 7 + 3) % others.length];
  const b = others[(k * 5 + 1) % others.length] === a ? others[(k * 5 + 2) % others.length] : others[(k * 5 + 1) % others.length];
  return [a, b];
}

/** 十道主修循环赛：每道和其它九道各打 n 场（每场两边各随机一组辅修）。 */
export function roundRobin({ n = 40, level = 5, lv = 5, mainLv = null } = {}) {
  const res = {};
  let rounds = 0; let time = 0; let games = 0;
  for (const a of IDS) {
    let w = 0; let t = 0;
    for (const b of IDS) {
      if (a === b) continue;
      for (let k = 0; k < n; k++) {
        const r = fight(buildFighter(spec(a, subsFor(a, k), { level, lv, mainLv })), buildFighter(spec(b, subsFor(b, k + 3), { level, lv, mainLv })), `rr|${a}|${b}|${k}`, { keepLog: false });
        // 先后手各一半
        const r2 = fight(buildFighter(spec(b, subsFor(b, k + 3), { level, lv, mainLv })), buildFighter(spec(a, subsFor(a, k), { level, lv, mainLv })), `rr2|${a}|${b}|${k}`, { keepLog: false });
        w += (r.win ? 1 : 0) + (r2.win ? 0 : 1); t += 2;
        rounds += r.rounds + r2.rounds; games += 2;
        time += (r.reason === 'time' ? 1 : 0) + (r2.reason === 'time' ? 1 : 0);
      }
    }
    res[a] = w / t;
  }
  return { rates: res, rounds: rounds / games, timeRate: time / games };
}

/** 以弱胜强：克制方战力低 10%（气血、道攻、护体各 ×0.9），对没被针对的一方。 */
export function underdog({ n = 60, level = 5, mult = 0.9 } = {}) {
  const out = [];
  for (const b of IDS) {
    const counters = IDS.filter((a) => ringCounter(a, b) === 1);
    for (const a of counters) {
      // 克制方再挑一个也克对方的辅修（没有就随便）
      const subA = subsFor(a, 1);
      const r = winRate(spec(a, subA, { level, mult }), spec(b, subsFor(b, 2), { level }), n, `ud|${a}|${b}`);
      out.push({ a, b, rate: r.rate });
    }
  }
  return out;
}

/** 跨境：同配置，低一个大境打高一个大境。 */
export function crossRealm({ n = 60 } = {}) {
  const out = [];
  for (const m of IDS) {
    const r = winRate(spec(m, subsFor(m, 1), { level: 4 }), spec(m, subsFor(m, 1), { level: 5 }), n, `cr|${m}`);
    out.push({ m, rate: r.rate });
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const n = Number(process.argv[2]) || 30;
  const names = Object.fromEntries(LAWS.map((l) => [l.id, l.name]));
  const rr = roundRobin({ n });
  console.log('十道主修胜率（圆满 5 重）：', Object.entries(rr.rates).map(([k, v]) => `${names[k]} ${(v * 100).toFixed(1)}%`).join('，'));
  console.log(`平均回合 ${rr.rounds.toFixed(1)}，打满 20 回合 ${(rr.timeRate * 100).toFixed(1)}%`);
  const rr6 = roundRobin({ n: Math.ceil(n / 2), mainLv: 7 });
  console.log('十道主修胜率（主修合道 7 重）：', Object.entries(rr6.rates).map(([k, v]) => `${names[k]} ${(v * 100).toFixed(1)}%`).join('，'));
  console.log(`平均回合 ${rr6.rounds.toFixed(1)}，打满 20 回合 ${(rr6.timeRate * 100).toFixed(1)}%`);
  const ud = underdog({ n: 60 });
  console.log('以弱胜强（克制方战力低 10%）：', ud.map((x) => `${names[x.a]}→${names[x.b]} ${(x.rate * 100).toFixed(0)}%`).join('，'));
  const re = ringEqual({ n: 60 });
  console.log('克制同战力：', re.map((x) => `${names[x.a]}→${names[x.b]} ${(x.rate * 100).toFixed(0)}%`).join('，'));
  const cr = crossRealm({ n: 60 });
  console.log('低一大境同配置胜率：', cr.map((x) => `${names[x.m]} ${(x.rate * 100).toFixed(0)}%`).join('，'));
  const ex = fight(buildFighter(spec('sword', ['space', 'thunder'], { name: '青玄子' })), buildFighter(spec('array', ['pill', 'karma'], { name: '玄武真君' })), 'demo');
  console.log('\n示例战报：'); for (const l of ex.log.slice(0, 40)) console.log(`第${l.r}回合 ${l.text}（${l.a} / ${l.b}${l.bs ? ` 盾${l.bs}` : ''}）`);
}

/** 克制方同战力的胜率（双环九组）。 */
export function ringEqual({ n = 60, level = 5 } = {}) {
  const out = [];
  for (const b of IDS) for (const a of IDS.filter((q) => ringCounter(q, b) === 1)) out.push({ a, b, rate: winRate(spec(a, subsFor(a, 1), { level }), spec(b, subsFor(b, 2), { level }), n, `re|${a}|${b}`).rate });
  return out;
}
