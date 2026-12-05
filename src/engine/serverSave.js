/**
 * v10.0.4 存档双备份：本机存档先传自家服务器，再传 TapTap 云存档（两边各一份）。
 *
 * 身份：只认 TapTap 账号——TapTap 静默登录（tap.login 的一次性码，服务器换成固定玩家号），
 *       一个 TapTap 账号对应一个玩家号，换手机也认得。拿不到 TapTap 登录就不往自家服务器传（TapTap 云存档照常）。
 * 规矩：
 * 1. 只往服务器「追加」存档（服务器留最近 10 份），从不覆盖、不删，不会把好存档盖掉。
 * 2. 两次上传至少隔 70 秒（服务器每分钟限 12 次）；平时 3 分钟一次，关键节点（存档、一世结束、突破）尽快。
 * 3. 服务器地址写在页面 <meta name="wendao-api-base">（打包时 --api-base 注入），没写就整个不启用。
 * 4. 连不上、没登录都不打断游戏，隔一会儿再试。
 * 5. 服务器上的进度比本机多时（清了数据、换了手机），存档面板里给「从服务器找回」（合并，不丢东西）。
 */
import { cloudAhead } from './cloud.js';

export const SERVER_MIN_GAP_MS = 70 * 1000;
export const SERVER_IDLE_GAP_MS = 3 * 60 * 1000;
export const SERVER_RETRY_MS = 2 * 60 * 1000;

const TOKEN_KEY = 'wendao.v3.token';
const PLAYER_KEY = 'wendao.v3.player';

function meta(name) {
  try { return document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || ''; } catch { return ''; }
}
function ls(k, v) {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
  } catch { /* ignore */ }
  return null;
}

export function apiBase() {
  return String(ls('wendao.v3.apiBase') || meta('wendao-api-base') || '').replace(/\/+$/, '');
}
export function gameVersion() { return meta('wendao-version') || 'dev'; }
export function currentPlayer() { try { return JSON.parse(ls(PLAYER_KEY) || 'null'); } catch { return null; } }

/** 这台手机的设备号（第一次生成后存本机）。 */
function tapLoginCode(getTap) {
  const tap = getTap();
  if (!tap || typeof tap.login !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    let done = false;
    const fin = (v) => { if (!done) { done = true; resolve(v); } };
    try { tap.login({ success: (r) => fin(r?.code || null), fail: () => fin(null) }); } catch { fin(null); }
    setTimeout(() => fin(null), 6000);
  });
}

export function createServerSync({ store, getTap = () => globalThis.tap || globalThis.TapTapH5 || null, fetchFn = (...a) => fetch(...a), now = () => Date.now(), setTimer = setTimeout, clearTimer = clearTimeout, onStatus = null, base = apiBase } = {}) {
  const st = {
    phase: 'off', // off 没配服务器 / connecting / ready / ahead 服务器进度更多 / notap 没登录 TapTap / error
    player: currentPlayer(),
    remote: null, // { id, savedAt, summary }
    lastUploadAt: 0,
    lastSyncAt: 0,
    lastCheckAt: 0,
    error: '',
    dirty: false,
    busy: false,
    via: '',
  };
  let timer = null;
  let initPromise = null;
  const emit = () => { try { onStatus?.(status()); } catch { /* ignore */ } };
  const status = () => ({ phase: st.phase, player: st.player, remote: st.remote, lastSyncAt: st.lastSyncAt, error: st.error, dirty: st.dirty, busy: st.busy, via: st.via });

  async function request(method, path, body, token = ls(TOKEN_KEY)) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = setTimer(() => ctl?.abort(), 15000);
    try {
      const res = await fetchFn(base() + path, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: ctl?.signal,
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(j.error || `服务器返回 ${res.status}`), { status: res.status });
      return j;
    } catch (e) {
      if (e.status) throw e;
      throw Object.assign(new Error('连不上存档服务器'), { status: 0 });
    } finally {
      clearTimer(t);
    }
  }

  async function login() {
    const code = await tapLoginCode(getTap);
    if (!code) throw Object.assign(new Error('没有登录 TapTap，暂不备份到服务器'), { status: 0, noTap: true });
    st.via = 'taptap';
    const r = await request('POST', '/v1/login', { code }, null);
    ls(TOKEN_KEY, r.token);
    ls(PLAYER_KEY, JSON.stringify(r.player));
    st.player = r.player;
    return r;
  }

  /** 带登录的调用：没令牌先登录；令牌过期自动重登一次。 */
  async function api(method, path, body) {
    if (!ls(TOKEN_KEY)) await login();
    try {
      return await request(method, path, body);
    } catch (e) {
      if (e.status !== 401) throw e;
      ls(TOKEN_KEY, null);
      await login();
      return request(method, path, body);
    }
  }

  async function init() {
    if (!base()) { st.phase = 'off'; emit(); return status(); }
    if (initPromise) return initPromise;
    initPromise = (async () => {
      st.phase = 'connecting';
      st.lastCheckAt = now();
      emit();
      try {
        const me = await api('GET', '/v1/me');
        st.player = me.player || st.player;
        st.remote = me.save || null;
        st.error = '';
        st.phase = st.remote?.summary && cloudAhead(st.remote.summary, store.summary()) ? 'ahead' : 'ready';
      } catch (e) {
        st.error = e.message || '未知错误';
        st.phase = e.noTap ? 'notap' : 'error';
      }
      // 服务器上还没有、或者比本机旧：连上就补传一份（老玩家第一次打开新版、只停在首页也能备份上）
      if (st.phase === 'ready' && store.summary().n > 0 && (!st.remote?.summary || JSON.stringify(st.remote.summary.s || {}) !== JSON.stringify(store.summary().s || {}))) st.dirty = true;
      emit();
      if (st.phase === 'ready' && st.dirty) schedule(SERVER_MIN_GAP_MS);
      return status();
    })();
    try { return await initPromise; } finally { initPromise = null; }
  }

  function schedule(gap) {
    if (st.phase !== 'ready') return;
    if (timer) clearTimer(timer);
    const wait = Math.max(0, st.lastUploadAt + gap - now());
    timer = setTimer(() => { timer = null; upload().catch(() => {}); }, wait);
  }

  async function upload({ force = false } = {}) {
    if (!base()) return { ok: false, reason: '没有配置存档服务器' };
    if (st.phase !== 'ready' && !force) { st.dirty = true; return { ok: false, reason: st.phase === 'ahead' ? '服务器进度更多，先找回' : '服务器暂不可用' }; }
    if (st.busy) { st.dirty = true; return { ok: false, reason: '正在上传' }; }
    if (now() - st.lastUploadAt < SERVER_MIN_GAP_MS) { st.dirty = true; schedule(SERVER_MIN_GAP_MS); return { ok: false, reason: '上传太频繁，稍后自动补传' }; }
    st.busy = true;
    st.dirty = false;
    st.lastUploadAt = now();
    emit();
    try {
      const bundle = { ...store.exportBundle(now()), ver: gameVersion() };
      const r = await api('PUT', '/v1/save', { bundle, summary: store.summary(bundle) });
      st.remote = { id: r.id, savedAt: r.savedAt, summary: store.summary(bundle) };
      st.lastSyncAt = now();
      st.error = '';
      st.phase = 'ready';
      return { ok: true };
    } catch (e) {
      st.error = e.message || '未知错误';
      st.dirty = true;
      if (e.status === 0 || e.status >= 500) st.phase = 'error';
      return { ok: false, reason: st.error };
    } finally {
      st.busy = false;
      emit();
      if (st.dirty && st.phase === 'ready' && !timer) schedule(SERVER_IDLE_GAP_MS);
    }
  }

  /** 本机存档变了。urgent：手动存档、一世结束、突破这类，尽快传。 */
  function markDirty(urgent = false) {
    if (!base()) return;
    st.dirty = true;
    if (['error', 'off', 'notap'].includes(st.phase) && now() - st.lastCheckAt > SERVER_RETRY_MS) { init().catch(() => {}); return; }
    if (st.phase !== 'ready') return;
    if (urgent) schedule(SERVER_MIN_GAP_MS);
    else if (!timer) schedule(SERVER_IDLE_GAP_MS);
  }

  /** 切后台：能传就马上传。 */
  function flushSoon() {
    if (st.phase === 'ready' && st.dirty && !st.busy && now() - st.lastUploadAt >= SERVER_MIN_GAP_MS) upload().catch(() => {});
  }

  /** 从服务器找回：合并进本机（decide 处理两边都有的玉简），然后恢复正常备份。 */
  async function restore(decide) {
    const r = await api('GET', '/v1/save');
    const bundle = r.save?.bundle;
    if (!bundle || bundle.kind !== 'wendao-cloud') throw new Error('服务器上没有可用的存档');
    const result = await store.mergeBundle(bundle, decide);
    st.phase = 'ready';
    st.error = '';
    st.dirty = true;
    emit();
    schedule(SERVER_MIN_GAP_MS);
    return result;
  }

  /** 玩家选「以本机为准」：恢复备份（服务器照样留着旧的几份）。 */
  function useLocal() {
    st.phase = 'ready';
    st.dirty = true;
    emit();
    schedule(SERVER_MIN_GAP_MS);
    return true;
  }

  return { init, upload, markDirty, flushSoon, restore, useLocal, status, api };
}
