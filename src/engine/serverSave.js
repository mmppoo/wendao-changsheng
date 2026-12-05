/**
 * v10.0.6 账号存档（照网游做法）：账号的全部进度以自家服务器为准，手机上只是缓存。
 *
 * - 身份：只认 TapTap 账号（tap.login 一次性码 → 服务器换固定玩家号）。
 * - 打开游戏：登录 → 看服务器上有没有这个账号的存档 → 决定这次以谁为准（decideLaunch）→ 同步完才能进游戏。
 * - 本机缓存记着「是哪个玩家号的」「有没有还没传上去的改动」「上次同步到服务器第几份」：
 *   · 被系统杀掉、还没来得及传：下次打开，本机有未传改动、而且服务器还是上次那份 → 以本机为准补传；
 *   · 别的手机后来又存过（服务器那份变了）→ 以服务器为准；
 *   · 同一台手机换了账号 → 本机缓存不算这个账号的，以服务器为准（服务器没有就从空开始）。
 * - 老玩家第一次升级（服务器上还没有存档）：本机进度 + TapTap 云存档里的老进度合并一次（onMigrate），传上服务器。之后不再合并。
 * - 上传带「上次同步的存档号」，服务器发现被别的手机抢先存过会拒绝（409），这时以服务器为准。
 */

export const SERVER_MIN_GAP_MS = 70 * 1000;
export const SERVER_IDLE_GAP_MS = 3 * 60 * 1000;
/** v10.0.7 手机存不了东西（存档只在内存里）时：15 秒传一次，关掉前没传的就真丢了。 */
export const SERVER_VOLATILE_GAP_MS = 15 * 1000;
/** 切后台时：离上次上传超过 10 秒就马上传。 */
export const SERVER_FLUSH_GAP_MS = 10 * 1000;
export const SERVER_RETRY_MS = 60 * 1000;
/** v10.0.8 打开游戏登录同步：临时出错自动再试，最多 3 次。 */
export const CONNECT_TRIES = 3;
export const CONNECT_WAITS_MS = [500, 1500];
/** TapTap 登录、读老云存档最多等多久。 */
export const TAP_LOGIN_TIMEOUT_MS = 15000;
export const MIGRATE_TIMEOUT_MS = 2000;

const TOKEN_KEY = 'wendao.v3.token';
const PLAYER_KEY = 'wendao.v3.player';
const OWNER_KEY = 'wendao.v3.owner';
const DIRTY_KEY = 'wendao.v3.dirty';
const BASE_KEY = 'wendao.v3.baseId';

function meta(name) {
  try { return document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || ''; } catch { return ''; }
}
/*
 * v10.0.7 登录凭证、玩家号、同步标记的存取：
 * - 先写进内存（这次打开期间一定读得到），再写手机存储；读的时候内存优先。
 * - 手机存储用存档同一套（网页存储 + TapTap 容器存储双写，见 save.js）：有的手机游戏内浏览器根本存不了东西，
 *   以前凭证只写网页存储，一存就丢，登录成功了下一步却被当成没登录，玩家怎么都进不去。
 */
const mem = new Map();
let backing = null;
/** 用存档的存储（网页存储 + TapTap 容器存储）来存凭证；createServerSync 时自动接上。 */
export function useSaveBacking(storage) { backing = storage && typeof storage.getItem === 'function' ? storage : null; }
function store0() {
  if (backing) return backing;
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}
function ls(k, v) {
  const key = String(k);
  if (v === undefined) {
    if (mem.has(key)) return mem.get(key);
    try { return store0()?.getItem(key) ?? null; } catch { return null; }
  }
  mem.set(key, v === null ? null : String(v));
  try {
    const st = store0();
    if (v === null) st?.removeItem(key); else st?.setItem(key, String(v));
  } catch { /* 手机存不了：内存里那份照样能用 */ }
  return null;
}
/** 当前登录凭证（报错、反馈带上）。 */
export function authToken() { return ls(TOKEN_KEY); }
/** 测试用：清掉内存里的那份。 */
export function _resetMem() { mem.clear(); backing = null; }

export function apiBase() {
  return String(ls('wendao.v3.apiBase') || meta('wendao-api-base') || '').replace(/\/+$/, '');
}
export function gameVersion() { return meta('wendao-version') || 'dev'; }
export function currentPlayer() { try { return JSON.parse(ls(PLAYER_KEY) || 'null'); } catch { return null; } }

/**
 * 打开游戏时以谁为准（纯函数，方便测）。
 * me：服务器给的玩家号；remote：服务器上最新一份 { id } 或 null；owner：本机缓存属于哪个玩家号；dirty：本机有没有未传改动；baseId：本机上次同步到的服务器存档号。
 * 返回 'download' 用服务器的 / 'same' 本机就是服务器那份（不用再下载）/ 'upload' 本机补传 / 'migrate' 老玩家首次合并上传 / 'fresh' 换了账号且服务器没有：清空本机再合并 TapTap 云端。
 */
export function decideLaunch({ me, remote, owner, dirty, baseId }) {
  const mine = owner != null && owner !== '' && String(owner) === String(me);
  if (remote) {
    if (mine && Number(baseId) === Number(remote.id)) return dirty ? 'upload' : 'same';
    return 'download';
  }
  if (owner == null || owner === '' || mine) return 'migrate';
  return 'fresh';
}

/** v10.0.8 容器有时晚几秒才把 tap 准备好：最多等 8 秒。 */
export const TAP_WAIT_MS = 8000;
async function waitTap(getTap) {
  const has = () => { const t = getTap(); return t && typeof t.login === 'function' ? t : null; };
  for (let waited = 0; !has() && waited < TAP_WAIT_MS; waited += 250) await new Promise((r) => setTimeout(r, 250));
  return has();
}
async function tapLoginCode(getTap) {
  const tap = await waitTap(getTap);
  if (!tap) return null;
  return new Promise((resolve) => {
    let done = false;
    const fin = (v) => { if (!done) { done = true; resolve(v); } };
    try { tap.login({ success: (r) => fin(r?.code || null), fail: () => fin(null) }); } catch { fin(null); }
    const tm = setTimeout(() => fin(null), TAP_LOGIN_TIMEOUT_MS);
    tm?.unref?.();
  });
}

export function createServerSync({
  store, getTap = () => globalThis.tap || globalThis.TapTapH5 || null, fetchFn = (...a) => fetch(...a),
  now = () => Date.now(), setTimer = setTimeout, clearTimer = clearTimeout, onStatus = null, base = apiBase,
  onMigrate = async () => {}, onReplaced = () => {}, onAccountSwitched = () => {},
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
} = {}) {
  // 一次打开只建一个；建的时候从手机存储重新读（内存那份只管这次打开）
  mem.clear();
  useSaveBacking(store?.storage || null);
  const volatile = Boolean(store?.ephemeral);
  const MIN_GAP = volatile ? SERVER_VOLATILE_GAP_MS : SERVER_MIN_GAP_MS;
  const IDLE_GAP = volatile ? SERVER_VOLATILE_GAP_MS : SERVER_IDLE_GAP_MS;
  const st = {
    phase: base() ? 'idle' : 'off', // off 没配服务器 / idle / connecting / ready / notap 没登录 TapTap / error 连不上
    player: currentPlayer(),
    lastUploadAt: 0,
    lastSyncAt: 0,
    lastTryAt: 0,
    error: '',
    busy: false,
    launch: '', // 这次打开是怎么同步的
  };
  let timer = null;
  let connecting = null;
  let bg = null; // 进游戏后后台那次上传
  let bgVerify = null; // 老玩家后台核对账号
  const emit = () => { try { onStatus?.(status()); } catch { /* ignore */ } };
  const status = () => ({ phase: st.phase, player: st.player, lastSyncAt: st.lastSyncAt, error: st.error, busy: st.busy, dirty: ls(DIRTY_KEY) === '1', launch: st.launch });

  async function request(method, path, body, token = ls(TOKEN_KEY)) {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    // 上传整份存档（最大的五六百 KB）慢网要久一点
    const t = setTimer(() => ctl?.abort(), method === 'PUT' ? 45000 : 20000);
    try {
      const res = await fetchFn(base() + path, {
        method,
        headers: { 'Content-Type': 'application/json', 'X-Wendao-Ver': gameVersion(), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: ctl?.signal,
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(j.error || `服务器返回 ${res.status}`), { status: res.status });
      return j;
    } catch (e) {
      if (e.status) throw e;
      throw Object.assign(new Error('网络连接失败'), { status: 0 });
    } finally {
      clearTimer(t);
    }
  }

  async function login() {
    const code = await tapLoginCode(getTap);
    if (!code) throw Object.assign(new Error('没有登录 TapTap'), { status: 0, noTap: true });
    const r = await request('POST', '/v1/login', { code }, null);
    ls(TOKEN_KEY, r.token);
    ls(PLAYER_KEY, JSON.stringify(r.player));
    st.player = r.player;
    return r;
  }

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

  async function download() {
    const r = await api('GET', '/v1/save');
    const bundle = r.save?.bundle;
    if (!bundle || bundle.kind !== 'wendao-cloud') throw new Error('服务器上的存档读不出来');
    store.replaceWithBundle(bundle);
    // 10.0.6 以前传上去的老格式（只有自动存档 + 玉简）：把玉简里不同的人物变成角色，只做这一次
    if ((Number(bundle.v) || 1) < 2) store.migrateLegacySlots();
    ls(BASE_KEY, String(r.save.id));
    ls(DIRTY_KEY, null);
    ls(OWNER_KEY, String(st.player?.no ?? ''));
    st.lastSyncAt = now();
    try { onReplaced(); } catch { /* ignore */ }
  }

  // 每次本机存档变了加一；上传期间又存过（号变了）就不能清「有未传改动」，否则最后那一步没传上去
  let rev = 0;
  async function pushNow() {
    const rev0 = rev;
    const bundle = { ...store.exportBundle(now()), ver: gameVersion() };
    const baseId = ls(BASE_KEY);
    const r = await api('PUT', '/v1/save', { bundle, summary: store.summary(bundle), ...(baseId ? { baseId: Number(baseId) } : {}) });
    ls(BASE_KEY, String(r.id));
    ls(OWNER_KEY, String(st.player?.no ?? ''));
    if (rev === rev0) ls(DIRTY_KEY, null);
    st.lastSyncAt = now();
    st.lastUploadAt = now();
  }

  /**
   * 打开游戏这一趟（v10.0.8 提速：正常 1～2 秒进大厅）。出错抛出，带上卡在哪一步。返回进游戏后要不要在后台上传。
   * - 老玩家（本机有上次的登录凭证）：直接拿凭证问服务器进度（服务器 1 毫秒回），不等 TapTap 换号（中位 0.5 秒、慢的 2～7 秒）；
   *   进去以后后台再用 TapTap 登录核对一次账号，换了账号才切过去（verifyAccount）。
   * - 新玩家：TapTap 登录换号，登录结果里已经带了服务器进度，不再多问一次。
   * - 上传一律放到进游戏之后在后台做；只有「服务器上的更新」必须先下载下来才能进。
   */
  async function syncOnce(stepRef) {
    let me = null;
    stepRef.fast = false;
    if (ls(TOKEN_KEY) && currentPlayer()?.no) {
      stepRef.step = 'me';
      try {
        me = await request('GET', '/v1/me');
        stepRef.fast = true;
      } catch (e) {
        if (e.status !== 401) throw e;
        ls(TOKEN_KEY, null); // 凭证过期：走正常登录
      }
    }
    if (!me) {
      // 每次没凭证都用当前的 TapTap 账号登录（手机上换了 TapTap 账号，不能沿用上一个人的）
      stepRef.step = 'login';
      const r = await login();
      me = { player: r.player, save: r.save };
    }
    st.player = me.player || st.player;
    const action = decideLaunch({ me: st.player?.no, remote: me.save, owner: ls(OWNER_KEY), dirty: ls(DIRTY_KEY) === '1', baseId: ls(BASE_KEY) });
    st.launch = action;
    stepRef.step = action;
    if (action === 'download') { await download(); return false; }
    // 本机就是服务器那份：不用再下载。保险起见本机得真有存档（被系统清过就照样下载）
    if (action === 'same') {
      let has = false;
      try { has = Boolean(store.storage?.getItem('wendao.v3.meta')); } catch { /* ignore */ }
      if (has) { st.lastSyncAt = now(); return false; }
      st.launch = 'download';
      await download();
      return false;
    }
    if (action === 'upload') return true;
    if (action === 'fresh') store.replaceWithBundle({ kind: 'wendao-cloud', meta: null, slots: {} });
    ls(BASE_KEY, null);
    ls(OWNER_KEY, String(st.player?.no ?? ''));
    ls(DIRTY_KEY, '1');
    // 读 TapTap 老云存档：最多等 2 秒；没读完也先进游戏，读到了后台并进来再传（新玩家本来就没有）
    let mt = null;
    await Promise.race([
      Promise.resolve().then(() => onMigrate(action)).catch(() => {}),
      new Promise((r) => { mt = setTimeout(r, MIGRATE_TIMEOUT_MS); }),
    ]);
    clearTimeout(mt);
    return true;
  }

  /** 老玩家先进了游戏：后台用 TapTap 登录核对账号。是同一个人就换个新凭证；换了 TapTap 账号就切过去（重开）。 */
  async function verifyAccount() {
    try {
      const code = await tapLoginCode(getTap);
      if (!code) return;
      const r = await request('POST', '/v1/login', { code }, null);
      if (!r?.token || !r.player) return;
      if (String(r.player.no) !== String(st.player?.no)) {
        st.phase = 'switching'; // 停住上传：不能把上一个账号的进度传给新账号
        if (timer) { clearTimer(timer); timer = null; }
        ls(TOKEN_KEY, r.token);
        ls(PLAYER_KEY, JSON.stringify(r.player));
        st.player = r.player;
        emit();
        try { onAccountSwitched(r.player); } catch { /* ignore */ }
        return;
      }
      ls(TOKEN_KEY, r.token);
      ls(PLAYER_KEY, JSON.stringify(r.player));
    } catch { /* 核对失败不影响游戏：下次打开再核对 */ }
  }

  /** 临时性的错误（断网、超时、服务器忙、TapTap 一次性码校验没过）：自动再试。 */
  const transient = (e) => e.noTap || !e.status || e.status >= 500 || e.status === 429 || e.status === 401 || e.status === 409;

  /** 登录并同步（打开游戏时、断线重连时）。成功后 phase=ready。 */
  async function connect() {
    if (!base()) { st.phase = 'off'; emit(); return status(); }
    if (connecting) return connecting;
    connecting = (async () => {
      st.phase = 'connecting';
      st.lastTryAt = now();
      emit();
      const t0 = now();
      const stepRef = { step: '' };
      let lastErr = null;
      let tries = 0;
      let push = false;
      for (let i = 0; i < CONNECT_TRIES; i++) {
        tries = i + 1;
        try {
          push = await syncOnce(stepRef);
          lastErr = null;
          break;
        } catch (e) {
          lastErr = e;
          // 手机里根本没有 TapTap 登录接口：再试也没用，交给外面处理
          if (e.noTap && !getTap()) break;
          if (!transient(e) || i === CONNECT_TRIES - 1) break;
          await sleep(CONNECT_WAITS_MS[i] ?? 4000);
        }
      }
      if (!lastErr) {
        st.error = '';
        st.phase = 'ready';
        report('login', 'ok', { ms: now() - t0, tries, launch: st.launch, fast: stepRef.fast });
        // 进游戏之后后台上传（补传、老玩家首次升级、新玩家第一份），不让玩家等
        if (push || ls(DIRTY_KEY) === '1') { st.lastUploadAt = 0; bg = Promise.resolve().then(() => upload(0)).catch(() => {}); }
        if (stepRef.fast) bgVerify = verifyAccount();
      } else {
        st.error = lastErr.message || '未知错误';
        st.phase = lastErr.noTap ? 'notap' : 'error';
        report('login', 'fail', { step: stepRef.step, err: st.error, status: lastErr.status ?? null, tries, ms: now() - t0, volatile, noTap: Boolean(lastErr.noTap), hasTap: Boolean(getTap()) });
      }
      emit();
      return status();
    })();
    try { return await connecting; } finally { connecting = null; }
  }

  /** 登录成功 / 失败报给服务器（不用登录也能报），方便查谁进不去、卡在哪一步。失败不影响游戏。 */
  function report(kind, name, data) {
    try {
      const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
      Promise.resolve(fetchFn(base() + '/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Wendao-Ver': gameVersion(), ...(ls(TOKEN_KEY) ? { Authorization: `Bearer ${ls(TOKEN_KEY)}` } : {}) },
        body: JSON.stringify({ ver: gameVersion(), dev: ua.slice(0, 160), events: [{ k: kind, n: name, t: now(), d: data }] }),
      })).catch(() => {});
    } catch { /* ignore */ }
  }

  function schedule(gap) {
    if (st.phase !== 'ready') return;
    if (timer) clearTimer(timer);
    const wait = Math.max(0, st.lastUploadAt + gap - now());
    timer = setTimer(() => { timer = null; upload().catch(() => {}); }, wait);
  }

  async function upload(gap = MIN_GAP) {
    if (st.phase !== 'ready') return { ok: false, reason: '还没连上服务器' };
    if (st.busy) return { ok: false, reason: '正在上传' };
    if (now() - st.lastUploadAt < gap) { schedule(MIN_GAP); return { ok: false, reason: '稍后自动上传' }; }
    st.busy = true;
    emit();
    try {
      await pushNow();
      st.error = '';
      return { ok: true };
    } catch (e) {
      st.lastUploadAt = now();
      st.error = e.message || '未知错误';
      if (e.status === 409) {
        // 别的手机抢先存过：以服务器为准
        try { await download(); st.error = ''; } catch (e2) { st.error = e2.message; }
      } else if (e.status === 0 || e.status >= 500) {
        st.phase = 'error';
      }
      return { ok: false, reason: st.error };
    } finally {
      st.busy = false;
      emit();
      if (ls(DIRTY_KEY) === '1' && st.phase === 'ready' && !timer) schedule(IDLE_GAP);
    }
  }

  /** 本机存档变了：记下「有未传改动」，按节奏上传。urgent：一世结束、突破这类，尽快。 */
  function markDirty(urgent = false) {
    if (!base()) return;
    rev++;
    ls(DIRTY_KEY, '1');
    if (st.phase === 'error' && now() - st.lastTryAt > SERVER_RETRY_MS) { connect().catch(() => {}); return; }
    if (st.phase !== 'ready') return;
    if (urgent) schedule(MIN_GAP);
    else if (!timer) schedule(IDLE_GAP);
  }

  /** 切后台：能传就马上传。 */
  function flushSoon() {
    const gap = volatile ? 0 : SERVER_FLUSH_GAP_MS; // 存不了东西的手机：切后台一律马上传
    if (st.phase === 'ready' && ls(DIRTY_KEY) === '1' && !st.busy && now() - st.lastUploadAt >= gap) upload(gap).catch(() => {});
  }

  /** 等后台上传、账号核对做完（测试和切后台用）。 */
  const whenIdle = async () => { await bg; await bgVerify; };
  return { connect, upload, markDirty, flushSoon, status, api, whenIdle, enabled: () => Boolean(base()) };
}
