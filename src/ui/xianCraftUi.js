/**
 * v10.2 仙界「丹器」页的画法：材料条、丹炉、丹方、丹囊（器阁、秘境、镇魔塔后面一块块加）。
 * 全部像素小图用内联 SVG（crispEdges），和游戏的像素风一致；规则在 engine/xianCraft.js。
 */
import * as X from '../engine/xian.js';
import * as K from '../engine/xianCraft.js';
import {
  RES, RECIPES, PILL_GRADES, tierOfRealm,
  GEAR_SLOTS, GEAR_GRADES, GEAR_QUALITIES, SLOT_CAP, BONUS_CAP, refineCap, refineCost, refineRate,
  MIJING_FLOORS, MIJING_BOSS_GAIN,
} from '../data/xianCraft.js';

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

// ---------- 器阁 ----------

/** 五个槽的像素小图（16×16）。 */
const G = '#06080e';
const SLOT_ICON = {
  bing: (c) => px(R(12, 1, 2, 1, G) + R(11, 2, 2, 1, c[0]) + R(13, 2, 1, 2, G) + R(10, 3, 2, 1, c[0]) + R(9, 4, 2, 1, c[1]) + R(8, 5, 2, 1, c[1]) + R(7, 6, 2, 1, c[1]) + R(6, 7, 2, 1, c[1]) + R(5, 8, 2, 1, c[2]) + R(3, 8, 1, 1, '#e6b95c') + R(4, 9, 3, 1, '#e6b95c') + R(6, 10, 1, 2, '#e6b95c') + R(3, 10, 2, 2, '#7a4a1c') + R(2, 12, 2, 2, '#d44d38') + R(12, 3, 1, 1, c[0]), 16),
  yi: (c) => px(R(5, 2, 6, 1, G) + R(4, 3, 8, 1, c[1]) + R(3, 4, 10, 1, c[1]) + R(2, 5, 3, 4, c[1]) + R(11, 5, 3, 4, c[1]) + R(5, 5, 6, 8, c[1]) + R(7, 3, 2, 10, c[2]) + R(5, 8, 6, 1, '#e6b95c') + R(4, 13, 8, 1, c[2]) + R(6, 5, 1, 3, c[0]) + R(9, 5, 1, 3, c[0]), 16),
  pei: (c) => px(R(7, 1, 2, 3, '#d44d38') + R(5, 4, 6, 1, G) + R(4, 5, 8, 1, c[0]) + R(3, 6, 10, 5, c[1]) + R(4, 11, 8, 1, c[2]) + R(5, 12, 6, 1, c[2]) + R(6, 7, 4, 3, G) + R(7, 8, 2, 1, c[0]) + R(7, 13, 2, 2, '#d44d38'), 16),
  bao: (c) => px(R(7, 1, 2, 1, '#ffe699') + R(6, 2, 4, 2, c[0]) + R(5, 4, 6, 1, G) + R(4, 5, 8, 3, c[1]) + R(3, 8, 10, 1, G) + R(4, 9, 8, 3, c[1]) + R(3, 12, 10, 1, G) + R(4, 13, 8, 2, c[2]) + R(7, 6, 2, 1, '#ffe699') + R(7, 10, 2, 1, '#ffe699'), 16),
  yin: (c) => px(R(6, 1, 4, 2, c[0]) + R(7, 3, 2, 3, c[2]) + R(3, 6, 10, 1, G) + R(2, 7, 12, 7, c[1]) + R(2, 14, 12, 1, G) + R(4, 9, 3, 1, '#d44d38') + R(9, 9, 3, 1, '#d44d38') + R(4, 11, 8, 1, '#d44d38') + R(7, 9, 2, 4, '#d44d38'), 16),
};
const Q_COLORS = [
  ['#c6bea8', '#8e99ad', '#5a6272'], // 凡胎
  ['#bff0d6', '#58b98a', '#2f7a58'], // 灵韵
  ['#cfeaff', '#6cb4db', '#2f6f9a'], // 宝光
  ['#e9d5ff', '#b685f0', '#6c3cc0'], // 道纹
  ['#fff3c4', '#e6b95c', '#9c7c3c'], // 天成
  ['#ffd0c8', '#f07660', '#a8382a'], // 造化
];
const EMPTY_C = ['#3a4258', '#2a3146', '#1c2233'];
export function slotIcon(id, q = -1) { return SLOT_ICON[id](q >= 0 ? Q_COLORS[q] : EMPTY_C); }

/** 器炉（24×24）：砧台 + 炉膛，锻造时火星飞溅。 */
const FORGE = (() => {
  const o = '#06080e';
  return `<svg class="xg-forge-svg" viewBox="0 0 32 24" shape-rendering="crispEdges" aria-hidden="true">
    ${R(2, 4, 12, 1, o)}${R(1, 5, 1, 15, o)}${R(14, 5, 1, 15, o)}${R(2, 5, 12, 15, '#3a2f2a')}${R(2, 5, 12, 2, '#5a4a40')}
    ${R(4, 9, 8, 7, o)}${R(5, 10, 6, 5, '#1a0e06')}
    <g class="xg-coal">${R(5, 13, 6, 2, '#d44d38')}${R(6, 12, 4, 1, '#f07660')}${R(7, 11, 2, 1, '#ffcf5c')}</g>
    ${R(2, 20, 13, 1, o)}${R(5, 1, 3, 3, o)}${R(6, 2, 1, 2, '#5a4a40')}
    <g class="xg-smoke">${R(6, 0, 1, 1, '#8e99ad')}</g>
    ${R(17, 11, 14, 1, o)}${R(17, 12, 14, 3, '#8e99ad')}${R(17, 12, 14, 1, '#c6bea8')}${R(16, 12, 1, 2, o)}${R(31, 12, 1, 2, o)}
    ${R(21, 15, 6, 1, o)}${R(22, 16, 4, 3, '#5a6272')}${R(19, 19, 10, 1, o)}${R(19, 20, 10, 1, '#3a4258')}
    <g class="xg-blade">${R(19, 10, 8, 1, '#ffe699')}${R(18, 10, 1, 1, '#f07660')}</g>
    <g class="xg-hammer">${R(25, 3, 5, 3, '#5a6272')}${R(25, 3, 5, 1, '#c6bea8')}${R(27, 6, 1, 4, '#7a4a1c')}</g>
    <g class="xg-spark">${R(23, 7, 1, 1, '#ffe699')}${R(20, 6, 1, 1, '#ffcf5c')}${R(26, 8, 1, 1, '#f07660')}${R(22, 5, 1, 1, '#fff4c4')}</g>
    ${R(0, 21, 32, 1, '#1c2233')}
  </svg>`;
})();

export function gearHtml(x, t, escapeHtml, sel) {
  const jobs = K.jobsOf(x, 'gear');
  const j = jobs[0] ? { ...jobs[0], left: Math.max(0, jobs[0].end - t), ready: t >= jobs[0].end } : null;
  const maxG = K.maxGrade(x);
  const forgeBox = j
    ? (() => {
      const done = Math.max(0, Math.min(1, (t - j.start) / (j.end - j.start)));
      const sl = GEAR_SLOTS.find((s) => s.id === j.slot);
      return `<div class="xg-forge ${j.ready ? 'is-ready' : 'is-burning'}">
        <div class="xg-forge-art">${FORGE}</div>
        <div class="xd-fmain"><b>${sl.name} · ${GEAR_GRADES[j.g].name}</b><span>${j.ready ? '器成与否，出炉方知' : `还要 ${leftText(j.left)}`}</span><div class="xd-heat"><i style="width:${(done * 100).toFixed(1)}%"></i></div></div>
        ${j.ready ? `<button type="button" class="btn btn-primary btn-sm" data-act="collect" data-arg="${j.id}">出炉</button>` : ''}
      </div>`;
    })()
    : `<div class="xg-forge is-empty"><div class="xg-forge-art">${FORGE}</div><div class="xd-fmain"><b>器炉空着</b><span>点下面一个槽，挑品阶开锻；一次锻一件</span></div></div>`;
  const total = X.gearBonus(x);
  const cap = BONUS_CAP[x.realm];
  const slots = GEAR_SLOTS.map((s) => {
    const g = x.craft.gear[s.id];
    const b = X.slotBonus(g);
    const on = sel === s.id;
    const pips = g ? Array.from({ length: 15 }, (_, i) => `<i class="${i < g.r ? 'is-on' : i < refineCap(x.realm) ? '' : 'is-lock'}"></i>`).join('') : '';
    return `<button type="button" class="xg-slot${on ? ' is-sel' : ''}${g ? ` q${g.q}` : ' is-none'}" data-act="gsel" data-arg="${s.id}">
      <span class="xg-icon">${slotIcon(s.id, g ? g.q : -1)}</span>
      <span class="xg-smain">
        <span class="xg-sname"><b>${s.name}</b>${g ? `<em>${GEAR_QUALITIES[g.q].name}</em>` : ''}</span>
        <span class="xg-grade">${g ? `${GEAR_GRADES[g.g].name}${g.r ? ` · 祭炼 ${g.r} 重` : ''}` : '空着，还没锻'}</span>
        ${g ? `<span class="xg-pips">${pips}</span>` : ''}
      </span>
      <span class="xg-bonus"><b>+${(b * 100).toFixed(1)}%</b><small>上限 ${(SLOT_CAP * 100).toFixed(0)}%</small></span>
    </button>${on ? slotDetail(x, s, g, maxG, Boolean(j)) : ''}`;
  }).join('');
  return `
    ${matsStrip(x, ['xianjing', 'xingsha', 'qihun', `jin${GEAR_GRADES[maxG].jin}`])}
    <div class="shop-card xian-card xg-hall">
      <div class="shop-card-top"><b>天工器阁</b><span class="shop-tag">能锻到 ${GEAR_GRADES[maxG].name}</span></div>
      ${forgeBox}
      <div class="xg-total"><span>仙器加成</span><b>+${(total * 100).toFixed(1)}%</b>${bar(Math.min(total, cap), cap)}<small>本境上限（连永久丹）${(cap * 100).toFixed(0)}%</small></div>
    </div>
    <div class="shop-card xian-card">
      <div class="shop-card-top"><b>五件仙器</b><span class="shop-tag">点一件看锻造、祭炼</span></div>
      <div class="xg-slots">${slots}</div>
      <p class="xd-tip">锻成的新器比身上的好就换上，差的自动拆掉退四成主材。祭炼重数换新器时全数带过去；祭炼失败不掉重数，攒祝福下次更容易。</p>
    </div>`;
}

function bar(cur, max) {
  const p = max > 0 ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
  return `<div class="xian-bar"><i style="width:${p.toFixed(1)}%"></i></div>`;
}

function costRow(x, cost) {
  return Object.entries(cost).map(([k, v]) => `<span class="${(x.craft.res[k] || 0) < v ? 'is-lack' : ''}">${matIcon(k)}${v}</span>`).join('');
}

function slotDetail(x, s, g, maxG, busy) {
  const forges = [];
  for (let gi = Math.max(0, g ? g.g : 0); gi <= maxG; gi++) {
    const gr = GEAR_GRADES[gi];
    const cost = K.forgeCost(gi);
    const can = !busy && K.canPay(x, cost);
    const preview = X.slotBonus({ g: gi, q: 2, r: g ? g.r : 0 });
    forges.push(`<div class="xg-opt">
      <div class="xg-omain"><b>${gr.name}</b><span>${gr.hours} 时 · 成 ${Math.round(K.forgeRate(x, gi) * 100)}% · 宝光成色约 +${(preview * 100).toFixed(1)}%</span><div class="xd-cost">${costRow(x, cost)}</div></div>
      <button type="button" class="btn btn-primary-outline btn-sm" data-act="fstart" data-arg="${s.id}:${gi}" ${can ? '' : 'disabled'}>开锻</button>
    </div>`);
  }
  let refine = '';
  let recast = '';
  if (g) {
    const capR = refineCap(x.realm);
    const rc = refineCost(g.r);
    const canR = g.r < capR && K.canPay(x, rc);
    refine = `<div class="xg-opt">
      <div class="xg-omain"><b>祭炼 · 第 ${g.r + 1} 重</b><span>${g.r >= capR ? `本境最多 ${capR} 重` : `成 ${Math.round(Math.min(1, refineRate(g.r) + (g.bless || 0)) * 100)}%${g.bless ? `（含祝福 +${Math.round(g.bless * 100)}%）` : ''} · 每重 +0.2%`}</span><div class="xd-cost">${g.r >= capR ? '' : costRow(x, rc)}</div></div>
      <button type="button" class="btn btn-primary btn-sm" data-act="refine" data-arg="${s.id}" ${canR ? '' : 'disabled'}>祭炼</button>
    </div>`;
    const top = g.q >= GEAR_QUALITIES.length - 1;
    const cc = K.recastCost(g);
    recast = `<div class="xg-opt">
      <div class="xg-omain"><b>重铸成色</b><span>${top ? '已是造化，到顶了' : `现在${GEAR_QUALITIES[g.q].name}，重铸只会变好不会变差`}</span><div class="xd-cost">${top ? '' : costRow(x, cc)}</div></div>
      <button type="button" class="btn btn-primary-outline btn-sm" data-act="recast" data-arg="${s.id}" ${!top && K.canPay(x, cc) ? '' : 'disabled'}>重铸</button>
    </div>`;
  }
  return `<div class="xg-detail">${refine}${recast}<div class="xg-sub">${g ? '锻一件新的（好的才换上）' : '锻造'}${busy ? '<em>器炉正忙</em>' : ''}</div>${forges.join('')}</div>`;
}

// ---------- 九重秘境 ----------

/** 九重秘境各自的配色：[天色上, 天色下, 远山, 近山, 门光]。 */
const MJ_PAL = [
  ['#16303a', '#2f6a5a', '#244a40', '#13261f', '#9ff0c0'], // 青冥药谷
  ['#3a1a16', '#8a3a24', '#5a2a1c', '#2a120c', '#ffcf5c'], // 赤霞矿脉
  ['#142236', '#3a6a8a', '#2a4a66', '#13233a', '#cfeaff'], // 玄冰古洞
  ['#120f24', '#3a2a5a', '#2a2244', '#16122a', '#ffe699'], // 星陨荒原
  ['#22080c', '#5a1018', '#3a0c12', '#1a0508', '#f07660'], // 幽冥血海
  ['#1a1430', '#5a4a8a', '#3a3066', '#1c1636', '#e9d5ff'], // 太虚幻境
  ['#1a1c22', '#4a505a', '#33373f', '#16181c', '#e8fbff'], // 混元剑冢
  ['#0e1420', '#2a3a5a', '#1e2a44', '#0c1220', '#d8b4ff'], // 鸿蒙道墟
  ['#06070c', '#1c1c2c', '#14141f', '#08080e', '#fff4c4'], // 无极天渊
];
function mjScene(floor, active) {
  const [s1, s2, m1, m2, glow] = MJ_PAL[floor] || MJ_PAL[0];
  const id = `mjg${floor}`;
  const mtn = (pts, c) => pts.map(([x, y, w]) => R(x, y, w, 48 - y, c)).join('');
  return `<svg class="mj-scene${active ? ' is-active' : ''}" viewBox="0 0 120 48" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient></defs>
    <rect width="120" height="48" fill="url(#${id})"/>
    ${R(14, 6, 1, 1, glow)}${R(40, 3, 1, 1, glow)}${R(88, 7, 1, 1, glow)}${R(104, 4, 1, 1, glow)}${R(70, 10, 1, 1, glow)}
    ${mtn([[0, 28, 10], [10, 24, 8], [18, 20, 6], [24, 23, 8], [32, 27, 10], [76, 26, 8], [84, 21, 6], [90, 17, 6], [96, 22, 8], [104, 26, 16]], m1)}
    ${mtn([[0, 36, 14], [14, 33, 10], [24, 38, 18], [78, 37, 14], [92, 32, 10], [102, 35, 18]], m2)}
    <g class="mj-gate">
      ${R(50, 18, 20, 3, '#06080e')}${R(48, 16, 24, 2, '#06080e')}${R(49, 17, 22, 1, '#9c7c3c')}
      ${R(52, 21, 3, 21, '#06080e')}${R(65, 21, 3, 21, '#06080e')}${R(53, 21, 1, 21, '#5a4a40')}${R(66, 21, 1, 21, '#5a4a40')}
      <rect class="mj-portal" x="55" y="21" width="10" height="21" fill="${glow}"/>
      ${R(57, 24, 6, 15, s2)}${R(58, 26, 4, 11, glow)}
    </g>
    ${R(0, 42, 120, 6, m2)}${R(40, 42, 40, 1, glow)}
  </svg>`;
}

function gainChips(gain, realm) {
  const g = K.gainPreview(gain, realm);
  return Object.entries(g).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}${v}</span>`).join('');
}
const chanceWord = (p) => (p >= 0.75 ? '稳胜' : p >= 0.55 ? '占优' : p >= 0.4 ? '五五开' : p >= 0.2 ? '吃力' : '难敌');
const chanceCls = (p) => (p >= 0.55 ? 'is-good' : p >= 0.4 ? 'is-even' : 'is-bad');

/** last：上一趟走完时的结算（界面留着给玩家看）。 */
export function mijingHtml(x, t, escapeHtml, last, note = null) {
  const st = K.mijingStatus(x, t);
  const run = st.run;
  const floor = run ? run.floor : st.floor;
  const buff = K.fightBuffLeft(x);
  const p = X.playerPower(x, 'challenge', buff.fights ? buff.pct : 0);
  const floors = MIJING_FLOORS.map((n, i) => `<i class="${i < floor ? 'is-past' : i === floor ? 'is-now' : ''}" title="${n}"></i>`).join('');
  const head = `
    <div class="shop-card xian-card mj-head">
      <div class="mj-sky">${mjScene(floor, Boolean(run))}
        <div class="mj-title"><small>九重秘境 · 第 ${'一二三四五六七八九'[floor]} 重</small><b>${MIJING_FLOORS[floor]}</b></div>
      </div>
      <div class="mj-floors">${floors}</div>
      <div class="mj-meta"><span>今日 ${st.used}/${st.max} 趟</span><span>你的战力 ${Math.round(p).toLocaleString()}${buff.fights ? `（紫霄药力 ${buff.fights} 场）` : ''}</span></div>
    </div>`;
  if (!run) {
    const boss = K.mijingFoe(x, { level: x.realm + 0.5 }, 1);
    const ch = X.winChance(p, boss);
    const lastBox = last ? `
      <div class="shop-card xian-card mj-result ${last.win ? 'is-win' : ''}">
        <div class="shop-card-top"><b>上一趟所得</b><span class="shop-tag">${last.win ? '斩了秘境之主' : last.left ? '没打秘境之主就出来了' : '秘境之主没打过'}</span></div>
        <div class="mj-gains">${Object.entries(last.total || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}<b>${v}</b></span>`).join('') || '<em>两手空空</em>'}</div>
      </div>` : '';
    return `${head}${lastBox}
      <div class="shop-card xian-card">
        <div class="shop-card-top"><b>入秘境</b><span class="shop-tag">一趟五步</span></div>
        <p>每趟四个岔口，每个二选一：稳妥的少拿，冒险的要斗一场，赢了多拿、输了只拿一半。走到底是秘境之主，打赢了有大份材料。秘境跟着你的境界往深处开。</p>
        <div class="xian-foe"><div class="xian-foe-seat"><span>守关</span><b>主</b></div><div class="xian-foe-main"><b>${MIJING_FLOORS[floor]}之主</b><span>战力 ${boss.toLocaleString()}</span></div><em class="${chanceCls(ch)}">${chanceWord(ch)}</em>
        <button type="button" class="btn btn-primary btn-sm" data-act="mjstart" ${st.left > 0 ? '' : 'disabled'}>${st.left > 0 ? '进入' : '明日再来'}</button></div>
      </div>`;
  }
  const step = K.mijingStep(run);
  const path = Array.from({ length: 5 }, (_, i) => {
    const lg = run.log.find((l) => l.step === i);
    const cls = i < run.step ? (lg?.win === false ? 'is-lost' : 'is-done') : i === run.step ? 'is-now' : '';
    return `<li class="${cls}${i === 4 ? ' is-boss' : ''}"><i></i><span>${i === 4 ? '主' : i + 1}</span></li>`;
  }).join('');
  let body;
  if (!step.boss) {
    const optHtml = (key) => {
      const o = step[key];
      const pv = K.optionPreview(x, run, o);
      const chips = (g) => Object.entries(g || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}${v}</span>`).join('');
      let tag = '';
      let extra = '';
      let cls = 'is-safe';
      if (pv.kind === 'take') tag = '稳拿';
      if (pv.kind === 'fight') { cls = 'is-risk'; tag = `<em class="${chanceCls(pv.chance)}">${escapeHtml(pv.foe)} · ${chanceWord(pv.chance)}</em>`; extra = `<small>输了只拿：${chips(pv.lose) || '什么都没有'}</small>`; }
      if (pv.kind === 'law') { cls = pv.pass ? 'is-law is-pass' : 'is-law'; tag = `<em class="${pv.pass ? 'is-good' : 'is-bad'}">${pv.lawName}要 ${pv.need} 重 · 你 ${pv.have} 重</em>`; extra = pv.pass ? '' : `<small>不够只拿：${chips(pv.fail) || '什么都没有'}</small>`; }
      if (pv.kind === 'pay') { cls = 'is-pay'; tag = `<em class="${pv.can ? '' : 'is-bad'}">付出 ${chips(pv.cost)}</em>`; }
      if (pv.kind === 'bless') { cls = 'is-bless'; tag = `<em class="is-good">本趟后面斗法战力 +${Math.round(pv.buff * 100)}%</em>`; }
      return `<button type="button" class="mj-choice ${cls}" data-act="mjpick" data-arg="${key}" ${pv.can ? '' : 'disabled'}>
        <b>${escapeHtml(o.label)}</b>${tag.startsWith('<') ? tag : `<em>${tag}</em>`}
        <span class="xd-cost">${chips(pv.gain)}</span>${extra}
      </button>`;
    };
    body = `
      <p class="mj-text">${escapeHtml(step.text)}。${run.buff ? `<span class="mj-buff">灵泉药力：斗法 +${Math.round(run.buff * 100)}%</span>` : ''}</p>
      <div class="mj-choices">${optHtml('a')}${optHtml('b')}</div>`;
  } else {
    const foe = K.mijingFoe(x, run, 1);
    const ch = X.winChance(X.playerPower(x, 'challenge', (buff.fights ? buff.pct : 0) + (run.buff || 0) + K.counterPct(x, step.law)), foe);
    const ct = K.counterText(x, step.law);
    body = `
      <p class="mj-text">${escapeHtml(step.text)}。战力 ${foe.toLocaleString()}，${chanceWord(ch)}。${ct ? `<span class="mj-buff">${ct}</span>` : ''}</p>
      <div class="mj-choices">
        <button type="button" class="mj-choice is-risk is-boss" data-act="mjpick" data-arg="fight">
          <b>斩${escapeHtml(step.name)}</b><em class="${chanceCls(ch)}">${chanceWord(ch)}</em>
          <span class="xd-cost">${gainChips(MIJING_BOSS_GAIN, run.realm)}</span>
        </button>
        <button type="button" class="mj-choice is-safe" data-act="mjpick" data-arg="leave"><b>见好就收</b><em>带着已得的出秘境</em></button>
      </div>`;
  }
  const got = Object.entries(run.gains || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}<b>${v}</b></span>`).join('');
  return `${head}
    <div class="shop-card xian-card mj-run">
      <ol class="mj-path">${path}</ol>
      ${note ? `<div class="mj-note ${note.win ? 'is-win' : 'is-lose'}"><b>${note.win ? '胜' : '负'}</b><span>${note.win ? '斩了' : '没打过'}${escapeHtml(note.foe)}${note.win ? '' : '，只捡到一半'}</span><div class="mj-gains">${Object.entries(note.got || {}).filter(([, v]) => v > 0).map(([k, v]) => `<span>${matIcon(k)}<b>+${v}</b></span>`).join('') || '<em>一无所获</em>'}</div></div>` : ''}
      ${body}
      <div class="mj-bag"><span>本趟已得</span><div class="mj-gains">${got || '<em>还没有</em>'}</div></div>
    </div>`;
}
