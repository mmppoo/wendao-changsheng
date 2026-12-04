/**
 * v10.2 仙界「丹器」页的画法：材料条、丹炉、丹方、丹囊（器阁、秘境、镇魔塔后面一块块加）。
 * 全部像素小图用内联 SVG（crispEdges），和游戏的像素风一致；规则在 engine/xianCraft.js。
 */
import * as X from '../engine/xian.js';
import * as K from '../engine/xianCraft.js';
import { RES, RECIPES, PILL_GRADES, furnaceSlots, tierOfRealm } from '../data/xianCraft.js';

const px = (rects, size = 12, cls = '') => `<svg class="px-ico ${cls}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
const R = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;

/** 材料小图标（12×12 像素）。 */
export const MAT_ICON = {
  xianjing: px(R(5, 1, 2, 1, '#e8fbff') + R(4, 2, 4, 1, '#9fe8ff') + R(3, 3, 6, 1, '#6cd0f0') + R(2, 4, 8, 3, '#3fb3e0') + R(3, 7, 6, 1, '#2a8fc0') + R(4, 8, 4, 1, '#1f6f9a') + R(5, 9, 2, 1, '#164f70') + R(4, 4, 1, 2, '#e8fbff') + R(5, 3, 1, 1, '#e8fbff')),
  xingsha: px(R(2, 3, 1, 1, '#ffe699') + R(5, 1, 2, 2, '#e6b95c') + R(9, 3, 1, 1, '#ffe699') + R(3, 6, 2, 2, '#6cb4db') + R(7, 5, 2, 2, '#ffe699') + R(5, 9, 2, 1, '#e6b95c') + R(1, 9, 1, 1, '#6cb4db') + R(10, 8, 1, 1, '#6cb4db') + R(8, 9, 1, 1, '#ffe699')),
  daoyun: px(R(4, 1, 4, 1, '#d8b4ff') + R(2, 2, 2, 1, '#b685f0') + R(8, 2, 2, 1, '#b685f0') + R(1, 3, 1, 3, '#8a5cc8') + R(10, 3, 1, 3, '#b685f0') + R(5, 4, 3, 1, '#e9d5ff') + R(4, 5, 1, 2, '#d8b4ff') + R(7, 5, 1, 1, '#b685f0') + R(2, 6, 2, 1, '#8a5cc8') + R(5, 7, 3, 1, '#b685f0') + R(8, 6, 2, 2, '#d8b4ff') + R(3, 8, 2, 1, '#8a5cc8') + R(4, 9, 4, 1, '#b685f0')),
  qihun: px(R(5, 1, 2, 2, '#f0d6ff') + R(4, 3, 4, 2, '#c08cff') + R(3, 5, 6, 3, '#9a5cf0') + R(4, 8, 4, 2, '#6c3cc0') + R(5, 4, 1, 2, '#f0d6ff') + R(4, 6, 1, 1, '#06080e') + R(7, 6, 1, 1, '#06080e')),
  cao: px(R(5, 6, 1, 5, '#3f8a4a') + R(2, 3, 3, 1, '#7fe0a0') + R(1, 4, 4, 2, '#58b98a') + R(3, 6, 2, 1, '#2f7a58') + R(7, 2, 3, 1, '#9ff0c0') + R(6, 3, 5, 2, '#58b98a') + R(7, 5, 2, 1, '#2f7a58') + R(4, 0, 2, 2, '#f07660') + R(4, 10, 4, 1, '#5a3a1a')),
  jin: px(R(3, 4, 6, 1, '#ffe699') + R(2, 5, 8, 1, '#e6b95c') + R(1, 6, 10, 3, '#c99a45') + R(1, 9, 10, 1, '#7a5a24') + R(3, 6, 3, 1, '#ffe699') + R(2, 3, 8, 1, '#06080e')),
};
export function matIcon(key) {
  if (key.startsWith('cao')) return MAT_ICON.cao;
  if (key.startsWith('jin')) return MAT_ICON.jin;
  return MAT_ICON[key] || '';
}

/** 丹丸小图（按用途配色）。 */
const PILL_COLOR = { dx: ['#ffe699', '#e6b95c', '#9c7c3c'], perm: ['#ffd0c8', '#f07660', '#a8382a'], law: ['#d8f8e8', '#58b98a', '#2f7a58'], rtrial: ['#fff4c4', '#ffcf5c', '#b8862a'], fight: ['#e9d5ff', '#b685f0', '#6c3cc0'] };
export function pillIcon(kind) {
  const [hi, mid, lo] = PILL_COLOR[kind] || PILL_COLOR.dx;
  return px(R(4, 2, 4, 1, mid) + R(3, 3, 6, 1, mid) + R(2, 4, 8, 4, mid) + R(3, 8, 6, 1, lo) + R(4, 9, 4, 1, lo) + R(2, 7, 8, 1, lo) + R(4, 4, 2, 2, hi) + R(3, 5, 1, 1, hi) + R(6, 3, 1, 1, hi), 12, 'is-pill');
}
const KIND_NAME = { dx: '道行', perm: '永久', law: '法则', rtrial: '破境', fight: '斗法' };

/** 八卦丹炉（24×24 像素）：炉火、丹烟由 CSS 动。 */
const FURNACE = (() => {
  const o = '#1a0e06';
  const b1 = '#7a4a1c';
  const b2 = '#a8682a';
  const b3 = '#d89a4a';
  const g = '#ffe699';
  return `<svg class="xd-stove-svg" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
    <g class="xd-smoke">${R(11, 0, 2, 1, '#c6bea8')}${R(10, 1, 2, 1, '#8e99ad')}${R(12, 2, 2, 1, '#c6bea8')}</g>
    ${R(10, 3, 4, 1, o)}${R(11, 3, 2, 1, g)}
    ${R(7, 4, 10, 1, o)}${R(8, 5, 8, 1, b3)}${R(6, 5, 2, 1, o)}${R(16, 5, 2, 1, o)}
    ${R(5, 6, 14, 1, o)}${R(4, 7, 1, 8, o)}${R(19, 7, 1, 8, o)}${R(5, 15, 14, 1, o)}
    ${R(5, 7, 14, 8, b2)}${R(5, 7, 3, 8, b1)}${R(16, 7, 3, 8, b1)}${R(8, 7, 2, 7, b3)}
    ${R(5, 9, 14, 1, g)}${R(5, 10, 14, 1, b1)}
    ${R(10, 11, 4, 3, o)}${R(11, 12, 2, 1, '#f07660')}
    ${R(2, 8, 2, 1, o)}${R(2, 9, 1, 3, o)}${R(20, 8, 2, 1, o)}${R(21, 9, 1, 3, o)}
    ${R(6, 16, 2, 3, o)}${R(16, 16, 2, 3, o)}${R(11, 16, 2, 2, o)}
    <g class="xd-fire">${R(8, 19, 2, 2, '#f07660')}${R(10, 18, 4, 3, '#ffcf5c')}${R(14, 19, 2, 2, '#f07660')}${R(11, 20, 2, 2, '#fff4c4')}${R(9, 21, 6, 1, '#d44d38')}</g>
    ${R(5, 22, 14, 1, '#3a2a1a')}
  </svg>`;
})();

const fmt = (n) => Math.round(Number(n) || 0).toLocaleString();
function leftText(ms) {
  const m = Math.ceil(ms / 60000);
  if (m >= 60) return `${Math.floor(m / 60)} 时 ${m % 60} 分`;
  return `${m} 分`;
}
const pct = (p) => `${Math.round(p * 100)}%`;

/** 顶上的材料条（只列这一页要用的）。 */
export function matsStrip(x, keys) {
  const res = x.craft.res;
  return `<div class="xd-mats">${keys.map((k) => `<div class="xd-mat" title="${RES[k].desc}">${matIcon(k)}<span>${RES[k].name}</span><b>${fmt(res[k])}</b></div>`).join('')}</div>`;
}

export function danHtml(x, t, escapeHtml) {
  const tier = tierOfRealm(x.realm);
  const fs = K.furnaceState(x, t);
  const slots = [];
  for (let i = 0; i < 3; i++) {
    const j = fs.jobs[i];
    if (i >= fs.slots) {
      slots.push(`<div class="xd-furnace is-locked"><div class="xd-stove">${FURNACE}</div><div class="xd-fmain"><b>第${'一二三'[i]}口炉</b><span>${i === 1 ? '天尊' : '太初'}境开炉</span></div></div>`);
    } else if (!j) {
      slots.push(`<div class="xd-furnace is-empty"><div class="xd-stove">${FURNACE}</div><div class="xd-fmain"><b>空炉</b><span>从下面的丹方里挑一张开炉</span></div></div>`);
    } else {
      const r = RECIPES.find((q) => q.id === j.what);
      const total = j.end - j.start;
      const done = Math.max(0, Math.min(1, (t - j.start) / total));
      slots.push(`<div class="xd-furnace ${j.ready ? 'is-ready' : 'is-burning'}">
        <div class="xd-stove">${FURNACE}</div>
        <div class="xd-fmain"><b>${r.name}</b><span>${j.ready ? '丹成与否，开炉方知' : `还要 ${leftText(j.left)}`}</span>
          <div class="xd-heat"><i style="width:${(done * 100).toFixed(1)}%"></i></div></div>
        ${j.ready ? `<button type="button" class="btn btn-primary btn-sm" data-act="collect" data-arg="${j.id}">开炉</button>` : ''}
      </div>`);
    }
  }
  const lawBoost = 0.01 * (x.laws?.pill || 0);
  const recipes = RECIPES.map((r) => {
    const locked = x.realm < r.minRealm;
    const cost = K.recipeCost(x, r);
    const can = !locked && fs.free > 0 && K.canPay(x, cost);
    const rate = K.pillRate(x, r);
    const hrs = K.pillHours(x, r);
    const timeTxt = hrs < 1 ? `${Math.round(hrs * 60)} 分` : `${+hrs.toFixed(1)} 时`;
    const st = K.pillUseStatus(x, r.id, t);
    const limit = r.kind === 'perm' ? `已服 ${st.used}/${st.max}` : r.kind === 'dx' ? `今日 ${st.used}/${st.max}` : r.kind === 'law' ? `本周 ${st.used}/${st.max}` : '';
    return `<div class="xd-recipe k-${r.kind}${locked ? ' is-locked' : ''}">
      <div class="xd-ricon">${pillIcon(r.kind)}</div>
      <div class="xd-rmain">
        <div class="xd-rname"><b>${r.name}</b><em>${KIND_NAME[r.kind]}</em>${limit ? `<small>${limit}</small>` : ''}</div>
        <p>${escapeHtml(r.desc)}</p>
        <div class="xd-cost">${locked ? `<span class="is-lack">${X.XIAN_REALMS[r.minRealm].name}境可炼</span>` : Object.entries(cost).map(([k, v]) => `<span class="${(x.craft.res[k] || 0) < v ? 'is-lack' : ''}">${matIcon(k)}${v}</span>`).join('')}</div>
      </div>
      <div class="xd-rside">
        <span>${timeTxt}</span><span class="xd-rate">${locked ? '—' : `成丹 ${pct(rate)}`}</span>
        <button type="button" class="btn btn-primary-outline btn-sm" data-act="pstart" data-arg="${r.id}" ${can ? '' : 'disabled'}>开炉</button>
      </div>
    </div>`;
  }).join('');
  const bag = K.bagList(x);
  const buff = K.fightBuffLeft(x);
  const bagRows = bag.length ? bag.map((b) => {
    const r = RECIPES.find((q) => q.id === b.id);
    const st = K.pillUseStatus(x, b.id, t);
    const can = st.left > 0 && !(r.kind === 'rtrial' && buff.rtrial > 0);
    return `<div class="xd-bagitem k-${r.kind}">
      <div class="xd-ricon">${pillIcon(r.kind)}</div>
      <div class="xd-bmain"><b>${r.name}<i>×${b.count}</i></b><span>最好 ${PILL_GRADES[b.best].name}${st.max !== Infinity ? ` · ${st.per}还能服 ${Math.max(0, st.left)}` : ''}</span></div>
      <button type="button" class="btn btn-primary btn-sm" data-act="puse" data-arg="${b.id}" ${can ? '' : 'disabled'}>服用</button>
    </div>`;
  }).join('') : '<p class="xian-empty">丹囊还空着。炉里出的丹会放在这里，成色高的先服。</p>';
  const buffs = [
    buff.fights > 0 ? `紫霄药力还剩 ${buff.fights} 场（战力 +${pct(buff.pct)}）` : '',
    buff.rtrial > 0 ? `破障金丹已服，下次破境试炼战力 +${pct(buff.rtrial)}` : '',
  ].filter(Boolean).map((s) => `<li>${s}</li>`).join('');
  const perm = X.pillBonus(x);
  return `
    ${matsStrip(x, ['xianjing', 'xingsha', 'daoyun', `cao${tier}`])}
    <div class="shop-card xian-card xd-room">
      <div class="shop-card-top"><b>太上丹房</b><span class="shop-tag">炉位 ${fs.slots} · 丹道加成 +${pct(lawBoost)}</span></div>
      <div class="xd-furnaces">${slots.join('')}</div>
      <p class="xd-tip">开炉后离线照烧，到点回来开炉取丹。没成的退一半星砂，同一张丹方下次成丹率 +10%。${x.office === 'danfang' ? '你在太上丹房当差，挂炉快两成。' : ''}</p>
    </div>
    <div class="shop-card xian-card">
      <div class="shop-card-top"><b>丹囊</b><span class="shop-tag">永久丹已加战力 +${(perm * 100).toFixed(1)}%</span></div>
      ${buffs ? `<ul class="xd-buffs">${buffs}</ul>` : ''}
      <div class="xd-bag">${bagRows}</div>
    </div>
    <div class="shop-card xian-card">
      <div class="shop-card-top"><b>丹方</b><span class="shop-tag">仙草用${['玄', '地', '天', '混沌'][tier]}阶</span></div>
      <div class="xd-recipes">${recipes}</div>
    </div>`;
}
