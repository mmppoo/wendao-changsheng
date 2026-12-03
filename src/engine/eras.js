/**
 * v9.8.1 多纪元：活过第一纪元（第 10000 年）的人可以进入第二纪元，以后每一万年一个纪元。
 *
 * - 第一纪元是手写剧本；第二纪元起，每纪元从母题库（data/history/era_motifs.js）挑一个主母题、零到一个副母题。
 * - 选法照母题库 §2.1 简化：灵气相位（四纪元一轮：回升→高潮→回落→低谷）决定修仙圈母题，
 *   上纪元主母题的「常见后继」加分，上纪元结局标签对应的母题加分，近五个纪元当过主母题的不再选，种子定抖动。
 * - 纪元里每过一千年有一次「大势」抉择（共九次），玩家站哪边就给哪种结局添一分；纪元满一万年按得分最高的结局收场。
 * - 灵气曲线：从上纪元末的灵气平滑过渡到本纪元相位的目标值，叠一点起伏。
 *
 * 本文件不依赖 state.js（state.js 反过来用这里的 eraLingqi），只依赖母题数据。
 */
import {
  ERA_MOTIFS, ERA_POWERS, ERA_SECTS, ERA_CITIES, ERA_RUINS, ERA_DOMAINS,
  PHASE_LINES, DOMAIN_LINES, ROUTE_LINES,
} from '../data/history/era_motifs.js';
import { ERA_RULES, ERA_HAPPENINGS, HAPPENING_YEARS, HAPPENING_FOES, HAPPENING_BY_ID, happeningCat } from '../data/history/era_happenings.js';

export const ERA_LEN = 10000;
export const ERA_TIDES = 9;
export const MOTIF_BY_ID = Object.fromEntries(ERA_MOTIFS.map((m) => [m.id, m]));
const PHASES = ['回升', '高潮', '回落', '低谷'];
const PHASE_TARGET = { 回升: 78, 高潮: 88, 回落: 24, 低谷: 9 };
/** 上纪元结局标签 → 兜底母题（母题库 §2.1 第 5 条）。 */
const TAG_FALLBACK = { 分裂耗竭: 'M13', 垄断繁盛: 'M15', 对外开拓: 'M19', 封闭自守: 'M18', 协作稳态: 'M16' };
export const ERA_TAGS = ['协作稳态', '垄断繁盛', '分裂耗竭', '对外开拓', '封闭自守'];

const CN = '零一二三四五六七八九';
export function cnNum(n) {
  n = Math.max(0, n | 0);
  if (n < 10) return CN[n];
  if (n < 20) return `十${n % 10 ? CN[n % 10] : ''}`;
  if (n < 100) return `${CN[Math.floor(n / 10)]}十${n % 10 ? CN[n % 10] : ''}`;
  return String(n);
}
export function eraName(n) { return `第${cnNum(n)}纪元`; }
export function eraNoOfYear(y) { return Math.max(1, Math.floor((Math.max(1, y | 0) - 1) / ERA_LEN) + 1); }
export function eraYearOf(y) { return ((Math.max(1, y | 0) - 1) % ERA_LEN) + 1; }

/** 顶栏、生平里用的年份写法：第一纪元照旧「第 N 年」，之后带纪元名。 */
export function formatWorldYear(y, compact = false) {
  const n = eraNoOfYear(y);
  const sp = compact ? '' : ' ';
  const num = (v) => (compact ? String(v) : v.toLocaleString());
  if (n <= 1) return `第${sp}${num(y | 0)}${sp}年`;
  return `${eraName(n)}${compact ? '' : ' · '}第${sp}${num(eraYearOf(y))}${sp}年`;
}

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
const jitter = (seed, no, key) => (hash(`${seed}:era:${no}:${key}`) % 81) - 40;
const pick = (arr, seed, no, key) => arr[hash(`${seed}:era:${no}:${key}`) % arr.length];

/** 第 no 纪元的灵气相位（第二纪元是回升或高潮，接第一纪元末的回暖）。 */
export function phaseFor(seed, no) {
  const off = hash(`${seed}:qi`) % 2;
  return PHASES[(Math.max(2, no) - 2 + off) % 4];
}

function catKey(m) {
  const c = m?.cat || '';
  if (c.startsWith('修仙')) return '修仙';
  if (c.startsWith('科技')) return '科技';
  if (c.startsWith('政治')) return '政治';
  if (c.startsWith('环境')) return '环境';
  return '其他';
}

/** 必要条件的简化版：没有逐年模拟的世界状态，只看相位、上纪元主母题、近五纪元、上纪元结局标签。 */
function allowed(id, { phase, prev, recent, tag }) {
  const has = (...ids) => ids.some((x) => recent.includes(x) || prev === x);
  switch (id) {
    case 'M01': return phase === '回升';
    case 'M02': case 'M03': return phase === '高潮';
    case 'M04': return phase === '高潮' && has('M02', 'M03');
    case 'M05': return phase === '回落';
    case 'M06': return phase === '低谷';
    case 'M07': return phase === '回落' || phase === '低谷';
    case 'M08': return has('M07', 'M11', 'M12');
    case 'M09': return prev === 'M08';
    case 'M10': return has('M09');
    case 'M11': return phase === '低谷' || phase === '回升';
    case 'M12': return phase !== '低谷' && has('M07', 'M08', 'M09', 'M10', 'M11');
    case 'M14': return prev === 'M13' || tag === '分裂耗竭';
    case 'M15': return prev === 'M03' || prev === 'M14' || tag === '垄断繁盛';
    case 'M16': return prev === 'M14' || tag === '协作稳态';
    case 'M18': return tag === '封闭自守' || prev === 'M08' || prev === 'M17';
    case 'M19': return tag === '对外开拓' || prev === 'M18';
    default: return true; // M13、M17、环境与异象 M20—M24
  }
}

function mainScore(m, ctx, seed, no) {
  const n = Number(m.id.slice(1));
  let sc = n >= 20 ? 40 : 100;
  if (n <= 6) sc += 120;
  else if (n <= 12) sc += 60;
  if (ctx.prev && MOTIF_BY_ID[ctx.prev]?.successors.includes(m.id)) sc += 100;
  if (TAG_FALLBACK[ctx.tag] === m.id) sc += 80;
  // 飞升之兆是修仙圈的顶，宗门鼎盛过后的高潮期更容易出现
  if (m.id === 'M04') sc += 100;
  // 约八个纪元里有一个灾异之世，环境与异象升为主母题
  if (n >= 20 && hash(`${seed}:era:${no}:calamity`) % 8 === 0) sc += 260;
  if (m.id === 'M07' && ctx.phase === '低谷') sc += 60;
  return sc + jitter(seed, no, `motif:${m.id}`);
}

const exclusive = (a, b) => MOTIF_BY_ID[a]?.exclusive.includes(b) || MOTIF_BY_ID[b]?.exclusive.includes(a);

/**
 * 选第 no 纪元的主、副母题与灵气曲线。
 * prev：上一纪元记录（第二纪元时为 null）；tag：上纪元结局标签；recent：近五纪元主母题；L0：上纪元末灵气。
 */
export function rollEra({ seed, no, prev = null, tag = '协作稳态', recent = [], L0 = 56, prevSummary = '' }) {
  const phase = phaseFor(seed, no);
  const ctx = { phase, prev: prev?.motif || null, recent: recent.slice(-5), tag };
  const cool = new Set(ctx.recent);
  let cands = ERA_MOTIFS.filter((m) => !cool.has(m.id) && allowed(m.id, ctx));
  let main;
  if (cands.length) {
    main = cands.map((m) => ({ m, sc: mainScore(m, ctx, seed, no) }))
      .sort((a, b) => b.sc - a.sc || a.m.id.localeCompare(b.m.id))[0].m;
  } else {
    const fb = TAG_FALLBACK[tag];
    main = (!cool.has(fb) && MOTIF_BY_ID[fb]) || ERA_MOTIFS.find((m) => !cool.has(m.id));
  }
  // 副母题：主母题的常组合 + 环境与异象，去掉互斥与不满足条件的，取抖动最高的一个，约七成纪元有
  let minor = null;
  if (hash(`${seed}:era:${no}:hasMinor`) % 10 < 7) {
    const pool = [...new Set([...main.combine, 'M20', 'M21', 'M22', 'M23', 'M24'])]
      .filter((id) => id !== main.id && MOTIF_BY_ID[id] && !exclusive(id, main.id) && allowed(id, ctx));
    if (pool.length) minor = pool.sort((a, b) => jitter(seed, no, `minor:${b}`) - jitter(seed, no, `minor:${a}`) || a.localeCompare(b))[0];
  }
  const n = Number(main.id.slice(1));
  let L1 = PHASE_TARGET[phase] + (n >= 7 && n <= 10 ? -6 : 0) + (main.id === 'M04' ? 4 : 0);
  L1 = Math.max(0, Math.min(100, L1));
  const names = {
    power: pick(ERA_POWERS, seed, no, 'power'),
    domain: pick(ERA_DOMAINS, seed, no, 'domain'),
    sect: pick(ERA_SECTS, seed, no, 'sect'),
    city: pick(ERA_CITIES, seed, no, 'city'),
    ruin: pick(ERA_RUINS, seed, no, 'ruin'),
    disaster: pick(ERA_DOMAINS, seed, no, 'disaster'),
  };
  const rec = {
    no, motif: main.id, minor, phase, L0: Math.round(L0), L1, names,
    counts: {}, tides: 0, intro: false, ending: null,
  };
  rec.introText = buildIntro(rec, seed, prevSummary);
  return rec;
}

function buildIntro(rec, seed, prevSummary) {
  const m = MOTIF_BY_ID[rec.motif];
  const minor = rec.minor ? MOTIF_BY_ID[rec.minor] : null;
  const ck = catKey(m);
  const rising = rec.phase === '高潮' || rec.phase === '回升';
  const route = ck === '科技' ? ROUTE_LINES.科技 : rising ? ROUTE_LINES.修仙 : ROUTE_LINES.混合;
  const tpl = (rec.motif === 'M19' && m.introAlt && hash(`${seed}:era:${rec.no}:m19`) % 2) ? m.introAlt : m.intro;
  const slots = {
    上纪元结局摘要: (prevSummary || '上一纪元已经落幕').replace(/[。.]$/, ''),
    灵气相位句: pick(PHASE_LINES[rec.phase], seed, rec.no, 'phaseLine'),
    五域状态句: pick(DOMAIN_LINES[ck] || DOMAIN_LINES.其他, seed, rec.no, 'domainLine'),
    当前主导势力: rec.names.power,
    主导势力所在域: rec.names.domain,
    宗门名: rec.names.sect,
    最大城市: rec.names.city,
    受灾地: rec.names.disaster,
    遗迹名: rec.names.ruin,
    路线句: route,
  };
  let text = tpl.replace(/\{([^}]+)\}/g, (_, k) => slots[k] ?? '');
  if (minor) {
    // 副母题插句接在主导语最后一句之前
    const parts = text.split('。').filter(Boolean);
    const last = parts.pop();
    text = `${parts.join('。')}。${minor.insert.replace(/。$/, '')}。${last}${last.endsWith('。') ? '' : '。'}`;
  }
  // 上一纪元的收场单独成段，读起来不那么密
  const cut = text.indexOf('。');
  if (cut > 0 && cut < text.length - 1) text = `${text.slice(0, cut + 1)}\n\n${text.slice(cut + 1)}`;
  return text;
}

/* ---------------- 存档里的纪元记录 ---------------- */

/** s.eras = { list: [第二纪元起的记录…], era1Tag } */
export function eraList(state) { return state?.eras?.list || []; }
export function currentEraRec(state) { const l = eraList(state); return l.length ? l[l.length - 1] : null; }
/** 已经进入的纪元序号（没进第二纪元前都是 1）。 */
export function currentEraNo(state) { return currentEraRec(state)?.no || 1; }

/* ---------------- 灵气时间线（state.js 的 lingqiAt 读这里） ---------------- */

let TIMELINE = null;
export function syncEraTimeline(state) { TIMELINE = state?.eras?.list?.length ? state.eras.list : null; }

/** 第二纪元起某年的灵气；还没定下来的纪元沿用最后一个已知纪元的末值，再没有就用 fallback。 */
export function eraLingqi(year, fallback) {
  const n = eraNoOfYear(year);
  if (n <= 1) return null;
  const rec = TIMELINE && TIMELINE.find((e) => e.no === n);
  if (!rec) {
    const known = TIMELINE ? TIMELINE.filter((e) => e.no < n) : [];
    return known.length ? known[known.length - 1].L1 : fallback;
  }
  const ey = eraYearOf(year);
  const t = (ey - 1) / (ERA_LEN - 1);
  const s = t * t * (3 - 2 * t);
  const wave = 5 * Math.sin((2 * Math.PI * ey) / 1700);
  return Math.max(0, Math.min(100, Math.round(rec.L0 + (rec.L1 - rec.L0) * s + wave)));
}

/** 第二纪元起的「篇章」：给 currentWorldEra 用，字段对齐第一纪元的章。 */
export function eraChapter(state, year) {
  const n = eraNoOfYear(year);
  // 闭关越过纪元末、新纪元还没开启时，沿用最后一个已知纪元
  const list = eraList(state);
  const rec = list.find((e) => e.no === n) || [...list].reverse().find((e) => e.no < n);
  if (!rec) return null;
  const m = MOTIF_BY_ID[rec.motif];
  const ck = catKey(m);
  return {
    id: `E${n}_${rec.motif}`,
    from: (n - 1) * ERA_LEN + 1,
    to: n * ERA_LEN,
    name: m.name,
    world: `${m.conflict}。`,
    regions: {},
    cult: ck === '修仙' ? 1 : 0,
    tech: ck === '科技' ? 1 : 0,
    intro: rec.introText,
  };
}

/** 本纪元按目前的大势会以哪种结局收场（得分最高；同分按母题里的顺序；没人站队就由天定）。 */
export function eraEndingFor(state, rec, seed) {
  const m = MOTIF_BY_ID[rec.motif];
  const counts = rec.counts || {};
  let best = null;
  let bestN = 0;
  for (const e of m.endings) {
    const n = counts[e.tag] || 0;
    if (n > bestN) { best = e; bestN = n; }
  }
  if (!best) best = m.endings[hash(`${seed}:era:${rec.no}:ending`) % m.endings.length];
  return best;
}

/** 下一次大势抉择到期了吗（纪元第 600、1600 … 8600 年各一次；闭关错过的只补最近一次）。 */
export function tideDue(state, rec) {
  if (!rec || rec.tides >= ERA_TIDES) return false;
  // 刚进新纪元、年份还停在上一纪元最后一年时不算
  if (worldYearLocal(state) <= (rec.no - 1) * ERA_LEN) return false;
  const ey = eraYearOf(Math.min(Math.max(1, worldYearLocal(state)), rec.no * ERA_LEN));
  if (worldYearLocal(state) > rec.no * ERA_LEN) return false;
  return ey >= 600 + rec.tides * 1000;
}

function worldYearLocal(state) {
  return Math.max(1, Math.floor(((state.char?.age ?? 192) - 192) / 12) + 1);
}

/** 闭关错过的大势只补最近一次：把已过期的次数直接记成「置身事外」。 */
export function skipMissedTides(state, rec) {
  if (worldYearLocal(state) <= (rec.no - 1) * ERA_LEN) return;
  const ey = eraYearOf(worldYearLocal(state));
  const shouldHave = Math.min(ERA_TIDES, Math.floor((ey - 600) / 1000) + 1);
  if (shouldHave - 1 > rec.tides) rec.tides = shouldHave - 1;
}

/* ---------------- v9.10 纪元天时与纪元大事（rulesV >= 1 的纪元才有） ---------------- */

/** 眼下这一纪元的天时（没有就是 null）。 */
export function eraRule(state) {
  const rec = currentEraRec(state);
  if (!rec || !(rec.rulesV >= 1)) return null;
  return ERA_RULES[rec.motif] || null;
}

/** 天时里某一项倍率（threat、harvest 是加减或门槛，缺省 0）。 */
export function eraFx(state, key) {
  const fx = eraRule(state)?.fx;
  const dflt = key === 'threat' || key === 'harvest' ? 0 : 1;
  if (!fx || fx[key] == null) return dflt;
  return Number(fx[key]) || dflt;
}

/** 把纪元记录里的名字填进纪元大事的文字。 */
export function fillEraText(rec, text) {
  const n = rec?.names || {};
  const m = MOTIF_BY_ID[rec?.motif];
  const map = { power: n.power, domain: n.domain, sect: n.sect, city: n.city, ruin: n.ruin, disaster: n.disaster, conflict: m?.conflict };
  return String(text || '').replace(/\{(power|domain|sect|city|ruin|disaster|conflict)\}/g, (_, k) => map[k] || '');
}

/**
 * 进纪元时挑好这一纪元的三件大事（按第 2000、5000、8000 年排）：
 * 头尾两件出自主母题的类别；中间一件出自副母题的类别，没有副母题（或同类）时补朝局类（主母题就是朝局的补修仙类）。
 * 每件事自己写了能排第几件（slots）、哪些纪元不适合（avoid）；同一世前几个纪元出现过的先不选，实在不够才重复。
 */
export function pickHappenings(seed, rec, usedIds = []) {
  const used = new Set(usedIds);
  const taken = new Set();
  const mainCat = happeningCat(rec.motif);
  const fits = (h, slot, cat) => (!h.slots || h.slots.includes(slot)) && !(h.avoid || []).includes(rec.motif) && !(h.mainOnly && cat !== mainCat);
  const draw = (cat, slot) => {
    const list = (ERA_HAPPENINGS[cat] || []).filter((h) => fits(h, slot, cat) && !taken.has(h.id));
    const order = list.sort((a, b) => hash(`${seed}:era:${rec.no}:hap:${slot}:${a.id}`) - hash(`${seed}:era:${rec.no}:hap:${slot}:${b.id}`));
    const h = order.find((x) => !used.has(x.id)) || order[0];
    if (h) taken.add(h.id);
    return h?.id || null;
  };
  let midCat = rec.minor ? happeningCat(rec.minor) : mainCat;
  if (midCat === mainCat) midCat = mainCat === '朝局' ? '修仙' : '朝局';
  const a = draw(mainCat, 0);
  const b = draw(midCat, 1) || draw(mainCat, 1);
  const c = draw(mainCat, 2);
  return [a, b, c].filter(Boolean);
}

/** 这一纪元第 idx 件大事（0～2）。 */
export function eraHappening(rec, idx) {
  if (!rec) return null;
  let h = Array.isArray(rec.hapIds) && rec.hapIds[idx] ? HAPPENING_BY_ID[rec.hapIds[idx]] : null;
  if (!h) {
    const cat = happeningCat(rec.motif);
    const one = (ERA_HAPPENINGS[cat] || [])[idx];
    h = one ? { ...one, cat } : null;
  }
  if (!h) return null;
  const foe = h.foe || HAPPENING_FOES[h.cat];
  return { ...h, idx, year: HAPPENING_YEARS[idx], foe };
}

/** 到了该来一件纪元大事的时候没有；闭关越过的不会丢，回主界时按先后一件件来。返回要来的那一件的序号，没有返回 -1。 */
export function happeningDueIdx(state, rec) {
  if (!rec || !(rec.rulesV >= 1)) return -1;
  const y = worldYearLocal(state);
  if (y <= (rec.no - 1) * ERA_LEN || y > rec.no * ERA_LEN) return -1;
  const done = rec.haps || 0;
  if (done >= HAPPENING_YEARS.length) return -1;
  return eraYearOf(y) >= HAPPENING_YEARS[done] ? done : -1;
}

/** 下一件纪元大事：{ idx, years }，没有就是 null。 */
export function nextHappening(state, rec) {
  if (!rec || !(rec.rulesV >= 1)) return null;
  const done = rec.haps || 0;
  if (done >= HAPPENING_YEARS.length) return null;
  const y = worldYearLocal(state);
  if (y > rec.no * ERA_LEN) return null;
  const ey = eraYearOf(Math.max(y, (rec.no - 1) * ERA_LEN + 1));
  return { idx: done, years: Math.max(0, HAPPENING_YEARS[done] - ey) };
}
