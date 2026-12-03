/**
 * v9.11 第一纪元后期：人间有事，传书相邀（只对 9.8.1 以后新开的一世）。
 *
 * 化神以后，第一纪元一万年里五域各地照样年年有事，可修士一闭关就是几十上百年，这些事几乎全错过了。
 * - 每隔约五十年，若三十年内某地要起一件大事，当地有人飞剑传书相邀。
 * - 赴约：赶到当地、等到那件事开场，亲历其事；到场就得法则感悟、声望（境界越高给得越多）。
 * - 回信婉拒：这件事照常发生，以后也不再为它来信；也可以让一百年内都别来信。
 * - 赴约满 10 / 25 / 50 回，炼成「红尘历练」一 / 二 / 三层，每层法则感悟 +10%。
 * 只往后看，不补发已经过去的事，所以正在玩的存档也不会一口气来一串。
 * 状态：state.e1inv = { last, muteUntil, declined: [key…], count }
 */
import { FORCED_HISTORY, REGION_DOMAIN, DOMAIN_NAMES, historyIndex, playerStanding, worldYear } from './history.js';
import { HISTORY_STANDING } from '../data/history/standing.js';
import { REGION_BY_ID } from '../data/regions.js';

export const INVITE_GAP = 50;
export const INVITE_LOOKAHEAD = 30;
export const INVITE_MIN_REALM = 4;
export const HONGCHEN_TIERS = [10, 25, 50];

const SENDERS = {
  nanze: '临河城的一位旧识',
  dongling: '东岭一位相熟的执事',
  beijing: '雁门关的一位守将',
  zhongzhou: '河洛一户世家的家主',
  xichui: '沙州井盟的一位老井主',
};

export function inviteState(state) {
  if (!state.e1inv || typeof state.e1inv !== 'object') state.e1inv = { last: -Infinity, muteUntil: 0, declined: [], count: 0 };
  if (!Array.isArray(state.e1inv.declined)) state.e1inv.declined = [];
  return state.e1inv;
}

/** 红尘历练层数（0～3）。 */
export function hongchenLevel(state) {
  const n = Number(state?.e1inv?.count) || 0;
  return HONGCHEN_TIERS.filter((t) => n >= t).length;
}

/** 一件大事该去哪一地（写了地方的取第一处；只写了州域的取该州第一处）。 */
export function inviteRegion(ev) {
  const h = ev?.history;
  if (!h) return null;
  if (h.regions?.length) return REGION_BY_ID[h.regions[0]] ? h.regions[0] : null;
  if (h.domain) return Object.keys(REGION_DOMAIN).find((r) => REGION_DOMAIN[r] === h.domain) || null;
  return null;
}

export function inviteSender(ev) {
  const rid = inviteRegion(ev);
  return SENDERS[REGION_DOMAIN[rid]] || '一位旧识';
}

export function inviteWhere(ev) {
  const rid = inviteRegion(ev);
  const r = REGION_BY_ID[rid];
  const d = DOMAIN_NAMES[REGION_DOMAIN[rid]];
  return r ? `${d ? `${d}·` : ''}${r.name}` : '';
}

/** 这件事眼下还赶得上不。 */
export function inviteStillOpen(state, ev) {
  const h = ev?.history;
  if (!h || state.history?.[h.key]) return false;
  return worldYear(state) <= h.window[1];
}

/** 挑下一封该来的信（没有就 null）。不改状态。 */
export function pickInvite(state, registry) {
  const c = state.char || {};
  const inv = state.e1inv || {};
  const year = worldYear(state);
  if ((c.realm || 0) < INVITE_MIN_REALM || year >= 10000) return null;
  if (year - (Number.isFinite(inv.last) ? inv.last : -Infinity) < INVITE_GAP) return null;
  if (year < (inv.muteUntil || 0)) return null;
  const declined = new Set(inv.declined || []);
  const standing = playerStanding(state);
  for (const ev of historyIndex(registry)) {
    const h = ev.history;
    if (h.window[0] > year + INVITE_LOOKAHEAD) break;
    if (h.window[1] < year + 1) continue; // 至少还留一年，赶得过去
    if (!h.major || state.history?.[h.key] || declined.has(h.key) || FORCED_HISTORY.has(ev.id)) continue;
    if ((c.realm || 0) < (h.minRealm || 0) || (HISTORY_STANDING[ev.id] || 0) > standing) continue;
    const rid = inviteRegion(ev);
    if (!rid || (REGION_BY_ID[rid]?.minRealm || 0) > (c.realm || 0)) continue;
    return ev;
  }
  return null;
}

/** 赴约时到场的回报（境界越高越多）。 */
export function inviteReward(state) {
  const scale = Math.max(1, (state.char?.realm || 0) - 3);
  return { lawExp: 30 * scale, reputation: 40 * scale, demon: -3 };
}
