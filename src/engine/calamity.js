/**
 * v9.9 大劫预告与针对准备（只对 9.8.1 以后新开的一世；老存档仍按旧的随机大劫）。
 *
 * - 结丹以后排期：到期前 60～120 年「劫象初现」，告诉玩家是哪一种劫、怎么准备。
 * - 劫种按玩家自己的状况加权：洞府阵高、法宝好、灵石多 → 血修；当地灵脉薄 → 地脉；丹毒、心魔重 → 心魔。
 * - 每种劫三项准备，做了几项就降几成劫威（最多降六成五，不会白给）。
 * - 到期那一刻不管在做什么（闭关、修炼半年、游历）都会来，躲不掉。
 * 状态存在 state.calamity：{ at, lead, type, foreAt, done:{}, witnessAt, tidesAt }；state.calamityLast 记上一次劫种。
 */
import { calamityGapMult, tideThreatAdj, prepCostMult } from './tides.js';
import { REALMS } from '../data/realms.js';

export const GC_TYPES = {
  blood: {
    event: 'gc_blood_raid',
    name: '血修夺基',
    omen: '洞府外多了几个生面孔，夜里禁制被人轻轻摸过一遍。赤霞遗脉的血修盯上你了。',
    preps: [
      { id: 'fortify', label: '加固洞府禁制', desc: '花一笔灵石把禁制加厚一层', kind: 'pay' },
      { id: 'arms', label: '备一件趁手的本命法宝', desc: '法宝成色上品以上，且祭炼阶数不低于（境界 + 1）', kind: 'auto' },
      { id: 'scout', label: '截杀血修探子', desc: '出去斩了在附近踩点的探子（斗法，耗两年）', kind: 'fight' },
    ],
  },
  vein: {
    event: 'gc_earth_vein',
    name: '地脉暴走',
    omen: '洞府底下的地脉有了异响，石壁一天比一天热。灵脉被吸得太狠，地气要翻身了。',
    preps: [
      { id: 'veinfull', label: '把当地灵脉养回七成五以上', desc: '劫到时你所在之地的灵脉不低于七成五', kind: 'auto' },
      { id: 'anchor', label: '布镇脉阵', desc: '化开两枚地脉灵晶压住地脉', kind: 'item', item: 'dimai_lingjing', qty: 2 },
      { id: 'divert', label: '去别处采一次灵脉分流', desc: '劫象出现后，在任何一地采一次灵脉', kind: 'deed' },
    ],
  },
  heart: {
    event: 'gc_heart_backlash',
    name: '心魔破关',
    omen: '静坐时总听见有人叫你的名字，回头又没有人。心里那些压着的东西要出来了。',
    preps: [
      { id: 'clean', label: '清丹毒、压心魔', desc: '劫到时丹毒低于二十五、心魔低于三十', kind: 'auto' },
      { id: 'calm', label: '静下心来', desc: '劫象出现后，静养一回或十载深度悟道一回', kind: 'deed' },
      { id: 'worldly', label: '了一桩红尘事', desc: '劫象出现后，亲历一件天下大事、在纪元大势里站一次队，或替故人办一件事（赠礼、助其破境、同行探秘、传道、吊唁）', kind: 'deed' },
    ],
  },
};
const PREP_WEIGHT = [0.2, 0.2, 0.25];

export function calamityOn(state) {
  return state?.flags?.__paceV981 === true;
}

function band(r) {
  if (r <= 3) return { gap: [180, 250], lead: 60 };
  if (r <= 6) return { gap: [280, 380], lead: 90 };
  if (r <= 8) return { gap: [360, 480], lead: 90 };
  return { gap: [1200, 1800], lead: 120 };
}

/** 排下一次大劫（年龄按月）。至少给 lead + 25 年，且不早于缓冲期。 */
export function scheduleCalamity(state, rng) {
  const c = state.char;
  const b = band(c.realm || 0);
  const gapYears = Math.round((b.gap[0] + Math.floor(rng.next() * (b.gap[1] - b.gap[0] + 1))) * calamityGapMult(state));
  const minAt = (c.age || 0) + (b.lead + 25) * 12;
  const grace = Number(state.flags?.__calamityGraceAge) || 0;
  state.calamity = { at: Math.max(minAt, grace + b.lead * 12, (c.age || 0) + gapYears * 12), lead: b.lead, type: null, done: {} };
  return state.calamity;
}

function pickType(state, rng, localVein) {
  const c = state.char;
  const w = { blood: 35, vein: 35, heart: 30 };
  // 后期人人洞府高、法宝好，这一条几乎总成立；加得太多就一辈子都是血修
  if ((c.caveLevel || 1) >= 4 || (c.artifactGrade ?? 1) >= 2 || (c.stones || 0) > 2_000_000) w.blood += 15;
  if (localVein < 40) w.vein += 45;
  if ((c.danDu || 0) >= 40 || (c.demon || 0) >= 40) w.heart += 40;
  if (state.calamityLast && w[state.calamityLast]) w[state.calamityLast] *= 0.25;
  const total = w.blood + w.vein + w.heart;
  let r = rng.next() * total;
  for (const k of ['blood', 'vein', 'heart']) { if ((r -= w[k]) < 0) return k; }
  return 'heart';
}

/** 劫象初现：定劫种、记下此刻的「亲历件数」「站队次数」，供「做没做过」判定。 */
export function foreshadow(state, rng, localVein) {
  const cal = state.calamity;
  cal.type = pickType(state, rng, localVein);
  cal.foreAt = state.char.age || 0;
  cal.witnessAt = Object.values(state.history || {}).filter((h) => h?.source === '亲历').length;
  cal.tidesAt = state.counters?.era_tides || 0;
  return cal;
}

/** 劫象出现后做过的事（采灵脉、静养、悟道）由引擎调用记下。 */
export function noteDeed(state, deed) {
  const cal = state.calamity;
  if (!cal?.type) return;
  if (deed === 'vein' && cal.type === 'vein') cal.done.divert = true;
  if ((deed === 'settle' || deed === 'deep') && cal.type === 'heart') cal.done.calm = true;
  if (deed === 'worldly' && cal.type === 'heart') cal.done.worldly = true;
}

/** 三项准备各自是否已完成。 */
export function prepStatus(state, localVein) {
  const cal = state.calamity;
  const c = state.char;
  if (!cal?.type) return [];
  const def = GC_TYPES[cal.type];
  return def.preps.map((p) => {
    let ok = Boolean(cal.done?.[p.id]) || (p.id === 'scout' && Boolean(state.flags?.gcprep_scout));
    if (p.id === 'arms') ok = (c.artifactGrade ?? 1) >= 2 && (c.artifactLevel || 0) >= Math.min(12, (c.realm || 0) + 1);
    if (p.id === 'veinfull') ok = localVein >= 75;
    if (p.id === 'clean') ok = (c.danDu || 0) < 25 && (c.demon || 0) < 30;
    if (p.id === 'worldly') {
      const w = Object.values(state.history || {}).filter((h) => h?.source === '亲历').length;
      ok = ok || w > (cal.witnessAt || 0) || (state.counters?.era_tides || 0) > (cal.tidesAt || 0);
    }
    return { ...p, ok };
  });
}

/** 劫威（1 = 原样，最低 0.35）。 */
export function calamityThreat(state, localVein) {
  const st = prepStatus(state, localVein);
  let t = 1;
  st.forEach((p, i) => { if (p.ok) t -= PREP_WEIGHT[i]; });
  // 千年之势：分裂耗竭 +15%、封闭自守 -20%、逆势 +10%、对外开拓透支采脉每次 +6%
  return Math.max(0.25, Math.min(1.6, Math.max(0.35, t) + tideThreatAdj(state)));
}

/** 加固禁制要多少灵石。 */
export function fortifyCost(char, state = null) {
  return Math.round(600 * Math.pow(2.2, Math.min(12, Number(char?.realm) || 0)) * (state ? prepCostMult(state) : 1));
}

export function threatWord(t) {
  if (t <= 0.4) return '已做足准备';
  if (t <= 0.6) return '准备了大半';
  if (t <= 0.8) return '略有准备';
  return '毫无准备';
}

export function yearsUntil(state) {
  const cal = state.calamity;
  return cal ? Math.max(0, Math.ceil(((cal.at || 0) - (state.char.age || 0)) / 12)) : null;
}

export function realmName(r) { return REALMS[r]?.name || ''; }
