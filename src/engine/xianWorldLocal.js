/**
 * 单机版的联网玩法：自己存档里一个 world（x.world），别的位置全是残影。
 * 联网时由 online.js 调服务器，同一套规则（engine/xianWorld.js）在服务器上跑。
 * 这里负责：从仙身拼出 me、给每一场一个种子、把奖励入账、把奇观等级抄到 x.wonders。
 */
import { playerSpec, daoOf, rankOf, addRes, addLawExp, touch, catchupInfo } from './xian.js';
import * as W from './xianWorld.js';
import { LAWS } from '../data/realms.js';
import { wonderBonus } from '../data/xianCraft.js';

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
function world(x) { x.world = W.normalizeWorld(x.world); return x.world; }
/** 擂台三套道谱：玩家自己排的（x.lineup，三道不同主修），没排就用主修 + 重数最高的两道。 */
export function lineupLaws(x) {
  const main = daoOf(x).main;
  const want = Array.isArray(x.lineup) ? x.lineup.filter((q, i, a) => LAWS.some((l) => l.id === q) && a.indexOf(q) === i) : [];
  const rest = LAWS.map((l) => l.id).filter((q) => !want.includes(q)).sort((a, b) => num(x.laws?.[b]) - num(x.laws?.[a]) || (a === main ? -1 : b === main ? 1 : 0));
  return [...want, ...(want.includes(main) ? [] : [main]), ...rest].filter((q, i, a) => a.indexOf(q) === i).slice(0, 3);
}
export function setLineup(x, laws) {
  const ids = (laws || []).filter((q, i, a) => LAWS.some((l) => l.id === q) && a.indexOf(q) === i);
  if (ids.length !== 3) return { ok: false, reason: '要三道不同的主修' };
  x.lineup = ids;
  return { ok: true };
}
export function meOf(x, id = 'me') {
  const spec = playerSpec(x, 'challenge');
  const lineup = lineupLaws(x).map((law) => ({ ...spec, main: law, subs: (spec.subs || []).filter((q) => q !== law), order: law === spec.main ? spec.order : [] }));
  return { id, name: x.name || '仙身', level: num(x.realm) + num(x.layer) / 4, realm: num(x.realm), laws: x.laws || {}, main: spec.main, spec, lineup, rank: rankOf(x) };
}
// 种子只按「第几场」定（存档里记着），不带时间，而且真打了才往后数：读档重来同一场结果一样，
// 也不能先点几次打不了的（次数用完、席位不对）把种子空转掉再打，靠反复读档刷残影。
function seeded(x, tag, fn) {
  const w = world(x);
  const r = fn(`${x.seed}|${tag}|${num(w.n) + 1}`);
  if (r && (r.ok || r.win != null)) w.n = num(w.n) + 1;
  return r;
}
function give(x, r) { if (r && r.ok && r.got) r.got = addRes(x, r.got); return r; }
function syncWonders(x) { x.wonders = { ...(world(x).proj.levels || {}) }; }
const guard = (x, now) => (touch(x, now) ? null : { ok: false, reason: '手机时间不对' });

// 十道圣位
/** 单机圣位残影的参照：比自己高 0.3 境（全服最强的那批人）。 */
const thRef = (me) => me.level + 0.3;
/** 圣位守位战报：最近 6 条（最新一条带逐手回放，旧的只留文字战报，免得存档变大）。 */
const THRONE_REPORTS = 6;
export function throneStatus(x, now) {
  const w = world(x);
  const me = meOf(x);
  const d = seeded(x, 'thd', (s) => W.throneDefend(w, me.id, now, s, thRef(me)));
  if (d) {
    const list = (Array.isArray(x.throneReports) ? x.throneReports : []).map(({ play, ...rest }) => rest);
    x.throneReports = [...list, d].slice(-THRONE_REPORTS);
  }
  return { ...W.throneStatus(w, me, now, thRef(me)), defense: d || null, reports: Array.isArray(x.throneReports) ? x.throneReports.slice() : [] };
}
export function throneChallenge(x, law, i, now) { const me = meOf(x); return guard(x, now) || seeded(x, 'th', (s) => W.throneChallenge(world(x), me, law, Number(i), now, s, thRef(me))); }
export function throneTargets(x, law) { return W.throneTargets(world(x), meOf(x), law); }
export function throneLecture(x, now) {
  const g = guard(x, now); if (g) return g;
  const r = W.throneLecture(world(x), meOf(x), now);
  if (r.ok) { const l = addLawExp(x, r.exp, r.law); r.gained = l.gained; r.lawUps = l.ups; }
  return r;
}
// 论道擂台
export function arenaStatus(x, now) { return W.arenaStatus(world(x), meOf(x), now); }
export function arenaFoes(x, now) { return W.arenaFoes(world(x), meOf(x), now); }
export function arenaFight(x, foeId, now, order) { return guard(x, now) || seeded(x, 'ar', (s) => W.arenaFight(world(x), meOf(x), foeId, now, s, order)); }
export function arenaBuy(x, itemId, now) { return guard(x, now) || give(x, W.arenaBuy(world(x), meOf(x), itemId, now)); }
export function arenaSeasonClaim(x, now) { return guard(x, now) || W.arenaSeasonClaim(world(x), meOf(x), now); }
// 纪元天劫
const jieBonus = (x) => wonderBonus(x.wonders).jie;
export function jieStatus(x, now) { return W.jieStatus(world(x), meOf(x), now, 1, jieBonus(x)); }
export function jieAttack(x, now) { return guard(x, now) || give(x, seeded(x, 'jie', (s) => W.jieAttack(world(x), meOf(x), now, s, 1, jieBonus(x)))); }
export function jieClaim(x, now) { return guard(x, now) || give(x, W.jieClaim(world(x), meOf(x), now)); }
// 八司工程
export function projStatus(x, now) { const r = W.projStatus(world(x), meOf(x), now); syncWonders(x); return r; }
export function projVote(x, id, now) { return guard(x, now) || W.projVote(world(x), meOf(x), id, now); }
/** 捐材料：先从仙身扣，再记功勋；规则按每 120 功勋回 1 道韵精粹算好 got，这里照着入账。 */
export function projDonate(x, res, now) {
  const g = guard(x, now); if (g) return g;
  const have = x.craft?.res || {};
  const real = {};
  for (const [k, v] of Object.entries(res || {})) { const n = Math.max(0, Math.min(num(have[k]), Math.floor(num(v)))); if (n > 0) real[k] = n; }
  if (!Object.keys(real).length) return { ok: false, reason: '没有可捐的材料' };
  const r = W.projDonate(world(x), meOf(x), real, now);
  if (!r.ok) return r;
  for (const [k, v] of Object.entries(real)) x.craft.res[k] -= v;
  r.paid = real;
  r.got = addRes(x, r.got || {});
  syncWonders(x);
  return r;
}
// 道统争锋
export function warStatus(x, now) { const w = world(x); const me = meOf(x); if (w.war.members?.[me.id]) W.warAiTick(w, w.war.members[me.id], now); return W.warStatus(w, me, now); }
export function warJoin(x, fac, now) { return guard(x, now) || W.warJoin(world(x), meOf(x), fac, now); }
export function warGarrison(x, fortId, now) { return guard(x, now) || W.warGarrison(world(x), meOf(x), fortId, now); }
export function warAttack(x, fortId, now) { return guard(x, now) || give(x, seeded(x, 'war', (s) => W.warAttack(world(x), meOf(x), fortId, now, s))); }
export function warDaily(x, now) { return guard(x, now) || give(x, W.warDaily(world(x), meOf(x), now)); }
export { W as rules };
// 引路（单机：残影引路人）
export function mentorAsk(x, now) {
  const g = guard(x, now); if (g) return g;
  const r = W.mentorAsk(world(x), meOf(x), catchupInfo(x, now).gap, [], now);
  if (r.ok) { x.craft.buff = x.craft.buff || {}; x.craft.buff.mentor = { ...r.buff }; }
  return r;
}
export function mentorStatus(x, now = x?.lastSeen) { return W.mentorStatus(world(x), meOf(x), now); }
export function mentorClaim(x, now) { return guard(x, now) || give(x, W.mentorClaim(world(x), meOf(x))); }
