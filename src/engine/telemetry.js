/**
 * v10.2 运营记录（游戏这一侧）：把玩家做了什么报给自家服务器（POST /v1/events），用来算广告收益、看留存、查问题。
 *
 * - track(类别, 名字, 附带信息, 数值)：先进本机队列（最多 300 条，断网也不丢），每 30 秒、切后台、登录成功后批量发。
 * - 没配服务器地址就什么都不发。发送失败下次再发，不打扰玩家。
 * - 只记游戏里的操作和结果，不读通讯录、位置之类的手机信息。
 */
import { onlineAuth } from './serverSave.js';
import { activeBase } from './apiRoute.js';

const Q_KEY = 'wendao.v3.evq';
const MAX_Q = 300;
const BATCH = 100;

function meta(name) {
  try { return document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || ''; } catch { return ''; }
}
function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } }
// v10.0.19 跟着登录走当前线路（主地址连不上时走备用地址）
function base() { return activeBase(); }
export function gameVer() { return meta('wendao-version') || 'dev'; }

const sid = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
let queue = (() => { try { const q = JSON.parse(lsGet(Q_KEY) || '[]'); return Array.isArray(q) ? q.slice(-MAX_Q) : []; } catch { return []; } })();
let sending = false;
let timer = null;
let fetchFn = (...a) => fetch(...a);

/** 测试用：换掉网络请求。 */
export function _setFetch(fn) { fetchFn = fn; }
export function _queue() { return queue; }
export function sessionId() { return sid; }

function persist() { lsSet(Q_KEY, queue.length ? JSON.stringify(queue) : null); }

function device() {
  try {
    const n = globalThis.navigator || {};
    const s = globalThis.screen || {};
    const m = String(n.userAgent || '').match(/Android [\d.]+|iPhone OS [\d_]+|iPad|Windows NT [\d.]+|Mac OS X [\d_]+/);
    return `${m ? m[0] : 'other'} ${s.width || 0}x${s.height || 0}@${globalThis.devicePixelRatio || 1}`;
  } catch { return ''; }
}

/** 记一条事件。d 是小对象（广告位、境界之类），v 是一个数字（耗时、数量）。 */
export function track(k, n, d = null, v = null, at = null) {
  if (!base()) return;
  const e = { t: Number.isFinite(Number(at)) && at ? Number(at) : Date.now(), k: String(k), n: String(n) };
  const p = onlineAuth()?.no;
  if (p != null) e.p = p; // 记下当时是谁：换号以后发出去也不会记到新账号头上
  if (d && typeof d === 'object') e.d = d;
  if (v != null && Number.isFinite(Number(v))) e.v = Number(v);
  queue.push(e);
  if (queue.length > MAX_Q) queue = queue.slice(-MAX_Q);
  persist();
  if (!timer) timer = setTimeout(() => { timer = null; flush(); }, 30000);
}

/** 立即发一批（切后台、登录后调用）。 */
export async function flush() {
  if (sending || !queue.length || !base()) return false;
  sending = true;
  // 一批只发同一个人的事件：当时的玩家号就是现在登录的（或登录前记的）才带凭证，别人的不带凭证（服务器记成没玩家号，不记错人）
  const auth = onlineAuth();
  const p0 = queue[0].p ?? null;
  let n = 0;
  while (n < queue.length && n < BATCH && (queue[n].p ?? null) === p0) n++;
  const batch = queue.slice(0, n);
  try {
    // v10.2.3 凭证用登录底层给的（存不了东西的手机也有；切账号那几秒不带，免得记到别人头上）
    const tok = auth && (p0 == null || String(p0) === String(auth.no)) ? auth.token : null;
    let late = null;
    const res = await Promise.race([
      fetchFn(`${base()}/v1/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Wendao-Ver': gameVer(), ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
        body: JSON.stringify({ sid, ver: gameVer(), dev: device(), events: batch }),
        keepalive: true,
      }),
      // 老手机请求不回话也不能一直卡着（卡住以后这次打开再也发不出去）
      new Promise((_, no) => { late = setTimeout(() => no(new Error('timeout')), 15000); }),
    ]).finally(() => clearTimeout(late));
    if (!res.ok && res.status !== 400) return false;
    queue = queue.slice(batch.length);
    persist();
    if (queue.length) setTimeout(() => flush(), 1000);
    return true;
  } catch {
    return false;
  } finally {
    sending = false;
  }
}
