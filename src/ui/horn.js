/**
 * v10.1 全服小喇叭：有人突破、拿下全服第一、夺得高位，所有联网的玩家顶上飘一条。
 * 每 30 秒问一次服务器（切到后台就停）；同步仙身后立刻问一次，自己的突破也能马上看到。
 * 一条一条排队播：喇叭从顶上落下，文字从右往左走完，再播下一条，播完收起。
 */
import { onlineEnabled, apiPublic, onlineState } from '../engine/online.js';

const SEEN_KEY = 'wendao.v3.hornSeen';
const POLL_MS = 30000;
const SPEED = 70; // 文字每秒走多少像素

const KIND = {
  first: { tag: '天下第一', cls: 'is-first' },
  realm: { tag: '突破', cls: 'is-realm' },
  layer: { tag: '破境', cls: 'is-layer' },
  law: { tag: '悟道', cls: 'is-law' },
  seat: { tag: '夺位', cls: 'is-seat' },
  arrive: { tag: '飞升', cls: 'is-arrive' },
};

// 16×16 像素小喇叭：金色喇叭筒 + 朱砂穗子 + 两道一闪一闪的声波
const HORN_SVG = `<svg class="horn-icon" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">
  <rect x="1" y="6" width="3" height="4" fill="#06080e"/><rect x="1" y="7" width="3" height="2" fill="#9c7c3c"/>
  <rect x="4" y="4" width="1" height="8" fill="#06080e"/><rect x="4" y="5" width="1" height="6" fill="#c99a45"/>
  <rect x="5" y="4" width="2" height="8" fill="#e6b95c"/><rect x="5" y="10" width="2" height="2" fill="#9c7c3c"/>
  <rect x="7" y="3" width="1" height="10" fill="#e6b95c"/><rect x="7" y="11" width="1" height="2" fill="#9c7c3c"/>
  <rect x="8" y="2" width="1" height="12" fill="#e6b95c"/><rect x="8" y="12" width="1" height="2" fill="#9c7c3c"/>
  <rect x="9" y="1" width="1" height="14" fill="#ffe699"/><rect x="10" y="1" width="1" height="14" fill="#06080e"/>
  <rect x="5" y="5" width="2" height="1" fill="#ffe699"/>
  <rect x="5" y="12" width="1" height="2" fill="#d44d38"/><rect x="4" y="14" width="3" height="1" fill="#d44d38"/>
  <g class="horn-wave w1"><rect x="12" y="6" width="1" height="4" fill="#ffe699"/><rect x="11" y="5" width="1" height="1" fill="#ffe699"/><rect x="11" y="10" width="1" height="1" fill="#ffe699"/></g>
  <g class="horn-wave w2"><rect x="14" y="4" width="1" height="8" fill="#f07660"/><rect x="13" y="3" width="1" height="1" fill="#f07660"/><rect x="13" y="12" width="1" height="1" fill="#f07660"/></g>
</svg>`;

function ls(k, v) {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch { /* ignore */ }
  return null;
}

export function createHorn({ escapeHtml, sfx } = {}) {
  const esc = escapeHtml || ((s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
  const queue = [];
  let el = null;
  let playing = false;
  let timer = null;
  let busy = false;
  let seen = Number(ls(SEEN_KEY)) || 0;
  let primed = false;

  function ensureEl() {
    if (el) return el;
    el = document.createElement('div');
    el.className = 'horn-bar';
    el.hidden = true;
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="horn-frame">
        <span class="horn-badge">${HORN_SVG}</span>
        <span class="horn-tag"></span>
        <div class="horn-track"><div class="horn-text"></div></div>
      </div>
      <span class="horn-shine" aria-hidden="true"></span>`;
    el.addEventListener('click', () => skip());
    document.body.appendChild(el);
    return el;
  }

  function lineHtml(h) {
    const me = onlineState.player?.no && h.no === onlineState.player.no;
    const name = esc(h.name || (h.no ? `道友${h.no}` : '某位道友'));
    const no = h.no ? `<i>（${h.no}）</i>` : '';
    return `<b class="horn-name${me ? ' is-me' : ''}">${me ? '你' : name}</b>${me ? '' : no}<span>${esc(h.verb)}</span><b class="horn-what">${esc(h.what)}</b><span>！</span>`;
  }

  let endTimer = null;
  function playNext() {
    clearTimeout(endTimer);
    const h = queue.shift();
    const bar = ensureEl();
    if (!h) {
      playing = false;
      bar.classList.add('is-leaving');
      endTimer = setTimeout(() => { bar.hidden = true; bar.classList.remove('is-leaving'); }, 320);
      return;
    }
    playing = true;
    const k = KIND[h.kind] || KIND.realm;
    bar.className = `horn-bar ${k.cls}`;
    bar.hidden = false;
    bar.querySelector('.horn-tag').textContent = k.tag;
    const text = bar.querySelector('.horn-text');
    text.innerHTML = lineHtml(h);
    text.style.animation = 'none';
    // 先量宽度：文字从轨道右边进、左边出
    const track = bar.querySelector('.horn-track');
    void text.offsetWidth;
    const dist = track.clientWidth + text.scrollWidth;
    const sec = Math.max(5.5, dist / SPEED);
    text.style.setProperty('--horn-from', `${track.clientWidth}px`);
    text.style.setProperty('--horn-to', `${-text.scrollWidth}px`);
    text.style.animation = `horn-scroll ${sec}s linear 0.35s both`;
    if (h.kind === 'first' || h.kind === 'realm') sfx?.play?.('chime');
    endTimer = setTimeout(playNext, (sec + 0.6) * 1000);
  }

  function skip() {
    if (!playing) return;
    playNext();
  }

  function push(list) {
    for (const h of list) {
      if (h.id <= seen) continue;
      seen = h.id;
      queue.push(h);
    }
    if (queue.length > 6) queue.splice(0, queue.length - 6); // 积压太多只播最新的 6 条
    ls(SEEN_KEY, String(seen));
    if (!playing && queue.length) playNext();
  }

  async function poll() {
    if (!onlineEnabled() || busy) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    busy = true;
    try {
      const r = await apiPublic(primed ? `/v1/xian/horn?after=${seen}` : '/v1/xian/horn');
      primed = true;
      push(r.list || []);
      if (r.last && r.last < seen) { seen = r.last; ls(SEEN_KEY, String(seen)); } // 服务器换库后重新对齐
    } catch { /* 连不上就算了，下次再问 */ }
    busy = false;
  }

  function start() {
    if (!onlineEnabled() || timer) return;
    poll();
    timer = setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
    window.addEventListener('wendao:horn-poke', () => setTimeout(poll, 400));
  }

  /** 测试用：直接播几条。 */
  function demo(list) { push(list.map((h, i) => ({ id: seen + i + 1, ...h }))); }

  return { start, poll, demo };
}
