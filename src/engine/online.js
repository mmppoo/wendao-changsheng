/**
 * v10.1 联网：TapTap 静默登录换固定玩家号，调账号服务器（神庭、全服榜）。
 * 服务地址写在页面 <meta name="wendao-api-base">（打包时 --api-base 注入）；没写就是单机，什么都不连。
 * 连不上、没登录都不报错打断游戏，仙界自动退回单机。
 */
import { permBonus, daoOf, gearStats, bagCount, spiritsOf } from './xian.js';

const TOKEN_KEY = 'wendao.v3.token';
const PLAYER_KEY = 'wendao.v3.player';
const DEVICE_KEY = 'wendao.v3.device';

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
  const override = ls('wendao.v3.apiBase');
  return String(override || meta('wendao-api-base') || '').replace(/\/+$/, '');
}
export function onlineEnabled() { return Boolean(apiBase()); }

export const onlineState = { player: null, ok: false, error: '', busy: false, lastAt: 0 };
try { onlineState.player = JSON.parse(ls(PLAYER_KEY) || 'null'); } catch { onlineState.player = null; }

function tapLoginCode() {
  const tap = globalThis.tap || globalThis.TapTapH5 || null;
  if (!tap || typeof tap.login !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    let done = false;
    const fin = (v) => { if (!done) { done = true; resolve(v); } };
    try { tap.login({ success: (r) => fin(r?.code || null), fail: () => fin(null) }); } catch { fin(null); }
    setTimeout(() => fin(null), 6000);
  });
}

async function request(method, path, body, { token = ls(TOKEN_KEY), timeout = 8000 } = {}) {
  const base = apiBase();
  if (!base) throw Object.assign(new Error('未开启联网'), { status: 0 });
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => ctl?.abort(), timeout);
  try {
    const res = await fetch(base + path, {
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
    throw Object.assign(new Error('连不上神庭（网络不通或服务器在维护）'), { status: 0 });
  } finally {
    clearTimeout(timer);
  }
}

/** 静默登录：TapTap 给一次性码，服务器换成固定玩家号。浏览器测试包（--api-dev）用设备号当测试码。 */
export async function login(name = null) {
  // 测试包（--api-dev）一律用设备号当测试码：服务器还没配小游戏密钥时也能内测
  const devKey = meta('wendao-api-dev') || ls('wendao.v3.apiDev') || '';
  let code = devKey ? null : await tapLoginCode();
  if (!code && devKey) {
    let dev = ls(DEVICE_KEY);
    if (!dev) { dev = `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`; ls(DEVICE_KEY, dev); }
    code = devKey === '1' ? `dev:${dev}` : `dev:${devKey}:${dev}`;
  }
  if (!code) throw Object.assign(new Error('没有登录 TapTap，仙界先用单机'), { status: 0 });
  const r = await request('POST', '/v1/login', { code, name }, { token: null });
  ls(TOKEN_KEY, r.token);
  ls(PLAYER_KEY, JSON.stringify(r.player));
  onlineState.player = r.player;
  return r;
}

/** 带登录的调用：没令牌先登录；令牌过期自动重登一次。 */
export async function api(method, path, body, { name = null } = {}) {
  if (!onlineEnabled()) throw Object.assign(new Error('未开启联网'), { status: 0 });
  if (!ls(TOKEN_KEY)) await login(name);
  try {
    const r = await request(method, path, body);
    onlineState.ok = true; onlineState.error = ''; onlineState.lastAt = Date.now();
    return r;
  } catch (e) {
    if (e.status === 401) {
      ls(TOKEN_KEY, null);
      await login(name);
      const r = await request(method, path, body);
      onlineState.ok = true; onlineState.error = '';
      return r;
    }
    onlineState.ok = false; onlineState.error = e.message;
    throw e;
  }
}

/** 公开接口（不登录也能看）。 */
export async function apiPublic(path) {
  return request('GET', path, null, { token: ls(TOKEN_KEY) });
}

/** 上传给服务器的仙身快照（只要算战力和排名用的几样）。 */
export function xianSnapshot(x) {
  // seat：单机里坐着的官位，第一次联网时服务器照样给一个同品的位置
  return { name: x.name, realm: x.realm, layer: x.layer, laws: x.laws, office: x.office, bornAt: x.bornAt, bonus: permBonus(x), dao: (() => { const d = daoOf(x); return { main: d.main, subs: d.subs, order: d.order, sp: x.craft ? spiritsOf(x) : [], lineup: Array.isArray(x.lineup) ? x.lineup.slice(0, 3) : [] }; })(), gear: gearStats(x), pills: Math.min(2, bagCount(x, 'humin')), seat: x.court?.online ? null : (x.court?.mine || null) };
}

/** 把服务器的官位状态写回本机仙身（官位以服务器为准）。 */
export function applyCourtState(x, s) {
  if (!x || !s) return;
  x.court = x.court || {};
  x.court.online = true;
  x.court.mine = s.seat || null;
  x.court.seats = {};
  x.court.best = Math.min(Number(x.court.best) || 8, Number(s.best) || 8);
  x.court.protectUntil = Number(s.protectUntil) || 0;
  x.court.cooldownUntil = Number(s.cooldownUntil) || 0;
  x.court.serverToday = s.today || null;
  x.court.playerNo = s.no || null;
  // 服务器核定的境界（按上线时长封顶）：联网玩法的开放条件、对手都按它算
  if (Number.isFinite(Number(s.realm))) { x.court.serverRealm = Number(s.realm); x.court.serverLayer = Number(s.layer) || 0; }
  x.court.clamped = Boolean(s.clamped);
  if (Array.isArray(s.reports) && s.reports.length) {
    x.court.reports = [...(x.court.reports || []), ...s.reports.map((r) => ({ at: r.at, win: r.win, text: r.text }))].slice(-12);
  }
}
