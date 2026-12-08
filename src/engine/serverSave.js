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
 * - v10.0.19 两条线路（apiRoute.js）：主地址连不上就自动换备用地址。
 */
import { cloudAhead } from './cloud.js';
import { activeBase, switchRoute, routeName, mainBase, backupBase, onBackup, useMain, useBackup, phoneOffline, maybeProbeMain, FAST_FAIL_MS } from './apiRoute.js';

export const SERVER_MIN_GAP_MS = 70 * 1000;
export const SERVER_IDLE_GAP_MS = 3 * 60 * 1000;
/** v10.0.7 手机存不了东西（存档只在内存里）时：15 秒传一次，关掉前没传的就真丢了。 */
export const SERVER_VOLATILE_GAP_MS = 15 * 1000;
/** 切后台时：离上次上传超过 10 秒就马上传。 */
export const SERVER_FLUSH_GAP_MS = 10 * 1000;
export const SERVER_RETRY_MS = 60 * 1000;
/** v10.0.8 打开游戏登录同步：临时出错自动再试，最多 3 次。 */
export const CONNECT_TRIES = 3;
export const CONNECT_WAITS_MS = [300, 1000];
/** v10.0.14 打开游戏登录的总时限：超过就先亮出「重试」，后台接着连（不让玩家在登录页干等一分钟）。 */
export const CONNECT_BUDGET_MS = 14000;
/**
 * v10.0.14 一次请求最多等多久：取进度 6 秒（另有 2.5 秒并行再发）、登录 9 秒（服务器向 TapTap 换码最多 4 秒，再加隧道和弱网来回）；
 * 存档下载、上传和以前一样 45 秒。
 * 复审：固定时限会把「每次都比时限慢一点」的人永远挡在外面——所以取进度、登录一旦真的等满超时，
 * 这次打开里后面的请求就放宽（×1.5、×2；登录最多 18 秒），慢网多等一会儿也能进。
 */
export const REQ_TIMEOUT_MS = 6000;
export const LOGIN_TIMEOUT_MS = 9000;
export const DOWNLOAD_TIMEOUT_MS = 45000;
export const UPLOAD_TIMEOUT_MS = 45000;
export const SLOW_STEPS = [1, 1.5, 2];
/** v10.0.14 取进度发出 2.5 秒还没回：再并行发一个，谁先回用谁（隧道连接被重置、弱网丢包时不用等满超时）。 */
export const HEDGE_MS = 2500;
/** 登录失败后自动重连的间隔（断网、服务器忙；TapTap 拒绝授权不自动重试，免得反复弹窗）。 */
export const AUTO_RECONNECT_MS = [5000, 10000, 20000, 30000];
/** 自动重连最多几次（约 4 分钟）；之后等玩家点重试、切回前台或网络恢复。 */
export const AUTO_RECONNECT_MAX = 10;

/** TapTap 登录每次最多等多久（v10.0.14 由 15 秒改 4 秒；晚到的结果留着给下一次用，不重复调用）。 */
export const TAP_LOGIN_TIMEOUT_MS = 4000;
/** 新玩家 / 老玩家首次升级：等 TapTap 老云存档最多多久（等不到先进游戏，后台继续、以后每次打开再试）。 */
export const LEGACY_LIST_WAIT_MS = 800;
/** 快速进入后核对账号：TapTap 登录拿不到时最多试几次、每次隔多久。 */
export const VERIFY_TRIES = 6;
export const VERIFY_WAITS_MS = [3000, 10000, 30000, 30000, 60000];

const TOKEN_KEY = 'wendao.v3.token';
const PLAYER_KEY = 'wendao.v3.player';
const OWNER_KEY = 'wendao.v3.owner';
const DIRTY_KEY = 'wendao.v3.dirty';
const BASE_KEY = 'wendao.v3.baseId';
/** v10.0.8 服务器开关和公告（登录、取进度时服务器带回来）：{ fast, notice } */
const CFG_KEY = 'wendao.v3.cfg';
/** v10.0.8 上次上传的编号（回包丢了时认得出服务器那份是自己传的）、TapTap 老云存档没并完、快速进入切换账号记录 */
const PUSH_KEY = 'wendao.v3.pushId';
const LEGACY_KEY = 'wendao.v3.legacyPending';
const SWITCH_KEY = 'wendao.v3.switches';
/** v10.0.9 修复登录时把旧凭证挪到这里：万一修复后发现换了账号，还能先把上一个账号没传的进度传给他自己。 */
const PREV_TOKEN_KEY = 'wendao.v3.prevToken';
/**
 * v10.0.14 换号存底：本机进度属于上一个账号、还有没传上去的改动，而这次要用别的账号的存档覆盖本机时，
 * 先把整份本机进度连同那个账号的凭证、存档号存到 wendao.v3.orphan.<玩家号>，之后能传就替他传，
 * 他自己再登录时并回去。（独立审查复现：慢路径换号 + 补传失败 / 旧凭证过期时，上一个账号这段进度会永久丢失）
 */
const ORPHAN_KEY = (id) => `wendao.v3.orphan.${id}`;
const ORPHANS_KEY = 'wendao.v3.orphans';
// v10.0.20 同一账号「被服务器那份替换掉的本机进度」（别的手机存过、回包丢了等）：覆盖前先存底。
// 只有手机那份确实有服务器那份没有的进度时才在本机留一份（最多 2 份、7 天过期）并问玩家；其余只传到服务器另存（传不上才在本机悄悄留一份），不打扰。
const REPLACED_KEY = 'wendao.v3.replaced';
const REPLACED_ITEM = (id) => `wendao.v3.replaced.${id}`;
const REPLACED_ASK_KEY = 'wendao.v3.replacedAsk'; // 还没问过、或玩家还没明确回答的
export const REPLACED_MAX = 2;
export const REPLACED_TTL_MS = 7 * 24 * 3600 * 1000;
/**
 * 本机进度的「血统」标记：存底时记下一个随机号，本机被别的存档整份换掉（下载、清空）时清掉。
 * 本机标记还等于某个存底的号 = 本机就是从那个存底接着玩的（存底没有新东西）。
 */
const LOCAL_TAG_KEY = 'wendao.v3.localTag';
function readCfg() { try { const c = JSON.parse(ls(CFG_KEY) || 'null'); return c && typeof c === 'object' ? c : {}; } catch { return {}; } }
function saveCfg(c) { if (c && typeof c === 'object') ls(CFG_KEY, JSON.stringify({ fast: c.fast !== false, notice: String(c.notice || '').slice(0, 200) })); }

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
let liveAuth = null;
/** v10.0.11 给运营记录用的「凭证 + 玩家号」：只在同步好了、没在切账号、本机进度确实属于这个玩家号时给，否则 null。 */
export function onlineAuth() { try { return liveAuth ? liveAuth() : null; } catch { return null; } }
/** 测试用：清掉内存里的那份。 */
export function _resetMem() { mem.clear(); backing = null; _resetTapQueue(); }

export function apiBase() {
  // v10.0.19 当前线路的地址（主地址连不上时是备用地址）
  return activeBase();
}

/**
 * v10.0.19 连不上时的自检：分别试主地址、备用地址、TapTap 网站，看到底是哪一段不通。
 * 每项最多等 5 秒；结果是耗时毫秒，-1 表示不通，null 表示没测（没配地址）。
 */
export async function diagnose({ fetchFn = (...a) => fetch(...a), now = () => Date.now() } = {}) {
  const probe = async (url, opts = {}) => {
    if (!url) return null;
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t0 = now();
    let tm = null;
    try {
      await Promise.race([
        fetchFn(url, { cache: 'no-store', signal: ctl?.signal, ...opts }),
        new Promise((_, rej) => { tm = setTimeout(() => { ctl?.abort(); rej(new Error('timeout')); }, 5000); }),
      ]);
      return now() - t0;
    } catch { return -1; } finally { clearTimeout(tm); }
  };
  const a = mainBase(); const b = backupBase();
  // 「手机网络通不通」：取游戏页面自己（TapTap 的资源网址）。真机容器里实测：这个稳定能通，
  // 而 www.taptap.cn 在容器里会被拒（拿它判断会把有网的玩家错说成「没联网」）
  let self = '';
  try { self = /^https?:/.test(globalThis.location?.protocol || '') ? String(globalThis.location.href) : ''; } catch { self = ''; }
  const [ra, rb, rt] = await Promise.all([
    probe(a && `${a}/v1/health`),
    probe(b && `${b}/v1/health`),
    probe(self || 'https://img2-tc.tapimg.com/favicon.ico', { mode: 'no-cors' }),
  ]);
  let online = null;
  try { online = globalThis.navigator?.onLine ?? null; } catch { online = null; }
  return { a: ra, b: rb, t: rt, on: online };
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
/*
 * v10.0.14 TapTap 登录：同一时间只让一个 tap.login 在等；每次最多等 4 秒，到点先报「没有回应」让外面重试或亮出按钮，
 * 但不丢掉那次调用——它晚到的结果（一次性码）留着给下一次用，不重复调用（重复调用拿到的码可能互相作废，TapTap 报 1040029）。
 */
export const TAP_TIMEOUT = Symbol('tap-timeout');
/** 一次 tap.login 挂了这么久还没回：当它卡死了，下一次重新调用（它要是晚到，码照样留着用）。 */
export const TAP_STALE_MS = 10000;
const tapQ = { pending: false, gen: 0, startedAt: 0, waiters: [], spare: null, onSpare: null };
export function _resetTapQueue() { tapQ.pending = false; tapQ.gen++; tapQ.startedAt = 0; tapQ.waiters = []; tapQ.spare = null; tapQ.onSpare = null; }
function takeSpare() {
  const s = tapQ.spare;
  tapQ.spare = null;
  return s && Date.now() - s.at < 60000 ? s.code : null;
}
/** 拿到一个一次性码：给第一个还在等的人；没人等就留着（并通知外面可以重连了）。 */
function handOut(code) {
  if (!code) return;
  const w = tapQ.waiters.find((x) => !x.done);
  if (w) { tapQ.waiters = tapQ.waiters.filter((x) => x !== w); w.resolve(code); return; }
  tapQ.spare = { code, at: Date.now() };
  try { tapQ.onSpare?.(); } catch { /* ignore */ }
}
async function tapLoginCode(getTap, waitMs = TAP_LOGIN_TIMEOUT_MS) {
  const spare = takeSpare();
  if (spare) return spare;
  const tap = await waitTap(getTap);
  if (!tap) return null;
  return new Promise((resolve) => {
    const w = { done: false, resolve: null };
    let tm = null;
    w.resolve = (v) => { if (w.done) return; w.done = true; clearTimeout(tm); resolve(v); };
    tapQ.waiters.push(w);
    tm = setTimeout(() => { tapQ.waiters = tapQ.waiters.filter((x) => x !== w); w.resolve(TAP_TIMEOUT); }, waitMs);
    tm?.unref?.();
    // 已经有一次 tap.login 在等、而且还不算卡死：跟着等它，不重复调用（重复调用的码可能互相作废）
    if (tapQ.pending && Date.now() - tapQ.startedAt < TAP_STALE_MS) return;
    const gen = ++tapQ.gen;
    tapQ.pending = true;
    tapQ.startedAt = Date.now();
    let fired = false;
    const fin = (code) => {
      if (fired) return;
      fired = true;
      if (gen === tapQ.gen) tapQ.pending = false;
      if (code) { handOut(code); return; }
      // 明确失败（没登录 TapTap、拒绝授权）：这一轮在等的人都告诉一声
      if (gen === tapQ.gen) { const live = tapQ.waiters.filter((x) => !x.done); tapQ.waiters = []; for (const x of live) x.resolve(null); }
    };
    try { tap.login({ success: (r) => fin(r?.code || null), fail: () => fin(null) }); } catch { fin(null); }
  });
}

export function createServerSync({
  store, getTap = () => globalThis.tap || globalThis.TapTapH5 || null, fetchFn = (...a) => fetch(...a),
  now = () => Date.now(), setTimer = setTimeout, clearTimer = clearTimeout, onStatus = null, base = apiBase,
  onMigrate = async () => {}, onReplaced = () => {}, onAccountSwitched = () => {}, onAccountSwitchFailed = () => {},
  onReportQueue = null, // v10.0.14 登录记录当场发不出去（连不上服务器）时交给运营记录队列，存在手机里，连上后补发

  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
} = {}) {
  // 一次打开只建一个；建的时候从手机存储重新读（内存那份只管这次打开）
  mem.clear();
  _resetTapQueue();
  useSaveBacking(store?.storage || null);
  // v10.0.13 现查：手机存储写满、下载的存档只放在内存里时，也按「存不了东西的手机」加快上传
  const isVol = () => Boolean(store?.ephemeral);
  const minGap = () => (isVol() ? SERVER_VOLATILE_GAP_MS : SERVER_MIN_GAP_MS);
  const idleGap = () => (isVol() ? SERVER_VOLATILE_GAP_MS : SERVER_IDLE_GAP_MS);
  // 上传失败（断网、服务器忙）后多久自动再传
  const failGap = () => (isVol() ? SERVER_VOLATILE_GAP_MS : 30 * 1000);
  const st = {
    phase: base() ? 'idle' : 'off', // off 没配服务器 / idle / connecting / ready / notap 没登录 TapTap / error 连不上 / switching 正在切账号
    player: currentPlayer(),
    lastUploadAt: 0,
    lastSyncAt: 0,
    lastTryAt: 0,
    error: '',
    busy: false,
    launch: '', // 这次打开是怎么同步的
    synced: false, // 这次打开有没有同步成功过（成功过就一直能进游戏，后台上传出错不挡人）
    verified: true, // 账号核对过没有（快速进入时先进、后核对）
    legacy: '', // TapTap 老云存档：'' 不用管 / 'wait' 正在找回 / 'pending' 没并完下次再试
  };
  let timer = null;
  let connecting = null;
  let bg = null; // 进游戏后后台那次上传
  let bgVerify = null; // 老玩家后台核对账号
  let bgLegacy = null; // 后台找回 TapTap 老云存档
  let bgOrphan = null; // v10.0.14 后台并回自己的换号存底
  let bgOrphanOther = null; // v10.0.14 后台替别人补传存底
  let inflight = null; // 正在进行的那次上传（含遇到 409 后的下载）
  let retryTimer = null; // 同步过以后掉线：定时重连
  const emit = () => { try { onStatus?.(status()); } catch { /* ignore */ } };
  liveAuth = () => {
    if (st.phase !== 'ready' || !st.synced) return null;
    const token = ls(TOKEN_KEY);
    const no = st.player?.no;
    if (!token || no == null || String(ls(OWNER_KEY)) !== String(no)) return null;
    return { token, no, player: st.player };
  };
  const status = () => ({ phase: st.phase, player: st.player, lastSyncAt: st.lastSyncAt, error: st.error, busy: st.busy, dirty: ls(DIRTY_KEY) === '1', launch: st.launch, notice: String(readCfg().notice || ''), synced: st.synced, verified: st.verified, legacy: st.legacy, autoRetry: Boolean(autoTimer), diag: st.diag || null, via: routeName() });
  let diagBusy = false; // v10.0.19 自检进行中
  let diagAt = -Infinity; // 上次自检的时刻（最多每分钟一次）

  let slow = 0; // 这次打开里取进度、登录等满超时过几次（放宽档位）
  let slowAt = 0; // 上次放宽的时刻（这之前发出的请求再超时不重复放宽）
  const reqLimit = (path) => Math.round((path === '/v1/login' ? LOGIN_TIMEOUT_MS : REQ_TIMEOUT_MS) * SLOW_STEPS[slow]);
  /** 发一个请求。回包读不出来（断在半路）一律当网络失败，绝不当成成功。 */
  async function request(method, path, body, token = ls(TOKEN_KEY), { hedge = false, retried = false, viaBase = '' } = {}) {
    // v10.0.14 取进度：2.5 秒还没回（或第一个很快就断了）就再发一个，谁先回用谁；服务器明确回了错误（401 等）就不再等另一个
    if (hedge && method === 'GET') {
      return new Promise((resolve, reject) => {
        let settled = false; let failures = 0; let started = 0; let tm = null; let firstErr = null;
        const done = (fn, v) => { if (settled) return; settled = true; clearTimeout(tm); fn(v); };
        // v10.0.20 第二个请求发到另一条线路（第一个走主地址就发备用，反之亦然）：线路慢、挂住不回时，另一条先回就用另一条
        const firstRoute = base === apiBase ? routeName() : '';
        const altBase = firstRoute === 'a' ? backupBase() : firstRoute === 'b' ? mainBase() : '';
        const fire = () => {
          started++;
          const alt = started === 2 && altBase ? altBase : '';
          request(method, path, body, token, alt ? { viaBase: alt } : {}).then((v) => {
            // 只有赢的那个（先回来、被采用的）走的是另一条线路，才把以后的线路改成它；输了的晚到回包不改线路
            if (!settled && alt) { if (alt === backupBase()) useBackup(); else if (alt === mainBase()) useMain(); }
            done(resolve, v);
          }, (e) => onFail(e, Boolean(alt)));
        };
        const onFail = (e, isAlt) => {
          // 我们服务器明确拒绝（401 等，回的是我们的回包）：两个请求同一个凭证，结果一样，不用等另一个。
          // 服务器忙（5xx）、太频繁（429）、回的不是我们服务器的回包（转发机或 Cloudflare 的错误页）：都当成没回，等另一个
          if (e && e.status && e.status < 500 && e.status !== 429 && !e.relayBad) { done(reject, e); return; }
          if (!isAlt && !firstErr) firstErr = e; // 都失败时报当前线路的那个错（另一条线路的错误页不当定论）
          failures++;
          if (failures < started) return; // 另一个还在路上
          if (started < 2) { clearTimeout(tm); fire(); } else done(reject, firstErr || e);
        };
        fire();
        tm = setTimeout(() => { if (!settled && started < 2) fire(); }, HEDGE_MS);
      });
    }
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    // 存档上传、下载（最大的五六百 KB）慢网要久一点；登录、取进度 6 秒（v10.0.14 由 20 秒缩短）
    const short = !path.startsWith('/v1/save');
    const limit = short ? reqLimit(path) : (method === 'PUT' ? UPLOAD_TIMEOUT_MS : DOWNLOAD_TIMEOUT_MS);
    const t0 = now();
    const t = setTimer(() => ctl?.abort(), limit);
    // 老手机没有 AbortController：另起一个计时，到点按网络失败算（不会永远等）
    let t2 = null;
    const late = new Promise((_, rej) => { t2 = setTimeout(() => rej(Object.assign(new Error('网络连接失败'), { status: 0 })), limit + 1000); });
    late.catch(() => {});
    const routed = base === apiBase; // 正式运行（没传入固定地址）才启用两条线路
    if (routed) maybeProbeMain(fetchFn); // 走备用期间定时探主地址，通了就换回
    const usedBase = (routed && viaBase) || base();
    try {
      const res = await Promise.race([late, fetchFn(usedBase + path, {
        method,
        headers: { 'Content-Type': 'application/json', 'X-Wendao-Ver': gameVersion(), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: ctl?.signal,
      })]);
      let j = null;
      try { j = await Promise.race([late, res.json()]); } catch { j = null; }
      // relayBad：回的不是我们服务器的回包（转发机或 Cloudflare 的错误页）
      if (!res.ok) throw Object.assign(new Error(j?.error || `服务器返回 ${res.status}`), { status: res.status, body: j && typeof j === 'object' ? j : null, relayBad: !j || typeof j !== 'object' });
      if (!j || typeof j !== 'object') throw Object.assign(new Error('网络连接失败'), { status: 0 });
      return j;
    } catch (e) {
      const sameRoute = routed && usedBase && usedBase === apiBase();
      // v10.0.19 走备用时回的是错误页（转发机或 Cloudflare 出问题）：换回主地址，没重发过就马上用主地址再发一次
      if (e.status && e.relayBad && sameRoute && onBackup()) {
        useMain();
        if (!retried) return request(method, path, body, token, { retried: true });
        throw e;
      }
      if (e.status) throw e;
      // 真的等满了才断（不是一下就断）：说明这台手机网慢，后面放宽
      // 同一时间段里几个请求一起超时（并行取进度两个都等满）只算一次
      if (short && now() - t0 >= limit * 0.8 && t0 >= slowAt) { slow = Math.min(slow + 1, SLOW_STEPS.length - 1); slowAt = now(); }
      // v10.0.19 换线路，只在「很快就被拒」时（网慢等满超时不换；手机自己说没联网也不换）：
      // 换到另一条马上重发一次验证——这次也不通就换回主地址，所以只有备用确实通时才会停在备用上。
      // 并行的几个请求一起失败只换一次（只有用的还是当前线路才换）。存档上传也可以重发：10.0.15 起同一份只会存一次。
      if (sameRoute && !phoneOffline()) {
        if (retried) { if (onBackup()) useMain(); } else if (now() - t0 < FAST_FAIL_MS && switchRoute()) return request(method, path, body, token, { retried: true });
      }
      throw Object.assign(new Error('网络连接失败'), { status: 0 });
    } finally {
      clearTimer(t);
      clearTimeout(t2);
    }
  }
  const bad = (msg) => Object.assign(new Error(msg), { status: 0 });

  /** 用当前手机上的 TapTap 账号登录，返回 { token, player, save, cfg }（不写本机）。 */
  async function tapLogin() {
    const code = await tapLoginCode(getTap);
    // v10.0.14 没回应和明确失败分开说：没回应是容器卡了一下（会自动再试），失败才是真没登录 TapTap
    if (code === TAP_TIMEOUT) throw Object.assign(new Error('TapTap 登录没有回应'), { status: 0, tapTimeout: true });
    if (!code) throw Object.assign(new Error('没有登录 TapTap'), { status: 0, noTap: true });
    const r = await request('POST', '/v1/login', { code }, null);
    if (!r.token || !r.player?.no) throw bad('登录结果不对');
    return r;
  }
  function adopt(r) {
    if (String(st.player?.no ?? '') !== String(r.player?.no ?? '')) freshWriter(); // 换了人：不接上一个人的上传
    ls(TOKEN_KEY, r.token);
    ls(PLAYER_KEY, JSON.stringify(r.player));
    st.player = r.player;
  }

  /** 下载服务器那份替换本机（服务器为准）。token 固定用调用时的那个，中途不换账号。 */
  async function download(token = ls(TOKEN_KEY), who = st.player?.no, reason = 'download') {
    const r = await request('GET', '/v1/save', null, token);
    // 下载途中换了账号：这份是上一个人的，丢掉（绝不能写进本机记成新账号的）
    if (String(st.player?.no) !== String(who)) throw bad('账号已切换');
    const bundle = r.save?.bundle;
    if (!bundle || bundle.kind !== 'wendao-cloud' || !Number.isFinite(Number(r.save?.id))) throw bad('服务器上的存档读不出来');
    // v10.0.20 同一账号、本机还有没传上去的进度：整份换掉之前先存底，绝不直接盖掉。
    // 手机那份确实有服务器那份没有的进度（更多轮回、积分、仙界道行，或某个角色存得更晚）才在本机留一份并问玩家；
    // 手机那份全面落后（比如服务器那份就是它的后续、或只改了在线时间）只传到服务器另存，不打扰玩家。
    if (String(ls(OWNER_KEY)) === String(who) && ls(DIRTY_KEY) === '1') {
      let ahead = true;
      try { ahead = cloudAhead(store.summary(), store.summary(bundle)); } catch { ahead = true; }
      stashReplaced(reason, token, Number(r.save.id), { keepLocal: ahead, ask: ahead });
    }
    ls(LOCAL_TAG_KEY, null); // 本机要整份换掉了，不再是任何存底的后续
    freshWriter();
    store.replaceWithBundle(bundle);
    // 10.0.6 以前传上去的老格式（只有自动存档 + 玉简）：把玉简里不同的人物变成角色，只做这一次
    if ((Number(bundle.v) || 1) < 2) store.migrateLegacySlots();
    ls(BASE_KEY, String(r.save.id));
    ls(DIRTY_KEY, null);
    ls(OWNER_KEY, String(who ?? ''));
    st.lastSyncAt = now();
    try { onReplaced(); } catch { /* ignore */ }
  }

  // 每次本机存档变了加一；上传期间又存过（号变了）就不能清「有未传改动」，否则最后那一步没传上去
  let rev = 0;
  const newPid = () => `${now().toString(36)}${Math.random().toString(36).slice(2, 8)}`.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);
  // v10.0.15 写入身份（照成熟做法「连接身份 + 递增序号」）：这次打开游戏随机一个 w，每次上传序号 q 加一。
  // 回包丢了再传时，服务器认出是同一个身份更后面的一次，直接收下（不再冲突）；同一份重复送到只存一次；迟到的旧包拒收。
  // 本机进度被整份换掉（下载服务器那份、并回存底、换账号、从头开始）时换新身份：换掉之后的进度不能当成之前那些上传的后续。
  let writer = newPid();
  let writerSeq = 0;
  const freshWriter = () => { writer = newPid(); writerSeq = 0; };
  /**
   * 上传本机进度。凭证和玩家号固定用开始时的那个（上传途中换了账号也不会写错人）；
   * 凭证过期（401）不在这里换号重登，交给重新连接（会按「这台手机的进度属于谁」判断）。
   */
  async function pushNow(token = ls(TOKEN_KEY), who = st.player?.no) {
    const rev0 = rev;
    if (!token || who == null) throw Object.assign(new Error('没有登录'), { status: 401 });
    const bundle = { ...store.exportBundle(now()), ver: gameVersion() };
    const baseId = ls(BASE_KEY);
    const pid = newPid();
    rememberPid(pid);
    writerSeq += 1;
    const r = await request('PUT', '/v1/save', { bundle, summary: { ...store.summary(bundle), pid, w: writer, q: writerSeq, ...(st.legacy === 'pending' ? { lp: 1 } : {}) }, ...(baseId ? { baseId: Number(baseId) } : {}) }, token);
    if (!Number.isFinite(Number(r.id))) throw bad('上传结果不对');
    if (String(st.player?.no) !== String(who)) return; // 上传途中切了账号：这次结果不再写进本机
    ls(BASE_KEY, String(r.id));
    ls(OWNER_KEY, String(who));
    if (rev === rev0) ls(DIRTY_KEY, null);
    st.lastSyncAt = now();
    st.lastUploadAt = now();
  }

  /** 记住最近几次上传的编号（回包丢了以后可能又传过几次）。 */
  function recentPids() { try { const a = JSON.parse(ls(PUSH_KEY) || '[]'); return Array.isArray(a) ? a : [String(a)]; } catch { return ls(PUSH_KEY) ? [ls(PUSH_KEY)] : []; } }
  // v10.0.15 8 个改 64 个：网不好时每 30 秒重传一次，8 个只够 4 分钟，之后会认不出自己传上去的那份
  function rememberPid(pid) { ls(PUSH_KEY, JSON.stringify([pid, ...recentPids()].slice(0, 64))); }
  /** 服务器最新那份是不是我自己传的（回包丢了的情况）：是的话认下它的存档号。 */
  function adoptOwnPush(save) {
    const pid = save?.summary?.pid;
    if (pid && recentPids().includes(pid) && String(ls(OWNER_KEY)) === String(st.player?.no)) { ls(BASE_KEY, String(save.id)); return true; }
    return false;
  }

  /**
   * 打开游戏这一趟（v10.0.8：正常 1～2 秒进大厅）。出错抛出，带上卡在哪一步。返回进游戏后要不要在后台上传。
   * - 老玩家（本机有上次的登录凭证、服务器上有他的存档）：直接拿凭证问服务器进度，不等 TapTap 换号；进去后后台用 TapTap 核对账号（verifyAccount），
   *   开始一世之前一定等核对完（whenVerified）。照成熟网游「缓存登录 + 异账号检测」的做法。
   * - 服务器上还没有存档（新玩家、老玩家首次升级）：必须先用 TapTap 登录确认是谁，绝不在没确认的账号上建档、合并老存档。
   * - 上传一律放到进游戏之后在后台做；只有「服务器上的更新」必须先下载下来才能进。
   */
  async function syncOnce(stepRef) {
    let me = null;
    stepRef.fast = false;
    const oldToken = ls(TOKEN_KEY);
    const oldPlayer = currentPlayer();
    if (oldToken && oldPlayer?.no != null) orphanToken.set(String(oldPlayer.no), oldToken);
    const mineDirty = () => ls(DIRTY_KEY) === '1' && oldPlayer?.no != null && String(ls(OWNER_KEY)) === String(oldPlayer.no);
    // 服务器可以关掉快速进入（出问题时不等审核就能退回老办法）
    if (ls(TOKEN_KEY) && oldPlayer?.no && readCfg().fast !== false && !fastBlocked()) {
      stepRef.step = 'me';
      try {
        me = await request('GET', '/v1/me', null, ls(TOKEN_KEY), { hedge: true });
        if (!me.player?.no) throw bad('取进度结果不对');
      } catch (e) {
        if (e.status !== 401) throw e;
        orphanToken.delete(String(oldPlayer.no)); // 过期的凭证替他补传也没用
        ls(TOKEN_KEY, null); // 凭证过期：走正常登录
        me = null;
      }
      if (me && !me.save) {
        // 服务器上还没有这个账号的存档：要先确认是谁。确认之前，本机这个账号自己没传的进度先用他自己的凭证传上去（不然换了人就清掉了）
        if (mineDirty()) { try { await pushNow(ls(TOKEN_KEY), oldPlayer.no); } catch { /* 传不上也不往别人那里写 */ } }
        me = null;
      }
      if (me) {
        // 服务器开关在取进度的回包里：关了就当场改走 TapTap 登录
        if (me.cfg && me.cfg.fast === false) { saveCfg(me.cfg); me = null; } else stepRef.fast = true;
      }
    }
    if (!me) {
      // 用当前的 TapTap 账号登录（手机上换了 TapTap 账号，不能沿用上一个人的）
      stepRef.step = 'login';
      const r = await tapLogin();
      // 换了账号：上一个账号没传的进度，先用他自己的凭证传给他自己（服务器开关关了、快速进入停用都一样）
      if (oldToken && oldPlayer?.no != null && String(r.player.no) !== String(oldPlayer.no) && mineDirty()) {
        try { await pushNow(oldToken, oldPlayer.no); } catch { /* 传不上也不往新账号写 */ }
      }
      adopt(r);
      me = r;
    }
    await rescueOwner(me.player?.no);
    saveCfg(me.cfg);
    st.player = me.player || st.player;
    st.verified = !stepRef.fast;
    return applyLaunch(me, stepRef, ls(TOKEN_KEY));
  }

  /** 存底编号列表（编号 = 玩家号.血统号；同一个账号可以有几份互不包含的存底，一份都不删）。 */
  function orphanList() { try { const a = JSON.parse(ls(ORPHANS_KEY) || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } }
  function readOrphan(id) { try { const j = JSON.parse(store.storage?.getItem(ORPHAN_KEY(id)) || 'null'); return j && j.bundle && j.no != null ? j : null; } catch { return null; } }
  function writeOrphan(id, rec) {
    const raw = JSON.stringify(rec);
    // 写不进手机存储（写满）时 setItemSoft 先放内存：这次打开里进游戏后马上处理（settleOrphans）
    try { if (typeof store.storage?.setItemSoft === 'function') store.storage.setItemSoft(ORPHAN_KEY(id), raw); else store.storage?.setItem(ORPHAN_KEY(id), raw); } catch { /* ignore */ }
  }
  function dropOrphan(id) {
    try { store.storage?.removeItem(ORPHAN_KEY(id)); } catch { /* ignore */ }
    ls(ORPHANS_KEY, JSON.stringify(orphanList().filter((x) => x !== String(id))));
  }
  /**
   * 本机进度属于别的账号（owner）、还有没传的：整份存底（连同他的凭证、本机上次同步到的存档号、血统号）。
   * 本机正是从他之前某份存底接着玩的（血统号相同）：那份是这份的前身，换成这份；其余存底一律保留。
   */
  function stashOrphan(currentNo) {
    const owner = ls(OWNER_KEY);
    if (!owner || String(owner) === String(currentNo)) return;
    let bundle = null;
    try { bundle = store.exportBundle(now()); } catch { bundle = null; }
    if (!bundle || (!bundle.meta && !Object.keys(bundle.slots || {}).length)) return;
    const prev = prevAccount();
    const token = (prev && String(prev.no) === String(owner) ? prev.token : null) || orphanToken.get(String(owner)) || null;
    const oldTag = ls(LOCAL_TAG_KEY);
    const tag = newPid();
    const id = `${owner}.${tag}`;
    writeOrphan(id, { no: String(owner), tag, token: token || null, baseId: ls(BASE_KEY) || null, at: now(), bundle });
    let list = orphanList();
    if (oldTag && list.includes(`${owner}.${oldTag}`)) { dropOrphan(`${owner}.${oldTag}`); list = orphanList(); }
    ls(ORPHANS_KEY, JSON.stringify([...list.filter((x) => x !== id), id]));
    ls(LOCAL_TAG_KEY, tag);
    report('login', 'orphan', { owner: String(owner), now: String(currentNo ?? '') });
  }
  /** v10.0.20 被替换的进度：编号列表（最新的在最后）。 */
  function replacedIds() { try { const a = JSON.parse(ls(REPLACED_KEY) || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } }
  function askIds() { try { const a = JSON.parse(ls(REPLACED_ASK_KEY) || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch { return []; } }
  const memReplaced = new Map(); // 手机存储写不进时只在这次打开里记着（服务器那边另存了一份）；不走「写不进就放内存」，免得整个存储被当成存不了东西
  function readReplaced(id) {
    if (memReplaced.has(String(id))) return memReplaced.get(String(id));
    try { const j = JSON.parse(store.storage?.getItem(REPLACED_ITEM(id)) || 'null'); return j && j.bundle && j.no != null ? j : null; } catch { return null; }
  }
  function dropReplaced(id) {
    memReplaced.delete(String(id));
    try { store.storage?.removeItem(REPLACED_ITEM(id)); } catch { /* ignore */ }
    ls(REPLACED_KEY, JSON.stringify(replacedIds().filter((x) => x !== String(id))));
    ls(REPLACED_ASK_KEY, JSON.stringify(askIds().filter((x) => x !== String(id))));
  }
  /**
   * 过期（7 天）的本机存底删掉，释放手机空间（服务器那边另存的不受影响）。
   * 只删确实读出来、并且过期的：读不出来的（比如 TapTap 容器存储晚到一点）先留着，绝不当成过期删掉。
   */
  function pruneReplaced() {
    for (const id of [...replacedIds(), ...memReplaced.keys()]) {
      const r = readReplaced(id);
      if (r && now() - (Number(r.at) || 0) > REPLACED_TTL_MS) dropReplaced(id);
    }
    const ids = new Set([...replacedIds(), ...memReplaced.keys()]);
    const ask = askIds();
    if (ask.some((x) => !ids.has(x))) ls(REPLACED_ASK_KEY, JSON.stringify(ask.filter((x) => ids.has(x))));
  }
  /**
   * 把本机整份进度存成「被替换的进度」：传到服务器另存（传不上不影响）；keepLocal 时本机也留一份（最多 REPLACED_MAX 份，挤掉最旧的）；
   * ask 时记进「要问玩家」的列表（玩家明确回答之前，每次连上都会再问）。
   * reason：launch 打开游戏时以服务器为准 / conflict 上传撞冲突 / restore 换回时被换下的那份。
   */
  function stashReplaced(reason, token = ls(TOKEN_KEY), serverId = null, { keepLocal = true, ask = false } = {}) {
    let bundle = null;
    try { bundle = store.exportBundle(now()); } catch { bundle = null; }
    if (!bundle || (!bundle.meta && !Object.keys(bundle.slots || {}).length)) return null;
    const id = newPid();
    const rec = { id, no: String(st.player?.no ?? ''), at: now(), reason, baseId: ls(BASE_KEY) || null, serverId, bundle };
    const keepHere = (askIt) => {
      pruneReplaced();
      // 先挤掉旧的再写，少占空间：先挤已经回答过（或不用问）的，都是没回答的才挤最旧的
      let keep = replacedIds().filter((x) => x !== id);
      while (keep.length >= REPLACED_MAX) {
        const asking = new Set(askIds());
        const victim = keep.find((x) => !asking.has(x)) ?? keep[0];
        dropReplaced(victim);
        keep = keep.filter((x) => x !== victim);
      }
      let saved = false;
      try { store.storage?.setItem(REPLACED_ITEM(id), JSON.stringify(rec)); saved = true; } catch { saved = false; }
      if (saved) ls(REPLACED_KEY, JSON.stringify([...replacedIds().filter((x) => x !== id), id]));
      else memReplaced.set(id, rec);
      if (askIt) ls(REPLACED_ASK_KEY, JSON.stringify([...askIds().filter((x) => x !== id), id]));
    };
    if (keepLocal) keepHere(ask);
    report('save', 'replaced', { reason, base: rec.baseId, server: serverId, local: keepLocal ? 1 : 0 });
    // 同时传到服务器另存（手机存不下、以后手机被清了，运营也能替玩家找回）。
    // 本机没留的（判定手机那份更旧）传不上时，在本机悄悄留一份（不问玩家），免得只靠这一次请求保底
    Promise.resolve().then(() => request('POST', '/v1/save/stash', { bundle, reason, baseId: rec.baseId }, token))
      .catch(() => { if (!keepLocal) { try { keepHere(false); } catch { /* ignore */ } } });
    return id;
  }
  /** 被替换的进度列表（给界面看：编号、时间、原因、整份存档），最新的在前。 */
  function replacedList() {
    pruneReplaced();
    const ids = [...new Set([...replacedIds(), ...memReplaced.keys()])];
    return ids.map((id) => readReplaced(id)).filter(Boolean).filter((r) => String(r.no) === String(st.player?.no)).sort((x, y) => (Number(y.at) || 0) - (Number(x.at) || 0));
  }
  /**
   * 还在等玩家回答的那份（同一账号、最新的一份）；没有返回 null。
   * 问之前再比一次：那份已经不比现在本机的新了（比如玩家后来接着玩了好几天），就当已回答，不再问。
   */
  function pendingReplaced() {
    const ask = new Set(askIds());
    for (const r of replacedList()) {
      if (!ask.has(String(r.id))) continue;
      let ahead = true;
      try { ahead = cloudAhead(store.summary(r.bundle), store.summary()); } catch { ahead = true; }
      if (ahead) return r;
      answerReplaced(r.id);
    }
    return null;
  }
  /** 玩家明确选了「用服务器上的」：以后不再问（备份仍留到过期）。 */
  function answerReplaced(id) { ls(REPLACED_ASK_KEY, JSON.stringify(askIds().filter((x) => x !== String(id)))); }
  /**
   * 换回某份被替换的进度：现在的进度先存底（不丢），再整份换成那份，以服务器最新存档号为基础马上上传（有意覆盖）。
   * 只能在已连上、同一账号时换。返回 { ok, uploaded }：ok 表示本机已经换回；没传上去的会自动补传。
   */
  async function restoreReplaced(id) {
    const rec = readReplaced(id);
    if (!rec) return { ok: false, reason: '找不到这份进度' };
    const check = () => {
      if (st.phase !== 'ready' || !st.synced) return '连上服务器后才能换回';
      if (String(rec.no) !== String(st.player?.no)) return '这份进度属于别的账号';
      return '';
    };
    let why = check();
    if (why) return { ok: false, reason: why };
    if (st.busy) { try { await inflight; } catch { /* ignore */ } }
    // 等上传的这段时间里可能断线、换了账号，也可能撞冲突又存了一份新的底：重新看一遍，这份必须还是现在要问的那份
    why = check();
    if (why) return { ok: false, reason: why, again: true };
    if (!readReplaced(id) || pendingReplaced()?.id !== rec.id) return { ok: false, reason: '进度刚刚又同步过', again: true };
    stashReplaced('restore', ls(TOKEN_KEY), Number(ls(BASE_KEY)) || null, { keepLocal: true, ask: false });
    freshWriter();
    store.replaceWithBundle(rec.bundle);
    ls(LOCAL_TAG_KEY, null);
    ls(OWNER_KEY, String(st.player?.no ?? ''));
    ls(DIRTY_KEY, '1');
    rev++; // 正在进行的上传（如果有）不能把这次换回当成已传
    dropReplaced(id);
    try { onReplaced(); } catch { /* ignore */ }
    st.lastUploadAt = 0;
    let u = null;
    try { u = await upload(0); } catch { u = null; }
    return { ok: true, uploaded: Boolean(u?.ok) };
  }

  /** 本次打开里拿到过的各账号凭证（换号前那个账号的，用来替他补传存底）。 */
  const orphanToken = new Map();

  /**
   * 存底的主人就是现在登录的账号（他自己回来了），绝不丢任何一段进度：
   * - 本机就是从这份存底接着玩的（血统号相同）：存底没有新东西，作废；
   * - 服务器还是存底时那份、本机下载后没动过：存底是它的后续，角色位整份换成存底的，跨世进度取大；
   * - 其余（服务器在别处变过、本机下载后又玩过）：两边都留——跨世进度取大，存底里本机没有的原样放回空位，
   *   同一位置两边不一样的放进空角色位；放不下的存底留着，以后有空位再放（没放进新东西就不打扰玩家、不重传）。
   */
  function settleOwnOrphans() {
    if (!st.verified || st.phase !== 'ready') return;
    for (const id of orphanList()) {
      const o = readOrphan(id);
      if (!o) { dropOrphan(id); continue; }
      if (String(o.no) !== String(st.player?.no)) continue;
      try {
        if (o.tag && ls(LOCAL_TAG_KEY) === o.tag) { dropOrphan(id); report('login', 'orphanback', { mode: 'local' }); continue; }
        const untouched = Boolean(o.baseId) && String(o.baseId) === String(ls(BASE_KEY)) && ls(DIRTY_KEY) !== '1';
        let res;
        if (untouched) { freshWriter(); res = store.adoptOrphan(o.bundle); ls(LOCAL_TAG_KEY, null); } else res = store.absorbKeepBoth(o.bundle);
        if (res.changed) {
          ls(OWNER_KEY, String(o.no));
          ls(DIRTY_KEY, '1');
          rev++;
          try { onReplaced(); } catch { /* ignore */ }
          st.lastUploadAt = 0;
          bg = Promise.resolve(bg).catch(() => {}).then(() => upload(0)).catch(() => {});
        }
        // 手机存储写满、刚并进来的只在内存里：先留着存底，等下次打开（本机已是服务器那份）再核对着删
        if (store.ephemeral && res.changed) { /* keep */ }
        else if (!res.left) dropOrphan(id);
        // 放进去一部分：存底只留没放下的位置（玩家删掉刚并进来的角色后不会又被并回来）
        else if (res.n && Array.isArray(res.leftKeys)) {
          const slots = {};
          for (const k of res.leftKeys) if (o.bundle.slots?.[k]) slots[k] = o.bundle.slots[k];
          writeOrphan(id, { ...o, bundle: { ...o.bundle, slots } });
        }
        report('login', 'orphanback', { mode: untouched ? 'adopt' : 'both', left: res.left || 0, n: res.n || 0 });
      } catch { /* 下次再试 */ }
    }
  }
  /** 别人的存底：有他的凭证就替他传（只在确定不会盖掉他别处的新进度时传），传不了就留着等他自己回来。 */
  async function settleOtherOrphans() {
    for (const id of orphanList()) {
      const o = readOrphan(id);
      if (!o) { dropOrphan(id); continue; }
      if (String(o.no) === String(st.player?.no) || !o.token) continue;
      const keep = () => { o.token = null; writeOrphan(id, o); };
      try {
        // 存底时这台手机从没跟他的服务器存档同步过（没有存档号）：服务器上已经有他的存档（可能是别的手机更新的）就不能拿这份去盖
        if (!o.baseId) {
          const me = await request('GET', '/v1/me', null, o.token);
          if (me.save?.id != null) { keep(); report('login', 'orphanwait', { owner: String(o.no) }); continue; }
        }
        const r = await request('PUT', '/v1/save', { bundle: { ...o.bundle, ver: gameVersion() }, summary: { ...store.summary(o.bundle), pid: newPid() }, ...(o.baseId ? { baseId: Number(o.baseId) } : {}) }, o.token);
        if (Number.isFinite(Number(r.id))) { dropOrphan(id); report('login', 'orphanpush', { owner: String(o.no) }); }
      } catch (e) {
        // 被别的手机存过（409）、凭证过期（401）：不再替他传（免得每次打开整份重传），留着等他自己登录时并回去；断网：下次再试
        if (e.status === 401 || e.status === 409) keep();
      }
    }
  }

  /** 存着的「上一个账号」凭证：{ no, token }（修复登录、切换账号没传完时留下，用来替他补传）。 */
  function prevAccount() { try { const j = JSON.parse(ls(PREV_TOKEN_KEY) || 'null'); return j && j.no != null && j.token ? j : null; } catch { return null; } }
  /**
   * 本机进度的主人不是当前账号、还有没传的：有他的凭证就先替他传给他自己（修复登录后换号、切换时断网没传完都靠这个）。
   * 传完（或本机进度已经不是他的）就把存着的凭证清掉。
   */
  async function rescueOwner(currentNo) {
    const owner = ls(OWNER_KEY);
    const prev = prevAccount();
    if (ls(DIRTY_KEY) === '1' && owner && String(owner) !== String(currentNo) && prev && String(prev.no) === String(owner)) {
      const keep = st.player;
      try {
        st.player = { no: prev.no };
        // 复审：这台手机从没跟他的服务器存档同步过（没有存档号）、服务器上却已经有他的存档（别的手机传的）：不能盖，交给存底等他本人回来并
        let skip = false;
        if (!ls(BASE_KEY)) { const me = await request('GET', '/v1/me', null, prev.token); skip = me.save?.id != null; }
        if (!skip) await pushNow(prev.token, prev.no);
      } catch { /* 传不上也不往别人那里写 */ } finally { st.player = keep; }
    }
    if (prev && (String(prev.no) === String(currentNo) || String(ls(OWNER_KEY)) !== String(prev.no) || ls(DIRTY_KEY) !== '1')) ls(PREV_TOKEN_KEY, null);
  }

  /** 这台手机有没有任何本机进度（跨世进度或任何存档位）。 */
  function localHasData() {
    try {
      if (store.storage?.getItem('wendao.v3.meta')) return true;
      const b = store.exportBundle(now());
      return Object.keys(b?.slots || {}).length > 0;
    } catch { return false; }
  }

  /** 按服务器进度和本机情况决定以谁为准并执行。返回进游戏后要不要后台上传。 */
  async function applyLaunch(me, stepRef, token) {
    adoptOwnPush(me.save);
    const action = decideLaunch({ me: st.player?.no, remote: me.save, owner: ls(OWNER_KEY), dirty: ls(DIRTY_KEY) === '1', baseId: ls(BASE_KEY) });
    // v10.0.14 要用别的账号的存档覆盖本机、而本机还有上一个账号没传的进度：先整份存底，绝不直接盖掉
    if ((action === 'download' || action === 'fresh') && ls(DIRTY_KEY) === '1') stashOrphan(st.player?.no);
    st.launch = action;
    stepRef.step = action;
    if (me.save?.summary?.lp) st.legacy = 'pending';
    // 这台手机从没跟服务器同步过（10.0.3 / 10.0.5 升上来），本机有老进度，而这个账号已经在别的手机上传过：
    // 下载服务器那份，再把本机老进度并进来（角色只添不覆盖，跨世进度取大），不能整份删掉
    if (action === 'download' && !ls(OWNER_KEY) && localHasData()) {
      let local = null;
      try { local = store.exportBundle(now()); } catch { local = null; }
      st.launch = 'absorb';
      await download(token, st.player?.no);
      if (local) { try { store.absorbLocal(local); } catch { /* 并不进来也不挡登录 */ } }
      return true;
    }
    if (action === 'download') { await download(token, st.player?.no, 'launch'); return false; }
    // 本机就是服务器那份：不用再下载。保险起见本机得真有存档（被系统清过就照样下载）
    if (action === 'same') {
      let has = false;
      try { has = Boolean(store.storage?.getItem('wendao.v3.meta')); } catch { /* ignore */ }
      if (has) { st.lastSyncAt = now(); return false; }
      st.launch = 'download';
      await download(token, st.player?.no);
      return false;
    }
    if (action === 'upload') return true;
    // 服务器上还没有存档：新玩家 / 老玩家首次升级 / 换了个没玩过的账号
    if (action === 'fresh') { freshWriter(); store.replaceWithBundle({ kind: 'wendao-cloud', meta: null, slots: {} }); ls(LOCAL_TAG_KEY, null); try { onReplaced(); } catch { /* ignore */ } }
    ls(BASE_KEY, null);
    ls(OWNER_KEY, String(st.player?.no ?? ''));
    ls(DIRTY_KEY, '1');
    await legacyMerge(action, LEGACY_LIST_WAIT_MS);
    return true;
  }

  /**
   * 找回 TapTap 老云存档（10.0.3 以前只存在 TapTap 云端的进度）。新版本从不往 TapTap 云端写，老存档永远不会被盖掉，没并完可以一直重试。
   * onMigrate 返回 'none'（没有老存档或不用找回）/ 'done'（找回并合并了）；抛错 = 这次没成功。
   * 打开游戏时最多等 waitMs（0.8 秒，新玩家本来就没有老存档，不让他们干等）：等到了就进；没等到先进游戏，后台接着找回，并记下「没并完」，以后每次打开再试，直到成功。
   */
  async function legacyMerge(action, waitMs) {
    st.legacy = 'wait';
    emit();
    const done = () => { st.legacy = ''; ls(LEGACY_KEY, null); emit(); };
    const inner = Promise.resolve().then(() => onMigrate(action));
    // 超过总上限以后才找回成功，也照样算并完了
    inner.then(done, () => {});
    // 找回本身最多给 60 秒（TapTap 一直不回话也会结束，记成「没并完」下次再试）
    let hard = null;
    const capped = Promise.race([inner, new Promise((_, rej) => { hard = setTimeout(() => rej(new Error('找回超时')), 60000); })]).finally(() => clearTimeout(hard));
    const job = capped.then(done, () => {
      st.legacy = 'pending';
      ls(LEGACY_KEY, '1');
      emit();
    });
    let tm = null;
    const timedOut = await Promise.race([job.then(() => false), new Promise((r) => { tm = setTimeout(() => r(true), waitMs); })]);
    clearTimeout(tm);
    if (timedOut) {
      // 先进游戏，后台继续；记下没并完，万一这次关掉了，下次打开再试
      st.legacy = 'pending';
      ls(LEGACY_KEY, '1');
      bgLegacy = job;
    }
  }

  /** 快速进入出过问题（短时间内连着切换账号）：这台手机先停用快速进入。 */
  function fastBlocked() {
    try { const j = JSON.parse(ls(SWITCH_KEY) || 'null'); return Boolean(j && j.n >= 2 && now() - j.t < 10 * 60 * 1000); } catch { return false; }
  }
  function noteSwitch() {
    let j = null;
    try { j = JSON.parse(ls(SWITCH_KEY) || 'null'); } catch { j = null; }
    const n = j && now() - j.t < 10 * 60 * 1000 ? j.n + 1 : 1;
    ls(SWITCH_KEY, JSON.stringify({ n, t: now() }));
  }

  /**
   * 快速进入后：后台用 TapTap 登录核对账号（成熟网游叫「异账号检测」）。
   * - 同一个人：换上新凭证，核对完成。
   * - 换了人：在本页里切过去（不刷新页面，不会来回刷）：先把上一个账号没传的进度用他自己的凭证传完，再按新账号的服务器进度替换本机。
   * - TapTap 登录拿不到 / 断网：过一会儿再试；没核对完之前照常用上一个账号的凭证传上一个账号自己的进度（不会写到别人那里）。
   */
  async function verifyAccount() {
    for (let i = 0; i < VERIFY_TRIES; i++) {
      if (st.verified || st.phase === 'off') return;
      let r = null;
      try { r = await tapLogin(); } catch { r = null; }
      if (r) {
        if (String(r.player.no) === String(st.player?.no)) {
          adopt(r);
          st.verified = true;
          emit();
          return;
        }
        await switchAccount(r);
        return;
      }
      await sleep(VERIFY_WAITS_MS[i] ?? 30000);
    }
  }

  async function switchAccount(r) {
    st.phase = 'switching';
    if (timer) { clearTimer(timer); timer = null; }
    emit();
    noteSwitch();
    // 1 等所有正在路上的上传（开局那次、定时的、切后台的）结束；上一个账号还有没传的进度：用他自己的凭证传一次（传不上也不往新账号写）
    try { await bg; } catch { /* ignore */ }
    try { await inflight; } catch { /* ignore */ }
    if (ls(DIRTY_KEY) === '1' && String(ls(OWNER_KEY)) === String(st.player?.no)) {
      try { await pushNow(); } catch { /* 下面处理 */ }
      // 还是没传上（断网）：先不切换——一切换本机就换成新账号的了，上一个人这段进度就没了。回登录页，网好了重连再切
      if (ls(DIRTY_KEY) === '1' && String(ls(OWNER_KEY)) === String(st.player?.no)) {
        st.phase = 'error';
        st.synced = false;
        st.error = '换了 TapTap 账号，但上一个账号的进度还没保存上，请检查网络后重新连接';
        report('login', 'switchfail', { err: 'old-unsaved' });
        try { onAccountSwitchFailed(r.player); } catch { /* ignore */ }
        emit();
        return;
      }
    }
    // 2 换成新账号，按新账号的服务器进度来（本机属于上一个人：有就下载，没有就清空从头开始）
    adopt(r);
    saveCfg(r.cfg);
    st.legacy = '';
    ls(LEGACY_KEY, null); // 上一个账号的「老云存档没并完」不带给新账号
    const stepRef = { step: 'switch' };
    let push = false;
    try {
      push = await applyLaunch(r, stepRef, r.token);
      st.phase = 'ready';
      st.error = '';
      st.verified = true; // 切换真正成功了才算核对完
      report('login', 'switch', { launch: st.launch });
      try { onAccountSwitched(r.player); } catch { /* ignore */ }
    } catch (e) {
      // 新账号的进度没取下来：本机已经不能当上一个人的用了，停在出错、回登录页让玩家重连
      st.phase = 'error';
      st.synced = false;
      st.error = e.message || '切换账号失败';
      report('login', 'switchfail', { err: st.error });
      try { onAccountSwitchFailed(r.player); } catch { /* ignore */ }
    }
    emit();
    if (st.phase === 'ready' && (push || ls(DIRTY_KEY) === '1')) { st.lastUploadAt = 0; bg = Promise.resolve().then(() => upload(0)).catch(() => {}); }
  }

  /**
   * 开始一世之前调用：等账号核对完（最多 waitMs）。返回 true = 别接着开局
   * （核对中切了账号，本机进度已经换了；或者正在切换 / 切换失败）。核对因为 TapTap 不回话没做完：照常开局（用的是本机这个账号自己的凭证和进度，不会写错人）。
   */
  async function whenVerified(waitMs = 5000) {
    const who = st.player?.no;
    if ((!st.verified && bgVerify) || bgOrphan) {
      let tm = null;
      await Promise.race([Promise.resolve(bgVerify).then(() => bgOrphan), new Promise((r) => { tm = setTimeout(r, waitMs); })]);
      clearTimeout(tm);
    }
    // 只在「正在切换」或「这次还没同步成功过」时挡；同步过以后断网、凭证过期在重连，都照常能玩（进度属于本机这个账号，连上再传）
    if (st.phase === 'switching' || !st.synced) return true;
    return String(st.player?.no) !== String(who);
  }

  /** 临时性的错误（断网、超时、服务器忙、TapTap 一次性码校验没过）：自动再试。 */
  const transient = (e) => e.noTap || !e.status || e.status >= 500 || e.status === 429 || e.status === 401 || e.status === 409;

  /** 登录并同步（打开游戏时、断线重连时）。成功后 phase=ready。 */
  async function connect() {
    if (!base()) { st.phase = 'off'; emit(); return status(); }
    const auto = byAuto;
    byAuto = false;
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
          // v10.0.14 总时限：再试一次会超过 14 秒就先停，亮出「重试」，后台接着自动连
          const wait = CONNECT_WAITS_MS[i] ?? 1000;
          if (now() - t0 + wait + reqLimit('/v1/me') > CONNECT_BUDGET_MS) break;
          await sleep(wait);
        }
      }
      if (!lastErr) {
        st.error = '';
        st.phase = 'ready';
        st.synced = true;
        autoTries = 0;
        if (autoTimer) { clearTimer(autoTimer); autoTimer = null; }
        st.diag = null;
        report('login', 'ok', { ms: now() - t0, tries, launch: st.launch, fast: stepRef.fast, legacy: st.legacy || undefined, via: routeName() });
        // 进游戏之后后台上传（补传、老玩家首次升级、新玩家第一份），不让玩家等
        if (push || ls(DIRTY_KEY) === '1') { st.lastUploadAt = 0; bg = Promise.resolve().then(() => upload(0)).catch(() => {}); }
        if (stepRef.fast) bgVerify = verifyAccount();
        // v10.0.14 换号存底：主人回来了就并回去，别人的有凭证就替他传（账号核对完再做，免得并进别人的账号）
        // 自己的存底先并（开局前 whenVerified 会等它，免得玩到一半被换回大厅），别人的再慢慢替他传
        if (orphanList().length) {
          bgOrphan = Promise.resolve(bgVerify).then(() => { if (st.phase === 'ready') settleOwnOrphans(); }).catch(() => {});
          bgOrphanOther = Promise.resolve(bgOrphan).then(() => (st.phase === 'ready' ? settleOtherOrphans() : null)).catch(() => {});
        }
        // 上次没并完的 TapTap 老云存档：后台再试（账号核对完再做，免得并进别人的账号）
        if (!bgLegacy && (ls(LEGACY_KEY) === '1' || st.legacy === 'pending') && st.launch !== 'migrate' && st.launch !== 'fresh') {
          bgLegacy = Promise.resolve(bgVerify).then(() => { if (st.phase === 'ready' && st.verified) return legacyMerge('retry', 0); return null; }).catch(() => {});
        }
      } else {
        st.error = lastErr.message || '未知错误';
        st.phase = lastErr.noTap ? 'notap' : 'error';
        // 这次打开同步成功过（后来凭证过期、断网在重连）：过一分钟自动再连，不用等玩家存档
        if (st.synced) { if (retryTimer) clearTimer(retryTimer); retryTimer = setTimer(() => { retryTimer = null; if (st.phase === 'error' || st.phase === 'notap') connect().catch(() => {}); }, SERVER_RETRY_MS); }
        // v10.0.14 还没进去过：断网、服务器忙、TapTap 没回应时自动再连（5、10、20、30 秒……），不用玩家一直点重试；
        // TapTap 明确拒绝（没登录、拒绝授权）不自动重试，免得反复弹窗，等玩家点或者切回前台
        else if (!lastErr.noTap) { if (!auto) autoTries = 0; scheduleAuto(); }
        const failData = { step: stepRef.step, err: st.error, status: lastErr.status ?? null, tries, ms: now() - t0, volatile: isVol(), noTap: Boolean(lastErr.noTap), hasTap: Boolean(getTap()), via: routeName() };
        // v10.0.19 网络连不上：自检一下（主地址、备用地址、TapTap 网站各通不通），最多每分钟一次；
        // 结果给登录页换成说人话的提示，也随失败记录报上来
        if (!lastErr.status && !lastErr.noTap && !lastErr.tapTimeout && !diagBusy && now() - diagAt > 60000) {
          diagBusy = true;
          diagAt = now();
          diagnose({ fetchFn, now }).then((d) => { st.diag = d; emit(); report('login', 'fail', { ...failData, diag: d }); }, () => report('login', 'fail', failData)).finally(() => { diagBusy = false; });
        } else report('login', 'fail', failData);
      }
      emit();
      return status();
    })();
    try { return await connecting; } finally { connecting = null; }
  }

  let autoTimer = null;
  let autoTries = 0;
  let byAuto = false; // 这次连接是不是自动重连发起的（玩家点重试、切回前台的从头计数）
  function scheduleAuto() {
    if (autoTimer) clearTimer(autoTimer);
    if (autoTries >= AUTO_RECONNECT_MAX) return;
    const wait = AUTO_RECONNECT_MS[Math.min(autoTries, AUTO_RECONNECT_MS.length - 1)];
    autoTries++;
    autoTimer = setTimer(() => { autoTimer = null; if (!st.synced && (st.phase === 'error' || st.phase === 'notap')) { byAuto = true; connect().catch(() => {}); } }, wait);
  }
  /** v10.0.14 切回前台、网络恢复时调用：还没进去（或掉线了）就马上重连。 */
  function resume() {
    if (connecting || !base()) return;
    // 切前台和网络恢复常常前后脚到：3 秒内刚试过就不重复（也免得反复弹 TapTap 授权）
    if (now() - st.lastTryAt < 3000) return;
    if (st.phase === 'error' || st.phase === 'notap') { autoTries = 0; connect().catch(() => {}); }
  }
  // TapTap 登录晚到了（上一次已经报没回应）：码留着了，还没进去就马上用它重连
  tapQ.onSpare = () => { if (!st.synced && !connecting && (st.phase === 'error' || st.phase === 'notap')) connect().catch(() => {}); };

  /** 登录成功 / 失败报给服务器（不用登录也能报），方便查谁进不去、卡在哪一步。失败不影响游戏。 */
  function report(kind, name, data) {
    try {
      const ua = typeof navigator !== 'undefined' ? String(navigator.userAgent || '') : '';
      const t = now();
      const queue = () => { try { onReportQueue?.(kind, name, { ...data, late: 1 }, t); } catch { /* ignore */ } };
      Promise.resolve(fetchFn(base() + '/v1/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Wendao-Ver': gameVersion(), ...(ls(TOKEN_KEY) ? { Authorization: `Bearer ${ls(TOKEN_KEY)}` } : {}) },
        body: JSON.stringify({ ver: gameVersion(), dev: ua.slice(0, 160), events: [{ k: kind, n: name, t, d: data }] }),
      })).then((res) => { if (res && res.ok === false && !(res.status >= 400 && res.status < 500)) queue(); }, queue);
    } catch { /* ignore */ }
  }

  function schedule(gap) {
    if (st.phase !== 'ready') return;
    if (timer) clearTimer(timer);
    const wait = Math.max(0, st.lastUploadAt + gap - now());
    timer = setTimer(() => { timer = null; upload().catch(() => {}); }, wait);
  }

  async function upload(gap = minGap()) {
    if (st.phase !== 'ready') return { ok: false, reason: '还没连上服务器' };
    if (st.busy) return { ok: false, reason: '正在上传' };
    if (now() - st.lastUploadAt < gap) { schedule(minGap()); return { ok: false, reason: '稍后自动上传' }; }
    st.busy = true;
    emit();
    let retryIn = 0;
    let finish = null;
    inflight = new Promise((r) => { finish = r; });
    try {
      await pushNow();
      st.error = '';
      return { ok: true };
    } catch (e) {
      st.lastUploadAt = now();
      st.error = e.message || '未知错误';
      if (e.status === 409) {
        // 服务器那份比我新：先看是不是我自己上次传的（回包丢了），是就认下再传；否则是别的手机存过，以服务器为准
        let mine = false;
        let known = false;
        let noSave = false;
        // v10.0.15 服务器的冲突回包里直接带了最新那份的存档号和上传编号：先看它，不用再问一次（回包难回来时少一个来回）
        const lt = e.body && Object.prototype.hasOwnProperty.call(e.body, 'latest') ? e.body.latest : undefined;
        if (lt === null) { known = true; noSave = true; }
        else if (lt && Number.isFinite(Number(lt.id))) { known = true; mine = adoptOwnPush({ id: Number(lt.id), summary: { pid: lt.pid } }); }
        if (!known) { try { const me = await request('GET', '/v1/me'); known = true; mine = adoptOwnPush(me.save); noSave = !me.save; } catch { /* 网不好，问不到 */ } }
        if (mine) retryIn = 1000;
        // 服务器上这个账号根本没有存档（比如换到备用库），本机进度就是这个账号的：去掉存档号，当首份存档重新传
        else if (known && noSave && String(ls(OWNER_KEY)) === String(st.player?.no)) { ls(BASE_KEY, null); retryIn = 1000; }
        // 问不到服务器那份是谁传的（网不好）：先别下载覆盖本机，过一会儿再试（v10.0.8 线上见过：回包丢了又问不到，就把自己的进度当成别人的下载下来）
        else if (!known) retryIn = failGap();
        else { try { await download(ls(TOKEN_KEY), st.player?.no, 'conflict'); st.error = ''; } catch (e2) { st.error = e2.message; retryIn = failGap(); } }
      } else if (e.status === 401) {
        // 凭证过期：清掉凭证，重新用 TapTap 登录（不能再拿这个凭证快速进入，不然会来回打转）；会按这台手机的进度属于谁来判断，不会传错人
        if (ls(TOKEN_KEY) && st.player?.no != null) ls(PREV_TOKEN_KEY, JSON.stringify({ no: st.player.no, token: ls(TOKEN_KEY) }));
        ls(TOKEN_KEY, null);
        st.phase = 'error';
        st.lastTryAt = 0;
        Promise.resolve().then(() => connect()).catch(() => {});
      } else {
        // 断网、服务器忙：留在已连接状态，过一会儿自动再传（不挡玩家，不用等下一次存档）
        retryIn = failGap();
      }
      return { ok: false, reason: st.error };
    } finally {
      st.busy = false;
      finish?.();
      emit();
      if (st.phase === 'ready' && ls(DIRTY_KEY) === '1') {
        if (retryIn) { if (timer) clearTimer(timer); timer = setTimer(() => { timer = null; upload(0).catch(() => {}); }, retryIn); }
        else if (!timer) schedule(idleGap());
      }
    }
  }

  /** 本机存档变了：记下「有未传改动」，按节奏上传。urgent：一世结束、突破这类，尽快。 */
  function markDirty(urgent = false) {
    if (!base()) return;
    rev++;
    ls(DIRTY_KEY, '1');
    if (st.phase === 'error' && now() - st.lastTryAt > SERVER_RETRY_MS) { connect().catch(() => {}); return; }
    if (st.phase !== 'ready') return;
    if (urgent) schedule(minGap());
    else if (!timer) schedule(idleGap());
  }

  /** 切后台：能传就马上传。 */
  function flushSoon() {
    const gap = isVol() ? 0 : SERVER_FLUSH_GAP_MS; // 存不了东西的手机：切后台一律马上传
    if (st.phase === 'ready' && ls(DIRTY_KEY) === '1' && !st.busy && now() - st.lastUploadAt >= gap) upload(gap).catch(() => {});
  }

  /** 等后台上传、账号核对、老云存档找回做完（测试用）。 */
  const whenIdle = async () => { for (let i = 0; i < 3; i++) { await bg; await bgVerify; await bgLegacy; await bgOrphan; await bgOrphanOther; await bg; } };
  /** 修复登录：只清掉本机登录信息（凭证、玩家号、开关、快速进入停用记录），下次打开重新用 TapTap 登录。存档和「有没有没传的改动」都不动，不会丢进度。 */
  function repair() {
    const t = ls(TOKEN_KEY);
    const p = currentPlayer();
    if (t && p?.no != null) ls(PREV_TOKEN_KEY, JSON.stringify({ no: p.no, token: t })); // 修复后万一发现换了账号，还能先把上一个账号没传的进度传给他自己
    for (const k of [TOKEN_KEY, CFG_KEY, SWITCH_KEY]) ls(k, null);
    // 玩家号留着：用来判断「本机进度属于谁」，修复后换了号也能先替上一个人补传
  }
  return { connect, upload, markDirty, flushSoon, resume, status, api: (m, p, b) => request(m, p, b), whenIdle, whenVerified, repair, enabled: () => Boolean(base()), replacedList, restoreReplaced, pendingReplaced, answerReplaced };
}
