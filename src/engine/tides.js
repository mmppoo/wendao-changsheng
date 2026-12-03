/**
 * v9.9 千年之势、道痕与大道印记（只对 9.8.1 以后新开的一世）。
 *
 * - 每到千年关口站队，接下来一千年得到这个走向的「势」：一样明显的好处，一样实在的代价。
 *   第一纪元也有千年关口（元婴以后），只是不记纪元结局的票。
 * - 势里各有一项「千年试炼」。千年满了（或下一次站队、或破关出世）时结算：
 *   做到了，得这个走向的道痕；顺势得一道，逆势（和眼下大势偏向相反）得两道，但这一千年大劫劫威 +10%。
 * - 同一走向满两道痕，炼成一枚大道印记：每枚闭关修为 +4%；集齐三枚不同的印记，大罗境可以破界超脱。
 * 状态：state.tide = { tag, contra, startYear, until, startKills, startGold, startLaw, startExplore, harvested, prepFull, broke, settled, overdraw }
 *      state.dao = { traces: { 走向: 道数 }, marks: [走向…] }
 */
import { worldYear } from './history.js';
import { maxLawLevel, fullLawCount } from './state.js';
import { LAWS } from '../data/realms.js';
import { regionVein } from './veins.js';
import { fortifyCost } from './calamity.js';
import { eraFx, eraRule } from './eras.js';

export const TIDE_LEN = 1000;
export const MARK_NEED = 2;
export const TRANSCEND_MARKS = 3;
export const TIDE_MIN_REALM = 4;

export const TIDE_FX = {
  协作稳态: {
    gain: '各地灵脉恢复 ×1.5，加固禁制、灵石灌脉便宜四成',
    cost: '闭关修为 ×0.9',
    trial: '千年满时人在灵脉八成以上的地方，或这期间迎劫时三项准备做满',
  },
  垄断繁盛: {
    gain: '所得灵石翻倍',
    cost: '各地灵脉恢复减半',
    trial: '这一千年里花掉的灵石，不少于加固禁制价钱的三倍',
  },
  分裂耗竭: {
    gain: '斗法所得灵石翻倍、修为 ×1.5',
    cost: '大劫劫威 +15%，而且来得早四分之一',
    trial: '这一千年里斩敌八次以上',
  },
  对外开拓: {
    gain: '奇遇、出征所得修为 ×1.5，灵脉剩一成五也能采',
    cost: '每在四成以下采一次，下一次大劫劫威 +6%（最多 +18%）',
    trial: '这一千年里采过灵脉，或在各地探索五次以上',
  },
  封闭自守: {
    gain: '法则感悟 ×1.6，闭关吸灵脉减半，大劫劫威 -20%',
    cost: '不能游历、探索、出征、采灵脉（可以搬洞府）；可以破关出世，但这一千年的试炼作废',
    trial: '这一千年里任意一道法则升过一层，且没有破关',
  },
};

export function tidesOn(state) {
  return state?.flags?.__paceV981 === true;
}

/** 眼下生效的势（没有就是 null）。 */
export function activeTide(state) {
  const t = state?.tide;
  if (!t || !t.tag || t.settled || t.broke) return null;
  if (worldYear(state) >= t.until) return null;
  return t;
}

export function tideTag(state) {
  return activeTide(state)?.tag || null;
}

export function veinRecoverMult(state) {
  const tag = tideTag(state);
  return (tag === '协作稳态' ? 1.5 : tag === '垄断繁盛' ? 0.5 : 1) * eraFx(state, 'veinRec');
}

export function prepCostMult(state) {
  return (tideTag(state) === '协作稳态' ? 0.6 : 1) * eraFx(state, 'prep');
}

export function seclusionTideMult(state) {
  return (tideTag(state) === '协作稳态' ? 0.9 : 1) * eraFx(state, 'secl');
}

export function stonesGainMult(state) {
  return (tideTag(state) === '垄断繁盛' ? 2 : 1) * eraFx(state, 'stones');
}

export function combatLootMult(state) {
  const t = tideTag(state) === '分裂耗竭' ? { stones: 2, exp: 1.5 } : { stones: 1, exp: 1 };
  return { stones: t.stones * eraFx(state, 'fightStones'), exp: t.exp * eraFx(state, 'fightExp') };
}

export function eventExpMult(state) {
  return (tideTag(state) === '对外开拓' ? 1.5 : 1) * eraFx(state, 'eventExp');
}

/** 闭关吸灵脉的倍率（封闭自守省着用，减半）。 */
export function veinDrainTideMult(state) {
  return tideTag(state) === '封闭自守' ? 0.5 : 1;
}

export function lawTideMult(state) {
  // v9.11：红尘历练（赴约传书满 10 / 25 / 50 回）每层法则感悟 +10%
  const n = Number(state?.e1inv?.count) || 0;
  const hong = 1 + 0.1 * [10, 25, 50].filter((t) => n >= t).length;
  return (tideTag(state) === '封闭自守' ? 1.6 : 1) * eraFx(state, 'law') * hong;
}

export function calamityGapMult(state) {
  return (tideTag(state) === '分裂耗竭' ? 0.75 : 1) * eraFx(state, 'calGap');
}

export function harvestMin(state, base = 40) {
  if (tideTag(state) === '对外开拓') return 15;
  const era = eraFx(state, 'harvest');
  return era > 0 ? Math.min(base, era) : base;
}

export function travelBlocked(state) {
  return tideTag(state) === '封闭自守';
}

/** 势对劫威的加减（加在三项准备算完之后）。 */
export function tideThreatAdj(state) {
  const t = activeTide(state);
  let adj = (Number(state?.calamity?.overdraw) || 0) + eraFx(state, 'threat');
  if (t) {
    if (t.tag === '分裂耗竭') adj += 0.15;
    if (t.tag === '封闭自守') adj -= 0.2;
    if (t.contra) adj += 0.1;
  }
  return adj;
}

export function daoState(state) {
  if (!state.dao || typeof state.dao !== 'object') state.dao = { traces: {}, marks: [] };
  if (!state.dao.traces || typeof state.dao.traces !== 'object') state.dao.traces = {};
  if (!Array.isArray(state.dao.marks)) state.dao.marks = [];
  return state.dao;
}

export function markCount(state) {
  return Array.isArray(state?.dao?.marks) ? state.dao.marks.length : 0;
}

/** 印记带来的闭关修为倍率。 */
export function markExpMult(state) {
  return 1 + 0.04 * markCount(state);
}

/** 各道法则层数之和（主修圆满了，参别的道也算进展）。 */
function lawProgress(char) {
  return Object.values(char?.laws || {}).reduce((a, v) => a + (Number(v) || 0), 0);
}

function allLawsFull(char) {
  return fullLawCount(char) >= LAWS.length;
}

function exploreCount(state) {
  return Number(state?.counters?.region_explore) || 0;
}

/** 开始一段新的势（站队时调用；先把上一段结算掉）。 */
export function beginTide(state, tag, contra) {
  const lines = settleTide(state);
  const c = state.char;
  const y = worldYear(state);
  state.tide = {
    tag,
    contra: Boolean(contra),
    startYear: y,
    until: y + TIDE_LEN,
    startRealm: c.realm || 0,
    startKills: Number(state.stats?.kills) || 0,
    startGold: Number(state.stats?.goldSpent) || 0,
    startLaw: maxLawLevel(c),
    startLawSum: lawProgress(c),
    startExplore: exploreCount(state),
    harvested: false,
    prepFull: false,
    broke: false,
    settled: false,
  };
  return lines;
}

/** 这一段势的试炼做到没有。 */
export function tideTrialMet(state, t = state.tide, opts = {}) {
  if (!t || t.broke) return false;
  const c = state.char;
  // 没传就按眼下实情算（之前漏传时协作、垄断两项会白送）
  const localVein = Number.isFinite(opts.localVein) ? opts.localVein : regionVein(state, c.regionId);
  const fortify = Number.isFinite(opts.fortify) ? opts.fortify : fortifyCost(c);
  switch (t.tag) {
    case '协作稳态': return localVein >= 80 || Boolean(t.prepFull);
    case '垄断繁盛': return (Number(state.stats?.goldSpent) || 0) - (t.startGold || 0) >= 3 * fortify;
    case '分裂耗竭': return (Number(state.stats?.kills) || 0) - (t.startKills || 0) >= 8;
    case '对外开拓': return Boolean(t.harvested) || exploreCount(state) - (t.startExplore || 0) >= 5;
    case '封闭自守': return lawProgress(c) > (t.startLawSum ?? Infinity) || maxLawLevel(c) > (t.startLaw || 0) || allLawsFull(c);
    default: return false;
  }
}

/** 千年满了、下一次站队或破关时结算道痕；返回要给玩家看的几行字。 */
export function settleTide(state, opts = {}) {
  const t = state.tide;
  if (!t || !t.tag || t.settled) return [];
  t.settled = true;
  if ((t.startRealm || 0) < TIDE_MIN_REALM) return [];
  if (!tideTrialMet(state, t, opts)) return [`【千年之势】「${t.tag}」这一千年的试炼没有做到，没有得到道痕。`];
  const dao = daoState(state);
  if (dao.marks.includes(t.tag)) return [`【千年之势】「${t.tag}」的试炼做成了；这一走向早已成印，只当一场历练。`];
  const gain = t.contra ? 2 : 1;
  dao.traces[t.tag] = (dao.traces[t.tag] || 0) + gain;
  const lines = [`【道痕】「${t.tag}」道痕 +${gain}（${Math.min(MARK_NEED, dao.traces[t.tag])}/${MARK_NEED}）`];
  if (dao.traces[t.tag] >= MARK_NEED && !dao.marks.includes(t.tag)) {
    dao.marks.push(t.tag);
    lines.push(`【大道印记】炼成「${t.tag}」印记！闭关修为 +4%（现有 ${dao.marks.length} 枚${dao.marks.length >= TRANSCEND_MARKS ? '，大罗境可破界超脱' : `，集齐 ${TRANSCEND_MARKS} 枚不同的印记，大罗境可破界超脱`}）`);
  }
  return lines;
}

/** 势到期了没有结算的，到点结算（afterAction 里调）。 */
export function tideDueSettle(state) {
  const t = state.tide;
  return Boolean(t && t.tag && !t.settled && (t.broke || worldYear(state) >= t.until));
}

/** 主界上一行：眼下的势和印记。 */
export function tideStatusLine(state) {
  const t = activeTide(state);
  const dao = state.dao;
  const parts = [];
  const rule = eraRule(state);
  if (rule) parts.push(`纪元天时「${rule.name}」：${rule.gain}；代价：${rule.cost}`);
  if (t) parts.push(`千年之势「${t.tag}」${t.contra ? '（逆势）' : ''}还有 ${Math.max(0, t.until - worldYear(state))} 年 · 试炼：${TIDE_FX[t.tag].trial}`);
  const hongN = Number(state?.e1inv?.count) || 0;
  if (hongN > 0) {
    const lvl = [10, 25, 50].filter((x) => hongN >= x).length;
    parts.push(`人间赴约 ${hongN} 回${lvl ? ` · 红尘历练 ${lvl} 层（法则感悟 +${lvl * 10}%）` : ''}`);
  }
  const marks = dao?.marks || [];
  const traces = Object.entries(dao?.traces || {}).filter(([k, v]) => v > 0 && !marks.includes(k));
  if (marks.length || traces.length) {
    parts.push(`大道印记 ${marks.length}/${TRANSCEND_MARKS}${marks.length ? `（${marks.join('、')}）` : ''}${traces.length ? ` · 道痕 ${traces.map(([k, v]) => `${k} ${v}/${MARK_NEED}`).join('、')}` : ''}`);
  }
  return parts.join('\n');
}
