/**
 * 仙界篇节奏模拟：三种玩家（每天上线做满 / 隔天上线 / 一周一次）从准圣修到无极圆满要多少天。
 * 用法：node tests/xian-sim.mjs
 */
import * as X from '../src/engine/xian.js';
import { craftSession, adventureSession } from './xian-bots.mjs';

const MAX_LAYER = X.XIAN_REALMS.length * 4 - 1;

function pickMainLaw(x) {
  const g = X.XIAN_REALMS[x.realm].gate || {};
  const L = x.laws;
  const ids = Object.keys(L);
  const needFull = (g.fullLaws || 0) > X.fullLawCount(x);
  const needRu = (g.ruLaws || 0) > X.ruLawCount(x);
  // 看下一个要法则的门槛
  const nextFull = X.XIAN_REALMS.slice(x.realm).find((r) => r.gate?.fullLaws > X.fullLawCount(x));
  const nextRu = X.XIAN_REALMS.slice(x.realm).find((r) => r.gate?.ruLaws > X.ruLawCount(x));
  if (needFull || (!needRu && nextFull && (!nextRu || X.XIAN_REALMS.indexOf(nextFull) <= X.XIAN_REALMS.indexOf(nextRu)))) {
    const c = ids.filter((id) => L[id] < X.LAW_FULL).sort((a, b) => L[b] - L[a])[0];
    if (c) return c;
  }
  const r = ids.filter((id) => L[id] >= X.LAW_FULL && L[id] < X.LAW_HE).sort((a, b) => L[b] - L[a])[0];
  return r || ids.find((id) => L[id] < X.LAW_HE) || ids[0];
}

export function simulate({ every = 1, label = '', maxDays = 900, office = 'pantao', lifeScore = 80, seed = 12345, idle = false, craft = true, startLaws = { sword: 5, thunder: 5, time: 5, space: 5, chaos: 5, star: 2, array: 1 } } = {}) {
  const t0 = new Date(2026, 11, 5, 20, 0, 0).getTime();
  const x = X.createXian({ now: t0, name: '测试', laws: startLaws, seed });
  x.office = office;
  const reach = {};
  const trace = [];
  let day = 0;
  for (day = 0; day < maxDays; day++) {
    if (day % every !== 0) continue;
    const now = t0 + day * X.DAY + (day ? 0 : 1);
    X.tick(x, now);
    x.mainLaw = pickMainLaw(x);
    X.claimTianshi(x, now);
    if (idle) { while (X.canBreak(x)) { if (!X.breakthrough(x, now).ok) break; } const n = X.XIAN_REALMS[x.realm].name; if (reach[n] == null) reach[n] = day; if (x.realm * 4 + x.layer >= MAX_LAYER) { reach['无极圆满'] = day; break; } continue; }
    X.claimSalary(x, now);
    while (x.pills > 0) X.takePill(x, now);
    X.checkinBonus(x, now);
    for (let i = 0; i < 3; i++) X.doChore(x, now);
    for (let i = 0; i < 3; i++) { x.mainLaw = pickMainLaw(x); X.dailyTrial(x, now); }
    X.lifeBonus(x, lifeScore, now); X.lifeBonus(x, lifeScore, now);
    // 挑战：挑胜率最高的
    for (let i = 0; i < 4; i++) {
      const tg = X.challengeTargets(x, now + i * 40 * 60000, 8);
      if (!tg.list.length) break;
      const best = tg.list.slice().sort((a, b) => b.chance - a.chance)[0];
      if (best.chance < 0.3) break;
      const r = X.challenge(x, best.key, now + i * 40 * 60000);
      if (!r.ok) break;
    }
    // v10.2 丹炉、器炉、秘境、镇魔塔（早晚各一次）
    if (craft) for (const h of (day ? [-9, 0] : [0])) { craftSession(x, now + h * X.HOUR); adventureSession(x, now + h * X.HOUR); }
    for (let i = 0; i < 3; i++) { if (X.realmTrialInfo(x)?.open) X.realmTrial(x, now); }
    while (X.canBreak(x)) { const r = X.breakthrough(x, now + 3 * X.HOUR); if (!r.ok) break; }
    trace[day] = x.realm * 4 + x.layer;
    const name = X.XIAN_REALMS[x.realm].name;
    if (reach[name] == null) reach[name] = day;
    if (x.realm * 4 + x.layer >= MAX_LAYER) { reach['无极圆满'] = day; break; }
  }
  return { label, every, days: reach['无极圆满'] ?? null, reach, trace, final: X.realmName(x), rank: X.rankInfo(x).name, laws: x.laws, gate: X.gateStatus(x).missing };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const p of [{ every: 1, label: '每天上线' }, { every: 2, label: '隔天上线' }, { every: 7, label: '一周一次' }]) {
    const r = simulate({ ...p, maxDays: 2400 });
    console.log(`${r.label}: 无极圆满 第 ${r.days} 天；到达：${Object.entries(r.reach).map(([k, v]) => `${k}${v}`).join(' ')}；职位 ${r.rank}；卡在 ${r.gate.join('、') || '无'}`);
  }
}
