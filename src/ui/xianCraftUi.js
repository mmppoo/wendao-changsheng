/**
 * 仙界「丹器」页：太上丹房、天工器阁、道谱三个小页签。
 * - 太上丹房：炉位、丹毒、丹囊、配方台（火候、辅药、实时成丹率）、丹方参悟、丹炉升级、天市星砂、材料合成。
 * - 天工器阁：器炉、加成上限、套装共鸣、五件仙器（词条洗练、稳炼 / 险炼、器灵、重铸、带灵引开锻）。
 * - 道谱：斗法主修、两道辅修、神通出手顺序、两门器灵技、五套道谱存取。
 * 规则全在 engine/xianCraft.js、engine/xian.js；这里只画，数字都从引擎函数取。
 * 按钮的选择（火候、辅药、灵引、稳炼险炼）直接编进 data-arg，页内临时状态只记「展开了哪个、选中了哪个」。
 */
import * as X from '../engine/xian.js';
import * as K from '../engine/xianCraft.js';
import { buildFighter } from '../engine/xianFight.js';
import { px, R, matIcon, fmt, leftText, bar, costRow, btn, gotoBtn } from './xianKit.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import { SKILL_BY_ID, LAW_SKILLS, LAW_FX, RING_COUNTER, RING_BONUS } from '../data/xianSkills.js';
import {
  RES, RECIPES, RECIPE_BY_ID, PILL_GRADES, tierOfRealm, TIER_NAMES, FIRES, MASTERY_STEP, TOX_DECAY_PER_DAY,
  GEAR_SLOTS, GEAR_SLOT_BY_ID, GEAR_GRADES, GEAR_QUALITIES, SLOT_CAP, BONUS_CAP, refineCap, refineCost, refineRate,
  REFINE_SAFE_FROM, LINGYIN, AFFIXES, SET_BONUS, SPIRIT_SKILLS, SPIRIT_MAX, SPIRIT_STEP, rerollCost, DAOPU_MAX,
  FURNACE_RATE_STEP, FURNACE_TIME_STEP, affixCount,
} from '../data/xianCraft.js';

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
/** 百分数：0.123 → 12.3%（一位小数，去掉 .0）。 */
const pc = (p, d = 1) => `${+(num(p) * 100).toFixed(d)}%`;
const hoursText = (h) => (h < 1 ? `${Math.max(1, Math.round(h * 60))} 分` : `${+h.toFixed(1)} 时`);
const CN = '一二三四五六七八九十';
const lawName = (id) => LAW_BY_ID[id]?.name || '无';

/** 一个属性写成白话：「道攻 +2.4%」「遁速 +5」。 */
function statText(k, v) {
  const a = AFFIXES[k];
  if (!a) return '';
  return a.pct ? `${a.name} +${pc(v)}` : `${a.name} +${+num(v).toFixed(0)}`;
}
const statsText = (o) => Object.entries(o || {}).map(([k, v]) => statText(k, v)).filter(Boolean).join('、');

/** 按钮 + 旁边一行「为什么不能点」。 */
function actBtn(label, act, arg, why = '', style = 'primary') {
  return `<span class="xq-act">${btn(label, act, arg, { disabled: Boolean(why), style })}${why ? `<small class="xq-why">${why}</small>` : ''}</span>`;
}
/** 一行选项：左边名字和说明，右边按钮。 */
const optRow = (title, sub, cost, button, cls = '') => `<div class="xg-opt ${cls}"><div class="xg-omain"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}${cost || ''}</div>${button}</div>`;
const sectionHead = (s, right = '') => `<div class="xg-sub">${s}${right ? `<em>${right}</em>` : ''}</div>`;
const cardOf = (title, tag, body, cls = '') => `<div class="shop-card xian-card ${cls}"><div class="shop-card-top"><b>${title}</b>${tag ? `<span class="shop-tag">${tag}</span>` : ''}</div>${body}</div>`;
const tipP = (s) => `<p class="xd-tip">${s}</p>`;

// ---------- 像素小图 ----------
const PILL_COLOR = {
  dx: ['#ffe699', '#e6b95c', '#9c7c3c'], perm: ['#ffd0c8', '#f07660', '#a8382a'], law: ['#d8f8e8', '#58b98a', '#2f7a58'], rtrial: ['#fff4c4', '#ffcf5c', '#b8862a'],
  fight: ['#e9d5ff', '#b685f0', '#6c3cc0'], fx: ['#cfeaff', '#6cb4db', '#2f6f9a'], humin: ['#ffe0e0', '#e06a6a', '#8a2c1f'], dujie: ['#fff3c4', '#c99a45', '#6c4a1c'], detox: ['#e8fbff', '#9fe8ff', '#3f8a9a'],
};
export function pillIcon(kind) {
  const [hi, mid, lo] = PILL_COLOR[kind] || PILL_COLOR.dx;
  return px(R(4, 2, 4, 1, mid) + R(3, 3, 6, 1, mid) + R(2, 4, 8, 4, mid) + R(3, 8, 6, 1, lo) + R(4, 9, 4, 1, lo) + R(2, 7, 8, 1, lo) + R(4, 4, 2, 2, hi) + R(3, 5, 1, 1, hi) + R(6, 3, 1, 1, hi), 12, 'is-pill');
}
const KIND_NAME = { dx: '道行', perm: '永久', law: '法则', rtrial: '破境', fight: '斗法', fx: '专项', humin: '护命', dujie: '渡劫', detox: '解毒' };
/** 每类丹在哪用（白话）。 */
function kindUse(x, r) {
  switch (r.kind) {
    case 'dx': return '服下长道行。';
    case 'perm': return '服下永久加战力，和仙器一起算进本境加成上限。';
    case 'law': return r.lawId ? `只加${lawName(r.lawId)}的领悟。` : `加参悟主修（现在是${lawName(x.mainLaw)}，在仙身页改）的领悟。`;
    case 'rtrial': return '服下后留着，下一次破境天劫斗法时生效，打完才消耗。';
    case 'fight': return `服下后接下来 ${r.fights} 场斗法生效（秘境、塔、擂台、悬赏都算）。`;
    case 'fx': return `服下后接下来 ${r.fights} 场斗法生效：${statsText(r.fx)}。`;
    case 'humin': return '不用服：放在丹囊里，斗法中气血见底自动吃一颗（每场最多两颗），秘境首领、天劫里真扣。';
    case 'dujie': return '不用服：渡破境天劫时自动用掉一颗，没有它渡不了劫。';
    case 'detox': return '服下立刻解丹毒。';
    default: return '';
  }
}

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

/** 顶上的材料条（只列这一页要用的）。 */
export function matsStrip(x, keys) {
  const res = x.craft.res;
  return `<div class="xd-mats">${keys.map((k) => `<div class="xd-mat" title="${RES[k].desc}">${matIcon(k)}<span>${RES[k].name}</span><b>${fmt(res[k])}</b></div>`).join('')}</div>`;
}

// =====================================================================
// 太上丹房
// =====================================================================

/** 这颗丹服下去加多少丹毒（丹囊里成色最好的那颗先服；寒髓草炼的轻四成）。和 usePill 里一样算。 */
function nextPillTox(x, id) {
  const r = RECIPE_BY_ID[id];
  const bag = x.craft.bag || {};
  const key = Object.keys(bag).filter((k) => k.startsWith(`${id}:`) && num(bag[k]) > 0).sort((a, b) => num(b.split(':')[1]) - num(a.split(':')[1]))[0] || '';
  return num(r.tox) * ((key.split(':')[2] || '').includes('c') ? 0.6 : 1);
}
/** 丹囊里这颗丹为什么现在服不了（空字符串 = 能服）。和 usePill 的判断一一对应。 */
function useWhy(x, id, t) {
  const r = RECIPE_BY_ID[id];
  if (r.kind === 'dujie' || r.kind === 'humin') return r.kind === 'dujie' ? '渡劫时自动用' : '斗法时自动服';
  const st = K.pillUseStatus(x, id, t);
  if (st.left <= 0) return `${st.per}已服满 ${st.max} 颗`;
  const c = x.craft;
  if (r.kind === 'law' && r.onlyRu && num(x.laws[x.mainLaw]) < X.LAW_FULL) return '参悟主修要先圆满';
  if (r.kind === 'rtrial' && num(c.buff?.rtrial) > 0) return '已服一颗，打完破境天劫再服';
  if (r.kind === 'fx' && c.buff?.fx && num(c.buff.fx.n) > 0) return '上一颗药力还没散';
  const tox = nextPillTox(x, id);
  const ti = K.toxInfo(x, t);
  if (tox > 0 && ti.tox + tox > ti.cap) return `丹毒会超上限（${ti.tox}+${Math.round(tox)}>${ti.cap}）`;
  return '';
}
/**
 * 永久丹一生上限（和 startPill 同一条规则）：服过的 + 丹囊里的 + 炉里正在炼的（按会成算）够数了就不让开炉。
 * 返回 { full, used, bag, furnace, life }。
 */
function permLife(x, r) {
  if (r.kind !== 'perm') return { full: false };
  const used = num(x.craft.used?.[r.id]);
  const bag = X.bagCount(x, r.id);
  const furnace = K.jobsOf(x, 'pill').filter((j) => j.what === r.id).length;
  return { full: used + bag + furnace >= r.life, used, bag, furnace, life: r.life };
}
function limitText(st) {
  if (!st || !Number.isFinite(st.max) || !st.max) return '';
  return `${st.per}已服 ${st.used}/${st.max}`;
}

function furnaceSlotsHtml(x, t) {
  const fs = K.furnaceState(x, t);
  const out = [];
  for (let i = 0; i < 3; i++) {
    const j = fs.jobs[i];
    if (i >= fs.slots) {
      out.push(`<div class="xd-furnace is-locked"><div class="xd-stove">${FURNACE}</div><div class="xd-fmain"><b>第${CN[i]}口炉</b><span>${i === 1 ? '天尊' : '太初'}境开炉</span></div></div>`);
    } else if (!j) {
      out.push(`<div class="xd-furnace is-empty"><div class="xd-stove">${FURNACE}</div><div class="xd-fmain"><b>空炉</b><span>点下面一张丹方，选好火候、辅药再开炉</span></div></div>`);
    } else {
      const r = RECIPE_BY_ID[j.what];
      const total = Math.max(1, j.end - j.start);
      const done = Math.max(0, Math.min(1, (t - j.start) / total));
      const fire = FIRES[j.fire]?.name || '文火';
      out.push(`<div class="xd-furnace ${j.ready ? 'is-ready' : 'is-burning'}">
        <div class="xd-stove">${FURNACE}</div>
        <div class="xd-fmain"><b>${r ? r.name : '丹药'}</b><span>${fire} · ${j.ready ? '丹成与否，取丹方知' : `还要 ${leftText(j.left)}`}</span>
          <div class="xd-heat"><i style="width:${(done * 100).toFixed(1)}%"></i></div></div>
        ${j.ready ? btn('取丹', 'craft.collect', j.id) : ''}
      </div>`);
    }
  }
  return { html: out.join(''), fs };
}

/** 配方台：一张已参悟丹方展开后的火候、辅药、预览、开炉。 */
function benchHtml(x, r, t, S, free) {
  const fire = FIRES[S.fire] ? S.fire : 'wen';
  const aux = (S.aux || []).filter((k) => RES[k]?.aux).slice(0, 2);
  const pv = K.pillPreview(x, r.id, { fire, aux });
  const res = x.craft.res;
  const fires = Object.entries(FIRES).map(([k, f]) => `<button type="button" class="xq-chip${k === fire ? ' is-on' : ''}" data-act="dan.fire" data-arg="${k}"><b>${f.name}</b><small>${k === 'wen' ? '不额外加炸炉' : `快 ${pc(1 - f.time, 0)} · 炸 +${pc(f.risk, 0)}`}</small></button>`).join('');
  const fireDesc = { wen: `文火：时间照常，${FIRES.wen.desc.replace(/^稳炼，/, '')}。`, wu: `武火：时间只要 ${pc(FIRES.wu.time, 0)}，成丹率 -${pc(FIRES.wu.risk, 0)}，有 ${pc(FIRES.wu.upChance, 0)} 几率成色高一档。`, zhen: `真火：时间只要 ${pc(FIRES.zhen.time, 0)}，成丹率 -${pc(FIRES.zhen.risk, 0)}，${pc(FIRES.zhen.upChance, 0)} 几率成色高一档，出丹纹（一炉两颗）的几率 ×${FIRES.zhen.twin}。` }[fire];
  const auxKeys = Object.keys(RES).filter((k) => RES[k].aux);
  const auxBtns = auxKeys.map((k) => {
    const on = aux.includes(k);
    const have = num(res[k]);
    const dis = !on && (have < 1 || aux.length >= 2);
    return `<button type="button" class="xq-chip is-aux${on ? ' is-on' : ''}" data-act="dan.aux" data-arg="${k}"${dis ? ' disabled' : ''}>${matIcon(k)}<b>${RES[k].name}</b><small>有 ${fmt(have)}</small></button>`;
  }).join('');
  const auxDesc = aux.length ? aux.map((k) => RES[k].desc.replace(/^辅药：/, '')).join('；') : '没放辅药。每味辅药耗一份，最多放两味；没有的辅药点不了（秘境、悬赏里得）。';
  const tox = num(r.tox) * (aux.includes('fu_hanshui') ? 0.6 : 1);
  const ti = K.toxInfo(x, t);
  const pl = permLife(x, r);
  const mastery = num(x.craft.mastery?.[r.id]);
  const mb = K.masteryBonus(x, r.id);
  const masteryText = mb >= 0.1
    ? `已成 ${mastery} 炉，熟练加成到顶 +10%${mastery >= 5 * MASTERY_STEP ? '，成色至少中品' : ''}`
    : `已成 ${mastery} 炉，熟练加成 +${pc(mb, 0)}；再成 ${MASTERY_STEP - (mastery % MASTERY_STEP)} 炉 +1%${mastery < 5 * MASTERY_STEP ? `，成满 ${5 * MASTERY_STEP} 炉后成色至少中品` : ''}`;
  let why = '';
  if (x.realm < r.minRealm) why = `${X.XIAN_REALMS[r.minRealm].name}境才炼得了`;
  else if (free < 1) why = '丹炉都在烧，等出炉';
  else if (pl.full) why = `一生 ${r.life} 颗已够数`;
  else if (!K.canPay(x, pv.cost)) why = K.lackText(x, pv.cost);
  const arg = `${r.id}|${fire}|${aux.join(',')}`;
  const lackHint = why && !K.canPay(x, pv.cost) ? gotoBtn('去秘境', 'trial', 'mj') : '';
  return `<div class="xg-detail xq-bench">
    <p class="xq-line">${kindUse(x, r)}${pl.full ? `<b class="xq-warn">${r.name}一生最多服 ${r.life} 颗，服过的、丹囊里和炉里的已经够数了（服过 ${pl.used}、丹囊 ${pl.bag}、炉里 ${pl.furnace}），不能再炼。</b>` : ''}</p>
    ${sectionHead('火候')}
    <div class="xq-chips is-3">${fires}</div>
    <p class="xq-line">${fireDesc}</p>
    ${sectionHead('辅药', `已放 ${aux.length}/2`)}
    <div class="xq-chips">${auxBtns}</div>
    <p class="xq-line">${auxDesc}</p>
    <div class="xq-preview">
      <div><span>成丹率</span><b class="is-good">${pc(pv.rate, 0)}</b></div>
      <div><span>出炉要</span><b>${hoursText(pv.hours)}</b></div>
      <div><span>服下丹毒</span><b>${tox > 0 ? `+${Math.round(tox)}` : '无'}</b></div>
    </div>
    <p class="xq-line">${masteryText}。${tox > 0 ? `现在丹毒 ${ti.tox}/${ti.cap}，丹毒算在服丹时。` : ''}没成的退一半星砂，下次这张丹方成丹率 +10%。</p>
    <div class="xq-foot">${costRow(x, pv.cost)}<span class="xq-btns">${lackHint}${actBtn('开炉', 'dan.start', arg, why)}</span></div>
  </div>`;
}

function recipeRow(x, r, t, S, free) {
  const open = S.rsel === r.id;
  const st = K.pillUseStatus(x, r.id, t);
  const pl = permLife(x, r);
  const lim = pl.full ? `一生 ${r.life} 颗已够数` : limitText(st);
  const rate = K.pillRate(x, r);
  return `<button type="button" class="xd-recipe xq-recipe k-${r.kind}${open ? ' is-open' : ''}" data-act="dan.sel" data-arg="${r.id}">
      <span class="xd-ricon">${pillIcon(r.kind)}</span>
      <span class="xd-rmain">
        <span class="xd-rname"><b>${r.name}</b><em>${KIND_NAME[r.kind] || '丹药'}</em>${lim ? `<small>${lim}</small>` : ''}</span>
        <span class="xq-rdesc">${r.desc}</span>
      </span>
      <span class="xd-rside"><span>${hoursText(K.pillHours(x, r))}</span><span class="xd-rate">成丹 ${pc(rate, 0)}</span><span class="xq-open">${open ? '收起' : '配药'}</span></span>
    </button>${open ? benchHtml(x, r, t, S, free) : ''}`;
}

/** 境界还不够的丹方：一境一行，只列名字。 */
function lockedByRealm(x, unknown) {
  const by = {};
  for (const r of unknown) if (x.realm < r.minRealm) (by[r.minRealm] ||= []).push(r.name);
  const rows = Object.entries(by).map(([rm, names]) => `<li><b>${X.XIAN_REALMS[rm].name}境</b>可参悟：${names.join('、')}</li>`).join('');
  return rows ? `<ul class="xq-locked">${rows}</ul>` : '';
}
function learnRow(x, r) {
  const need = num(r.pages, 5);
  const have = num(x.craft.res.danfang);
  let why = '';
  if (x.realm < r.minRealm) why = `${X.XIAN_REALMS[r.minRealm].name}境才参悟得了`;
  else if (have < need) why = `丹方残页差 ${need - have} 张`;
  return `<div class="xd-recipe k-${r.kind} is-locked xq-learn">
    <span class="xd-ricon">${pillIcon(r.kind)}</span>
    <span class="xd-rmain">
      <span class="xd-rname"><b>${r.name}</b><em>${KIND_NAME[r.kind] || '丹药'}</em><small>要残页 ${need} 张</small></span>
      <span class="xq-rdesc">${r.desc}</span>
    </span>
    <span class="xd-rside">${actBtn('参悟', 'dan.learn', r.id, why, 'outline')}</span>
  </div>`;
}

export function danHtml(x, t, S) {
  const tier = tierOfRealm(x.realm);
  const { html: slots, fs } = furnaceSlotsHtml(x, t);
  const fu = K.furnaceUpgradeInfo(x);
  const L = fu.level;
  const ti = K.toxInfo(x, t);
  const toxFull = ti.tox >= ti.cap;
  // ---- 丹炉 + 丹毒 ----
  const room = cardOf('太上丹房', `${fu.name} · ${L} 级 · 炉位 ${fs.slots}`, `
    <div class="xd-furnaces">${slots}</div>
    <div class="xq-tox${toxFull ? ' is-full' : ''}">
      <div class="xq-toxtop"><span>丹毒</span><b>${ti.tox} / ${ti.cap}</b></div>
      ${bar(ti.tox, ti.cap, 'xq-toxbar')}
      <small>服丹会积丹毒，每天自然消退 ${TOX_DECAY_PER_DAY}。哪颗丹服下去会超过上限，就服不下去，等它消退或服清毒散。上限随境界和丹道重数涨。</small>
    </div>
    ${tipP(`开炉后离线照烧，到点回来开炉取丹。丹炉每升一级成丹率 +${pc(FURNACE_RATE_STEP)}、挂炉时间 -${pc(FURNACE_TIME_STEP, 0)}。${x.office === 'danfang' ? '你在太上丹房当差，挂炉快两成。' : ''}`)}`, 'xd-room');

  // ---- 丹囊 ----
  const bag = K.bagList(x);
  const buff = K.fightBuffLeft(x);
  const bagRows = bag.length ? bag.map((b) => {
    const r = RECIPE_BY_ID[b.id];
    const why = useWhy(x, b.id, t);
    const st = K.pillUseStatus(x, b.id, t);
    const lim = limitText(st);
    const auto = r.kind === 'humin' || r.kind === 'dujie';
    const tox = nextPillTox(x, b.id);
    const sub = [`最好 ${PILL_GRADES[b.best]?.name || '中品'}`, lim, tox > 0 ? `丹毒 +${Math.round(tox)}` : ''].filter(Boolean).join(' · ');
    return `<div class="xd-bagitem k-${r.kind}">
      <div class="xd-ricon">${pillIcon(r.kind)}</div>
      <div class="xd-bmain"><b>${r.name}<i>×${b.count}</i></b><span>${sub}</span></div>
      ${auto ? `<small class="xq-auto">${why}</small>` : actBtn('服用', 'dan.use', b.id, why)}
    </div>`;
  }).join('') : '<p class="xian-empty">丹囊还空着。炉里出的丹会放在这里，服的时候先服成色高的。</p>';
  const buffs = [
    buff.fights > 0 ? `紫霄药力还剩 ${buff.fights} 场（全属性 +${pc(buff.pct, 0)}）` : '',
    buff.rtrial > 0 ? `破障金丹已服，下次破境天劫战力 +${pc(buff.rtrial, 0)}` : '',
    buff.fx && num(buff.fx.n) > 0 ? `${RECIPE_BY_ID[buff.fx.id]?.name || '专项丹'}药力还剩 ${buff.fx.n} 场（${statsText(buff.fx.gear)}）` : '',
  ].filter(Boolean).map((s) => `<li>${s}</li>`).join('');
  const perms = RECIPES.filter((r) => r.kind === 'perm' && K.knowsRecipe(x, r.id)).map((r) => {
    const wk = K.pillUseStatus(x, r.id, t);
    const life = num(x.craft.used?.[r.id]);
    return `${r.name.slice(0, 2)} 一生 ${life}/${r.life}${wk.per === '本周' ? ` · 本周 ${wk.used}/${wk.max}` : ''}`;
  });
  const perm = X.pillBonus(x);
  const bagCard = cardOf('丹囊', `永久丹已加战力 +${pc(perm, 2)}`, `
    ${buffs ? `<ul class="xd-buffs">${buffs}</ul>` : ''}
    <div class="xd-bag">${bagRows}</div>
    ${perms.length ? tipP(`永久丹每种每周最多服 3 颗、一生 20 颗：${perms.join('；')}。`) : ''}`);

  // ---- 丹方（已参悟） ----
  const known = RECIPES.filter((r) => K.knowsRecipe(x, r.id));
  const recipes = known.map((r) => recipeRow(x, r, t, S, fs.free)).join('');
  const recipeCard = cardOf('丹方', `仙草用${TIER_NAMES[tier]}阶 · 已会 ${known.length}/${RECIPES.length}`, `
    ${tipP('点一张丹方展开配方台：选火候、放辅药，看准成丹率和时间再开炉。')}
    <div class="xd-recipes">${recipes}</div>`);

  // ---- 未参悟 ----
  const unknown = RECIPES.filter((r) => !K.knowsRecipe(x, r.id)).sort((a, b) => a.minRealm - b.minRealm);
  const learnCard = unknown.length ? cardOf('参悟丹方', `丹方残页 ${fmt(x.craft.res.danfang)} 张`, `
    ${tipP('没学会的丹方要拿丹方残页参悟，学会后一直会。残页从秘境首领、游方商人、论道擂台得来。')}
    <div class="xd-recipes">${unknown.filter((r) => x.realm >= r.minRealm).map((r) => learnRow(x, r)).join('') || '<p class="xian-empty">本境能参悟的都会了。</p>'}</div>
    ${lockedByRealm(x, unknown)}
    <div class="xq-foot"><span></span><span class="xq-btns">${gotoBtn('去秘境', 'trial', 'mj')}</span></div>`) : '';

  // ---- 丹炉升级 ----
  let furnaceBody;
  if (fu.top) furnaceBody = tipP(`已是最高的${fu.name}（${L} 级）：成丹率 +${pc(FURNACE_RATE_STEP * (L - 1))}，挂炉时间 -${pc(FURNACE_TIME_STEP * (L - 1), 0)}。`);
  else {
    let why = '';
    if (x.realm < fu.needRealm) why = `${X.XIAN_REALMS[fu.needRealm].name}境才换得了`;
    else if (!K.canPay(x, fu.cost)) why = K.lackText(x, fu.cost);
    furnaceBody = `${optRow(`换${fu.nextName}（${fu.next} 级）`, `现在成丹 +${pc(FURNACE_RATE_STEP * (L - 1))}、挂炉 -${pc(FURNACE_TIME_STEP * (L - 1), 0)}；升级后成丹 +${pc(FURNACE_RATE_STEP * (fu.next - 1))}、挂炉 -${pc(FURNACE_TIME_STEP * (fu.next - 1), 0)}，立刻生效`, costRow(x, fu.cost), actBtn('升级', 'dan.furnace', '', why))}`;
  }

  // ---- 天市 + 合成 ----
  const sb = K.starBuyStatus(x, t);
  const starWhy = (n) => {
    if (sb.left < 1) return '今天换满了，明天再来';
    const k = Math.min(sb.left, n);
    if (num(x.craft.res.xianjing) < k * sb.price) return `仙晶差 ${k * sb.price - num(x.craft.res.xianjing)}`;
    return '';
  };
  const n5 = Math.max(1, Math.min(5, sb.left));
  const star = optRow('天市换星砂', `${sb.price} 仙晶换 1 份星砂，今天还能换 ${Math.max(0, sb.left)} 份（已换 ${sb.bought}）`, '',
    `<span class="xq-btns">${actBtn('换 1 份', 'dan.star', 1, starWhy(1), 'outline')}${n5 > 1 ? actBtn(`换 ${n5} 份`, 'dan.star', n5, starWhy(n5), 'outline') : ''}</span>`);
  const conv = [];
  for (const kind of ['cao', 'jin']) {
    for (let f = 0; f < 3; f++) {
      if (f + 1 > tier) continue;
      const from = `${kind}${f}`;
      const to = `${kind}${f + 1}`;
      const have = num(x.craft.res[from]);
      const n = Math.floor(have / 4);
      conv.push(optRow(`${RES[from].name} → ${RES[to].name}`, n >= 1 ? `四合一，一次全合：${n * 4} 份换 ${n} 份` : `四合一，现在有 ${have} 份`, '', actBtn('全部合成', 'dan.conv', `${kind}:${f}`, n >= 1 ? '' : '不足 4 份', 'outline')));
    }
  }
  const market = cardOf('天市与合成', '', `
    ${star}
    ${conv.length ? conv.join('') : tipP('低阶仙草、精金四份合一份高一阶的；天尊境起才用得上地阶材料，到时这里能合。')}`);

  return `
    ${matsStrip(x, ['xianjing', 'xingsha', 'daoyun', `cao${tier}`])}
    ${room}
    ${bagCard}
    ${recipeCard}
    ${learnCard}
    ${cardOf('丹炉', `${fu.name} · ${L} 级`, furnaceBody)}
    ${market}`;
}

// =====================================================================
// 天工器阁
// =====================================================================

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

/** 器炉（32×24）：砧台 + 炉膛，锻造时火星飞溅。 */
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

const SLOT_ROLE = { bing: '主攻：道攻', yi: '主守：气血、护体', pei: '神识、法力', bao: '道攻、气血都加', yin: '遁速、闪避' };
const LY_SHORT = { none: '无灵引', gong: '攻伐', shou: '坚守', su: '迅捷', shen: '神识' };
const poolText = (ly) => (LINGYIN[ly]?.pool || Object.keys(AFFIXES)).map((k) => AFFIXES[k].name).join('、');
const affixLine = (af) => (af || []).map((a) => statText(a.k, a.v)).join(' · ');

/** 各种灵引现在凑了几件。 */
function setCounts(x) {
  const cnt = {};
  for (const sl of GEAR_SLOTS) { const ly = x.craft.gear[sl.id]?.ly; if (ly && ly !== 'none') cnt[ly] = (cnt[ly] || 0) + 1; }
  return cnt;
}

function slotDetail(x, s, g, maxG, busy, S, t) {
  const parts = [];
  const atCap = g && X.slotBonus(g) >= SLOT_CAP - 1e-9;
  if (g) {
    // ---- 词条与洗练 ----
    const rc = rerollCost(g.g);
    const afRows = (g.af || []).map((a, i) => {
      let why = '';
      if (g.cand) why = '上一次洗练还没选，先选留新的还是留旧的';
      else if (!K.canPay(x, rc)) why = K.lackText(x, rc);
      return optRow(`第${CN[i]}条 · ${statText(a.k, a.v)}`, '', '', actBtn('洗练', 'gear.reroll', `${s.id}:${i}`, why, 'outline'));
    }).join('');
    let cand = '';
    if (g.cand && g.af?.[g.cand.idx]) {
      const old = g.af[g.cand.idx];
      cand = `<div class="xq-cand">
        <div class="xq-cmp"><span>第${CN[g.cand.idx]}条 原来</span><b>${statText(old.k, old.v)}</b></div>
        <div class="xq-cmp is-new"><span>洗出来</span><b>${statText(g.cand.k, g.cand.v)}</b></div>
        <div class="xq-btns">${btn('留新的', 'gear.accept', `${s.id}:1`)}${btn('留旧的', 'gear.accept', `${s.id}:0`, { style: 'outline' })}</div>
      </div>`;
    }
    parts.push(`${sectionHead('词条', `${(g.af || []).length} 条 · ${LINGYIN[g.ly]?.name || '不放灵引'}`)}
      ${cand}${afRows || tipP('这件没有词条。')}
      <div class="xq-foot"><span class="xq-small">洗一次：</span>${costRow(x, rc)}</div>
      ${tipP(`洗练一条词条：先洗出一条候选，新旧对比后自己选留哪条。这件洗出来只会是：${poolText(g.ly)}（不会和别的词条重样）。`)}`);

    // ---- 祭炼 ----
    const capR = refineCap(x.realm);
    let refine;
    if (g.r >= capR) refine = tipP(`已祭炼 ${g.r} 重，本境最多 ${capR} 重，境界高了还能往上。`);
    else {
      const rate = Math.min(1, refineRate(g.r) + num(g.bless));
      const base = refineCost(g.r);
      const head = `第 ${g.r + 1} 重 · 成 ${pc(rate, 0)}${num(g.bless) ? `（含祝福 +${pc(g.bless, 0)}）` : ''}`;
      if (g.r >= REFINE_SAFE_FROM) {
        const steady = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, Math.ceil(v * 2.5)]));
        refine = optRow(`稳炼 · ${head}`, '贵 2.5 倍，失败不掉重数，祝福 +10%', costRow(x, steady), actBtn('稳炼', 'gear.refine', `${s.id}:steady`, K.canPay(x, steady) ? '' : K.lackText(x, steady)))
          + optRow(`险炼 · ${head}`, '原价，失败掉一重，祝福 +15%（攒得更快）', costRow(x, base), actBtn('险炼', 'gear.refine', `${s.id}:risky`, K.canPay(x, base) ? '' : K.lackText(x, base), 'outline'));
      } else {
        refine = optRow(head, `每重加成 +0.2%，失败不掉重数，祝福 +10%；${REFINE_SAFE_FROM} 重起可选稳炼或险炼`, costRow(x, base), actBtn('祭炼', 'gear.refine', `${s.id}:steady`, K.canPay(x, base) ? '' : K.lackText(x, base)));
      }
    }
    parts.push(`${sectionHead('祭炼', `${g.r} / ${capR} 重`)}${refine}`);

    // ---- 器灵 ----
    const sp = SPIRIT_SKILLS[s.id];
    const info = K.spiritInfo(x, s.id);
    const lv = num(g.s);
    let spirit;
    if (!info.ok && !info.top) spirit = tipP(`${info.reason}。器灵技「${sp.name}」：${sp.desc}。`);
    else {
      const head = lv ? `器灵 ${lv} 阶 · 「${sp.name}」效果 ×${(1 + 0.15 * (lv - 1)).toFixed(2)}` : `器灵未唤醒 · 器灵技「${sp.name}」`;
      const sub = `${sp.desc}。每阶加成 +${pc(SPIRIT_STEP)}、器灵技效果 +15%；斗法时在道谱里挑两门带上`;
      spirit = info.top
        ? optRow(head, `${sp.desc}。已到 ${SPIRIT_MAX} 阶`, '', '')
        : optRow(head, sub, costRow(x, info.cost), actBtn(lv ? '升阶' : '唤醒', 'gear.spirit', s.id, K.canPay(x, info.cost) ? '' : K.lackText(x, info.cost)));
    }
    parts.push(`${sectionHead('器灵', `${lv} / ${SPIRIT_MAX} 阶`)}${spirit}`);

    // ---- 重铸成色 ----
    const top = g.q >= GEAR_QUALITIES.length - 1;
    const cc = K.recastCost(g);
    parts.push(optRow('重铸成色', top ? '已是造化，到顶了' : `现在${GEAR_QUALITIES[g.q].name}，重铸只会变好不会变差`, top ? '' : costRow(x, cc),
      actBtn('重铸', 'gear.recast', s.id, top ? '已到顶' : K.canPay(x, cc) ? '' : K.lackText(x, cc), 'outline')));
    if (atCap) parts.push(tipP(`这件已到每槽 ${pc(SLOT_CAP, 0)} 的加成上限：再祭炼、升器灵阶，面板加成不再涨（词条照算，器灵技照样变强）。`));
  }

  // ---- 锻造（选灵引） ----
  const ly = LINGYIN[S.ly] ? S.ly : 'none';
  const chips = Object.keys(LINGYIN).map((k) => `<button type="button" class="xq-chip${k === ly ? ' is-on' : ''}" data-act="gear.ly" data-arg="${k}"><b>${LY_SHORT[k]}</b></button>`).join('');
  const forges = [];
  for (let gi = Math.max(0, g ? g.g : 0); gi <= maxG; gi++) {
    const gr = GEAR_GRADES[gi];
    const cost = K.forgeCost(gi);
    if (ly !== 'none') cost.qitu = (cost.qitu || 0) + 1;
    let why = '';
    if (busy) why = '器炉正忙';
    else if (!K.canPay(x, cost)) why = K.lackText(x, cost);
    const preview = X.slotBonus({ g: gi, q: 2, r: g ? g.r : 0, s: g ? g.s : 0 });
    forges.push(optRow(gr.name, `${gr.hours} 时 · 成 ${pc(K.forgeRate(x, gi), 0)} · 词条 ${affixCount(gi)} 条 · 宝光成色约 +${pc(preview)}`, costRow(x, cost),
      actBtn('开锻', 'gear.forge', `${s.id}:${gi}:${ly}`, why, 'outline')));
  }
  const cnt = setCounts(x);
  const setWarn = g && g.ly !== 'none' && ly !== g.ly ? `<b class="xq-warn">这件现在算${LY_SHORT[g.ly]}套（凑了 ${cnt[g.ly] || 0} 件），新的换上后${LY_SHORT[g.ly]}套就少一件。</b>` : '';
  parts.push(`${sectionHead(g ? '锻一件新的' : '锻造', busy ? '器炉正忙' : '')}
    <div class="xq-chips is-5">${chips}</div>
    <p class="xq-line">${ly === 'none' ? '不放灵引：词条从全部十二种里随机出。' : `${LINGYIN[ly].name}：多耗一张器图残卷，词条只从「${poolText(ly)}」里出；同一种灵引凑 3 件、5 件有套装共鸣。`}锻成的新器比身上的好才换上（祭炼重数、器灵跟着走，词条和灵引换成新的），差的拆掉退四成主材。${setWarn}</p>
    ${forges.join('')}`);
  return `<div class="xg-detail">${parts.join('')}</div>`;
}

export function gearHtml(x, t, S) {
  const jobs = K.jobsOf(x, 'gear');
  const j = jobs[0] ? { ...jobs[0], left: Math.max(0, jobs[0].end - t), ready: t >= jobs[0].end } : null;
  const maxG = K.maxGrade(x);
  const forgeBox = j
    ? (() => {
      const done = Math.max(0, Math.min(1, (t - j.start) / Math.max(1, j.end - j.start)));
      const sl = GEAR_SLOT_BY_ID[j.slot];
      return `<div class="xg-forge ${j.ready ? 'is-ready' : 'is-burning'}">
        <div class="xg-forge-art">${FORGE}</div>
        <div class="xd-fmain"><b>${sl ? sl.name : '仙器'} · ${GEAR_GRADES[j.g]?.name || ''}</b><span>${LY_SHORT[j.ly] || '无灵引'} · ${j.ready ? '器成与否，出炉方知' : `还要 ${leftText(j.left)}`}</span><div class="xd-heat"><i style="width:${(done * 100).toFixed(1)}%"></i></div></div>
        ${j.ready ? btn('出炉', 'craft.collect', j.id) : ''}
      </div>`;
    })()
    : `<div class="xg-forge is-empty"><div class="xg-forge-art">${FORGE}</div><div class="xd-fmain"><b>器炉空着</b><span>点下面一件仙器，选灵引、挑品阶开锻；一次锻一件</span></div></div>`;
  // ---- 加成上限 ----
  const raw = X.gearBonus(x);
  const pill = X.pillBonus(x);
  const cap = BONUS_CAP[Math.max(0, Math.min(BONUS_CAP.length - 1, x.realm))];
  const eff = X.permBonus(x);
  const scale = raw > 0 ? Math.min(1, Math.max(0, cap - Math.min(cap, pill)) / raw) : 1;
  const over = raw + pill > cap + 1e-9;
  const total = `<div class="xg-total"><span>永久加成</span><b>+${pc(eff)}</b>${bar(eff, cap, over ? 'is-full' : '')}<small>仙器 +${pc(raw)} · 永久丹 +${pc(pill)} · 本境上限 ${pc(cap, 0)}${over ? ` · 超出上限，仙器加成和词条按 ${pc(scale, 0)} 折算` : ''}</small></div>`;

  // ---- 套装共鸣 ----
  const cnt = setCounts(x);
  const setRows = Object.keys(SET_BONUS).map((ly) => {
    const n = cnt[ly] || 0;
    const t3 = SET_BONUS[ly][3];
    const t5 = SET_BONUS[ly][5];
    return `<div class="xq-set${n >= 3 ? ' is-on' : ''}">
      <div class="xq-settop"><b>${LY_SHORT[ly]}套</b><span>${n} / 5 件</span></div>
      <div class="xq-pips">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'is-on' : ''}"></i>`).join('')}</div>
      <small class="${n >= 3 ? 'is-ok' : ''}">3 件：${statsText(t3)}${n >= 3 ? '（生效中）' : ''}</small>
      <small class="${n >= 5 ? 'is-ok' : ''}">5 件：${statsText(t5)}${n >= 5 ? '（生效中）' : ''}</small>
    </div>`;
  }).join('');

  // ---- 五件仙器 ----
  const sel = S.gsel;
  const slots = GEAR_SLOTS.map((s) => {
    const g = x.craft.gear[s.id];
    const b = X.slotBonus(g);
    const on = sel === s.id;
    const capR = refineCap(x.realm);
    const pips = g ? Array.from({ length: 15 }, (_, i) => `<i class="${i < g.r ? 'is-on' : i < capR ? '' : 'is-lock'}"></i>`).join('') : '';
    const sub = g ? `${GEAR_GRADES[g.g].name}${g.r ? ` · 祭炼 ${g.r} 重` : ''}${num(g.s) ? ` · 器灵 ${g.s} 阶` : ''}` : `空着，还没锻 · ${SLOT_ROLE[s.id]}`;
    return `<button type="button" class="xg-slot${on ? ' is-sel' : ''}${g ? ` q${g.q}` : ' is-none'}" data-act="gear.sel" data-arg="${s.id}">
      <span class="xg-icon">${slotIcon(s.id, g ? g.q : -1)}</span>
      <span class="xg-smain">
        <span class="xg-sname"><b>${s.name}</b>${g ? `<em>${GEAR_QUALITIES[g.q].name}</em>` : ''}${g && g.ly !== 'none' ? `<em class="xq-ly">${LY_SHORT[g.ly]}</em>` : ''}${g?.cand ? '<em class="xq-ly is-warn">待选词条</em>' : ''}</span>
        <span class="xg-grade">${sub}</span>
        ${g && g.af?.length ? `<span class="xg-grade xq-af">${affixLine(g.af)}</span>` : ''}
        ${g ? `<span class="xg-pips">${pips}</span>` : ''}
      </span>
      <span class="xg-bonus"><b>+${pc(b)}</b><small>每件上限 ${pc(SLOT_CAP, 0)}</small></span>
    </button>${on ? slotDetail(x, s, g, maxG, Boolean(j), S, t) : ''}`;
  }).join('');

  return `
    ${matsStrip(x, ['xianjing', 'xingsha', 'qihun', `jin${GEAR_GRADES[maxG].jin}`])}
    ${cardOf('天工器阁', `能锻到 ${GEAR_GRADES[maxG].name}`, `${forgeBox}${total}`, 'xg-hall')}
    ${cardOf('五件仙器', `器图残卷 ${fmt(x.craft.res.qitu)} · 器魂 ${fmt(x.craft.res.qihun)}`, `
      <div class="xg-slots">${slots}</div>
      ${tipP('点一件展开：洗练词条、祭炼、唤醒器灵、重铸成色、锻新的。仙兵管攻，仙衣管守，仙佩管神识法力，本命仙宝攻守都加，道印管遁速闪避。')}
      <div class="xq-foot"><span class="xq-small">器魂精魄从镇魔天塔来，精金、器图残卷从秘境来</span><span class="xq-btns">${gotoBtn('去爬塔', 'trial', 'tower')}${gotoBtn('去秘境', 'trial', 'mj')}</span></div>`)}
    ${cardOf('套装共鸣', '同一种灵引凑 3 件 / 5 件', `<div class="xq-sets">${setRows}</div>
      ${tipP('锻造时放哪种灵引，这件就算哪一套。共鸣不受永久加成上限折算。')}`)}`;
}

// =====================================================================
// 道谱
// =====================================================================

/** 主动神通的白话说明（数据里只有被动有描述，主动按神通的实际效果写）。 */
const SKILL_TEXT = {
  sword_1: '打 1.6 倍伤害，穿透 +20%',
  sword_2: '打 2.1 倍伤害，砍护盾时 ×1.8；打碎护盾后对手护体 -25%（2 回合），对手本来没盾也破防 1 回合',
  pill_1: '气血低于八成才放：回 18% 气血，2 回合受伤 -12%',
  pill_2: '打 0.9 倍伤害并下一层丹毒（每回合掉血，最多 3 层），对手道攻 -12%（3 回合）',
  array_1: '护盾薄了才放：得一层护体 2.2 倍的护盾，2 回合御守 +12%（更容易挡下一击）',
  array_2: '打 1 倍伤害；2 回合内反弹两成受到的伤害，对手会伤 -30%',
  thunder_1: '打 1.7 倍伤害，有机会麻痹对手 2 回合（遁速 -30%、回法力减半）',
  thunder_2: '打 2.5 倍伤害；对手有护盾、吸血或护身时打 2.85 倍，并驱散一个增益、削四成护盾、让它回血 -25%',
  space_1: '打 1.3 倍伤害，自己 2 回合闪避 +15%、遁速 +20',
  space_2: '打 1.7 倍伤害，大概率把对手行动往后推，打散它攒的星辉、剑意',
  time_1: '打 1.35 倍伤害，对手一门神通多冷却一手，遁速 -15%（2 回合）',
  time_2: '气血低于六成时回 22% 气血，否则有机会定住对手一手；再打 1 倍伤害',
  star_1: '打 1.45 倍伤害，攒 2 层星辉（星辉越多伤害越高）',
  star_2: '星辉攒到 6 层或气血低于 35% 才放：每层星辉多 0.24 倍伤害、多 3% 穿透，放完星辉清空',
  karma_1: '打 1.45 倍必中伤害，给对手种 2 层业因（带业因的一方出手会被反噬两成）',
  karma_2: '对手业因满 2 层才放：业因和对手身上每个负面各多 0.55 倍伤害，必中、无视一半护体、穿透护盾',
  blood_1: '自损 6% 当前气血，打 1.65 倍伤害并吸血两成，对手回血 -35%（2 回合）',
  blood_2: '越残越猛：1.9 倍起，自己气血每少一成多 0.09 倍；吸血一成五，对手护体 -10%（2 回合）',
  chaos_1: '打 1.5 倍伤害，2 回合内偷来一成道攻或一成增伤',
  chaos_2: '打 2 倍伤害，驱散对手一个增益、削三成护盾，自己回 180 法力和一成气血',
};
const skillDesc = (sk) => (sk.kind === 'passive' ? sk.desc : SKILL_TEXT[sk.id] || '一门主动神通');
const skillMeta = (sk) => (sk.kind === 'passive' ? `${lawName(sk.law)} · 被动` : `${lawName(sk.law)} · 耗法力 ${sk.mp} · 冷却 ${sk.cd} 手`);

/** 斗法时真正的样子：出手顺序、被动、战力（和斗法引擎一模一样算）。 */
function fighterOf(x) { return buildFighter(X.playerSpec(x)); }
/** 道谱里选的器灵技 → 槽位（dao.spirits 存的是槽位名）。 */
function spiritSlots(x) {
  const bySkill = Object.fromEntries(Object.entries(SPIRIT_SKILLS).map(([slot, s]) => [s.id, slot]));
  return X.spiritsOf(x).map((q) => bySkill[q.id]).filter(Boolean);
}
/** 现在实际生效的整套道谱（setDao 会整个替换，改一项要带上其余各项）。 */
function curDao(x, f = fighterOf(x)) {
  const d = X.daoOf(x);
  return { main: d.main, subs: d.subs.slice(), order: f.order.slice(), spirits: spiritSlots(x), name: x.dao?.name || '' };
}
function ringText(law) {
  if (law === 'chaos') return '混沌不入克制环';
  const beats = RING_COUNTER[law];
  const by = Object.keys(RING_COUNTER).find((k) => RING_COUNTER[k] === law);
  return `克${lawName(beats)}（伤害 ×${num(RING_BONUS[law], 1.1).toFixed(2)}），被${lawName(by)}克（伤害 ×0.95）`;
}
const lawLv = (x, id) => num(x.laws?.[id]);
const stageOf = (lv) => X.XIAN_LAW_STAGES[lv] || `${lv} 重`;
const subSlotsOf = (x) => (x.realm >= 3 ? 2 : x.realm >= 1 ? 1 : 0);
function daoSummary(d) {
  if (!d?.main || !LAW_BY_ID[d.main]) return '';
  const subs = (d.subs || []).filter((s) => LAW_BY_ID[s]).map(lawName);
  return `主修${lawName(d.main)}${subs.length ? ` · 辅修${subs.join('、')}` : ''}`;
}

export function daopuHtml(x, t, S) {
  const f = fighterOf(x);
  const d = curDao(x, f);
  const slots = subSlotsOf(x);
  const mode = ['main', 's0', 's1'].includes(S.dmode) ? S.dmode : 'main';
  const mode2 = mode !== 'main' && Number(mode[1]) >= slots ? 'main' : mode;

  // ---- 现在的道谱 ----
  const sp = spiritSlots(x);
  const head = cardOf('当前道谱', `斗法战力 ${fmt(f.power)}`, `
    <div class="xq-dao">
      <div><span>主修</span><b>${lawName(d.main)}</b><small>${stageOf(lawLv(x, d.main))} · ${ringText(d.main)}</small></div>
      <div><span>辅修</span><b>${d.subs.length ? d.subs.map(lawName).join('、') : '无'}</b><small>${slots ? `${slots} 个槽，属性按六成算，神通能用` : '混元境开第一个辅修槽'}</small></div>
      <div><span>出手</span><b>${f.order.map((id, i) => `${CN[i]}·${SKILL_BY_ID[id]?.name}`).join('　') || '只会普攻'}</b><small>每一手从第一个往下找能放的</small></div>
      <div><span>器灵技</span><b>${sp.length ? sp.map((s) => SPIRIT_SKILLS[s].name).join('、') : '无'}</b><small>${sp.length ? '一场只带两门' : '先在天工器阁唤醒器灵'}</small></div>
    </div>
    ${tipP(`这里的主修只管斗法。法则领悟（悟道丹、天时）加在仙身页的参悟主修上，现在是${lawName(x.mainLaw)}。道谱随便改，不要钱。`)}`);

  // ---- 主修 / 辅修 ----
  const tabs = [['main', '定主修'], ['s0', '换辅修一'], ['s1', '换辅修二']].map(([k, name], i) => {
    const dis = i > 0 && i > slots;
    return `<button type="button" class="xq-chip${k === mode2 ? ' is-on' : ''}" data-act="dao.mode" data-arg="${k}"${dis ? ' disabled' : ''}><b>${name}</b>${dis ? `<small>${i === 1 ? '混元' : '天尊'}境开</small>` : ''}</button>`;
  }).join('');
  const lawBtns = LAWS.map((l) => {
    const lv = lawLv(x, l.id);
    const isMain = d.main === l.id;
    const subIdx = d.subs.indexOf(l.id);
    let on = false;
    let why = '';
    if (mode2 === 'main') { on = isMain; if (!on && lv < 1) why = '还没入门'; }
    else {
      const k = Number(mode2[1]);
      on = d.subs[k] === l.id;
      if (!on && isMain) why = '这是主修';
      else if (!on && lv < 1) why = '还没入门';
    }
    const tag = isMain ? '主修' : subIdx >= 0 ? `辅${CN[subIdx]}` : '';
    return `<button type="button" class="xq-law${on ? ' is-on' : ''}" data-act="dao.pick" data-arg="${mode2}:${l.id}"${on || why ? ' disabled' : ''}>
      <b>${l.name}</b><small>${stageOf(lv)}${tag ? ` · ${tag}` : ''}</small>${why && !on ? `<i>${why}</i>` : ''}</button>`;
  }).join('');
  const lvMain = lawLv(x, d.main);
  const mainNote = [
    lvMain >= 7 ? `主修合道：开场展开「${LAW_FX[d.main]?.domain || '领域'}」` : lvMain >= 6 ? '主修入道：神通质变（比如剑意满层追加绝杀）' : '主修到 6 重入道神通质变，7 重合道开场展开领域',
    '主修和辅修互换时会自动对调；换主修后出手顺序回到默认',
  ].join('；');
  const pick = cardOf('主修与辅修', mode2 === 'main' ? '点一道定为主修' : `点一道换到辅修${mode2 === 's0' ? '一' : '二'}`, `
    <div class="xq-chips is-3">${tabs}</div>
    <div class="xq-laws">${lawBtns}</div>
    ${tipP(`${mainNote}。克制：主修克对方主修，伤害乘这一道的克制系数（${Math.min(...Object.values(RING_BONUS)).toFixed(2)}～${Math.max(...Object.values(RING_BONUS)).toFixed(2)} 倍，各道不同）；主修被克，伤害 ×0.95；辅修克对方主修，伤害再 ×1.05。有形五道雷→血→丹→剑→阵→雷，无形四道空间→光阴→星辰→因果→空间。`)}`);

  // ---- 神通顺序 ----
  const known = [];
  for (const lid of [d.main, ...d.subs]) for (const sk of LAW_SKILLS[lid] || []) if (lawLv(x, lid) >= sk.need) known.push(sk);
  const actives = known.filter((sk) => sk.kind === 'active');
  const orderRows = f.order.map((id, i) => {
    const sk = SKILL_BY_ID[id];
    return `<div class="xq-skill is-in"><span class="xq-no">${CN[i]}</span><div class="xq-smain"><b>${sk.name}</b><small>${skillMeta(sk)}</small><p>${skillDesc(sk)}</p></div>
      ${actBtn('提前', 'dao.up', id, i === 0 ? '已是第一' : '', 'outline')}</div>`;
  }).join('');
  const benchRows = actives.filter((sk) => !f.order.includes(sk.id)).map((sk) => `<div class="xq-skill"><span class="xq-no is-off">备</span><div class="xq-smain"><b>${sk.name}</b><small>${skillMeta(sk)}</small><p>${skillDesc(sk)}</p></div>
      ${btn('换上', 'dao.in', sk.id, { style: 'outline' })}</div>`).join('');
  const passRows = f.passives.map((id) => {
    const sk = SKILL_BY_ID[id];
    return `<div class="xq-skill is-pass"><span class="xq-no is-pass">被</span><div class="xq-smain"><b>${sk.name}</b><small>${skillMeta(sk)}</small><p>${sk.desc}</p></div></div>`;
  }).join('');
  const order = cardOf('神通出手顺序', `排上 ${f.order.length} / 3 门`, `
    ${tipP('斗法时只用排上的三门主动神通。每一手从第一门往下找：法力够、冷却好了、条件满足的就放；都放不了就普攻，并回 120 法力。')}
    <div class="xq-skills">${orderRows || '<p class="xian-empty">主修和辅修都还没有主动神通。</p>'}</div>
    ${benchRows ? `${sectionHead('没排上的', '点换上，顶掉第三门')}<div class="xq-skills">${benchRows}</div>` : ''}
    ${passRows ? `${sectionHead('被动绝学', '圆满（5 重）才有')}<div class="xq-skills">${passRows}</div>` : ''}
    ${tipP('被动只算主修的一门，加上第一道够 5 重的辅修的一门。')}
    <div class="xq-foot"><span></span>${btn('按默认排', 'dao.reset', '', { style: 'ghost' })}</div>`);

  // ---- 器灵技 ----
  const spRows = GEAR_SLOTS.map((s) => {
    const k = SPIRIT_SKILLS[s.id];
    const lv = num(x.craft.gear[s.id]?.s);
    const on = sp.includes(s.id);
    let right;
    if (on) right = '<small class="xq-auto is-on">带着</small>';
    else if (lv < 1) right = '<small class="xq-auto">没唤醒</small>';
    else right = btn('带上', 'dao.sp', s.id, { style: 'outline' });
    return `<div class="xq-skill${on ? ' is-in' : ''}"><span class="xq-no${on ? '' : ' is-off'}">${lv || '无'}</span><div class="xq-smain"><b>${k.name}</b><small>${s.name}的器灵 · ${lv ? `${lv} 阶 · 效果 ×${(1 + 0.15 * (lv - 1)).toFixed(2)}` : '先天灵宝以上的仙器才能唤醒'}</small><p>${k.desc}</p></div>${right}</div>`;
  }).join('');
  const spCard = cardOf('器灵技', `带 ${sp.length} / 2 门`, `
    ${tipP('一场斗法只能带两门器灵技。点「带上」会换下现在排在后面的那门；没挑的话自动带器灵阶最高的两门。')}
    <div class="xq-skills">${spRows}</div>`);

  // ---- 五套道谱 ----
  const saved = Array.isArray(x.daopu) ? x.daopu : [];
  const same = (a) => a && a.main === d.main && JSON.stringify(a.subs || []) === JSON.stringify(d.subs) && JSON.stringify((a.order || []).slice(0, 3)) === JSON.stringify(f.order) && JSON.stringify(a.spirits || []) === JSON.stringify(sp);
  const puRows = Array.from({ length: DAOPU_MAX }, (_, i) => {
    const p = saved[i];
    const filled = Boolean(p && LAW_BY_ID[p.main]);
    const using = filled && same(p);
    const spn = filled ? (p.spirits || []).filter((s) => SPIRIT_SKILLS[s]).map((s) => SPIRIT_SKILLS[s].name).join('、') : '';
    return `<div class="xq-pu${using ? ' is-on' : ''}">
      <div class="xq-pumain"><b>${filled ? (p.name || `第${CN[i]}套`) : `第${CN[i]}格`}${using ? '<em>正在用</em>' : ''}</b>
        <small>${filled ? `${daoSummary(p)}${spn ? ` · 器灵${spn}` : ''}` : '空着'}</small></div>
      <span class="xq-btns">${btn(filled ? '覆盖' : '存入', 'dao.save', i, { style: 'outline' })}${actBtn('切换', 'dao.load', i, !filled ? '空的' : using ? '正在用' : '')}</span>
    </div>`;
  }).join('');
  const puCard = cardOf('五套道谱', '切换不要钱', `
    ${tipP('把现在这套（主修、辅修、出手顺序、器灵技）存进一格，打不同对手前一键切换。秘境、塔、擂台、天劫都用当前道谱。')}
    <div class="xq-pus">${puRows}</div>`);

  return `${head}${pick}${order}${spCard}${puCard}`;
}

// ---------- 道谱动作 ----------
function daoPick(x, arg) {
  const [mode, law] = String(arg).split(':');
  if (!LAW_BY_ID[law]) return { ok: false, reason: '没有这道法则' };
  if (lawLv(x, law) < 1) return { ok: false, reason: `${lawName(law)}还没入门，没有神通` };
  const d = curDao(x);
  if (mode === 'main') {
    const i = d.subs.indexOf(law);
    if (i >= 0) d.subs[i] = d.main; // 辅修升主修：原主修降到这个辅修槽
    if (law !== d.main) d.order = []; // 换主修：出手顺序回到默认（新主修的神通排前面）
    d.main = law;
  } else {
    const k = Number(String(mode).slice(1));
    if (!(k >= 0 && k < subSlotsOf(x))) return { ok: false, reason: '这个辅修槽还没开' };
    if (law === d.main) return { ok: false, reason: '这道已经是主修' };
    const other = d.subs.indexOf(law);
    if (other >= 0) d.subs[other] = d.subs[k];
    d.subs[k] = law;
  }
  const r = K.setDao(x, d);
  return r.ok ? { ...r, kind: mode === 'main' ? 'main' : 'sub', law } : r;
}
function daoUp(x, id) {
  const d = curDao(x);
  const i = d.order.indexOf(id);
  if (i < 0) return { ok: false, reason: '这门神通没排上' };
  if (i === 0) return { ok: false, reason: '已经是第一门' };
  [d.order[i - 1], d.order[i]] = [d.order[i], d.order[i - 1]];
  return K.setDao(x, d);
}
function daoIn(x, id) {
  const d = curDao(x);
  if (!SKILL_BY_ID[id] || SKILL_BY_ID[id].kind !== 'active') return { ok: false, reason: '没有这门神通' };
  if (d.order.includes(id)) return { ok: false, reason: '已经排上了' };
  d.order = d.order.length < 3 ? [...d.order, id] : [...d.order.slice(0, 2), id];
  return K.setDao(x, d);
}
function daoSpirit(x, slot) {
  if (!SPIRIT_SKILLS[slot]) return { ok: false, reason: '没有这门器灵技' };
  if (num(x.craft.gear[slot]?.s) < 1) return { ok: false, reason: '这件仙器的器灵还没唤醒' };
  const d = curDao(x);
  if (d.spirits.includes(slot)) return { ok: false, reason: '已经带着了' };
  d.spirits = [slot, ...d.spirits].slice(0, 2);
  return K.setDao(x, d);
}
function daoSave(x, idx) {
  const i = Math.floor(num(idx, -1));
  if (!(i >= 0 && i < DAOPU_MAX)) return { ok: false, reason: '只能存五套' };
  // saveDaopu 现在自己存「实际生效」的整套；这里先 setDao 一次只是为了把出手顺序写死成眼下这三门、顺便起名「第几套」。
  // setDao、saveDaopu 都不花任何材料。
  const d = curDao(x);
  d.name = `第${CN[i]}套`;
  const s = K.setDao(x, d);
  if (!s.ok) return s;
  const r = K.saveDaopu(x, i);
  return r.ok ? { ...r, idx: i, name: d.name } : r;
}

// =====================================================================
// 页面
// =====================================================================
const ready = (x, t, kind) => K.jobsOf(x, kind).some((j) => t >= j.end);
const canLearn = (x) => RECIPES.some((r) => !K.knowsRecipe(x, r.id) && x.realm >= r.minRealm && num(x.craft.res.danfang) >= num(r.pages, 5));
const candPending = (x) => GEAR_SLOTS.some((s) => x.craft.gear[s.id]?.cand);
const danDot = (x, t) => ready(x, t, 'pill') || canLearn(x);
const gearDot = (x, t) => ready(x, t, 'gear') || candPending(x);

/** 收炉的提示。 */
const setTierOf = (n) => (num(n) >= 5 ? 5 : num(n) >= 3 ? 3 : 0);
/** 出炉后套装件数的变化（引擎给 setBefore / setAfter / setLost）。 */
function setChangeText(res) {
  const before = res.setBefore || {};
  const after = res.setAfter || {};
  const out = [];
  for (const ly of Object.keys(SET_BONUS)) {
    const a = num(before[ly]);
    const b = num(after[ly]);
    if (a === b) continue;
    const ta = setTierOf(a);
    const tb = setTierOf(b);
    if ((res.setLost || []).includes(ly) || tb < ta) out.push(`${LY_SHORT[ly]}套 ${a}→${b} 件，${ta} 件效果没了${tb ? `（剩 ${tb} 件效果）` : ''}`);
    else if (tb > ta) out.push(`${LY_SHORT[ly]}套 ${a}→${b} 件，${tb} 件效果生效`);
    else out.push(`${LY_SHORT[ly]}套 ${a}→${b} 件`);
  }
  return out.join('；');
}
function collectText(res) {
  if (res.slot) {
    if (res.success === false) return `${res.slot}没锻成，退回${res.refundName} ${res.refund}。下一炉成功率更高`;
    if (res.kept) {
      const sc = setChangeText(res);
      return `${res.slot}锻成：${res.name}，已换上${res.refund ? `，旧的拆了退回${res.refundName} ${res.refund}` : ''}${sc ? `。${sc}` : ''}`;
    }
    return `锻成${res.name}，不如身上那件，拆了退回${res.refundName} ${res.refund}${res.lingyinWasted ? '。新器没换上，器图残卷白花了' : ''}`;
  }
  if (res.success === false) return `炸炉了，${res.name}没成。退回星砂 ${res.refund}，下次这张丹方成丹率 +10%`;
  return `出炉：${res.grade}${res.name}${res.count > 1 ? ' ×2（丹纹双丹）' : ''}`;
}
function useText(res) {
  const parts = [];
  if (res.dx) parts.push(`道行 +${fmt(res.dx)}`);
  if (res.bonus) parts.push(`战力永久 +${pc(res.bonus, 2)}`);
  if (res.law) parts.push(`法则领悟 +${fmt(res.law)}`);
  if (res.lawUps?.length) parts.push(res.lawUps.join('，'));
  if (res.buff) parts.push(`药力 +${pc(res.buff, 0)}`);
  if (res.fx) parts.push(statsText(res.fx));
  if (res.detox) parts.push(`丹毒 -${res.detox}`);
  if (res.tox) parts.push(`丹毒 +${Math.round(res.tox)}`);
  return `服下${res.grade}${res.name}${parts.length ? `：${parts.join('，')}` : ''}`;
}

export default {
  tab: 'craft',
  subs: (x, ctx) => {
    const t = ctx.now();
    return [['dan', '太上丹房', danDot(x, t)], ['gear', '天工器阁', gearDot(x, t)], ['daopu', '道谱', false]];
  },
  dot(x, t) { return danDot(x, t) || gearDot(x, t); },
  view(sub, x, meta, ctx) {
    const t = ctx.now();
    const S = ctx.state('craft');
    if (sub === 'gear') return gearHtml(x, t, S);
    if (sub === 'daopu') return daopuHtml(x, t, S);
    return danHtml(x, t, S);
  },
  uiActs: ['dan.sel', 'dan.fire', 'dan.aux', 'gear.sel', 'gear.ly', 'dao.mode'],
  acts: {
    // ---- 只改界面状态（x 是 null） ----
    'dan.sel': (x, arg, t, ctx) => { const S = ctx.state('craft'); S.rsel = S.rsel === arg ? null : arg; S.aux = []; return null; },
    'dan.fire': (x, arg, t, ctx) => { if (FIRES[arg]) ctx.state('craft').fire = arg; return null; },
    'dan.aux': (x, arg, t, ctx) => {
      const S = ctx.state('craft');
      const a = (S.aux || []).slice();
      const i = a.indexOf(arg);
      if (i >= 0) a.splice(i, 1); else if (RES[arg]?.aux && a.length < 2) a.push(arg);
      S.aux = a;
      return null;
    },
    'gear.sel': (x, arg, t, ctx) => { const S = ctx.state('craft'); S.gsel = S.gsel === arg ? null : arg; return null; },
    'gear.ly': (x, arg, t, ctx) => { if (LINGYIN[arg]) ctx.state('craft').ly = arg; return null; },
    'dao.mode': (x, arg, t, ctx) => { ctx.state('craft').dmode = arg; return null; },
    // ---- 丹房 ----
    'dan.start': (x, arg, t) => {
      const [id, fire = 'wen', aux = ''] = String(arg).split('|');
      return K.startPill(x, id, t, { fire, aux: aux ? aux.split(',') : [] });
    },
    'dan.learn': (x, arg, t) => K.learnRecipe(x, arg, t),
    'craft.collect': (x, arg, t) => K.collectJob(x, arg, t),
    'dan.use': (x, arg, t) => K.usePill(x, arg, t),
    'dan.furnace': (x, arg, t) => K.upgradeFurnace(x, t),
    'dan.star': (x, arg, t) => K.buyStar(x, Number(arg) || 1, t),
    'dan.conv': (x, arg, t) => { const [kind, f] = String(arg).split(':'); return K.convertRes(x, kind, Number(f), t); },
    // ---- 器阁 ----
    'gear.forge': (x, arg, t) => { const [sl, g, ly = 'none'] = String(arg).split(':'); return K.startForge(x, sl, Number(g), t, ly); },
    'gear.refine': (x, arg, t) => { const [sl, mode = 'steady'] = String(arg).split(':'); return K.refineGear(x, sl, t, mode); },
    'gear.recast': (x, arg, t) => K.recastGear(x, arg, t),
    'gear.spirit': (x, arg, t) => K.awakenSpirit(x, arg, t),
    'gear.reroll': (x, arg, t) => { const [sl, i] = String(arg).split(':'); return K.rerollAffix(x, sl, Number(i), t); },
    'gear.accept': (x, arg, t) => { const [sl, take] = String(arg).split(':'); return K.acceptAffix(x, sl, take === '1', t); },
    // ---- 道谱 ----
    'dao.pick': (x, arg) => daoPick(x, arg),
    'dao.up': (x, arg) => daoUp(x, arg),
    'dao.in': (x, arg) => daoIn(x, arg),
    'dao.reset': (x) => { const d = curDao(x); d.order = []; return K.setDao(x, d); },
    'dao.sp': (x, arg) => daoSpirit(x, arg),
    'dao.save': (x, arg) => daoSave(x, arg),
    'dao.load': (x, arg) => {
      const i = Math.floor(num(arg, -1));
      const r = K.loadDaopu(x, i);
      return r.ok ? { ...r, idx: i } : r;
    },
  },
  after(kind, res, x, ctx) {
    const { toast, sfx } = ctx;
    const chime = () => sfx?.play?.('chime');
    const click = () => sfx?.play?.('click');
    switch (kind) {
      case 'dan.start': click(); toast(`${res.name}入炉，${leftText(res.job.end - res.job.start)}后出炉`); break;
      case 'dan.learn': chime(); toast(`参悟成功：学会${res.name}`, 'gold'); break;
      case 'craft.collect': if (res.success !== false) chime(); toast(collectText(res), res.success !== false ? 'gold' : ''); break;
      case 'dan.use': chime(); toast(useText(res), 'gold'); break;
      case 'dan.furnace': chime(); toast(`丹炉换成${res.name}（${res.level} 级）`, 'gold'); break;
      case 'dan.star': click(); toast(`花 ${fmt(res.cost)} 仙晶换了 ${res.got} 份星砂`); break;
      case 'dan.conv': click(); toast(`合成了 ${res.got} 份${res.name}`); break;
      case 'gear.forge': click(); toast(`${res.name}入炉开锻，${leftText(res.job.end - res.job.start)}后出炉`); break;
      case 'gear.refine':
        if (res.success) { chime(); toast(`祭炼成功：第 ${res.level} 重`, 'gold'); }
        else if (res.dropped) toast(`险炼失手，掉回 ${res.level} 重，祝福 +15%`);
        else toast('祭炼没成，重数不掉，祝福 +10%');
        break;
      case 'gear.recast': if (res.success) { chime(); toast(`重铸成色：${res.quality}`, 'gold'); } else toast(`没洗出更好的，仍是${res.quality}`); break;
      case 'gear.spirit': chime(); toast(`器灵升到 ${res.level} 阶`, 'gold'); break;
      case 'gear.reroll': click(); toast(`洗出：${statText(res.cand.k, res.cand.v)}（原来 ${statText(res.old.k, res.old.v)}），选留哪条`); break;
      case 'gear.accept': click(); toast('词条定下了'); break;
      case 'dao.pick': click(); toast(res.kind === 'main' ? `斗法主修换成${lawName(res.law)}` : `辅修换上${lawName(res.law)}`); break;
      case 'dao.up': case 'dao.in': case 'dao.reset': click(); toast('出手顺序改好了'); break;
      case 'dao.sp': click(); toast('器灵技换好了'); break;
      case 'dao.save': click(); toast(`存进${res.name}`, 'gold'); break;
      case 'dao.load': click(); toast(`切换到${res.dao?.name || `第${CN[res.idx] || ''}套`}：${daoSummary(res.dao)}`, 'gold'); break;
      default: break;
    }
  },
};
