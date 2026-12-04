/**
 * v10.6 联网玩法规则（十道圣位、论道擂台、纪元天劫、八司工程、道统争锋）。
 *
 * 一套纯函数，两边共用：
 * - 服务器手里是全服共享的一个 world，真人和残影（NPC）一起；胜负用服务器给的随机种子掷。
 * - 单机（没联网）用自己存档里的一个 world，别的位置全是残影，规则一样。
 * me = { id, name, level, realm, laws, main, spec, lineup:[3 个 spec], rank }，由调用方从仙身或服务器快照拼好。
 * 所有函数直接改 world，返回结果（got 是要发给玩家的东西，由调用方入账）。
 */
import { levelSpec, duel, duelChance } from './xian.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import { RING_COUNTER, NPC_ARCHES } from '../data/xianSkills.js';
import {
  THRONE_SEATS, THRONE_DAILY, THRONE_DEF_MS, THRONE_DECAY, THRONE_TITLES, THRONE_LECTURE,
  ARENA_TIERS, ARENA_TEAM_TIER, ARENA_DAILY, ARENA_DEF_LOSS_MAX, ARENA_RULES, ARENA_SHOP,
  ERA_DAYS, JIE_OPEN_DAYS, JIE_DAILY, JIE_HP_PER_PLAYER, JIE_BOSSES, JIE_PHASES,
  PROJ_DAYS, PROJ_VOTE_DAYS, PROJ_NEED_PER_PLAYER, WONDERS, DONATE_WEIGHT,
  FACTIONS, FORTS, WAR_AP, FORT_ENV, FORT_HIT, FATIGUE_STEP, wonderBonus, MENTOR, WORLD_MIN_REALM,
} from '../data/xianCraft.js';

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const DAY = 86400000;
const WEEK = 7 * DAY;
/** 赛季、纪元、工程的起点：2026-12-07（周一）北京时间零点。 */
export const WORLD_EPOCH = Date.UTC(2026, 11, 6, 16, 0, 0);
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
const cnDay = (t) => Math.floor((num(t) - WORLD_EPOCH) / DAY);
const cnDate = (t) => new Date(num(t) + 8 * 3600000).toISOString().slice(0, 10);
const lawName = (id) => LAW_BY_ID[id]?.name || id;
function mainAs(spec, lawId) { return { ...spec, main: lawId, subs: (spec.subs || []).filter((q) => q !== lawId), order: [] }; }
function scaleXj(v, realm) { return Math.round(v * (1 + 0.15 * num(realm))); }
// 每日次数只往后换日子：时间往回拨（单机改手机时间、哪怕只是打开面板）不能把今天用掉的次数清零
const REALM_NAMES = ['准圣', '混元', '圣人', '天尊', '道祖', '鸿蒙', '太初', '太始', '太极', '无极'];
/** 这个玩法到没到开放境界：到了返回 null，没到返回失败结果。 */
function gate(me, key, what) {
  const need = WORLD_MIN_REALM[key];
  return num(me.realm) >= need ? null : { ok: false, reason: `${REALM_NAMES[need]}境才开${what}` };
}
/** 开放了没有（给 status 用，字段名 unlocked；天劫的 open 是「这一届开着没有」，别混）。 */
const opened = (me, key) => num(me.realm) >= WORLD_MIN_REALM[key];
function daily(rec, t) { const d = cnDate(t); if (!rec.day || d > rec.day) { rec.day = d; rec.used = 0; rec.defLoss = 0; rec.ap = WAR_AP; } return rec; }

export function emptyWorld() { return { v: 1, thrones: {}, arena: {}, jie: {}, proj: {}, war: {}, mentor: {} }; }
export function normalizeWorld(w) {
  const o = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const out = o(w);
  for (const k of ['thrones', 'arena', 'jie', 'proj', 'war', 'mentor']) out[k] = o(out[k]);
  // 里层坏掉的格子（存档或服务器那行 JSON 被改坏）丢掉，不让整个世界读不出来
  const th = out.thrones;
  if (th.seats != null) th.seats = Object.fromEntries(Object.entries(o(th.seats)).filter(([, arr]) => Array.isArray(arr)).map(([law, arr]) => [law, Array.from({ length: THRONE_SEATS }, (_, i) => (arr[i] && typeof arr[i] === 'object' && arr[i].spec ? arr[i] : null))]));
  for (const k of ['tenure', 'daily']) if (th[k] != null) th[k] = o(th[k]);
  if (out.arena.p != null) out.arena.p = Object.fromEntries(Object.entries(o(out.arena.p)).filter(([, r]) => r && typeof r === 'object' && !Array.isArray(r)));
  if (out.war.forts != null && (!Array.isArray(out.war.forts) || out.war.forts.length !== FORTS.length || out.war.forts.some((f) => !f || typeof f !== 'object' || !Array.isArray(f.garrison)))) delete out.war.forts;
  for (const k of ['members', 'daily', 'score', 'changed']) if (out.war[k] != null) out.war[k] = o(out.war[k]);
  for (const k of ['dmg', 'claimed', 'daily']) if (out.jie[k] != null) out.jie[k] = o(out.jie[k]);
  for (const k of ['levels', 'votes', 'voters', 'vw', 'donors']) if (out.proj[k] != null) out.proj[k] = o(out.proj[k]);
  if (out.proj.options != null && !Array.isArray(out.proj.options)) out.proj.options = [];
  out.v = 1;
  return out;
}
/** 残影：一个普通仙家的斗法面板。 */
/**
 * 残影：照着来人自己的面板化出的影子，换一道主修、一个流派，再按席位或段位加减强弱（mult 直接乘属性）。
 * 这样残影的难度跟着每个人的真实强度走，不会因为装备好坏一边倒。
 */
function mirror(base, law, name, mult = 1, arch = null) {
  const s = base || levelSpec(1, { seed: 'm' });
  return { ...s, name, main: law, subs: (s.subs || []).filter((q) => q !== law), order: [], spirits: [], arch: arch || s.arch || null, mult: num(s.mult, 1) * mult };
}

// =====================================================================
// 十道圣位
// =====================================================================
function T(w) { const t = w.thrones; t.seats = t.seats || {}; t.tenure = t.tenure || {}; t.daily = t.daily || {}; return t; }
/** 圣位残影：第九席和来人一样强，越往上越强，道尊强三成。ref 是来人的面板。 */
function throneNpc(law, i, ref) {
  const arch = NPC_ARCHES[hash(`th|${law}|${i}`) % NPC_ARCHES.length].id;
  return mirror(typeof ref === 'object' ? ref : null, law, i === 0 ? `${lawName(law)}道尊残影` : `${lawName(law)}圣使残影`, 1 + 0.3 * (THRONE_SEATS - 1 - i) / (THRONE_SEATS - 1), arch);
}
export function throneEligible(me, law) {
  const gt = gate(me, 'throne', '十道圣位');
  if (gt) return gt;
  if (me.main !== law) return { ok: false, reason: `争${lawName(law)}圣位要以${lawName(law)}为主修（先在道谱里换主修）` };
  const lv = num(me.laws?.[law]);
  if (lv < 5) return { ok: false, reason: `${lawName(law)}要圆满才能争圣位` };
  if (me.realm >= 4 && lv < 6) return { ok: false, reason: `道祖境以上争圣位，${lawName(law)}要入道` };
  return { ok: true };
}
function seatOf(w, id) {
  for (const [law, arr] of Object.entries(T(w).seats)) for (let i = 0; i < arr.length; i++) if (arr[i] && arr[i].id === id) return { law, i };
  return null;
}
function holderSpec(h, law, i, ref, t) {
  if (!h) return throneNpc(law, i, ref);
  const weeks = Math.floor((num(t) - num(h.since)) / WEEK);
  const decay = Math.min(THRONE_DECAY.max, Math.max(0, weeks - THRONE_DECAY.after) * THRONE_DECAY.step);
  return decay ? { ...h.spec, mult: num(h.spec.mult, 1) * (1 - decay) } : h.spec;
}
function leaveSeat(w, id, t) {
  const s = seatOf(w, id);
  if (!s) return;
  const h = T(w).seats[s.law][s.i];
  T(w).tenure[id] = num(T(w).tenure[id]) + Math.max(0, (num(t) - num(h.since)) / WEEK);
  T(w).seats[s.law][s.i] = null;
}
export function throneTitle(w, id, t) {
  const s = seatOf(w, id);
  const cur = s ? Math.max(0, (num(t) - num(T(w).seats[s.law][s.i].since)) / WEEK) : 0;
  const weeks = num(T(w).tenure[id]) + cur;
  let name = null;
  for (const q of THRONE_TITLES) if (weeks >= q.weeks) name = q.name;
  return { weeks: Math.floor(weeks), name };
}
export function throneStatus(w, me, t, ref = me.spec) {
  const mine = seatOf(w, me.id);
  const rec = daily(T(w).daily[me.id] || (T(w).daily[me.id] = {}), t);
  return {
    mine, left: THRONE_DAILY - num(rec.used), title: throneTitle(w, me.id, t), unlocked: opened(me, 'throne'), lectured: rec.lecture === cnDate(t),
    laws: LAWS.map((l) => ({
      id: l.id, name: l.name, eligible: throneEligible(me, l.id),
      seats: Array.from({ length: THRONE_SEATS }, (_, i) => {
        const h = T(w).seats[l.id]?.[i];
        return { i, title: i === 0 ? '道尊' : '护道圣使', real: Boolean(h), name: h ? h.name : throneNpc(l.id, i, ref).name, me: h?.id === me.id, since: h?.since || null };
      }),
    })),
  };
}
/** 能挑哪几席：圣位外的人挑 1~9 席；已经在这一道的，只能往上挑三席以内（道尊要从前三席挑）。 */
export function throneTargets(w, me, law) {
  const s = seatOf(w, me.id);
  if (s && s.law === law) return Array.from({ length: s.i }, (_, k) => k).filter((k) => k >= s.i - 3);
  return Array.from({ length: THRONE_SEATS - 1 }, (_, k) => k + 1);
}
export function throneChallenge(w, me, law, i, t, seed, ref = me.spec) {
  const el = throneEligible(me, law);
  if (!el.ok) return el;
  if (!throneTargets(w, me, law).includes(i)) return { ok: false, reason: '这一席现在挑不了' };
  const rec = daily(T(w).daily[me.id] || (T(w).daily[me.id] = {}), t);
  if (num(rec.used) >= THRONE_DAILY) return { ok: false, reason: '今天的圣位挑战用完了' };
  rec.used = num(rec.used) + 1;
  const seats = T(w).seats[law] || (T(w).seats[law] = Array(THRONE_SEATS).fill(null));
  const h = seats[i];
  const mySpec = mainAs(me.spec, law);
  const foe = holderSpec(h, law, i, mySpec, t);
  const chance = duelChance(mySpec, foe);
  const du = duel(mySpec, foe, `throne|${seed}`);
  if (!du.win) return { ok: true, win: false, chance, log: du.log, play: du.play, foe: foe.name };
  // 赢了：坐上去；原来的真人往下挪一席（第九席就出局），我原来的席位空出来给残影
  const prev = seatOf(w, me.id);
  leaveSeat(w, me.id, t);
  if (h) {
    const down = i + 1;
    if (prev && prev.law === law && prev.i > i) seats[prev.i] = { ...h, since: num(t) };
    else if (down < THRONE_SEATS && !seats[down]) seats[down] = { ...h, since: num(t) };
    else { T(w).tenure[h.id] = num(T(w).tenure[h.id]) + Math.max(0, (num(t) - num(h.since)) / WEEK); }
  }
  seats[i] = { id: me.id, name: me.name, spec: mySpec, since: num(t), defAt: num(t) };
  return { ok: true, win: true, chance, log: du.log, play: du.play, foe: foe.name, seat: i, law, bumped: h ? h.id : null };
}
/** 残影来挑：坐着圣位的真人每 8 小时被下一席的残影挑一次（一次最多一场）。 */
export function throneDefend(w, id, t, seed, ref) {
  const s = seatOf(w, id);
  if (!s) return null;
  const seats = T(w).seats[s.law];
  const h = seats[s.i];
  if (num(t) - num(h.defAt) < THRONE_DEF_MS) return null;
  h.defAt = num(t);
  // 来挑的是下一席的残影（照着坐席的人自己化出来）
  const ch = throneNpc(s.law, Math.min(THRONE_SEATS - 1, s.i + 1), h.spec);
  const du = duel(holderSpec(h, s.law, s.i, h.spec, t), ch, `thdef|${seed}`);
  const base = { at: num(t), law: s.law, seat: s.i, foe: ch.name, log: du.log, play: du.play };
  if (du.win) return { ...base, win: true };
  leaveSeat(w, id, t);
  const down = s.i + 1;
  if (down < THRONE_SEATS && !seats[down]) seats[down] = { ...h, since: num(t), defAt: num(t) };
  return { ...base, win: false, now: down < THRONE_SEATS ? down : null };
}
/** 讲道：每天一次，主修这道的人听道尊讲道，领悟 +60（真人道尊）或 +30（残影）。 */
export function throneLecture(w, me, t) {
  const rec = daily(T(w).daily[me.id] || (T(w).daily[me.id] = {}), t);
  if (rec.lecture === cnDate(t)) return { ok: false, reason: '今天已经听过讲道了' };
  rec.lecture = cnDate(t);
  const h = T(w).seats[me.main]?.[0];
  return { ok: true, law: me.main, exp: h ? THRONE_LECTURE.real : THRONE_LECTURE.npc, by: h ? h.name : `${lawName(me.main)}道尊残影` };
}

// =====================================================================
// 论道擂台
// =====================================================================
function A(w, t) {
  const a = w.arena;
  const season = Math.max(0, Math.floor(cnDay(t) / ERA_DAYS));
  // 只往后换季（往回拨时间不能再发一遍季末奖励、再减半一次积分）
  if (a.season == null || season > a.season) {
    // 换季：按段位发季末奖励（玩家下次来时领），积分减半
    const prev = a.season;
    a.p = a.p || {};
    for (const r of Object.values(a.p)) { if (prev != null) r.seasonEnd = { season: prev, tier: tierOf(num(r.pts)).i }; r.pts = Math.floor(num(r.pts) / 2); }
    a.season = season;
  }
  a.p = a.p || {};
  return a;
}
export function tierOf(pts) {
  let i = 0;
  for (let k = 0; k < ARENA_TIERS.length; k++) if (pts >= ARENA_TIERS[k].min) i = k;
  return { i, ...ARENA_TIERS[i], team: i >= ARENA_TEAM_TIER };
}
export function arenaRule(t) { const wk = Math.floor(Math.max(0, cnDay(t)) / 7); return ARENA_RULES[hash(`arule|${wk}`) % ARENA_RULES.length]; }
function arec(w, me, t) {
  const a = A(w, t);
  const r = a.p[me.id] || (a.p[me.id] = { pts: 0, w: 0, l: 0, yu: 0 });
  r.name = me.name; r.level = me.level; r.lineup = me.lineup; r.spec = me.spec; r.seen = num(t);
  return daily(r, t);
}
function puppet(me, k, pts) {
  // 段位越高傀儡越强：凡尘和你差不多，大罗强三成
  // 段位越高傀儡越强：凡尘比你弱一成，大罗强两成
  const ti = tierOf(pts).i;
  const m = 0.9 + 0.05 * ti + ((hash(`pp|${k}`) % 11) - 5) / 100;
  const arch = NPC_ARCHES[hash(`ppa|${k}`) % NPC_ARCHES.length].id;
  const mains = LAWS.map((l) => l.id);
  const m0 = hash(`ppm|${k}`) % mains.length;
  const lineup = [0, 3, 6].map((o, j) => mirror(me.lineup?.[j] || me.spec, mains[(m0 + o) % mains.length], '论道傀儡', m, arch));
  return { id: `pp:${k}`, name: '论道傀儡', pts, level: me.level, spec: lineup[0], lineup, puppet: true };
}
/** 这一场是不是 3v3：段位到凌霄、而且境界到圣人。 */
function teamMode(me, r) { return tierOf(num(r.pts)).team && opened(me, 'team'); }
/** 眼下给这个人配的三个对手（完整面板）。打的时候只认这三个，不能自己报一个傀儡编号或者挑全服最弱的人。 */
function offeredFoes(w, me, t) {
  const r = arec(w, me, t);
  const a = A(w, t);
  const real = Object.entries(a.p).filter(([id, o]) => id !== String(me.id) && o.lineup && Math.abs(num(o.pts) - num(r.pts)) <= 150 && num(t) - num(o.seen) < 14 * DAY)
    .sort((x1, x2) => hash(`af|${cnDate(t)}|${me.id}|${x1[0]}`) - hash(`af|${cnDate(t)}|${me.id}|${x2[0]}`)).slice(0, 3)
    .map(([id, o]) => ({ id, name: o.name, pts: num(o.pts), level: num(o.level), spec: o.spec, lineup: o.lineup }));
  let k = 0;
  while (real.length < 3) { const key = `${cnDate(t)}|${me.id}|${num(r.used)}|${k++}`; real.push(puppet(me, key, Math.max(0, num(r.pts) + (hash(`pq|${key}`) % 81) - 40))); }
  return real;
}
/** 今天能打的三个对手：积分接近的真人，不够用傀儡补。 */
export function arenaFoes(w, me, t) {
  const r = arec(w, me, t);
  const real = offeredFoes(w, me, t);
  const team = teamMode(me, r);
  return real.map((f) => ({
    id: f.id, name: f.name, pts: f.pts, tier: tierOf(f.pts).name, puppet: Boolean(f.puppet),
    // 3v3：对手亮前两套主修，第三套藏着
    show: team ? [lawName(f.lineup[0].main), lawName(f.lineup[1].main), '？'] : [lawName(f.spec.main)],
  }));
}
export function arenaStatus(w, me, t) {
  const r = arec(w, me, t);
  const tier = tierOf(num(r.pts));
  return { unlocked: opened(me, 'arena'), team: teamMode(me, r), pts: num(r.pts), tier, w: num(r.w), l: num(r.l), yu: num(r.yu), left: ARENA_DAILY - num(r.used), rule: arenaRule(t), season: A(w, t).season, seasonEnd: r.seasonEnd || null, shop: ARENA_SHOP };
}
/** 打一场。order：3v3 时我的三套道谱对上对手第 1/2/3 位的顺序（比如 [2,0,1]）。 */
export function arenaFight(w, me, foeId, t, seed, order = [0, 1, 2]) {
  const gt = gate(me, 'arena', '论道擂台');
  if (gt) return gt;
  const r = arec(w, me, t);
  if (num(r.used) >= ARENA_DAILY) return { ok: false, reason: '今天的论道次数用完了' };
  const a = A(w, t);
  const foe = offeredFoes(w, me, t).find((f) => f.id === String(foeId));
  if (!foe) return { ok: false, reason: String(foeId).startsWith('pp:') ? '这个傀儡已经散了，换一个' : '没有这个对手' };
  r.used = num(r.used) + 1;
  const rules = arenaRule(t).rules;
  const team = teamMode(me, r);
  const bouts = [];
  if (!team) {
    const du = duel(me.spec, foe.spec, `ar|${seed}`, { rules });
    bouts.push({ win: du.win, me: lawName(me.spec.main), foe: lawName(foe.spec.main), log: du.log, play: du.play });
  } else {
    const ord = [...new Set(order.map(Number))].filter((q) => q >= 0 && q < 3);
    const mine = ord.length === 3 ? ord.map((q) => me.lineup[q]) : me.lineup;
    for (let k = 0; k < 3; k++) {
      const du = duel(mine[k], foe.lineup[k], `ar|${seed}|${k}`, { rules });
      bouts.push({ win: du.win, me: lawName(mine[k].main), foe: lawName(foe.lineup[k].main), log: du.log, play: du.play });
      if (bouts.filter((b) => b.win).length >= 2 || bouts.filter((b) => !b.win).length >= 2) break;
    }
  }
  const win = bouts.filter((b) => b.win).length > bouts.length / 2;
  const diff = Math.max(-8, Math.min(8, Math.round((foe.pts - num(r.pts)) / 20)));
  const delta = win ? 24 + diff : (num(r.pts) > 0 ? -Math.min(num(r.pts), 16) : 0);
  r.pts = Math.max(0, num(r.pts) + delta);
  if (win) r.w = num(r.w) + 1; else r.l = num(r.l) + 1;
  r.yu = num(r.yu) + (win ? 3 : 1);
  // 真人守方：输了扣分（一天最多扣三次），赢了加一点
  if (!foe.puppet) {
    const o = daily(a.p[foe.id], t);
    if (win && num(o.defLoss) < ARENA_DEF_LOSS_MAX) { o.defLoss = num(o.defLoss) + 1; o.pts = Math.max(0, num(o.pts) - 12); }
    if (!win) o.pts = num(o.pts) + 6;
  }
  return { ok: true, win, delta, pts: r.pts, tier: tierOf(r.pts).name, bouts, yu: win ? 3 : 1, foe: foe.name };
}
export function arenaBuy(w, me, itemId, t) {
  const r = arec(w, me, t);
  const it = ARENA_SHOP.find((q) => q.id === itemId);
  if (!it) return { ok: false, reason: '没有这件' };
  if (num(r.yu) < it.cost) return { ok: false, reason: `论道玉不够（要 ${it.cost}）` };
  r.yu -= it.cost;
  return { ok: true, got: { ...it.give } };
}
export function arenaSeasonClaim(w, me, t) {
  const r = arec(w, me, t);
  if (!r.seasonEnd) return { ok: false, reason: '没有可领的季末奖励' };
  const tier = r.seasonEnd.tier;
  delete r.seasonEnd;
  r.yu = num(r.yu) + 20 * (tier + 1);
  return { ok: true, tier: ARENA_TIERS[tier].name, yu: 20 * (tier + 1) };
}

// =====================================================================
// 纪元天劫
// =====================================================================
export function eraOf(t) {
  const d = Math.max(0, cnDay(t));
  const era = Math.floor(d / ERA_DAYS);
  const day = d % ERA_DAYS;
  return { era, day, open: day < JIE_OPEN_DAYS, boss: JIE_BOSSES[era % JIE_BOSSES.length], weak: LAWS[hash(`weak|${era}|${day}`) % LAWS.length].id };
}
function J(w, t, active = 1) {
  const e = eraOf(t);
  const j = w.jie;
  if (j.era == null || e.era > j.era) {
    j.era = e.era; j.max = JIE_HP_PER_PLAYER * Math.max(1, active); j.hp = j.max; j.dmg = {}; j.killedAt = null; j.claimed = {}; j.daily = {};
  }
  // 人多了血量跟着涨（只涨不降）
  const want = JIE_HP_PER_PLAYER * Math.max(1, active);
  if (!j.killedAt && want > j.max) { j.hp += want - j.max; j.max = want; }
  j.dmg = j.dmg || {}; j.claimed = j.claimed || {}; j.daily = j.daily || {};
  return j;
}
function phaseOf(j) { const f = j.hp / j.max; return f > 2 / 3 ? JIE_PHASES[0] : f > 1 / 3 ? JIE_PHASES[1] : JIE_PHASES[2]; }
/** 弱点倍率：主修正是弱点 ×2.5，主修克弱点 ×1.8。 */
export function weakMul(main, weak) { return main === weak ? 2.5 : RING_COUNTER[main] === weak ? 1.8 : 1; }
export function jieStatus(w, me, t, active = 1, bonus = 0) {
  const e = eraOf(t);
  const j = J(w, t, active);
  const rec = j.daily[me.id] && j.daily[me.id].day === cnDate(t) ? j.daily[me.id] : { used: 0 };
  return {
    ...e, weakName: lawName(e.weak), hp: j.hp, max: j.max, phase: phaseOf(j), killed: Boolean(j.killedAt), myDmg: Math.round(num(j.dmg[me.id])),
    left: e.open ? JIE_DAILY - num(rec.used) : 0, mul: weakMul(me.main, e.weak) * (1 + bonus), canClaim: !e.open && j.dmg[me.id] > 0 && !j.claimed[me.id],
    nextOpen: e.open ? null : ERA_DAYS - e.day, unlocked: opened(me, 'jie'),
  };
}
/** 打一次劫主：打满 10 回合，按打掉的气血（以同等劫主的一管血为 100）算伤害。bonus：御劫大阵等加成。 */
export function jieAttack(w, me, t, seed, active = 1, bonus = 0) {
  const gt = gate(me, 'jie', '纪元天劫');
  if (gt) return gt;
  const e = eraOf(t);
  if (!e.open) return { ok: false, reason: '纪元天劫还没开' };
  const j = J(w, t, active);
  if (j.killedAt) return { ok: false, reason: '劫主已经被斩了，等这一届结束领奖' };
  const rec = j.daily[me.id] && j.daily[me.id].day === cnDate(t) ? j.daily[me.id] : (j.daily[me.id] = { day: cnDate(t), used: 0 });
  if (rec.used >= JIE_DAILY) return { ok: false, reason: '今天的三次用完了' };
  rec.used += 1;
  const ph = phaseOf(j);
  const boss0 = mirror(me.spec, e.boss.law, e.boss.name, 1.1, 'shou');
  const BIG = 20;
  const boss = { ...boss0, adj: { hp: BIG }, mech: ph.mech };
  const du = duel(me.spec, boss, `jie|${seed}`, { maxRounds: 10 });
  const baseHp = du.foe.maxHp / (1 + BIG);
  let dmg = (du.stats.A.dealt / baseHp) * 100;
  const survived = du.stats.A.hp > 0;
  if (ph.surviveMul && survived) dmg *= ph.surviveMul;
  dmg *= weakMul(me.main, e.weak) * (1 + bonus);
  dmg = Math.round(dmg);
  j.hp = Math.max(0, j.hp - dmg);
  j.dmg[me.id] = num(j.dmg[me.id]) + dmg;
  let killed = false;
  if (j.hp <= 0) { j.killedAt = num(t); killed = true; }
  return { ok: true, dmg, phase: ph.name, survived, hp: j.hp, max: j.max, killed, log: du.log, play: du.play, got: { daoyun: 1 + Math.floor(dmg / 200) } };
}
export function jieClaim(w, me, t, active = 1) {
  const st = jieStatus(w, me, t, active);
  if (!st.canClaim) return { ok: false, reason: '没有可领的天劫奖励' };
  const j = J(w, t, active);
  j.claimed[me.id] = true;
  const share = num(j.dmg[me.id]) / Math.max(1, j.max);
  const got = j.killedAt
    ? { xianjing: scaleXj(1000, me.realm), qihun: 3, danfang: 2, daoyun: 10 + Math.round(40 * Math.min(1, share * 3)) }
    : { xianjing: scaleXj(300, me.realm), daoyun: 5 };
  return { ok: true, killed: Boolean(j.killedAt), got };
}

// =====================================================================
// 八司工程
// =====================================================================
function P(w, t, active = 1) {
  const d = Math.max(0, cnDay(t));
  const cycle = Math.floor(d / PROJ_DAYS);
  const p = w.proj;
  p.levels = p.levels || {};
  // 只往后换轮：往回拨时间不能把上一轮再结算一次（奇观白涨等级）
  if (p.cycle == null || cycle > p.cycle) {
    // 上一轮结算：完工 +1 级，没完工 +0.5 级
    if (p.cycle != null && p.chosen) p.levels[p.chosen] = Math.min(10, num(p.levels[p.chosen]) + (num(p.have) >= num(p.need) ? 1 : 0.5));
    const pool = WONDERS.filter((q) => num(p.levels[q.id]) < 10).map((q) => q.id);
    const opts = [];
    for (let k = 0; k < 3 && pool.length; k++) opts.push(pool.splice(hash(`proj|${cycle}|${k}`) % pool.length, 1)[0]);
    Object.assign(p, { cycle, options: opts, votes: {}, voters: {}, vw: {}, chosen: null, need: 0, have: 0, donors: {} });
  }
  const day = d % PROJ_DAYS;
  if (cycle === p.cycle && day >= PROJ_VOTE_DAYS && !p.chosen) {
    p.chosen = p.options.slice().sort((a, b) => num(p.votes[b]) - num(p.votes[a]) || hash(`pt|${p.cycle}|${a}`) - hash(`pt|${p.cycle}|${b}`))[0] || null;
    p.need = PROJ_NEED_PER_PLAYER * Math.max(1, active);
  }
  return { p, day };
}
export function projStatus(w, me, t, active = 1) {
  const { p, day } = P(w, t, active);
  return {
    cycle: p.cycle, day, voting: day < PROJ_VOTE_DAYS, options: (p.options || []).map((id) => ({ ...WONDERS.find((q) => q.id === id), votes: num(p.votes[id]) })),
    voted: p.voters[me.id] || null, chosen: p.chosen ? WONDERS.find((q) => q.id === p.chosen) : null, need: p.need, have: Math.round(num(p.have)),
    mine: Math.round(num(p.donors[me.id])), levels: { ...p.levels }, wonders: WONDERS, unlocked: opened(me, 'proj'),
  };
}
/** 投票：三品以上官员一票算三票。 */
export function projVote(w, me, id, t, active = 1) {
  const gt = gate(me, 'proj', '八司工程');
  if (gt) return gt;
  const { p, day } = P(w, t, active);
  if (day >= PROJ_VOTE_DAYS) return { ok: false, reason: '投票已经结束' };
  if (!p.options.includes(id)) return { ok: false, reason: '这一轮没有这项工程' };
  // 改票时退回当初投下的票数（官位中途变了也按当初的算），不能靠升降官位来回改票刷票
  p.vw = p.vw && typeof p.vw === 'object' ? p.vw : {};
  if (p.voters[me.id]) p.votes[p.voters[me.id]] = Math.max(0, num(p.votes[p.voters[me.id]]) - num(p.vw[me.id], 1));
  const wgt = num(me.rank, 8) <= 3 ? 3 : 1;
  p.voters[me.id] = id;
  p.vw[me.id] = wgt;
  p.votes[id] = num(p.votes[id]) + wgt;
  return { ok: true };
}
/** 一份材料值多少功勋。 */
export function donateValue(res) {
  let v = 0;
  for (const [k, n] of Object.entries(res || {})) {
    const c = Math.max(0, Math.floor(num(n)));
    if (DONATE_WEIGHT[k] != null) v += c * DONATE_WEIGHT[k];
    else if (/^(cao|jin)\d$/.test(k)) v += c * 0.8 * (Number(k.slice(3)) + 1);
    else if (k.startsWith('fu_')) v += c;
  }
  return v;
}
/** 每多少功勋回 1 道韵精粹。 */
export const DONATE_DAOYUN_PER = 120;
/** 捐材料（调用方先扣掉玩家的材料）：换功勋，每 120 功勋回 1 道韵精粹（got 由规则算好，服务器和单机一样，客户端照着入账）。 */
export function projDonate(w, me, res, t, active = 1) {
  const gt = gate(me, 'proj', '八司工程');
  if (gt) return gt;
  const { p, day } = P(w, t, active);
  if (!(p.options || []).length) return { ok: false, reason: '八座奇观都已修满' };
  if (day < PROJ_VOTE_DAYS || !p.chosen) return { ok: false, reason: '还在投票，投完再捐' };
  const v = donateValue(res);
  if (v <= 0) return { ok: false, reason: '这些材料不收' };
  p.have = num(p.have) + v;
  p.donors[me.id] = num(p.donors[me.id]) + v;
  const dy = Math.floor(v / DONATE_DAOYUN_PER);
  return { ok: true, value: Math.round(v), gongxun: Math.round(v), have: Math.round(p.have), need: p.need, got: dy > 0 ? { daoyun: dy } : {} };
}
export { wonderBonus };

// =====================================================================
// 道统争锋
// =====================================================================
function Wr(w, t) {
  const war = w.war;
  const season = Math.max(0, Math.floor(cnDay(t) / ERA_DAYS));
  if (war.season == null || season > war.season || !Array.isArray(war.forts)) {
    war.season = season;
    war.forts = FORTS.map((f, i) => ({ id: f.id, owner: f.cap || FACTIONS[Math.floor(i / 4)].id, hp: 100, garrison: [] }));
    war.members = war.members || {};
    war.changed = {};
    war.daily = {};
    war.score = {};
    war.aiDay = null;
  }
  war.daily = war.daily || {}; war.score = war.score || {}; war.members = war.members || {}; war.changed = war.changed || {};
  // 每天：要塞回 10 点、疲惫消两成
  const d = cnDate(t);
  if (!war.tickDay || d > war.tickDay) {
    war.tickDay = d;
    for (const f of war.forts) { f.hp = Math.min(100, num(f.hp) + 10); for (const g of f.garrison) g.fatigue = Math.max(0, num(g.fatigue) - FATIGUE_STEP); }
  }
  return war;
}
function fortDef(f, ref, base) {
  const def = FORTS.find((q) => q.id === f.id);
  const alive = f.garrison.filter((g) => num(g.fatigue) < 0.6);
  if (alive.length) {
    const g = alive.sort((a, b) => num(a.fatigue) - num(b.fatigue))[0];
    return { g, spec: { ...g.spec, mult: num(g.spec.mult, 1) * (1 - num(g.fatigue)) * (g.spec.main === def.law ? 1 + FORT_ENV : 1) } };
  }
  const owner = FACTIONS.find((q) => q.id === f.owner);
  return { g: null, spec: mirror(base, def.law, `${owner.name}守军残影`, 1 + FORT_ENV, 'shou') };
}
export function warStatus(w, me, t, ref = me.level) {
  const war = Wr(w, t);
  const fac = war.members[me.id] || null;
  const rec = daily(war.daily[me.id] || (war.daily[me.id] = {}), t);
  return {
    unlocked: opened(me, 'war'), claimedToday: rec.claimed === cnDate(t),
    season: war.season, faction: fac ? FACTIONS.find((q) => q.id === fac) : null, factions: FACTIONS, ap: num(rec.ap, WAR_AP),
    forts: war.forts.map((f) => {
      const def = FORTS.find((q) => q.id === f.id);
      return { ...def, owner: f.owner, ownerName: FACTIONS.find((q) => q.id === f.owner).name, hp: f.hp, garrison: f.garrison.map((g) => ({ name: g.name, fatigue: g.fatigue, me: g.id === me.id })), envName: lawName(def.law) };
    }),
    count: Object.fromEntries(FACTIONS.map((q) => [q.id, war.forts.filter((f) => f.owner === q.id).length])),
  };
}
export function warJoin(w, me, fac, t) {
  const gt = gate(me, 'war', '道统争锋');
  if (gt) return gt;
  const war = Wr(w, t);
  if (!FACTIONS.some((q) => q.id === fac)) return { ok: false, reason: '没有这个道统' };
  if (war.members[me.id] === fac) return { ok: false, reason: '已经在这个道统' };
  if (war.members[me.id] && war.changed[me.id] === war.season) return { ok: false, reason: '这一季已经换过一次道统' };
  if (war.members[me.id]) { war.changed[me.id] = war.season; for (const f of war.forts) f.garrison = f.garrison.filter((g) => g.id !== me.id); }
  war.members[me.id] = fac;
  return { ok: true };
}
/** 驻守：把我的一套道谱放进自家要塞（最多 5 位守军，同一人只占一个位置）。 */
export function warGarrison(w, me, fortId, t) {
  const gt = gate(me, 'war', '道统争锋');
  if (gt) return gt;
  const war = Wr(w, t);
  const fac = war.members[me.id];
  if (!fac) return { ok: false, reason: '先选一个道统' };
  const f = war.forts.find((q) => q.id === fortId);
  if (!f || f.owner !== fac) return { ok: false, reason: '只能驻守自家要塞' };
  const rec = daily(war.daily[me.id] || (war.daily[me.id] = {}), t);
  if (num(rec.ap, WAR_AP) < 1) return { ok: false, reason: '今天的战意用完了' };
  rec.ap = num(rec.ap, WAR_AP) - 1;
  for (const q of war.forts) q.garrison = q.garrison.filter((g) => g.id !== me.id);
  if (f.garrison.length >= 5) f.garrison.sort((a, b) => num(b.fatigue) - num(a.fatigue)).shift();
  f.garrison.push({ id: me.id, name: me.name, spec: me.spec, fatigue: 0 });
  war.score[me.id] = num(war.score[me.id]) + 1;
  return { ok: true };
}
/** 攻城：打敌方要塞里状态最好的守军（没人就是守军残影）；赢了要塞掉 25 点，打到 0 就易主；输了也让守军累两成。 */
export function warAttack(w, me, fortId, t, seed, ref = me.level) {
  const gt = gate(me, 'war', '道统争锋');
  if (gt) return gt;
  const war = Wr(w, t);
  const fac = war.members[me.id];
  if (!fac) return { ok: false, reason: '先选一个道统' };
  const f = war.forts.find((q) => q.id === fortId);
  const def = FORTS.find((q) => q.id === fortId);
  if (!f) return { ok: false, reason: '没有这座要塞' };
  if (f.owner === fac) return { ok: false, reason: '这是自家要塞' };
  if (def.cap) return { ok: false, reason: '大本营打不破' };
  const rec = daily(war.daily[me.id] || (war.daily[me.id] = {}), t);
  if (num(rec.ap, WAR_AP) < 1) return { ok: false, reason: '今天的战意用完了' };
  rec.ap = num(rec.ap, WAR_AP) - 1;
  const { g, spec } = fortDef(f, ref, me.spec);
  const mine = me.spec.main === def.law ? { ...me.spec, mult: num(me.spec.mult, 1) * (1 + FORT_ENV) } : me.spec;
  const du = duel(mine, spec, `war|${seed}`);
  if (g) g.fatigue = Math.min(1, num(g.fatigue) + FATIGUE_STEP);
  let taken = false;
  if (du.win) {
    f.hp = Math.max(0, num(f.hp) - FORT_HIT);
    war.score[me.id] = num(war.score[me.id]) + 3;
    if (f.hp <= 0) { f.owner = fac; f.hp = 60; f.garrison = []; taken = true; war.score[me.id] += 10; }
  } else war.score[me.id] = num(war.score[me.id]) + 1;
  return { ok: true, win: du.win, foe: spec.name, hp: f.hp, taken, log: du.log, play: du.play, got: du.win ? { daoyun: taken ? 6 : 1 } : {} };
}
/** 单机：另外两个道统每天各出手一次（按日期定，人人一样）。 */
export function warAiTick(w, myFac, t) {
  const war = Wr(w, t);
  const d = cnDate(t);
  if (war.aiDay === d) return [];
  war.aiDay = d;
  const out = [];
  for (const fac of FACTIONS.map((q) => q.id).filter((q) => q !== myFac)) {
    const targets = war.forts.filter((f) => f.owner !== fac && !FORTS.find((q) => q.id === f.id).cap);
    if (!targets.length) continue;
    const f = targets[hash(`ai|${d}|${fac}`) % targets.length];
    if (hash(`aiw|${d}|${fac}`) % 100 < 45) { f.hp = Math.max(0, f.hp - FORT_HIT); if (f.hp <= 0) { f.owner = fac; f.hp = 60; f.garrison = []; } out.push({ fac, fort: f.id, hit: true }); }
  }
  return out;
}
/** 每天领一次：自家道统每座要塞 50 仙晶。 */
export function warDaily(w, me, t) {
  const gt = gate(me, 'war', '道统争锋');
  if (gt) return gt;
  const war = Wr(w, t);
  const fac = war.members[me.id];
  if (!fac) return { ok: false, reason: '先选一个道统' };
  const rec = daily(war.daily[me.id] || (war.daily[me.id] = {}), t);
  if (rec.claimed === cnDate(t)) return { ok: false, reason: '今天领过了' };
  rec.claimed = cnDate(t);
  const n = war.forts.filter((f) => f.owner === fac).length;
  return { ok: true, forts: n, got: { xianjing: scaleXj(50 * n, me.realm) } };
}

// =====================================================================
// 引路（新人追赶）
// =====================================================================
function M(w) { const m = w.mentor; m.merit = m.merit || {}; m.paid = m.paid || {}; m.asked = m.asked || {}; m.names = m.names || {}; return m; }
/**
 * 新人请引路人助战。gap：调用方算好的落后境数；mentors：能当引路人的真人 [{id, name}]（单机传空，用残影）。
 * 返回 buff（接下来几场斗法加成），真人引路人记一点功德。
 */
export function mentorAsk(w, me, gap, mentors, t) {
  if (gap < MENTOR.minGap) return { ok: false, reason: `落后前两成玩家 ${MENTOR.minGap} 境以上才能请引路人` };
  const m = M(w);
  if (m.asked[me.id] === cnDate(t)) return { ok: false, reason: '今天已经请过了' };
  m.asked[me.id] = cnDate(t);
  const list = (mentors || []).filter((q) => String(q.id) !== String(me.id));
  const pick = list.length ? list[hash(`mt|${cnDate(t)}|${me.id}`) % list.length] : null;
  if (pick) { m.merit[pick.id] = num(m.merit[pick.id]) + 1; m.names[pick.id] = pick.name; }
  return { ok: true, by: pick ? pick.name : '引路残影', real: Boolean(pick), buff: { n: MENTOR.fights, pct: MENTOR.pct } };
}
export function mentorStatus(w, me, t = null) {
  const m = M(w);
  const merit = num(m.merit[me.id]);
  return { askedToday: t != null && m.asked[me.id] === cnDate(t), merit, unpaid: merit - num(m.paid[me.id]), title: merit >= MENTOR.title.need ? MENTOR.title.name : null, titleNeed: MENTOR.title.need };
}
export function mentorClaim(w, me) {
  const st = mentorStatus(w, me);
  if (st.unpaid <= 0) return { ok: false, reason: '还没有新的功德' };
  M(w).paid[me.id] = st.merit;
  return { ok: true, got: { daoyun: st.unpaid * MENTOR.meritDaoyun } };
}
