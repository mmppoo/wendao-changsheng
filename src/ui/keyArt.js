/**
 * v10.0.6 登录页 / 大厅的竖屏像素主视觉（实时绘制，逻辑画布 180 × 390）。
 * 登录：《月照天门 · 孤峰问剑》——右上冷月，问剑主峰与峰顶宗门，飞瀑，云海，镜湖倒影，崖边修士背影。
 * 画布高度随屏幕比例变化：比 390 高就往上补星空；比 390 矮就上下裁（主体锁在 y 36~336）。
 */

import { pxDrawCultivator } from './pixelScene.js';

const BASE_W = 180;
const BASE_H = 390;

function R(ctx, x, y, w, h, c) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = c;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
}

/** 固定种子随机：星星、细节位置每帧一致 */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 折线插值：pts = [[y, x], ...]（y 递增） */
function poly(pts, y) {
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [y1, x1] = pts[i];
    if (y <= y1) {
      const [y0, x0] = pts[i - 1];
      return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
    }
  }
  return pts[pts.length - 1][1];
}

/** 画布高度 → 场景纵向偏移 */
export const LOGIN_BIAS = 0.3;
export const LOBBY_BIAS = 0.85;
/** bias：画面比 390 矮时，裁掉的部分有多少比例从顶上裁（其余从底下裁） */
export function artOffset(H, bias = 0.46) {
  return H >= BASE_H ? H - BASE_H : -Math.round((BASE_H - H) * bias);
}

export function fitArtCanvas(canvas) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const W = BASE_W;
  const H = Math.max(300, Math.min(520, Math.round((W * h) / w)));
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
}

/* ---------------- 夜空 ---------------- */
const SKY = ['#090d1a', '#0c1121', '#10162a', '#151b33', '#1b223f', '#232b4a'];

function drawSky(ctx, W, H, off) {
  // 六段色带 + 棋盘抖动过渡（地平线在场景 y≈250）
  const horizon = 250 + off;
  const n = SKY.length;
  for (let i = 0; i < n; i++) {
    const y0 = i === 0 ? 0 : Math.round((horizon * i) / n);
    const y1 = i === n - 1 ? H : Math.round((horizon * (i + 1)) / n);
    R(ctx, 0, y0, W, y1 - y0, SKY[i]);
    if (i > 0) {
      ctx.fillStyle = SKY[i];
      for (let x = 0; x < W; x += 2) { ctx.fillRect(x, y0 - 2, 1, 1); ctx.fillRect(x + 1, y0 - 1, 1, 1); }
      ctx.fillStyle = SKY[i - 1];
      for (let x = 0; x < W; x += 4) ctx.fillRect(x + 1, y0, 1, 1);
    }
  }
  // 极淡银河斜带（左下 → 右上）
  const mw = rng(7);
  for (let i = 0; i < 140; i++) {
    const p = mw();
    const x = Math.round(-10 + p * 200);
    const y = Math.round(150 - p * 150 + (mw() - 0.5) * 26) + off;
    R(ctx, x, y, 1, 1, mw() < 0.3 ? 'rgba(170,185,230,0.22)' : 'rgba(120,135,190,0.14)');
  }
  drawStars(ctx, W, off, 0, 'static');
}

/** which='static'：不闪的星（进缓存）；'dyn'：会闪的星（每帧画） */
function drawStars(ctx, W, off, t, which) {
  const st = rng(11);
  const top = Math.min(0, off);
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(st() * W);
    const yy = Math.floor(top + st() * (230 - top));
    const big = st() < 0.12;
    const ph = st() * 6;
    const inTitle = yy > 34 && yy < 100;
    const tone = st() < 0.5;
    const twinkles = i % 4 === 0;
    if (twinkles !== (which === 'dyn')) continue;
    let c = inTitle ? 'rgba(200,210,240,0.35)' : tone ? '#e8ecf8' : '#b7c2e0';
    const tw = twinkles ? Math.sin(t * (0.9 + (i % 5) * 0.2) + ph) : 0;
    if (twinkles && tw < -0.3) c = 'rgba(160,170,210,0.3)';
    R(ctx, x, yy + off, 1, 1, c);
    if (big && !inTitle && tw > 0.85) {
      R(ctx, x - 1, yy + off, 3, 1, 'rgba(232,236,248,0.45)');
      R(ctx, x, yy + off - 1, 1, 3, 'rgba(232,236,248,0.45)');
    }
  }
}

/* ---------------- 明月 ---------------- */
function drawMoon(ctx, mx, my) {
  // 三层抖动月晕（不用方框）
  for (let dy = -24; dy <= 24; dy++) {
    for (let dx = -24; dx <= 24; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d <= 9.5 || d > 24) continue;
      const x = mx + dx;
      const y = my + dy;
      if (d <= 13) { R(ctx, x, y, 1, 1, 'rgba(242,223,166,0.16)'); continue; }
      if (d <= 18) { R(ctx, x, y, 1, 1, (x + y) % 2 ? 'rgba(160,170,210,0.07)' : 'rgba(200,200,200,0.11)'); continue; }
      if ((x % 2 === 0) && (y % 2 === 0) && d < 21) R(ctx, x, y, 1, 1, 'rgba(59,68,104,0.35)');
    }
  }
  for (let dy = -9; dy <= 9; dy++) {
    const hw = Math.round(Math.sqrt(Math.max(0, 90 - dy * dy)));
    R(ctx, mx - hw, my + dy, hw * 2 + 1, 1, '#f2dfa6');
  }
  for (let dy = -7; dy <= 2; dy++) {
    const hw = Math.round(Math.sqrt(Math.max(0, 40 - (dy + 2) * (dy + 2))));
    R(ctx, mx - hw - 1, my + dy, hw + 2, 1, '#fff7dc');
  }
  // 月海暗斑
  R(ctx, mx + 2, my - 3, 3, 2, '#d9c895'); R(ctx, mx + 3, my - 2, 2, 2, '#c9b88e');
  R(ctx, mx - 4, my + 3, 4, 2, '#c9b88e'); R(ctx, mx - 3, my + 2, 2, 1, '#d9c895');
  R(ctx, mx + 4, my + 4, 2, 2, '#d9c895');
}

/* ---------------- 远山 ---------------- */
function ridge(x, base, amp, f, ph) {
  return base - (Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.7 + ph * 1.7) * amp * 0.4 + Math.sin(x * f * 6.1 + ph) * amp * 0.12);
}
function drawFarRange(ctx, base, amp, f, ph, body, rim, bottom) {
  let prev = ridge(-1, base, amp, f, ph);
  for (let x = 0; x < BASE_W; x++) {
    const y = Math.round(ridge(x, base, amp, f, ph));
    R(ctx, x, y, 1, bottom - y, body);
    const next = ridge(x + 1, base, amp, f, ph);
    if (next >= y || prev > y) R(ctx, x, y, 1, 1, rim);
    prev = y;
  }
}

/* ---------------- 主峰 ---------------- */
const PEAK_L = [[128, 98], [140, 92], [150, 89], [158, 86], [172, 81], [190, 77], [206, 73], [226, 68], [250, 62]];
const PEAK_R = [[128, 133], [136, 139], [146, 141], [158, 147], [166, 155], [172, 152], [182, 155], [200, 160], [222, 166], [250, 172]];
const PEAK_K = [[128, 117], [150, 113], [176, 116], [210, 120], [250, 124]];
const PEAK_TOP = 128;
const PEAK_BOT = 250;

function peakSpan(y) {
  const j = Math.sin(y * 1.7) * 0.8 + Math.sin(y * 0.53) * 1.1;
  return {
    l: Math.round(poly(PEAK_L, y) + j),
    r: Math.round(poly(PEAK_R, y) - j * 0.6),
    k: Math.round(poly(PEAK_K, y) + Math.sin(y * 0.31) * 1.5),
  };
}

function drawPeak(ctx) {
  for (let y = PEAK_TOP; y < PEAK_BOT; y++) {
    const { l, r, k } = peakSpan(y);
    R(ctx, l, y, k - l, 1, '#0d1220');
    for (let x = l + 2 + (y % 3); x < k - 3; x += 5) if ((x * 7 + y * 3) % 11 < 4) R(ctx, x, y, 1, 1, '#18203a');
    R(ctx, k, y, r - k + 1, 1, '#354263');
    if (y % 2 === 0) for (let x = k + 3 + (y % 4); x < r - 3; x += 6) R(ctx, x, y, 1, 1, '#3d4b70');
    // 交界抖动
    if (y % 2 === 0) R(ctx, k - 2, y, 1, 1, '#1f2842'); else R(ctx, k - 1, y, 1, 1, '#1f2842');
    if (y % 2 === 1) R(ctx, k, y, 1, 1, '#1f2842');
    // 受光棱线与右缘月光
    R(ctx, k + 1, y, 1, 1, '#4a5a80');
    R(ctx, r - 1, y, 2, 1, '#5a6d94');
    // 背光面左缘：冷天光勾边，把山形从夜空里抠出来
    R(ctx, l, y, 1, 1, y % 2 ? '#26304e' : '#1f2842');
  }
  // 右侧岩肩（y 164~172）投下左下方的阶梯阴影
  for (let i = 0; i < 9; i++) {
    const { r } = peakSpan(172 + i);
    R(ctx, r - 10 + i, 172 + i, 8 - i, 1, '#1f2842');
  }
  // 受光面斜向岩层
  [[150, 128, 10], [176, 124, 14], [200, 130, 16], [224, 134, 18]].forEach(([y0, x0, len]) => {
    for (let i = 0; i < len; i++) {
      const x = x0 + i;
      const y = y0 + Math.floor(i * 0.45);
      const { k, r } = peakSpan(y);
      if (x > k + 1 && x < r - 1) R(ctx, x, y, 1, 1, i % 4 === 3 ? '#4a5a80' : '#5a6d94');
      if (x > k + 1 && x < r - 1) R(ctx, x, y + 1, 1, 1, '#283253');
    }
  });
  // 背光面断崖斜纹
  [[160, 92, 12], [190, 84, 16], [222, 76, 18]].forEach(([y0, x0, len]) => {
    for (let i = 0; i < len; i++) {
      const x = x0 + i;
      const y = y0 + Math.floor(i * 0.5);
      const { l, k } = peakSpan(y);
      if (x > l && x < k - 3) { R(ctx, x, y, 1, 1, '#222b48'); R(ctx, x, y + 1, 1, 1, '#070a14'); }
    }
  });
}

/** 之字形登仙石阶 + 石灯 */
const STAIR = [[244, 132], [232, 124], [220, 134], [206, 126], [192, 136], [178, 128], [164, 134], [150, 125], [138, 128]];
function drawStairs(ctx, t) {
  for (let i = 1; i < STAIR.length; i++) {
    const [y0, x0] = STAIR[i - 1];
    const [y1, x1] = STAIR[i];
    const n = Math.max(Math.abs(y1 - y0), Math.abs(x1 - x0));
    for (let s = 0; s <= n; s++) {
      const x = Math.round(x0 + ((x1 - x0) * s) / n);
      const y = Math.round(y0 + ((y1 - y0) * s) / n);
      R(ctx, x, y, 1, 1, '#6a7aa0');
    }
  }
  STAIR.slice(1, 8).forEach(([y, x], i) => {
    const on = Math.sin(t * 1.6 + i * 1.3) > -0.6;
    R(ctx, x, y - 1, 1, 1, on ? '#f2c26b' : '#a37a42');
  });
}

/** 峰顶宗门：三进飞檐 + 天门牌坊 + 暖灯 */
function lampOn(t, i) { return Math.sin(t * (1.4 + i * 0.17) + i * 2.1) > -0.75; }
function drawTemple(ctx, t) {
  // 暖光溢出
  R(ctx, 96, 112, 40, 18, 'rgba(242,168,75,0.07)');
  R(ctx, 100, 116, 32, 12, 'rgba(242,168,75,0.07)');
  // 台基
  R(ctx, 93, 127, 44, 4, '#1f2842');
  R(ctx, 93, 127, 44, 1, '#4a5b80');
  R(ctx, 120, 128, 17, 3, '#2b3757');
  R(ctx, 96, 131, 38, 2, '#6e4b3a');
  // 主殿
  R(ctx, 103, 118, 26, 9, '#1b1e2e');
  [105, 110, 121, 126].forEach((x) => R(ctx, x, 119, 1, 8, '#b83b2a'));
  [[107, 0], [112, 1], [116, 2], [123, 3]].forEach(([x, i]) => R(ctx, x, 121, 2, 3, lampOn(t, i) ? '#f2a84b' : '#b8742f'));
  R(ctx, 114, 122, 4, 5, '#f2c26b');
  R(ctx, 115, 123, 2, 4, '#fff0b8');
  // 下檐
  R(ctx, 99, 115, 34, 3, '#4a3f4b');
  R(ctx, 100, 117, 32, 1, '#1b1e2e');
  R(ctx, 97, 114, 3, 1, '#4a3f4b'); R(ctx, 96, 113, 1, 1, '#6a5a64');
  R(ctx, 132, 114, 3, 1, '#4a3f4b'); R(ctx, 135, 113, 1, 1, '#6a5a64');
  R(ctx, 116, 115, 17, 1, '#6a5a64');
  // 上殿
  R(ctx, 108, 109, 16, 6, '#1b1e2e');
  [[111, 4], [115, 5], [119, 6]].forEach(([x, i]) => R(ctx, x, 110, 2, 3, lampOn(t, i) ? '#f2a84b' : '#b8742f'));
  // 上檐
  R(ctx, 104, 106, 24, 3, '#4a3f4b');
  R(ctx, 102, 105, 3, 1, '#4a3f4b'); R(ctx, 101, 104, 1, 1, '#6a5a64');
  R(ctx, 127, 105, 3, 1, '#4a3f4b'); R(ctx, 130, 104, 1, 1, '#6a5a64');
  R(ctx, 116, 106, 12, 1, '#6a5a64');
  R(ctx, 109, 104, 14, 2, '#3a3240');
  R(ctx, 115, 102, 2, 2, '#e6b95c');
  // 左侧天门牌坊
  R(ctx, 89, 116, 12, 2, '#4a3f4b');
  R(ctx, 88, 115, 1, 1, '#6a5a64'); R(ctx, 101, 115, 1, 1, '#6a5a64');
  R(ctx, 90, 118, 10, 1, '#e6b95c');
  R(ctx, 91, 119, 1, 9, '#b83b2a'); R(ctx, 98, 119, 1, 9, '#b83b2a');
  // 灯笼
  const sw = Math.round(Math.sin(t * 1.8));
  R(ctx, 94 + sw, 120, 2, 3, lampOn(t, 7) ? '#e05a3a' : '#a8402a');
  R(ctx, 94 + sw, 121, 2, 1, '#ffd08a');
  R(ctx, 134, 119, 2, 3, lampOn(t, 8) ? '#e05a3a' : '#a8402a');
  R(ctx, 134, 120, 2, 1, '#ffd08a');
}

/** 主峰左壁飞瀑：从崖缝涌出，贴壁而下 */
function drawWaterfall(ctx, t) {
  const f = Math.floor(t * 8);
  const top = 150;
  const sx = peakSpan(top).l + 3;
  R(ctx, sx - 1, top - 3, 6, 4, '#070a14');
  R(ctx, sx, top - 2, 4, 2, '#2e3d5e');
  for (let y = top; y < 236; y++) {
    const spread = Math.floor((y - top) / 26);
    const x0 = Math.min(sx, peakSpan(y).l + 2) - spread;
    const w = 5 + spread;
    R(ctx, x0 - 1, y, 1, 1, '#070a14');
    R(ctx, x0, y, w, 1, '#9bb8de');
    R(ctx, x0, y, 1, 1, '#587099');
    R(ctx, x0 + w - 1, y, 1, 1, '#c4d8f0');
    if ((y * 3 + f * 2) % 7 === 0) R(ctx, x0 + 1, y, w - 2, 1, '#dcebff');
    if ((y + f * 2) % 11 === 0) R(ctx, x0 + 2, y, 1, 2, '#587099');
  }
  const bx = peakSpan(232).l;
  const p = f % 3;
  for (let i = 0; i < 6; i++) {
    const x = bx - 8 + i * 4 - p;
    const y = 230 + (i % 2) * 2 - (p === 1 ? 1 : 0);
    R(ctx, x, y, 6 + p, 3, 'rgba(200,220,245,0.32)');
  }
  R(ctx, bx - 4, 228 - p, 16, 2, 'rgba(220,235,255,0.25)');
}

/** 左侧次峰与孤亭 */
const SUB_R = [[150, 22], [160, 34], [170, 43], [182, 48], [200, 54], [226, 60], [250, 64]];
function drawSubPeak(ctx) {
  for (let y = 150; y < 250; y++) {
    const r = Math.round(poly(SUB_R, y) + Math.sin(y * 1.3) * 0.7);
    const k = Math.round(r * 0.55 + Math.sin(y * 0.4));
    const l = Math.max(0, Math.round(22 - (y - 150) * 0.6));
    if (y < 160) { R(ctx, l, y, r - l, 1, '#2d3858'); R(ctx, r - 1, y, 1, 1, '#4a5b80'); continue; }
    R(ctx, 0, y, k, 1, '#141a2e');
    R(ctx, k, y, r - k, 1, '#2d3858');
    R(ctx, r - 1, y, 1, 1, '#4a5b80');
    if (y % 2) R(ctx, k - 1, y, 1, 1, '#1f2842');
  }
  for (let x = 0; x < 22; x++) {
    const y = Math.round(150 + (22 - x) * 0.9);
    R(ctx, x, y, 1, 150 - y + 8, '#141a2e');
  }
  // 孤亭（崖间平台上）
  R(ctx, 26, 172, 16, 2, '#1f2842');
  R(ctx, 26, 172, 16, 1, '#4a5b80');
  R(ctx, 28, 165, 12, 7, 'rgba(242,168,75,0.08)');
  R(ctx, 29, 166, 1, 6, '#2a2026'); R(ctx, 38, 166, 1, 6, '#2a2026');
  R(ctx, 33, 166, 2, 6, '#1b1e2e');
  R(ctx, 27, 163, 14, 3, '#3a3240');
  R(ctx, 26, 162, 1, 1, '#6a5a64'); R(ctx, 41, 162, 1, 1, '#6a5a64');
  R(ctx, 30, 161, 8, 2, '#4a3f4b');
  R(ctx, 33, 159, 2, 2, '#e6b95c');
}
function drawSubPeakLamp(ctx, t) {
  const on = lampOn(t, 11);
  R(ctx, 31, 167, 2, 3, on ? '#f2a84b' : '#a8402a');
  R(ctx, 31, 168, 2, 1, on ? '#fff0b8' : '#d08a4a');
  if (on) R(ctx, 29, 166, 6, 6, 'rgba(242,168,75,0.12)');
}

/* ---------------- 云海 ---------------- */
function hash(i, k) { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
/** 一层云：许多圆鼓云团叠成一条连绵云带；只在整条云带的上轮廓描月光亮边（朝右的坡更亮），底部入暗 */
function drawCloudBank(ctx, t, { base, thick, n, rMin, rMax, speed, body, mid, hi, low, seed }) {
  const span = BASE_W + 60;
  const top = new Array(BASE_W).fill(base);
  for (let i = 0; i < n; i++) {
    const r = rMin + hash(i, seed) * (rMax - rMin);
    const px = ((i * span) / n + hash(i, seed + 1) * 12 + t * speed) % span - 30;
    const cy = base - r * 0.3 + hash(i, seed + 2) * 5;
    for (let x = Math.max(0, Math.floor(px - r)); x <= Math.min(BASE_W - 1, Math.ceil(px + r)); x++) {
      const dx = x - px;
      const yy = cy - Math.sqrt(Math.max(0, r * r - dx * dx));
      if (yy < top[x]) top[x] = yy;
    }
  }
  for (let x = 0; x < BASE_W; x++) {
    const y = Math.round(top[x]);
    R(ctx, x, y, 1, base + thick - y, body);
    const lit = x < BASE_W - 1 && top[x + 1] > top[x] + 0.2;
    const shade = x > 0 && top[x - 1] > top[x] + 0.6;
    R(ctx, x, y, 1, 1, lit ? hi : mid);
    if (lit) R(ctx, x, y + 1, 1, 2, mid);
    if (shade) R(ctx, x, y + 1, 1, 3, low);
    // 云团内部的凹缝：每隔一段落一道暗弧
    if (x > 0 && Math.round(top[x - 1]) - y >= 2) R(ctx, x - 1, Math.round(top[x - 1]) + 1, 1, 2, low);
  }
  for (let y = base + thick - 5; y < base + thick; y++) for (let x = y % 2; x < BASE_W; x += 2) R(ctx, x, y, 1, 1, low);
}
function drawClouds(ctx, t, front) {
  if (!front) {
    drawCloudBank(ctx, t, { base: 232, thick: 28, n: 13, rMin: 7, rMax: 14, speed: 0.8, body: '#26304d', mid: '#33405f', hi: '#4e6087', low: '#1a223b', seed: 3 });
    drawCloudBank(ctx, t, { base: 248, thick: 14, n: 11, rMin: 6, rMax: 12, speed: 1.5, body: '#3a4a6e', mid: '#5a6c94', hi: '#8ea4cc', low: '#26304d', seed: 9 });
    return;
  }
  // 前景碎雾带（穿插主峰腰间）
  for (let i = 0; i < 7; i++) {
    const w = 22 + (i * 13) % 26;
    const x = ((i * 47 + t * 2.4 * (1 + (i % 3) * 0.2)) % (BASE_W + w + 20)) - w - 10;
    const y = 206 + (i * 7) % 26;
    R(ctx, x, y, w, 2, 'rgba(142,164,204,0.22)');
    R(ctx, x + 4, y - 1, w - 8, 1, 'rgba(142,164,204,0.15)');
  }
}

/* ---------------- 镜湖 ---------------- */
const MOON_X = 154;
const MOON_Y = 28;
const LAKE_TOP = 258;
const LAKE_BOT = 326;
function drawLake(ctx, t) {
  for (let y = LAKE_TOP; y < LAKE_BOT; y++) {
    const k = (y - LAKE_TOP) / (LAKE_BOT - LAKE_TOP);
    R(ctx, 0, y, BASE_W, 1, k < 0.3 ? '#202a4a' : k < 0.6 ? '#1a2440' : '#141d34');
  }
  // 主峰与宗门倒影：纵向压缩 55%，逐行正弦水波
  const f = Math.floor(t * 6) / 6;
  for (let y = LAKE_TOP + 1; y < 320; y++) {
    const src = PEAK_BOT - (y - LAKE_TOP) / 0.55;
    if (src < 104) break;
    const dx = Math.round(Math.sin(y * 0.45 + f * 2.2) * (1 + (y - LAKE_TOP) * 0.03));
    if (src >= PEAK_TOP) {
      const { l, r, k } = peakSpan(Math.round(src));
      R(ctx, l + dx, y, k - l, 1, '#0b101d');
      R(ctx, k + dx, y, r - k, 1, '#2a3658');
      if (y % 2 === 0) R(ctx, r - 1 + dx, y, 1, 1, '#3d4b70');
    } else {
      R(ctx, 103 + dx, y, 26, 1, '#0b101d');
      if (y % 3 === 0) R(ctx, 112 + dx, y, 2, 1, '#8a5a2a');
    }
    if (y % 3 === 0) R(ctx, 0, y, BASE_W, 1, 'rgba(111,131,171,0.06)');
  }
  // 宗门灯火倒影：断续琥珀竖纹
  [115, 108].forEach((x, i) => {
    for (let y = 263; y < 276 - i * 4; y += 2) {
      const dx = Math.round(Math.sin(y * 0.4 + f * 2.6 + i) * 0.6);
      if ((y + i) % 4 !== 0) R(ctx, x + dx, y, 2, 1, i === 1 ? '#f2c26b' : '#d9863b');
    }
  });
  // 月光柱：远窄密 → 近宽疏
  for (let y = 260; y < 318; y += 1) {
    const k = (y - 260) / 58;
    const gap = k < 0.35 ? 1 : k < 0.7 ? 2 : 3;
    if ((y - 260) % (gap + 1) !== 0) continue;
    const width = Math.round(14 + k * 10);
    const ph = Math.floor(t * 6 + y * 0.7);
    let x = MOON_X - Math.floor(width / 2);
    const end = x + width;
    let s = 0;
    while (x < end) {
      const seg = 2 + ((ph + s * 3) % 4);
      const center = Math.abs(x + seg / 2 - MOON_X) < width * 0.22;
      R(ctx, x, y, Math.min(seg, end - x), 1, center ? '#f7e4a6' : k > 0.6 ? '#6f83ab' : '#b8b89a');
      x += seg + 1 + ((ph + s) % 2);
      s++;
    }
  }
}

function drawShore(ctx) {
  // 近岸压暗抖动
  for (let y = 312; y < LAKE_BOT; y++) {
    for (let x = (y % 2); x < BASE_W; x += 2) R(ctx, x, y, 1, 1, '#0c1222');
  }
  R(ctx, 0, LAKE_BOT, BASE_W, 90, '#0c1222');
  for (let y = LAKE_BOT; y < LAKE_BOT + 40; y++) {
    for (let x = (y % 2); x < BASE_W; x += y > LAKE_BOT + 20 ? 1 : 2) R(ctx, x, y, 1, 1, '#090c16');
  }
  R(ctx, 0, LAKE_BOT + 40, BASE_W, 60, '#090c16');
}

/* ---------------- 近景：崖台、古松、礁石、修士 ---------------- */
const CLIFF = [[0, 300], [10, 297], [22, 294], [36, 292], [66, 292], [72, 297], [78, 306], [83, 320], [86, 340], [88, 390]];
function cliffTop(x) {
  for (let i = 1; i < CLIFF.length; i++) {
    const [x1, y1] = CLIFF[i];
    if (x <= x1) {
      const [x0, y0] = CLIFF[i - 1];
      return Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
    }
  }
  return 390;
}
function drawCliff(ctx) {
  for (let x = 0; x <= 88; x++) {
    const y = cliffTop(x);
    R(ctx, x, y, 1, 400 - y, '#141a2b');
    R(ctx, x, y, 1, 1, '#4a5b80');
    if (x > 66) R(ctx, x, y + 1, 1, 1, '#2c3756');
  }
  // 岩块与裂隙
  [[8, 304, 14, 5], [30, 300, 18, 4], [52, 302, 12, 6], [14, 318, 20, 6], [44, 316, 16, 8], [64, 312, 10, 8]].forEach(([x, y, w, h]) => {
    R(ctx, x, y, w, 1, '#242d45');
    R(ctx, x + w, y, 1, h, '#242d45');
    R(ctx, x, y + h, w + 1, 1, '#090c16');
  });
  [[22, 296, 1, 6], [48, 294, 1, 5], [70, 300, 1, 10]].forEach(([x, y, w, h]) => R(ctx, x, y, w, h, '#090c16'));
  // 向下沉入暗夜
  for (let y = 336; y < 400; y++) {
    const d = (y - 336) / 40;
    for (let x = (y % 2); x <= 88; x += d > 0.5 ? 1 : 2) R(ctx, x, y, 1, 1, '#090c16');
  }
}

function drawRightRock(ctx) {
  for (let x = 144; x < BASE_W; x++) {
    const y = Math.round(332 - Math.min(x - 144, 20) * 0.75 + Math.max(0, x - 166) * 0.4 + Math.sin(x * 0.9) * 0.6);
    R(ctx, x, y, 1, 400 - y, '#121827');
    R(ctx, x, y, 1, 1, x > 150 ? '#4a5b80' : '#2c3756');
  }
  R(ctx, 156, 326, 10, 1, '#242d45');
  for (let y = 350; y < 400; y++) for (let x = 144 + (y % 2); x < BASE_W; x += 2) R(ctx, x, y, 1, 1, '#090c16');
}
function drawReeds(ctx, t) {
  // 芦苇
  [[150, 22], [153, 28], [157, 18], [161, 25], [172, 20]].forEach(([x, h], i) => {
    const sway = Math.round(Math.sin(t * 1.2 + i) * 1.2);
    const base = 330 - Math.min(x - 144, 20) * 0.75;
    for (let s = 0; s < h; s++) {
      const xx = x + Math.round((sway * s) / h);
      R(ctx, xx, base - s, 1, 1, '#1e2638');
    }
    R(ctx, x + sway, base - h - 2, 1, 3, '#3a3f52');
  });
}

function drawPine(ctx, t) {
  const sw = Math.round(Math.sin(t * 0.9) * 1);
  // 树干：从左缘斜向右上
  for (let y = 252; y < 330; y++) {
    const x = Math.round(8 + (330 - y) * 0.16 + Math.sin(y * 0.2) * 1.2);
    R(ctx, x - 3, y, 5, 1, '#121621');
    R(ctx, x + 2, y, 1, 1, '#3a4866');
  }
  // 松针团：参差的扁云状针叶，顶缘一根根针尖，右上受月光
  const pad = (x, y, w, h, s, seed) => {
    for (let j = 0; j < h; j++) {
      const e = (j + 0.5 - h * 0.55) / (h * 0.62);
      const shrink = Math.sqrt(Math.max(0.12, 1 - e * e));
      const rw = Math.round(w * shrink);
      const jl = Math.round(hash(j, seed) * 2);
      const jr = Math.round(hash(j, seed + 1) * 2);
      const x0 = x + Math.round((w - rw) / 2) + jl + s;
      R(ctx, x0, y + j, rw - jl - jr, 1, j < 2 ? '#141b2c' : '#0e1320');
      if (j < h - 1) R(ctx, x0 + rw - jl - jr - 1, y + j, 1, 1, j < 3 ? '#4a5b80' : '#242d45');
    }
    for (let i = 2; i < w - 2; i += 2) {
      if (hash(i, seed + 3) < 0.55) R(ctx, x + i + s, y - 1 + (hash(i, seed + 4) < 0.4 ? 1 : 0), 1, 1, i > w * 0.6 ? '#3a4a6e' : '#1c2438');
      if (hash(i, seed + 5) < 0.35) R(ctx, x + i + s, y + 2 + Math.floor(hash(i, seed + 6) * (h - 3)), 1, 1, '#1c2438');
    }
    R(ctx, x + 2 + s, y + h, w - 4, 1, '#070a12');
  };
  // 枝
  R(ctx, 12, 262, 22, 2, '#121621'); R(ctx, 33, 261, 1, 1, '#3a4866');
  R(ctx, 10, 280, 16, 2, '#121621');
  pad(-6, 245, 28, 7, 0, 1);
  pad(12, 250, 36, 8, sw, 2);
  pad(30, 257, 18, 6, sw, 3);
  pad(-4, 271, 26, 7, 0, 4);
  pad(14, 275, 22, 6, sw, 5);
}

/** 崖边修士背影（青衫、玉簪、背剑、朱红剑穗；右侧月光轮廓） */
function drawCultivatorBack(ctx, t) {
  const cx = 53;
  const fy = 292;
  const fl = Math.floor((t % 2.4) / 0.6); // 4 帧衣袂
  const flap = [0, 1, 2, 1][fl];
  // 投影（朝左下）
  R(ctx, 44, fy, 10, 1, '#090c16');
  R(ctx, 42, fy + 1, 8, 1, 'rgba(9,12,22,0.7)');
  // 下摆（梯形），左侧飘
  for (let y = fy - 14; y < fy; y++) {
    const k = (y - (fy - 14)) / 14;
    const half = Math.round(4 + k * 1.6);
    const l = cx - half - (y > fy - 5 ? flap : 0);
    R(ctx, l, y, half * 2 + 1 + (y > fy - 5 ? flap : 0), 1, '#1e4d45');
    R(ctx, l, y, 2, 1, '#112228');
    R(ctx, cx + half - 1, y, 1, 1, '#3e8c75');
    R(ctx, cx + half, y, 1, 1, '#c8d8f2');
  }
  R(ctx, cx - 1, fy - 13, 1, 12, '#163a34');
  // 上身
  R(ctx, cx - 4, fy - 22, 9, 9, '#1e4d45');
  R(ctx, cx - 4, fy - 22, 2, 9, '#112228');
  R(ctx, cx + 4, fy - 22, 1, 9, '#c8d8f2');
  R(ctx, cx - 4, fy - 15, 9, 1, '#2a6a5c');
  // 宽袖（下垂，随风）
  R(ctx, cx - 6 - flap, fy - 20, 3, 9, '#1a443d');
  R(ctx, cx - 6 - flap, fy - 12, 3 + flap, 2, '#163a34');
  R(ctx, cx + 4, fy - 20, 3, 9, '#2a6a5c');
  R(ctx, cx + 6, fy - 20, 1, 10, '#c8d8f2');
  // 背剑（斜挂，剑柄过右肩）
  for (let i = 0; i < 18; i++) {
    const x = cx + 5 - Math.round(i * 0.55);
    const y = fy - 27 + i;
    R(ctx, x, y, 1, 1, i < 3 ? '#e6c273' : '#2a2a33');
    if (i === 3) R(ctx, x - 1, y, 3, 1, '#e6c273');
  }
  // 剑穗
  const ts = Math.round(Math.sin(t * 2.6) * 1.2);
  R(ctx, cx + 6 + ts, fy - 26, 1, 3, '#c94232');
  R(ctx, cx + 7 + ts, fy - 24, 1, 2, '#e05a46');
  // 头（背影：只见发）
  R(ctx, cx - 3, fy - 29, 7, 7, '#15151c');
  R(ctx, cx + 3, fy - 28, 1, 5, '#c8d8f2');
  R(ctx, cx - 3, fy - 23, 7, 1, '#d8b898');
  // 发髻与玉簪
  R(ctx, cx - 1, fy - 32, 3, 3, '#15151c');
  R(ctx, cx - 3, fy - 31, 7, 1, '#e6c273');
  R(ctx, cx + 3, fy - 32, 1, 1, '#fff0c2');
  // 发带
  const rb = Math.round(Math.sin(t * 3.1) * 1);
  R(ctx, cx - 4, fy - 30, 1, 2, '#3e8c75');
  R(ctx, cx - 5, fy - 29 + rb, 1, 3, '#3e8c75');
  R(ctx, cx - 6, fy - 28 + rb * 2, 1, 2, '#2a6a5c');
}

/** 灵气微尘：崖边 S 形慢升 */
function drawMotes(ctx, t) {
  const r = rng(23);
  for (let i = 0; i < 10; i++) {
    const x0 = 20 + r() * 70;
    const sp = 3 + r() * 2;
    const ph = r();
    const life = 34 / sp;
    const p = ((t / life) + ph) % 1;
    const y = 300 - p * 34;
    const x = x0 + Math.sin(p * 6.3 + i) * 3;
    if (p > 0.9) continue;
    R(ctx, x, y, 1, 1, i % 3 === 0 ? '#e6c273' : '#5ac8a0');
  }
}

/** 偶发御剑流光：从宗门斜飞向天际 */
function drawSwordLight(ctx, t) {
  const period = 11.5;
  const n = Math.floor(t / period);
  const p = (t - n * period) / 1.8;
  if (p < 0 || p > 1) return;
  const toLeft = n % 2 === 0;
  const x0 = 118;
  const y0 = 104;
  const x1 = toLeft ? 18 : 176;
  const y1 = toLeft ? 40 : 26;
  const col = toLeft ? [155, 240, 210] : [242, 206, 116];
  for (let i = 0; i < 9; i++) {
    const q = p - i * 0.018;
    if (q < 0) break;
    const x = x0 + (x1 - x0) * q;
    const y = y0 + (y1 - y0) * q - Math.sin(q * Math.PI) * 10;
    const a = (1 - i / 9) * (p > 0.85 ? (1 - p) / 0.15 : 1);
    R(ctx, x, y, 1, 1, `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(2)})`);
  }
}

function drawBirds(ctx, t) {
  [[0, 84], [1, 92]].forEach(([i, y]) => {
    const x = ((t * (2.2 + i * 0.4) + i * 60) % 240) - 30;
    const flap = Math.floor(t * 3 + i) % 2;
    R(ctx, x, y, 1, 1, '#05070e');
    R(ctx, x - 1, y - flap, 1, 1, '#05070e');
    R(ctx, x + 1, y - flap, 1, 1, '#05070e');
  });
}

/** 不动的部分画进离屏画布缓存，每帧只画会动的 */
const CACHE = new Map();
function layer(W, H, fn) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  fn(x);
  return c;
}
function cached(key, W, H, fn) {
  const k = `${key}:${W}x${H}`;
  if (!CACHE.has(k)) { if (CACHE.size > 8) CACHE.clear(); CACHE.set(k, layer(W, H, fn)); }
  return CACHE.get(k);
}

/** 登录页主视觉 */
export function drawLoginArt(canvas, t) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const off = artOffset(H, LOGIN_BIAS);
  ctx.imageSmoothingEnabled = false;
  const back = cached('login-back', W, H, (x) => {
    drawSky(x, W, H, off);
    x.translate(0, off);
    drawMoon(x, MOON_X, MOON_Y);
    drawFarRange(x, 196, 14, 0.035, 0.6, '#1c2540', '#2c3858', 262);
    drawFarRange(x, 214, 11, 0.05, 2.2, '#263150', '#3a486e', 262);
    drawSubPeak(x);
    drawPeak(x);
  });
  const front = cached('login-front', W, H, (x) => {
    x.translate(0, off);
    drawShore(x);
    drawRightRock(x);
    drawCliff(x);
    R(x, 0, BASE_H, W, 200, '#090c16');
  });
  ctx.drawImage(back, 0, 0);
  drawStars(ctx, W, off, t, 'dyn');
  ctx.save();
  ctx.translate(0, off);
  drawBirds(ctx, t);
  drawSwordLight(ctx, t);
  drawSubPeakLamp(ctx, t);
  drawStairs(ctx, t);
  drawTemple(ctx, t);
  drawWaterfall(ctx, t);
  drawClouds(ctx, t, false);
  drawLake(ctx, t);
  drawClouds(ctx, t, true);
  ctx.restore();
  ctx.drawImage(front, 0, 0);
  ctx.save();
  ctx.translate(0, off);
  drawReeds(ctx, t);
  drawPine(ctx, t);
  drawCultivatorBack(ctx, t);
  drawMotes(ctx, t);
  ctx.restore();
}

/* ======================================================================
 * 大厅：《问剑峰 · 洞府观星台》——镜头落到半山洞府前的观星台，自己的修士站在聚灵阵上。
 * 月在左上，光从左上来：受光面在左/上。
 * ==================================================================== */

function drawFarSect(ctx) {
  // 右上远处更高的主宗：一角山峰与飞檐，冷蓝低对比
  for (let y = 96; y < 214; y++) {
    const l = Math.round(150 - (y - 96) * 0.42 + Math.sin(y * 0.9) * 0.6);
    R(ctx, l, y, BASE_W - l, 1, '#1a2240');
    R(ctx, l, y, 1, 1, '#34416a');
  }
  R(ctx, 146, 92, 34, 4, '#1a2240');
  R(ctx, 150, 86, 24, 6, '#161c33');
  R(ctx, 146, 84, 32, 2, '#2a3354');
  R(ctx, 145, 83, 1, 1, '#3d4b70');
  R(ctx, 154, 80, 18, 2, '#2a3354');
}
function drawFarSectLamps(ctx, t) {
  [[154, 0], [160, 1], [166, 2]].forEach(([x, i]) => R(ctx, x, 88, 1, 2, lampOn(t, 20 + i) ? '#d99a4f' : '#7a5a3a'));
}

function caveR(y) { return Math.round(64 + Math.sin(y * 0.11) * 4 + Math.sin(y * 0.37) * 1.5); }
function drawCave(ctx) {
  // 左侧崖壁（受光在左上）：按列画，顶缘一道月光
  for (let x = 0; x < 72; x++) {
    const top = Math.round(108 + Math.abs(Math.sin(x * 0.13)) * 5 + x * 0.32);
    let y0 = top;
    while (y0 < 250 && x >= caveR(y0)) y0++;
    if (y0 >= 250) continue;
    R(ctx, x, y0, 1, 250 - y0, '#1d2540');
    R(ctx, x, y0, 1, 2, y0 === top ? '#4a5b80' : '#2c3858');
  }
  for (let y = 112; y < 250; y++) {
    const r = caveR(y);
    R(ctx, r - 1, y, 1, 1, '#0d1220');
    if (y % 2 === 0) for (let x = (y * 3) % 7; x < r - 4; x += 7) if (y > 108 + x * 0.32 + 6) R(ctx, x, y, 2, 1, '#26304e');
  }
  // 石砌拱门
  for (let dy = 0; dy <= 18; dy++) {
    const hw = Math.round(Math.sqrt(18 * 18 - (18 - dy) * (18 - dy)) * 0.9);
    R(ctx, 30 - hw - 3, 186 + dy, hw * 2 + 7, 1, '#3a4562');
  }
  R(ctx, 13, 204, 35, 38, '#3a4562');
  for (let dy = 0; dy <= 16; dy++) {
    const hw = Math.round(Math.sqrt(16 * 16 - (16 - dy) * (16 - dy)) * 0.85);
    R(ctx, 30 - hw, 189 + dy, hw * 2 + 1, 1, '#0a0d18');
  }
  R(ctx, 17, 205, 27, 37, '#0a0d18');
  // 门内暖光
  R(ctx, 21, 214, 19, 28, 'rgba(242,168,75,0.10)');
  R(ctx, 25, 222, 11, 20, 'rgba(242,168,75,0.12)');
  // 拱石分块与左上受光
  [[13, 206], [13, 216], [13, 226], [44, 206], [44, 216], [44, 226]].forEach(([x, y]) => { R(ctx, x, y, 4, 1, '#151b2d'); });
  R(ctx, 13, 204, 1, 38, '#5a6d94');
  R(ctx, 16, 190, 3, 1, '#5a6d94'); R(ctx, 19, 188, 4, 1, '#5a6d94'); R(ctx, 23, 186, 7, 1, '#5a6d94');
  // 半檐
  R(ctx, 2, 176, 56, 4, '#3a3240');
  R(ctx, 2, 176, 56, 1, '#5a5266');
  R(ctx, 4, 180, 52, 1, '#151320');
  R(ctx, 58, 175, 3, 1, '#3a3240'); R(ctx, 61, 174, 1, 1, '#6a5a64');
  for (let x = 4; x < 56; x += 4) R(ctx, x, 177, 1, 3, '#2a2430');
  R(ctx, 8, 181, 2, 24, '#7a2e22'); R(ctx, 52, 181, 2, 60, '#7a2e22');
  R(ctx, 8, 181, 1, 24, '#b83b2a'); R(ctx, 52, 181, 1, 60, '#b83b2a');
  // 匾
  R(ctx, 22, 182, 16, 5, '#2a2026'); R(ctx, 23, 183, 14, 3, '#3a2a22');
  R(ctx, 26, 184, 2, 1, '#e6b95c'); R(ctx, 32, 184, 2, 1, '#e6b95c');
}
function drawCaveLantern(ctx, t) {
  // 灯笼（摇曳，照亮墙面与台面左半）
  const sw = Math.round(Math.sin(t * 1.6) * 1.2);
  const on = lampOn(t, 31);
  R(ctx, 41 + sw, 181, 1, 6, '#2a2026');
  R(ctx, 38 + sw, 196, 13, 12, 'rgba(242,168,75,0.07)');
  R(ctx, 39 + sw, 187, 5, 7, on ? '#d24a32' : '#a03a28');
  R(ctx, 40 + sw, 188, 3, 5, on ? '#f2a84b' : '#c0702e');
  R(ctx, 41 + sw, 189, 1, 3, '#fff0b8');
  R(ctx, 40 + sw, 194, 3, 1, '#e6b95c');
  R(ctx, 41 + sw, 195, 1, 2, '#c94232');
}

function drawTerrace(ctx) {
  const VX = 90;
  const VY = 196;
  // 台面
  for (let y = 246; y < 400; y++) {
    const d = (y - 246) / 144;
    R(ctx, 0, y, BASE_W, 1, d < 0.25 ? '#28324f' : d < 0.55 ? '#222b45' : '#1b2238');
  }
  // 横缝（越近越疏）
  [250, 256, 264, 274, 287, 304, 326, 354].forEach((y) => {
    R(ctx, 0, y, BASE_W, 1, '#141a2c');
    R(ctx, 0, y + 1, BASE_W, 1, '#323d5e');
  });
  // 纵缝：向远处汇聚
  for (let i = -9; i <= 9; i++) {
    for (let y = 247; y < 390; y++) {
      const x = Math.round(VX + (i * 14 * (y - VY)) / 60);
      if (x < 0 || x >= BASE_W) continue;
      R(ctx, x, y, 1, 1, '#141a2c');
    }
  }
  // 左侧灯笼暖光与左上月光
  for (let y = 246; y < 300; y++) {
    const w = Math.round(60 - (y - 246) * 0.6);
    if (w > 0) R(ctx, 0, y, w, 1, 'rgba(242,168,75,0.06)');
  }
  // 石栏（台后沿）
  R(ctx, 0, 240, BASE_W, 6, '#1b2238');
  R(ctx, 0, 240, BASE_W, 1, '#5a6d94');
  R(ctx, 0, 241, BASE_W, 1, '#3d4b70');
  R(ctx, 0, 245, BASE_W, 1, '#0d1220');
  for (let x = 66; x < BASE_W; x += 16) {
    R(ctx, x, 230, 4, 11, '#232c48');
    R(ctx, x, 230, 1, 11, '#5a6d94');
    R(ctx, x, 229, 4, 1, '#6a7aa0');
    R(ctx, x + 3, 231, 1, 10, '#0d1220');
  }
  R(ctx, 66, 233, BASE_W - 66, 1, '#3d4b70');
  // 近处压暗（托 UI）
  for (let y = 318; y < 400; y++) {
    const d = (y - 318) / 50;
    for (let x = (y % 2); x < BASE_W; x += d > 0.6 ? 1 : 2) R(ctx, x, y, 1, 1, '#0d111e');
  }
}

/** 聚灵阵：两圈透视椭圆 + 旋转符纹，随呼吸发光 */
function drawFormation(ctx, t, cx, cy, strength) {
  const pulse = 0.5 + Math.sin(t * 1.6) * 0.5;
  const ring = (rx, ry, col) => {
    for (let a = 0; a < 360; a += 3) {
      const r = (a * Math.PI) / 180;
      R(ctx, cx + Math.cos(r) * rx, cy + Math.sin(r) * ry, 1, 1, col);
    }
  };
  for (let dy = -10; dy <= 10; dy++) {
    const hw = Math.round(28 * Math.sqrt(1 - (dy * dy) / 100));
    R(ctx, cx - hw, cy + dy, hw * 2, 1, `rgba(90,200,160,${(0.05 + pulse * 0.05 * strength).toFixed(3)})`);
  }
  ring(28, 10, pulse > 0.5 ? '#5ac8a0' : '#3e9a7c');
  ring(20, 7, '#c9a24e');
  ring(12, 4, `rgba(230,194,115,${(0.5 + pulse * 0.4).toFixed(2)})`);
  for (let i = 0; i < 8; i++) {
    const a = t * 0.35 + (i * Math.PI) / 4;
    const x = cx + Math.cos(a) * 24;
    const y = cy + Math.sin(a) * 8.5;
    R(ctx, x, y, 2, 1, i % 2 ? '#9bf0d2' : '#f2ce74');
  }
}

/** 没有角色：聚灵台中央插一柄无主古剑，剑周一缕魂火 */
function drawEmptySword(ctx, t, cx, cy) {
  R(ctx, cx - 4, cy, 9, 2, '#141a2c');
  R(ctx, cx, cy - 26, 2, 26, '#9fb0c8');
  R(ctx, cx, cy - 26, 1, 26, '#dce8f5');
  R(ctx, cx - 3, cy - 28, 8, 2, '#c9a24e');
  R(ctx, cx, cy - 34, 2, 6, '#3a2a22');
  R(ctx, cx, cy - 35, 2, 1, '#e6c273');
  for (let i = 0; i < 9; i++) {
    const p = (t * 0.45 + i / 9) % 1;
    const x = cx + Math.round(Math.sin(p * 7 + i) * (2 + p * 4));
    const y = cy - 6 - p * 40;
    R(ctx, x, y, 1, 1, p < 0.5 ? '#9bf0d2' : 'rgba(230,194,115,0.7)');
  }
}

/** 大厅主视觉。hero = { realm, rootId, sectId } 或 null（还没有角色） */
export function drawLobbyArt(canvas, t, hero) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const off = artOffset(H, LOBBY_BIAS);
  ctx.imageSmoothingEnabled = false;
  const back = cached('lobby-back', W, H, (x) => {
    drawSky(x, W, H, off);
    x.translate(0, off);
    drawMoon(x, 42, 62);
    drawFarRange(x, 176, 12, 0.04, 1.4, '#1c2540', '#2c3858', 240);
    drawFarSect(x);
  });
  const front = cached('lobby-front', W, H, (x) => {
    x.translate(0, off);
    drawCave(x);
    drawTerrace(x);
    R(x, 0, BASE_H, W, 200, '#0d111e');
  });
  ctx.drawImage(back, 0, 0);
  drawStars(ctx, W, off, t, 'dyn');
  ctx.save();
  ctx.translate(0, off);
  drawBirds(ctx, t + 40);
  drawFarSectLamps(ctx, t);
  drawCloudBank(ctx, t, { base: 206, thick: 30, n: 12, rMin: 6, rMax: 13, speed: 0.7, body: '#26304d', mid: '#33405f', hi: '#4e6087', low: '#1a223b', seed: 15 });
  drawCloudBank(ctx, t, { base: 224, thick: 20, n: 11, rMin: 6, rMax: 11, speed: 1.3, body: '#3a4a6e', mid: '#5a6c94', hi: '#8ea4cc', low: '#26304d', seed: 21 });
  ctx.restore();
  ctx.drawImage(front, 0, 0);
  ctx.save();
  ctx.translate(0, off);
  drawCaveLantern(ctx, t);
  const cx = 104;
  const cy = 276;
  drawFormation(ctx, t, cx, cy, hero ? 1 : 0.4);
  if (hero) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(2, 2);
    pxDrawCultivator(ctx, 0, 0, { noHalo: true, realm: hero.realm || 0, rootId: hero.rootId || 'wuling', sectId: hero.sectId || null, pose: 'stand', t });
    ctx.restore();
    // 阵纹底光反照袍角
    R(ctx, cx - 8, cy - 4, 1, 2, 'rgba(155,240,210,0.5)');
    R(ctx, cx + 7, cy - 4, 1, 2, 'rgba(155,240,210,0.5)');
    if ((hero.realm || 0) >= 2) {
      // 境界光轮（场景原分辨率，细而不糊）
      const n = 16;
      const rr = 14 + Math.min(hero.realm, 9);
      for (let i = 0; i < n; i++) {
        const a = t * 0.9 + (i * Math.PI * 2) / n;
        const fx = Math.cos(a);
        const fy = Math.sin(a);
        if (fy > 0.2 && Math.abs(fx) < 0.45) continue; // 身后被挡住
        R(ctx, cx + fx * rr, cy - 20 + fy * rr * 0.45, 1, 1, i % 2 ? '#f2ce74' : '#9bf0d2');
      }
    }
    if ((hero.realm || 0) >= 3) {
      for (let i = 0; i < 6; i++) {
        const p = (t * 0.3 + i / 6) % 1;
        R(ctx, cx + Math.cos(p * 9 + i) * (14 - p * 6), cy - p * 50, 1, 1, i % 2 ? '#9bf0d2' : '#f2ce74');
      }
    }
  } else {
    drawEmptySword(ctx, t, cx, cy);
  }
  // 右侧古松枝（受光在左上）
  const sw = Math.round(Math.sin(t * 0.8) * 1);
  for (let y = 112; y < 230; y++) R(ctx, 174 + Math.round(Math.sin(y * 0.15) * 2), y, 7, 1, '#0f131e');
  R(ctx, 150, 150, 26, 2, '#0f131e');
  const pine = (x, y, w, h, s) => {
    for (let j = 0; j < h; j++) {
      const e = (j + 0.5 - h * 0.55) / (h * 0.62);
      const rw = Math.round(w * Math.sqrt(Math.max(0.12, 1 - e * e)));
      const x0 = x + Math.round((w - rw) / 2) + s;
      R(ctx, x0, y + j, rw, 1, j < 2 ? '#151c2e' : '#0e1320');
      if (j < 3) R(ctx, x0, y + j, 1, 1, '#4a5b80');
    }
    for (let i = 1; i < w - 1; i += 2) if (hash(i, x) < 0.5) R(ctx, x + i + s, y - 1, 1, 1, i < w * 0.4 ? '#3a4a6e' : '#1c2438');
  };
  pine(140, 136, 30, 8, sw);
  pine(154, 120, 26, 7, 0);
  pine(132, 150, 22, 6, sw);
  pine(158, 162, 22, 7, 0);
  ctx.restore();
}

/* ======================================================================
 * 角色列表：《宗门命牌观星殿》——推开洞府石门，殿内天窗星穹、壁刻浑天星盘、两道横梁悬着四块命牌。
 * rows：两排命牌顶沿在画布上的 y（由页面实际排版算出），横梁就画在那里，命牌像挂在梁上。
 * ==================================================================== */
function drawHallStatic(ctx, W, H, rows) {
  const [b1, b2] = rows;
  R(ctx, 0, 0, W, H, '#101629');
  // 石壁砌缝
  for (let y = 0; y < H; y += 12) {
    R(ctx, 0, y, W, 1, '#0d1222');
    for (let x = (y / 12) % 2 ? 0 : 11; x < W; x += 22) R(ctx, x, y, 1, 12, '#0d1222');
  }
  // 天窗：圆窗透出星穹，暗木格栅
  const cx = 90;
  const cy = 18;
  for (let y = 0; y < cy + 58; y++) {
    const dy = y - cy;
    const hw = Math.round(Math.sqrt(Math.max(0, 58 * 58 - dy * dy)));
    if (hw <= 0) continue;
    R(ctx, cx - hw, y, hw * 2, 1, '#242e4a');
    const iw = Math.round(Math.sqrt(Math.max(0, 54 * 54 - dy * dy)));
    if (iw > 0) R(ctx, cx - iw, y, iw * 2, 1, y < 30 ? '#141b33' : '#1d2745');
  }
  const s = rng(41);
  for (let i = 0; i < 20; i++) {
    const a = s() * Math.PI;
    const r = s() * 52;
    R(ctx, cx + Math.cos(a) * r * (s() < 0.5 ? -1 : 1), cy + Math.sin(a) * r * 0.9, 1, 1, s() < 0.3 ? '#d8e4f8' : '#7d8db4');
  }
  for (let x = cx - 54; x <= cx + 54; x += 13) R(ctx, x, 0, 1, cy + 54, '#0b0f1d');
  for (let y = 8; y < cy + 54; y += 14) R(ctx, cx - 54, y, 108, 1, '#0b0f1d');
  for (let a = 0; a < Math.PI; a += 0.02) R(ctx, cx + Math.cos(a) * 56, cy + Math.sin(a) * 56, 1, 2, '#435275');
  // 月华斜光
  for (let i = 0; i < 3; i++) {
    for (let y = cy + 50; y < 300; y++) {
      const x = Math.round(70 + i * 16 + (y - cy) * 0.22);
      R(ctx, x, y, 6, 1, 'rgba(150,170,220,0.035)');
    }
  }
  // 浑天星盘（壁刻，低对比）
  const sx = 90;
  const sy = Math.round((b1 + b2) / 2 + 52);
  const ring = (r, col, step) => { for (let a = 0; a < Math.PI * 2; a += step) R(ctx, sx + Math.cos(a) * r, sy + Math.sin(a) * r, 1, 1, col); };
  ring(68, '#283352', 0.012);
  ring(66, '#1a233d', 0.03);
  ring(48, '#283352', 0.016);
  ring(24, '#283352', 0.03);
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    for (let r = 26; r < 66; r += 2) R(ctx, sx + Math.cos(a) * r, sy + Math.sin(a) * r, 1, 1, '#1a233d');
  }
  // 横梁
  [b1, b2].forEach((y) => {
    R(ctx, 0, y - 4, W, 6, '#161d33');
    R(ctx, 0, y - 4, W, 1, '#435275');
    R(ctx, 0, y + 2, W, 2, '#0b0f1d');
    for (let x = 6; x < W; x += 24) R(ctx, x, y - 3, 1, 4, '#0b0f1d');
  });
  // 朱漆殿柱
  [[0, 1], [169, -1]].forEach(([x0, dir]) => {
    R(ctx, x0, 0, 11, H, '#261013');
    R(ctx, dir > 0 ? x0 + 7 : x0 + 1, 0, 3, H, '#4a1d1b');
    R(ctx, dir > 0 ? x0 + 10 : x0, 0, 1, H, '#6e4e33');
    R(ctx, x0, H - 30, 11, 4, '#3a2a22');
    R(ctx, x0, H - 30, 11, 1, '#6e4e33');
  });
  // 地砖
  const fy = Math.min(H - 40, b2 + 120);
  for (let y = fy; y < H; y++) R(ctx, 0, y, W, 1, y < fy + 20 ? '#1d2540' : '#161d33');
  R(ctx, 0, fy, W, 1, '#435275');
  [fy + 6, fy + 14, fy + 26, fy + 44].forEach((y) => R(ctx, 0, y, W, 1, '#0b0f1d'));
  for (let i = -8; i <= 8; i++) for (let y = fy + 1; y < H; y++) {
    const x = Math.round(90 + (i * 14 * (y - fy + 30)) / 40);
    if (x >= 0 && x < W) R(ctx, x, y, 1, 1, '#0b0f1d');
  }
  // 香炉
  R(ctx, 84, fy - 2, 12, 6, '#2a3a3c');
  R(ctx, 83, fy - 3, 14, 1, '#4f6a66');
  R(ctx, 85, fy + 4, 2, 2, '#1a2426'); R(ctx, 93, fy + 4, 2, 2, '#1a2426');
  R(ctx, 87, fy - 1, 6, 1, '#8c4726');
  // 底部沉暗
  for (let y = fy + 30; y < H; y++) for (let x = y % 2; x < W; x += y > fy + 50 ? 1 : 2) R(ctx, x, y, 1, 1, '#080b16');
}

function drawHallDynamic(ctx, W, H, t, rows) {
  const [b1, b2] = rows;
  // 壁灯
  [[12, b1 + 30], [168, b1 + 30], [12, b2 + 34], [168, b2 + 34]].forEach(([x, y], i) => {
    const f = Math.floor(t * 4 + i) % 3;
    R(ctx, x - 1, y + 3, 3, 1, '#3a2a22');
    R(ctx, x - 4, y - 5, 9, 10, 'rgba(242,168,75,0.06)');
    R(ctx, x - 2, y - 3, 5, 6, 'rgba(242,168,75,0.08)');
    R(ctx, x - 1, y, 3, 3, '#8c4726');
    R(ctx, x, y - 1 - (f === 1 ? 1 : 0), 1, 3, '#f2a84b');
    R(ctx, x, y, 1, 1, '#fff0b8');
  });
  // 星盘外环刻度慢转、星宿呼吸
  const sx = 90;
  const sy = Math.round((b1 + b2) / 2 + 52);
  const rot = Math.floor(t / 4) * 0.05;
  for (let k = 0; k < 28; k++) {
    const a = rot + (k * Math.PI * 2) / 28;
    const lit = k % 5 === 0 && Math.sin(t * 0.8 + k) > 0.2;
    R(ctx, sx + Math.cos(a) * 58, sy + Math.sin(a) * 58, 1, 1, lit ? '#6b5b3a' : '#283352');
  }
  // 香炉青烟（沿中缝上升）
  const fy = Math.min(H - 40, b2 + 120);
  for (let i = 0; i < 26; i++) {
    const y = fy - 4 - i * 2;
    const x = 90 + Math.round(Math.sin(t * 2 + i * 0.35) * (i / 14));
    R(ctx, x, y, 1, 2, i < 10 ? 'rgba(61,91,102,0.7)' : 'rgba(30,44,59,0.6)');
  }
}

export function drawHallArt(canvas, t, rows) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.imageSmoothingEnabled = false;
  const r = rows && rows.length === 2 ? rows.map((v) => Math.round(v)) : [52, 170];
  const back = cached(`hall-${r[0]}-${r[1]}`, W, H, (x) => drawHallStatic(x, W, H, r));
  ctx.drawImage(back, 0, 0);
  drawHallDynamic(ctx, W, H, t, r);
}

/** 命牌里的小景：52 × 39 逻辑像素，按整数倍放大。state：sel / cur / idle / end / empty */
export function drawRoleNiche(canvas, t, hero, state) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  ctx.imageSmoothingEnabled = false;
  R(ctx, 0, 0, W, H, '#090e1c');
  [[6, 4], [44, 6], [14, 11], [38, 15], [27, 3]].forEach(([x, y]) => R(ctx, x, y, 1, 1, '#3a496e'));
  const cx = Math.floor(W / 2);
  const fy = H - 5;
  const empty = state === 'empty' || state === 'empty-sel';
  const active = state === 'sel' || state === 'cur' || state === 'empty-sel';
  // 小聚灵阵
  for (let a = 0; a < Math.PI * 2; a += 0.12) {
    R(ctx, cx + Math.cos(a) * 16, fy + Math.sin(a) * 3.5, 1, 1, (state === 'empty' || state === 'end') ? '#1d283b' : active ? (Math.sin(t * 1.6) > 0 ? '#5ac8a0' : '#3e9a7c') : '#24423c');
  }
  if (empty) {
    // 无字碑
    R(ctx, cx - 5, fy - 20, 10, 20, '#1a2438');
    R(ctx, cx - 4, fy - 22, 8, 2, '#1a2438');
    R(ctx, cx - 2, fy - 23, 4, 1, '#1a2438');
    R(ctx, cx - 5, fy - 20, 1, 20, '#3a4d6b');
    R(ctx, cx - 4, fy - 22, 1, 2, '#3a4d6b');
    const glow = t ? 0.55 + (Math.sin(t * 1.75) + 1) * 0.2 : 0.7;
    const col = active ? '#9bf0d2' : `rgba(67,120,110,${glow.toFixed(2)})`;
    R(ctx, cx - 1, fy - 15, 2, 6, col);
    R(ctx, cx - 3, fy - 13, 6, 2, col);
    if (active) for (let i = 0; i < 2; i++) { const p = (t * 0.4 + i / 2) % 1; R(ctx, cx + (i ? 4 : -4), fy - 6 - p * 20, 1, 1, '#9bf0d2'); }
    return;
  }
  if (!hero) return;
  pxDrawCultivator(ctx, cx, fy - 1, { noHalo: true, realm: hero.realm || 0, rootId: hero.rootId || 'wuling', sectId: hero.sectId || null, pose: 'stand', t: active ? t : 1.2 });
  if (state === 'end') {
    R(ctx, 0, 0, W, H, 'rgba(18,26,34,0.55)');
    for (let i = 0; i < 8; i++) R(ctx, W - 4 - i, 2 + i * 1.4, 1, 1, '#4a5263');
  }
  if (state === 'sel' && (hero.realm || 0) >= 2) {
    for (let i = 0; i < 3; i++) { const p = (t * 0.35 + i / 3) % 1; R(ctx, cx + Math.cos(i * 2.1 + p * 6) * 9, fy - 2 - p * 26, 1, 1, i % 2 ? '#9bf0d2' : '#f2ce74'); }
  }
}
