/**
 * v10.0.19 两条线路：主地址（sydnb.shop，经 Cloudflare）在国内个别地区、个别时段会被掐断，
 * 那时玩家一秒内就被拒、根本到不了服务器。备用地址（api2.sydnb.shop，美国服务器转发到同一个接口）走另一组 IP。
 *
 * 规则（serverSave.js 的 request() 按这个用）：
 * - 平时走主地址。只有「很快就被拒」（不是网慢等满超时、手机也没断网）才换到备用，并且马上用备用重发一次验证：
 *   备用也不通就立刻换回主地址——所以只有「备用确实通、主地址确实不通」时才会停在备用上。
 * - 停在备用上最多 30 分钟（每次读都重新看截止时间，重开游戏也记得）；期间每 3 分钟在后台探一次主地址，通了马上换回。
 * - 走备用时收到的不是我们服务器的回包（转发机或 Cloudflare 的错误页），也换回主地址。
 * - 手动指定了服务器地址（测试用 wendao.v3.apiBase）时不启用备用。
 */
const ROUTE_KEY = 'wendao.v3.routeB'; // 走备用线路的截止时间
export const STICKY_MS = 30 * 60 * 1000;
export const PROBE_MAIN_MS = 3 * 60 * 1000;
export const FAST_FAIL_MS = 2500; // 多快被拒算「秒败」

function meta(name) {
  try { return document.querySelector(`meta[name="${name}"]`)?.getAttribute('content')?.trim() || ''; } catch { return ''; }
}
function lsGet(k) { try { return globalThis.localStorage?.getItem(k) ?? null; } catch { return null; } }
function lsSet(k, v) { try { if (v == null) globalThis.localStorage?.removeItem(k); else globalThis.localStorage?.setItem(k, v); } catch { /* 存不了就只记在内存里 */ } }
const clean = (s) => String(s || '').replace(/\/+$/, '');

let until = null; // 走备用的截止时间（null = 还没从手机里读过）
let lastProbe = 0;
let probing = false;
let nowFn = () => Date.now();

/** 主地址。 */
export function mainBase() { return clean(lsGet('wendao.v3.apiBase') || meta('wendao-api-base')); }
/** 备用地址（没配、或手动指定了服务器地址时为空）。 */
export function backupBase() { return lsGet('wendao.v3.apiBase') ? '' : clean(meta('wendao-api-base-2')); }

/** 现在是不是在走备用线路（每次都重新看截止时间）。 */
export function onBackup() {
  if (!backupBase()) return false;
  if (until === null) until = Number(lsGet(ROUTE_KEY) || 0);
  if (until && until <= nowFn()) { until = 0; lsSet(ROUTE_KEY, null); }
  return until > 0;
}

/** 当前该用的地址。 */
export function activeBase() { return onBackup() ? backupBase() : mainBase(); }

/** 当前线路的名字（报给服务器，方便看走的是哪条）：a 主线路 / b 备用线路。 */
export function routeName() { return onBackup() ? 'b' : 'a'; }

/** 手机自己说没联网（地铁、电梯、飞行模式）：这时失败不怪线路，不换。 */
export function phoneOffline() { try { return globalThis.navigator?.onLine === false; } catch { return false; } }

/** 换到另一条线路。没有备用地址时返回 false。 */
export function switchRoute() {
  if (!backupBase()) return false;
  if (onBackup()) { until = 0; lsSet(ROUTE_KEY, null); } else { until = nowFn() + STICKY_MS; lsSet(ROUTE_KEY, String(until)); lastProbe = nowFn(); }
  return true;
}

/** v10.0.20 直接设定走备用线路（另一条线路的并行请求先回来时用；已经在备用上就只续期）。 */
export function useBackup() {
  if (!backupBase()) return;
  until = nowFn() + STICKY_MS; lsSet(ROUTE_KEY, String(until)); lastProbe = nowFn();
}

/** 回到主线路（主地址探通了、或备用出错时）。 */
export function useMain() { if (until) { until = 0; lsSet(ROUTE_KEY, null); } }

/**
 * 走备用期间：每 3 分钟在后台探一次主地址的健康接口，通了就换回主线路。不阻塞任何请求。
 * fetchFn 由调用方传入（测试可换）。
 */
export function maybeProbeMain(fetchFn) {
  if (!onBackup() || probing || nowFn() - lastProbe < PROBE_MAIN_MS) return;
  const url = mainBase() && `${mainBase()}/v1/health`;
  if (!url) return;
  probing = true;
  lastProbe = nowFn();
  // 一次探测：2 秒内回 { ok: true } 才算通（主地址时好时坏、慢吞吞的不算，免得来回切）
  const once = () => {
    let tm = null;
    return Promise.race([
      Promise.resolve().then(() => fetchFn(url, { cache: 'no-store' })).then((r) => (r && r.ok ? r.json() : null)),
      new Promise((res) => { tm = setTimeout(() => res(null), 2000); }),
    ]).then((j) => Boolean(j && j.ok === true), () => false).finally(() => clearTimeout(tm));
  };
  // 连续两次都通（中间隔 1 秒）才换回主线路
  once().then((a) => (a ? new Promise((r) => setTimeout(r, 1000)).then(once) : false))
    .then((ok) => { if (ok) useMain(); }, () => {}).finally(() => { probing = false; });
}

/** 测试用。 */
export function _resetRoute({ now } = {}) { until = null; lastProbe = 0; probing = false; if (now) nowFn = now; }
