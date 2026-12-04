/**
 * v10.5 天庭悬赏：每天 6 张挑 3 张。
 * - 缉拿：打一个指定主修、指定流派的逃犯（看克制带道谱），可以自己加码换更多赏金；
 * - 急征：交指定成色的丹；
 * - 寻踪：接下之后在秘境、天塔、丹房里做到指定的事。
 * 纯函数，时间由调用方传入；同一天同一份仙身，悬赏单一样。
 */
import {
  touch, dayState, addRes, playerSpec, levelSpec, duel, duelChance, craftRamp, sijiAdd, bagCount, XIAN_REALMS,
} from './xian.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import { NPC_ARCHES } from '../data/xianSkills.js';
import {
  BOUNTY_PER_DAY, BOUNTY_TAKE, BOUNTY_MIN_REALM, BOUNTY_RAISES, BOUNTY_RAISE_CAP, BOUNTY_FAIL_MUL, BOUNTY_TRIES, BOUNTY_TRAILS,
  BOUNTY_PILLS, BOUNTY_BASE, BOUNTY_TITLE, RECIPE_BY_ID, PILL_GRADES,
} from '../data/xianCraft.js';

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
function B(x) {
  const c = x.craft;
  const b = c.bounty && typeof c.bounty === 'object' ? c.bounty : (c.bounty = {});
  if (!b.prog || typeof b.prog !== 'object') b.prog = {};
  if (!b.taken || typeof b.taken !== 'object') b.taken = {};
  b.rep = num(b.rep);
  return b;
}
function scaleReward(base, realm, mul) {
  const out = {};
  for (const [k, v] of Object.entries(base)) {
    const s = k === 'xianjing' ? v * (1 + 0.15 * realm) : k === 'daoyun' || k === 'xingsha' ? v * (1 + 0.08 * realm) : v;
    out[k] = Math.max(1, Math.round(s * mul));
  }
  return out;
}

/** 今天的六张悬赏。 */
export function bountyBoard(x, now) {
  const d = dayState(x, now);
  const key = `${x.seed}|bt|${d.date}`;
  const list = [];
  const pills = BOUNTY_PILLS.filter((id) => RECIPE_BY_ID[id] && RECIPE_BY_ID[id].minRealm <= x.realm);
  for (let i = 0; i < BOUNTY_PER_DAY; i++) {
    const h = hash(`${key}|${i}`);
    const roll = h % 100;
    if (roll < 50) {
      const law = LAWS[(h >>> 8) % LAWS.length].id;
      const arch = NPC_ARCHES[(h >>> 16) % NPC_ARCHES.length];
      list.push({ i, type: 'hunt', law, arch: arch.id, name: `${arch.name}${LAW_BY_ID[law].name}逃犯`, text: `缉拿一名主修${LAW_BY_ID[law].name}、路数偏${arch.name}的逃犯`, reward: scaleReward(BOUNTY_BASE.hunt, x.realm, 1) });
    } else if (roll < 75 && pills.length) {
      const id = pills[(h >>> 8) % pills.length];
      const q = 1 + ((h >>> 12) % 2);
      const n = 1 + ((h >>> 14) % 2);
      list.push({ i, type: 'deliver', pill: id, q, n, text: `急征 ${n} 颗${PILL_GRADES[q].name}以上的${RECIPE_BY_ID[id].name}`, reward: scaleReward(BOUNTY_BASE.deliver, x.realm, 0.8 + 0.25 * n + 0.15 * q) });
    } else {
      const t = BOUNTY_TRAILS[(h >>> 8) % BOUNTY_TRAILS.length];
      list.push({ i, type: 'trail', k: t.k, n: t.n, text: t.text, reward: scaleReward(BOUNTY_BASE.trail, x.realm, 1) });
    }
  }
  return list;
}
function todayTaken(x, now) {
  const b = B(x);
  const d = dayState(x, now);
  // 只往后换日子：日期往回拨（或锁住）时不清空已接的单子，否则回到明天又能把同一批悬赏再接一遍
  if (d.locked || (b.date && d.date < b.date)) return b.date === d.date ? b.taken : {};
  if (b.date !== d.date) { b.date = d.date; b.taken = {}; }
  return b.taken;
}
/**
 * 悬赏面板。注意：会按 now 把「今天接的单子」翻到新的一天（只往后翻；日期锁住或往回拨时不动），
 * 跨天清掉的是昨天没交的单子，本来就作废，不是看一眼丢东西。
 */
export function bountyStatus(x, now) {
  const open = x.realm >= BOUNTY_MIN_REALM;
  const taken = todayTaken(x, now);
  const b = B(x);
  const list = open ? bountyBoard(x, now).map((q) => {
    const t = taken[q.i];
    const out = { ...q, taken: Boolean(t), done: Boolean(t?.done), tries: num(t?.tries), raises: t?.raises || [], mul: t ? num(t.mul, 1) : 1 };
    if (q.type === 'hunt') out.chance = duelChance(huntMe(x, t?.raises || []), huntFoe(x, q, t?.raises || []));
    if (q.type === 'deliver') out.have = countQ(x, q.pill, q.q);
    if (q.type === 'trail' && t) out.prog = Math.min(q.n, num(b.prog[q.k]) - num(t.base));
    return out;
  }) : [];
  return {
    open, list, takenN: Object.keys(taken).length, takeMax: BOUNTY_TAKE, rep: b.rep,
    title: b.rep >= BOUNTY_TITLE.need ? BOUNTY_TITLE.name : null, titleNeed: BOUNTY_TITLE.need,
  };
}

// ---------- 缉拿 ----------
function huntFoe(x, q, raises) {
  const strong = raises.includes('strong') ? 1.1 : 1;
  const s = levelSpec(x.realm + x.layer / 4 + 0.15, { ramp: craftRamp(x), mult: Math.pow(strong, 4 / 18), seed: `bt|${q.i}|${q.law}`, name: q.name, main: q.law, arch: q.arch });
  return raises.includes('fastfoe') ? { ...s, adj: { spd: 0.25 } } : s;
}
function huntMe(x, raises) {
  const s = playerSpec(x, 'challenge');
  return { ...s, ...(raises.includes('nospirit') ? { spirits: [] } : {}), ...(raises.includes('nopill') ? { pills: 0 } : {}) };
}
function raiseMul(raises) {
  return Math.min(BOUNTY_RAISE_CAP, 1 + raises.reduce((a, id) => a + num(BOUNTY_RAISES.find((r) => r.id === id)?.mul), 0));
}

/** 接一张；缉拿在接的时候定加码。 */
export function bountyTake(x, idx, now, raises = []) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  if (x.realm < BOUNTY_MIN_REALM) return { ok: false, reason: `${XIAN_REALMS[BOUNTY_MIN_REALM].name}境才接悬赏` };
  const d = dayState(x, now);
  if (d.locked) return { ok: false, reason: '手机日期不对' };
  const taken = todayTaken(x, now);
  const q = bountyBoard(x, now).find((it) => it.i === idx);
  if (!q) return { ok: false, reason: '没有这张悬赏' };
  if (taken[idx]) return { ok: false, reason: '已经接了' };
  if (Object.keys(taken).length >= BOUNTY_TAKE) return { ok: false, reason: `一天最多接 ${BOUNTY_TAKE} 张` };
  const rs = q.type === 'hunt' ? [...new Set(raises)].filter((id) => BOUNTY_RAISES.some((r) => r.id === id)) : [];
  taken[idx] = { type: q.type, raises: rs, mul: raiseMul(rs), tries: 0, done: false, base: q.type === 'trail' ? num(B(x).prog[q.k]) : 0 };
  return { ok: true, mul: taken[idx].mul };
}
function complete(x, q, t, now) {
  t.done = true;
  const b = B(x);
  b.rep += 10 + 5 * (t.raises || []).length;
  sijiAdd(x, 'bounty', now);
  return addRes(x, Object.fromEntries(Object.entries(q.reward).map(([k, v]) => [k, Math.max(1, Math.round(v * num(t.mul, 1)))])));
}
export function bountyHunt(x, idx, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const taken = todayTaken(x, now);
  const t = taken[idx];
  const q = bountyBoard(x, now).find((it) => it.i === idx);
  if (!t || !q || q.type !== 'hunt') return { ok: false, reason: '先接下这张缉拿令' };
  if (t.done) return { ok: false, reason: '已经交了' };
  if (t.tries >= BOUNTY_TRIES) return { ok: false, reason: '逃犯跑远了，这张作废' };
  const d = dayState(x, now);
  const du = duel(huntMe(x, t.raises), huntFoe(x, q, t.raises), `${x.seed}|bth|${d.date}|${idx}|${t.tries}`);
  t.tries += 1;
  if (!du.win) { t.mul = num(t.mul, 1) * BOUNTY_FAIL_MUL; return { ok: true, win: false, log: du.log, play: du.play, left: BOUNTY_TRIES - t.tries }; }
  return { ok: true, win: true, log: du.log, play: du.play, got: complete(x, q, t, now) };
}

// ---------- 急征 ----------
function countQ(x, id, minQ) {
  return Object.entries(x.craft?.bag || {}).filter(([k, n]) => k.startsWith(`${id}:`) && num(k.split(':')[1]) >= minQ && num(n) > 0).reduce((a, [, n]) => a + num(n), 0);
}
export function bountyDeliver(x, idx, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const taken = todayTaken(x, now);
  const t = taken[idx];
  const q = bountyBoard(x, now).find((it) => it.i === idx);
  if (!t || !q || q.type !== 'deliver') return { ok: false, reason: '先接下这张急征令' };
  if (t.done) return { ok: false, reason: '已经交了' };
  if (countQ(x, q.pill, q.q) < q.n) return { ok: false, reason: `丹囊里${PILL_GRADES[q.q].name}以上的${RECIPE_BY_ID[q.pill].name}不够 ${q.n} 颗` };
  // 先交成色刚好够的
  let left = q.n;
  const keys = Object.keys(x.craft.bag).filter((k) => k.startsWith(`${q.pill}:`) && num(k.split(':')[1]) >= q.q).sort((a, b) => num(a.split(':')[1]) - num(b.split(':')[1]));
  for (const k of keys) {
    while (left > 0 && num(x.craft.bag[k]) > 0) { x.craft.bag[k] -= 1; left--; }
    if (num(x.craft.bag[k]) <= 0) delete x.craft.bag[k];
  }
  return { ok: true, got: complete(x, q, t, now) };
}

// ---------- 寻踪 ----------
export function bountyClaim(x, idx, now) {
  if (!touch(x, now)) return { ok: false, reason: '手机时间不对' };
  const taken = todayTaken(x, now);
  const t = taken[idx];
  const q = bountyBoard(x, now).find((it) => it.i === idx);
  if (!t || !q || q.type !== 'trail') return { ok: false, reason: '先接下这张寻踪令' };
  if (t.done) return { ok: false, reason: '已经交了' };
  const have = num(B(x).prog[q.k]) - num(t.base);
  if (have < q.n) return { ok: false, reason: `还差 ${q.n - have}` };
  return { ok: true, got: complete(x, q, t, now) };
}
/** 当天接的悬赏，能交的都交了（界面「一键交令」、机器人用）。 */
export function bountySettle(x, now) {
  const out = [];
  for (const q of bountyStatus(x, now).list) {
    if (!q.taken || q.done) continue;
    if (q.type === 'deliver' && q.have >= q.n) out.push(bountyDeliver(x, q.i, now));
    if (q.type === 'trail' && num(q.prog) >= q.n) out.push(bountyClaim(x, q.i, now));
  }
  return out;
}
export { BOUNTY_RAISES };
