import { eraSwap } from './worldText.js';
import { perceivedRealmNum } from './state.js';
import { cleanHint } from '../data/events/hintClean.js';
import { formatWorldYear } from './eras.js';
/**
 * 千变因果「打脸·装逼·博弈」动态剧本矩阵引擎（v8.2）：
 *
 * 将「场景原型(32) × 相对境界档位(4: 远高/高于/同境/低于) × 气机姿态(3: 敛息/如常/外放)
 * × 网文出身(11) × 金手指(9) × 地域靠山势力(6) × 同门上官查岗 × 势力威慑度
 * × 恩怨簿登门清算 × 二段护短升级(打了小的来老的)」动态编织为逻辑严密的千万级应对分支。
 *
 * 核心铁律（含 v8.1.1 全部防刷与审计约束）：
 * 1. 严守逻辑合理性：低阶挑衅者敢惹高阶主角，必有敛息未散、返璞归真看不透或仗势眼瞎的合理解释；
 *    主角修为低于对手时，硬亮低修为绝不无脑成功，金手指底牌亦有合理失手概率并转入实战；
 *    同门高阶长老遇本门恶少时走「清理门户 · 上官查岗」，绝不出现把自家太上长老当野散修的逻辑冲突。
 * 2. 靠山势力严格贴合当前五域地理（西陲沙盗不出南泽，芦洲黑风寨不出北境）。
 * 3. 防刷约束：每大境界遇事属性总预算 FS_ATTR_BUDGET = 8（含实战胜果）；短时连惹风头递减；
 *    势力震慑进贡每势力一年冷却；每笔恩怨仅可清算一次。
 * 4. 严格遵守宁朝五域专名，零旧世界禁用词。
 */
import { clamp } from './rng.js';
import { REALMS, realmLabel } from '../data/realms.js';
import { REGION_BY_ID } from '../data/regions.js';
import { sectRankName } from '../data/sects.js';
import { ITEM_BY_ID } from '../data/items.js';
import { ORIGIN_BY_ID } from '../data/origins.js';
import { GOLDEN_FINGER_BY_ID } from '../data/golden_fingers.js';
import {
  AURA_STANCES,
  PROVOKER_SURNAMES,
  PROVOKER_GIVENS,
  PROVOKER_TITLES_BY_CATEGORY,
  BACKING_FACTIONS,
  ORIGIN_COUNTERS,
  GF_COUNTERS,
  FACESLAP_SCENARIOS,
} from '../data/faceSlapScenarios.js';
import {
  perceivedRealmLabel,
  monthlyExp,
  advanceMonths,
  addItem,
  gainExp,
  recomputeDerived,
  activeTechniques,
  yearOf,
  isGoldenFingerActive,
  isGoldenFingerAscended,
} from './state.js';

export { AURA_STANCES };

const REL_LABELS = {
  much_higher: '你远高于对方',
  higher: '你高于对方',
  equal: '双方同境',
  lower: '对方高于你',
};

const TIER_REWARD_MULT = {
  much_higher: 0.9,
  higher: 1.15,
  equal: 1.45,
  lower: 2.1,
};

/** 遇事与盛会共享属性额度：每个大境界至多 +8（各项合计），杜绝任何刷属性漏洞。 */
export const FS_ATTR_BUDGET = 8;

export function bumpFaceSlapAttr(game, key, n) {
  const s = game.state;
  const c = s.char;
  if (!n) return 0;
  if (n < 0) { c.attrs[key] = (c.attrs[key] || 0) + n; return n; }
  s.faceSlapAttr = s.faceSlapAttr || {};
  const used = s.faceSlapAttr[c.realm] || 0;
  const give = Math.max(0, Math.min(n, FS_ATTR_BUDGET - used));
  if (give < n && s.faceSlap) {
    s.faceSlap._blockedAttrs = Array.from(new Set([...(s.faceSlap._blockedAttrs || []), key]));
  }
  if (!give) return 0;
  s.faceSlapAttr[c.realm] = used + give;
  c.attrs[key] = (c.attrs[key] || 0) + give;
  return give;
}

export function remainingAttrBudget(state) {
  const used = state?.faceSlapAttr?.[state?.char?.realm || 0] || 0;
  return Math.max(0, FS_ATTR_BUDGET - used);
}

/** 风头：短时间里连着惹事，敢来的多是没油水的小角色，所得递减；每半年消退一档。 */
export function heatOf(state) {
  const h = state.faceSlapHeat;
  if (!h) return 0;
  return Math.max(0, h.v - Math.max(0, (state.char.age - h.at) / 6));
}

/**
 * 场景前提：写到「你家祖田」「当年驱逐你的山门」「你的月例」的场景，主角得真有这段过去、这个身份，
 * 否则就是凭空编造。once：这类旧怨一世只翻一次，不会隔几年就冒出一个新的「当年恶少」。
 */
const HOME_REGIONS = ['qingniu', 'luoxia'];
// 孤儿、魔道遗孤、穿越者没有可争的乡里祖产，皇嗣的家业不是乡下祠堂与祖田
const hasFamily = (c) => !['orphan', 'demon_child', 'royal', 'outsider'].includes(c.originId);
// 庶务堂/外门大比/藏经阁等修仙宗门场景仅限正式修仙宗门（排除官衙、边军、商会、部族、工坊、山寨与自创宗门）
const FORMAL_SECT_IDS = new Set([
  'taixuan', 'danxia', 'zixiao_jian', 'fanyu_chan', 'leiyin_dian',
  'lingyun_dan', 'xinghe_ge', 'yushou_gu', 'jiuyou_gui', 'wuxiang_mo', 'xuemo',
]);
const sectJunior = (c, maxRank) => Boolean(c.sectId && FORMAL_SECT_IDS.has(c.sectId) && (c.sectRank || 0) <= maxRank);
const SCENARIO_GATES = {
  fs_01_broken_betrothal: {
    once: true,
    ok: (c, s) => !s.flags?.['道侣'] && !c.spouseNpcId && s.flags?.['宿敌'] !== 'tuihun' && !['orphan', 'fallen_clan', 'outsider', 'demon_child', 'royal'].includes(c.originId) && (c.realm || 0) <= 2 && yearOf(s) <= 80,
  },
  fs_02_clan_seize_field: { once: true, ok: (c, s) => hasFamily(c) && HOME_REGIONS.includes(c.regionId) && yearOf(s) <= 80 },
  fs_03_birthday_humiliation: { once: true, ok: (c, s) => hasFamily(c) && yearOf(s) <= 80 },
  fs_04_heirloom_extortion: { once: true, ok: (c, s) => !['orphan', 'outsider', 'royal', 'artifact_spirit'].includes(c.originId) && yearOf(s) <= 80 },
  fs_09_spirit_stone_mock: { ok: (c) => (c.realm || 0) <= 1 },
  fs_10_steward_dock_stipend: { ok: (c) => sectJunior(c, 1) },
  fs_11_arena_challenge_trap: { ok: (c) => sectJunior(c, 1) },
  fs_12_scripture_pavilion_block: { ok: (c) => sectJunior(c, 2) },
  fs_29_hometown_ferry_scorn: { once: true, ok: (c, s) => HOME_REGIONS.includes(c.regionId) && yearOf(s) <= 80 },
  fs_30_former_bully_reunion: { once: true, ok: (_c, s) => yearOf(s) <= 80 },
  fs_31_ancestral_hall_reckoning: { once: true, ok: (c, s) => hasFamily(c) && HOME_REGIONS.includes(c.regionId) && yearOf(s) <= 80 },
  fs_32_expelled_sect_return: { once: true, ok: (c) => (c.betrayCount || 0) > 0 || Object.keys(c.sectBlacklist || {}).length > 0 },
};
function scenarioAllowed(state, sc) {
  const gate = SCENARIO_GATES[sc.id];
  if (!gate) return true;
  if (gate.once && (state.faceSlapOnce || []).includes(sc.id)) return false;
  return gate.ok(state.char, state);
}

/** 风波升级（护短长老现身）：有家底撑腰的更爱喊人，看不出深浅的毛头小子多半没人管。 */
function escalateRoll(game, fs, base) {
  // 护短的长辈得看得上你：他的境界够不上别人眼里的你，就不会黑着脸上门
  const c = game.state.char;
  const shown = fs?.revealedInStage1 ? ((c.realm || 0) === 0 ? (c.layer || 0) * 10 : (c.realm || 0) * 100 + 40) : shownScoreOf(c);
  if (fs && realmLabelScore(fs.elderRealm, fs.elderRealmLabel) < shown) return false;
  const adj = fs?.motive === 'backed' ? 0.2 : fs?.motive === 'blind' ? -0.15 : 0;
  return game.rng.chance(clamp(base + adj, 0.05, 0.9));
}

function interp(tpl, vars) {
  if (!tpl) return '';
  let out = String(tpl);
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{${k}}`, String(v ?? ''));
  }
  return out;
}

/** 按当前地域挑选合乎五域地理的靠山势力。 */
function pickBackingForRegion(regionId, rng) {
  const local = BACKING_FACTIONS.filter((b) => Array.isArray(b.homeRegions) && b.homeRegions.includes(regionId));
  if (local.length) return rng.pick(local);
  return rng.pick(BACKING_FACTIONS);
}

/** 势力威慑度读写（打了对方小辈 +1、收拾了护短长老 +2）。 */
export function getFactionDread(state, backingId) {
  return Number(state?.factionDread?.[backingId]) || 0;
}

export function addFactionDread(state, backingId, delta = 1) {
  if (!state || !backingId || !delta) return 0;
  state.factionDread = state.factionDread || {};
  state.factionDread[backingId] = clamp((state.factionDread[backingId] || 0) + delta, 0, 20);
  return state.factionDread[backingId];
}

/** 恩怨簿：记下一笔未报之仇（最多保留 12 笔待清算，避免存档膨胀）。 */
export function recordGrudge(state, fs, reason = '旧日受辱', extra = {}) {
  if (!state || !fs || fs.isGrudge) return null;
  state.grudges = Array.isArray(state.grudges) ? state.grudges : [];
  const unsettled = state.grudges.filter((g) => g.status === 'owe');
  if (unsettled.some((g) => g.provokerName === fs.provokerName && g.backingId === fs.backingId)) return null;
  const sc = FACESLAP_SCENARIOS.find((x) => x.id === fs.scenarioId) || FACESLAP_SCENARIOS[0];
  const entry = {
    id: `gr_${state.turn}_${state.grudges.length}`,
    provokerName: fs.provokerName,
    provokerTitle: fs.provokerTitle,
    provokerRealm: fs.provokerRealm,
    provokerRealmLabel: fs.provokerRealmLabel,
    backingId: fs.backingId,
    scenarioId: fs.scenarioId,
    scenarioTitle: sc.title,
    loc: fs.loc,
    regionId: state.char.regionId || 'qingniu',
    year: yearOf(state),
    atAge: state.char.age,
    playerRealmThen: state.char.realm,
    reason,
    dueYear: extra.dueYear || null,
    status: 'owe',
  };
  state.grudges.push(entry);
  // 保持未清算条目不超过 12 条（优先保留带「三年之约」dueYear 的重要伏笔）
  while (state.grudges.filter((g) => g.status === 'owe').length > 12) {
    let idx = state.grudges.findIndex((g) => g.status === 'owe' && !g.dueYear);
    if (idx < 0) idx = state.grudges.findIndex((g) => g.status === 'owe');
    if (idx >= 0) state.grudges.splice(idx, 1);
    else break;
  }
  return entry;
}

/** 仇人也会老死：按其境界寿元，记仇时大约还剩六成寿数，过了就不在人世了。 */
export function expireGrudges(state) {
  const out = [];
  for (const g of state?.grudges || []) {
    if (g.status !== 'owe') continue;
    const years = ((state.char?.age || 0) - (g.atAge || 0)) / 12;
    const left = (REALMS[g.provokerRealm || 0]?.lifespan || 120) * 0.6;
    if (years > left) {
      g.status = 'expired';
      g.expiredYear = yearOf(state);
      out.push(g);
    }
  }
  return out;
}

export function settleGrudge(state, grudgeId) {
  if (!state || !grudgeId || !Array.isArray(state.grudges)) return null;
  const g = state.grudges.find((x) => x.id === grudgeId && x.status === 'owe');
  if (!g) return null;
  g.status = 'settled';
  g.settledYear = yearOf(state);
  state.counters.revenge_wins = (state.counters.revenge_wins || 0) + 1;
  return g;
}

/** 评估主角在同境界中的底蕴分（0–100）：用于同境气势碾压与越阶疑兵判定。 */
export function foundationScore(state) {
  const c = state.char;
  let score = 15;
  if (c.daoBaseQuality === 'tiandao') score += 22;
  else if (c.daoBaseQuality === 'shang') score += 15;
  else if (c.daoBaseQuality === 'di') score += 9;
  else if (c.daoBaseQuality === 'ren') score += 4;
  if (c.goldenCoreQuality === 'jiuwen') score += 22;
  else if (c.goldenCoreQuality === 'shang') score += 15;
  else if (c.goldenCoreQuality === 'liouwen') score += 9;
  else if (c.goldenCoreQuality === 'sanwen') score += 4;
  const rq = c.realmQualities || {};
  for (let r = 3; r < REALMS.length; r++) {
    const qid = rq[r];
    if (!qid) continue;
    if (['hundun', 'taixu_shen', 'hunyuan_xu', 'wuxia_he', 'wanfa', 'hundun_jie', 'taiyi', 'hunyuan_jin', 'daozun_ty', 'hundun_dl'].includes(qid)) score += 8;
    else if (['zifu', 'faxiang', 'taixu', 'hunyuan', 'jidao', 'jiuxiao', 'jinxian', 'ziwei', 'wuji_ty', 'wanxiang_dl'].includes(qid)) score += 4;
  }
  score += Math.min(20, (c.artifactLevel || 0) * 3);
  score += Math.min(14, (c.attrs.道心 || 0) * 0.25);
  score += Math.min(12, (c.attrs.神识 || 0) * 0.2);
  const topGrade = activeTechniques(c).reduce((m, t) => {
    const g = { 凡: 1, 黄: 2, 玄: 4, 地: 7, 天: 11, 仙: 16 }[t.grade] || 2;
    return Math.max(m, g);
  }, 0);
  score += topGrade;
  if (c.reputation >= 300) score += 8;
  if (c.goldenFingerId && (c.goldenFingerId === 'gf_none' ? isGoldenFingerAscended(state, 'gf_none') : isGoldenFingerActive(state, c.goldenFingerId))) score += 6;
  return clamp(Math.round(score), 0, 100);
}

function formatFaceSlapRealmLabel(realm, stage = 'mid') {
  const r = clamp(realm | 0, 0, REALMS.length - 1);
  if (r === 12) return '大罗极境';
  if (r === 8) return stage === 'low' ? '渡劫一劫' : stage === 'high' ? '渡劫三劫' : '渡劫二劫';
  if (r === 0) return stage === 'low' ? '炼气中期' : stage === 'high' ? '炼气圆满' : '炼气后期';
  return `${REALMS[r].name}${stage === 'low' ? '初期' : stage === 'high' ? '后期' : '中期'}`;
}

/** 计算挑衅者相对主角的境界档位与合理境界值。 */
function rollProvokerTier(char, rng, forceRelTier = null) {
  const stance = char.auraStance || 'normal';
  const r = char.realm || 0;
  const layer = char.layer || 0;

  let weights;
  if (r >= 10) {
    // 金仙/太乙/大罗立于纪元绝巅，坊间绝不随手刷出同阶仙尊当街挑衅
    weights = [
      { id: 'much_higher', w: 100 },
    ];
  } else if (r === 9) {
    // 真仙古今屈指可数，街市酒楼绝不随手刷出同阶真仙小混混
    weights = [
      { id: 'much_higher', w: 74 },
      { id: 'higher', w: 26 },
    ];
  } else if (r === 8) {
    weights = [
      { id: 'much_higher', w: 62 },
      { id: 'higher', w: 30 },
      { id: 'equal', w: 8 },
    ];
  } else if (r === 0) {
    weights = [
      { id: 'much_higher', w: layer >= 4 ? (stance === 'hide' ? 28 : 18) : 8 },
      { id: 'higher', w: layer >= 2 ? 26 : 14 },
      { id: 'equal', w: 42 },
      { id: 'lower', w: stance === 'show' ? 28 : 20 },
    ];
  } else if (stance === 'hide') {
    weights = [
      { id: 'much_higher', w: 40 },
      { id: 'higher', w: 32 },
      { id: 'equal', w: 17 },
      { id: 'lower', w: 11 },
    ];
  } else if (stance === 'show') {
    weights = [
      { id: 'much_higher', w: 14 },
      { id: 'higher', w: 18 },
      { id: 'equal', w: 40 },
      { id: 'lower', w: 28 },
    ];
  } else {
    weights = [
      { id: 'much_higher', w: 24 },
      { id: 'higher', w: 26 },
      { id: 'equal', w: 30 },
      { id: 'lower', w: 20 },
    ];
  }

  const relTier = forceRelTier && (r < REALMS.length - 1 || forceRelTier !== 'lower')
    ? forceRelTier
    : rng.weighted(weights, (x) => x.w).id;

  let provokerRealm = r;
  let provokerRealmLabel = REALMS[r]?.name || '炼气';
  if (relTier === 'much_higher') {
    if (r === 0) {
      provokerRealm = 0;
      provokerRealmLabel = layer >= 5 ? '炼气一层' : '凡俗武夫';
    } else if (r === 1) {
      provokerRealm = 0;
      provokerRealmLabel = '炼气中期';
    } else if (r >= 9) {
      const drop = rng.int(2, Math.min(5, r));
      provokerRealm = Math.min(7, Math.max(2, r - drop));
      provokerRealmLabel = formatFaceSlapRealmLabel(provokerRealm, 'low');
    } else {
      const drop = rng.int(2, Math.min(4, r));
      provokerRealm = Math.max(0, r - drop);
      provokerRealmLabel = formatFaceSlapRealmLabel(provokerRealm, provokerRealm === 0 ? 'mid' : 'low');
    }
  } else if (relTier === 'higher') {
    if (r === 0) {
      provokerRealm = 0;
      // 炼气一层往下没有更低的炼气层，对手只能是凡俗武夫；否则比你低一到两层
      provokerRealmLabel = layer === 0 ? '凡俗武夫' : `炼气${REALMS[0].layerNames[Math.max(0, layer - (layer >= 3 ? 2 : 1))]}`;
    } else {
      provokerRealm = r - 1;
      provokerRealmLabel = formatFaceSlapRealmLabel(provokerRealm, 'high');
    }
  } else if (relTier === 'equal') {
    provokerRealm = r;
    provokerRealmLabel = r === 0
      ? `炼气${REALMS[0].layerNames[clamp(layer, 0, 8)]}`
      : r >= 9
        ? `同阶${REALMS[r].name}`
        : formatFaceSlapRealmLabel(r, 'mid');
  } else if (r === 0 && layer <= 5) {
    // 炼气前中期「比你强」的多是同在炼气、高你几层的人；筑基修士犯不着跟炼气小辈抢东西
    provokerRealm = 0;
    provokerRealmLabel = `炼气${REALMS[0].layerNames[Math.min(8, layer + 3)]}`;
  } else {
    provokerRealm = Math.min(REALMS.length - 1, r + 1);
    provokerRealmLabel = formatFaceSlapRealmLabel(provokerRealm, 'low');
  }

  return { relTier, provokerRealm, provokerRealmLabel };
}

/** 从「炼气三层」「炼气后期」这类写法里读出炼气第几层（0 起）；读不出返回 null。 */
function lianqiLayerOf(label) {
  if (typeof label !== 'string' || !label.startsWith('炼气')) return null;
  const rest = label.slice(2);
  const i = REALMS[0].layerNames.indexOf(rest);
  if (i >= 0) return i;
  return { 初期: 1, 中期: 4, 后期: 6, 圆满: 8 }[rest] ?? null;
}

/** 把「炼气三层」「元婴初期」「渡劫二劫」这类写法折成可比的分数（境界 ×100 + 小境）。 */
function realmLabelScore(realm, label) {
  if (label === '凡俗武夫') return -50;
  const r = realm | 0;
  if (r === 0 || String(label || '').startsWith('炼气')) return (lianqiLayerOf(label) ?? 4) * 10;
  const t = String(label || '');
  const sub = /初期|一劫/.test(t) ? 10 : /后期|三劫/.test(t) ? 60 : /圆满/.test(t) ? 90 : 40;
  return r * 100 + sub;
}

/** 别人眼里的你（藏修为时按外显境界）。 */
function shownScoreOf(char) {
  if ((char.auraStance || 'normal') === 'hide') return realmLabelScore(perceivedRealmNum(char), perceivedRealmLabel(char));
  const r = char.realm || 0;
  return r === 0 ? (char.layer || 0) * 10 : r * 100 + 40;
}

/** 比较主角与任意目标境界的相对档位（炼气期兼顾层数差）。 */
export function compareRealmTier(char, targetRealm, targetLabel = null) {
  const diff = (char.realm || 0) - targetRealm;
  if (diff >= 2) return 'much_higher';
  if (diff === 1) return 'higher';
  if (diff === 0) {
    if (targetRealm === 0 && targetLabel) {
      if (targetLabel === '凡俗武夫') return 'much_higher';
      const oppL = lianqiLayerOf(targetLabel);
      if (oppL != null) {
        const lGap = (char.layer || 0) - oppL;
        if (lGap >= 4) return 'higher';
        if (lGap <= -3) return 'lower';
      }
    }
    return 'equal';
  }
  return 'lower';
}

/** 主动或狭路相逢发起「恩怨簿 · 登门清算」重逢遭遇。 */
export function startGrudgeRevenge(game, grudgeId, { returnTo = 'grudgeBook', note = null } = {}) {
  const s = game.state;
  const c = s.char;
  expireGrudges(s);
  const g = (s.grudges || []).find((x) => x.id === grudgeId && x.status === 'owe');
  if (!g) return null;
  const backing = BACKING_FACTIONS.find((b) => b.id === g.backingId) || BACKING_FACTIONS[0];
  const sc = FACESLAP_SCENARIOS.find((x) => x.id === g.scenarioId) || FACESLAP_SCENARIOS[0];
  const relTier = compareRealmTier(c, g.provokerRealm, g.provokerRealmLabel);
  const elderRealm = Math.min(REALMS.length - 1, g.provokerRealm + 1);
  const elderRealmLabel = formatFaceSlapRealmLabel(elderRealm, 'mid');

  s.faceSlap = {
    scenarioId: sc.id,
    stage: 'junior',
    context: 'revenge',
    returnTo,
    isGrudge: true,
    grudgeId: g.id,
    grudgeYear: g.year,
    grudgeReason: g.reason,
    loc: g.loc,
    provokerName: g.provokerName,
    provokerTitle: g.provokerTitle,
    provokerRealm: g.provokerRealm,
    provokerRealmLabel: g.provokerRealmLabel,
    relTier,
    stance: c.auraStance || 'normal',
    seenRealm: perceivedRealmLabel(c),
    backingId: backing.id,
    elderRealm,
    elderRealmLabel,
    elderRelTier: compareRealmTier(c, elderRealm),
    raisedStakes: true,
    evidenceHeld: true,
    note: Array.isArray(note) && note.length ? note.filter(Boolean) : null,
  };
  s.scene = { id: 'faceSlap', result: null };
  s.stats.events++;
  s.stats.encounters = (s.stats.encounters || 0) + 1;
  game.pushLog(`恩怨清算 · 重逢${g.provokerName}`);
  return s.faceSlap;
}

/** 构造「恩怨簿」子界面节点：可查看所有未报旧怨并主动登门算账，亦可查阅六大靠山威慑度。 */
export function buildGrudgeBookNode(game) {
  const s = game.state;
  const c = s.char;
  expireGrudges(s);
  const pending = (s.grudges || []).filter((g) => g.status === 'owe');
  const settled = (s.grudges || []).filter((g) => g.status === 'settled');
  const expired = (s.grudges || []).filter((g) => g.status === 'expired');
  const dreadList = BACKING_FACTIONS
    .map((b) => ({ b, d: getFactionDread(s, b.id) }))
    .filter((x) => x.d > 0)
    .map(({ b, d }) => `${b.name}：${d >= 4 ? `闻风丧胆(${d})` : d >= 2 ? `颇为忌惮(${d})` : `略有耳闻(${d})`}`);

  const yrNow = yearOf(s);
  const choices = pending.map((g) => {
    const tier = compareRealmTier(c, g.provokerRealm, g.provokerRealmLabel);
    const backing = BACKING_FACTIONS.find((b) => b.id === g.backingId);
    const dueTag = g.dueYear
      ? (yrNow >= g.dueYear ? '【三年之约已到期！】' : `（距三年之约尚余 ${g.dueYear - yrNow} 年）`)
      : '';
    return {
      id: `revenge_${g.id}`,
      label: `登门清算 · ${g.provokerName}（${g.provokerRealmLabel} · ${REL_LABELS[tier]}）${dueTag}`,
      hint: `${formatWorldYear(g.year, true)}于${g.loc}（${g.reason || backing?.name || '旧怨'}）· 一月 · 一了百了`,
      action: 'grudgeRevenge',
      params: { grudgeId: g.id },
      effect: (g.dueYear && yrNow >= g.dueYear) || tier === 'much_higher' || tier === 'higher' ? 'primary' : '',
    };
  });
  choices.push({ id: 'back_city', label: '合上恩怨簿', hint: '返回市集坊间', action: 'openCity' });

  const bodyLines = [
    pending.length
      ? `簿上尚有 ${pending.length} 笔未报之账。当年修为未足暂且忍下，如今随时可登门清算（每笔旧账仅可清算一次）。`
      : '眼下恩怨簿干干净净，尚无未了之仇。若日后遇事暂避或一时失手，皆会记入此簿，留待来日翻盘。',
    settled.length ? `已了结旧怨：${settled.length} 笔。` : '',
    expired.length ? `仇家已寿终、无从清算：${expired.slice(-3).map((g) => g.provokerName).join('、')}${expired.length > 3 ? ` 等 ${expired.length} 人` : ''}。` : '',
    dreadList.length ? `\n【五域靠山威慑】\n${dreadList.join('　·　')}` : '\n【五域靠山威慑】各地门阀与恶霸尚未尝过你的厉害。',
  ].filter(Boolean);

  return {
    id: 'grudgeBook',
    title: '恩怨簿',
    text: bodyLines.join('\n'),
    choices,
    subhub: true,
  };
}

/** 动态生成一场网文打脸/装逼遭遇，写入 state.faceSlap 并打开 faceSlap 场景。 */
export function startFaceSlapEncounter(game, {
  context = 'explore',
  returnTo = 'hub',
  forceRelTier = null,
  forceScenarioId = null,
  note = null,
} = {}) {
  const s = game.state;
  const c = s.char;
  const rng = game.rng;
  const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;

  // 若无指定场景/档位，在当地有超过 1 年的未报旧怨且你如今不弱于对方时，18% 概率自然触发「狭路相逢」（带三年之约者须届期方遇）
  if (!forceRelTier && !forceScenarioId && Array.isArray(s.grudges)) {
    expireGrudges(s);
    const yrNow = yearOf(s);
    const due = s.grudges.filter((g) => g.status === 'owe' && g.regionId === region.id && c.age - (g.atAge || 0) >= 12 && c.realm >= g.provokerRealm && (!g.dueYear || yrNow >= g.dueYear));
    if (due.length && rng.chance(0.18)) {
      const pickedG = rng.pick(due);
      return startGrudgeRevenge(game, pickedG.id, { returnTo, note });
    }
  }

  let scenario = forceScenarioId ? FACESLAP_SCENARIOS.find((x) => x.id === forceScenarioId) : null;
  if (!scenario) {
    const recent = s.faceSlapRecent || [];
    let pool = FACESLAP_SCENARIOS.filter((sc) => {
      if (sc.minRealm != null && c.realm < sc.minRealm) return false;
      if (sc.maxRealm != null && c.realm > sc.maxRealm) return false;
      if (sc.regions && !sc.regions.includes(region.id)) return false;
      if (sc.contexts && !sc.contexts.includes(context)) return false;
      return scenarioAllowed(s, sc);
    });
    if (!pool.length) {
      pool = FACESLAP_SCENARIOS.filter((sc) => (sc.minRealm ?? 0) <= c.realm && c.realm <= (sc.maxRealm ?? (REALMS.length - 1)) && scenarioAllowed(s, sc));
    }
    if (!pool.length) pool = FACESLAP_SCENARIOS.filter((sc) => !SCENARIO_GATES[sc.id]);
    const fresh = pool.filter((sc) => !recent.includes(sc.id));
    scenario = rng.pick(fresh.length ? fresh : pool);
  }
  s.faceSlapRecent = [scenario.id, ...(s.faceSlapRecent || []).filter((id) => id !== scenario.id)].slice(0, 12);
  if (SCENARIO_GATES[scenario.id]?.once) s.faceSlapOnce = [...new Set([...(s.faceSlapOnce || []), scenario.id])];
  s.faceSlapHeat = { v: heatOf(s) + 1, at: c.age };

  const { relTier, provokerRealm, provokerRealmLabel } = rollProvokerTier(c, rng, forceRelTier);
  const backing = pickBackingForRegion(region.id, rng);
  const titlePool = PROVOKER_TITLES_BY_CATEGORY[scenario.category] || ['狂妄修士'];
  const provokerTitle = rng.pick(titlePool);
  const provokerName = rng.pick(PROVOKER_SURNAMES) + rng.pick(PROVOKER_GIVENS);
  const landmark = region.landmarks?.length ? rng.pick(region.landmarks) : region.name;
  const loc = `${region.name}·${landmark}`;
  const seenRealm = perceivedRealmLabel(c);
  const stance = c.auraStance || 'normal';

  const elderCap = ['heifeng_band', 'linhe_guild'].includes(backing.id)
    ? Math.min(4, provokerRealm + 1)
    : (provokerRealm >= 9 ? Math.min(REALMS.length - 1, provokerRealm + 1) : Math.min(8, provokerRealm + 1));
  const elderRealm = Math.max(provokerRealm, elderCap);
  const elderRealmLabel = formatFaceSlapRealmLabel(elderRealm, 'mid');
  // 没敛息却被修为更低的人挑衅，必须有个说得通的缘由：要么境界差太远看不出深浅，要么家底厚有恃无恐
  let motive = null;
  // 藏了修为、可别人看到的境界仍高过挑衅者：照样得有个说得通的缘由，不能张口叫「小娃娃」
  const shownRealm = stance === 'hide' ? perceivedRealmNum(c) : (c.realm || 0);
  const shownScore = shownScoreOf(c);
  const provScore = realmLabelScore(provokerRealm, provokerRealmLabel);
  if ((relTier === 'much_higher' || relTier === 'higher') && (stance !== 'hide' || provScore <= shownScore)) {
    const gap = shownRealm - provokerRealm;
    motive = gap >= 2 && rng.chance(provokerRealm === 0 ? 0.7 : 0.5) ? 'blind' : 'backed';
  }

  s.faceSlap = {
    scenarioId: scenario.id,
    motive,
    stage: 'junior',
    context,
    returnTo,
    isGrudge: false,
    grudgeId: null,
    loc,
    provokerName,
    provokerTitle,
    provokerRealm,
    provokerRealmLabel,
    relTier,
    stance,
    seenRealm,
    shownScore,
    provScore,
    backingId: backing.id,
    elderRealm,
    elderRealmLabel,
    elderRelTier: compareRealmTier(c, elderRealm),
    raisedStakes: false,
    evidenceHeld: false,
    note: Array.isArray(note) && note.length ? note.filter(Boolean) : null,
  };
  s.scene = { id: 'faceSlap', result: null };
  s.stats.events++;
  s.stats.encounters = (s.stats.encounters || 0) + 1;
  game.pushLog(`遇事 · ${scenario.title}`);
  return s.faceSlap;
}

function templateVars(game, fs) {
  const s = game.state;
  const c = s.char;
  const sc = FACESLAP_SCENARIOS.find((x) => x.id === fs.scenarioId) || FACESLAP_SCENARIOS[0];
  const backing = BACKING_FACTIONS.find((b) => b.id === fs.backingId) || BACKING_FACTIONS[0];
  return {
    name: c.name,
    realm: realmLabel(c),
    seenRealm: fs.seenRealm || perceivedRealmLabel(c),
    loc: fs.loc,
    provoker: fs.provokerName,
    provokerTitle: fs.provokerTitle,
    provokerRealm: fs.provokerRealmLabel,
    backing: backing.name,
    elderTitle: backing.elderTitle,
    elderRealm: fs.elderRealmLabel,
    crowd: sc.crowd,
    stakes: sc.stakes,
    fiance: c.gender === '女' ? '公子' : '小姐',
    sect: game.currentSectName(),
    rank: c.sectId ? (c.sectId === 'player_sect' ? '开山祖师' : sectRankName(c.sectId, c.sectRank || 0, c.gender)) : '散修',
  };
}

function rewardScale(game, fs, extraMult = 1) {
  const c = game.state.char;
  const pm = REALMS[c.realm]?.powerMult || 1;
  const tierMult = TIER_REWARD_MULT[fs.stage === 'elder' ? fs.elderRelTier : fs.relTier] || 1;
  const heatMult = fs.isGrudge ? 1.15 : Math.max(0.3, 1 - 0.14 * heatOf(game.state));
  const stakeMult = (fs.raisedStakes ? 1.45 : 1) * (fs.stage === 'elder' ? 1.55 : 1) * extraMult * heatMult;
  return {
    stones: Math.round((85 + c.realm * 50) * Math.pow(pm, 0.5) * tierMult * stakeMult),
    exp: Math.round(monthlyExp(game.state) * (1.1 + c.realm * 0.12) * tierMult * stakeMult),
    rep: Math.round((16 + c.realm * 8) * tierMult * stakeMult),
  };
}

function hasIdentityClout(state) {
  const c = state.char;
  return Boolean(c.playerSectName || (c.sectId && c.sectId !== 'sanxiu' && (c.sectRank || 0) >= 2) || c.reputation >= 200 || (c.titles || []).length >= 2);
}

/** 检测主角是否就是对方所倚仗靠山的本门上官（消除自家门下把太上长老当野散修的逻辑冲突）。 */
function isSameSectBoss(state, backing) {
  const c = state.char;
  return Boolean(backing?.sectId && c.sectId === backing.sectId && (c.sectRank || 0) >= 2);
}

function identityCloutLabel(game) {
  const c = game.state.char;
  if (c.playerSectName) return `${c.playerSectName}开山祖师`;
  if (c.sectId && c.sectId !== 'sanxiu' && (c.sectRank || 0) >= 2) {
    return `${game.currentSectName()}·${sectRankName(c.sectId, c.sectRank, c.gender)}`;
  }
  return c.titles?.[c.titles.length - 1] || '名震五域之辈';
}

/** 构造动态遇事节点（包含阶段一挑衅者、旧怨清算 & 阶段二护短长老）。 */
// 遇事选项的提示同样只写做法与考验，不写结果
export function buildFaceSlapNode(game) {
  const node = buildFaceSlapNodeRaw(game);
  const st = game.state;
  if (node) { node.text = eraSwap(st, node.text); node.title = eraSwap(st, node.title); }
  if (node?.choices) for (const ch of node.choices) {
    if (typeof ch.hint === 'string') ch.hint = eraSwap(st, cleanHint(ch.hint));
    ch.label = eraSwap(st, ch.label);
  }
  return node;
}

function buildFaceSlapNodeRaw(game) {
  const s = game.state;
  const c = s.char;
  const fs = s.faceSlap;
  if (!fs) return null;
  const sc = FACESLAP_SCENARIOS.find((x) => x.id === fs.scenarioId) || FACESLAP_SCENARIOS[0];
  const backing = BACKING_FACTIONS.find((b) => b.id === fs.backingId) || BACKING_FACTIONS[0];
  const vars = templateVars(game, fs);
  const origin = ORIGIN_BY_ID[c.originId];
  const gfActive = c.goldenFingerId ? isGoldenFingerActive(s, c.goldenFingerId) : false;
  const gf = gfActive ? GOLDEN_FINGER_BY_ID[c.goldenFingerId] : null;
  const originCounter = ORIGIN_COUNTERS[c.originId];
  const gfCounter = gfActive ? GF_COUNTERS[c.goldenFingerId] : null;
  const sameBoss = isSameSectBoss(s, backing);
  const dread = getFactionDread(s, backing.id);
  const isHide = (c.auraStance || 'normal') === 'hide' && !fs.revealedInStage1 && fs.seenRealm !== realmLabel(c);

  // —— 阶段二：打了小的，老的护短出场 ——
  if (fs.stage === 'elder') {
    const eTier = compareRealmTier(c, fs.elderRealm);
    fs.elderRelTier = eTier;
    const stanceName = AURA_STANCES[c.auraStance || 'normal']?.name || '如实显露';
    const intro = interp(backing.escalateIntro, vars);
    const dreadHint = dread >= 3 ? `\n\n人群里已有门客认出你的眉眼，贴在${backing.elderTitle}耳边急声低语，那老者的眉头当即皱成一团。` : '';
    const bossHint = sameBoss ? `\n\n偏巧你本就是「${vars.sect}」的【${vars.rank}】，这位${backing.elderTitle}见了你也得行礼。` : '';
    const body = `${intro}\n\n来者修为约在【${fs.elderRealmLabel}】（${REL_LABELS[eTier]}）。${isHide ? `你藏着修为，别人看你只有${fs.seenRealm}。` : fs.revealedInStage1 ? `你方才已放出修为，他看得出你是${realmLabel(c)}。` : `你没有藏修为，他看得出你是${realmLabel(c)}。`}${fs.evidenceHeld ? '\n\n方才那小辈自曝的把柄，早已被众人听了个一清二楚。' : ''}${dreadHint}${bossHint}`;

    const choices = [];
    if (sameBoss) {
      choices.push({
        id: 'fs_elder_boss',
        label: `亮出「${vars.sect}·${vars.rank}」的身份，当场训斥他`,
        hint: '本门上官当面 · 护短长老反手拿人谢罪',
        action: 'faceSlapResolve',
        params: { tactic: 'elder_boss' },
      });
    }
    choices.push({
      id: 'fs_elder_show',
      label: isHide
        ? (eTier === 'much_higher' || eTier === 'higher'
          ? `不再藏了，放出${realmLabel(c)}的修为压住他`
          : `不再藏了，放出${realmLabel(c)}的修为和他对峙`)
        : (eTier === 'much_higher' || eTier === 'higher'
          ? `放出${realmLabel(c)}的修为压住他`
          : `放出${realmLabel(c)}的修为，寸步不让`),
      hint: eTier === 'much_higher'
        ? '绝对压制 · 来者看清你的境界当场变色'
        : eTier === 'higher'
          ? '境界压制 · 震慑护短长老赔罪'
          : eTier === 'equal'
            ? '同境拼底蕴 · 根基够厚则直压其势'
            : `对方高你${fs.elderRealm - (c.realm || 0) >= 2 ? '数' : '一'}境 · 硬亮修为未必压得住，小心翻脸`,
      action: 'faceSlapResolve',
      params: { tactic: 'elder_show' },
    });
    if (fs.evidenceHeld || c.attrs.悟性 >= 14) {
      choices.push({
        id: 'fs_elder_expose',
        label: fs.evidenceHeld ? '当众说出刚才套到的把柄' : '当众揭他门里的丑事，逼他收手',
        hint: fs.evidenceHeld ? '证据确凿 · 靠山反而不敢护短' : '悟性/名望博弈 · 逼对方息事宁人',
        action: 'faceSlapResolve',
        params: { tactic: 'elder_expose' },
      });
    }
    if (gfCounter) {
      choices.push({
        id: 'fs_elder_gf',
        label: `【${gf?.name || '金手指'}】${gfCounter.label}`,
        hint: eTier === 'lower' ? `以底牌应对${backing.elderTitle} · 有风险` : `亮出底牌应对${backing.elderTitle}`,
        action: 'faceSlapResolve',
        params: { tactic: 'elder_gf' },
      });
    }
    if (hasIdentityClout(s) && !sameBoss) {
      choices.push({
        id: 'fs_elder_clout',
        label: `亮出「${c.playerSectName ? `${c.playerSectName}祖师` : (c.sectId && c.sectId !== 'sanxiu' ? `${game.currentSectName()}·${sectRankName(c.sectId, c.sectRank || 0, c.gender)}` : c.titles[c.titles.length - 1] || '五域威名')}」的身份压他`,
        hint: '以势压势 · 让对方掂量分量',
        action: 'faceSlapResolve',
        params: { tactic: 'elder_clout' },
      });
    }
    choices.push(
      {
        id: 'fs_elder_fight',
        label: '与这位长辈动手',
        hint: eTier === 'lower' ? '越阶斗法 · 有风险' : '斗法',
        action: 'faceSlapResolve',
        params: { tactic: 'elder_fight' },
      },
      {
        id: 'fs_elder_leave',
        label: '见好就收，拱手离开',
        hint: '保全已得之利，不与老辈死磕',
        action: 'faceSlapResolve',
        params: { tactic: 'elder_leave' },
      },
    );
    return {
      id: 'faceSlap',
      title: `${backing.elderTitle}现身`,
      text: body,
      choices,
    };
  }

  // —— 阶段一：初遇挑衅 / 恩怨清算重逢 ——
  const rTier = fs.relTier;
  const isHiddenTrick = fs.stance === 'hide' && fs.seenRealm !== realmLabel(c) && (rTier === 'much_higher' || rTier === 'higher') && !fs.motive;
  const provokeKey = isHiddenTrick
    ? 'hidden'
    : (rTier === 'much_higher' || rTier === 'higher')
      ? 'blind'
      : rTier === 'equal'
        ? (fs.stance === 'hide' && Number.isFinite(fs.provScore) && fs.provScore > fs.shownScore ? 'bully' : 'peer')
        : 'bully';

  let setupText;
  let provokeText;
  if (fs.isGrudge) {
    setupText = `冤家路窄。你在${fs.loc}迎面撞见了${formatWorldYear(fs.grudgeYear, true)}曾让你吃瘪的${fs.provokerTitle}「${fs.provokerName}」。他如今修为仍在【${fs.provokerRealmLabel}】，而你已是【${realmLabel(c)}】（${REL_LABELS[rTier]}）。`;
    const wasBeaten = /斗法吃瘪|旧日受辱/.test(String(fs.grudgeReason || ''));
    const hiding = (c.auraStance || 'normal') === 'hide';
    provokeText = rTier === 'much_higher' || rTier === 'higher'
      ? (hiding
        ? `「是你？」${fs.provokerName}先是一愣，上下打量你几眼，看不透你如今的底细，脸上的神色变了几变，没敢先开口。`
        : `「是你？」${fs.provokerName}先是一愣，随即察觉你周身深不可测的气机，手中茶盏脱手摔碎，嘴唇发颤退了半步。`)
      : rTier === 'equal'
        ? `「又是你。」${fs.provokerName}拦在街心，打量着你，「当年那笔账还没算完，今日正好。」`
        : wasBeaten
          ? `「哟，这不是当年那个手下败将么？」${fs.provokerName}抱臂拦在街心，斜睨着你，「怎么，今日还想再讨一顿打？」`
          : `「哟，这不是当年躲着我走的那位么？」${fs.provokerName}抱臂拦在街心，斜睨着你，「今日可别再跑了。」`;
  } else {
    setupText = interp(sc.setup, vars);
    provokeText = interp(sc.provokeLine[provokeKey], vars);
  }

  let stanceNote;
  if (fs.stance === 'hide') {
    if (rTier === 'lower') {
      stanceNote = isGoldenFingerActive(s, 'gf_stealth')
        ? `对方修为约在【${fs.provokerRealmLabel}】（高于你），凭「龟息藏锋诀」却瞒过了他大半神识，只当你是【${fs.seenRealm}】的寻常散修。`
        : `你虽然藏起了修为，但对方【${fs.provokerRealmLabel}】高你一筹，一眼便看穿了你的底细。`;
    } else if (fs.motive === 'blind') {
      stanceNote = `你藏起了修为，外人看你只有【${fs.seenRealm}】。可对方修为不过【${fs.provokerRealmLabel}】，连这点都看不明白，只当你是寻常过路人。`;
    } else if (fs.motive === 'backed') {
      stanceNote = `你藏起了修为，外人看你只有【${fs.seenRealm}】。对方修为不过【${fs.provokerRealmLabel}】，看得出你不好惹，却仗着「${backing.name}」家大业大，笃定没人敢动他。`;
    } else {
      stanceNote = `你藏起了修为，外人看你只有【${fs.seenRealm}】。对方真实修为约在【${fs.provokerRealmLabel}】（${REL_LABELS[rTier]}）。`;
    }
  } else if (fs.motive === 'blind') {
    stanceNote = fs.stance === 'show'
      ? `你虽然放出了威压，可对方修为不过【${fs.provokerRealmLabel}】，相差太远，反倒感应不出深浅，只当你是个故作姿态的过路人。`
      : `对方修为不过【${fs.provokerRealmLabel}】，与你差得太远，压根看不出你的深浅，只当是寻常过路人。`;
  } else if (fs.motive === 'backed') {
    stanceNote = `对方修为约在【${fs.provokerRealmLabel}】（${REL_LABELS[rTier]}），${fs.stance === 'show' ? '被你的威压逼得面色发白' : '看得出你修为不浅'}，却仗着「${backing.name}」家大业大，腰间还悬着长辈所赐护身玉符，笃定没人敢动他。`;
  } else if (fs.stance === 'show') {
    stanceNote = `你放出了威压，修为毫无遮掩。对方修为约在【${fs.provokerRealmLabel}】（${REL_LABELS[rTier]}），仍仗着「${backing.name}」的势头挑衅。`;
  } else {
    stanceNote = `对方修为约在【${fs.provokerRealmLabel}】（${REL_LABELS[rTier]}），背后牵着「${backing.name}」的招牌。`;
  }

  const dreadText = dread >= 4
    ? (isHide
      ? `\n\n你早已打得「${backing.name}」闻风丧胆，只是此刻敛息改了气机，这蠢材压根没认出眼前便是自家谈之色变的狠角色。`
      : `\n\n话音未落，旁侧随从一把扯住${fs.provokerName}衣袖，声音发抖：「少爷快住口，这人看着像把咱们靠山收拾惨了的${c.name}！」`)
    : dread >= 2
      ? `\n\n「${backing.name}」近来已被你教训过几回，对方身旁有眼尖门客觉得你面熟，神色有些发虚。`
      : '';

  const choices = [];

  // 特殊分支 A：同门上官清理门户（零逻辑冲突！）
  if (sameBoss) {
    choices.push({
      id: 'fs_boss',
      label: `亮出「${vars.sect}·${vars.rank}」的身份，当场拿下他`,
      hint: '这蠢材竟拿你自家门户的招牌来压你 · 当场拿人问责',
      action: 'faceSlapResolve',
      params: { tactic: 'same_boss' },
    });
  }

  // 特殊分支 B：威慑满级不战而屈（有 1 年冷却防刷）
  const canDreadTribute = dread >= 4 && !fs.isGrudge && c.age >= (s.factionTributeAt?.[backing.id] || 0);
  if (canDreadTribute) {
    choices.push({
      id: 'fs_dread',
      label: isHide ? `报出自己的名字「${c.name}」` : `反问一句：「连${backing.name}长老见我都得让路，你算什么？」`,
      hint: `「${backing.name}」对你已闻风丧胆（威慑 ${dread}）· 不战而屈`,
      action: 'faceSlapResolve',
      params: { tactic: 'dread_name' },
    });
  }

  choices.push(
    {
      id: 'fs_lowkey',
      label: rTier === 'much_higher' || rTier === 'higher'
        ? (isHide ? '继续装弱，引他把赌注加大，再亮出真本事' : '故意示弱，引他把赌注加大，再亮出真本事')
        : '先示弱，套他的话，找他的把柄',
      hint: rTier === 'much_higher' || rTier === 'higher'
        ? '扮猪吃虎 · 先忍一手'
        : '隐匿锋芒 · 智谋检定，避实击虚',
      action: 'faceSlapResolve',
      params: { tactic: 'lowkey' },
    },
    {
      id: 'fs_show',
      label: rTier === 'much_higher'
        ? `${isHide ? '不再藏了，' : ''}放出${realmLabel(c)}的修为，吓退他`
        : rTier === 'higher'
          ? `${isHide ? '不再藏了，' : ''}放出${realmLabel(c)}的修为，压他认错`
          : rTier === 'equal'
            ? '和他比修为根基，正面压住他'
            : `顶着他的威压，亮出${realmLabel(c)}的修为不退让`,
      hint: rTier === 'much_higher'
        ? '降维震慑 · 无需出手'
        : rTier === 'higher'
          ? `${(c.realm || 0) === 0 ? '修为压他一头' : '高一境压制'} · 直接震退对方赔礼`
          : rTier === 'equal'
            ? `同境拼根基（当前底蕴 ${foundationScore(s)}）· 够厚则气势直压`
            : '修为低于对方 · 硬亮境界极易激怒对方开打，除非底蕴惊人',
      action: 'faceSlapResolve',
      params: { tactic: 'show' },
    },
  );

  if (originCounter) {
    choices.push({
      id: 'fs_origin',
      label: `【${origin?.trope || origin?.name || '出身'}】${originCounter.label}`,
      hint: originCounter.hint,
      action: 'faceSlapResolve',
      params: { tactic: 'origin' },
    });
  }

  if (gfCounter) {
    choices.push({
      id: 'fs_gf',
      label: `【${gf?.name || '机缘'}】${gfCounter.label}`,
      hint: rTier === 'lower' ? `${gfCounter.hint} · 有风险` : gfCounter.hint,
      action: 'faceSlapResolve',
      params: { tactic: 'gf' },
    });
  }

  if (hasIdentityClout(s) && !sameBoss) {
    const idLabel = identityCloutLabel(game);
    choices.push({
      id: 'fs_clout',
      label: `亮出「${idLabel}」的身份压他`,
      hint: '以门户威望与爵位反压对方靠山',
      action: 'faceSlapResolve',
      params: { tactic: 'clout' },
    });
  }

  choices.push(
    {
      id: 'fs_fight',
      label: rTier === 'much_higher' ? '不多说，随手一招打发他' : rTier === 'lower' ? '不服就打' : '不多说，动手',
      hint: rTier === 'lower' ? '越阶斗法 · 有风险' : '斗法',
      action: 'faceSlapResolve',
      params: { tactic: 'fight' },
    },
    {
      id: 'fs_walk',
      label: rTier === 'much_higher' || rTier === 'higher'
        ? (fs.isGrudge ? '一笑置之，旧怨就此了结' : '笑笑走开，不和他计较')
        : (fs.isGrudge ? '暂且退开，改日再来清算' : '先忍下，把他记进恩怨簿，日后再算账'),
      hint: rTier === 'much_higher' || rTier === 'higher'
        ? (fs.isGrudge ? '不动干戈 · 稳固道心并了结此笔旧怨' : '不动干戈 · 稳固道心')
        : (fs.isGrudge ? '暂避锋芒，恩怨簿上此账仍留着' : '记下此人姓名与靠山，来日破境登门清算'),
      action: 'faceSlapResolve',
      params: { tactic: 'walk' },
    },
  );

  const heatNote = !fs.isGrudge && heatOf(s) >= 3 ? '\n\n（你近来接连惹事，坊间已认得你，敢凑上来的多是没什么油水的小角色。）' : '';
  const noteText = fs.note ? `${fs.note.join('\n')}\n\n` : '';
  return {
    id: 'faceSlap',
    title: fs.isGrudge ? `冤家路窄` : sc.title,
    text: `${noteText}${setupText}\n\n${provokeText}\n\n${stanceNote}${dreadText}${heatNote}`,
    choices,
  };
}

function finalizeFaceSlap(game, { text, lines = [], fx = null, escalate = false, victory = false }) {
  const s = game.state;
  // 恩怨重逢不在原来那个场合：不照搬原场景里的庚帖、雅间、丹炉，用通用的了结文字
  if (s.faceSlap?.isGrudge) {
    const gfs = s.faceSlap;
    text = victory
      ? `你与${gfs.provokerName}这笔旧账，今日在${gfs.loc}当众了结。他赔着笑退开，再不敢抬头看你；围观的人交头接耳，都在打听你是谁。`
      : `旧账没算成。${gfs.provokerName}扬长而去，你站在${gfs.loc}，把这笔账又记深了一分。`;
  }
  text = eraSwap(s, text);
  lines = lines.map((l) => eraSwap(s, l));
  const fs = s.faceSlap;
  const blocked = fs?._blockedAttrs || [];
  if (blocked.length) {
    const re = new RegExp(`[，、]?(${blocked.join('|')}) \\+\\d+`, 'g');
    lines = lines.map((l) => l.replace(re, '').replace(/：，/g, '：').replace(/，。/g, '。').replace(/：。/g, '。'));
    fs._blockedAttrs = [];
  }

  if (victory && fs) {
    addFactionDread(s, fs.backingId, fs.stage === 'elder' ? 2 : 1);
    if (fs.isGrudge && fs.grudgeId && !escalate) {
      const doneG = settleGrudge(s, fs.grudgeId);
      if (doneG) lines.push(`【旧怨了结】当年${formatWorldYear(doneG.year, true)}之辱已连本带利讨回。`);
    }
  }

  if (escalate && fs && fs.stage === 'junior') {
    fs.stage = 'elder';
    s.scene.result = {
      text: `${text}\n\n风波尚未平息——人群外忽然传来一声怒喝，对方的靠山闻讯赶到了。`,
      lines,
      fx,
      returnTo: 'faceSlap',
    };
  } else {
    const ret = fs?.returnTo || 'hub';
    s.faceSlap = null;
    s.scene.result = {
      text,
      lines,
      fx,
      returnTo: ret,
    };
  }
  game.afterAction();
  game.emit();
}

function maybeLootItem(game, fs, chance = 0.38) {
  if (!game.rng.chance(chance)) return null;
  const region = REGION_BY_ID[game.state.char.regionId] || REGION_BY_ID.qingniu;
  const pool = region.exploreRewards?.length ? region.exploreRewards : ['lingcao', 'yinqi_dan'];
  const id = game.rng.pick(pool);
  if (!ITEM_BY_ID[id]) return null;
  addItem(game.state, id, 1);
  return ITEM_BY_ID[id].name;
}

function launchFaceSlapCombat(game, fs, sc, backing, isElder = false, introLines = []) {
  introLines = introLines.map((l) => eraSwap(game.state, l));
  const s = game.state;
  const c = s.char;
  const vars = templateVars(game, fs);
  const targetRealm = isElder ? fs.elderRealm : fs.provokerRealm;
  const relTier = isElder ? fs.elderRelTier : fs.relTier;
  const baseEnemyId = isElder ? (backing.enemyId || 'jindan_elder') : (sc.enemyId || 'cultivator');
  const displayName = isElder ? `${backing.name}·${backing.elderTitle}` : `${fs.provokerTitle}·${fs.provokerName}`;

  // 对手强弱跟着他的境界走：高你一个大境界就是真打不过，不再把对手悄悄削弱到六成
  const shownLabel = isElder ? fs.elderRealmLabel : fs.provokerRealmLabel;
  const lqLayer = targetRealm === 0 ? lianqiLayerOf(shownLabel) : null;
  let scaleMult = 1.0;
  if (lqLayer != null) {
    // 炼气对手按层数算：同层与你相当，每高一层强约两成，封顶 1.85（街头挑衅者绝不强过全五域百强榜首）
    const gap = clamp(lqLayer - (c.realm === 0 ? (c.layer || 0) : 8), -4, 4);
    scaleMult = Math.min(1.85, (1 + 0.1 * (c.realm === 0 ? (c.layer || 0) : 8)) * 1.18 ** gap);
  }
  else if (relTier === 'much_higher') scaleMult = c.realm === 0 ? 0.55 : 0.72;
  else if (relTier === 'higher') scaleMult = 0.88;
  else if (relTier === 'equal') scaleMult = 1.02;
  else if (relTier === 'lower') scaleMult = isElder ? 1.15 : 1.02;

  const rew = rewardScale(game, fs, isElder ? 1.2 : 1.0);
  const shouldEscalate = !isElder && sc.canEscalate && !fs.isGrudge && escalateRoll(game, fs, 0.42);
  const winBody = eraSwap(s, isElder
    ? `${interp(backing.elderFightText, vars)}\n\n连靠山都被你当场打服，四周${sc.crowd}一片寂然，再无人敢轻视半分。`
    : fs.isGrudge
      ? `你与${fs.provokerName}这笔旧账，今日在${fs.loc}当众了结。他倒在地上半天没爬起来，围观的人这才知道，当年那个人回来了。`
      : interp(sc.fightWin, vars));
  const loseBody = eraSwap(s, isElder
    ? `${backing.elderTitle}${fs.elderRealm > (c.realm || 0) ? '终究高出一筹' : '手段老辣，你一时不察'}，一掌将你震退十丈。你借势抽身脱困，将这笔账与「${backing.name}」一并记在心底。`
    : fs.isGrudge
      ? `旧账没算成，你反倒又吃了一回亏。你把${fs.provokerName}的面孔记得更深了。`
      : `${interp(sc.fightLose, vars)}\n\n你将${fs.provokerName}的面孔与「${backing.name}」记入了恩怨簿。`);

  // 严格遵守 v8.1.1 属性大境总额度（FS_ATTR_BUDGET = 8）
  const winDaoxin = relTier === 'lower' ? Math.min(2, remainingAttrBudget(s)) : 0;

  const shownRealm = isElder ? fs.elderRealmLabel : fs.provokerRealmLabel;
  const isMortal = shownRealm === '凡俗武夫';
  return game.startCombat({
    enemy: isMortal ? 'mortal_guard' : baseEnemyId,
    matchRealm: isMortal ? 0 : targetRealm,
    realmLabel: isMortal ? '凡人' : shownRealm,
    mortal: isMortal,
    scaleMult: isMortal ? 1.0 : scaleMult,
    displayName,
    returnToOnFlee: fs.returnTo || 'hub',
    win: {
      text: winBody,
      effects: {
        stones: rew.stones,
        exp: rew.exp,
        reputation: rew.rep,
        attrs: winDaoxin > 0 ? { 道心: winDaoxin } : {},
        counter: isElder
          ? { faceslap_wins: 1, elder_slaps: 1, ...(relTier === 'lower' ? { underdog_slaps: 1 } : {}) }
          : { faceslap_wins: 1, ...(relTier === 'lower' ? { underdog_slaps: 1 } : {}) },
      },
      faceSlapAttrSpend: winDaoxin,
      faceSlapDread: { backingId: backing.id, delta: isElder ? 2 : 1 },
      faceSlapSettleGrudge: fs.isGrudge ? fs.grudgeId : null,
      faceSlapEscalate: shouldEscalate,
      faceSlapClear: !shouldEscalate,
      returnTo: shouldEscalate ? 'faceSlap' : (fs.returnTo || 'hub'),
      fx: 'breakthrough',
      log: isElder ? `当众击败护短的${backing.elderTitle}` : `在${sc.title}中教训了${fs.provokerName}`,
    },
    lose: {
      text: loseBody,
      effects: {
        injury: 1,
        reputation: -Math.round(rew.rep * 0.3),
      },
      faceSlapRecordGrudge: !isElder && !fs.isGrudge ? '斗法吃瘪' : null,
      faceSlapClear: true,
      returnTo: fs.returnTo || 'hub',
    },
  }, {
    lines: [
      ...introLines.filter(Boolean),
      `【${sc.title}】${displayName}（${isElder ? fs.elderRealmLabel : fs.provokerRealmLabel}）出手袭来。`,
    ],
  });
}

/** 处理玩家在动态遇事中的任意策略选择。 */
export function resolveFaceSlapChoice(game, tactic) {
  const s = game.state;
  const c = s.char;
  const fs = s.faceSlap;
  if (!fs) return game.act_backHub();
  const sc = FACESLAP_SCENARIOS.find((x) => x.id === fs.scenarioId) || FACESLAP_SCENARIOS[0];
  const backing = BACKING_FACTIONS.find((b) => b.id === fs.backingId) || BACKING_FACTIONS[0];
  const vars = templateVars(game, fs);
  const fScore = foundationScore(s);
  const dread = getFactionDread(s, backing.id);
  const dreadEdge = dread >= 2 ? 0.12 : 0;
  const lines = advanceMonths(s, 1, game.rng);

  // ==================== 阶段二：护短长老应对 ====================
  if (fs.stage === 'elder') {
    const eTier = fs.elderRelTier;
    const rew = rewardScale(game, fs, 1.15);

    if (tactic === 'elder_boss' && isSameSectBoss(s, backing)) {
      c.stones += rew.stones;
      c.reputation += Math.round(rew.rep * 1.2);
      c.contribution += 120 + (c.sectRank || 0) * 60;
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
      s.counters.elder_slaps = (s.counters.elder_slaps || 0) + 1;
      lines.push(`【清理门户】护短执事当场拿人请罪：灵石 +${rew.stones.toLocaleString()}，声望 +${Math.round(rew.rep * 1.2)}，门户贡献 +${120 + (c.sectRank || 0) * 60}。`);
      return finalizeFaceSlap(game, {
        text: `你神色不变，直接亮出「${vars.sect}·${vars.rank}」本门印信。${backing.elderTitle}定睛看清，双膝一软当场单膝请罪：「属下该死，不知是${vars.rank}微服巡查。」说罢反手封住${fs.provokerName}气海，押着人连连赔礼请罪。`,
        lines,
        fx: 'breakthrough',
        victory: true,
      });
    }

    if (tactic === 'elder_leave') {
      lines.push('你收起战利品从容抽身离去。');
      return finalizeFaceSlap(game, {
        text: `你扫了眼气势汹汹的${backing.elderTitle}，拱手道：「小辈无礼，我已替贵方管教过，后会有期。」说罢${(c.realm || 0) >= 1 ? '御风' : '转身'}离去，留下一地错愕看客。`,
        lines,
      });
    }

    if (tactic === 'elder_fight') {
      return launchFaceSlapCombat(game, fs, sc, backing, true);
    }

    if (tactic === 'elder_show') {
      if (eTier === 'much_higher' || eTier === 'higher' || (eTier === 'equal' && fScore + dread * 4 >= 52)) {
        c.stones += rew.stones;
        c.reputation += rew.rep;
        const gotExp = gainExp(s, Math.round(rew.exp * 0.6));
        bumpFaceSlapAttr(game, '道心', 2);
        s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
        s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
        s.counters.elder_slaps = (s.counters.elder_slaps || 0) + 1;
        const loot = maybeLootItem(game, fs, 0.55);
        lines.push(`护短长老跪服赔礼：灵石 +${rew.stones.toLocaleString()}，声望 +${rew.rep}，修为 +${gotExp.toLocaleString()}，道心 +2${loot ? `，额外奉上「${loot}」×1` : ''}。`);
        game.pushRumor(eraSwap(game.state, `【五域风闻】「${c.name}」在${fs.loc}以${realmLabel(c)}威压震服${backing.name}${backing.elderTitle}，逼得对方自掌小辈赔罪。`));
        return finalizeFaceSlap(game, {
          // 同境的长辈不会自称晚辈、叫你前辈：另写一段「同辈让步」
          text: eTier === 'equal'
            ? `${backing.elderTitle}与你对视良久，两股同境的气机在半空里撞了几回，谁也没退。末了他先收了势，沉着脸冲你拱了拱手：「道友根基扎实，今日这事，是我这边的小辈不懂规矩。」说罢回身一掌拍在那小辈后脑上，押着人赔了礼。`
            : interp(backing.elderKneelText, vars),
          lines,
          fx: 'breakthrough',
          victory: true,
        });
      }
      if (eTier === 'lower' && fScore >= 72 && game.rng.chance(0.55 + dreadEdge)) {
        c.reputation += rew.rep;
        bumpFaceSlapAttr(game, '道心', 3);
        s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
        s.counters.elder_slaps = (s.counters.elder_slaps || 0) + 1;
        lines.push(`你一身惊人底蕴竟震得高阶长老疑心背后有大能护道，对方惊疑退走。声望 +${rew.rep}，道心 +3。`);
        return finalizeFaceSlap(game, {
          text: `你虽境界略逊，放出那股浑厚道基威压与杀伐锋芒，却叫${backing.elderTitle}面色骤沉——他疑心你是哪位隐世老修的亲传，硬压下火气，拎着${fs.provokerName}匆匆撤走。`,
          lines,
          fx: 'breakthrough',
          victory: true,
        });
      }
      return launchFaceSlapCombat(game, fs, sc, backing, true, [`${backing.elderTitle}沉声喝道：「${eTier === 'lower' ? `区区${realmLabel(c)}` : '同为一境'}，也敢在老夫面前摆架子！」`]);
    }

    if (tactic === 'elder_expose') {
      const p = fs.evidenceHeld ? 0.94 : clamp(0.48 + (c.attrs.悟性 || 0) * 0.012 + (c.reputation > 100 ? 0.12 : 0) + dreadEdge, 0.35, 0.92);
      if (game.rng.chance(p)) {
        c.stones += rew.stones;
        c.reputation += Math.round(rew.rep * 1.2);
        bumpFaceSlapAttr(game, '悟性', 1);
        s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
        s.counters.lowkey_wins = (s.counters.lowkey_wins || 0) + 1; fs.revealedInStage1 = true;
        s.counters.elder_slaps = (s.counters.elder_slaps || 0) + 1;
        lines.push(`当众抖出把柄，${backing.elderTitle}颜面扫地赔礼息事：灵石 +${rew.stones.toLocaleString()}，声望 +${Math.round(rew.rep * 1.2)}，悟性 +1。`);
        return finalizeFaceSlap(game, {
          text: `你神色从容，当着${sc.crowd}把方才${fs.provokerName}倚势压人、私吞灵资的丑事一字不差道出。人群顿时议论四起。${backing.elderTitle}脸色青白不定，怕事情捅到上头耳中，当众甩了${fs.provokerName}一记耳光，塞给你一袋封口灵石匆匆退走。`,
          lines,
          fx: 'alchemy',
          victory: true,
        });
      }
      return launchFaceSlapCombat(game, fs, sc, backing, true, [`${backing.elderTitle}恼羞成怒，喝道：「休要血口喷人，先拿你封口再说。」`]);
    }

    if (tactic === 'elder_clout') {
      const cloutPower = (c.playerSectName ? 4 : 0) + (c.sectRank || 0) + (c.reputation >= 400 ? 2 : 0);
      const ok = eTier !== 'lower' || cloutPower >= 4 || game.rng.chance(0.55 + dreadEdge);
      if (ok) {
        c.stones += Math.round(rew.stones * 0.85);
        c.reputation += rew.rep;
        s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
        s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
        s.counters.elder_slaps = (s.counters.elder_slaps || 0) + 1;
        lines.push(`亮明尊位，对方连声告罪退去：灵石 +${Math.round(rew.stones * 0.85).toLocaleString()}，声望 +${rew.rep}。`);
        return finalizeFaceSlap(game, {
          text: `你随手抛出一枚沉甸甸的身份令牌。${backing.elderTitle}接过细看，神色陡然大变，方才那股盛气顷刻散个干净，当即按着${fs.provokerName}的肩向你躬身赔罪，双手奉上厚礼。`,
          lines,
          fx: 'breakthrough',
          victory: true,
        });
      }
      return launchFaceSlapCombat(game, fs, sc, backing, true, [`${backing.elderTitle}扫了一眼令牌，阴沉道：「少拿外头名号吓人，今日照拿不误。」`]);
    }

    if (tactic === 'elder_gf') {
      const gfC = isGoldenFingerActive(s, c.goldenFingerId) ? GF_COUNTERS[c.goldenFingerId] : null;
      if (!gfC) return launchFaceSlapCombat(game, fs, sc, backing, true);
      const gfP = { much_higher: 1, higher: 0.95, equal: 0.75, lower: 0.45 }[eTier] ?? 0.75;
      if (!game.rng.chance(clamp(gfP + dreadEdge * 0.5, 0.35, 1))) {
        return launchFaceSlapCombat(game, fs, sc, backing, true, [`你亮出底牌，却被见多识广的${backing.elderTitle}硬生生挡下，对方欺身压来。`]);
      }
      const text = interp(gfC.successLines[eTier] || gfC.successLines.equal, vars);
      c.stones += Math.round(rew.stones * (gfC.bonus?.stonesMult || 1));
      c.reputation += rew.rep + (gfC.bonus?.reputation || 10);
      const gotExp = gainExp(s, Math.round(rew.exp * (gfC.bonus?.expMult || 0.7)));
      if (gfC.bonus?.daoxin) bumpFaceSlapAttr(game, '道心', gfC.bonus.daoxin);
      if (gfC.bonus?.demon) c.demon = clamp(c.demon + gfC.bonus.demon, 0, 100);
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      s.counters.elder_slaps = (s.counters.elder_slaps || 0) + 1;
      if (eTier === 'lower') s.counters.underdog_slaps = (s.counters.underdog_slaps || 0) + 1;
      const loot = maybeLootItem(game, fs, 0.5);
      lines.push(`底牌镇服护短长老：灵石 +${Math.round(rew.stones * (gfC.bonus?.stonesMult || 1)).toLocaleString()}，声望 +${rew.rep + (gfC.bonus?.reputation || 10)}，修为 +${gotExp.toLocaleString()}${loot ? `，获得「${loot}」×1` : ''}。`);
      return finalizeFaceSlap(game, {
        text: `${text}\n\n${interp(gfC.crowdReact, vars)} ${backing.elderTitle}见势不对，哪还敢护短，赔了灵石带着小辈仓促退去。`,
        lines,
        fx: 'breakthrough',
        victory: true,
      });
    }
  }

  // ==================== 阶段一：初遇挑衅应对 ====================
  const rTier = fs.relTier;

  // 特殊策略 A：同门上官清理门户
  if (tactic === 'same_boss' && isSameSectBoss(s, backing)) {
    const rew = rewardScale(game, fs, 1.05);
    c.stones += rew.stones;
    c.reputation += Math.round(rew.rep * 1.15);
    c.contribution += 80 + (c.sectRank || 0) * 40;
    s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
    s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
    lines.push(`【清理门户】你亮明本门「${vars.rank}」身份，对方当场瘫软：灵石 +${rew.stones.toLocaleString()}，声望 +${Math.round(rew.rep * 1.15)}，门户贡献 +${80 + (c.sectRank || 0) * 40}。`);
    return finalizeFaceSlap(game, {
      text: `你并不动怒，自腰间解下「${vars.sect}·${vars.rank}」纯金印信拍在桌上：「拿我${vars.sect}的招牌在外头欺男霸女，谁给你的胆子？」\n\n${fs.provokerName}看清印信品阶，血色尽褪，屈膝跪倒在地，把方才讹诈旁人的灵石全数吐了出来。四周${sc.crowd}一片叫好。`,
      lines,
      fx: 'breakthrough',
      victory: true,
    });
  }

  // 特殊策略 B：靠山威慑满级，报出名号不战而屈（1 年冷却防刷）
  if (tactic === 'dread_name' && dread >= 4) {
    s.factionTributeAt = s.factionTributeAt || {};
    s.factionTributeAt[backing.id] = c.age + 12;
    const rew = rewardScale(game, fs, 0.9);
    c.stones += rew.stones;
    c.reputation += rew.rep;
    s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
    s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
    lines.push(`【闻风丧胆】报出「${c.name}」名号不战而屈：灵石 +${rew.stones.toLocaleString()}，声望 +${rew.rep}。`);
    return finalizeFaceSlap(game, {
      text: `你抬眼望他，平静报出名号：「${c.name}。」\n\n二字落地，${fs.provokerName}整个人僵在原地——「${backing.name}」早已把你的画像传遍上下，千叮万嘱见了立刻绕道。那人腿软站立不稳，手抖着捧上一袋压惊灵石，跌跌撞撞退开十丈外。`,
      lines,
      fx: 'breakthrough',
      victory: true,
    });
  }

  if (tactic === 'walk') {
    if (rTier === 'much_higher' || rTier === 'higher') {
      if (fs.isGrudge && fs.grudgeId) {
        const doneG = settleGrudge(s, fs.grudgeId);
        lines.push(`你已高出对方一筹，一笑置之不再纠缠。${doneG ? `【旧怨了结】${formatWorldYear(doneG.year, true)}的旧账就此一笔勾销。` : ''}`);
      } else {
        bumpFaceSlapAttr(game, '道心', 1);
        lines.push('你不屑与井蛙纠缠，拂袖而去，道心 +1。');
      }
      return finalizeFaceSlap(game, {
        text: `你瞥了${fs.provokerName}一眼，不置一词，转身拂袖而去。人群里有几位眼毒的老修士却神色微凛，暗暗记下了你方才不经意露出的深厚底气。`,
        lines,
      });
    }
    if (fs.isGrudge) {
      lines.push('你审时度势暂且退开。此笔旧账仍留在恩怨簿中，待破境后再算。');
      return finalizeFaceSlap(game, {
        text: `你压下心头火气，退开半步转身离去。身后传来${fs.provokerName}的讥笑——恩怨簿上的旧账尚未了结，来日方长。`,
        lines,
      });
    }
    bumpFaceSlapAttr(game, '道心', 1);
    const gEntry = recordGrudge(s, fs, '昔日暂避锋芒');
    lines.push(`审时度势暂避锋芒，道心 +1。${gEntry ? `已将「${fs.provokerName}」记入恩怨簿，来日可登门清算。` : ''}`);
    return finalizeFaceSlap(game, {
      text: `你压下心头火气，退开半步转身离去。身后传来${fs.provokerName}的讥笑，你把这张脸与「${backing.name}」一并记入恩怨簿——修行路长，来日方长。`,
      lines,
    });
  }

  if (tactic === 'fight') {
    return launchFaceSlapCombat(game, fs, sc, backing, false);
  }

  // 策略 1：隐匿修为 / 扮猪吃虎
  if (tactic === 'lowkey') {
    if (rTier === 'much_higher' || rTier === 'higher') {
      fs.raisedStakes = true;
      fs.evidenceHeld = true;
      const rew = rewardScale(game, fs, 1.25);
      c.stones += rew.stones;
      c.reputation += rew.rep;
      const gotExp = gainExp(s, Math.round(rew.exp * 0.65));
      bumpFaceSlapAttr(game, '道心', 1);
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      s.counters.lowkey_wins = (s.counters.lowkey_wins || 0) + 1; fs.revealedInStage1 = true;
      const loot = maybeLootItem(game, fs, 0.48);
      const shouldEscalate = sc.canEscalate && !fs.isGrudge && escalateRoll(game, fs, 0.45);
      lines.push(`【扮猪吃虎】诱敌加码后反手掀桌：灵石 +${rew.stones.toLocaleString()}，声望 +${rew.rep}，修为 +${gotExp.toLocaleString()}，道心 +1${loot ? `，顺走战利「${loot}」×1` : ''}。`);
      game.pushRumor(eraSwap(game.state, `【五域风闻】「${c.name}」在${fs.loc}扮猪吃虎，把「${backing.name}」的${fs.provokerName}坑得颜面尽失、血本无归。`));
      return finalizeFaceSlap(game, {
        text: interp(sc.lowkeyWin, vars),
        lines,
        fx: 'alchemy',
        escalate: shouldEscalate,
        victory: true,
      });
    }
    const p = clamp(0.46 + (c.attrs.悟性 || 0) * 0.01 + (c.attrs.神识 || 0) * 0.008 + (isGoldenFingerActive(s, 'gf_stealth') ? 0.2 : 0) + dreadEdge, 0.3, 0.92);
    if (game.rng.chance(p)) {
      fs.evidenceHeld = true;
      const rew = rewardScale(game, fs, 0.95);
      c.stones += rew.stones;
      c.reputation += Math.round(rew.rep * 0.85);
      bumpFaceSlapAttr(game, '悟性', 1);
      bumpFaceSlapAttr(game, '神识', 1);
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      s.counters.lowkey_wins = (s.counters.lowkey_wins || 0) + 1; fs.revealedInStage1 = true;
      lines.push(`【藏锋智取】示弱套出对方破绽反客为主：灵石 +${rew.stones.toLocaleString()}，声望 +${Math.round(rew.rep * 0.85)}，悟性 +1，神识 +1。`);
      return finalizeFaceSlap(game, {
        text: `你故意装出怯懦之态，几句话哄得自负的${fs.provokerName}得意忘形，当着${sc.crowd}把私下克扣、违规越界的底细全漏了个干净。你顺势收好话柄与赌注，气得他脸色发青却投鼠忌器，只能眼睁睁看你满载而归。`,
        lines,
        fx: 'alchemy',
        victory: true,
      });
    }
    bumpFaceSlapAttr(game, '道心', 1);
    recordGrudge(s, fs, '套话未成');
    lines.push('对方老奸巨猾识破了你的试探，你顺势抽身退走，道心 +1。');
    return finalizeFaceSlap(game, {
      text: `${fs.provokerName}虽狂却不傻，察觉你在套话，沉着脸拂袖作罢。你虽未讨到彩头，却把他的功法路数与名字暗暗记下。`,
      lines,
    });
  }

  // 策略 2：显露修为 / 威压镇场
  if (tactic === 'show') {
    fs.revealedInStage1 = true;
    if (rTier === 'much_higher') {
      const rew = rewardScale(game, fs, 1.05);
      c.stones += rew.stones;
      c.reputation += Math.round(rew.rep * 1.25);
      bumpFaceSlapAttr(game, '道心', 1);
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
      const loot = maybeLootItem(game, fs, 0.35);
      const shouldEscalate = sc.canEscalate && !fs.isGrudge && escalateRoll(game, fs, 0.45);
      lines.push(`【绝对威压】全场跪服赔礼：灵石 +${rew.stones.toLocaleString()}，声望 +${Math.round(rew.rep * 1.25)}，道心 +1${loot ? `，赔礼「${loot}」×1` : ''}。`);
      game.pushRumor(eraSwap(game.state, `【五域风闻】${fs.loc}有不长眼之辈冲撞了${realmLabel(c)}大修「${c.name}」，仅凭威压便被震得跪地求饶。`));
      return finalizeFaceSlap(game, {
        text: interp(sc.showWin.much_higher, vars),
        lines,
        fx: 'breakthrough',
        escalate: shouldEscalate,
        victory: true,
      });
    }
    if (rTier === 'higher') {
      const rew = rewardScale(game, fs, 1.0);
      c.stones += rew.stones;
      c.reputation += rew.rep;
      const gotExp = gainExp(s, Math.round(rew.exp * 0.45));
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
      const loot = maybeLootItem(game, fs, 0.35);
      const shouldEscalate = sc.canEscalate && !fs.isGrudge && escalateRoll(game, fs, 0.4);
      lines.push(`【高境压制】对方变色赔礼退让：灵石 +${rew.stones.toLocaleString()}，声望 +${rew.rep}，修为 +${gotExp.toLocaleString()}${loot ? `，获得「${loot}」×1` : ''}。`);
      return finalizeFaceSlap(game, {
        text: interp(sc.showWin.higher, vars),
        lines,
        fx: 'breakthrough',
        escalate: shouldEscalate,
        victory: true,
      });
    }
    if (rTier === 'equal') {
      const winAuraChance = clamp(0.25 + (fScore - 30) * 0.012 + dreadEdge, 0.18, 0.9);
      if (game.rng.chance(winAuraChance)) {
        const rew = rewardScale(game, fs, 1.15);
        c.stones += rew.stones;
        c.reputation += Math.round(rew.rep * 1.15);
        const gotExp = gainExp(s, Math.round(rew.exp * 0.55));
        bumpFaceSlapAttr(game, '道心', 2);
        s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
        s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
        const shouldEscalate = sc.canEscalate && !fs.isGrudge && escalateRoll(game, fs, 0.35);
        lines.push(`【同境碾压】你一身浑厚底蕴（${fScore}）生生压垮同境对手：灵石 +${rew.stones.toLocaleString()}，声望 +${Math.round(rew.rep * 1.15)}，修为 +${gotExp.toLocaleString()}，道心 +2。`);
        return finalizeFaceSlap(game, {
          text: interp(sc.showWin.equal, vars),
          lines,
          fx: 'breakthrough',
          escalate: shouldEscalate,
          victory: true,
        });
      }
      return launchFaceSlapCombat(game, fs, sc, backing, false, [`双方同境气势相撞，势均力敌。${fs.provokerName}横眉拔兵，当场要与你手底下见真章。`]);
    }
    if (fScore >= 65 && game.rng.chance(0.45 + dreadEdge)) {
      const rew = rewardScale(game, fs, 1.1);
      c.reputation += rew.rep;
      bumpFaceSlapAttr(game, '道心', 3);
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      s.counters.underdog_slaps = (s.counters.underdog_slaps || 0) + 1;
      lines.push(`【以弱慑强】你虽低一境，却凭惊人根基与道心震慑对方生疑：声望 +${rew.rep}，道心 +3。`);
      return finalizeFaceSlap(game, {
        text: `你明知境界不如人，却寸步不让地放出${realmLabel(c)}气息。${fs.provokerName}刚要嘲弄，忽然被你气息里那股远超同阶的凝练杀意惊得心头一跳——疑心你身怀秘宝或大能护道，硬生生收住脚步，丢下一句场面话转身离去。`,
        lines,
        fx: 'breakthrough',
        victory: true,
      });
    }
    return launchFaceSlapCombat(game, fs, sc, backing, false, [`${fs.provokerName}感应到你区区${realmLabel(c)}的修为，仰头大笑：「${(c.realm || 0) === (fs.provokerRealm || 0) ? '比我低了几层' : '低我一境'}也敢在我面前放肆？」话音未落便已抢攻过来。`]);
  }

  // 策略 3：出身专属流派破局
  if (tactic === 'origin') {
    const oc = ORIGIN_COUNTERS[c.originId];
    if (!oc) return launchFaceSlapCombat(game, fs, sc, backing, false);
    const attrVal = c.attrs[oc.attrKey] || 10;
    const baseP = rTier === 'much_higher' ? 0.98 : rTier === 'higher' ? 0.92 : rTier === 'equal' ? 0.72 : 0.52;
    const p = clamp(baseP + attrVal * 0.006 + dreadEdge, 0.4, 0.99);
    if (game.rng.chance(p)) {
      if (c.originId === 'fallen_clan' && rTier === 'lower' && !fs.isGrudge) {
        const dueYear = yearOf(s) + 3;
        const gEntry = recordGrudge(s, fs, '签下三年之约', { dueYear });
        bumpFaceSlapAttr(game, '道心', 2);
        c.reputation += 18;
        lines.push(`【立下三年之约】声望 +18，道心 +2。${gEntry ? `已将与「${fs.provokerName}」签下的三年之约（第 ${dueYear} 年到期）记入恩怨簿，届期可登门履约！` : ''}`);
        return finalizeFaceSlap(game, {
          text: `${interp(oc.successLines.lower, vars)}\n\n${interp(oc.crowdReact, vars)}`,
          lines,
          fx: 'breakthrough',
          escalate: false,
          victory: false,
        });
      }
      const rew = rewardScale(game, fs, oc.bonus?.stonesMult || 1.1);
      c.stones += rew.stones;
      c.reputation += rew.rep + (oc.bonus?.reputation || 12);
      const gotExp = gainExp(s, Math.round(rew.exp * 0.6));
      if (oc.bonus?.daoxin) bumpFaceSlapAttr(game, '道心', oc.bonus.daoxin);
      if (oc.bonus?.attrGain) bumpFaceSlapAttr(game, oc.attrKey, oc.bonus.attrGain);
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      if (rTier === 'lower') s.counters.underdog_slaps = (s.counters.underdog_slaps || 0) + 1;
      const loot = maybeLootItem(game, fs, 0.42);
      const shouldEscalate = sc.canEscalate && !fs.isGrudge && escalateRoll(game, fs, 0.38);
      lines.push(`【出身破局】灵石 +${rew.stones.toLocaleString()}，声望 +${rew.rep + (oc.bonus?.reputation || 12)}，修为 +${gotExp.toLocaleString()}${loot ? `，另获「${loot}」×1` : ''}。`);
      return finalizeFaceSlap(game, {
        text: `${interp(oc.successLines[rTier] || oc.successLines.equal, vars)}\n\n${interp(oc.crowdReact, vars)}`,
        lines,
        fx: 'breakthrough',
        escalate: shouldEscalate,
        victory: true,
      });
    }
    return launchFaceSlapCombat(game, fs, sc, backing, false, [interp(oc.failLine, vars)]);
  }

  // 策略 4：金手指降维打脸
  if (tactic === 'gf') {
    const gc = isGoldenFingerActive(s, c.goldenFingerId) ? GF_COUNTERS[c.goldenFingerId] : null;
    if (!gc) return launchFaceSlapCombat(game, fs, sc, backing, false);
    const gfP = { much_higher: 1, higher: 0.95, equal: 0.8, lower: 0.5 }[rTier] ?? 0.8;
    if (!game.rng.chance(clamp(gfP + dreadEdge * 0.5, 0.35, 1))) {
      return launchFaceSlapCombat(game, fs, sc, backing, false, ['你亮出底牌，对方却仗着修为不吃这一套，横眉直接动手。']);
    }
    const rew = rewardScale(game, fs, gc.bonus?.stonesMult || 1.2);
    c.stones += rew.stones;
    c.reputation += rew.rep + (gc.bonus?.reputation || 15);
    const gotExp = gainExp(s, Math.round(rew.exp * (gc.bonus?.expMult || 0.75)));
    if (gc.bonus?.daoxin) bumpFaceSlapAttr(game, '道心', gc.bonus.daoxin);
    if (gc.bonus?.demon) c.demon = clamp(c.demon + gc.bonus.demon, 0, 100);
    s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
    const stealthActive = isGoldenFingerActive(s, 'gf_stealth');
    if (stealthActive) { s.counters.lowkey_wins = (s.counters.lowkey_wins || 0) + 1; fs.revealedInStage1 = true; }
    else s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
    if (rTier === 'lower') s.counters.underdog_slaps = (s.counters.underdog_slaps || 0) + 1;
    const loot = maybeLootItem(game, fs, 0.5);
    const shouldEscalate = sc.canEscalate && !fs.isGrudge && !stealthActive && escalateRoll(game, fs, 0.36);
    lines.push(`【机缘显威】灵石 +${rew.stones.toLocaleString()}，声望 +${rew.rep + (gc.bonus?.reputation || 15)}，修为 +${gotExp.toLocaleString()}${loot ? `，额外所得「${loot}」×1` : ''}。`);
    game.pushRumor(eraSwap(game.state, `【五域风闻】「${c.name}」在${fs.loc}以惊人手段压倒${fs.provokerName}，满堂皆惊。`));
    return finalizeFaceSlap(game, {
      text: `${interp(gc.successLines[rTier] || gc.successLines.equal, vars)}\n\n${interp(gc.crowdReact, vars)}`,
      lines,
      fx: 'breakthrough',
      escalate: shouldEscalate,
      victory: true,
    });
  }

  // 策略 5：身份威望压人
  if (tactic === 'clout') {
    const rankPower = (c.playerSectName ? 5 : 0) + (c.sectRank || 0) + (c.reputation >= 300 ? 2 : 0);
    const ok = rTier !== 'lower' || rankPower >= 4 || game.rng.chance(0.5 + dreadEdge);
    if (ok) {
      const rew = rewardScale(game, fs, 0.95);
      c.stones += rew.stones;
      c.reputation += rew.rep;
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      s.counters.flex_wins = (s.counters.flex_wins || 0) + 1;
      lines.push(`【身份压场】对方听闻你的名号当场怂了：灵石 +${rew.stones.toLocaleString()}，声望 +${rew.rep}。`);
      const idLabel = identityCloutLabel(game);
      return finalizeFaceSlap(game, {
        text: `你神色不变，亮出「${idLabel}」的名号与信物。${fs.provokerName}原本还拿「${backing.name}」压人，听清后双腿发软，方才跟着起哄的随从也齐齐退开两步，乖乖捧上赔礼灵石连声告罪。`,
        lines,
        fx: 'breakthrough',
        victory: true,
      });
    }
    return launchFaceSlapCombat(game, fs, sc, backing, false, [`${fs.provokerName}不屑道：「拿外头的虚名来压我？先接我一招再说。」`]);
  }

  recomputeDerived(c);
  return finalizeFaceSlap(game, { text: '一场风波就此落幕。', lines });
}
