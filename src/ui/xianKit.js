/**
 * 仙界界面的公用小零件：像素小图、数字格式、胜算字样、卡片、对手行、小页签。
 * 各页（丹器 / 历练 / 神庭 / 天下 / 仙身 / 法则）都从这里取，保证样子一致。
 *
 * 约定：
 * - 按钮一律 `<button type="button" data-act="页.动作" data-arg="参数">`，由 xianPanel.js 统一分发。
 * - 卡片用 card()，对手用 foeRow()，材料用 costRow()/gainRow()，进度条用 bar()。
 * - 所有玩家看得到的字都用中文白话。
 */
import { RES } from '../data/xianCraft.js';

export const px = (rects, size = 12, cls = '') => `<svg class="px-ico ${cls}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
export const R = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;

/** 材料小图标（12×12 像素）。 */
export const MAT_ICON = {
  xianjing: px(R(5, 1, 2, 1, '#e8fbff') + R(4, 2, 4, 1, '#9fe8ff') + R(3, 3, 6, 1, '#6cd0f0') + R(2, 4, 8, 3, '#3fb3e0') + R(3, 7, 6, 1, '#2a8fc0') + R(4, 8, 4, 1, '#1f6f9a') + R(5, 9, 2, 1, '#164f70') + R(4, 4, 1, 2, '#e8fbff') + R(5, 3, 1, 1, '#e8fbff')),
  xingsha: px(R(2, 3, 1, 1, '#ffe699') + R(5, 1, 2, 2, '#e6b95c') + R(9, 3, 1, 1, '#ffe699') + R(3, 6, 2, 2, '#6cb4db') + R(7, 5, 2, 2, '#ffe699') + R(5, 9, 2, 1, '#e6b95c') + R(1, 9, 1, 1, '#6cb4db') + R(10, 8, 1, 1, '#6cb4db') + R(8, 9, 1, 1, '#ffe699')),
  daoyun: px(R(4, 1, 4, 1, '#d8b4ff') + R(2, 2, 2, 1, '#b685f0') + R(8, 2, 2, 1, '#b685f0') + R(1, 3, 1, 3, '#8a5cc8') + R(10, 3, 1, 3, '#b685f0') + R(5, 4, 3, 1, '#e9d5ff') + R(4, 5, 1, 2, '#d8b4ff') + R(7, 5, 1, 1, '#b685f0') + R(2, 6, 2, 1, '#8a5cc8') + R(5, 7, 3, 1, '#b685f0') + R(8, 6, 2, 2, '#d8b4ff') + R(3, 8, 2, 1, '#8a5cc8') + R(4, 9, 4, 1, '#b685f0')),
  qihun: px(R(5, 1, 2, 2, '#f0d6ff') + R(4, 3, 4, 2, '#c08cff') + R(3, 5, 6, 3, '#9a5cf0') + R(4, 8, 4, 2, '#6c3cc0') + R(5, 4, 1, 2, '#f0d6ff') + R(4, 6, 1, 1, '#06080e') + R(7, 6, 1, 1, '#06080e')),
  cao: px(R(5, 6, 1, 5, '#3f8a4a') + R(2, 3, 3, 1, '#7fe0a0') + R(1, 4, 4, 2, '#58b98a') + R(3, 6, 2, 1, '#2f7a58') + R(7, 2, 3, 1, '#9ff0c0') + R(6, 3, 5, 2, '#58b98a') + R(7, 5, 2, 1, '#2f7a58') + R(4, 0, 2, 2, '#f07660') + R(4, 10, 4, 1, '#5a3a1a')),
  jin: px(R(3, 4, 6, 1, '#ffe699') + R(2, 5, 8, 1, '#e6b95c') + R(1, 6, 10, 3, '#c99a45') + R(1, 9, 10, 1, '#7a5a24') + R(3, 6, 3, 1, '#ffe699') + R(2, 3, 8, 1, '#06080e')),
  /** 没有专门图的材料（残页、器图、龙血藤、玉、功勋……）统一用一张卷轴。 */
  scroll: px(R(2, 2, 8, 1, '#c6bea8') + R(1, 3, 10, 6, '#efe4c8') + R(2, 9, 8, 1, '#c6bea8') + R(1, 3, 1, 6, '#9c7c3c') + R(10, 3, 1, 6, '#9c7c3c') + R(3, 4, 6, 1, '#8a6a2c') + R(3, 6, 5, 1, '#8a6a2c') + R(3, 8, 4, 1, '#8a6a2c')),
};
export function matIcon(key) {
  const k = String(key || '');
  if (k.startsWith('cao')) return MAT_ICON.cao;
  if (k.startsWith('jin')) return MAT_ICON.jin;
  return MAT_ICON[k] || MAT_ICON.scroll;
}
export const resName = (k) => RES[k]?.name || k;

export const fmt = (n) => Math.round(Number(n) || 0).toLocaleString();
export const pct = (p, d = 0) => `${(Number(p || 0) * 100).toFixed(d)}%`;
export function leftText(ms) {
  const m = Math.max(0, Math.ceil(ms / 60000));
  if (m >= 60 * 24) return `${Math.floor(m / 1440)} 天 ${Math.floor((m % 1440) / 60)} 时`;
  if (m >= 60) return `${Math.floor(m / 60)} 时 ${m % 60} 分`;
  return `${m} 分`;
}
export const chanceWord = (p) => (p >= 0.75 ? '稳胜' : p >= 0.55 ? '占优' : p >= 0.4 ? '五五开' : p >= 0.2 ? '吃力' : '难敌');
export const chanceCls = (p) => (p >= 0.55 ? 'is-good' : p >= 0.4 ? 'is-even' : 'is-bad');

export function bar(cur, max, cls = '') {
  const p = max > 0 ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
  return `<div class="xian-bar ${cls}"><i style="width:${p.toFixed(1)}%"></i></div>`;
}

/** 材料清单：花费（不够的标红）。 */
export function costRow(x, cost) {
  const res = x?.craft?.res || {};
  return `<span class="xd-cost">${Object.entries(cost || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span class="${(res[k] || 0) < v ? 'is-lack' : ''}" title="${resName(k)}">${matIcon(k)}${fmt(v)}</span>`).join('')}</span>`;
}
/** 材料清单：收获。 */
export function gainRow(gain, empty = '') {
  const s = Object.entries(gain || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span title="${resName(k)}">${matIcon(k)}${fmt(v)}</span>`).join('');
  return s ? `<span class="xd-cost">${s}</span>` : empty;
}
/** 收获写成一句话：「仙晶 12，星砂 3」。 */
export const gainText = (g) => Object.entries(g || {}).filter(([, v]) => v > 0).map(([k, v]) => `${resName(k)} ${fmt(v)}`).join('，');

/** 卡片：标题 + 右上角小牌 + 内容。 */
export function card(title, tag, body, cls = '') {
  return `<div class="shop-card xian-card ${cls}">
    <div class="shop-card-top"><b>${title}</b>${tag ? `<span class="shop-tag">${tag}</span>` : ''}</div>
    ${body}
  </div>`;
}

/** 卡片底部一行：左边说明，右边按钮（可多个）。 */
export const foot = (left, buttons) => `<div class="shop-foot"><span class="shop-mile">${left || ''}</span><span class="xk-btns">${buttons || ''}</span></div>`;

/** 按钮。kind 是 data-act；primary/outline/ghost。 */
export function btn(label, act, arg = '', { disabled = false, style = 'primary', title = '' } = {}) {
  const cls = style === 'outline' ? 'btn-primary-outline' : style === 'ghost' ? 'btn-ghost' : 'btn-primary';
  return `<button type="button" class="btn ${cls} btn-sm" data-act="${act}"${arg !== '' && arg != null ? ` data-arg="${String(arg).replace(/"/g, '&quot;')}"` : ''}${disabled ? ' disabled' : ''}${title ? ` title="${title}"` : ''}>${label}</button>`;
}

/**
 * 对手一行：左边小方块（上小字 + 下大字），中间名字和说明，右边胜算和按钮。
 * chance 为 null 时不显示胜算。
 */
export function foeRow({ top = '', big = '', name, sub = '', chance = null, chanceText = '', button = '', cls = '' }) {
  const ch = chance == null ? (chanceText ? `<em>${chanceText}</em>` : '') : `<em class="${chanceCls(chance)}">${chanceText || chanceWord(chance)}</em>`;
  return `<div class="xian-foe ${cls}"><div class="xian-foe-seat"><span>${top}</span><b>${big}</b></div><div class="xian-foe-main"><b>${name}</b><span>${sub}</span></div>${ch}${button}</div>`;
}

/**
 * 跳页按钮：点了切到别的页（和小页签），比如「去镇魔天塔」。tab 是页名（body/craft/trial/court/world/law/board），sub 是小页签名。
 */
export function gotoBtn(label, tab, sub = '', { style = 'ghost' } = {}) {
  const cls = style === 'outline' ? 'btn-primary-outline' : style === 'primary' ? 'btn-primary' : 'btn-ghost';
  return `<button type="button" class="btn ${cls} btn-sm xk-goto" data-goto="${tab}${sub ? `:${sub}` : ''}">${label}</button>`;
}

/** 联网时用服务器核定的境界（按上线时长封顶），单机用本机境界。 */
export function effRealm(x, online) {
  return online && Number.isFinite(Number(x?.court?.serverRealm)) ? Number(x.court.serverRealm) : Number(x?.realm) || 0;
}

/** 页内小页签。items: [[key, 名字, 有红点?]]。 */
export function subtabs(tab, items, cur) {
  return `<div class="xian-subtabs${items.length > 3 ? ' is-many' : ''}">${items.map(([k, name, dot]) => `<button type="button" data-sub="${tab}:${k}" class="${cur === k ? 'is-on' : ''}">${name}${dot ? '<i class="xian-dot"></i>' : ''}</button>`).join('')}</div>`;
}

/** 一行一行的小清单（规则说明、状态）。 */
export const list = (items, cls = '') => `<ul class="xk-list ${cls}">${items.filter(Boolean).map((s) => `<li>${s}</li>`).join('')}</ul>`;

/** 空状态。 */
export const empty = (s) => `<p class="xian-empty">${s}</p>`;

/** 小提示字。 */
export const tip = (s) => `<p class="xd-tip">${s}</p>`;
