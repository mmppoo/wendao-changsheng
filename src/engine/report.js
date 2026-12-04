/**
 * v10.1 问题反馈与自动报错：发到自家服务器（联网地址没配就什么都不发）。
 * - 记最近 20 步操作（点了什么、开了什么面板），报错和反馈时一起带上，方便复现。
 * - 自动报错：同一个错一次只报一回，一次打开最多报 5 个，不打扰玩家。
 * - 手动反馈：玩家写几句，可以勾选附上存档。
 */
import { apiBase, onlineState } from './online.js';

const steps = [];
const sentSigs = new Set();
let autoSent = 0;

function meta(name) {
  try { return document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') || ''; } catch { return ''; }
}
export function gameVersion() { return meta('wendao-version') || 'dev'; }

/** 记一步操作（只留最近 20 步）。 */
export function breadcrumb(text) {
  const t = String(text || '').slice(0, 80);
  if (!t) return;
  steps.push(`${new Date().toTimeString().slice(0, 8)} ${t}`);
  if (steps.length > 20) steps.shift();
}
export function recentSteps() { return steps.slice(); }

function device() {
  try {
    const n = globalThis.navigator || {};
    const s = globalThis.screen || {};
    return `${n.userAgent || ''} · ${s.width || 0}x${s.height || 0}`.slice(0, 200);
  } catch { return ''; }
}

async function post(body) {
  const base = apiBase();
  if (!base) return { ok: false, reason: '没有开联网，反馈发不出去' };
  let token = null;
  try { token = localStorage.getItem('wendao.v3.token'); } catch { /* ignore */ }
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => ctl?.abort(), 12000);
  try {
    const res = await fetch(`${base}/v1/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
      signal: ctl?.signal,
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, reason: j.error || `服务器返回 ${res.status}` };
    return { ok: true, id: j.id };
  } catch {
    return { ok: false, reason: '连不上服务器，稍后再试' };
  } finally {
    clearTimeout(timer);
  }
}

/** 手动反馈。getSave 返回整份存档（玩家勾选才带）。 */
export async function sendFeedback(text, { getContext = () => ({}), getSave = null } = {}) {
  let save;
  try { save = getSave ? getSave() : undefined; } catch { save = undefined; }
  return post({ kind: 'manual', text, version: gameVersion(), device: device(), context: { ...safe(getContext), steps: recentSteps(), player: onlineState.player?.no || null }, save });
}

function safe(fn) { try { return fn() || {}; } catch { return {}; } }

/** 装上自动报错（只装一次）。 */
let installed = false;
export function installErrorReporting({ getContext = () => ({}) } = {}) {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const report = (message, where) => {
    if (!apiBase() || autoSent >= 5) return;
    const sig = `${message}|${where}`.slice(0, 400);
    if (sentSigs.has(sig)) return;
    sentSigs.add(sig);
    autoSent++;
    post({ kind: 'error', text: String(message || '未知错误').slice(0, 500), where: String(where || '').slice(0, 1200), version: gameVersion(), device: device(), context: { ...safe(getContext), steps: recentSteps() } });
  };
  window.addEventListener('error', (e) => {
    if (!e || (!e.message && !e.error)) return; // 图片、音频加载失败不算
    const stack = e.error?.stack || `${e.filename || ''}:${e.lineno || 0}:${e.colno || 0}`;
    report(e.message || String(e.error), stack);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e?.reason;
    // 联网请求失败已经在界面上提示过，不当成报错
    if (r && typeof r === 'object' && 'status' in r) return;
    report(r?.message || String(r), r?.stack || '');
  });
}
