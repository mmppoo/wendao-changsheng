import { regionDescFor, sectDescFor, regionSpecialtyFor } from './worldText.js';
import { TIDE_FX, TIDE_MIN_REALM, TRANSCEND_MARKS, tidesOn, activeTide, tideTag, beginTide, settleTide, tideDueSettle, seclusionTideMult, veinDrainTideMult, markExpMult, harvestMin, combatLootMult, travelBlocked, markCount, daoState, stonesGainMult, lawTideMult } from './tides.js';
import { RNG, clamp } from './rng.js';
import {
  createRun, advanceMonths, recomputeDerived, needExp, canBreakthrough, isRealmMaxLayer, cultivationExp,
  breakthroughChance, monthlyExp, gainExp, isDead, addItem, removeItem, hasItem, itemCount,
  qualityMultiplier, lawBonusSum, maxLawLevel, defaultLawFor, gainLawExp, bottleneckStatus,
  maxTechSlots, activeTechniques, techCollectionBonus, techAlignmentConflict, techAlign,
  equipTechnique, unequipTechnique, autoEquipBestTechniques, titleBonuses, petBonuses,
  lifespanAlert, sectPerks, currentWorldEra, activeDaoGoal, SAVE_VERSION, lingqiAt, lingqiWord,
  perceivedRealmLabel, CAVE_LINGQI_BONUS, breakthroughLingqiPlan, evaluateRealmQuality,
  hasFutureLingqiRecovery, migrateStateInPlace, fullLawCount, IMMORTAL_TRIAL_DEFS, isImmortalTrialDone, caveCapForRealm, lateExpDamp, takeExternalExp, isLegacyPaceRun, foundationCeilingText, foundationGateMissing, isNewRulesRun, topQualityChance,
  isGoldenFingerActive, isGoldenFingerAscended, gfStatusText,
  fromStandard, maxPetLevel, equippedGearBonuses, effectiveAttr, panelMasteryCap,
  techProficiencyOf, techStatMult, gainTechProficiency,
  rootPillEfficiency, hasWulingResonance, sectTechMult,
} from './state.js';
import {
  liveNpcSnapshot, ensureNpcState, getAllFriendDefs, getFriendDef, tickFriends,
  befriendLadderRival, friendBreakthroughHelpInfo, executeFriendBreakthroughHelp, formatFriendRealm,
  pushHistory, gainFriendExp, severDynamicFriend, isSpouseNpc, npcGenderOf,
} from './friends.js';
import {
  startFaceSlapEncounter, buildFaceSlapNode, resolveFaceSlapChoice, AURA_STANCES,
  buildGrudgeBookNode, startGrudgeRevenge, addFactionDread, recordGrudge, settleGrudge, expireGrudges,
} from './faceSlap.js';
import { buildFairHubNode, resolveFairPlay } from './fair.js';
import { goldenFingerVoice, breakthroughSpectacle, formatCombatAttackLine } from './flavor.js';
import {
  buildLadderNode, startLadderChallenge, startLadderDefend, boardNameForRealm, tickYouthBoard,
  applyBoardRankShift, applyBoardUsurp, formatSubRealm, ensureLadder, ensureYouthBoard,
  ensureWeaponBoard, ensureUpsetBoard,
} from './ladder.js';
import {
  buildExpeditionNode, executeExpeditionAction, applyExpeditionCombatWin,
  resetExpeditionZone, buyExpeditionShopItem, ensureExpeditionState,
} from './expedition.js';
import { applyEffects } from './effects.js';
import {
  EVENTS, buildRegistry, buildHub, choiceAvailable, markChoiceTaken, pickEvent, innerEventRate,
  formatText, contextOf, registerEvents, recordRecentEvent,
  seclusionChoice,
} from './narrative.js';
import { ALL_EVENTS, STORY_TRIGGERS, LEGACY_EVENT_IDS } from '../data/events/index.js';
import { compileCondition, parseExpression, evaluate, computeRelativeRollP } from './expr.js';
import {
  REALMS, realmLabel, LAWS, LAW_BY_ID, LAW_STAGES,
  DAO_BASE_QUALITIES, GOLDEN_CORE_QUALITIES, REALM_QUALITIES, REALM_QUALITY_LABELS, getRealmQualityDef,
} from '../data/realms.js';
import { ROOT_BY_ID } from '../data/roots.js';
import { SECTS, SECT_BY_ID, SECT_RANKS, PLAYER_SECT_TEMPLATE, sectRankName } from '../data/sects.js';
import { ITEM_BY_ID, ALCHEMY_RECIPES, ALCHEMY_RECIPE_BY_ID, itemEffectText } from '../data/items.js';
import { ACHIEVEMENTS, ACHIEVEMENT_BY_ID } from '../data/achievements.js';
import { ENDINGS, ENDING_BY_ID, pickEnding } from '../data/endings.js';
import { ENEMIES, ENEMY_BY_ID, scaleEnemy } from '../data/enemies.js';
import { toStandard, enemyGrowth, realmSuppression, standardOf, BUILD_WEIGHT } from '../data/powerCurve.js';
import { computeTheoreticalCeiling } from '../data/multiverse_board.js';
import { tickHistory, beginHistoryEvent, worldYear, localHistory, DOMAIN_NAMES } from './history.js';
import { recordDailyLife, OFFLINE_MIN_HOURS, OFFLINE_MAX_HOURS } from './daily.js';
import { lifeBonus } from './xian.js';
import { REFINE_KEY_MATS, itemUsageText, gearSlotOf } from './itemUsage.js';
import { inviteState, pickInvite, inviteRegion, inviteSender, inviteWhere, inviteStillOpen, inviteReward, hongchenLevel, HONGCHEN_TIERS, INVITE_GAP } from './invites.js';
import { GC_TYPES, calamityOn, scheduleCalamity, foreshadow, noteDeed, prepStatus, calamityThreat, fortifyCost, threatWord, yearsUntil } from './calamity.js';
import { VEIN_ITEM, VEIN_HARVEST_MIN, VEIN_HARVEST_COST, VEIN_CRYSTAL_GAIN, VEIN_STONE_GAIN, VEIN_PAUSE_ARM, VEIN_PAUSE_AT, veinsOn, regionVein, setRegionVein, veinEff, veinWord, veinDrainPerYear, veinStoneCost, veinLine } from './veins.js';
import { ERA1_FINALE } from '../data/history/era1_b076_b100.js';
import { MOTIF_BY_ID, ERA_LEN, ERA_TIDES, ERA_TAGS, eraName, eraYearOf, formatWorldYear, phaseFor, rollEra, eraList, currentEraRec, currentEraNo, syncEraTimeline, eraEndingFor, tideDue, skipMissedTides, eraRule, eraHappening, happeningDueIdx, fillEraText, pickHappenings, hash as eraHash } from './eras.js';
import { trackLife, buildLifeReview } from './lifeReview.js';
import { NEMESIS_ARCHETYPES } from '../data/events/nemesis.js';
import { freshCentury1World } from '../data/history/index.js';
import {
  jieshuMods, chooseEnding, endingKarma, adKarmaBonus, recordLifeStats, refreshUnlocks,
  legacyOptions, setLegacy, talentLevel, talentScale, totalLegacySlots, spentTotalKarma,
  jieshuFirstClearKarma, JIESHU_CLEAR_REALM, JIESHU_MAX,
} from './meta.js';
import {
  AD_LIFESPAN_MAX_PER_RUN, AD_BREAK_BLESS_MAX_PER_RUN, AD_TRIB_SHIELD_MAX_PER_RUN, todayKey,
} from './ads.js';
import { GOLDEN_FINGER_BY_ID, PET_BY_ID } from '../data/golden_fingers.js';
import { REGIONS, REGION_BY_ID } from '../data/regions.js';
import {
  SECT_LIBRARIES, SECT_TREASURY, SECT_MISSIONS, SECT_PROMOTION_TRIALS,
} from '../data/sectContent.js';
import { WORLD_TECHNIQUES, WORLD_TECH_BY_ID } from '../data/techniques.js';
import { NPCS, NPC_BY_ID } from '../data/npcs.js';

const MONTHS = 1;
const ARTIFACT_TIERS = [
  '凡铁胚', '下品灵剑', '中品法宝', '上品通灵剑', '极品法宝',
  '地阶灵宝', '天阶灵宝', '后天仙宝', '先天至宝', '太古混沌仙剑', '太初问道仙兵',
  '混元造化仙器', '鸿蒙不朽道兵',
];
const CAVE_UPGRADE_COSTS = [0, 600, 2400, 9000, 32000, 110000, 360000, 1200000, 3800000, 18000000, 68000000, 220000000];
const PLAYER_SECT_UPGRADE_COSTS = [0, 15000, 52500, 183750, 643125, 12000000, 45000000, 160000000];
const REFINE_MATS_BY_PRICE = ['chiyang_shi', 'xuantie', 'leimu', 'xingchen_sha', 'longxue_jing', 'kunlun_shenmu', 'hundun_muqi', 'yuwaixinghe'];
const NPC_EXCLUSIVE_TECH_IDS = new Set(NPCS.map((n) => n.teachTechId).filter(Boolean));
const NON_ROMANCE_NPCS = new Set(['npc_xuesha', 'npc_yao', 'npc_siming']); // v9.8：宿敌韩彪、长辈徐娘、道长清虚不结道侣
/** v9.8.1：故人传功按功法品阶设门槛（品阶越高，交情与境界要求越高），不再炼气期 35 好感就能拿天品、仙品绝学。 */
// v9.11：境界门槛和宗门藏经阁、书肆对齐（玄筑基、地结丹、天元婴、仙炼虚），故人只比书肆早一境，不再炼气就拿玄品
const NPC_TEACH_REQ = { 凡: { rel: 35, realm: 0 }, 黄: { rel: 35, realm: 0 }, 玄: { rel: 40, realm: 1 }, 地: { rel: 55, realm: 2 }, 天: { rel: 70, realm: 3 }, 仙: { rel: 85, realm: 5 } };
/** 渡某一境要过的天劫叫什么。 */
function tribulationNameFor(r) {
  return r >= 12 ? '大罗无量劫' : r === 11 ? '天人五衰劫' : r === 10 ? '不朽金仙劫' : `${REALMS[r]?.name || ''}之劫`;
}
function npcTeachRequirement(tech) {
  return NPC_TEACH_REQ[tech?.grade] || { rel: 55, realm: 1 };
}
const ELDER_TASK_FALLBACK = ['坐镇护山大阵', '登坛讲授道法', '审阅各堂卷宗', '巡视护宗灵脉'];
const TECH_GRADE_ORDER = { 凡: 0, 黄: 1, 玄: 2, 地: 3, 天: 4, 仙: 6 };
const COMBAT_TALISMAN_IDS = ['taiyi_hudaofu', 'jiuxiao_leifu', 'poxie_fu', 'jianqi_fu', 'zhangxin_leifu'];
const DELVE_THEMES = {
  qingniu:   { name: '青石老窑', floors: ['窑口', '储灵瓦罐层', '野修旧室', '窑底灵田残脉', '老窑最深处'] },
  luoxia:    { name: '芦洲旧河闸', floors: ['闸口', '暗渠', '水寇旧仓', '闸底石室', '前朝闸祠'] },
  yaosen:    { name: '铜谷塌方私矿', floors: ['矿口', '支巷', '塌方区', '地下水脉', '灵石矿心'] },
  guixu:     { name: '玄衡护脉大阵', floors: ['外阵', '符廊', '阵枢', '灵脉主流', '阵眼'] },
  beihuang:  { name: '雁门外堡废垒', floors: ['废堡', '烽燧', '地道', '旧粮窖', '前朝将台'] },
  zhongzhou: { name: '苍和旧都残垣', floors: ['外郭', '倾圮官署', '地下府库', '旧宫暗道', '苍和旧殿'] },
  kunlun:    { name: '十三大井·干涸古井', floors: ['井口', '井壁石阶', '地下暗河', '旧盟石室', '井底'] },
  jiuxiao:   { name: '赤霞旧府', floors: ['流沙废殿', '磁砂回廊', '天火残阵', '灵根崩毁处', '旧府正殿'] },
};

if (EVENTS.length === 0) registerEvents(ALL_EVENTS);

/** 修为外露三种：各自对游历遇事的实际影响（数值来自 act_regionExplore）。 */
function stanceHint(c) {
  const st = c.auraStance || 'normal';
  if (st === 'hide') return `别人看你只有「${perceivedRealmLabel(c)}」，游历时更常有人来找茬`;
  if (st === 'show') return '别人一眼看出你的境界，游历时很少有人找茬，野兽也少；还敢来的，多半是不长眼或仗着靠山的';
  return '别人看到的是你的真实境界，游历时偶尔有人找茬';
}
function nextStance(c) {
  const order = ['hide', 'normal', 'show'];
  return order[(order.indexOf(c.auraStance || 'normal') + 1) % order.length];
}

/** 结局按死因分类：只看条件里写的正向死法（严禁用无保护子串把 !flag("渡劫失败") 误标成 trib）。 */
function endingCauseClass(e) {
  const c = String(e.condition || '');
  if (/(?<!!)\bflag\(\s*["']bingjie["']\s*\)/.test(c)) return 'bingjie';
  if (/demon\s*>=\s*(9\d|100)/.test(c)) return 'demon';
  if (/hp\s*<=\s*0/.test(c)) return 'killed';
  if (/(?<!!)\bflag\(\s*["']渡劫失败["']\s*\)/.test(c)) return 'trib';
  return 'other';
}

// v9.8.1 炼丹：三步火候用词（下标 0/1/2 = 偏弱/适中/偏旺）
const HEAT_WORDS = [
  ['文火温养', '稳火起炉', '武火急催'],
  ['减火', '守火', '加火'],
  ['早收', '适时收丹', '晚收'],
];
/** 每张丹方的最佳火候（由丹方编号定死，玩家可以摸出来记住）。 */
function alchemyIdeal(recipeId) {
  let h = 2166136261;
  for (const ch of String(recipeId)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return [h % 3, Math.floor(h / 3) % 3, Math.floor(h / 9) % 3].map((x) => x - 1);
}
/** 丹方要多高的丹道：玄品初窥、地品小成、天品融会；凡黄不限；仙品是破境必需，不卡丹道免得卡死。 */
function alchemyLawNeed(rec) {
  return ({ 玄: 1, 地: 2, 天: 3 })[rec?.tier] || 0;
}
/** 冲关丹对应哪个大境（亲手炼出极品时给那一境的品阶评定加分）。 */
const BREAK_PILL_REALM = { zhuji_dan: 1, jiejin_dan: 2, huaying_dan: 3, huashen_dan: 4 };

// v9.8.1 炼器：法宝成色与各阶关键灵材
const TRAVEL_ACTIONS = new Set(['regionExplore', 'explore', 'openExpedition', 'expeditionAction', 'npcCoopExplore', 'regionVein', 'revisitGate']); // 封闭自守：可以搬洞府，不游历、探索、出征、采脉
const TRANSCEND_BASE = 1.6; // 破界终战：守界者是你自身的 1.6 倍，再乘（0.6 + 0.4 × 劫威）；实测三印约四成胜、五印约八成
const WORLDLY_ACTIONS = new Set(['npcGift', 'npcHelpBreak', 'npcCoopExplore', 'npcMourn', 'npcTeach']);

function freezeOutcomeText(o, state) {
  if (!o || typeof o !== 'object') return o || null;
  if (typeof o.text !== 'function') return o;
  let text = '';
  try { text = o.text(state) || ''; } catch { text = ''; }
  return { ...o, text };
}

const ARTIFACT_GRADES = [
  { name: '下品', mult: 0.85 },
  { name: '中品', mult: 1 },
  { name: '上品', mult: 1.12 },
  { name: '极品', mult: 1.25 },
];
/** 老法宝没有成色记录，按中品算（不吃亏）。器灵另加一成。 */
function artifactGradeMult(c) {
  const g = c?.artifactGrade;
  const base = g == null ? 1 : (ARTIFACT_GRADES[g]?.mult || 1);
  return base * (c?.artifactSpirit ? 1.1 : 1);
}
function refineKeyBand(lvl) {
  return lvl < 3 ? 0 : lvl < 6 ? 1 : lvl < 9 ? 2 : 3;
}
function refineKeyMatText(lvl) {
  return REFINE_KEY_MATS[refineKeyBand(lvl)].map((id) => `「${ITEM_BY_ID[id]?.name || id}」`).join('或') + '一份';
}
function pickRefineKeyMat(state, lvl) {
  return REFINE_KEY_MATS[refineKeyBand(lvl)].find((id) => ITEM_BY_ID[id] && hasItem(state, id)) || null;
}

// v9.8.1 药园：灵草种下随年月长，年份越久成色越好
const GARDEN_SEEDS = {
  lingcao: { tip: '十年可采，两百年可长成千年灵草' },
  qiannian_lingcao: { tip: '五十年可采，五百年偶结菱湖莲心' },
};
function gardenPlotCount(c) {
  return Math.max(1, Math.min(5, 1 + Math.floor((c?.caveLevel || 1) / 3)));
}
function ensureGarden(state) {
  const n = gardenPlotCount(state.char);
  if (!Array.isArray(state.garden)) state.garden = [];
  while (state.garden.length < n) state.garden.push(null);
  return state.garden;
}
function gardenSummary(state) {
  const plots = ensureGarden(state);
  const used = plots.filter(Boolean).length;
  return used ? `种着 ${used} 块，闭关时自己长` : '空着，种上灵草让它随年月长';
}
/** 采收所得。rng 只在五百年千年灵草结莲心时用到；预览时不传 rng（按不结算）。 */
function gardenYield(seed, years, rng = null) {
  if (seed === 'lingcao') {
    if (years < 10) return [];
    if (years >= 200) return [{ id: 'qiannian_lingcao', qty: 2 }, { id: 'lingcao', qty: 2 }];
    return [{ id: 'lingcao', qty: Math.min(6, 2 + Math.floor((years - 10) / 15)) }];
  }
  if (seed === 'qiannian_lingcao') {
    if (years < 50) return [];
    const out = [{ id: 'qiannian_lingcao', qty: Math.min(5, 2 + Math.floor((years - 50) / 40)) }];
    if (years >= 500 && rng && rng.chance(0.35)) out.push({ id: 'guixu_shanhu', qty: 1 });
    return out;
  }
  return [];
}

// v9.8.1 炼器折抵：新规矩下关键灵材、丹方药材不拿来抵灵石；按市价折抵（老一世照旧 1.65 倍）
let _recipeMatIds = null;
function recipeMatIds() {
  if (!_recipeMatIds) _recipeMatIds = new Set(ALCHEMY_RECIPES.flatMap((r) => (r.ingredients || []).map((x) => x.id)));
  return _recipeMatIds;
}
function refineMatUsable(state, id) {
  if (!isNewRulesRun(state)) return true;
  return !REFINE_KEY_MATS.some((band) => band.includes(id)) && !recipeMatIds().has(id);
}
function refineMatWorth(state, id, game = null) {
  // 新规矩按回收价抵（买来再抵只会亏），老一世照旧 1.65 倍
  const rate = isNewRulesRun(state) ? (game ? game.sellRate() : 0.55) : 1.65;
  return Math.max(1, Math.round((ITEM_BY_ID[id]?.price || 50) * rate));
}
// v9.8.1 坊市压价：同一种丹药这阵子卖得越多，掌柜压价越狠（每年消一半）；只管新规矩的一世
function marketGlutCount(state, id) {
  const g = state.marketGlut?.[id];
  if (!g) return 0;
  const years = Math.max(0, ((state.char?.age || 0) - g.at) / 12);
  return g.n * Math.pow(0.5, years);
}
function marketGlutMult(state, id) {
  if (!isNewRulesRun(state) || ITEM_BY_ID[id]?.type !== '丹药') return 1;
  return 1 / (1 + marketGlutCount(state, id) / 4);
}
function noteMarketSale(state, id) {
  if (!isNewRulesRun(state) || ITEM_BY_ID[id]?.type !== '丹药') return;
  state.marketGlut = state.marketGlut || {};
  state.marketGlut[id] = { n: marketGlutCount(state, id) + 1, at: state.char.age };
}

/** 当前已真正成就的境界（渡劫未扛过时 realm 已指向目标境，不算）。 */
function c0Realm(s) { return s.tribulation ? Math.max(0, (s.char.realm || 0) - 1) : (s.char.realm || 0); }

/** v9.9 重铸根基的成功率：根基刚立不久时容易重来，境界越往上越难（鼓励早做决定）。gap = 当前境界 − 要重铸的那一境。 */
function rebuildChance(gap) {
  return gap <= 2 ? 0.6 : gap <= 4 ? 0.45 : gap <= 6 ? 0.35 : 0.25;
}
function rebuildChanceText(gap) {
  return ({ 0.6: '六成', 0.45: '四成五', 0.35: '三成五', 0.25: '两成五' })[rebuildChance(gap)];
}

/** v9.13 敌势：按敌人境界的加成（炼气不动，新手期不受影响）。 */
export const ENEMY_BOOST_V913 = [
  { hp: 1, atk: 1, def: 1 },
  { hp: 1.25, atk: 1.12, def: 1.08 },
  { hp: 1.35, atk: 1.18, def: 1.1 },
  { hp: 1.4, atk: 1.2, def: 1.12 },
  { hp: 1.4, atk: 1.2, def: 1.12 },
  { hp: 1.45, atk: 1.22, def: 1.12 },
  { hp: 1.5, atk: 1.24, def: 1.14 },
  { hp: 1.55, atk: 1.26, def: 1.14 },
  { hp: 1.6, atk: 1.28, def: 1.16 },
];
/** v9.13 榜单对手（天骄、骨龄、越阶、试剑、黑榜）在敌势之上再提一截。 */
export const LADDER_BOOST_V913 = 1.2;

export class Game {
  constructor({ meta = {}, registry = null } = {}) {
    this.meta = {
      cycle: 1, karmaPoints: 0, talents: [], unlockedEndings: [], achievements: {},
      runs: 0, totalDeaths: 0, achKarmaGranted: 0, ...meta,
    };
    this.registry = registry || buildRegistry();
    this.state = null;
    this.rng = new RNG(Date.now() >>> 0);
    this.lastLines = [];
    this.onChange = null;
    this.adAvailable = false;
  }

  isAdReady() {
    return typeof this.adAvailable === 'function' ? Boolean(this.adAvailable()) : Boolean(this.adAvailable);
  }

  /* ---------------- lifecycle ---------------- */

  newRun({ seed, name, gender, originId, rootId, goldenFingerId, meta, jieshu = 0, allocAttrs = null, dailyDate = null, rootDesignated = null } = {}) {
    const s = createRun({
      seed: seed ?? (Date.now() >>> 0), name, gender, originId, rootId, goldenFingerId,
      meta: meta || this.meta, jieshu: dailyDate ? 0 : jieshu, allocAttrs: dailyDate ? null : allocAttrs, pure: !!dailyDate,
    });
    this.rng = new RNG(s.seed);
    this.state = s;
    if (dailyDate) s.flags.dailyLife = dailyDate;
    s.flags.startRootId = s.char.rootId;
    // v9.13 定根玉台指定开局：记下折运比例，结算时打折，且不算第一次铭道
    if (rootDesignated && !dailyDate && Number(rootDesignated.penalty) > 0) s.flags.rootDesignated = { penalty: Number(rootDesignated.penalty), tier: Number(rootDesignated.tier) || 1 };
    syncEraTimeline(s);
    this.meta = s.meta;
    this.state.scene = { id: 'hub', result: null };
    this.state.rumors = [`【风闻】又有一个${ROOT_BY_ID[s.char.rootId]?.name || '凡体'}的少年人踏上了仙途，名叫「${s.char.name}」。`];
    this.state.rumorAt = s.char.age;
    // v8：每一世分到一个宿敌（六种之一），名字按原型的姓名池生成
    const mix = Math.imul((s.seed >>> 0) ^ 0x9e3779b9, 2654435761) >>> 0;
    // 出身与宿敌契合：没落世家少主已有退婚开场；孤儿/魔裔/穿越者无原生家族婚约或叔婶血仇；皇族亦不配乡下退婚
    const oid = s.char.originId;
    const archPool = NEMESIS_ARCHETYPES.filter((a) => {
      if (a.id === 'tuihun' && ['fallen_clan', 'orphan', 'demon_child', 'outsider', 'royal'].includes(oid)) return false;
      if (a.id === 'xuechou' && ['orphan', 'demon_child', 'outsider', 'royal', 'artifact_spirit'].includes(oid)) return false;
      return true;
    });
    const arch = archPool[mix % archPool.length];
    if (arch) {
      this.state.flags['宿敌'] = arch.id;
      this.state.flags['宿敌名'] = this.rng.pick(arch.surnames) + this.rng.pick(arch.givenNames);
    }
    // 开局进入出身开场
    this.state.chapterId = 'B001';
    this.state.lingqiWord = lingqiWord(lingqiAt(1));
    this.openScene(`open_${this.state.char.originId}`);
    this.checkAchievements();
    this.emit();
    return s;
  }

  setState(state) {
    this.state = state;
    syncEraTimeline(state);
    const c = state.char;
    if (!c.regionId) c.regionId = 'qingniu';
    if (!c.regionProgress) c.regionProgress = { [c.regionId]: 0 };
    if (!c.laws) c.laws = {};
    if (c.lawExp == null) c.lawExp = 0;
    if (c.sectRank == null) c.sectRank = 0;
    if (!Array.isArray(c.equippedTechs)) c.equippedTechs = [];
    if (!c.caveLevel) c.caveLevel = 1;
    if (!c.petLevel) c.petLevel = 1;
    if (!c.sectBlacklist) c.sectBlacklist = {};
    if (!Array.isArray(c.secretsCleared)) c.secretsCleared = [];
    if (state.stats && state.stats.contribSpent == null) state.stats.contribSpent = 0;
    if (!state.runId) state.runId = `legacy_${state.seed || 0}_${state.createdAt || 0}`;
    if (state.runAchKarma == null) state.runAchKarma = 0;
    if (state.meta && state.meta.totalDeaths == null) state.meta.totalDeaths = state.meta.runs || 0;
    if (state.meta && !Array.isArray(state.meta.techniquesSeen)) {
      state.meta.techniquesSeen = (c.techniques || []).map((t) => t.id);
    }
    if (state.delve === undefined) state.delve = null;
    if (state.faceSlap === undefined) state.faceSlap = null;
    if (!Array.isArray(state.faceSlapRecent)) state.faceSlapRecent = [];
    if (!Array.isArray(state.grudges)) state.grudges = [];
    if (!state.factionDread || typeof state.factionDread !== 'object') state.factionDread = {};
    if (!state.factionTributeAt || typeof state.factionTributeAt !== 'object') state.factionTributeAt = {};
    if (!state.fairCooldowns || typeof state.fairCooldowns !== 'object') state.fairCooldowns = {};
    if (!state.ladder || typeof state.ladder !== 'object') state.ladder = {};
    if (!state.ladderUpset || typeof state.ladderUpset !== 'object') state.ladderUpset = {};
    if (!state.ladderWeapon || typeof state.ladderWeapon !== 'object') state.ladderWeapon = {};
    if (!state.ladderBounty || typeof state.ladderBounty !== 'object') state.ladderBounty = {};
    if (!state.metNpcs || typeof state.metNpcs !== 'object') state.metNpcs = {};
    if (!state.faceSlapAttr || typeof state.faceSlapAttr !== 'object') state.faceSlapAttr = {};
    if (!Array.isArray(state.faceSlapOnce)) state.faceSlapOnce = [];
    if (!Array.isArray(state.innerSeen)) state.innerSeen = [];
    if (state.innerCycles == null) state.innerCycles = 0;
    // 州府长官「顾衡」改名「裴衡」（和守将顾淮太像），旧存档的好感接过来
    if (c.relations && c.relations['顾衡'] != null && c.relations['裴衡'] == null) { c.relations['裴衡'] = c.relations['顾衡']; delete c.relations['顾衡']; }
    if (!state.world) state.world = freshCentury1World();
    if (!state.history) state.history = {};
    if (!state.buffs || typeof state.buffs !== 'object') state.buffs = {};
    if (!state.flags?.dailyLife && (state.meta?.talents || []).includes('t_niming') && !state.buffs.permBreakBonus) {
      state.buffs.permBreakBonus = 6 * talentScale(talentLevel(state.meta, 't_niming') || 1);
    }
    this.rng = new RNG(state.seed);
    this.rng.setState(state.rngState);
    this.meta = state.meta;
    // v9.5：无缝迁移 v8/v9.1/v9.4/v9.4.1 存档（含旧真仙 exp=Infinity/null、新仙境字段补齐与寿元安全兜底）
    migrateStateInPlace(state);
    if (!c.auraStance) c.auraStance = isGoldenFingerActive(state, 'gf_stealth') ? 'hide' : 'normal';
    this.emit();
    return state;
  }

  emit() {
    if (this.state) {
      this.state.rngState = this.rng.getState();
      trackLife(this.state);
    }
    if (this.onChange) this.onChange(this);
  }

  snapshotRng() { this.state.rngState = this.rng.getState(); }

  /* ---------------- nodes & choices ---------------- */

  currentNode() {
    const s = this.state;
    if (!s) return null;
    switch (s.scene.id) {
      case 'hub': return buildHub(this);
      case 'cave': return this.buildCaveNode();
      case 'lawFocus': return this.buildLawFocusNode();
      case 'immortalTrials': return this.buildImmortalTrialsNode();
      case 'techEquip': return this.buildTechEquipNode();
      case 'alchemy': return this.buildAlchemyNode();
      case 'alchemyBrew': return this.buildAlchemyBrewNode();
      case 'forge': return this.buildForgeNode();
      case 'garden': return this.buildGardenNode();
      case 'veinCare': return this.buildVeinCareNode();
      case 'calamityPrep': return this.buildCalamityPrepNode();
      case 'eraIntro': return this.buildEraIntroNode();
      case 'eraTide': return this.buildEraTideNode();
      case 'eraHap': return this.buildEraHapNode();
      case 'histInvite': return this.buildHistInviteNode();
      case 'eraEnd': return this.buildEraEndNode();
      case 'regionHub': return this.buildRegionNode();
      case 'regionMap': return this.buildRegionMapNode();
      case 'expedition': return buildExpeditionNode(this);
      case 'delve': return this.buildDelveNode();
      case 'faceSlap': return buildFaceSlapNode(this) || buildHub(this);
      case 'grudgeBook': return buildGrudgeBookNode(this);
      case 'fairHub': return buildFairHubNode(this);
      case 'sectHall': return this.buildSectHallNode();
      case 'sectMissions': return this.buildSectMissionsNode();
      case 'sectLibrary': return this.buildSectLibraryNode();
      case 'sectTreasury': return this.buildSectTreasuryNode();
      case 'sectPromote': return this.buildSectPromoteNode();
      case 'cityHub': return this.buildCityNode();
      case 'techShop': return this.buildTechShopNode();
      case 'tianji': return this.buildTianjiNode();
      case 'arena': return this.buildArenaNode();
      case 'npcHub': return this.buildNpcHubNode();
      case 'npcDetail': return this.buildNpcDetailNode();
      case 'combat': return this.buildCombatNode();
      case 'market': return this.buildMarketNode();
      case 'auction': return this.buildAuctionNode();
      case 'sell': return this.buildSellNode();
      case 'recruit': return this.buildRecruitNode();
      case 'breakthrough': return this.buildBreakthroughNode();
      case 'tribulation': return this.buildTribulationNode();
      case 'reviveOffer': return this.buildReviveOfferNode();
      case 'fateView': return this.buildFateNode();
      case 'ending': return this.buildEndingNode();
      default: {
        const node = this.registry.get(s.scene.id);
        return node || buildHub(this);
      }
    }
  }

  currentText() {
    const node = this.currentNode();
    if (!node) return '';
    const result = this.state.scene.result;
    if (result) {
      const parts = [formatText(result.text, this.state)];
      if (result.lines?.length) parts.push(result.lines.join('\n'));
      return parts.filter(Boolean).join('\n\n');
    }
    const body = formatText(node.text, this.state);
    return this.state.scene.preface ? `${this.state.scene.preface}\n\n${body}` : body;
  }

  /** 仅返回正文（不含 result.lines 变化明细，供 UI 与底部变化条解耦，避免同条变化渲染两遍）。 */
  currentBodyText() {
    const node = this.currentNode();
    if (!node) return '';
    const result = this.state.scene.result;
    if (result) return formatText(result.text, this.state) || '';
    const body = formatText(node.text, this.state);
    return this.state.scene.preface ? `${this.state.scene.preface}\n\n${body}` : body;
  }

  choices() {
    const node = this.currentNode();
    if (!node) return [];
    const s = this.state;
    if (s.scene.result && !s.scene.result.combatPrompt) {
      return [{ index: 0, label: s.scene.result.ending ? '看这一世的结局' : '继续', hint: '', action: 'continue', effect: 'primary' }];
    }
    const list = node.choices || [];
    const out = [];
    const ctx = contextOf(s, this);
    list.forEach((ch, i) => {
      // v9.13 青史孤笔：只因「手札未载」而藏起来的先知选项，还有朱批次数时照样摆出来
      const hiddenZhupi = this.zhupiHiddenUsable(node, ch, ctx);
      if (ch.hideIf && !hiddenZhupi) {
        try { if (compileCondition(ch.hideIf)(ctx)) return; } catch { /* ignore */ }
      }
      let avail = choiceAvailable(s, node, ch, this);
      if (avail.ok && TRAVEL_ACTIONS.has(ch.action) && travelBlocked(s)) avail = { ok: false, reason: '封闭自守中：要游历探索，先在主界「破关出世」' };
      // 靠轮回手札才有的「先知」选项：没记过就不显示，免得没轮回过的玩家看到一条灰掉的「手札未载」
      // v9.13 青史孤笔：还有朱批次数时，没记过的先知选项也能拼着折寿选
      const zhupi = hiddenZhupi || (!avail.ok && this.zhupiUsable(node, ch));
      if (zhupi) avail = { ok: true };
      if (!avail.ok && typeof ch.require === 'string' && ch.require.includes('known(')) return;
      const baseLabel = typeof ch.label === 'function' ? ch.label(s) : ch.label;
      const baseHint = typeof ch.hint === 'function' ? (() => { try { return ch.hint(s, this) || ''; } catch { return ''; } })() : (ch.hint || '');
      out.push({
        index: i,
        id: ch.id || null,
        label: zhupi ? (String(baseLabel).includes('【先知】') ? String(baseLabel).replace('【先知】', '【朱批】') : `【朱批】${baseLabel}`) : baseLabel,
        hint: zhupi ? `${baseHint}（青史孤笔朱批 · 本世还能批 ${this.zhupiLeft()} 次 · 折寿一成、心魔 +12）` : baseHint,
        disabled: !avail.ok,
        reason: avail.reason || '',
        action: ch.action || 'choose',
        effect: ch.effect || '',
        urgent: Boolean(ch.urgent),
      });
    });
    // 兜底：事件里的选项全都点不了（比如每个都要花灵石而你钱不够），给一条退路，免得卡死
    if (this.isStuckEvent(out)) {
      out.push({ index: -1, id: 'leave_event', label: '作罢，离开', hint: '', disabled: false, reason: '', action: 'leaveEvent', effect: '', urgent: false });
    }
    return out;
  }

  /* ---------------- v9.13 青史孤笔 ---------------- */
  zhupiLeft() {
    const s = this.state;
    if (!isGoldenFingerActive(s, 'gf_qingshi')) return 0;
    return Math.max(0, 2 - (Number(s.flags.zhupiUsed) || 0));
  }

  /** 这个选项是不是只差「手札有记」：差的话，青史孤笔还有次数就能朱批。 */
  zhupiUsable(node, ch) {
    if (!ch || typeof ch.require !== 'string' || !ch.require.includes('known(')) return false;
    if (this.zhupiLeft() <= 0) return false;
    return choiceAvailable(this.state, node, ch, this, { assumeKnown: true }).ok;
  }

  /** 带 hideIf: '!known(...)' 的先知选项：平常藏着，当作「手札有记」就会露出来，并且那时也选得了。 */
  zhupiHiddenUsable(node, ch, ctx = contextOf(this.state, this)) {
    if (!ch || typeof ch.hideIf !== 'string' || !ch.hideIf.includes('known(')) return false;
    if (this.zhupiLeft() <= 0) return false;
    try {
      const cond = compileCondition(ch.hideIf);
      if (!cond(ctx)) return false; // 本来就看得见，用不着朱批
      if (cond({ ...ctx, assumeKnown: true })) return false; // 当作记过也还是藏着，不关手札的事
    } catch { return false; }
    return choiceAvailable(this.state, node, ch, this, { assumeKnown: true }).ok;
  }

  /** 用掉一次朱批：永久折寿一成、心魔 +12。返回要写进结果的文字。 */
  spendZhupi() {
    const s = this.state;
    const c = s.char;
    s.flags.zhupiUsed = (Number(s.flags.zhupiUsed) || 0) + 1;
    const lost = Math.max(12, Math.round((c.lifespan || 0) * 0.1));
    c.bonusLifespan = (c.bonusLifespan || 0) - lost;
    c.demon = clamp((c.demon || 0) + 12, 0, 100);
    recomputeDerived(c);
    return [`【青史孤笔·朱批】你以寿元为墨，强行在青史上落了一笔（折寿约 ${Math.round(lost / 12)} 年，心魔 +12，本世还能批 ${this.zhupiLeft()} 次）。`];
  }

  /** 手札里前世记过、还没发生的大事，提前二十年朱批预警（每件一次）。 */
  qingshiForesight() {
    const s = this.state;
    if (!isGoldenFingerActive(s, 'gf_qingshi')) return;
    const year = worldYear(s);
    if (s.flags.qingshiYear === year) return;
    s.flags.qingshiYear = year;
    const warned = s.flags.qingshiWarned || (s.flags.qingshiWarned = {});
    const cur = s.meta?.cycle || 1;
    let n = 0;
    for (const e of Object.values(s.meta?.handbook || {})) {
      if (n >= 2) break;
      if (!e?.key || warned[e.key] || s.history?.[e.key]) continue;
      if (!(e.lives || []).some((l) => l < cur)) continue;
      const start = Number(e.window?.[0]) || 0;
      if (start - year < 1 || start - year > 20) continue;
      warned[e.key] = 1;
      n += 1;
      const where = e.domain ? DOMAIN_NAMES[e.domain] : '天下';
      this.pushRumor(`【青史孤笔·朱批】约 ${start - year} 年后（第 ${start} 年），${where}：${e.title}。${e.baseline ? `上一轮是这样：${e.baseline}` : ''}`);
    }
  }

  isStuckEvent(out) {
    const s = this.state;
    if (!this.registry.get(s.scene.id)) return false;
    return !out.length || out.every((c) => c.disabled);
  }

  choose(index) {
    const node = this.currentNode();
    if (!node) return;
    const s = this.state;
    if (s.scene.result) return this.proceed();
    if (index === -1) {
      if (!this.isStuckEvent(this.choices().filter((c) => c.index !== -1))) return;
      s.scene = { id: 'hub', result: null };
      this.emit();
      return;
    }
    const ch = (node.choices || [])[index];
    if (!ch) return;
    let avail = choiceAvailable(s, node, ch, this);
    let zhupiLines = null;
    if (this.zhupiHiddenUsable(node, ch)) {
      avail = { ok: true };
      zhupiLines = this.spendZhupi();
    }
    if (!zhupiLines && !avail.ok && this.zhupiUsable(node, ch)) {
      avail = { ok: true };
      zhupiLines = this.spendZhupi();
    }
    if (!avail.ok) return { error: avail.reason };

    if (ch.action && ch.action !== 'choose') {
      const handler = this[`act_${ch.action}`];
      if (!handler) return;
      if (TRAVEL_ACTIONS.has(ch.action) && travelBlocked(s)) return { error: '封闭自守中，不游历、探索、出征。要出去走动，先在主界「破关出世」' };
      const res = handler.call(this, ch, node);
      // v9.7：弹出广告确认（needAd）或前置报错时，不提前白加 turn / actions 亦不提前标掉 once
      if (res && (res.needAd || res.error)) return res;
      if (WORLDLY_ACTIONS.has(ch.action)) noteDeed(s, 'worldly'); // 替故人办事，算了一桩红尘事
      s.stats.actions++;
      s.turn++;
      markChoiceTaken(s, node, ch);
      return res;
    }

    s.stats.actions++;
    s.turn++;
    markChoiceTaken(s, node, ch);

    const lines = [];
    if (zhupiLines) lines.push(...zhupiLines);
    const cost = ch.cost || {};
    if (cost.stones) {
      s.char.stones -= cost.stones;
      s.stats.goldSpent = (s.stats.goldSpent || 0) + cost.stones;
    }
    if (cost.hp) s.char.hp = Math.max(1, s.char.hp - cost.hp);
    if (cost.hpStd) s.char.hp = Math.max(1, s.char.hp - Math.max(1, fromStandard(cost.hpStd, s.char.realm, 'hp')));
    if (cost.mp) s.char.mp = Math.max(0, s.char.mp - cost.mp);
    if (cost.mpStd) s.char.mp = Math.max(0, s.char.mp - Math.max(1, fromStandard(cost.mpStd, s.char.realm, 'mp')));
    if (cost.item) removeItem(s, cost.item, 1);
    if (ch.effects) lines.push(...applyEffects(s, ch.effects, this.effectCtx()));

    let outcome = ch.outcome || null;
    if (ch.roll) {
      let p = computeRelativeRollP(ch.roll, s, contextOf(s, this), node?.minRealm || 0);
      if (String(node?.id || '').startsWith('gc_') && Number.isFinite(s.flags.__gcThreat)) p = Math.min(0.95, p + (1 - s.flags.__gcThreat) * 0.45);
      const hasKarmaMirror = isGoldenFingerActive(s, 'gf_karma_mirror') || Boolean(s.flags?.['金手指_因果融魂']);
      if (hasKarmaMirror) p += 0.06;
      p += (petBonuses(s.char).luck || 0) * 0.003;
      p = clamp(p, 0.05, hasKarmaMirror ? 0.92 : 0.90);
      const ok = this.rng.chance(p);
      outcome = (ok ? ch.roll.success : ch.roll.fail) || outcome;
      lines.push(ok ? '—— 成。' : '—— 败。');
    }

    const months = cost.month || ch.months || 0;
    if (months) lines.push(...advanceMonths(s, months, this.rng));

    const combatSpec = outcome?.combat || ch.combat;
    if (combatSpec) {
      if (isDead(s) || s.char.demon >= 100) {
        this.afterAction();
        this.emit();
        return;
      }
      const preLines = outcome?.text ? [formatText(outcome.text, s), ...lines] : lines;
      const fit = this.fitEventEnemy(combatSpec);
      const specObj = typeof fit === 'string' ? { enemy: fit } : { ...fit };
      const curNode = this.registry.get(s.scene.id);
      if (curNode?.pool === 'story' && /^(nem_|payoff_|cb_|fate_)/.test(curNode.id)) specObj.storySceneId = curNode.id;
      return this.startCombat(specObj, { lines: preLines });
    }

    const res = this.resolveOutcome(outcome, lines);
    this.afterAction();
    this.emit();
    return res;
  }

  resolveOutcome(outcome, lines = []) {
    const s = this.state;
    if (!outcome) {
      s.scene.result = { text: '', lines };
      return;
    }
    const effects = outcome.effects || {};
    if (outcome.promoteRank != null) {
      if (outcome.promoteCost) {
        const pay = Math.min(s.char.contribution, outcome.promoteCost);
        s.char.contribution -= pay;
        s.stats.contribSpent = (s.stats.contribSpent || 0) + pay;
      }
      s.char.sectRank = Math.max(s.char.sectRank || 0, outcome.promoteRank);
      const rName = sectRankName(s.char.sectId, s.char.sectRank, s.char.gender);
      const sName = this.currentSectName();
      lines.push(`【升职】升为「${sName} · ${rName}」。`);
      this.pushRumor(`【门户消息】「${s.char.name}」通过考核，升为${sName}${rName}。`);
    }
    if (outcome.missionId && s.sectBoard?.slots) {
      const slot = s.sectBoard.slots.find((x) => x.missionId === outcome.missionId);
      if (slot) slot.done = true;
      s.flags[`任务冷却:${outcome.missionId}`] = s.char.age + Math.max(12, (outcome.missionMonths || 6) * 4);
      s.counters.sect_missions_done = (s.counters.sect_missions_done || 0) + 1;
      if (outcome.remainMonths) lines.push(...advanceMonths(s, outcome.remainMonths, this.rng));
    }
    if (outcome.arenaWin) {
      s.counters.arena_win = (s.counters.arena_win || 0) + 1;
      lines.push(`【擂台】已胜 ${s.counters.arena_win} 场。`);
    }
    if (outcome.trialCooldownId) {
      s.immortalTrialCooldowns = s.immortalTrialCooldowns || {};
      s.immortalTrialCooldowns[outcome.trialCooldownId] = Math.max(s.immortalTrialCooldowns[outcome.trialCooldownId] || 0, s.char.age + 60);
    }
    if (outcome.taiyiRewrite) {
      s.counters.history_rewrites = (s.counters.history_rewrites || 0) + 1;
      s.rewrites = s.rewrites || [];
      const rIdx = s.counters.history_rewrites;
      s.rewrites.push({ key: `taiyi_retro_${rIdx}_${worldYear(s)}`, year: worldYear(s), text: '太乙逆溯时光长河，亲手抚平旧世因果缺憾' });
      lines.push(`【逆溯长河】大史改写度 +1（当前 ${Math.max(s.counters.history_rewrites, s.rewrites.length)}/3 桩）！`);
      this.pushRumor(`【万古震动】太乙道君「${s.char.name}」逆踏时光长河，强改旧纪因果！`);
    }
    if (outcome.expeditionWin) {
      lines.push(...applyExpeditionCombatWin(this, outcome.expeditionWin));
    }
    if (outcome.ladderWin) {
      const lw = outcome.ladderWin;
      if (lw.board !== 'multiverse' || lw.firstWin) {
        s.counters.ladder_wins = (s.counters.ladder_wins || 0) + 1;
      }
      if (lw.board === 'upset') {
        const up = s.ladderUpset?.[lw.realm];
        const st = up?.stages?.find((x) => x.tier === lw.tier);
        if (st) st.cleared = true;
        if (up && lw.isCrown) up.crowned = true;
        lines.push(lw.isCrown
          ? `【越阶三关全通】正面逆伐${lw.nextRealmName}名宿「${lw.targetName}」，赐称号「${lw.crownTitle}」！`
          : `【逆伐成功】跨大境击败${lw.nextRealmName}名宿「${lw.targetName}」！`);
        this.pushRumor(lw.isCrown
          ? `【五域震动】「${s.char.name}」连破本境三关逆伐${lw.nextRealmName}，得号「${lw.crownTitle}」！`
          : `【五域惊闻】「${s.char.name}」竟跨大境正面击败${lw.nextRealmName}守关名宿「${lw.targetName}」！`);
      } else if (lw.board === 'weapon') {
        const wb = s.ladderWeapon?.[lw.realm];
        let dropNote = '';
        if (wb) {
          const cap = wb.boardCapacity || 100;
          const { dropped } = applyBoardRankShift(wb, lw.rank, cap);
          wb.claimedRanks = Array.from(new Set([...(wb.claimedRanks || []), lw.rank]));
          if (lw.isCrown) wb.crowned = true;
          if (dropped.length) dropNote = `（原第 ${cap} 名「${dropped[0].name}」被挤出前 ${cap} 席）`;
        }
        const shiftedPos = lw.rank < (wb?.boardCapacity || 100) ? `，原第 ${lw.rank} 名「${lw.targetName}」顺延退居第 ${lw.rank + 1} 名` : '';
        lines.push(lw.isCrown
          ? `【器榜魁首】你以锋芒压服「${lw.weapon}」，登顶本境兵器谱第一${shiftedPos}，获称号「${lw.crownTitle}」！${dropNote}`
          : `【问剑成功】跻身兵器谱第 ${lw.rank} 名${shiftedPos}${lw.isJump ? '（身后诸强整体顺延）' : ''}！${dropNote}`);
        this.pushRumor(lw.isCrown
          ? `【兵器谱异动】「${s.char.name}」连压器榜诸强，登顶本境神兵试剑榜第一！`
          : `【器修热议】「${s.char.name}」试剑击败器榜第 ${lw.rank}「${lw.targetName}」，锋芒震动坊间！`);
      } else if (lw.board === 'bounty') {
        const bb = s.ladderBounty?.[lw.realm];
        const tg = bb?.targets?.find((t) => t.idx === lw.idx);
        if (tg) tg.slain = true;
        s.counters.bounty_kills = (s.counters.bounty_kills || 0) + 1;
        lines.push(`【黑榜销名】通缉恶修「${lw.targetName}」已伏诛，官府赏格落账！`);
        this.pushRumor(`【州府捷报】通缉黑榜恶修「${lw.targetName}」已被「${s.char.name}」当场格杀！`);
      } else if (lw.board === 'youth') {
        const cur = s.youthBoard?.brackets?.[lw.bracketId];
        let dropNote = '';
        if (cur) {
          const cap = cur.boardCapacity || 100;
          const { dropped } = applyBoardRankShift(cur, lw.rank, cap);
          if (lw.rank < (cur.bestRank || (cap + 1))) {
            cur.bestRank = lw.rank;
            cur.bestAge = lw.playerAge || Math.floor((s.char.age || 192) / 12);
          }
          cur.claimedRanks = Array.from(new Set([...(cur.claimedRanks || []), lw.rank]));
          if (lw.isCrown) cur.crowned = true;
          if (dropped.length) dropNote = `（原第 ${cap} 名「${dropped[0].name}」被挤出前 ${cap} 席）`;
        }
        if (s.youthBoard) {
          s.youthBoard.lastPressureAt = s.char.age;
          s.youthBoard.overtakenAlert = null;
        }
        s.counters.youth_ladder_wins = (s.counters.youth_ladder_wins || 0) + 1;
        const shiftedPos = lw.rank < (cur?.boardCapacity || 100) ? `，原第 ${lw.rank} 名「${lw.targetName}」顺延退居第 ${lw.rank + 1} 名` : '';
        lines.push(lw.isCrown
          ? (lw.firstCrown !== false
            ? `【骨龄榜登顶】${lw.playerAge} 岁力压 ${lw.targetAge} 岁「${lw.targetName}」（${lw.targetSubRealm}），登顶《${lw.boardName}》第一${shiftedPos}，赐绝世称号「${lw.crownTitle}」！${dropNote}`
            : `【夺回至尊】再克抢位妖孽「${lw.targetName}」，重坐《${lw.boardName}》第一宝座${shiftedPos}！${dropNote}`)
          : `【骨龄争锋大胜】跻身《${lw.boardName}》第 ${lw.rank} 名${shiftedPos}${lw.isRealmUpset ? '（跨大境斩落妖孽！）' : (lw.isYounger ? '（以幼伐长！）' : '')}！${dropNote}`);
        this.pushRumor(lw.isCrown
          ? `【五域大震】年仅 ${lw.playerAge} 岁的「${s.char.name}」${lw.isRealmUpset ? '跨大境' : ''}挑落 ${lw.targetAge} 岁【${lw.targetSubRealm}】妖孽「${lw.targetName}」，登顶《${lw.boardName}》封号「${lw.crownTitle}」！`
          : `【骨龄榜震动】${lw.playerAge} 岁的「${s.char.name}」${lw.isRealmUpset ? '逆阶' : (lw.isYounger ? '以幼伐长' : '')}击败「${lw.targetName}」（${lw.targetSubRealm}），强势杀入《${lw.boardName}》第 ${lw.rank} 名！`);
      } else if (lw.board === 'multiverse') {
        s.multiverseBoard = s.multiverseBoard || { bestRank: 13, defeated: [] };
        if (!Array.isArray(s.multiverseBoard.defeated)) s.multiverseBoard.defeated = [];
        const prevBest = s.multiverseBoard.bestRank || 13;
        if (!s.multiverseBoard.defeated.includes(lw.rank)) s.multiverseBoard.defeated.push(lw.rank);
        const improved = lw.rank < prevBest;
        s.multiverseBoard.bestRank = Math.min(prevBest, lw.rank);
        const ex = ensureExpeditionState(s);
        if (lw.rewardMerit > 0) {
          ex.merit += lw.rewardMerit;
          lines.push(`诸天星碑嘉赏：征战军功 +${lw.rewardMerit}`);
        }
        s.flags['诸天榜_上榜'] = true;
        if (s.multiverseBoard.bestRank <= 3) s.flags['诸天榜_前三'] = true;
        if (s.multiverseBoard.bestRank === 1) s.flags['诸天第一尊'] = true;
        if (lw.firstWin && lw.rank === 1) {
          lines.push(`【诸天第一尊】你横压【${lw.world}】「${lw.targetName}」，登临诸天万界天骄总榜绝对第一！`);
          this.pushRumor(`【诸天震骇】五域「${s.char.name}」跨界击碎「${lw.targetName}」神念，登临诸天万界天骄榜第一，万界共尊！`);
        } else if (lw.firstWin && improved) {
          lines.push(`【名动诸天】正面击溃【${lw.world}】「${lw.targetName}」，晋升诸天万界天骄榜第 ${lw.rank} 尊！`);
          this.pushRumor(`【诸天风闻】五域绝代妖孽「${s.char.name}」在诸天星碑斩落【${lw.world}】「${lw.targetName}」，名列诸天第 ${lw.rank} 尊！`);
        } else if (lw.firstWin) {
          lines.push(`【诸天补录】你顺手击溃诸天第 ${lw.rank} 尊「${lw.targetName}」神念（当前仍居诸天第 ${s.multiverseBoard.bestRank} 尊）。`);
        } else {
          lines.push(`【星碑切磋】你再度以神念压服诸天第 ${lw.rank} 尊「${lw.targetName}」（当前位居诸天第 ${s.multiverseBoard.bestRank} 尊）。`);
        }
      } else if (lw.board === 'defend') {
        const lad = s.ladder?.[lw.realm];
        if (lad) lad.defendWins = (lad.defendWins || 0) + 1;
        lines.push(`【卫冕成功】打退踢馆天骄「${lw.targetName}」，稳坐「${lw.boardName}」第一宝座（已卫冕 ${lad?.defendWins || 1}/3 次）！`);
        this.pushRumor(`【风云热议】「${s.char.name}」当众打退踢馆天骄「${lw.targetName}」，稳守「${lw.boardName}」第一人！`);
      } else {
        const lad = s.ladder?.[lw.realm];
        let dropNote = '';
        if (lad) {
          const cap = lad.boardCapacity || 100;
          const { dropped } = applyBoardRankShift(lad, lw.rank, cap);
          lad.claimedRanks = Array.from(new Set([...(lad.claimedRanks || []), lw.rank]));
          if (lw.isCrown) {
            lad.crowned = true;
            // v9.5：登顶万古真仙三尊谱第 1 名同步点亮金仙试炼「斩杀伐尸」，确保三尸尽斩成就与门槛完全对齐
            if (lw.realm === 9) s.flags['试炼_斩杀伐尸'] = true;
          }
          if (dropped.length) dropNote = `（原第 ${cap} 名「${dropped[0].name}」被挤出前 ${cap} 席）`;
        }
        const shiftedPos = lw.rank < (lad?.boardCapacity || 100) ? `，原第 ${lw.rank} 名「${lw.targetName}」顺延退居第 ${lw.rank + 1} 名` : '';
        lines.push(lw.isCrown
          ? (lw.firstCrown !== false
            ? `【登顶魁首】你已力压${lw.subRealmLabel || ''}「${lw.targetName}」，夺下「${lw.boardName}」第一人${shiftedPos}并获称号「${lw.crownTitle}」！${dropNote}`
            : `【重登榜首】你再次力压${lw.subRealmLabel || ''}「${lw.targetName}」，夺回「${lw.boardName}」第一宝座${shiftedPos}！${dropNote}`)
          : `【踢榜成功】跻身「${lw.boardName}」第 ${lw.rank} 名${shiftedPos}${lw.isSubUpset ? `（越层逆伐${lw.subRealmLabel || ''}！）` : (lw.isJump ? '（身后诸强整体顺延）' : '')}！${dropNote}`);
        this.pushRumor(lw.isCrown
          ? `【五域轰动】「${s.char.name}」${lw.isSubUpset ? `以${realmLabel(s.char)}越层掀翻${lw.subRealmLabel || '大圆满'}榜首，` : (lw.isJump ? '越位直挑一步登天，' : '')}当众击败「${lw.targetName}」，${lw.firstCrown !== false ? '登顶' : '夺回'}「${lw.boardName}」第一人！`
          : `【风云热议】黑马「${s.char.name}」${lw.isSubUpset ? `越层击败${lw.subRealmLabel || ''}` : '公开踢榜击败'}「${lw.targetName}」，杀入「${lw.boardName}」第 ${lw.rank} 名！`);
      }
    }
    if (outcome.ladderLoseDefend) {
      const ld = outcome.ladderLoseDefend;
      const lad = s.ladder?.[ld.realm];
      if (lad && ld.challenger) {
        const newChamp = {
          rank: 1,
          rivalId: ld.challenger.rivalId || `ld_${ld.realm}_${s.turn || 0}`,
          name: ld.challenger.name,
          gender: ld.challenger.gender === '女' ? '女' : '男',
          sectId: ld.challenger.sectId || null,
          sectName: ld.challenger.sectName,
          style: ld.challenger.style,
          realm: ld.challenger.realm ?? ld.realm,
          age: ld.challenger.age ?? Math.max(22, 24 + (ld.realm || 0) * 44),
          bornYear: ld.challenger.bornYear ?? (worldYear(s) - (ld.challenger.age ?? Math.max(22, 24 + (ld.realm || 0) * 44))),
          subRealmLabel: ld.challenger.subRealmLabel || '',
          pedigree: ld.challenger.pedigree || '',
          layer: ld.challenger.layer ?? 3,
          enemyId: ld.challenger.enemyId || 'jindan_elder',
          scaleMult: ld.challenger.scaleMult || 1.9,
          isNemesis: false,
          defeated: false,
          bypassed: false,
          boast: ld.challenger.boast || '「昔日魁首亦不过如此，这榜首宝座我便笑纳了！」',
        };
        applyBoardUsurp(lad, newChamp, 1, lad.boardCapacity || 100);
      } else if (lad) {
        lad.playerRank = 2;
      }
      s.ladderCdUntil = Math.max(s.ladderCdUntil || 0, s.char.age + 6);
      const losePosNote = lad && (lad.playerRank || 2) <= (lad.boardCapacity || 100) ? `你暂居第 ${lad.playerRank || 2} 名` : '你暂跌出榜外';
      lines.push(`【榜首易主】「${ld.challenger?.name || '踢馆者'}」夺走第一宝座，你与身后诸强顺延退后一名（${losePosNote}），待冷却结束可随时杀回去夺回！`);
      this.pushRumor(`【五域哗然】新锐「${ld.challenger?.name || '天骄'}」踢馆得手，暂代「${lad?.boardName || '风云榜'}」第一！`);
    }
    if (outcome.delveAdvance && s.delve) {
      const da = outcome.delveAdvance;
      s.delve.haulStones += da.stones || 0;
      s.delve.haulExp += da.exp || 0;
      s.delve.haulLaw += da.law || 0;
      if (da.item) s.delve.haulItems.push(da.item);
      if (da.extraItem) s.delve.haulItems.push(da.extraItem);
      if (da.kind === 'boss' || da.kind === 'boss_lethal') {
        lines.push(...this.bankDelveHaul(1, true));
      } else {
        s.delve.floor = Math.min(s.delve.maxFloor, s.delve.floor + 1);
        s.delve.log.push(`斩敌得宝（灵石 +${(da.stones || 0).toLocaleString()}），踏入第 ${s.delve.floor} 层。`);
        lines.push(`暂存战利：灵石 +${(da.stones || 0).toLocaleString()}，${ITEM_BY_ID[da.item]?.name || da.item} ×1`);
      }
    }
    if (outcome.delveEscape && s.delve) {
      lines.push(...this.bankDelveHaul(0.5, false));
    }
    if (outcome.faceSlapAttrSpend) {
      s.faceSlapAttr = s.faceSlapAttr || {};
      s.faceSlapAttr[s.char.realm] = (s.faceSlapAttr[s.char.realm] || 0) + outcome.faceSlapAttrSpend;
    }
    if (outcome.faceSlapDread?.backingId) {
      addFactionDread(s, outcome.faceSlapDread.backingId, outcome.faceSlapDread.delta || 1);
    }
    if (outcome.faceSlapSettleGrudge) {
      const doneG = settleGrudge(s, outcome.faceSlapSettleGrudge);
      if (doneG) lines.push(`【旧怨了结】${formatWorldYear(doneG.year, true)}的账已一笔勾销。`);
    }
    if (outcome.faceSlapRecordGrudge && s.faceSlap) {
      recordGrudge(s, s.faceSlap, outcome.faceSlapRecordGrudge);
    }
    if (outcome.faceSlapEscalate && s.faceSlap) {
      s.faceSlap.stage = 'elder';
      lines.push('【风波升级】打了小的来了老的，对方的靠山闻讯杀到。');
    } else if (outcome.faceSlapClear) {
      s.faceSlap = null;
    }
    if (outcome.ending) {
      if (effects && Object.keys(effects).length) {
        lines.push(...applyEffects(s, effects, this.effectCtx()));
      }
      const cause = { kind: 'event' };
      const endingId = outcome.dynamicAscend ? this.pickNaturalEnding(cause) : outcome.ending;
      s.scene.result = { text: formatText(outcome.text, s) || '', lines, ending: endingId, goto: null };
      this.finishEnding(endingId, cause);
      return;
    }
    if (effects && Object.keys(effects).length) {
      let scaledEffects = effects;
      const curEv = s.scene?.id ? this.registry.get(s.scene.id) : null;
      if (curEv && (s.char.realm || 0) >= 3) {
        scaledEffects = { ...effects };
        if (typeof scaledEffects.exp === 'number' && scaledEffects.exp > 0) {
          const minExpFloor = Math.round(monthlyExp(s) * 0.45);
          if (scaledEffects.exp < minExpFloor) scaledEffects.exp = minExpFloor;
        }
        if (typeof scaledEffects.stones === 'number' && scaledEffects.stones > 0) {
          const pm = REALMS[s.char.realm]?.powerMult || 1;
          const minStoneFloor = Math.round(35 * Math.pow(pm, 0.45));
          if (scaledEffects.stones < minStoneFloor) scaledEffects.stones = minStoneFloor;
        }
      }
      lines.push(...applyEffects(s, scaledEffects, this.effectCtx()));
    }
    recomputeDerived(s.char);
    s.scene.result = {
      text: formatText(outcome.text, s),
      lines,
      goto: outcome.goto || null,
      returnTo: outcome.returnTo || null,
      returnMeta: outcome.returnMeta || null,
      fx: outcome.fx || null,
    };
    if (outcome.log) this.pushLog(outcome.log);
  }

  proceed() {
    const s = this.state;
    const result = s.scene.result;
    if (!result) return;
    if (result.ending || s.flags.finished) {
      s.scene = { id: 'ending', result: null };
      this.emit();
      return;
    }
    const goto = result.goto;
    const returnTo = result.returnTo;
    const extra = result.returnMeta || null;
    s.scene.result = null;
    if (!goto) s.currentHistoryKey = null;
    if (goto) {
      this.openScene(goto);
    } else if (returnTo && !(returnTo === 'cave' && canBreakthrough(s.char) && bottleneckStatus(s).ok)) {
      s.scene = { id: returnTo, result: null, ...(extra || {}) };
    } else {
      s.scene = { id: 'hub', result: null };
    }
    this.afterAction();
    this.emit();
  }

  openScene(id) {
    const s = this.state;
    if (id === 'hub') { s.scene = { id: 'hub', result: null }; return; }
    const node = this.registry.get(id);
    if (!node) {
      console.warn('未找到节点', id);
      s.scene = { id: 'hub', result: null };
      return;
    }
    s.scene = { id, result: null };
    if (node.once) s.flags[`ev:${id}`] = true;
    if (node.pool === 'story') s.flags[`story:${id}`] = true;
    if (['wild', 'world', 'sect', 'inner'].includes(node.pool)) recordRecentEvent(s, node);
    if (node.onEnter) {
      const lines = applyEffects(s, node.onEnter, this.effectCtx());
      if (lines.length) s.scene.lines = lines;
    }
    // 归来清算时对方会认出你的修为：敛息着的话，此刻主动散去敛息（文中交代一句）
    if (node.revealsRealm && s.char.auraStance === 'hide') {
      s.char.auraStance = 'normal';
      s.scene.preface = '你散去敛息，不再藏着修为。';
    }
    s.stats.events++;
    s.stats.encounters = (s.stats.encounters || 0) + 1;
    this.pushLog(node.title || id);
  }

  openEvent(ev) {
    if (!ev) return;
    this.openScene(ev.id);
  }

  effectCtx() {
    return {
      rng: this.rng,
      unlockAchievement: (id) => this.unlockAchievement(id),
    };
  }

  currentSectName() {
    const c = this.state?.char;
    if (!c?.sectId) return '散修';
    if (c.sectId === 'player_sect') return c.playerSectName || `${c.name}道宗`;
    return SECT_BY_ID[c.sectId]?.name || '门户';
  }

  autoEquipIfSpace(techObj) {
    const c = this.state.char;
    c.equippedTechs = c.equippedTechs || [];
    if (this.state.meta && techObj?.id) {
      this.state.meta.techniquesSeen = Array.from(new Set([...(this.state.meta.techniquesSeen || []), techObj.id]));
    }
    if (c.equippedTechs.length < maxTechSlots(c.realm) && !c.equippedTechs.includes(techObj.id)) {
      c.equippedTechs.push(techObj.id);
      c._manualUnequip = false;
      return true;
    }
    return false;
  }

  refineStoneCost() {
    const s = this.state;
    const c = s.char;
    const lvl = c.artifactLevel || 0;
    const immortalRaw = lvl === 9 ? 14000000 : lvl === 10 ? 48000000 : lvl >= 11 ? 150000000 : null;
    const raw = immortalRaw != null ? immortalRaw : (260 + lvl * 420) * Math.pow(2.05, Math.max(0, lvl));
    const craftDisc = 1 - Math.min(0.4, sectPerks(c).craft || 0);
    const fireDisc = c.rootId === 'huo' ? 0.85 : 1;
    const eraDisc = 1 - (currentWorldEra(s).refineDiscount || 0);
    return Math.max(80, Math.round(raw * craftDisc * fireDisc * eraDisc));
  }

  availableRefineWorth() {
    const s = this.state;
    let matWorth = 0;
    for (const id of REFINE_MATS_BY_PRICE) {
      const cnt = itemCount(s, id);
      if (cnt > 0 && refineMatUsable(s, id)) matWorth += cnt * refineMatWorth(s, id, this);
    }
    return (s.char.stones || 0) + matWorth;
  }

  /* ---------------- 支柱一：洞府修行（功法槽位 / 丹方 / 法宝 / 灵脉 / 灵兽 / 智能闭关 / 讲道收徒） ---------------- */

  act_openCave() {
    this.state.scene = { id: 'cave', result: null };
    this.emit();
  }

  buildCaveNode() {
    const s = this.state;
    const c = s.char;
    const lid = defaultLawFor(c);
    const law = LAW_BY_ID[lid];
    const lawLvl = c.laws?.[lid] || 0;
    const active = activeTechniques(c);
    const slots = maxTechSlots(c.realm);
    const conflict = techAlignmentConflict(c);
    const bnCave = bottleneckStatus(s);
    const choices = [
      // 修为已满：洞府里直接给出破境入口，不必先退回主界面
      ...(canBreakthrough(c) ? [{
        id: 'cave_breakthrough',
        label: bnCave.ok ? '冲击境界' : '冲击境界（瓶颈未解）',
        hint: bnCave.ok ? '修为已满，可以冲关' : (bnCave.missing[0] || '瓶颈未解'),
        action: 'breakthrough',
        effect: 'primary',
      }] : []),
      { id: 'cultivate', label: '修炼半年', hint: '花半年攒修为，顺带回两成气血和灵力', action: 'cultivate', params: { months: 6, returnTo: 'cave' }, effect: 'quiet' },
      ...(seclusionChoice(s, { inCave: true }) ? [seclusionChoice(s, { inCave: true })] : []),
      { id: 'comprehend', label: `参悟${law?.name || '大道'}`, hint: `半年 · ${(c.attrs.悟性 >= 30 + c.realm * 18 && c.attrs.道心 >= 30 + c.realm * 18) ? '悟性、道心已到这一境的上限，只涨' : '悟性、道心各涨一两点，'}${law?.name || '大道'}感悟加深（现在：${LAW_STAGES[lawLvl]}），心魔 -2`, action: 'comprehend', params: { returnTo: 'cave' } },
      ...(c.realm >= 4 ? [{
        id: 'comprehend_deep',
        label: `十载深度悟道 · 专参${law?.name || '大道'}`,
        hint: `十年 · 一次完成 20 轮大道印证，${law?.name || '大道'}感悟大涨，心魔 -30，并连掷重大顿悟机缘`,
        action: 'comprehendDeep',
        params: { returnTo: 'cave' },
        disabled: conflict.conflict || (c.lifespan - c.age) <= 180,
        reason: conflict.conflict ? '正邪功法相冲，须先调整功法' : '余寿不足十五年，不宜十载长悟',
      }] : []),
      { id: 'law_focus', label: `切换参悟法则（已圆满 ${fullLawCount(c)} 道）`, hint: `当前主修「${law?.name || '剑道'}·${LAW_STAGES[lawLvl]}」，可自由切换十道天地法则冲击多法圆满`, action: 'openLawFocus' },
      // v10 仙身已成：大罗洞府里直接去仙界
      ...(c.realm >= 12 && s.meta?.xian ? [{ id: 'open_xian', label: '前往仙界', hint: '仙身已成。仙界一日，凡界千年；那边没有闭关，靠天时、官职和差事一天天修', action: 'openXian', effect: 'primary' }] : []),
      ...(c.realm >= 9 ? [{
        id: 'immortal_trials',
        label: '仙道试炼 · 问道真极',
        hint: c.realm >= 12 ? '大罗极境可与太初道影切磋印证' : `查看并挑战「${REALMS[c.realm + 1]?.name}」专属仙道试炼（斩三尸 / 逆末法 / 镇遗老 / 斩劫主）`,
        action: 'openImmortalTrials',
        effect: 'primary',
      }] : []),
      {
        id: 'tech_equip',
        label: `功法（${active.length}/${slots}）`,
        hint: conflict.conflict ? '正邪相冲，需要调整' : `已学 ${c.techniques.length} 部 · 选哪几部在用`,
        action: 'openTechEquip',
      },
      {
        id: 'aura_stance',
        label: `修为外露：${AURA_STANCES[c.auraStance || 'normal']?.name || '如实显露'}`,
        hint: `${stanceHint(c)} · 点一下换成「${AURA_STANCES[nextStance(c)].name}」`,
        action: 'cycleAuraStance',
      },
      ...['wuxing', 'taisu'].map((kind) => {
        const plan = this.xisuiPlan(kind);
        if (!plan.show) return null;
        return {
          id: `xisui_${kind}`,
          label: kind === 'wuxing' ? '洗髓灵台 · 五行归藏' : '洗髓灵台 · 太素破茧',
          hint: plan.ok ? `${plan.costText} · 成功约 ${Math.round(plan.p * 100)}% · 失败${plan.failText}` : plan.reason,
          action: 'xisuiTransform',
          params: { kind },
          disabled: !plan.ok,
          reason: plan.reason,
          effect: plan.ok ? 'primary' : '',
        };
      }).filter(Boolean),
      { id: 'open_alchemy', label: '开炉炼丹', hint: '照丹方炼破境、疗伤丹', action: 'openAlchemy' },
      { id: 'open_garden', label: `药园（${gardenPlotCount(c)} 块地）`, hint: gardenSummary(this.state), action: 'openGarden' },
      ...(this.state.calamity?.type ? [{ id: 'open_calamity_prep', label: `大劫筹备 · ${GC_TYPES[this.state.calamity.type].name}`, hint: `约 ${yearsUntil(this.state)} 年后到 · 已备 ${prepStatus(this.state, regionVein(this.state, c.regionId)).filter((p) => p.ok).length}/3`, action: 'openCalamityPrep', effect: 'primary' }] : []),
      ...(veinsOn(this.state) ? [{ id: 'open_vein_care', label: '养脉注灵', hint: veinLine(this.state, c.regionId), action: 'openVeinCare' }] : []),
    ];
    const heartOmen = this.state.calamity?.type === 'heart' && !this.state.calamity.done?.calm;
    if (c.demon > 0 || c.injuries > 0 || heartOmen) {
      choices.push({ id: 'settle', label: heartOmen ? '静养（心魔劫的准备）' : '静养', hint: `三个月 · 心魔降 5 到 11 点，内伤好一处（现在心魔 ${Math.round(c.demon)}、内伤 ${c.injuries || 0} 处）`, action: 'settle', params: { returnTo: 'cave' } });
    }
    const lvl = c.artifactLevel || 0;
    const maxArtLvl = c.realm >= 9 ? ARTIFACT_TIERS.length - 1 : 9;
    const refineCost = this.refineStoneCost();
    const totalRefineWorth = this.availableRefineWorth();
    choices.push({
      id: 'refine',
      label: lvl >= 9 && c.realm >= 9 ? `仙器重铸（${lvl}阶）` : `祭炼法宝（${lvl}阶）`,
      hint: lvl >= maxArtLvl
        ? (c.realm < 9 ? '凡间祭炼已达九阶极境，证就真仙后可重铸 10~12 阶仙器' : '本命仙兵已臻十二阶鸿蒙极境')
        : `三个月 · 花 ${refineCost.toLocaleString()} 灵石（有炼器材料先抵）${isNewRulesRun(s) ? ` · 另需${refineKeyMatText(lvl)}` : ''} · 可能失败 · 攻、术、防各升约 ${Math.max(1, Math.round((Math.pow((1 + (lvl + 1) * 0.08) / (1 + lvl * 0.08), BUILD_WEIGHT) - 1) * 100))}%`,
      action: 'openForge',
      params: { returnTo: 'cave' },
      disabled: lvl >= maxArtLvl || totalRefineWorth < refineCost,
      reason: lvl >= maxArtLvl
        ? (c.realm < 9 ? '凡间限祭炼至九阶，证仙后开放仙器重铸' : '法宝已到十二阶顶峰')
        : `灵石与灵材不足，需折合 ${refineCost.toLocaleString()} 灵石`,
    });

    const cLvl = c.caveLevel || 1;
    const maxCaveLvl = c.realm >= 9 ? 12 : 9;
    const realmCaveCap = caveCapForRealm(c.realm);
    const caveCost = CAVE_UPGRADE_COSTS[cLvl] || 0;
    const curArrayQi = CAVE_LINGQI_BONUS[cLvl] || 0;
    const nextArrayQi = CAVE_LINGQI_BONUS[Math.min(12, cLvl + 1)] || curArrayQi;
    // v9.8.1 重铸根基：新规矩的一世，道基不够天道或金丹不够九纹时的回头路
    for (const rb of this.rebuildOptions()) choices.push(rb);
    choices.push({
      id: 'upgrade_cave',
      label: cLvl >= maxCaveLvl
        ? (c.realm < 9 ? '洞府聚灵阵（凡间九阶已满）' : '仙脉洞天（已到十二阶）')
        : `${cLvl >= 9 ? '扩建仙脉洞天' : '升级洞府聚灵阵'}（${cLvl}→${cLvl + 1}阶）`,
      hint: cLvl >= maxCaveLvl
        ? (c.realm < 9
          ? `凡间聚灵大阵已达九阶（证仙后可开辟 10~12 阶仙脉洞天，冲关局部聚灵 +${curArrayQi}）`
          : `十二阶仙脉洞天已成（冲关局部聚灵 +${curArrayQi}，末法纪元亦可洞天自给）`)
        : `耗 ${caveCost.toLocaleString()} 灵石 · 冲关局部聚灵 +${nextArrayQi}${cLvl >= 9 ? ' · 开辟仙家洞天大幅提速' : '（6阶起可强聚灵机冲化神）'}`,
      action: 'upgradeCave',
      disabled: cLvl >= maxCaveLvl || cLvl >= realmCaveCap || c.stones < caveCost,
      reason: cLvl >= maxCaveLvl
        ? (c.realm < 9 ? '凡间限九阶，证真仙后可开辟仙脉洞天' : '已臻十二阶仙脉洞天')
        : cLvl >= realmCaveCap
          ? `${REALMS[c.realm]?.name}修为镇不住更大的聚灵阵（当前境界至多 ${realmCaveCap} 阶）`
          : `需 ${caveCost.toLocaleString()} 灵石`,
    });

    if (isGoldenFingerActive(s, 'gf_panel')) {
      const panelAsc = isGoldenFingerAscended(s, 'gf_panel');
      const convertCost = Number.isFinite(needExp(c)) ? Math.max(80, Math.round(needExp(c) * 0.25)) : 0;
      const canConvert = c.realm >= REALMS.length - 1 ? c.stones >= 500000 : c.exp >= convertCost;
      choices.push({
        id: 'panel_convert',
        label: `${panelAsc ? '问道玉碟' : '修仙面板'} · 面板加点`,
        hint: c.realm >= REALMS.length - 1
          ? '不耗月数 · 耗 500,000 灵石推演天机，定向点亮短板属性 +2 与主修法则感悟 +120'
          : `不耗月数 · 耗当前修为 ${convertCost.toLocaleString()} 点，定向转化为短板属性 +2 与主修法则感悟 +90`,
        action: 'panelConvert',
        params: { returnTo: 'cave' },
        disabled: !canConvert,
        reason: c.realm >= REALMS.length - 1 ? '需 500,000 灵石' : `需当前修为满 ${convertCost.toLocaleString()} 点`,
      });
    }

    // v10.0.12 有了灵兽才出现的「喂养」排在面板加点后面（玩家反馈：喂养把面板加点挤出屏幕）
    if (c.petId && PET_BY_ID[c.petId]) {
      const pLvl = c.petLevel || 1;
      const petCap = maxPetLevel(c);
      const petCost = pLvl >= 5
        ? Math.round(80000 * Math.pow(2.9, pLvl - 5))
        : Math.round(600 * Math.pow(3.2, pLvl - 1));
      const coreItem = pLvl >= 7 ? 'yuwaixinghe' : 'yaoshou_neidan';
      const coreNeed = pLvl >= 7 ? Math.max(1, pLvl - 6) : pLvl;
      const coreName = ITEM_BY_ID[coreItem]?.name || coreItem;
      const haveCores = itemCount(s, coreItem);
      const canFeed = pLvl < petCap && haveCores >= coreNeed && c.stones >= petCost;
      choices.push({
        id: 'feed_pet',
        label: pLvl >= petCap
          ? `${PET_BY_ID[c.petId].name}（已到${petCap}阶）`
          : `${pLvl >= 5 ? '仙兽蜕变 · ' : '喂养'}${PET_BY_ID[c.petId].name}（${pLvl}→${pLvl + 1}阶）`,
        hint: pLvl >= petCap
          ? (petCap >= 10 ? '本命仙兽已臻十阶真灵极境' : '灵兽已到五阶顶峰')
          : `需${coreName} ×${coreNeed}（有 ${haveCores}）与 ${petCost.toLocaleString()} 灵石 · 攻防灵石与天劫护道同步跃升`,
        action: 'feedPet',
        disabled: !canFeed,
        reason: pLvl >= petCap ? '已到顶阶' : `需${coreName} ×${coreNeed} 与 ${petCost.toLocaleString()} 灵石`,
      });
    }

    if (c.realm >= 4) {
      const ex = ensureExpeditionState(s);
      choices.push({
        id: 'open_expedition_cave',
        label: `域外征战 · 出征星海与边关（军功 ${ex.merit.toLocaleString()}）`,
        hint: '五大递进战区 · 推进/突袭斩首/战地巡查，以战养道加速小境界打磨并赢取仙材',
        action: 'openExpedition',
        params: { expView: 'zones', from: 'cave' },
        disabled: travelBlocked(s),
        reason: '封闭自守中：要出征，先在主界「破关出世」',
      });
    }
    if (c.realm >= 1) {
      const discCap = (c.realm + 1) * 6;
      const discNow = s.counters.disciples || 0;
      choices.push(
        { id: 'preach', label: '开坛讲道', hint: `三个月 · 道心 +1，声望 +${10 + c.realm * 6}，法则感悟略增`, action: 'preach' },
        {
          id: 'recruit_disciple',
          label: '收徒',
          hint: `三个月 · 收一到两名弟子，声望上涨（现有 ${discNow} / ${discCap} 人）`,
          action: 'recruitDisciple',
          disabled: discNow >= discCap,
          reason: `本境门下已满 ${discCap} 人`,
        },
      );
    }
    if (isGoldenFingerActive(s, 'gf_bottle')) {
      const bottleAsc = isGoldenFingerAscended(s, 'gf_bottle');
      choices.push({
        id: 'bottle_ripen',
        label: bottleAsc ? '以「岁华瓶」凝炼仙露催珍' : `用${GOLDEN_FINGER_BY_ID.gf_bottle?.name || '机缘'}催熟灵草`,
        hint: bottleAsc
          ? '不耗月数 · 耗千年灵草 ×1 凝先天光阴露，得域外星核/虚空晶/法则残片与光阴感悟；无草则先凝千年灵草（冷却 3 年）'
          : '不耗月数 · 有百年灵草就把它催成丹药并涨修为；没有就先凝出一株百年灵草（冷却 6 月）',
        action: 'bottleRipen',
        params: { returnTo: 'cave' },
      });
    }
    const caveLifeAlert = lifespanAlert(c);
    if ((caveLifeAlert.level === 'warn' || caveLifeAlert.level === 'critical') && !s.flags?.adLifespanExtended && this.isAdReady()) {
      const extendYrs = Math.max(25, Math.min(300, Math.round((REALMS[c.realm]?.lifespan || 120) * 0.25)));
      choices.push({
        id: 'ad_lifespan_extend',
        label: `向天借寿 · 燃魂续命（+${extendYrs}年）`,
        hint: `${caveLifeAlert.level === 'critical' ? '大限将至' : '寿元预警'} · 看视频续命 ${extendYrs} 年、满血愈伤并获十年顿悟提速（每世限 1 次）`,
        action: 'adLifespanExtend',
        effect: 'primary',
        urgent: caveLifeAlert.level === 'critical',
      });
    }
    if (c.rootId === 'xue' && c.realm < REALMS.length - 1) {
      choices.push({
        id: 'blood_cultivate', label: '燃血秘修', hint: '三个月 · 掉两成多气血、心魔 +3，换五个多月的修为',
        action: 'bloodCultivate', params: { returnTo: 'cave' },
        require: 'char.hp > char.maxHp * 0.35', requireHint: '气血不足，强行燃血恐伤本源',
      });
    }
    if (c.realm >= 3 && !s.flags.开宗立派) {
      choices.push({
        id: 'found_sect',
        label: '开宗立派',
        hint: c.sectId && (c.sectRank || 0) < 5 ? '须先离开原门户，或升到最高职阶' : '耗 10,000 灵石 · 自立门户，收门徒、收月贡',
        action: 'foundSect',
        disabled: (Boolean(c.sectId) && (c.sectRank || 0) < 5) || c.stones < 10000,
        reason: c.sectId && (c.sectRank || 0) < 5 ? '须先离开原门户，或升到最高职阶' : '需 10,000 灵石',
      });
    }
    if (tidesOn(s) && (c.realm || 0) >= REALMS.length - 1) {
      const tc = this.transcendInfo();
      choices.push({
        id: 'transcend',
        label: '破界超脱',
        hint: tc.ready
          ? `合三道印记破开这一界 · 劫威 ${Math.round(tc.threat * 100)}%（印记越多越弱）· 胜则超脱本世，轮回点另加；败则折寿六千年，一千年内不能再试`
          : tc.reason,
        action: 'transcend',
        effect: tc.ready ? 'primary' : '',
        disabled: !tc.ready,
        reason: tc.reason,
      });
    }
    const earlyReset = worldYear(s) < 5 && (c.realm || 0) === 0 && (s.stats?.kills || 0) === 0 && (s.rewrites || []).length === 0;
    choices.push({
      id: 'bingjie',
      label: c.realm >= 2 ? '兵解重来' : '结束这一世，重来',
      hint: earlyReset
        ? '主动结束此世重开（入世不足 5 载且未筑基，不计基础轮回积分）'
        : '主动结束这一世，结算轮回积分并带着轮回手札回到第一年重新开始',
      action: 'bingjie',
    });
    choices.push({ id: 'back_hub', label: '出洞府', hint: '回主界', action: 'backHub' });

    const needText = Number.isFinite(needExp(c)) ? needExp(c).toLocaleString() : '∞';
    const life = lifespanAlert(c);
    const lp = breakthroughLingqiPlan(s);
    const caveBn = bottleneckStatus(s);
    const arrayLine = `\n洞府聚灵阵：${cLvl} 阶（修炼 +${Math.round((cLvl - 1) * 18)}%，冲关局部聚灵 +${lp.caveBonus}${lp.sectBonus ? ` · 宗门大阵 +${lp.sectBonus}` : ''}${lp.regionBonus ? ` · 地脉福地 +${lp.regionBonus}` : ''}）`;
    const epiphanyLine = s.buffs?.majorEpiphany
      ? `\n【重大顿悟 · ${s.buffs.majorEpiphany.title}】神念直契太虚，下次冲关无视当世灵气不足且成算 +12%！`
      : '';
    const onlyQiBlocked = canBreakthrough(c) && !caveBn.ok && (caveBn.missing || []).length > 0 && caveBn.missing.every((m) => String(m).includes('灵气'));
    const canWaitQi = onlyQiBlocked && hasFutureLingqiRecovery(s, lp.nextRealm);
    const arrayStepTip = lp.neededCaveLevel
      ? `升级洞府聚灵阵至 ${lp.neededCaveLevel} 阶强聚灵机`
      : '本境聚灵阵已到头，可移居高灵福地或借宗门大阵';
    const lingqiGuideLine = (canBreakthrough(c) && !caveBn.ok && !lp.naturalEnough)
      ? `\n\n【破局指引】当前修为已满，不必枯等数百年灵潮——你可以：① ${arrayStepTip}；② 在洞府多次「参悟」求得重大顿悟或将法则参悟至「${LAW_STAGES[lp.neededLawStage]}」以道强破；③ 出门结交好友、助故人破境、闯五域榜攒灵石与机缘！`
      : '';
    // 仅当仅缺天地灵气且本纪余年尚有灵潮回升时，才展示「闭关静候灵潮」
    if (canWaitQi) {
      choices.splice(1, 0, {
        id: 'seclusion_wait_qi',
        label: '闭关静候灵潮',
        hint: '若想跳过岁月等待天地灵气回升，可闭关推进年代（遇大事/寿元警讯自动出关）',
        action: 'seclusion',
      });
    }
    const mExpNow = monthlyExp(s);
    const expLine = c.realm >= REALMS.length - 1
      ? '大罗极境 · 修为已臻此世圆满'
      : `修为 ${Math.floor(c.exp).toLocaleString()} / ${needText}（每月 +${mExpNow.toLocaleString()}）`;
    return {
      id: 'cave',
      title: `洞府静室 · ${cLvl}阶聚灵阵`,
      text: `${expLine}${arrayLine}${epiphanyLine}${lingqiGuideLine}${life.level !== 'ok' ? `\n\n【${life.level === 'critical' ? '大限将至' : '寿元不多'}】${life.text}` : ''}${conflict.conflict ? '\n【功法相冲】正邪功法同修，闭关易生心魔、破境变难，请先调整在用功法。' : ''}`,
      choices,
      subhub: true,
    };
  }

  act_openLawFocus() {
    this.state.scene = { id: 'lawFocus', result: null };
    this.emit();
  }

  act_setMainLaw(ch = {}) {
    const lid = ch?.params?.lawId;
    const def = lid ? LAW_BY_ID[lid] : null;
    if (!def) return;
    const c = this.state.char;
    c.mainLawId = lid;
    c.lawExps = c.lawExps || {};
    c.lawExp = c.lawExps[lid] || 0;
    this.state.scene.result = {
      text: `你调整静室阵纹与呼吸节奏，将此后洞府参悟的重心转入【${def.name}法则】（当前：${LAW_STAGES[c.laws?.[lid] || 0]}）。\n\n${def.desc}`,
      lines: [`主修法则已切换为「${def.name}」`],
      returnTo: 'cave',
    };
    this.emit();
  }

  buildLawFocusNode() {
    const s = this.state;
    const c = s.char;
    const curId = defaultLawFor(c);
    const fullCnt = fullLawCount(c);
    const lines = [
      `十道天地法则各有玄妙。踏入真仙之上后，冲击金仙须 2 道法则圆满、冲击太乙须 3 道法则圆满、冲击大罗须 5 道法则圆满。`,
      `当前主修：【${LAW_BY_ID[curId]?.name || curId}】（${LAW_STAGES[c.laws?.[curId] || 0]}） · 已圆满法则：${fullCnt} / ${LAWS.length} 道。`,
    ];
    const choices = LAWS.map((l) => {
      const lvl = c.laws?.[l.id] || 0;
      const exp = c.lawExps?.[l.id] || 0;
      const need = lvl < LAW_STAGES.length - 1 ? 60 * (lvl + 1) * (lvl + 1) : 0;
      const isCur = l.id === curId;
      return {
        id: `law_${l.id}`,
        label: `${isCur ? '★ ' : ''}${l.name} · ${LAW_STAGES[lvl]}`,
        hint: lvl >= LAW_STAGES.length - 1
          ? `已臻圆满 · ${l.desc}`
          : `进度 ${exp}/${need} · ${l.desc}`,
        action: 'setMainLaw',
        params: { lawId: l.id },
        effect: isCur ? 'primary' : undefined,
      };
    });
    choices.push({ id: 'back_cave', label: '返回洞府', hint: '回静室', action: 'openCave' });
    return {
      id: 'lawFocus',
      title: '参悟大道 · 选择主修法则',
      text: lines.join('\n\n'),
      choices,
      subhub: true,
    };
  }

  act_openImmortalTrials() {
    this.state.scene = { id: 'immortalTrials', result: null };
    this.emit();
  }

  buildImmortalTrialsNode() {
    const s = this.state;
    const c = s.char;
    const r = c.realm || 0;
    const okMark = (done) => (done ? '✅ 已成' : '⬜ 未过');
    const summary = [
      `【真仙 → 金仙（斩三尸证不朽）】`,
      `· 斩执念尸：${okMark(isImmortalTrialDone(s, 'jinxian_zhishi'))}`,
      `· 斩杀伐尸：${okMark(isImmortalTrialDone(s, 'jinxian_shashi'))}`,
      `· 九转金仙丹：${hasItem(s, 'jiuzhuan_jinxian_dan') ? '✅ 已有' : '⬜ 未备（丹房以渡劫玄黄丹+法则残片+域外星核炼制，或第2400年域外天魔大事件斩魔将直得）'}`,
      ``,
      `【金仙 → 太乙（超脱末法收万道）】`,
      `· 逆抗末法：${okMark(isImmortalTrialDone(s, 'taiyi_mofa'))}`,
      `· 镇压古仙遗老：${okMark(isImmortalTrialDone(s, 'taiyi_elder'))}`,
      `· 太乙混元果：${hasItem(s, 'taiyi_hunyuan_guo') ? '✅ 已有' : '⬜ 未备（丹房炼制或首胜上古金仙遗老）'}`,
      ``,
      `【太乙 → 大罗（一证永证超纪元）】`,
      `· 斩纪元劫主：${okMark(isImmortalTrialDone(s, 'daluo_lord'))}`,
      `· 改写大史：${Math.max(s.counters?.history_rewrites || 0, (s.rewrites || []).length)}/3 桩 · 待报旧怨：${(s.grudges || []).filter((g) => g.status === 'owe').length} 笔`,
      `· 鸿蒙紫气：${hasItem(s, 'hongmeng_ziqi') ? '✅ 已有' : '⬜ 未备（丹房炼制或首胜纪元劫主）'}`,
    ];
    s.immortalTrialCooldowns = s.immortalTrialCooldowns || {};
    const cdYears = (tid) => Math.max(0, Math.ceil(((s.immortalTrialCooldowns[tid] || 0) - c.age) / 12));
    const choices = [];
    if (r >= 9) {
      const cd1 = cdYears('jinxian_zhishi');
      choices.push({
        id: 'trial_zhishi',
        label: `斩执念尸 · 战真仙执念镜像${cd1 > 0 ? `（冷却 ${cd1} 年）` : (isImmortalTrialDone(s, 'jinxian_zhishi') ? '（已过，可再战）' : '')}`,
        hint: '三月 · 非致死斗法（真仙巅峰心魔镜像）· 首胜点亮「斩执念尸」并获域外星核 ×1 与大额法则感悟',
        action: 'startImmortalTrial',
        params: { trialId: 'jinxian_zhishi' },
        disabled: cd1 > 0,
        reason: `识海余波未散，还需静养 ${cd1} 年`,
      });
      const cd2 = cdYears('jinxian_shashi');
      choices.push({
        id: 'trial_shashi',
        label: `斩杀伐尸 · 战域外天魔将${cd2 > 0 ? `（冷却 ${cd2} 年）` : (isImmortalTrialDone(s, 'jinxian_shashi') ? '（已过，可再战）' : '')}`,
        hint: '三月 · 非致死斗法（真仙绝巅域外魔将）· 首胜点亮「斩杀伐尸」并获炼制九转金仙丹全套主材',
        action: 'startImmortalTrial',
        params: { trialId: 'jinxian_shashi' },
        disabled: cd2 > 0,
        reason: `界隙刚闭，还需 ${cd2} 年方可再寻踪迹`,
      });
    }
    if (r >= 10) {
      const mofaDone = isImmortalTrialDone(s, 'taiyi_mofa');
      const mofaConflict = techAlignmentConflict(c).conflict;
      const mofaLowHp = c.hp < c.maxHp * 0.5;
      const mofaHighDemon = (c.demon || 0) >= 40;
      const mofaLowLife = (c.lifespan - c.age) <= 240;
      const mofaBlocked = mofaDone || mofaConflict || mofaLowHp || mofaHighDemon || mofaLowLife;
      const mofaReason = mofaDone
        ? '已渡过末法淬道试炼'
        : mofaConflict
          ? '正邪功法相冲，须先调整功法'
          : mofaLowHp
            ? '气血不足五成，须先调息'
            : mofaHighDemon
              ? '心魔达 40 以上，须先静养清心'
              : '余寿不足二十年，难以支撑封灵十年';
      choices.push({
        id: 'trial_mofa',
        label: `绝灵淬道 · 逆抗末法试炼${mofaDone ? '（已过）' : ''}`,
        hint: '耗十年静室封灵硬承枯寂 · 需无功法相冲、气血过半、心魔低于40、余寿逾20年，道心≥175或光阴法则≥4或混沌灵根必成',
        action: 'startImmortalTrial',
        params: { trialId: 'taiyi_mofa' },
        disabled: mofaBlocked,
        reason: mofaReason,
      });
      const cd4 = cdYears('taiyi_elder');
      choices.push({
        id: 'trial_elder',
        label: `镇压古仙遗老 · 战上古金仙${cd4 > 0 ? `（冷却 ${cd4} 年）` : (isImmortalTrialDone(s, 'taiyi_elder') ? '（已过，可再战）' : '')}`,
        hint: '半年 · 非致死斗法（金仙巅峰上古遗老）· 首胜点亮「镇压古仙遗老」并获太乙混元果 ×1 与域外星核',
        action: 'startImmortalTrial',
        params: { trialId: 'taiyi_elder' },
        disabled: cd4 > 0,
        reason: `古仙残影需 ${cd4} 年方可重聚`,
      });
    }
    if (r >= 11) {
      const cd5 = cdYears('daluo_lord');
      choices.push({
        id: 'trial_lord',
        label: `问道纪元 · 战纪元劫主${cd5 > 0 ? `（冷却 ${cd5} 年）` : (isImmortalTrialDone(s, 'daluo_lord') ? '（已过，可再战）' : '')}`,
        hint: '半年 · 非致死斗法（太乙绝巅纪元劫主）· 首胜点亮「斩纪元劫主」并获鸿蒙紫气 ×1',
        action: 'startImmortalTrial',
        params: { trialId: 'daluo_lord' },
        disabled: cd5 > 0,
        reason: `万载劫云需 ${cd5} 年方可再凝`,
      });
      const curRewrites = Math.max(s.counters?.history_rewrites || 0, (s.rewrites || []).length);
      if (curRewrites < 3) {
        const cdRew = cdYears('taiyi_rewrite');
        choices.push({
          id: 'trial_rewrite',
          label: `逆溯时光 · 补全大史改写度（当前 ${curRewrites}/3）${cdRew > 0 ? ` · 冷却 ${cdRew} 年` : ''}`,
          hint: '一年 · 耗费太乙本源踏入时光长河逆战旧纪道影，胜出可补全 1 桩大史改写度',
          action: 'startImmortalTrial',
          params: { trialId: 'taiyi_rewrite' },
          disabled: cdRew > 0 || (c.lifespan - c.age) <= 120,
          reason: cdRew > 0 ? `长河反噬未平，还需 ${cdRew} 年` : '余寿不足十年，不宜逆溯长河',
        });
      }
    }
    if (r >= 12) {
      const cd6 = cdYears('daluo_echo');
      choices.push({
        id: 'trial_daluo_echo',
        label: `时光长河 · 切磋太初道影${cd6 > 0 ? `（冷却 ${cd6} 年）` : ''}`,
        hint: '半年 · 非致死切磋（大罗极境道影）· 印证大罗之道',
        action: 'startImmortalTrial',
        params: { trialId: 'daluo_echo' },
        disabled: cd6 > 0,
        reason: `长河余韵未息，${cd6} 年后可再切磋`,
      });
    }
    choices.push({ id: 'back_cave', label: '返回洞府', hint: '回静室', action: 'openCave' });
    return {
      id: 'immortalTrials',
      title: '仙道试炼 · 真仙之上问道台',
      text: `踏入真仙方知长生无涯。金仙、太乙、大罗三境不靠枯坐苦熬，唯过试炼、明大道、备仙丹者方能叩关。\n\n${summary.join('\n')}`,
      choices,
      subhub: true,
    };
  }

  act_startImmortalTrial(ch = {}) {
    const s = this.state;
    const c = s.char;
    const tid = ch?.params?.trialId;
    s.immortalTrialCooldowns = s.immortalTrialCooldowns || {};
    const checkRepeatCd = (id) => {
      if ((s.immortalTrialCooldowns[id] || 0) > c.age) {
        return `试炼余波未平，还需 ${Math.ceil((s.immortalTrialCooldowns[id] - c.age) / 12)} 年方可再战`;
      }
      return null;
    };
    if (tid === 'jinxian_zhishi') {
      if ((c.realm || 0) < 9) return { error: '须证真仙后方可开启斩三尸试炼' };
      const first = !s.flags['试炼_斩执念尸'];
      const cdErr = checkRepeatCd(tid);
      if (cdErr) return { error: cdErr };
      advanceMonths(s, 3, this.rng);
      if (isDead(s) || c.demon >= 100) { this.afterAction(); this.emit(); return; }
      s.immortalTrialCooldowns[tid] = c.age + (first ? 24 : 60);
      const ceil = computeTheoreticalCeiling(9, 2, 0.44);
      return this.startCombat({
        enemy: 'immortal_mirror_demon',
        preserveEnemyRealm: true,
        overrideStats: { hp: ceil.hp, atk: ceil.atk, def: ceil.def },
        ignoreJieshu: true,
        nonLethal: true,
        returnToOnFlee: 'immortalTrials',
        win: {
          text: first
            ? '镜像心魔在你最后一击下寸寸碎作清光。过往数千载的执念、遗憾与杀意尽数剥落，识海如万古寒潭般澄明——金仙试炼【斩执念尸】已成！'
            : '你再度斩灭识海执念镜像，道心愈发无瑕，并自残影中凝出一枚域外星核。',
          trialCooldownId: tid,
          effects: {
            flag: { '试炼_斩执念尸': true },
            items: ['yuwaixinghe'],
            lawExp: first ? 220 : 80,
            attrs: first ? { 道心: 3, 悟性: 2 } : undefined,
            demon: first ? -20 : -8,
          },
          returnTo: 'immortalTrials',
        },
        lose: {
          text: '执念镜像攻心太烈，你被逼退回蒲团吐出一口郁血。先静养两年稳住道心再来斩尸！',
          effects: { hpPct: -0.05, injury: 2, demon: 10 },
          returnTo: 'immortalTrials',
        },
      });
    }
    if (tid === 'jinxian_shashi') {
      if ((c.realm || 0) < 9) return { error: '须证真仙后方可迎战域外天魔将' };
      const first = !s.flags['试炼_斩杀伐尸'];
      const cdErr = checkRepeatCd(tid);
      if (cdErr) return { error: cdErr };
      advanceMonths(s, 3, this.rng);
      if (isDead(s) || c.demon >= 100) { this.afterAction(); this.emit(); return; }
      s.immortalTrialCooldowns[tid] = c.age + (first ? 24 : 60);
      const ceil = computeTheoreticalCeiling(9, 3, 0.48);
      return this.startCombat({
        enemy: 'outer_demon_general',
        preserveEnemyRealm: true,
        overrideStats: { hp: ceil.hp, atk: ceil.atk, def: ceil.def },
        ignoreJieshu: true,
        nonLethal: true,
        returnToOnFlee: 'immortalTrials',
        win: {
          text: first
            ? '漆黑星铠轰然炸裂！你在苍穹界隙前亲手斩灭域外天魔将，滚滚杀伐劫气反为你大道所炼——金仙试炼【斩杀伐尸】已成，并集齐炼制九转金仙丹的全套主材！'
            : '你再次击溃破隙而来的域外天魔将，顺手摘取一枚完好的域外星核。',
          trialCooldownId: tid,
          effects: {
            flag: { '试炼_斩杀伐尸': true },
            items: first ? ['yuwaixinghe', 'dujie_shengdan', { id: 'faze_canpian', qty: 2 }] : ['yuwaixinghe'],
            reputation: first ? 600 : 120,
            lawExp: first ? 240 : 80,
          },
          returnTo: 'immortalTrials',
        },
        lose: {
          text: '天魔将的星铠神通刚猛绝伦，你负伤抽身退回五域阵内。待祭炼仙宝、圆满两法后再战！',
          effects: { hpPct: -0.05, injury: 2, demon: 8 },
          returnTo: 'immortalTrials',
        },
      });
    }
    if (tid === 'taiyi_mofa') {
      if ((c.realm || 0) < 10) return { error: '须证金仙后方可进行绝灵淬道试炼' };
      if (isImmortalTrialDone(s, 'taiyi_mofa')) return { error: '你已通过逆抗末法试炼' };
      if (techAlignmentConflict(c).conflict) return { error: '当前正邪功法相冲，十年封灵必致心魔爆体，请先在「功法」中卸下相冲功法' };
      if (c.hp < c.maxHp * 0.5) return { error: '气血不足五成，强行封灵淬道恐有坐化之险' };
      if ((c.demon || 0) >= 40) return { error: '心魔过重（≥40），不可贸然封灵闭关' };
      if ((c.lifespan - c.age) <= 240) return { error: '余寿不足二十载，难以支撑十年封灵淬道' };
      const notes = advanceMonths(s, 120, this.rng);
      if (isDead(s) || c.demon >= 100) { this.afterAction(); this.emit(); return; }
      c.hp = Math.max(1, Math.round(c.hp * 0.65));
      c.mp = Math.round(c.mp * 0.2);
      const pass = (c.attrs.道心 || 0) >= 175 || c.rootId === 'hundun' || (c.laws?.time || 0) >= 4 || this.rng.chance(0.45);
      if (pass) {
        s.flags['试炼_逆抗末法'] = true;
        c.attrs.道心 += 5;
        c.demon = clamp((c.demon || 0) + 8, 0, 100);
        const lawLines = gainLawExp(s, 260);
        addItem(s, 'yuwaixinghe', 1);
        recomputeDerived(c);
        s.scene.result = {
          text: '你亲手封死洞府全部聚灵阵，十年不纳半缕外灵！经脉几度干涸如荒漠，却在绝境深处逼出一线「内景自生」的太乙真意——纵逢大末法绝灵三千载，亦难枯你大道根基！【逆抗末法】试炼功成！',
          lines: ['点亮太乙试炼「逆抗末法」', '道心 +5，获得 域外星核 ×1', ...lawLines, ...notes.slice(0, 3)],
          fx: 'breakthrough',
          returnTo: 'immortalTrials',
        };
      } else {
        c.demon = clamp((c.demon || 0) + 16, 0, 100);
        c.injuries = (c.injuries || 0) + 1;
        recomputeDerived(c);
        s.scene.result = {
          text: '十年绝灵如刀刮骨，你在第九年险些灵脉枯竭，只得破阵出关。道心尚未圆融（建议道心≥175或光阴法则达登峰造极后再试）。',
          lines: ['绝灵淬道未成：气血受损，心魔 +16，内伤 +1', ...notes.slice(0, 3)],
          fx: 'combat_hit',
          returnTo: 'immortalTrials',
        };
      }
      this.afterAction();
      this.emit();
      return;
    }
    if (tid === 'taiyi_elder') {
      if ((c.realm || 0) < 10) return { error: '须证金仙后方可寻访镇压上古金仙遗老' };
      const first = !s.flags['试炼_镇压遗老'];
      const cdErr = checkRepeatCd(tid);
      if (cdErr) return { error: cdErr };
      advanceMonths(s, 6, this.rng);
      if (isDead(s) || c.demon >= 100) { this.afterAction(); this.emit(); return; }
      s.immortalTrialCooldowns[tid] = c.age + (first ? 24 : 60);
      const ceil = computeTheoreticalCeiling(10, 3, 0.52);
      return this.startCombat({
        enemy: 'ancient_jinxian_elder',
        preserveEnemyRealm: true,
        overrideStats: { hp: ceil.hp, atk: ceil.atk, def: ceil.def },
        ignoreJieshu: true,
        nonLethal: true,
        returnToOnFlee: 'immortalTrials',
        win: {
          text: first
            ? '上古金仙遗老的古法金身在你掌下寸寸瓦解！遗老长叹一声化作星尘归寂，临终遗下一枚浑圆流光的「太乙混元果」——太乙试炼【镇压古仙遗老】已成！'
            : '你再度压服旧纪元遗留的金仙残影，收获一枚域外星核与诸多古法体悟。',
          trialCooldownId: tid,
          effects: {
            flag: { '试炼_镇压遗老': true },
            items: first ? ['taiyi_hunyuan_guo', 'yuwaixinghe'] : ['yuwaixinghe'],
            lawExp: first ? 320 : 100,
            reputation: first ? 1200 : 180,
          },
          returnTo: 'immortalTrials',
        },
        lose: {
          text: '上古金仙遗老活过数个纪元，手段凌厉非凡，你重创退回洞府疗伤。',
          effects: { hpPct: -0.05, injury: 2, demon: 10 },
          returnTo: 'immortalTrials',
        },
      });
    }
    if (tid === 'daluo_lord') {
      if ((c.realm || 0) < 11) return { error: '须证太乙后方可直面纪元劫主' };
      const first = !s.flags['试炼_斩劫主'];
      const cdErr = checkRepeatCd(tid);
      if (cdErr) return { error: cdErr };
      advanceMonths(s, 6, this.rng);
      if (isDead(s) || c.demon >= 100) { this.afterAction(); this.emit(); return; }
      s.immortalTrialCooldowns[tid] = c.age + (first ? 24 : 60);
      const ceil = computeTheoreticalCeiling(11, 3, 0.56);
      return this.startCombat({
        enemy: 'epoch_tribulation_lord',
        preserveEnemyRealm: true,
        overrideStats: { hp: ceil.hp, atk: ceil.atk, def: ceil.def },
        ignoreJieshu: true,
        nonLethal: true,
        returnToOnFlee: 'immortalTrials',
        win: {
          text: first
            ? '你于苍穹绝巅斩断万载劫云！纪元劫主轰然溃散，化作一缕紫光万丈的「鸿蒙紫气」沉入你掌心——大罗试炼【斩纪元劫主】已成！'
            : '你再度击散凝聚的纪元劫主化身，对万载因果的掌控更深一层。',
          trialCooldownId: tid,
          effects: {
            flag: { '试炼_斩劫主': true },
            items: first ? ['hongmeng_ziqi'] : ['yuwaixinghe'],
            lawExp: first ? 480 : 120,
            attrs: first ? { 道心: 6, 悟性: 4 } : undefined,
            reputation: first ? 2400 : 250,
          },
          returnTo: 'immortalTrials',
        },
        lose: {
          text: '纪元劫主的万载因果压迫几欲震碎太乙道身，你拼力遁走保住性命。先备齐五道圆满法则与仙器再战！',
          effects: { hpPct: -0.05, injury: 3, demon: 12 },
          returnTo: 'immortalTrials',
        },
      });
    }
    if (tid === 'taiyi_rewrite') {
      if ((c.realm || 0) < 11) return { error: '须证太乙后方可逆溯时光长河' };
      const curRew = Math.max(s.counters?.history_rewrites || 0, (s.rewrites || []).length);
      if (curRew >= 3) return { error: '大史改写已满三桩，无须再逆溯长河' };
      const cdErr = checkRepeatCd(tid);
      if (cdErr) return { error: cdErr };
      if ((c.lifespan - c.age) <= 120) return { error: '余寿不足十年，难以承受时光长河反噬' };
      advanceMonths(s, 12, this.rng);
      if (isDead(s) || c.demon >= 100) { this.afterAction(); this.emit(); return; }
      s.immortalTrialCooldowns[tid] = c.age + 36;
      const ceil = computeTheoreticalCeiling(11, 3, 0.60);
      return this.startCombat({
        enemy: 'daluo_echo',
        customRealm: 11,
        realmLabel: '太乙绝巅·长河守影',
        displayName: '时光长河旧纪道影',
        desc: '镇守时光支流的旧纪元道影，阻止后世太乙修士强改既定因果。',
        overrideStats: { hp: ceil.hp, atk: ceil.atk, def: ceil.def },
        ignoreJieshu: true,
        nonLethal: true,
        returnToOnFlee: 'immortalTrials',
        win: {
          text: '你顶着万古岁月的冲刷一剑劈开长河迷雾，亲手抚平一桩旧纪元遗憾！大史因果随之改易，距离大罗超脱更进一步！',
          trialCooldownId: tid,
          taiyiRewrite: true,
          effects: {
            lawExp: 260,
            lawId: 'time',
            attrs: { 道心: 3 },
          },
          returnTo: 'immortalTrials',
        },
        lose: {
          text: '时光支流的反噬巨浪将你冲回当世静室，你吐出一口逆血，需调息三年再探长河。',
          effects: { hpPct: -0.08, injury: 2, demon: 10 },
          returnTo: 'immortalTrials',
        },
      });
    }
    if (tid === 'daluo_echo') {
      if ((c.realm || 0) < 12) return { error: '唯有大罗极境方能照见太初道影' };
      const cdErr = checkRepeatCd(tid);
      if (cdErr) return { error: cdErr };
      advanceMonths(s, 6, this.rng);
      if (isDead(s) || c.demon >= 100) { this.afterAction(); this.emit(); return; }
      s.immortalTrialCooldowns[tid] = c.age + 60;
      const ceil = computeTheoreticalCeiling(12, 0, 0.64);
      return this.startCombat({
        enemy: 'daluo_echo',
        preserveEnemyRealm: true,
        overrideStats: { hp: ceil.hp, atk: ceil.atk, def: ceil.def },
        ignoreJieshu: true,
        nonLethal: true,
        returnToOnFlee: 'immortalTrials',
        win: {
          text: '你与太初道影在时光长河尽头相击百招，对方微笑拱手散去——万古长河自此唯你独尊。',
          effects: { reputation: 300, lawExp: 120, demon: -12 },
          returnTo: 'immortalTrials',
        },
        lose: {
          text: '太初道影一剑荡开长河，你微微颔首收势，反倒从那一剑中窥见一丝新意。',
          effects: { lawExp: 80, demon: -5 },
          returnTo: 'immortalTrials',
        },
      });
    }
  }

  /**
   * 闭关到修为满：修为没满就一直修，满了就出关；修为已满但瓶颈未解（灵气、道心、法则不够）时，闭关等到条件够了再出关。
   * 中途出关：有大事、心魔到 45、寿元不多、内省奇遇；最长一百年。
   */
  act_seclusion(ch = {}) {
    const s = this.state;
    const c = s.char;
    const untilAge = Number(ch?.params?.untilAge) || null;
    const untilTitle = ch?.params?.untilTitle || '';
    if (canBreakthrough(c) && bottleneckStatus(s).ok) {
      s.scene.result = {
        text: '修为已经满了，不用再闭关，可以直接冲击境界。',
        lines: [],
        returnTo: 'hub',
      };
      this.emit();
      return;
    }
    if ((c.demon || 0) >= 45) {
      s.scene.result = {
        text: `心魔已到 ${Math.round(c.demon)}，这时闭关只会越坐越乱。先去洞府「静养」把心魔压下来（到 100 会走火入魔而死）。`,
        lines: [],
        returnTo: s.scene.id === 'cave' ? 'cave' : 'hub',
      };
      this.emit();
      return;
    }
    const bnStart = bottleneckStatus(s);
    const waitingBottleneck = canBreakthrough(c);
    if (waitingBottleneck && !bnStart.ok) {
      const onlyQi = (bnStart.missing || []).length > 0 && bnStart.missing.every((m) => String(m).includes('灵气'));
      if (!onlyQi) {
        s.scene.result = {
          text: `修为已经满了，但尚卡在「${bnStart.missing[0]}」。光枯坐闭关不会涨道心或法则，请先在洞府参悟或筹备丹药。`,
          lines: [],
          returnTo: s.scene.id === 'cave' ? 'cave' : 'hub',
        };
        this.emit();
        return;
      }
      if (!hasFutureLingqiRecovery(s, bnStart.lingqiPlan?.nextRealm ?? (c.realm + 1))) {
        s.scene.result = {
          text: '修为已满，但此纪余年天地灵气已难再自行回升至冲关所需。唯有升级聚灵阵、参悟求「重大顿悟」或将法则修至极境以道强破！',
          lines: [],
          returnTo: s.scene.id === 'cave' ? 'cave' : 'hub',
        };
        this.emit();
        return;
      }
    }
    const startYear = worldYear(s);
    const taiyinMult = c.rootId === 'taiyin' ? 1.15 : 1;
    const maxSteps = c.realm >= 9 ? 600 : 200;
    let totalMonths = 0;
    let totalExp = 0;
    let stopReason = maxSteps >= 600 ? '闭关已满三百年，出关看看世事' : '闭关已满一百年，出关看看世事';
    const notes = [];
    const heard = [];
    s.counters.deep_streak = (s.counters.deep_streak || 0) + 1;
    // v9.9 灵脉余量：闭关吸当地灵脉，越闭越慢
    const veinOn = veinsOn(s);
    const veinRid = c.regionId;
    const veinStart = regionVein(s, veinRid);
    // 灵脉跌破三成叫出关，每一世只提醒前三次（教会了就不再打断，结果里照样写灵脉变化）
    let veinPauseArmed = veinOn && veinStart >= VEIN_PAUSE_ARM && (s.counters.vein_pauses || 0) < 3;
    if (veinOn) s._veinDraining = veinRid;
    for (let step = 0; step < maxSteps; step++) {
      const m = 6;
      if (untilAge && step > 0 && c.age + m > untilAge) { stopReason = `按计划出关，「${untilTitle}」快到了`; break; }
      const vEff = (veinOn ? veinEff(regionVein(s, veinRid)) : 1) * seclusionTideMult(s) * markExpMult(s);
      totalExp += gainExp(s, Math.round(monthlyExp(s) * m * taiyinMult * vEff));
      if (calamityOn(s) && s.calamity) {
        const cal = s.calamity;
        if (!cal.type && c.age + m >= cal.at - cal.lead * 12) { stopReason = '天边起了劫象，出关看看是什么劫'; advanceMonths(s, m, this.rng); totalMonths += m; if (veinOn) delete s._veinDraining; break; }
        if (cal.type && c.age + m >= cal.at) { stopReason = `大劫「${GC_TYPES[cal.type].name}」到了`; advanceMonths(s, m, this.rng); totalMonths += m; if (veinOn) delete s._veinDraining; break; }
      }
      if (veinOn) {
        setRegionVein(s, veinRid, regionVein(s, veinRid) - veinDrainPerYear(c) * veinDrainTideMult(s) * (m / 12));
        if (veinPauseArmed && regionVein(s, veinRid) < VEIN_PAUSE_AT) {
          veinPauseArmed = false;
          s.counters.vein_pauses = (s.counters.vein_pauses || 0) + 1;
          stopReason = `当地灵脉被吸到 ${Math.round(regionVein(s, veinRid))}%，闭关修为只剩六成五。可去别处采灵脉取地脉灵晶回来注灵，或换个地方闭关`;
          advanceMonths(s, m, this.rng);
          totalMonths += m;
          break;
        }
      }
      totalMonths += m;
      s.counters.night_cultivate = (s.counters.night_cultivate || 0) + 2;
      if (isGoldenFingerActive(s, 'gf_bottle') && step % 2 === 1) {
        const bAsc = isGoldenFingerAscended(s, 'gf_bottle');
        const bName = bAsc ? '先天岁华瓶' : (GOLDEN_FINGER_BY_ID.gf_bottle?.name || '机缘');
        if (this.rng.chance(0.45)) {
          const r = c.realm || 0;
          const autoPool = bAsc
            ? ['qiannian_lingcao', 'faze_canpian']
            : r >= 6 ? ['qiannian_lingcao', 'faze_canpian']
              : r >= 4 ? ['qiannian_lingcao', 'dahuan_dan']
                : r >= 2 ? ['qiannian_lingcao', 'juling_dan']
                  : r === 1 ? ['peiyuan_dan', 'lingcao']
                    : ['yinqi_dan', 'lingcao'];
          const itemPick = this.rng.pick(autoPool);
          addItem(s, itemPick, 1);
          const bonusDewExp = gainExp(s, Math.round(monthlyExp(s) * 0.65));
          totalExp += bonusDewExp;
          if (notes.length < 3) notes.push(`【${bName}】闭关年终凝丹：${ITEM_BY_ID[itemPick]?.name || itemPick} ×1`);
        }
      }
      if (isGoldenFingerActive(s, 'gf_panel') && step % 2 === 1) {
        const profNotes = gainTechProficiency(s, 2);
        if (profNotes.length && notes.length < 4) notes.push(profNotes[0]);
      }
      const tickNotes = advanceMonths(s, m, this.rng);
      for (const n of tickNotes) if (n.includes('灵气') || n.includes('相冲') || n.includes('心魔')) notes.push(n);
      // v9.5 高境长闭关风险：化神及以上连续闭关每满五年，心魔未净易生杂念反噬，末法绝灵时聚灵大阵耗费灵石维系
      if (c.realm >= 4 && totalMonths >= 24 && step % 10 === 9) {
        const dRes = clamp((sectPerks(c).demonResist || 0) + lawBonusSum(c, 'demonResist') + (petBonuses(c).demonResist || 0), 0, 0.85);
        if (!isGoldenFingerAscended(s, 'gf_none') && (c.demon || 0) >= 15 && this.rng.chance(0.26 * (1 - dRes))) {
          const dAdd = this.rng.int(3, 5);
          c.demon = clamp(c.demon + dAdd, 0, 100);
          notes.push(`长年枯坐心念微乱，识海暗潮翻涌（心魔 +${dAdd}）`);
        }
        const Lcur = lingqiAt(worldYear(s));
        if (Lcur <= 20 && (c.caveLevel || 1) >= 4) {
          const upkeep = Math.min(c.stones, Math.round(180 * (c.caveLevel || 1)));
          if (upkeep > 0) {
            c.stones -= upkeep;
            if (notes.length < 4) notes.push(`末法绝灵，聚灵大阵耗去 ${upkeep.toLocaleString()} 灵石勉强维系灵机`);
          }
        }
      }
      if (isDead(s) || c.demon >= 100) { this.afterAction(); this.emit(); return; }
      const pending = this.pendingStory();
      if (pending) {
        const durStr = totalMonths >= 12 ? `${(totalMonths / 12).toFixed(totalMonths % 12 ? 1 : 0)} 年` : `${totalMonths} 个月`;
        this.openScene(pending);
        const pref = `闭关 ${durStr}（${formatWorldYear(startYear, true)} → ${formatWorldYear(worldYear(s), true)}）之际，忽有要事登门——`;
        s.scene.preface = s.scene.preface ? `${pref}\n\n${s.scene.preface}` : pref;
        this.afterAction();
        this.emit();
        return;
      }
      const hist = tickHistory(s, this.registry);
      for (const n of hist.notes) { this.pushRumor(n); heard.push(n); }
      if (hist.open) {
        stopReason = hist.open.id?.startsWith('ep_')
          ? `飞剑传书惊动闭关——五域大事件「${hist.open.title}」已起！`
          : `外面出了大事：${hist.open.title}`;
        break;
      }
      if (canBreakthrough(c)) {
        const bnNow = bottleneckStatus(s);
        if (bnNow.ok) {
          stopReason = waitingBottleneck ? '冲关的条件够了，可以冲击境界' : '修为已满，可以冲击境界';
          break;
        }
        if (!waitingBottleneck) {
          stopReason = `修为已满，但尚卡在瓶颈（${bnNow.missing[0] || '条件未足'}），先出关筹备`;
          break;
        }
      }
      if (c.demon >= 45) { stopReason = `心魔涨到 ${Math.round(c.demon)}，先出关压一压`; break; }
      const lifeNow = lifespanAlert(c);
      // 余寿告急提醒：第一次进入告急线提醒一次，之后余寿每再减半才再提醒（高境界不会每闭关一年就被叫出来）
      if (lifeNow.remainMonths <= Math.min(100 * 12, Math.max(180, c.lifespan * 0.1)) && totalMonths >= 12) {
        const lastWarn = Number(c._lifeWarnRemain);
        if (!(lastWarn > 0) || lifeNow.remainMonths <= lastWarn / 2 || lifeNow.remainMonths > lastWarn) {
          c._lifeWarnRemain = lifeNow.remainMonths;
          stopReason = `寿元不多了（余约 ${Math.max(1, lifeNow.remainYears)} 年），出关想办法破境或延寿`;
          break;
        }
      }
      // 闭关两年以上，每年约一成的机会遇上一次内省奇遇（悟道、心魔、旧事）；这一境已经轮过一遍的，之后少见得多
      if (totalMonths >= 24 && step % 2 === 1 && this.rng.chance(0.1 * innerEventRate(s))) {
        const innerEv = pickEvent(s, this.rng, this, 'inner');
        if (innerEv) { this.openEvent(innerEv); this.afterAction(); this.emit(); return; }
      }
    }
    if (veinOn) {
      delete s._veinDraining;
      const vEnd = regionVein(s, veinRid);
      notes.unshift(`当地灵脉 ${Math.round(veinStart)}% → ${Math.round(vEnd)}%（${veinWord(vEnd)}）`);
    }
    const yearsStr = totalMonths >= 12 ? `${(totalMonths / 12).toFixed(totalMonths % 12 ? 1 : 0)} 年` : `${totalMonths} 个月`;
    const gfNote = this.rng.chance(0.75) ? goldenFingerVoice(s, 'cultivate', this.rng) : null;
    s.scene.result = {
      text: `你闭关 ${yearsStr}（${formatWorldYear(startYear, true)} → ${formatWorldYear(worldYear(s), true)}）。\n\n出关原因：${String(stopReason).replace(/[！。]+$/, '')}。${gfNote ? `\n\n${gfNote}` : ''}`,
      lines: [...(c.realm >= REALMS.length - 1 ? [] : [`修为 +${Math.round(totalExp).toLocaleString()}${taiyinMult > 1 ? '（太阴灵根 +30%）' : ''}`]), ...notes.slice(0, 4), ...heard.slice(-6)],
      fx: canBreakthrough(c) && bottleneckStatus(s).ok ? 'breakthrough' : null,
      returnTo: 'hub',
    };
    const calamity = this.maybeGreatCalamity(totalMonths / 12, 'seclusion');
    if (calamity) {
      s.scene.result.goto = calamity;
      s.scene.result.lines.unshift('【大劫临头】出关前一刻，变故骤起——');
      s.scene.result.fx = null;
    }
    this.afterAction();
    this.emit();
  }

  /**
   * v9.8.1 大劫：结丹以后长闭关、十载悟道有概率撞上（境界越高、闭关越久越可能），两次之间至少隔三十年。
   * 老存档读档后有三十年缓冲（state.flags.__calamityGraceAge，见 migrateStateInPlace）。
   * 返回要打开的大劫事件编号或 null。
   */
  maybeGreatCalamity(years, kind = 'seclusion') {
    const s = this.state;
    const c = s.char;
    if (!c || s.flags.finished || (c.realm || 0) < 2 || !(years >= 1)) return null;
    if (calamityOn(s)) return null; // v9.9 新开的一世改为提前预告的排期大劫（见 afterAction）
    if ((c.age || 0) < (Number(s.flags.__calamityGraceAge) || 0)) return null;
    // 余寿不足六十年时不来：保命选项要折寿，免得「选了保命反而寿终」
    if ((c.lifespan || 0) - (c.age || 0) < 60 * 12) return null;
    const lastAge = Number(s.flags.__lastCalamityAge);
    // 大罗寿元以万年计，间隔拉到一百五十年，免得万年挂机撞上几百次
    // 化神起修行节奏放慢了四五倍，大劫间隔跟着拉长，免得一个境界撞上几十次
    const gapYears = (c.realm || 0) >= REALMS.length - 1 ? 1000 : (c.realm || 0) >= 9 ? 300 : (c.realm || 0) >= 4 ? 60 : 30;
    if (Number.isFinite(lastAge) && c.age - lastAge < gapYears * 12) return null;
    const r = c.realm || 0;
    const perDecade = r >= 9 ? 0.08 : r >= 5 ? 0.065 : r >= 4 ? 0.055 : r >= 3 ? 0.08 : 0.06;
    const p = Math.min(0.5, perDecade * (years / 10));
    if (!this.rng.chance(p)) return null;
    s.flags.__lastCalamityAge = c.age;
    s.counters.great_calamities = (s.counters.great_calamities || 0) + 1;
    const roll = this.rng.next();
    if (kind === 'deep') return roll < 0.5 ? 'gc_heart_backlash' : roll < 0.8 ? 'gc_blood_raid' : 'gc_earth_vein';
    return roll < 0.45 ? 'gc_blood_raid' : roll < 0.8 ? 'gc_earth_vein' : 'gc_heart_backlash';
  }

  // 旧存档、旧按钮里的动作名，统一走闭关
  act_smartCultivate() { return this.act_seclusion(); }
  act_longSeclusion() { return this.act_seclusion(); }

  /** v8：兵解入轮回——主动结束此生。 */
  act_bingjie() {
    const s = this.state;
    s.flags.bingjie = true;
    this.pushLog(`${formatWorldYear(worldYear(s), true)}，兵解入轮回`);
    return this.finishEnding(this.pickNaturalEnding({ kind: 'bingjie' }), { kind: 'bingjie' });
  }

  /**
   * v9.13 洗髓灵台：五灵根（结丹～化神）可蜕变为五行归藏灵根；伪灵根（六十岁以上、悟得一门法则）可破茧为太素空灵根。
   * 每世只能试一次。返回 { show, ok, reason, p, costText, failText }。
   */
  xisuiPlan(kind) {
    const s = this.state;
    const c = s?.char;
    const off = { show: false, ok: false };
    if (!c || (s.meta?.metaUpgrades?.u_xisui || 0) < 1) return off;
    const from = kind === 'wuxing' ? 'wuling' : 'wulinggen';
    if (c.rootId !== from) return off;
    if (s.flags.xisuiTried) return { show: true, ok: false, reason: '这一世已经试过洗髓了' };
    const clampP = (x) => Math.max(0.3, Math.min(0.9, x));
    if (kind === 'wuxing') {
      if ((c.realm || 0) < 2) return { show: true, ok: false, reason: '结丹以后才能引五行归藏' };
      if ((c.realm || 0) > 4) return { show: true, ok: false, reason: '已过化神，五气定型，错过了洗髓的时机' };
      const stones = Math.round(fortifyCost(c) * 4);
      const ok = c.stones >= stones;
      const p = clampP(0.5 + ((c.attrs.根骨 || 0) + (c.attrs.道心 || 0) - 60) * 0.004);
      return { show: true, ok, reason: ok ? null : `需灵石 ${stones.toLocaleString()} 采买五行灵物`, p, stones, costText: `三年 · 灵石 ${stones.toLocaleString()} 采买五行灵物`, failText: '寿元永久折去四分之一' };
    }
    const laws = Object.values(c.laws || {}).some((v) => Number(v) >= 1);
    if ((c.age || 0) < 60 * 12) return { show: true, ok: false, reason: '活过六十岁，凡躯才熬得住破茧' };
    if (!laws) return { show: true, ok: false, reason: '先悟得任意一门法则（入门以上）' };
    const p = clampP(0.55 + ((c.attrs.悟性 || 0) - 30) * 0.005);
    return { show: true, ok: true, reason: null, p, costText: '一年 · 散尽身上灵石，折去剩余寿元一成半', failText: '重伤，这一世不能再试' };
  }

  act_xisuiTransform(ch = {}) {
    const s = this.state;
    const c = s.char;
    const kind = ch?.params?.kind === 'taisu' ? 'taisu' : 'wuxing';
    const plan = this.xisuiPlan(kind);
    if (!plan.ok) return { error: plan.reason || '眼下不能洗髓' };
    s.flags.xisuiTried = true;
    const lines = [];
    if (kind === 'wuxing') {
      c.stones -= plan.stones;
      lines.push(...advanceMonths(s, 36, this.rng));
    } else {
      const lost = Math.round(Math.max(0, c.lifespan - c.age) * 0.15);
      c.stones = 0;
      c.bonusLifespan = (c.bonusLifespan || 0) - lost;
      recomputeDerived(c);
      lines.push(`散尽灵石，折去寿元约 ${Math.round(lost / 12)} 年。`);
      lines.push(...advanceMonths(s, 12, this.rng));
    }
    if (isDead(s)) { this.afterAction(); this.emit(); return {}; }
    const win = this.rng.next() < plan.p;
    let text;
    if (win) {
      const to = kind === 'wuxing' ? 'wuxing_guizang' : 'taisu';
      c.rootId = to;
      s.meta.rootsSeen = Array.from(new Set([...(s.meta.rootsSeen || []), to]));
      s.counters.roots_seen = s.meta.rootsSeen.length;
      recomputeDerived(c);
      text = kind === 'wuxing'
        ? '金木水火土五件灵物在丹田里各据一方，起初互相撕扯，痛得你三日不能言语。第四日，五气忽然首尾相衔，转成一个圆。你睁开眼时，经脉里流着的已不是杂气。'
        : '你在破庙里枯坐了一年。丹田依旧不纳一丝灵气，可某个清晨，你忽然看清了檐下那滴雨落下的道理。原来这具闭塞的凡躯，照见的从来不是灵气，而是法则本身。';
      lines.push(`【灵根蜕变】你的灵根化为「${ROOT_BY_ID[to].name}」！`);
    } else if (kind === 'wuxing') {
      const lost = Math.round(c.lifespan * 0.25);
      c.bonusLifespan = (c.bonusLifespan || 0) - lost;
      recomputeDerived(c);
      text = '五气在丹田里撞成一团，灵物尽数化为飞灰。你咬牙撑过了这一关，镜中却多了满头白发。';
      lines.push(`洗髓失败，寿元永久折去约 ${Math.round(lost / 12)} 年。`);
    } else {
      c.hp = Math.max(1, Math.round(c.maxHp * 0.3));
      c.injuries = (c.injuries || 0) + 1;
      text = '破茧到最后一步，凡躯终究没能撑住。你吐出一口血，那点照见法则的光也散了。';
      lines.push('破茧失败，重伤。这一世不能再试。');
    }
    s.scene = { id: 'cave', result: { text, lines, returnTo: 'cave' } };
    this.afterAction();
    this.emit();
    return {};
  }

  act_openTechEquip(ch = {}) {
    const page = Math.max(0, Number(ch?.params?.page) || 0);
    this.state.scene = { id: 'techEquip', page, result: null };
    this.emit();
  }

  /** 自动选功法的结果（不改动角色）；寿元靠延寿功法撑着时先留住它们。返回 { ids, safe }。 */
  static autoEquipPlan(c) {
    const before = [...(c.equippedTechs || [])];
    let ids = autoEquipBestTechniques(c);
    recomputeDerived(c);
    if ((c.lifespan || 0) - (c.age || 0) < 12) {
      const keep = before.filter((id) => (c.techniques.find((t) => t.id === id)?.lifespan || 0) > 0);
      if (keep.length) { ids = autoEquipBestTechniques(c, { keep }); recomputeDerived(c); }
    }
    return { ids, safe: (c.lifespan || 0) - (c.age || 0) >= 12 };
  }

  /** 自动选功法会不会因为寿元保护而换不了（只在正邪相冲时才算，用副本试，不动本体）。 */
  autoEquipBlocked() {
    const c = this.state?.char;
    if (!c || !techAlignmentConflict(c).conflict) return false;
    try { return !Game.autoEquipPlan(structuredClone(c)).safe; } catch { return false; }
  }

  act_autoEquipTech() {
    const s = this.state;
    const c = s.char;
    const beforeEquipped = [...(c.equippedTechs || [])];
    const picked = Game.autoEquipPlan(c).ids;
    const guard = this.lifespanGuardAfterTechChange(beforeEquipped);
    if (guard) return guard;
    s.scene.result = {
      text: `已为你选好 ${picked.length} 部功法（最多 ${maxTechSlots(c.realm)} 部）。`,
      lines: [`当前攻 ${this.playerAtk().toLocaleString()} · 防 ${this.playerDef().toLocaleString()}${c.realm >= REALMS.length - 1 ? ' · 大罗极境' : ` · 月修 ${monthlyExp(s).toLocaleString()}`}`],
      returnTo: 'techEquip',
    };
    this.emit();
  }

  buildTechEquipNode() {
    const s = this.state;
    const c = s.char;
    const slots = maxTechSlots(c.realm);
    const active = activeTechniques(c);
    const activeIds = new Set(active.map((t) => t.id));
    const conflict = techAlignmentConflict(c);
    const sorted = [...(c.techniques || [])].sort((a, b) => {
      const ea = activeIds.has(a.id) ? 1 : 0;
      const eb = activeIds.has(b.id) ? 1 : 0;
      if (ea !== eb) return eb - ea;
      const ga = TECH_GRADE_ORDER[a.grade] ?? 1;
      const gb = TECH_GRADE_ORDER[b.grade] ?? 1;
      if (ga !== gb) return gb - ga;
      return ((b.atk || 0) + (b.speed || 0)) - ((a.atk || 0) + (a.speed || 0));
    });
    const perPage = 8;
    const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
    const page = clamp(Number(s.scene.page) || 0, 0, totalPages - 1);
    const slice = sorted.slice(page * perPage, (page + 1) * perPage);

    const choices = [];
    if (sorted.length > 0) {
      choices.push({
        id: 'teq_auto',
        label: '自动选择最合适的功法',
        hint: '按品阶挑选，不会正邪相冲',
        action: 'autoEquipTech',
        effect: conflict.conflict ? 'primary' : '',
        ...(this.autoEquipBlocked() ? {
          disabled: true,
          hint: '眼下寿元靠这几部功法撑着，换掉相冲的那部会当场寿终；先延寿或突破，再来调整',
          effect: '',
        } : {}),
      });
    }
    for (const t of slice) {
      const on = activeIds.has(t.id);
      const align = techAlign(t);
      const prof = isGoldenFingerActive(s, 'gf_panel') ? techProficiencyOf(c, t.id) : 0;
      const tMult = techStatMult(c, t.id);
      const profTag = isGoldenFingerActive(s, 'gf_panel') ? ` · 熟练 ${prof}%${prof >= 100 ? '【圆满×1.35】' : ''}` : '';
      const stats = `${t.grade || '玄'}品 · 修炼+${Math.round((t.speed || 0) * tMult * 100)}% 攻+${Math.round((t.atk || 0) * tMult * 100)}% 防+${Math.round((t.def || 0) * tMult * 100)}%${t.lifespan ? ` 寿+${t.lifespan}` : ''}${profTag}`;
      choices.push({
        id: `teq_${t.id}`,
        label: `${on ? '【在用】' : '【未用】'}${t.name}（${align}）`,
        hint: `${on ? '点击卸下 · ' : active.length >= slots ? '已满 · ' : '点击选用 · '}${stats}`,
        action: 'toggleTechEquip',
        params: { techId: t.id, page },
        disabled: !on && active.length >= slots,
        reason: '在用功法已满，请先卸下一部',
        effect: on ? 'primary' : '',
      });
    }
    if (totalPages > 1) {
      if (page > 0) choices.push({ id: 'teq_prev', label: `上一页（${page}/${totalPages}）`, hint: '翻看前页功法', action: 'openTechEquip', params: { page: page - 1 } });
      if (page < totalPages - 1) choices.push({ id: 'teq_next', label: `下一页（${page + 2}/${totalPages}）`, hint: '翻看更多收藏功法', action: 'openTechEquip', params: { page: page + 1 } });
    }
    choices.push({ id: 'back_cave', label: '返回洞府', hint: '', action: 'openCave' });
    return {
      id: 'techEquip',
      title: `功法（在用 ${active.length}/${slots}）${totalPages > 1 ? ` · 第${page + 1}/${totalPages}页` : ''}`,
      text: `同一时间最多修 ${slots} 部功法，境界越高可修越多（至多 8 部）。没在修的功法也略有助益。\n\n正邪功法不能同修：${conflict.conflict ? '当前正邪相冲，闭关会生心魔，破境更难。' : '眼下没有相冲。'}`,
      choices,
    };
  }

  act_toggleTechEquip(ch) {
    const s = this.state;
    const c = s.char;
    const id = ch.params?.techId;
    if (!id) return;
    const isOn = (c.equippedTechs || []).includes(id);
    const before = [...(c.equippedTechs || [])];
    const res = isOn ? unequipTechnique(c, id) : equipTechnique(c, id);
    if (!res.ok) return { error: res.reason };
    recomputeDerived(c);
    const guard = this.lifespanGuardAfterTechChange(before);
    if (guard) return guard;
    this.emit();
  }

  /**
   * 换功法后寿元若短到一年之内就到头（功法带寿元），撤回这次更换并说明原因，免得点一下就当场寿终。
   * 返回 { error } 表示已撤回。
   */
  lifespanGuardAfterTechChange(beforeEquipped) {
    const c = this.state.char;
    if ((c.lifespan || 0) - (c.age || 0) >= 12) return null;
    c.equippedTechs = [...beforeEquipped];
    recomputeDerived(c);
    this.emit();
    return { error: '换下这部功法后寿元撑不过一年，先别换（功法里带着延寿之效）' };
  }

  act_openAlchemy() {
    this.state.scene = { id: 'alchemy', result: null };
    this.emit();
  }

  alchemyBonus() {
    const s = this.state;
    const c = s.char;
    const lawAlch = lawBonusSum(c, 'alchemy') + (titleBonuses(c).alchemy || 0) + (s.buffs?.alchemyBonus || 0);
    const sectAlch = Math.min(0.25, sectPerks(c).alchemy || 0);
    const rootAlch = c.rootId === 'huo' || c.rootId === 'taisu' ? 0.15 : 0;
    const eraAlch = currentWorldEra(s).alchemy || 0;
    return c.attrs.悟性 * 0.006 + lawAlch + rootAlch + sectAlch + eraAlch;
  }

  buildAlchemyNode() {
    const s = this.state;
    const c = s.char;
    const baseBonus = this.alchemyBonus();
    const mem = s.alchemyMemory || {};
    const choices = [];
    for (const rec of ALCHEMY_RECIPES) {
      const outId = rec.outputId || rec.output;
      const outDef = ITEM_BY_ID[outId];
      const rate = Math.round(clamp(rec.baseRate + baseBonus, 0.25, 0.97) * 100);
      const ingText = rec.ingredients.map((ing) => `${ITEM_BY_ID[ing.id]?.name || ing.id}×${ing.qty}(有${itemCount(s, ing.id)})`).join(' + ');
      const lawNeed = alchemyLawNeed(rec);
      const lawOk = (c.laws?.pill || 0) >= lawNeed;
      const haveMats = rec.ingredients.every((ing) => itemCount(s, ing.id) >= ing.qty);
      const canAfford = c.realm >= rec.minRealm && haveMats && lawOk;
      const reason = c.realm < rec.minRealm ? `需${REALMS[rec.minRealm]?.name}境`
        : !lawOk ? `丹道须达「${LAW_STAGES[lawNeed]}」（现为「${LAW_STAGES[c.laws?.pill || 0]}」，在洞府参悟丹道或多开炉）`
          : '药材不足';
      choices.push({
        id: `alch_${rec.id}`,
        label: `开炉 · ${outDef?.name || rec.name || outId}（底子 ${rate}%）`,
        hint: `需 ${ingText} · 分三步看火候`,
        action: 'brewRecipe',
        params: { recipeId: rec.id },
        disabled: !canAfford,
        reason,
      });
      if (mem[rec.id] && canAfford) {
        const pat = mem[rec.id].map((v, idx) => HEAT_WORDS[idx][v + 1]).join('·');
        choices.push({
          id: `alchr_${rec.id}`,
          label: `照上次火候再炼 · ${outDef?.name || rec.name}`,
          hint: `上次：${pat}（上回成「${mem[rec.id + ':grade'] || '没成'}」）`,
          action: 'brewRepeat',
          params: { recipeId: rec.id },
        });
      }
    }
    choices.push({ id: 'back_cave', label: '熄火离开', hint: '返回洞府', action: 'openCave' });
    const tox = Math.round(c.danDu || 0);
    return {
      id: 'alchemy',
      title: '丹房',
      text: `三昧地火在丹炉下静静跳动。每炉分三步：起火、凝丹、收丹，每一步都要看丹炉的反应调火。每张丹方的最佳火候不同，摸准了就记下来，下次可以照着炼。火候对得越多，越容易出上品；三步全对才可能出极品，一炉也多出几颗；亲手炼出的极品筑基丹、凝丹散，还能让下次筑基、结丹的品阶评定更高。\n\n高阶丹方要丹道修到家：玄品要「初窥门径」，地品「略有小成」，天品「融会贯通」。\n\n累计成丹：${s.counters.alchemy || 0} 炉 · 炸炉：${s.counters.alchemy_fail || 0} 次${tox > 0 ? ` · 体内丹毒 ${tox}${tox >= 60 ? '（偏重：服丹药效减半、心魔滋长，过些年月会慢慢散去）' : ''}` : ''}`,
      choices,
    };
  }

  /** 开炉：扣药材、进入三步火候。 */
  act_brewRecipe(ch) {
    const s = this.state;
    const c = s.char;
    const rec = ALCHEMY_RECIPE_BY_ID[ch.params?.recipeId];
    if (!rec) return;
    const outId = rec.outputId || rec.output;
    if (!outId || !ITEM_BY_ID[outId]) return { error: '丹方产物无效' };
    if (c.realm < rec.minRealm) return { error: `需${REALMS[rec.minRealm]?.name}境` };
    const lawNeed = alchemyLawNeed(rec);
    if ((c.laws?.pill || 0) < lawNeed) return { error: `丹道须达「${LAW_STAGES[lawNeed]}」` };
    if (!rec.ingredients.every((ing) => itemCount(s, ing.id) >= ing.qty)) return { error: '所需药材不足' };
    for (const ing of rec.ingredients) removeItem(s, ing.id, ing.qty);
    const lines = advanceMonths(s, 1, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { s.brew = null; this.afterAction(); this.emit(); return; }
    s.brew = { recipeId: rec.id, stage: 0, picks: [], matches: 0, notes: [], lines };
    s.scene = { id: 'alchemyBrew', result: null };
    this.emit();
  }

  buildAlchemyBrewNode() {
    const s = this.state;
    const b = s.brew;
    const rec = b && ALCHEMY_RECIPE_BY_ID[b.recipeId];
    if (!rec) return { id: 'alchemyBrew', title: '丹房', text: '丹炉已冷。', choices: [{ id: 'back_alch', label: '回丹房', hint: '', action: 'openAlchemy' }] };
    const outName = ITEM_BY_ID[rec.outputId || rec.output]?.name || rec.name;
    const stageName = ['起火', '凝丹', '收丹'][b.stage];
    const words = HEAT_WORDS[b.stage];
    const choices = [-1, 0, 1].map((v) => ({
      id: `heat_${v + 1}`,
      label: words[v + 1],
      hint: ['第一步', '第二步', '最后一步'][b.stage],
      action: 'brewStep',
      params: { v },
    }));
    return {
      id: 'alchemyBrew',
      title: `开炉 · ${outName} · ${stageName}`,
      text: `${['药材依次入炉，地火渐起。先定火势。', '药液在炉中翻滚，开始凝成丹胚。', '丹胚已成形，什么时候收丹，决定最后的成色。'][b.stage]}${b.notes.length ? `\n\n${b.notes.join('\n')}` : ''}`,
      choices,
    };
  }

  act_brewStep(ch = {}) {
    const s = this.state;
    const b = s.brew;
    const rec = b && ALCHEMY_RECIPE_BY_ID[b.recipeId];
    if (!rec || b.stage > 2) { s.brew = null; s.scene = { id: 'alchemy', result: null }; this.emit(); return; }
    const v = clamp(Number(ch.params?.v) || 0, -1, 1);
    const ideal = alchemyIdeal(rec.id)[b.stage];
    const tag = `【${['起火', '凝丹', '收丹'][b.stage]}】`;
    b.picks.push(v);
    if (v === ideal) { b.matches += 1; b.notes.push(`${tag}药香清正，火候正好。`); }
    else if (v > ideal) b.notes.push(`${tag}炉中噼啪作响，药气焦躁——火偏旺了。`);
    else b.notes.push(`${tag}药性迟迟不化——火偏弱了。`);
    b.stage += 1;
    if (b.stage < 3) { this.emit(); return; }
    return this.finishBrew();
  }

  /** 照上次火候整炉炼完。 */
  act_brewRepeat(ch = {}) {
    const s = this.state;
    const rec = ALCHEMY_RECIPE_BY_ID[ch.params?.recipeId];
    const pat = s.alchemyMemory?.[rec?.id];
    if (!rec || !Array.isArray(pat) || pat.length !== 3) return { error: '还没有记下这张丹方的火候' };
    const r = this.act_brewRecipe({ params: { recipeId: rec.id } });
    if (r?.error || !s.brew) return r;
    const ideal = alchemyIdeal(rec.id);
    pat.forEach((v, idx) => { s.brew.picks.push(v); if (v === ideal[idx]) s.brew.matches += 1; });
    s.brew.stage = 3;
    s.brew.notes.push(`照上次的火候走了一遍（${pat.map((x, idx) => HEAT_WORDS[idx][x + 1]).join(' → ')}）。`);
    return this.finishBrew();
  }

  finishBrew() {
    const s = this.state;
    const c = s.char;
    const b = s.brew;
    const rec = ALCHEMY_RECIPE_BY_ID[b.recipeId];
    const outId = rec.outputId || rec.output;
    const pillName = ITEM_BY_ID[outId]?.name || rec.name || outId;
    const lines = [...(b.lines || []), ...b.notes];
    s.alchemyMemory = s.alchemyMemory || {};
    s.alchemyMemory[rec.id] = [...b.picks];
    s.brew = null;
    const bonus = this.alchemyBonus();
    const rate = clamp(rec.baseRate + bonus + (b.matches - 1) * 0.08, 0.15, 0.97);
    if (this.rng.chance(rate)) {
      const score = b.matches + this.rng.next() * 1.2 + bonus * 2;
      const grade = b.matches === 3 && score >= 3.3 ? '极品' : score >= 2.6 ? '上品' : score >= 1.4 ? '中品' : '下品';
      const qty = grade === '极品' ? 3 : grade === '上品' ? 2 : 1;
      s.counters.alchemy = (s.counters.alchemy || 0) + 1;
      addItem(s, outId, qty);
      s.alchemyMemory[rec.id + ':grade'] = grade;
      const lawNote = gainLawExp(s, 14 + rec.minRealm * 8 + b.matches * 6, 'pill');
      lines.push(`开炉丹成：${grade}「${pillName}」×${qty}（累计炼丹 ${s.counters.alchemy} 炉）。`, ...lawNote);
      const forRealm = BREAK_PILL_REALM[outId];
      if (grade === '极品' && forRealm != null) {
        s.buffs = s.buffs || {};
        s.buffs.jipinPill = { ...(s.buffs.jipinPill || {}), [forRealm]: 8 };
        lines.push(`丹成九转，药纹圆满：下次冲击${REALMS[forRealm]?.name}时品阶评定 +8。`);
      }
      s.scene = { id: 'alchemy', result: { text: `炉盖掀开，${grade === '极品' ? '一道丹光直冲屋梁，' : grade === '上品' ? '丹香盈室，' : ''}${qty > 1 ? `${qty} 枚` : '一枚'}「${pillName}」落入玉盘。`, lines, fx: 'alchemy', returnTo: 'alchemy' } };
    } else {
      s.counters.alchemy_fail = (s.counters.alchemy_fail || 0) + 1;
      const dmg = Math.round(c.maxHp * (0.08 + (3 - b.matches) * 0.03));
      c.hp = Math.max(1, c.hp - dmg);
      lines.push(`火候失衡，炸炉了。药材全毁，气血 -${dmg}。`);
      lines.push(...gainLawExp(s, 6 + b.matches * 4, 'pill'));
      s.scene = { id: 'alchemy', result: { text: '一声闷响，炉盖掀飞半丈，满室焦苦。你拂去袖上灰烟，把这回的火候记在心里。', lines, fx: 'combat_hit', returnTo: 'alchemy' } };
    }
    this.afterAction();
    this.emit();
  }


  /** 洞府里「重铸根基」的选项（没有需要重铸的就是空数组）。 */
  rebuildOptions() {
    const s = this.state;
    const c = s.char;
    if (!isNewRulesRun(s)) return [];
    const out = [];
    const rq = c.realmQualities || {};
    const dao = c.daoBaseQuality || rq[1];
    const core = c.goldenCoreQuality || rq[2];
    const hasPill = hasItem(s, 'xisui_chongzhu_dan');
    const busy = (c.lifespan - c.age) < 95 * 12;
    const mk = (target, cur) => {
      const table = REALM_QUALITIES[target];
      const curIdx = Math.max(0, table.findIndex((q) => q.id === cur));
      // 成败除了抽签，还要底蕴评估出的品阶高过现在的：提示里照实说能成哪一档
      const ev = evaluateRealmQuality(s, target, 28);
      const canBetter = Boolean(ev && ev.idx > curIdx);
      const gotName = ev?.quality?.name || '';
      return {
        id: `rebuild_${target}`,
        label: target === 1 ? `重铸道基（现为「${table[curIdx]?.name || cur}」）` : `重凝金丹（现为「${table[curIdx]?.name || cur}」）`,
        hint: canBetter
          ? `耗洗髓重铸丹一枚、闭关三十年、本层修为清零 · 以眼下底蕴，约${rebuildChanceText(c.realm - target)}能成「${gotName}」（越早重铸越容易）${ev.topBlocked ? `· 想成最高一档还缺：${ev.topBlocked}` : ''} · 失败品阶再降一等、重伤、折寿六十年`
          : `以眼下底蕴只够「${gotName}」，不比现在好，重铸只会更差`,
        action: 'rebuildFoundation',
        params: { target },
        disabled: !hasPill || busy || !canBetter,
        reason: !canBetter
          ? (ev?.topBlocked ? `眼下只够「${gotName}」；想再往上，还缺：${ev.topBlocked}` : `底蕴不够：先把道心、悟性、法则、法宝养上去（眼下只够「${gotName}」）`)
          : !hasPill ? '需洗髓重铸丹（坊市不卖，元婴境且丹道融会贯通才能炼：千年灵草、古蛟血晶、法则残片）' : '余寿不足九十五年，经不起散功重铸',
      };
    };
    if (c.realm >= 2 && dao && dao !== 'tiandao') out.push(mk(1, dao));
    if (c.realm >= 3 && core && core !== 'jiuwen') out.push(mk(2, core));
    return out;
  }

  act_rebuildFoundation(ch = {}) {
    const s = this.state;
    const c = s.char;
    const target = Number(ch.params?.target);
    if (!isNewRulesRun(s) || (target !== 1 && target !== 2)) return { error: '此生根基不必重铸' };
    if (c.realm <= target) return { error: '境界还不够，重铸不了' };
    if (!hasItem(s, 'xisui_chongzhu_dan')) return { error: '需洗髓重铸丹' };
    if ((c.lifespan - c.age) < 95 * 12) return { error: '余寿不足九十五年，经不起散功重铸（闭关三十年，失败还要折寿六十年）' };
    const table = REALM_QUALITIES[target];
    c.realmQualities = c.realmQualities || {};
    const curId = target === 1 ? (c.daoBaseQuality || c.realmQualities[1]) : (c.goldenCoreQuality || c.realmQualities[2]);
    const curIdx = Math.max(0, table.findIndex((q) => q.id === curId));
    // 按点下去那一刻的底蕴评定（和按钮上写的一样），再闭关三十年
    const ev = evaluateRealmQuality(s, target, 28);
    if (!ev || ev.idx <= curIdx) return { error: '以眼下的底蕴，重铸不会比现在好' };
    removeItem(s, 'xisui_chongzhu_dan', 1);
    const lines = advanceMonths(s, 360, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    c.exp = 0;
    const setQ = (q) => {
      c.realmQualities[target] = q.id;
      if (target === 1) c.daoBaseQuality = q.id; else c.goldenCoreQuality = q.id;
    };
    let text;
    // 试玩修复：成败由「这一世的种子 + 第几次重铸」定死，读档重来结果一样，刷不出来
    s.counters.rebuild_tries = (s.counters.rebuild_tries || 0) + 1;
    const fate = new RNG(((Number(s.seed) || 0) ^ Math.imul(0x9e3779b1, s.counters.rebuild_tries * 7 + target)) >>> 0);
    if (fate.chance(rebuildChance(c.realm - target)) && ev && ev.idx > curIdx) {
      setQ(ev.quality);
      text = `三十年后你出关，旧的${target === 1 ? '道基' : '金丹'}散尽，新的那一副稳稳立住了：成「${ev.quality.name}」。`;
      lines.push(`【重铸成功】${ev.quality.name}（底蕴 ${ev.score} 分）`);
      const ceil = foundationCeilingText(s, target, ev.quality.id);
      if (ceil) lines.push(`【根基前途】${ceil}`);
      if (ev.topBlocked) lines.push(`【差一点】缺天道契机：${ev.topBlocked}`);
      this.pushLog(`${formatWorldYear(worldYear(s), true)}，重铸${target === 1 ? '道基' : '金丹'}成「${ev.quality.name}」`);
    } else {
      const down = table[Math.max(0, curIdx - 1)];
      setQ(down);
      c.injuries = (c.injuries || 0) + 2;
      lines.push(...applyEffects(s, { lifespan: -60 }, this.effectCtx()));
      text = `散功容易，重铸难。三十年里你几次以为要成了，最后还是没立住。${down.id !== curId ? `根基反倒坏了一层，成了「${down.name}」。` : '根基没坏，可也没好。'}`;
      lines.push(`【重铸失败】${down.name} · 重伤 · 折寿六十年`);
      this.pushLog(`${formatWorldYear(worldYear(s), true)}，重铸${target === 1 ? '道基' : '金丹'}失败`);
    }
    recomputeDerived(c);
    s.scene.result = { text, lines, returnTo: 'cave' };
    this.afterAction();
    this.emit();
  }

  act_upgradeCave() {
    const s = this.state;
    const c = s.char;
    const lvl = c.caveLevel || 1;
    const maxCaveLvl = c.realm >= 9 ? 12 : 9;
    if (lvl >= maxCaveLvl) {
      return { error: c.realm < 9 ? '凡间灵脉至多升至九阶，证真仙后方可开辟仙脉洞天' : '仙脉洞天已臻十二阶顶峰' };
    }
    if (lvl >= caveCapForRealm(c.realm)) {
      return { error: `${REALMS[c.realm]?.name}修为镇不住更大的聚灵阵（当前境界至多 ${caveCapForRealm(c.realm)} 阶）` };
    }
    const cost = CAVE_UPGRADE_COSTS[lvl];
    if (c.stones < cost) return { error: `灵石不足，需 ${cost.toLocaleString()} 灵石` };
    c.stones -= cost;
    s.stats.goldSpent = (s.stats.goldSpent || 0) + cost;
    c.caveLevel = lvl + 1;
    const lines = advanceMonths(s, 3, this.rng);
    const qiBonus = CAVE_LINGQI_BONUS[c.caveLevel] || 0;
    const tierTitle = c.caveLevel >= 10 ? `${c.caveLevel}阶仙脉洞天` : `${c.caveLevel}阶聚灵阵`;
    lines.push(`耗费 ${cost.toLocaleString()} 灵石重塑洞天灵脉，洞府晋升【${tierTitle}】（冲关局部聚灵 +${qiBonus}${c.caveLevel >= 10 ? ' · 仙脉自生造化' : (c.caveLevel >= 6 ? ' · 已具逆天聚灵叩关之威' : '')}）。`);
    s.scene.result = {
      text: c.caveLevel >= 10
        ? '亿万灵石溶入虚空根脉，洞府壁垒轰然扩作一方小千仙境！星河仙露垂落如雨，纵逢天地绝灵亦自生浩瀚仙气。'
        : '数道灵石阵柱轰然嵌入洞府四壁，天地灵气倒灌成雾，静室如置仙家洞天。',
      lines,
      fx: 'breakthrough',
      returnTo: 'cave',
    };
    this.afterAction();
    this.emit();
  }

  act_feedPet() {
    const s = this.state;
    const c = s.char;
    const pet = PET_BY_ID[c.petId];
    if (!pet) return { error: '尚未契约伴生灵兽' };
    const lvl = c.petLevel || 1;
    const petCap = maxPetLevel(c);
    if (lvl >= petCap) return { error: '灵兽已到顶阶' };
    const cost = lvl >= 5
      ? Math.round(80000 * Math.pow(2.9, lvl - 5))
      : Math.round(600 * Math.pow(3.2, lvl - 1));
    const coreItem = lvl >= 7 ? 'yuwaixinghe' : 'yaoshou_neidan';
    const needCores = lvl >= 7 ? Math.max(1, lvl - 6) : lvl;
    const coreName = ITEM_BY_ID[coreItem]?.name || coreItem;
    const haveCores = itemCount(s, coreItem);
    if (haveCores < needCores || c.stones < cost) {
      return { error: `进阶需${coreName} ×${needCores}（有 ${haveCores}）与 ${cost.toLocaleString()} 灵石` };
    }
    removeItem(s, coreItem, needCores);
    c.stones -= cost;
    s.stats.goldSpent = (s.stats.goldSpent || 0) + cost;
    const paid = `${coreName} ×${needCores}、${cost.toLocaleString()} 灵石`;
    c.petLevel = lvl + 1;
    recomputeDerived(c);
    const lines = advanceMonths(s, 1, this.rng);
    const stageTag = c.petLevel >= 6 ? `仙兽 ${c.petLevel} 阶` : `${c.petLevel}阶`;
    lines.push(`消耗 ${paid}，伴生灵兽「${pet.name}」蜕变至【${stageTag}】，攻防灵石与护道威能全面跃升！`);
    s.scene.result = {
      text: c.petLevel >= 6
        ? `${pet.name}吞炼仙道精粹后仰天长啸，周身蜕去凡鳞羽壳，凝出太古真灵法相，与你神魂共鸣愈发浑然一体！`
        : `${pet.name}吞下灵粹后周身宝光大盛，血脉枷锁轰然冲开一重，仰首清鸣。`,
      lines,
      fx: 'breakthrough',
      returnTo: 'cave',
    };
    this.afterAction();
    this.emit();
  }

  act_preach() {
    const s = this.state;
    const c = s.char;
    const lines = advanceMonths(s, 3, this.rng);
    const inc = 4 + c.realm * 2 + (s.flags.开宗立派 ? 4 : 0);
    s.counters.teach = (s.counters.teach || 0) + inc;
    c.attrs.道心 += 1;
    c.reputation += 10 + c.realm * 6;
    recomputeDerived(c);
    const lawLines = gainLawExp(s, 10 + c.realm * 4);
    lines.push(`开坛讲道三月，受众顿悟。讲道累计 +${inc}（总计 ${s.counters.teach}），道心 +1，声望 +${10 + c.realm * 6}。`, ...lawLines);
    s.scene.result = {
      text: '你于山门石阶前开坛论道，言及周天行气与大道本源，听讲的散修与凡俗弟子如痴如醉。',
      lines,
      returnTo: c.sectId === 'player_sect' && s.scene.id === 'sectHall' ? 'sectHall' : 'cave',
    };
    this.afterAction();
    this.emit();
  }

  act_recruitDisciple() {
    const s = this.state;
    const c = s.char;
    // 审计修复：门徒上限须在推进时间前校验，免得满员时白扣三个月寿元
    const cap = (c.realm + 1) * 6;
    if ((s.counters.disciples || 0) >= cap) return { error: `以你${REALMS[c.realm]?.name}之境，门下至多 ${cap} 人` };
    const lines = advanceMonths(s, 3, this.rng);
    const add = Math.min(cap - (s.counters.disciples || 0), (s.flags.开宗立派 || (c.sectRank || 0) >= 4) ? 2 : 1);
    s.counters.disciples = (s.counters.disciples || 0) + add;
    if (c.sectId === 'player_sect') c.playerSectDisciples = (c.playerSectDisciples || 0) + add;
    c.reputation += 8 * add;
    lines.push(`收下 ${add} 名良才美质入你门下（累计收徒 ${s.counters.disciples} 人），声望 +${8 * add}。`);
    s.scene.result = {
      text: '数名根骨不俗的少年跪拜奉茶。看着他们眼中的光，你恍惚看见了当年在青石镇河湾渡口的自己。',
      lines,
      returnTo: c.sectId === 'player_sect' && s.scene.id === 'sectHall' ? 'sectHall' : 'cave',
    };
    this.afterAction();
    this.emit();
  }

  /* ---------------- 支柱二：五域行走（严格秘境校验 / 距离耗时 / 首临奖励 / 满探索采撷） ---------------- */

  act_openRegion() {
    this.state.scene = { id: 'regionHub', result: null };
    this.emit();
  }

  act_openExpedition(ch = {}) {
    const expView = ch?.params?.expView || 'zones';
    const zoneId = ch?.params?.zoneId || null;
    const ex = ensureExpeditionState(this.state);
    if (ch?.params?.from === 'cave' || ch?.params?.from === 'regionHub') {
      ex.entryFrom = ch.params.from;
    }
    this.state.scene = { id: 'expedition', expView, zoneId, result: null };
    this.emit();
  }

  act_expeditionAction(ch = {}) {
    return executeExpeditionAction(this, ch?.params || {});
  }

  act_expeditionReset(ch = {}) {
    return resetExpeditionZone(this, ch?.params || {});
  }

  act_expeditionBuy(ch = {}) {
    return buyExpeditionShopItem(this, ch?.params || {});
  }

  act_steleRubbing(ch = {}) {
    const s = this.state;
    const c = s.char;
    if (!isGoldenFingerActive(s, 'gf_signin')) return { error: '未怀万界道碑机缘' };
    const targetKey = ch?.params?.targetKey || `reg:${c.regionId || 'qingniu'}`;
    const flagKey = `道碑拓印:${targetKey}`;
    if (s.flags?.[flagKey]) return { error: '此地古碑道纹已拓印圆满' };
    const lines = advanceMonths(s, 1, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    s.flags[flagKey] = true;
    s.counters.stele_rubbings = (s.counters.stele_rubbings || 0) + 1;
    const asc = isGoldenFingerAscended(s, 'gf_signin');
    const sName = asc ? '星海行道碑' : (GOLDEN_FINGER_BY_ID.gf_signin?.name || '万界道碑');
    const r = c.realm || 0;
    const pm = REALMS[r]?.powerMult || 1;
    const stones = Math.round((480 + r * 260) * Math.pow(pm, 0.5) * (asc ? 1.35 : 1));
    c.stones += stones;
    const rewardByRealm = r >= 9 ? 'yuwaixinghe'
      : r >= 7 ? 'dujie_shengdan'
        : r === 6 ? 'tiandao_lotus'
          : r === 5 ? 'dao_fruit'
            : r === 4 ? 'xukong_jing'
              : r === 3 ? 'huashen_dan'
                : r === 2 ? 'huaying_dan'
                  : r === 1 ? 'jiejin_dan'
                    : 'zhuji_dan';
    addItem(s, rewardByRealm, 1);
    const lawLines = gainLawExp(s, 36 + r * 10, 'space');
    const totalPct = Math.min(13, s.counters.stele_rubbings) * 2.5;
    recomputeDerived(c);
    const placeName = ch?.params?.placeName || ch?.params?.label || REGION_BY_ID[c.regionId]?.name || '山川界碑';
    lines.push(
      `【${sName} · 道碑拓印】铭刻「${placeName}」地脉道纹！永久战力道纹 +2.5%（累计 +${totalPct.toFixed(1)}%），灵石 +${stones.toLocaleString()}，获「${ITEM_BY_ID[rewardByRealm]?.name || rewardByRealm}」×1！`,
      ...lawLines,
    );
    this.pushRumor(`【道碑共鸣】「${c.name}」于${placeName}引动万古道纹共鸣，气象非凡！`);
    s.scene.result = {
      text: `你按掌贴向识海深处的「${sName}」，将${placeName}沉积万载的山河道韵寸寸拓入碑身。古碑嗡鸣震彻丹田，一道不灭道纹烙入你的护体仙光之中！`,
      lines,
      fx: 'breakthrough',
      returnTo: ch?.params?.returnTo || 'regionHub',
      returnMeta: ch?.params?.returnMeta || null,
    };
    this.afterAction();
    this.emit();
  }

  buildRegionNode() {
    const s = this.state;
    const c = s.char;
    const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
    const prog = Math.min(100, Math.round(c.regionProgress?.[region.id] || 0));
    const isAbyssJiuxiao = region.id === 'jiuxiao' && (c.realm || 0) >= 7;
    const baseR = isAbyssJiuxiao
      ? Math.max(region.minRealm || 5, Math.min(REALMS.length - 2, (c.realm || 7) - 1))
      : (region.minRealm || 0);
    const baseName = REALMS[baseR]?.name || '炼气';
    const nextName = baseR < REALMS.length - 1 ? REALMS[baseR + 1]?.name : null;
    const delveLabelName = isAbyssJiuxiao ? '赤霞深渊禁区' : (DELVE_THEMES[region.id]?.name || '五层险地');
    const choices = [
      {
        id: 'region_explore',
        label: `探索${region.name}`,
        hint: `三月 · 遇人遇事 · 已走 ${prog}%`,
        action: 'regionExplore',
      },
      {
        id: 'region_delve',
        label: `下秘境 · ${delveLabelName}`,
        hint: `五层险地（${baseName}各阶${nextName ? `～深处偶现${nextName}妖王` : '诸强'} · 越深越凶越值钱）`,
        action: 'startDelve',
      },
      {
        id: 'region_hunt',
        label: '找妖物斗一场',
        hint: `两月 · 境界随机（常见${baseName}各阶${nextName ? `，偶遇${nextName}游妖` : ''}，强弱不定）`,
        action: 'regionHunt',
      },
      {
        id: 'region_secret',
        label: '寻访当地古迹',
        hint: '半年 · 当地特有的奇遇',
        action: 'secretRealm',
      },
    ];
    if (isGoldenFingerActive(s, 'gf_signin')) {
      const rubKey = `reg:${region.id}`;
      const rubbed = Boolean(s.flags?.[`道碑拓印:${rubKey}`]);
      const rubCnt = Math.min(13, s.counters?.stele_rubbings || 0);
      choices.push({
        id: 'region_stele_rub',
        label: rubbed ? `道碑拓印 · ${region.name}（已拓印）` : `道碑拓印 · 铭刻${region.name}古纹`,
        hint: rubbed
          ? `本州道纹已收录（累计永久战力 +${(rubCnt * 2.5).toFixed(1)}%）`
          : '一月 · 拓印本州山河道纹，获当境破境奇珍、大额灵石、虚空感悟与永久 +2.5% 战力道纹',
        action: 'steleRubbing',
        params: { targetKey: rubKey, placeName: region.name, returnTo: 'regionHub' },
        disabled: rubbed,
        reason: '本州道纹已拓印',
        effect: rubbed ? '' : 'primary',
      });
    }
    choices.push(
      {
        id: 'open_expedition',
        label: '域外征战 · 五域边疆与星海远征',
        hint: c.realm >= 4
          ? `已开放战区征伐 · 实战打磨修为、夺军功换域外星核与混沌灵液（当前军功 ${ensureExpeditionState(s).merit.toLocaleString()}）`
          : '化神境解锁 · 可提前预览五大域外战区沙盘与军需阁',
        action: 'openExpedition',
        params: { expView: 'zones', from: 'regionHub' },
        effect: c.realm >= 4 ? 'primary' : '',
      },
      { id: 'open_map', label: '远行他乡', hint: '去别的地方', action: 'openRegionMap' },
    );
    // v10.0.12 探索满 100% 才出现的「采灵脉」排在远行他乡后面（玩家反馈：新按钮把远行挤出屏幕，以为走不了）
    if (prog >= 100 && region.veinYield) {
      choices.push({
        id: 'region_vein',
        label: `采灵脉 · ${region.veinYield.label}`,
        hint: veinsOn(s) ? `半年 · 采当地灵材与一枚地脉灵晶 · 吸掉当地灵脉三成（现 ${Math.round(regionVein(s, region.id))}%）` : '半年 · 采当地灵材',
        action: 'regionVein',
        disabled: veinsOn(s) && regionVein(s, region.id) < harvestMin(s, VEIN_HARVEST_MIN),
        reason: `当地灵脉只剩 ${Math.round(regionVein(s, region.id))}%，不到四成采不动，过些年再来`,
      });
    }
    choices.push({ id: 'back_hub', label: '回主界', hint: '', action: 'backHub' });
    return {
      id: 'regionHub',
      title: region.name,
      text: `${regionDescFor(s, region)}\n\n出产：${regionSpecialtyFor(s, region)}　·　已走过 ${prog}%${prog >= 100 ? '（可采灵脉）' : ''}　·　凶险 ${'★'.repeat(region.danger)}`,
      choices,
      subhub: true,
    };
  }

  /**
   * 野外找妖物 / 搜山遇妖 / 五层秘境守卫的随机小境界与稀有越境生成（v8.9.2）：
   * 彻底告别所有怪千篇一律只标「炼气」或死板单一档位：
   * - 按当地生态基础境 baseR = region.minRealm 起步，随机掷出不同小境界（弱妖 / 同阶 / 凶悍精英 / 稀有高一境初期游妖）；
   * - 秘境 1→5 层随深度层层递进且每次随机波动，深层与守殿 Boss 可随机刷出高一大境初期镇殿妖王；
   * - 绝不跨 +2/+3 大境一刀秒杀，且优先从真实对应境界生态池选怪。
   */
  rollWildEncounter(region, { mode = 'hunt', floor = 1 } = {}) {
    const charR = this.state?.char?.realm || 0;
    const rawBaseR = (region?.id === 'jiuxiao' && charR >= 7)
      ? Math.max(region.minRealm || 5, Math.min(REALMS.length - 2, charR - 1))
      : (region?.minRealm || 0);
    const baseR = Math.max(0, Math.min(REALMS.length - 1, rawBaseR));
    const rng = this.rng;
    const maxLayerOf = (r) => Math.max(0, (REALMS[r]?.layers || 1) - 1);

    let targetRealm = baseR;
    let targetLayer = 0;
    let tier = 'normal'; // 'weak' | 'normal' | 'elite' | 'cross' | 'boss'
    let prefix = '';
    let lootMult = 1;
    let extraMult = 0;

    if (mode === 'delve') {
      const f = clamp(floor || 1, 1, 5);
      if (f === 5) {
        // 第 5 层镇殿 Boss：45% 概率高一大境初期～中期妖王，55% 本境大圆满镇殿妖王
        if (baseR < REALMS.length - 1 && rng.chance(0.45)) {
          targetRealm = baseR + 1;
          targetLayer = baseR + 1 === 0 ? rng.int(1, 3) : (rng.chance(0.3) ? Math.min(1, maxLayerOf(targetRealm)) : 0);
          tier = 'cross';
          prefix = '【镇殿妖王】';
          lootMult = 1.55;
        } else {
          targetRealm = baseR;
          targetLayer = maxLayerOf(baseR);
          tier = 'boss';
          prefix = '【镇殿大妖】';
          lootMult = 1.3;
          extraMult = 0.18;
        }
      } else if (f === 4) {
        if (baseR < REALMS.length - 1 && rng.chance(0.32)) {
          targetRealm = baseR + 1;
          targetLayer = 0;
          tier = 'cross';
          prefix = '【内阵强妖】';
          lootMult = 1.45;
        } else {
          targetRealm = baseR;
          targetLayer = baseR === 0 ? rng.int(6, 8) : rng.int(Math.max(0, maxLayerOf(baseR) - 1), maxLayerOf(baseR));
          tier = rng.chance(0.35) ? 'elite' : 'normal';
          if (tier === 'elite') { prefix = '【凶悍】'; lootMult = 1.28; extraMult = 0.12; }
        }
      } else if (f === 3) {
        if (baseR < REALMS.length - 1 && rng.chance(0.22)) {
          targetRealm = baseR + 1;
          targetLayer = 0;
          tier = 'cross';
          prefix = '【潜伏强妖】';
          lootMult = 1.45;
        } else {
          targetRealm = baseR;
          targetLayer = baseR === 0 ? rng.int(4, 7) : rng.int(1, Math.min(2, maxLayerOf(baseR)));
          tier = rng.chance(0.25) ? 'elite' : 'normal';
          if (tier === 'elite') { prefix = '【异变】'; lootMult = 1.25; extraMult = 0.10; }
        }
      } else if (f === 2) {
        targetRealm = baseR;
        targetLayer = baseR === 0 ? rng.int(2, 5) : rng.int(0, Math.min(1, maxLayerOf(baseR)));
        tier = rng.chance(0.18) ? 'elite' : 'normal';
        if (tier === 'elite') { prefix = '【凶悍】'; lootMult = 1.22; extraMult = 0.10; }
      } else {
        targetRealm = baseR;
        targetLayer = baseR === 0 ? rng.int(0, 3) : 0;
        tier = targetLayer === 0 ? 'weak' : 'normal';
      }
    } else {
      // hunt / explore：真实野外随机生态分布（弱妖 / 同阶随机 / 凶悍头目 / 12% 越境游妖）
      const roll = rng.next();
      if (roll < 0.28) {
        targetRealm = baseR;
        targetLayer = baseR === 0 ? rng.int(0, 2) : 0;
        tier = 'weak';
      } else if (roll < 0.68) {
        targetRealm = baseR;
        targetLayer = baseR === 0 ? rng.int(3, 6) : rng.int(Math.min(1, maxLayerOf(baseR)), Math.min(2, maxLayerOf(baseR)));
        tier = 'normal';
      } else if (roll < 0.88 || baseR >= REALMS.length - 1) {
        targetRealm = baseR;
        targetLayer = baseR === 0 ? rng.int(7, 8) : maxLayerOf(baseR);
        tier = 'elite';
        prefix = '【凶悍】';
        lootMult = 1.3;
        extraMult = 0.12;
      } else {
        targetRealm = baseR + 1;
        targetLayer = 0;
        tier = 'cross';
        prefix = '【越境游妖】';
        lootMult = 1.5;
      }
    }

    // 生态选怪：优先本地匹配该目标境界的怪物；找妖物/越境时优先真妖兽/邪祟，避免把「筑基修士/私矿打手」称作游妖
    const regMatches = (region?.enemies || []).filter((id) => (ENEMY_BY_ID[id]?.realm || 0) === targetRealm);
    const demonRegMatches = mode === 'hunt' ? regMatches.filter((id) => ENEMY_BY_ID[id]?.isDemon) : [];
    let eid;
    if (demonRegMatches.length) {
      eid = rng.pick(demonRegMatches);
    } else if (regMatches.length) {
      eid = rng.pick(regMatches);
    } else {
      const globalPool = ENEMIES.filter(
        (e) => e.realm === targetRealm && !e.mortal && !e.isRival && !e.bossOnly && !e.id.startsWith('nem_') && e.id !== 'heart_demon',
      );
      const demonGlobal = globalPool.filter((e) => e.isDemon);
      const pickPool = demonGlobal.length ? demonGlobal : globalPool;
      eid = pickPool.length ? rng.pick(pickPool).id : rng.pick(region?.enemies || ['wolf']);
    }
    const def = ENEMY_BY_ID[eid] || ENEMY_BY_ID.wolf;
    const isBeast = Boolean(def.isDemon);
    // 按敌手身份（妖魔 vs 人修/傀儡）精校前缀，杜绝「【越境游妖】筑基修士」之类违和称呼
    if (prefix) {
      if (!isBeast) {
        prefix = prefix
          .replace('越境游妖', '越境强敌')
          .replace('镇殿妖王', '镇殿强敌')
          .replace('镇殿大妖', '镇殿强敌')
          .replace('内阵强妖', '内阵强敌')
          .replace('潜伏强妖', '潜伏强敌');
      }
    }

    let tierOverride = null;
    if (targetRealm === 12) {
      tierOverride = '大罗极境';
    }
    const realmLabelText = formatSubRealm(targetRealm, targetLayer, tierOverride);

    let scaleMult;
    if (tier === 'cross') {
      scaleMult = Number((1.02 + (targetLayer > 0 ? 0.1 : 0) + (mode === 'delve' && floor === 5 ? 0.08 : 0)).toFixed(2));
    } else if (targetRealm === 0) {
      scaleMult = Number((0.78 + targetLayer * 0.095 + extraMult).toFixed(2));
    } else if (targetRealm === 12) {
      const immBase = tier === 'boss' ? 1.38 : tier === 'elite' ? 1.22 : tier === 'normal' ? 1.06 : 0.94;
      scaleMult = Number(immBase.toFixed(2));
    } else {
      scaleMult = Number((0.84 + targetLayer * 0.13 + extraMult).toFixed(2));
    }

    // 对手境界在你之下时，不写「越境、凶横、强敌」，改按弱者口吻
    const weakerThanYou = targetRealm < charR;
    if (weakerThanYou) prefix = '';
    const displayName = prefix ? `${prefix}${def.name}` : def.name;
    const quant = isBeast ? '一头' : '一名';
    const intro = weakerThanYou
      ? `前方撞见${quant}${def.name}（${realmLabelText}），境界远在你之下，却仗着地头熟，不肯让路。`
      : tier === 'cross'
      ? `异动！撞见${displayName}（${realmLabelText}），气息凶横远胜寻常——若力有不逮可随时抽身退走，斩之则有重赏！`
      : tier === 'boss'
        ? `镇殿强敌「${def.name}」（${realmLabelText}）缓缓现身，煞气弥漫全殿！`
        : tier === 'elite'
          ? `${quant}气息格外暴戾的${displayName}（${realmLabelText}）猛扑而来！`
          : `前方窜出${quant}${def.name}（${realmLabelText}）。`;

    return {
      enemyId: eid,
      def,
      realm: targetRealm,
      layer: targetLayer,
      realmLabel: realmLabelText,
      scaleMult,
      tier,
      displayName,
      lootMult,
      intro,
    };
  }

  act_regionExplore(ch = {}) {
    const s = this.state;
    const c = s.char;
    const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
    s.counters.region_explore = (s.counters.region_explore || 0) + 1;
    const lines = advanceMonths(s, 3, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    c.regionProgress = c.regionProgress || {};
    const prev = c.regionProgress[region.id] || 0;
    const gainProg = this.rng.int(9, 16);
    c.regionProgress[region.id] = Math.min(100, prev + gainProg);
    if (prev < 100 && c.regionProgress[region.id] >= 100) {
      const rewardItem = this.rng.pick(region.exploreRewards || ['lingcao']);
      addItem(s, rewardItem, 1);
      c.reputation += 25 + region.danger * 12;
      lines.push(`【走遍${region.name}】此地已走遍，可以采灵脉了。获赠「${ITEM_BY_ID[rewardItem]?.name || rewardItem}」。`);
      this.pushRumor(`【风闻】${c.name}走遍了${region.name}。`);
    }

    // 剧本里的当地大事：闲逛时偶尔撞上
    if (this.rng.chance(0.15)) {
      const hev = localHistory(s, this.registry);
      if (hev) {
        const preface = beginHistoryEvent(s, hev);
        this.openScene(hev.id);
        if (preface) s.scene.preface = preface;
        this.afterAction();
        this.emit();
        return;
      }
    }
    // v8.1/v9.7 万象因果遇事：敛息藏锋招惹是非；威压外放则宵小不敢近身；高境（r>=7）显著降低野外打脸拦截频率
    const baseFsChance = c.auraStance === 'hide' ? 0.36 : c.auraStance === 'show' ? 0.12 : 0.26;
    const fsChance = (c.realm || 0) >= 7 ? baseFsChance * 0.38 : baseFsChance;
    if (this.rng.chance(fsChance)) {
      startFaceSlapEncounter(this, { context: 'explore', returnTo: ch.params?.returnTo || 'regionHub', note: lines });
      this.afterAction();
      this.emit();
      return;
    }
    const ev = pickEvent(s, this.rng, this, this.rng.chance(0.7) ? 'wild' : 'world', region.id);
    const petExp = petBonuses(c).explore || 0;
    const freedomBonus = (sectPerks(c).freedom || 0) * 0.35;
    const evChance = clamp((c.rootId === 'kongjian' ? 0.85 : 0.68) + petExp + freedomBonus, 0.2, 0.96);
    if (ev && this.rng.chance(evChance)) {
      this.openEvent(ev);
      this.afterAction();
      this.emit();
      return;
    }

    if (this.rng.chance(c.auraStance === 'show' ? 0.22 : 0.45) && region.enemies?.length) {
      const enc = this.rollWildEncounter(region, { mode: 'explore' });
      lines.push(`你在${region.name}深处撞见了盘踞此地的${enc.def.isDemon ? '妖邪' : '凶徒'}：${enc.intro}`);
      return this.startCombat({
        enemy: enc.enemyId,
        matchRealm: enc.realm,
        scaleMult: enc.scaleMult,
        realmLabel: enc.realmLabel,
        displayName: enc.displayName,
        desc: enc.def.desc,
      }, { lines });
    }
    const lootId = this.rng.pick(region.exploreRewards || ['lingcao']);
    const eraLoot = 1 + (currentWorldEra(s).combatLoot || 0);
    const stones = Math.round((30 + region.danger * 55) * Math.pow(REALMS[c.realm]?.powerMult || 1, 0.52) * eraLoot * (1 + freedomBonus));
    c.stones += stones;
    addItem(s, lootId, 1);
    lines.push(`搜山寻幽有所收获：灵石 +${stones.toLocaleString()}，${ITEM_BY_ID[lootId]?.name || lootId} ×1（探索度 ${c.regionProgress[region.id]}%）。`);
    s.scene.result = {
      text: `你沿${region.name}古道深入数十里，拨开荒草断碑，于隐蔽石隙间寻得前人遗物。`,
      lines,
      returnTo: ch.params?.returnTo || 'regionHub',
    };
    this.afterAction();
    this.emit();
  }

  /* ---------------- 五层秘境探幽（Roguelike 风险回报爬塔） ---------------- */

  act_startDelve() {
    const s = this.state;
    const c = s.char;
    const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
    const theme = DELVE_THEMES[region.id] || DELVE_THEMES.qingniu;
    const delveName = (region.id === 'jiuxiao' && (c.realm || 0) >= 7) ? '赤霞深渊禁区' : theme.name;
    const lines = advanceMonths(s, 3, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    s.delve = {
      regionId: region.id,
      name: delveName,
      floor: 1,
      maxFloor: 5,
      haulStones: 0,
      haulExp: 0,
      haulLaw: 0,
      haulItems: [],
      log: [...lines, `踏入「${delveName}」第一层，禁制森严，越深处重宝越多。`],
    };
    s.scene = { id: 'delve', result: null };
    this.afterAction();
    this.emit();
  }

  delveMultiplier(floor) {
    return [1.0, 1.4, 1.9, 2.6, 3.5][clamp((floor || 1) - 1, 0, 4)];
  }

  buildDelveNode() {
    const s = this.state;
    const c = s.char;
    const dv = s.delve;
    if (!dv) return this.buildRegionNode();
    const region = REGION_BY_ID[dv.regionId] || REGION_BY_ID.qingniu;
    const theme = DELVE_THEMES[region.id] || DELVE_THEMES.qingniu;
    const fName = theme.floors[dv.floor - 1] || `第${dv.floor}层`;
    const mult = this.delveMultiplier(dv.floor);
    const isBoss = dv.floor >= dv.maxFloor;
    const haulNames = dv.haulItems.length
      ? dv.haulItems.map((id) => ITEM_BY_ID[id]?.name || id).slice(-5).join('、')
      : '暂无';

    const choices = [];
    if (isBoss) {
      choices.push(
        {
          id: 'delve_boss',
          label: '稳扎稳打战守殿强敌，取深处秘藏',
          hint: '斗法 · 留有退路 · 输了捏符遁出，丢一半未带出所得',
          action: 'delveStep',
          params: { kind: 'boss' },
          effect: 'primary',
        },
        {
          id: 'delve_boss_lethal',
          label: '不留退路死战妖王，独吞全殿重宝',
          hint: '生死搏杀（封殿禁逃，战败即陨落！）· 妖王更凶，但胜出战利 ×1.6 + 额外高品奇珍',
          action: 'delveStep',
          params: { kind: 'boss_lethal' },
        },
      );
    } else {
      choices.push(
        {
          id: 'delve_fight',
          label: '打退守卫，拿宝物',
          hint: '斗法 · 赢了直接下一层',
          action: 'delveStep',
          params: { kind: 'fight' },
        },
        {
          id: 'delve_chest',
          label: '破开禁制，找暗格',
          hint: '神识、气运检定 · 失手会受伤',
          action: 'delveStep',
          params: { kind: 'chest' },
        },
        {
          id: 'delve_stele',
          label: '看看古碑，稳稳往下走',
          hint: '没有风险 · 涨点法则感悟和修为，进入下一层',
          action: 'delveStep',
          params: { kind: 'stele' },
        },
      );
    }
    choices.push({
      id: 'delve_extract',
      label: dv.floor === 1 && !dv.haulStones && !dv.haulItems.length ? '退出秘境' : '见好就收，带着东西出去',
      hint: `带走这趟拿到的全部东西（灵石 ${dv.haulStones.toLocaleString()} · 奇珍 ${dv.haulItems.length} 件）`,
      action: 'delveExtract',
      effect: dv.haulItems.length >= 2 ? 'primary' : '',
    });

    const baseR = (region.id === 'jiuxiao' && (c.realm || 0) >= 7)
      ? Math.max(region.minRealm || 5, Math.min(REALMS.length - 2, (c.realm || 7) - 1))
      : (region.minRealm || 0);
    const baseName = REALMS[baseR]?.name || '炼气';
    const nextName = baseR < REALMS.length - 1 ? REALMS[baseR + 1]?.name : null;
    const floorDangerText = dv.floor === 1
      ? `外围多为${baseName}低～中阶游妖`
      : dv.floor === 2
        ? `浅殿常见${baseName}中阶守卫，偶有凶悍精英`
        : dv.floor === 3
          ? `中枢已有${baseName}中～高阶妖物${nextName ? `，小概率潜伏${nextName}初期异兽` : ''}`
          : dv.floor === 4
            ? `内阵多为${baseName}高阶～大圆满${nextName ? `，常有${nextName}初期强妖镇守` : ''}`
            : `深殿镇守大妖随机现身（${baseName}大圆满${nextName ? ` 或 ${nextName}初期妖王` : ''}）`;

    return {
      id: 'delve',
      title: `${dv.name} · 第 ${dv.floor}/${dv.maxFloor} 层【${fName}】`,
      text: `地宫幽深，灵光与煞气交织。越往深处，妖物境界越高、收获越厚。\n当前层妖气：${floorDangerText}。\n\n【身上带着（尚未带出）】灵石 ${dv.haulStones.toLocaleString()} · 修为 ${dv.haulExp.toLocaleString()} · 法则 +${dv.haulLaw} · 奇珍：${haulNames}\n\n${dv.log.slice(-4).join('\n')}`,
      choices,
      subhub: true,
    };
  }

  act_delveStep(ch) {
    const s = this.state;
    const c = s.char;
    const dv = s.delve;
    if (!dv) return this.act_openRegion();
    const kind = ch.params?.kind || 'stele';
    const region = REGION_BY_ID[dv.regionId] || REGION_BY_ID.qingniu;
    const mult = this.delveMultiplier(dv.floor);
    const eraDelve = 1 + (currentWorldEra(s).delveLoot || 0);
    const pm = REALMS[c.realm]?.powerMult || 1;
    // 高境刷低级新手秘境时，修为与法则按境界落差衰减，杜绝真仙蹲青石老窑刷满级修为
    const overlevelDanger = (region.id === 'jiuxiao' && (c.realm || 0) >= 7) ? Math.max(region.danger || 1, (c.realm || 7)) : ((region.danger || 1) + 1);
    const overlevelGap = Math.max(0, (c.realm || 0) - overlevelDanger);
    const overlevelMult = overlevelGap > 0 ? Math.pow(0.45, overlevelGap) : 1;
    const baseStones = Math.round((55 + region.danger * 70) * Math.pow(pm, 0.5) * mult * eraDelve * (overlevelGap > 0 ? 0.65 : 1));
    const baseExp = Math.round(monthlyExp(s) * (1.2 + dv.floor * 0.45) * eraDelve * overlevelMult);
    const rewardPool = region.exploreRewards?.length ? region.exploreRewards : ['lingcao'];

    if (kind === 'fight' || kind === 'boss' || kind === 'boss_lethal') {
      const isBossFight = kind === 'boss' || kind === 'boss_lethal';
      const isLethalBoss = kind === 'boss_lethal';
      const timeNotes = advanceMonths(s, 2, this.rng);
      if (isDead(s) || c.demon >= 100) { this.afterAction(); this.emit(); return; }
      const enc = this.rollWildEncounter(region, { mode: 'delve', floor: isBossFight ? 5 : dv.floor });
      const bossPool = region.veinYield?.items?.length ? region.veinYield.items : rewardPool;
      const item = this.rng.pick(isBossFight ? bossPool : rewardPool);
      const extraItem = isLethalBoss ? this.rng.pick(bossPool) : null;
      const stoneWin = Math.round((isLethalBoss ? baseStones * 3.0 : isBossFight ? baseStones * 1.9 : baseStones) * enc.lootMult);
      const expWin = Math.round((isLethalBoss ? baseExp * 2.6 : isBossFight ? baseExp * 1.8 : baseExp) * enc.lootMult);
      const lawWin = Math.max(2, Math.round((isLethalBoss ? 44 + region.danger * 10 : isBossFight ? 32 + region.danger * 8 : 10 + dv.floor * 4) * overlevelMult * (enc.tier === 'cross' ? 1.35 : 1)));
      const combatSpec = {
        enemy: enc.enemyId,
        matchRealm: enc.realm,
        scaleMult: isLethalBoss ? Number((enc.scaleMult * 1.14).toFixed(2)) : enc.scaleMult,
        realmLabel: enc.realmLabel,
        displayName: isLethalBoss ? `狂化镇殿·${enc.displayName}` : enc.displayName,
        desc: isLethalBoss ? `${enc.def.desc}（死斗禁制封殿，此战无路可退，不死不休！）` : enc.def.desc,
        ...(isLethalBoss ? { noFlee: true, fleePenalty: 1 } : {}),
        win: {
          text: isLethalBoss
            ? `血战到底，狂化的「${enc.displayName}」（${enc.realmLabel}）终于在你剑下轰然伏诛！全殿禁制随之瓦解，最深处的压箱重宝悉数落入你手中！`
            : isBossFight
              ? `镇殿强敌「${enc.displayName}」（${enc.realmLabel}）轰然倒地。秘境最深处的封印洞开，满殿奇珍灵石尽入你囊中。`
              : `斩灭守关「${enc.displayName}」（${enc.realmLabel}）。你搜刮秘室灵藏，沿石阶继续向第 ${dv.floor + 1} 层迈进。`,
          delveAdvance: { kind, stones: stoneWin, exp: expWin, law: lawWin, item, extraItem },
          returnTo: isBossFight ? 'regionHub' : 'delve',
          fx: isBossFight ? 'breakthrough' : 'alchemy',
        },
      };
      if (!isLethalBoss) {
        combatSpec.lose = {
          text: '秘境守卫煞威滔天。危急关头你捏碎逃生玉符破阵遁出——性命无忧，却遗落了半数未带出的秘境战利。',
          delveEscape: true,
          effects: { injury: 1 },
          returnTo: 'regionHub',
        };
      }
      return this.startCombat(combatSpec, { lines: [...timeNotes, `【${dv.name}·第${dv.floor}层${isLethalBoss ? '·生死死战' : ''}】${enc.intro}`] });
    }

    if (kind === 'chest') {
      const timeNotes = advanceMonths(s, 1, this.rng);
      if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
      const p = clamp(0.46 + c.attrs.神识 * 0.008 + c.attrs.气运 * 0.008 + ((isGoldenFingerActive(s, 'gf_karma_mirror') || s.flags?.['金手指_因果融魂']) ? 0.12 : 0), 0.25, 0.92);
      if (this.rng.chance(p)) {
        const item = this.rng.pick(rewardPool);
        const stones = Math.round(baseStones * 1.15);
        dv.haulStones += stones;
        dv.haulItems.push(item);
        dv.haulExp += Math.round(baseExp * 0.6);
        dv.floor = Math.min(dv.maxFloor, dv.floor + 1);
        dv.log.push(`破禁得手。暂存灵石 +${stones.toLocaleString()}、${ITEM_BY_ID[item]?.name || item} ×1，踏入第 ${dv.floor} 层。`);
        s.scene.result = {
          text: `你神识如丝拆解了三道古禁，暗格弹开，露出灵光湛湛的「${ITEM_BY_ID[item]?.name || item}」与满匣灵石。`,
          lines: [...timeNotes, `暂存战利：灵石 +${stones.toLocaleString()}，${ITEM_BY_ID[item]?.name || item} ×1`, `已深入第 ${dv.floor}/${dv.maxFloor} 层`],
          fx: 'alchemy',
          returnTo: 'delve',
        };
      } else {
        const dmg = Math.max(1, Math.round(c.maxHp * 0.16));
        c.hp = Math.max(1, c.hp - dmg);
        c.injuries = (c.injuries || 0) + 1;
        dv.floor = Math.min(dv.maxFloor, dv.floor + 1);
        dv.log.push(`禁制反噬。气血 -${dmg}，你咬牙冲过暗道进入第 ${dv.floor} 层。`);
        s.scene.result = {
          text: '古禁突生变故，数道赤色阵雷炸裂。你仓促护体受了皮外伤，顺势跃入下一层石廊。',
          lines: [...timeNotes, `气血 -${dmg}，伤势 +1`, `已深入第 ${dv.floor}/${dv.maxFloor} 层`],
          fx: 'combat_hit',
          returnTo: 'delve',
        };
      }
      this.afterAction();
      this.emit();
      return;
    }

    // kind === 'stele'
    // 审计修复：参悟原本不耗时，零风险刷修为。每层参悟耗时两个月（与闭关同口径对比，收益约 1.35 倍而非 2.8 倍）
    const timeNotes = advanceMonths(s, 2, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    const lawGain = Math.max(2, Math.round((14 + dv.floor * 5 + region.danger * 3) * overlevelMult));
    dv.haulLaw += lawGain;
    dv.haulExp += Math.round(baseExp * 0.9);
    dv.haulStones += Math.round(baseStones * 0.45);
    dv.floor = Math.min(dv.maxFloor, dv.floor + 1);
    dv.log.push(`残碑悟道。暂存法则 +${lawGain}、修为 +${Math.round(baseExp * 0.9).toLocaleString()}，进入第 ${dv.floor} 层。`);
    s.scene.result = {
      text: '石壁残碑上留着前代大能的剑痕道韵。你驻足静观一炷香，受益匪浅，随后从容踏入更深处。',
      lines: [...timeNotes, `暂存战利：法则感悟 +${lawGain}，修为 +${Math.round(baseExp * 0.9).toLocaleString()}`, `已深入第 ${dv.floor}/${dv.maxFloor} 层`],
      returnTo: 'delve',
    };
    this.afterAction();
    this.emit();
  }

  bankDelveHaul(ratio = 1, clearedAll = false) {
    const s = this.state;
    const c = s.char;
    const dv = s.delve;
    if (!dv) return [];
    const lines = [];
    const stones = Math.round(dv.haulStones * ratio);
    const exp = Math.round(dv.haulExp * ratio);
    const law = Math.round(dv.haulLaw * ratio);
    if (stones > 0) { c.stones += stones; lines.push(`带出灵石 +${stones.toLocaleString()}`); }
    if (exp > 0) { const got = gainExp(s, exp); if (got) lines.push(`沉淀修为 +${got.toLocaleString()}`); }
    if (law > 0) lines.push(...gainLawExp(s, law));
    const keepCount = Math.ceil(dv.haulItems.length * ratio);
    const kept = dv.haulItems.slice(0, keepCount);
    for (const id of kept) {
      addItem(s, id, 1);
      lines.push(`收入储物袋：${ITEM_BY_ID[id]?.name || id} ×1`);
    }
    if (clearedAll) {
      s.counters.delves = (s.counters.delves || 0) + 1;
      s.counters.secrets = (s.counters.secrets || 0) + 1;
      c.secretsCleared = c.secretsCleared || [];
      const delveKey = `delve:${dv.regionId}`;
      if (!c.secretsCleared.includes(delveKey)) c.secretsCleared.push(delveKey);
      c.reputation += 25 + (REGION_BY_ID[dv.regionId]?.danger || 1) * 10;
      lines.push(`【五层秘境通关】累计通关 ${s.counters.delves} 次，声望大涨。`);
      this.pushRumor(`【秘境】「${c.name}」走完了「${dv.name}」五层。`);
    }
    s.delve = null;
    return lines;
  }

  act_delveExtract() {
    const s = this.state;
    const dv = s.delve;
    if (!dv) return this.act_openRegion();
    const name = dv.name;
    const floor = dv.floor;
    const lines = this.bankDelveHaul(1, false);
    s.scene = {
      id: 'regionHub',
      result: {
        text: lines.length
          ? `你见好就收，于「${name}」第 ${floor} 层激发传送玉符安然退回地面，所有战利分毫不失。`
          : `你审时度势，退出了「${name}」。`,
        lines,
        fx: lines.length ? 'alchemy' : null,
        returnTo: 'regionHub',
      },
    };
    this.afterAction();
    this.emit();
  }

  act_regionVein() {
    const s = this.state;
    const c = s.char;
    const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
    if ((c.regionProgress?.[region.id] || 0) < 100 || !region.veinYield) return { error: '须探索度满 100% 方可采撷' };
    if (veinsOn(s) && regionVein(s, region.id) < harvestMin(s, VEIN_HARVEST_MIN)) return { error: '当地灵脉太薄，采不动' };
    const overdraw = veinsOn(s) && regionVein(s, region.id) < VEIN_HARVEST_MIN;
    const lines = advanceMonths(s, 6, this.rng);
    noteDeed(s, 'vein');
    if (activeTide(s)) s.tide.harvested = true;
    if (overdraw && s.calamity) {
      s.calamity.overdraw = Math.min(0.18, (Number(s.calamity.overdraw) || 0) + 0.06);
      lines.push(`【透支地脉】灵脉不足四成还硬采，下一次大劫劫威 +${Math.round(s.calamity.overdraw * 100)}%。`);
    }
    if (veinsOn(s)) {
      setRegionVein(s, region.id, regionVein(s, region.id) - VEIN_HARVEST_COST);
      addItem(s, VEIN_ITEM, 1);
      lines.push(`采得地脉灵晶 ×1，当地灵脉降到 ${Math.round(regionVein(s, region.id))}%。`);
    }
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    const vy = region.veinYield;
    const eraVein = currentWorldEra(s).veinMult || 1;
    const item = this.rng.pick(vy.items || region.exploreRewards || ['lingcao']);
    // 审计修复：原按「当前层所需修为」的百分比给，高境界时是闭关的上百倍。改为与闭关同口径：六个月月修为 × 灵眼倍率
    const veinMult = Math.min(1.6, 1 + (vy.expPct || 0.08) * 3);
    const gotExp = gainExp(s, Math.round(monthlyExp(s) * 6 * veinMult * eraVein));
    const gotStones = Math.round((vy.stones || 100) * eraVein);
    c.stones += gotStones;
    addItem(s, item, 1);
    lines.push(`【${vy.label}】灵石 +${gotStones.toLocaleString()}，修为 +${gotExp.toLocaleString()}，采得「${ITEM_BY_ID[item]?.name || item}」×1。`);
    s.scene.result = {
      text: `你熟门熟路潜入${region.name}核心灵眼，趁潮汐吐纳之机采撷灵粹，满载而归。`,
      lines,
      fx: 'alchemy',
      returnTo: 'regionHub',
    };
    this.afterAction();
    this.emit();
  }

  act_regionHunt() {
    const s = this.state;
    const c = s.char;
    const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
    const lines = advanceMonths(s, 2, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    const enc = this.rollWildEncounter(region, { mode: 'hunt' });
    lines.push(`你在${region.name}循着${enc.def.isDemon ? '妖气' : '煞气'}追出十里——${enc.intro}`);
    return this.startCombat({
      enemy: enc.enemyId,
      matchRealm: enc.realm,
      scaleMult: enc.scaleMult,
      realmLabel: enc.realmLabel,
      displayName: enc.displayName,
      desc: enc.def.desc,
    }, { lines });
  }

  act_openRegionMap() {
    this.state.scene = { id: 'regionMap', result: null };
    this.emit();
  }

  travelMonthsTo(targetRegion) {
    const c = this.state.char;
    const cur = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
    const dist = Math.max(1, Math.abs((targetRegion.distIndex ?? 0) - (cur.distIndex ?? 0)));
    let months = Math.min(12, Math.max(3, dist * 3));
    if (c.rootId === 'kongjian') months = Math.max(2, Math.round(months * 0.5));
    else if (c.rootId === 'feng') months = Math.max(2, Math.round(months * 0.7));
    if (sectPerks(c).freedom) months = Math.max(2, months - 1);
    return months;
  }

  buildRegionMapNode() {
    const s = this.state;
    const c = s.char;
    const choices = REGIONS.map((r) => {
      const unlocked = c.realm >= r.minRealm;
      const isHere = c.regionId === r.id;
      const prog = Math.min(100, Math.round(c.regionProgress?.[r.id] || 0));
      const reqName = REALMS[r.minRealm]?.name || '炼气';
      const months = this.travelMonthsTo(r);
      const isNew = !(c.visitedLocations || []).includes(r.name);
      return {
        id: `goto_${r.id}`,
        label: `${r.name}${isHere ? '（当前）' : ''} · ${prog}%${isNew && unlocked ? ' [新]' : ''}`,
        hint: unlocked ? `${months}月 · ${r.specialty}` : `需达「${reqName}境」方可踏足`,
        action: 'gotoRegion',
        params: { regionId: r.id, months },
        disabled: !unlocked || isHere,
        reason: isHere ? '已在此地' : `需${reqName}境`,
      };
    });
    choices.push({ id: 'back_region', label: '返回', hint: '回五域行走', action: 'openRegion' });
    return {
      id: 'regionMap',
      title: '远行他乡',
      text: `五域辽阔，远行耗时随路程增减（初到一地可得当地见闻）。\n\n当前所在：${c.location} | 已踏足 ${(c.visitedLocations || []).length}/8 地`,
      choices,
      subhub: true,
    };
  }

  act_gotoRegion(ch) {
    const s = this.state;
    const c = s.char;
    const region = REGION_BY_ID[ch.params?.regionId];
    if (!region) return;
    if (c.realm < region.minRealm) return { error: `需达${REALMS[region.minRealm]?.name}境方可前往` };
    const months = ch.params?.months || this.travelMonthsTo(region);
    const lines = advanceMonths(s, months, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    c.regionId = region.id;
    c.location = region.name;
    c.stayRegionMonths = 0; // 换州重置同地驻留计数
    c.regionProgress = c.regionProgress || {};
    if (c.regionProgress[region.id] == null) c.regionProgress[region.id] = 0;
    const firstLines = this.firstArrivalGifts(region);
    lines.push(...firstLines.filter((l) => l.startsWith('【初到')));
    lines.push(`跋涉${months}月，抵达「${region.name}」。`);
    lines.push(...firstLines.filter((l) => !l.startsWith('【初到')));
    const ev = pickEvent(s, this.rng, this, 'world', region.id);
    if (ev && this.rng.chance(0.55)) {
      this.openEvent(ev);
      this.afterAction();
      this.emit();
      return;
    }
    s.scene.result = { text: regionDescFor(s, region), lines, returnTo: 'regionHub' };
    this.afterAction();
    this.emit();
  }

  /** 第一次到某地的见面礼（远行、赴约共用）。返回要显示的几行；不是第一次就返回空。 */
  firstArrivalGifts(region) {
    const s = this.state;
    const c = s.char;
    const lines = [];
    c.visitedLocations = c.visitedLocations || ['青石镇'];
    if (c.visitedLocations.includes(region.name)) return lines;
    c.visitedLocations.push(region.name);
    const NON_GIFT_PINNACLE = new Set(['tiandao_lotus', 'dujie_shengdan', 'dao_fruit']);
    const giftPool = (region.exploreRewards || ['lingcao']).filter((id) => !NON_GIFT_PINNACLE.has(id));
    const firstGift = giftPool[0] || 'faze_canpian';
    addItem(s, firstGift, 1);
    c.attrs.悟性 += 1;
    c.reputation += 10 + region.danger * 6;
    recomputeDerived(c);
    lines.push(`【初到${region.name}】眼界大开。悟性 +1，声望 +${10 + region.danger * 6}，获特产「${ITEM_BY_ID[firstGift]?.name || firstGift}」×1。`);
    if (isGoldenFingerActive(s, 'gf_signin')) {
      const signScale = Math.pow(REALMS[c.realm]?.powerMult || 1, 0.45);
      const bonusStones = Math.round((240 + region.danger * 220) * signScale);
      c.stones += bonusStones;
      const sName = isGoldenFingerAscended(s, 'gf_signin') ? '星海行道碑' : (GOLDEN_FINGER_BY_ID.gf_signin?.name || '机缘');
      lines.push(`【${sName}】初到此地：灵石 +${bonusStones.toLocaleString()}。`);
      this.pushRumor(`【五域风闻】「${c.name}」初入${region.name}，当地人多了一桩谈资。`);
    }
    return lines;
  }

  /* ---------------- 支柱三：仙门大殿（境界礼聘 / 两年刷新限量任务板 / 真开宗立派 / 叛门黑名单） ---------------- */

  act_openSectHall() {
    if (!this.state.char.sectId) return this.act_sectRecruit();
    this.state.scene = { id: 'sectHall', result: null };
    this.emit();
  }

  buildSectHallNode() {
    const s = this.state;
    const c = s.char;
    if (!c.sectId) return this.buildRecruitNode();
    if (c.sectId === 'player_sect') return this.buildPlayerSectHallNode();
    const sect = SECT_BY_ID[c.sectId];
    if (!sect) return this.buildRecruitNode();
    const rankIdx = c.sectRank || 0;
        const nextTrial = SECT_PROMOTION_TRIALS.find((t) => t.fromRank === rankIdx);
    const veinCost = 80 + rankIdx * 50;
    const choices = [
      { id: 'sect_missions', label: '差事榜', hint: '每三年换一批差事', action: 'openSectMissions' },
      { id: 'sect_library', label: '藏经阁', hint: '用贡献换本门功法', action: 'openSectLibrary' },
      { id: 'sect_treasury', label: '宝库', hint: '用贡献换破境丹药、灵材与法器', action: 'openSectTreasury' },
      {
        id: 'sect_vein',
        label: '灵脉聚灵阵',
        hint: `一年 · 耗 ${veinCost} 贡献，借门中灵脉加快修炼与参悟`,
        action: 'sectVein',
        disabled: c.contribution < veinCost,
        reason: `需 ${veinCost} 贡献`,
      },
      {
        id: 'sect_promote',
        label: nextTrial ? `晋升考核 · ${sectRankName(c.sectId, nextTrial.toRank, c.gender)}` : '已到最高职阶',
        hint: nextTrial ? `需${REALMS[nextTrial.minRealm]?.name}、${nextTrial.contribution} 贡献（升职后扣一半）` : `你已是${sectRankName(c.sectId, rankIdx, c.gender)}`,
        action: 'openSectPromote',
        disabled: !nextTrial,
        reason: '已至最高职阶',
      },
      {
        id: 'sect_leave',
        label: c.sectId === 'sanxiu' ? '不再做散修' : '脱离门户',
        hint: c.sectId === 'sanxiu'
          ? '辞别后一年内暂不可另投门户，无其他惩罚'
          : '原门户永不再收，五年内别处也不收，声望大跌',
        action: 'sectLeave',
      },
      { id: 'back_hub', label: '离开', hint: '返回主界面', action: 'backHub' },
    ];
    return {
      id: 'sectHall',
      title: `${sect.name} · ${sect.seat}`,
      text: `${sectDescFor(s, sect)}\n\n当前身份：${sectRankName(c.sectId, rankIdx, c.gender)}（第 ${rankIdx + 1}/${SECT_RANKS.length} 级）\n贡献：${c.contribution.toLocaleString()}　·　本门传承：${sect.technique}`,
      choices,
      subhub: true,
    };
  }

  buildPlayerSectHallNode() {
    const s = this.state;
    const c = s.char;
    const name = c.playerSectName || `${c.name}道宗`;
    const lvl = c.playerSectLevel || 1;
    const maxSectLvl = c.realm >= 9 ? 8 : 5;
    const upCost = PLAYER_SECT_UPGRADE_COSTS[lvl] || Math.round(15000 * Math.pow(3.5, lvl - 1));
    const discCount = Math.max(c.playerSectDisciples || 0, s.counters.disciples || 0);
    c.playerSectDisciples = discCount;
    s.counters.disciples = discCount;
    const choices = [
      {
        id: 'psect_upgrade',
        label: lvl >= maxSectLvl
          ? (c.realm < 9 ? '门户（凡间五阶已满）' : '不朽仙门（已到八阶）')
          : `${lvl >= 5 ? '升格仙门灵脉' : '扩建门户'}（${lvl}→${lvl + 1}阶）`,
        hint: lvl >= maxSectLvl
          ? (c.realm < 9 ? '凡间山门已达五阶顶峰，证真仙后可升格 6~8 阶仙门灵脉' : '八阶仙门大阵已臻极境')
          : `耗 ${upCost.toLocaleString()} 灵石 · 提升门人岁贡、宗门底蕴与冲关聚灵威能`,
        action: 'upgradePlayerSect',
        disabled: lvl >= maxSectLvl || c.stones < upCost,
        reason: lvl >= maxSectLvl
          ? (c.realm < 9 ? '凡间限五阶，证真仙后可扩建仙门灵脉' : '已到八阶仙门顶峰')
          : `需 ${upCost.toLocaleString()} 灵石`,
      },
      {
        id: 'psect_recruit',
        label: '收徒',
        hint: `三个月 · 收一到两名弟子，声望上涨（现有 ${discCount} / ${(c.realm + 1) * 6} 人）`,
        action: 'recruitDisciple',
        disabled: discCount >= (c.realm + 1) * 6,
        reason: `本境门下已满 ${(c.realm + 1) * 6} 人`,
      },
      { id: 'psect_preach', label: '开坛讲道', hint: `三个月 · 道心 +1，声望上涨，法则感悟略增`, action: 'preach' },
      { id: 'psect_tribute', label: '收门人的岁贡', hint: `半年 · 门户越大、门徒越多，收的灵石、贡献与仙材越丰厚`, action: 'collectTribute' },
      { id: 'sect_missions', label: '差事榜', hint: '每三年换一批宗门事务', action: 'openSectMissions' },
      { id: 'sect_library', label: '藏经阁', hint: '学门户里收藏的功法', action: 'openSectLibrary' },
      { id: 'sect_treasury', label: '宝库', hint: '用门户积蓄换丹药灵材', action: 'openSectTreasury' },
      { id: 'back_hub', label: '离开', hint: '返回主界面', action: 'backHub' },
    ];
    return {
      id: 'sectHall',
      title: `${name} · 祖师大殿（${lvl}阶${lvl >= 6 ? '仙门' : ''}）`,
      text: `${PLAYER_SECT_TEMPLATE.desc}\n\n当前身份：开山祖师（${lvl}阶${lvl >= 6 ? '仙门灵脉' : '山门'} · 门徒 ${discCount} 人）\n门户积蓄：${c.contribution.toLocaleString()}　·　灵石：${c.stones.toLocaleString()}`,
      choices,
      subhub: true,
    };
  }

  act_upgradePlayerSect() {
    const s = this.state;
    const c = s.char;
    const lvl = c.playerSectLevel || 1;
    const maxSectLvl = c.realm >= 9 ? 8 : 5;
    if (lvl >= maxSectLvl) {
      return { error: c.realm < 9 ? '凡间山门已到五阶，证真仙后方可升格仙门灵脉' : '仙门灵脉已到八阶顶峰' };
    }
    const cost = PLAYER_SECT_UPGRADE_COSTS[lvl] || Math.round(15000 * Math.pow(3.5, lvl - 1));
    if (c.stones < cost) return { error: `灵石不足，需 ${cost.toLocaleString()} 灵石` };
    c.stones -= cost;
    s.stats.goldSpent = (s.stats.goldSpent || 0) + cost;
    c.playerSectLevel = lvl + 1;
    c.reputation += 80 * c.playerSectLevel;
    const lines = advanceMonths(s, 3, this.rng);
    lines.push(`耗费 ${cost.toLocaleString()} 灵石重铸山门灵脉，${this.currentSectName()}晋升为 ${c.playerSectLevel} 阶${c.playerSectLevel >= 6 ? '不朽仙门' : '宗门'}，声望 +${80 * c.playerSectLevel}。`);
    s.scene.result = {
      text: c.playerSectLevel >= 6
        ? '九天仙脉引入护山大阵，云海翻涌间仙鹤齐鸣，四方真仙大能亦遣使奉礼道贺！'
        : '护山大阵重新布过，各地散修慕名来投。',
      lines,
      fx: 'breakthrough',
      returnTo: 'sectHall',
    };
    this.afterAction();
    this.emit();
  }

  act_collectTribute() {
    const s = this.state;
    const c = s.char;
    const lines = advanceMonths(s, 6, this.rng);
    const lvl = c.playerSectLevel || 1;
    const disc = Math.max(1, c.playerSectDisciples || 0, s.counters.disciples || 1);
    c.playerSectDisciples = Math.max(c.playerSectDisciples || 0, s.counters.disciples || 0);
    s.counters.disciples = c.playerSectDisciples;
    const stones = Math.round((250 + disc * 135) * lvl * Math.pow(REALMS[c.realm]?.powerMult || 1, 0.38));
    const contrib = 140 * lvl + disc * 30;
    c.stones += stones;
    c.contribution += contrib;
    const tribItem = lvl >= 7 ? 'yuwaixinghe' : lvl >= 6 ? 'faze_canpian' : c.realm >= 2 ? 'qiannian_lingcao' : 'lingcao';
    addItem(s, tribItem, 1);
    lines.push(`门下弟子呈上岁贡：灵石 +${stones.toLocaleString()}，门户积蓄 +${contrib}，${ITEM_BY_ID[tribItem]?.name || '灵草'} ×1。`);
    s.scene.result = { text: '诸堂执事依次呈上灵脉账簿与药园收成，山门运转井井有条。', lines, returnTo: 'sectHall' };
    this.afterAction();
    this.emit();
  }

  ensureSectBoard() {
    const s = this.state;
    const c = s.char;
    const key = SECT_MISSIONS[c.sectId] ? c.sectId : 'sanxiu';
    const list = SECT_MISSIONS[key] || SECT_MISSIONS.sanxiu;
    if (s.sectBoard && s.sectBoard.sectId === key && c.age < s.sectBoard.refreshAt) {
      return s.sectBoard;
    }
    // 筛选当前职阶/境界可达的任务；确保至少有 1 项可执行悬赏，避免炼气新人整榜全锁
    // 审计修复：做过的任务按工期四倍冷却，冷却中的不上榜（原先长任务做完新榜已出，顶档可连着接）
    const cooling = (m) => (s.flags[`任务冷却:${m.id}`] || 0) > c.age;
    const eligible = list.filter((m) => (c.sectRank || 0) >= m.minRank && c.realm >= m.minRealm && !cooling(m));
    const lowFallback = [...list].filter((m) => !cooling(m)).sort((a, b) => (a.minRealm - b.minRealm) || (a.minRank - b.minRank));
    let picked = [];
    if (eligible.length >= 3) {
      picked = [...eligible].sort(() => this.rng.next() - 0.5).slice(0, 3);
    } else if (eligible.length > 0) {
      const rest = lowFallback.filter((m) => !eligible.some((e) => e.id === m.id)).sort(() => this.rng.next() - 0.5);
      picked = [...eligible, ...rest].slice(0, 3);
    } else if (lowFallback.length > 0) {
      picked = lowFallback.slice(0, 3);
    } else {
      // 若全部任务恰好都在冷却，取最早解冻的 1–3 件兜底，避免空榜
      picked = [...list].sort((a, b) => ((s.flags[`任务冷却:${a.id}`] || 0) - (s.flags[`任务冷却:${b.id}`] || 0)) || (a.minRealm - b.minRealm)).slice(0, 3);
    }
    s.sectBoard = {
      sectId: key,
      refreshAt: c.age + 36,
      slots: picked.map((m) => ({ missionId: m.id, done: false })),
    };
    return s.sectBoard;
  }

  act_openSectMissions() {
    this.ensureSectBoard();
    this.state.scene = { id: 'sectMissions', result: null };
    this.emit();
  }

  buildSectMissionsNode() {
    const s = this.state;
    const c = s.char;
    const board = this.ensureSectBoard();
    const list = SECT_MISSIONS[c.sectId] || SECT_MISSIONS.sanxiu;
    const remainM = Math.max(1, board.refreshAt - c.age);
    const choices = board.slots.map((slot) => {
      const m = list.find((x) => x.id === slot.missionId);
      if (!m) return null;
      const okRank = (c.sectRank || 0) >= m.minRank;
      const okRealm = c.realm >= m.minRealm;
      const reqRank = sectRankName(c.sectId, m.minRank, c.gender);
      const reqRealm = REALMS[m.minRealm]?.name || '炼气';
      return {
        id: `m_${m.id}`,
        label: `${slot.done ? '【已完成】' : `【${m.tier}】`}${m.title}`,
        hint: slot.done
          ? `本期已完成，待 ${remainM} 月后换榜`
          : okRank && okRealm
            ? `${m.months}月 · 贡献 +${m.contribution} · 灵石 +${m.stones}${m.enemy ? ' · 含斗法' : ''}`
            : `需${reqRank}且达${reqRealm}境`,
        action: 'runSectMission',
        params: { missionId: m.id },
        disabled: slot.done || !(okRank && okRealm),
        reason: slot.done ? '本期已完成' : !okRank ? `需${reqRank}` : `需${reqRealm}境`,
      };
    }).filter(Boolean);
    choices.push({ id: 'sect_daily', label: '日常差事', hint: '三月 · 稳妥攒贡献，不用斗法', action: 'sectTask', params: { returnTo: 'sectMissions' } });
    choices.push({ id: 'back_sect', label: '返回大殿', hint: '', action: 'openSectHall' });
    return {
      id: 'sectMissions',
      title: `${this.currentSectName()} · 差事榜`,
      text: `每三年换三件差事（距下次还有 ${remainM} 个月），每件只能做一次。\n\n累计完成差事：${s.counters.sect_missions_done || 0} 次`,
      choices,
      subhub: true,
    };
  }

  act_runSectMission(ch) {
    const s = this.state;
    const c = s.char;
    const board = this.ensureSectBoard();
    const list = SECT_MISSIONS[c.sectId] || SECT_MISSIONS.sanxiu;
    const m = list.find((x) => x.id === ch.params?.missionId);
    const slot = board.slots.find((x) => x.missionId === ch.params?.missionId);
    if (!m || slot?.done) return { error: '该榜文已销榜' };
    const totalM = m.months || 3;
    const expGain = Math.round(monthlyExp(s) * totalM * 0.55);
    if (m.enemy) {
      // 战斗任务：先扣一半筹备耗时，战败不再白扣全额耗时
      const prepM = Math.max(1, Math.floor(totalM / 2));
      const remainM = totalM - prepM;
      const lines = advanceMonths(s, prepM, this.rng);
      lines.push(`接下「${m.title}」（筹备${prepM}月）：${m.desc}`);
      const eDef = ENEMY_BY_ID[m.enemy];
      const missionRealm = (eDef && (eDef.realm || 0) > (m.minRealm || 0)) ? Math.max(m.minRealm || 0, c.realm) : null;
      return this.startCombat({
        enemy: m.enemy,
        ...(missionRealm != null ? { matchRealm: missionRealm } : {}),
        win: {
          text: `差事办完了。「${m.title}」已经交差，记下一笔功劳。`,
          missionId: m.id,
          missionMonths: totalM,
          remainMonths: remainM,
          effects: {
            contribution: m.contribution,
            stones: m.stones,
            reputation: m.reputation || 0,
            exp: expGain,
          },
          returnTo: 'sectMissions',
          log: `差事·${m.title}`,
        },
        lose: {
          text: '强敌难挡，你及时抽身退回（只耗了准备的时日），这件差事仍挂在榜上。',
          effects: { hp: Math.max(10, Math.round(c.maxHp * 0.25)), injury: 1 },
          returnTo: 'sectHall',
        },
      }, { lines });
    }
    const lines = advanceMonths(s, totalM, this.rng);
    if (slot) slot.done = true;
    s.flags[`任务冷却:${m.id}`] = c.age + Math.max(12, totalM * 4);
    s.counters.sect_missions_done = (s.counters.sect_missions_done || 0) + 1;
    c.contribution += m.contribution;
    c.stones += m.stones;
    c.reputation += (m.reputation || 0);
    const got = gainExp(s, expGain);
    lines.push(`${m.desc}\n任务圆满：贡献 +${m.contribution}，灵石 +${m.stones}，修为 +${got.toLocaleString()}。`);
    const ev = pickEvent(s, this.rng, this, 'sect');
    if (ev && this.rng.chance(0.32)) {
      this.openEvent(ev);
      this.afterAction();
      this.emit();
      return;
    }
    s.scene.result = { text: `你办妥了「${m.title}」，回去交了差。`, lines, returnTo: 'sectMissions' };
    this.afterAction();
    this.emit();
  }

  act_openSectLibrary() {
    this.state.scene = { id: 'sectLibrary', result: null };
    this.emit();
  }

  buildSectLibraryNode() {
    const s = this.state;
    const c = s.char;
    const manuals = SECT_LIBRARIES[c.sectId] || SECT_LIBRARIES.sanxiu;
    const isPlayerSect = c.sectId === 'player_sect';
    const pLvl = c.playerSectLevel || 1;
    const choices = manuals.map((m) => {
      const learned = c.techniques.some((t) => t.id === m.id);
      const okRank = (c.sectRank || 0) >= m.minRank;
      const okLevel = !isPlayerSect || !m.minLevel || pLvl >= m.minLevel;
      const okCost = c.contribution >= m.cost;
      const reqRank = sectRankName(c.sectId, m.minRank, c.gender);
      const stats = `${m.grade || '玄'}品·${m.align || '中'} · 修炼+${Math.round(m.speed * 100)}% 攻+${Math.round(m.atk * 100)}% · 「${m.artName}」`;
      return {
        id: `lib_${m.id}`,
        label: `${m.name}${learned ? '（已学会）' : `（${m.cost} ${isPlayerSect ? '积蓄' : '贡献'}）`}`,
        hint: learned ? stats : (!okLevel ? `需将门户扩建至 ${m.minLevel} 阶仙门 · ${stats}` : (!okRank ? `需${reqRank}方可借阅 · ${stats}` : stats)),
        action: 'buySectManual',
        params: { manualId: m.id },
        disabled: learned || !okLevel || !okRank || !okCost,
        reason: learned ? '已习得' : !okLevel ? `需 ${m.minLevel} 阶门户` : !okRank ? `需${reqRank}` : `需 ${m.cost} 贡献`,
      };
    });
    choices.push({ id: 'back_sect', label: '离开藏经阁', hint: '', action: 'openSectHall' });
    return {
      id: 'sectLibrary',
      title: `${this.currentSectName()} · 藏经阁`,
      text: `楼阁六重，玉简流光。学会后到洞府「功法」里选用（最多同时用 ${maxTechSlots(c.realm)} 部）。\n\n${c.sectId === 'sanxiu' ? `自己收着的这些功法，琢磨熟了，修炼、攻、防都按 ${Math.round((sectTechMult(c) - 1) * 100)}% 加成计。` : (isPlayerSect ? `本门功法修炼、攻、防都按 ${Math.round((sectTechMult(c) - 1) * 100)}% 加成计（一阶门户 20%，每扩建一阶多 6%，六阶以上 50%）。` : `只要还在${this.currentSectName()}，本门功法修炼、攻、防都按 ${Math.round((sectTechMult(c) - 1) * 100)}% 加成计（${sectRankName(c.sectId, 0, c.gender)} 20%，每升一阶多 6%，${sectRankName(c.sectId, 5, c.gender)} 50%）。`)}\n\n当前职阶：${sectRankName(c.sectId, c.sectRank || 0, c.gender)}${isPlayerSect ? `（门户 ${pLvl} 阶）` : ''}　·　可用${isPlayerSect ? '积蓄' : '贡献'}：${c.contribution.toLocaleString()}`,
      choices,
      subhub: true,
    };
  }

  act_buySectManual(ch) {
    const s = this.state;
    const c = s.char;
    const key = SECT_LIBRARIES[c.sectId] ? c.sectId : 'sanxiu';
    const manuals = SECT_LIBRARIES[c.sectId] || SECT_LIBRARIES.sanxiu;
    const m = manuals.find((x) => x.id === ch.params?.manualId);
    if (!m) return;
    if (c.techniques.some((t) => t.id === m.id)) return { error: '已参悟此典' };
    if (c.sectId === 'player_sect' && m.minLevel && (c.playerSectLevel || 1) < m.minLevel) {
      return { error: `门户品阶不足（需扩建至 ${m.minLevel} 阶）` };
    }
    if ((c.sectRank || 0) < m.minRank) return { error: `职阶不足（需${sectRankName(c.sectId, m.minRank, c.gender)}）` };
    if (c.contribution < m.cost) return { error: `贡献不足（需 ${m.cost}）` };
    c.contribution -= m.cost;
    s.stats.contribSpent = (s.stats.contribSpent || 0) + m.cost;
    const techObj = {
      id: m.id, name: m.name, speed: m.speed, atk: m.atk, def: m.def,
      lifespan: m.lifespan, lawId: m.lawId, artName: m.artName, grade: m.grade, align: m.align, sectId: key,
    };
    c.techniques.push(techObj);
    const equipped = this.autoEquipIfSpace(techObj);
    const lawLines = m.lawId ? gainLawExp(s, 45 + m.minRank * 25, m.lawId) : [];
    recomputeDerived(c);
    if (manuals.every((x) => c.techniques.some((t) => t.id === x.id))) {
      s.flags['读遍藏经阁'] = true;
    }
    this.pushLog(`藏经阁参悟${m.name}`);
    s.scene.result = {
      text: `你将${m.name}玉简贴于眉心，万千道纹如星河灌顶，领悟绝学「${m.artName}」。\n\n${m.desc}`,
      lines: [
        `消耗贡献 ${m.cost}，习得 ${m.name}${equipped ? '（已自动选用）' : '（可到洞府「功法」里选用）'}`,
        ...lawLines,
      ],
      fx: 'breakthrough',
      returnTo: 'sectLibrary',
    };
    this.afterAction();
    this.emit();
  }

  act_openSectTreasury() {
    this.state.scene = { id: 'sectTreasury', result: null };
    this.emit();
  }

  buildSectTreasuryNode() {
    const s = this.state;
    const c = s.char;
    const items = SECT_TREASURY[c.sectId] || SECT_TREASURY.sanxiu;
    const isPlayerSect = c.sectId === 'player_sect';
    const pLvl = c.playerSectLevel || 1;
    const choices = items.map((entry, idx) => {
      const def = ITEM_BY_ID[entry.itemId];
      const okRank = (c.sectRank || 0) >= entry.minRank;
      const okLevel = !isPlayerSect || !entry.minLevel || pLvl >= entry.minLevel;
      const okCost = c.contribution >= entry.cost;
      const reqRank = sectRankName(c.sectId, entry.minRank, c.gender);
      return {
        id: `tr_${idx}_${entry.itemId}`,
        label: `兑换 ${def?.name || entry.itemId}（${entry.cost} 贡献）`,
        hint: !okLevel ? `需将门户扩建至 ${entry.minLevel} 阶仙门方可解锁宝库此层` : (okRank ? `${itemEffectText(def) ? `${itemEffectText(def)}。` : ''}${entry.note} · ${def?.desc || ''}` : `需${reqRank}方可兑换`),
        action: 'buySectTreasury',
        params: { idx },
        disabled: !okLevel || !okRank || !okCost,
        reason: !okLevel ? `需 ${entry.minLevel} 阶门户` : !okRank ? `需${reqRank}` : `需 ${entry.cost} 贡献`,
      };
    });
    choices.push({ id: 'back_sect', label: '返回大殿', hint: '', action: 'openSectHall' });
    return {
      id: 'sectTreasury',
      title: `${this.currentSectName()} · 宝库`,
      text: `宝库禁制森严，凭本门腰牌和贡献才能换取破境丹药与灵材。\n\n当前职阶：${sectRankName(c.sectId, c.sectRank || 0, c.gender)}${isPlayerSect ? `（门户 ${pLvl} 阶）` : ''}　·　可用${isPlayerSect ? '积蓄' : '贡献'}：${c.contribution.toLocaleString()}`,
      choices,
      subhub: true,
    };
  }

  act_buySectTreasury(ch) {
    const s = this.state;
    const c = s.char;
    const items = SECT_TREASURY[c.sectId] || SECT_TREASURY.sanxiu;
    const entry = items[ch.params?.idx];
    if (!entry) return;
    if (c.sectId === 'player_sect' && entry.minLevel && (c.playerSectLevel || 1) < entry.minLevel) {
      return { error: `门户品阶不足（需扩建至 ${entry.minLevel} 阶）` };
    }
    if ((c.sectRank || 0) < entry.minRank) return { error: '职阶不足' };
    if (c.contribution < entry.cost) return { error: '贡献不足' };
    c.contribution -= entry.cost;
    s.stats.contribSpent = (s.stats.contribSpent || 0) + entry.cost;
    const line = addItem(s, entry.itemId, 1);
    recomputeDerived(c);
    s.scene.result = {
      text: '管事记下你用掉的贡献，从架上取下东西交到你手中。',
      lines: [`消耗贡献 ${entry.cost}`, line],
      fx: 'alchemy',
      returnTo: 'sectTreasury',
    };
    this.afterAction();
    this.emit();
  }

  act_sectVein() {
    const s = this.state;
    const c = s.char;
    const rankIdx = c.sectRank || 0;
    const cost = 80 + rankIdx * 50;
    if (c.contribution < cost) return { error: `贡献不足（需 ${cost}）` };
    c.contribution -= cost;
    s.stats.contribSpent = (s.stats.contribSpent || 0) + cost;
    s.counters.night_cultivate = (s.counters.night_cultivate || 0) + 4;
    const lines = advanceMonths(s, 12, this.rng);
    const mult = 1.5 + rankIdx * 0.22;
    const got = gainExp(s, cultivationExp(s, 12, mult));
    const lawLines = gainLawExp(s, 22 + rankIdx * 12);
    lines.push(`聚灵大阵全开一年：修为 +${got.toLocaleString()}`, ...lawLines);
    s.scene.result = {
      text: '门中灵脉全力运转，灵气浓如白雾，修炼事半功倍。',
      lines,
      fx: 'breakthrough',
      returnTo: canBreakthrough(c) ? 'hub' : 'sectHall',
    };
    this.afterAction();
    this.emit();
  }

  act_openSectPromote() {
    this.state.scene = { id: 'sectPromote', result: null };
    this.emit();
  }

  buildSectPromoteNode() {
    const s = this.state;
    const c = s.char;
    const rankIdx = c.sectRank || 0;
    const trial = SECT_PROMOTION_TRIALS.find((t) => t.fromRank === rankIdx);
    if (!trial) return this.buildSectHallNode();
    const missing = [];
    if (c.realm < trial.minRealm) missing.push(`需达${REALMS[trial.minRealm]?.name}境`);
    if (c.contribution < trial.contribution) missing.push(`需 ${trial.contribution} 贡献（当前 ${c.contribution}）`);
    for (const [k, v] of Object.entries(trial.minAttrs || {})) {
      if ((c.attrs[k] || 0) < v) missing.push(`${k}需 ≥ ${v}（当前 ${Math.round(c.attrs[k] || 0)}）`);
    }
    const payCost = Math.round(trial.contribution * 0.5);
    const flavor = trial.sectFlavor?.[c.sectId] || trial.desc;
    return {
      id: 'sectPromote',
      title: `晋升考核 · ${sectRankName(c.sectId, trial.toRank, c.gender)}`,
      text: `${trial.desc}\n\n【本门考核】${flavor}\n\n考核条件：${REALMS[trial.minRealm]?.name}境 · 贡献 ≥ ${trial.contribution}（胜出后扣 ${payCost}）${Object.entries(trial.minAttrs || {}).map(([k, v]) => ` · ${k} ≥ ${v}`).join('')}${missing.length ? `\n\n尚欠条件：${missing.join('；')}` : '\n\n条件已齐，可以登台应考。'}`,
      choices: [
        {
          id: 'start_promote',
          label: `登台应考 · ${sectRankName(c.sectId, trial.toRank, c.gender)}`,
          hint: missing.length ? missing[0] : `胜出后扣 ${payCost} 贡献，升任新职`,
          action: 'sectPromote',
          disabled: missing.length > 0,
          reason: missing[0] || '',
          effect: 'primary',
        },
        { id: 'back_sect', label: '改日再来', hint: '', action: 'openSectHall' },
      ],
    };
  }

  act_sectPromote() {
    const s = this.state;
    const c = s.char;
    const trial = SECT_PROMOTION_TRIALS.find((t) => t.fromRank === (c.sectRank || 0));
    if (!trial) return;
    if (c.realm < trial.minRealm || c.contribution < trial.contribution) return { error: '晋升条件尚未满足' };
    for (const [k, v] of Object.entries(trial.minAttrs || {})) {
      if ((c.attrs[k] || 0) < v) return { error: `${k}不足` };
    }
    const flavor = trial.sectFlavor?.[c.sectId] || trial.desc;
    const payCost = Math.round(trial.contribution * 0.5);
    return this.startCombat({
      enemy: trial.enemy,
      matchRealm: 'player', // 「击败同阶考官」：考官跟你同境
      isDemon: false,
      nonLethal: true,
      returnToOnFlee: 'sectHall',
      win: {
        text: `钟鸣三响。你胜过考官，正式升为「${this.currentSectName()} · ${sectRankName(c.sectId, trial.toRank, c.gender)}」。`,
        promoteRank: trial.toRank,
        promoteCost: payCost,
        effects: { reputation: 40 + trial.toRank * 30, attrs: { 道心: 3 } },
        returnTo: 'sectHall',
        fx: 'breakthrough',
        log: `晋升${sectRankName(c.sectId, trial.toRank, c.gender)}`,
      },
      lose: {
        text: '你未能接住考官杀招，拱手认负退下擂台。长老淡声道：「回去再磨三年罢。」',
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.35)) },
        returnTo: 'sectHall',
      },
    }, { lines: [`【晋升考核】${flavor}`] });
  }

  act_sectLeave() {
    const s = this.state;
    const c = s.char;
    const oldId = c.sectId;
    if (!oldId || oldId === 'player_sect') return;
    if (oldId === 'sanxiu') {
      c.sectId = null;
      c.sectRank = 0;
      c.contribution = 0;
      s.sectBoard = null;
      // 审计修复：辞别再重入可无限重抽任务榜、叠入门效果。散修辞别后一年内不能再入任何门户
      c.sectLeaveUntil = c.age + 12;
      c.sectLeaveReason = 'sanxiu';
      recomputeDerived(c);
      s.scene.result = {
        text: '你与散修同道作别。一年之后，再择门户不迟。',
        lines: ['已辞别散修（一年内不可再入门户）'],
        returnTo: 'hub',
      };
      this.afterAction();
      this.emit();
      return;
    }
    const oldName = SECT_BY_ID[oldId]?.name || '原门户';
    c.sectBlacklist = c.sectBlacklist || {};
    c.sectBlacklist[oldId] = true;
    c.betrayCount = (c.betrayCount || 0) + 1;
    c.sectLeaveUntil = c.age + 60; // 5 年冷却
    c.sectLeaveReason = 'betray';
    const repLoss = 100 * c.betrayCount;
    const karmaLoss = 40 * c.betrayCount;
    // 叛门时收回原宗专属传承功法（彻底杜绝「入门抄书→叛门→再手动装备」白嫖各派秘传）
    c.techniques = (c.techniques || []).filter((t) => t.sectId !== oldId);
    c.equippedTechs = (c.equippedTechs || []).filter((tid) => c.techniques.some((x) => x.id === tid));
    if (c.equippedTechs.length === 0) {
      const nonSect = c.techniques.slice(0, maxTechSlots(c.realm));
      c.equippedTechs = nonSect.map((t) => t.id);
      if (c.equippedTechs.length === 0) c._manualUnequip = true;
    }
    c.sectId = null;
    c.sectRank = 0;
    c.contribution = 0;
    c.reputation -= repLoss;
    c.karma -= karmaLoss;
    s.sectBoard = null;
    s.flags['临阵脱逃'] = true;
    recomputeDerived(c);
    this.pushRumor(`【门户除名】「${c.name}」叛离${oldName}，被除名。`);
    s.scene.result = {
      text: `你交还了${oldName}的腰牌，转身离去。\n\n${oldName}将你除名，永不再收；五年之内，别的门户也不会收你。`,
      lines: [`${oldName}永不再收`, `五年内不能投身任何门户`, `声望 -${repLoss}，业力 -${karmaLoss}，贡献清零`],
      returnTo: 'hub',
    };
    this.afterAction();
    this.emit();
  }

  /* ---------------- 支柱四：市集坊间、十年拍卖、书肆残卷、问道擂台与天机阁 ---------------- */

  act_openCity() {
    if (this.state.scene?.id === 'tianji' && this.state.scene?.board === 'youth' && this.state.youthBoard) {
      this.state.youthBoard.overtakenAlert = null;
    }
    this.state.scene = { id: 'cityHub', result: null };
    this.emit();
  }

  /** v8.1：坊间走动，触发酒楼/摊位/丹坊/拍卖等网文打脸遇事。 */
  act_cityEncounter(ch = {}) {
    const s = this.state;
    const lines = advanceMonths(s, 2, this.rng);
    startFaceSlapEncounter(this, { context: 'city', returnTo: ch.params?.returnTo || 'cityHub', note: lines });
    this.afterAction();
    this.emit();
  }

  /** v8.2：坊间盛会（赌石鉴宝 / 丹器斗法 / 天骄茶会）。 */
  act_openFair() {
    this.state.scene = { id: 'fairHub', result: null };
    this.emit();
  }

  act_fairPlay(ch = {}) {
    return resolveFairPlay(this, ch.params || {});
  }

  /** v8.2：恩怨簿（查看未报旧怨并主动登门清算 + 查看六大靠山威慑）。 */
  act_openGrudgeBook() {
    this.state.scene = { id: 'grudgeBook', result: null };
    this.emit();
  }

  act_grudgeRevenge(ch = {}) {
    const s = this.state;
    const gid = ch.params?.grudgeId;
    if (!gid) return this.act_openGrudgeBook();
    const lines = advanceMonths(s, 1, this.rng);
    const fs = startGrudgeRevenge(this, gid, { returnTo: 'grudgeBook', note: lines });
    if (!fs) return this.act_openGrudgeBook();
    this.afterAction();
    this.emit();
  }

  /** v8.1：动态遇事（万象打脸引擎）策略结算入口。 */
  act_faceSlapResolve(ch = {}) {
    return resolveFaceSlapChoice(this, ch.params?.tactic || 'walk');
  }

  /** 切换修为外露（藏起修为 / 如实显露 / 放出威压），不耗时间。 */
  act_cycleAuraStance(ch = {}) {
    const s = this.state;
    if (!s || s.flags?.finished || ['faceSlap', 'combat', 'tribulation', 'ending', 'reviveOffer'].includes(s.scene?.id)) {
      return { error: '此刻无法切换修为外露' };
    }
    const c = s.char;
    const order = ['hide', 'normal', 'show'];
    const cur = c.auraStance || 'normal';
    const next = (ch.params?.stance && order.includes(ch.params.stance))
      ? ch.params.stance
      : order[(order.indexOf(cur) + 1) % order.length];
    c.auraStance = next;
    const info = AURA_STANCES[next] || AURA_STANCES.normal;
    if (ch.params?.silent) {
      this.emit();
      return info;
    }
    const detail = next === 'hide'
      ? `你收起气息，别人现在看你只有「${perceivedRealmLabel(c)}」。`
      : next === 'show'
        ? `你放出威压，别人一眼就能看出你是${realmLabel(c)}。`
        : `你不再刻意收放，别人看到的就是你的真实境界：${realmLabel(c)}。`;
    s.scene.result = {
      text: `${detail}\n\n${stanceHint(c)}。`,
      lines: [`修为外露改为「${info.name}」`],
      returnTo: s.scene.id === 'cave' ? 'cave' : null,
    };
    this.emit();
    return info;
  }

  buildCityNode() {
    const s = this.state;
    const c = s.char;
    const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
    const nextAuc = s.auctionRound?.nextAt || 0;
    const aucOpen = !s.auctionRound || c.age >= nextAuc || (s.auctionRound.lots || []).some((l) => !l.sold);
    const aucHint = aucOpen
      ? '十年一次，四件拍品'
      : `下一次还需 ${Math.max(1, Math.ceil((nextAuc - c.age) / 12))} 年`;
    expireGrudges(s);
    const pendingGrudges = (s.grudges || []).filter((g) => g.status === 'owe').length;
    return {
      id: 'cityHub',
      title: `${region.name} · 市集坊间`,
      text: `长街灯火通明，商行、书肆、商会拍卖、坊间盛会与擂台都在这里。\n\n身上灵石：${c.stones.toLocaleString()}　·　各地货色不同。`,
      choices: [
        { id: 'city_market', label: `${region.name}商行`, hint: '一月 · 买卖当地特产、丹药与灵材', action: 'market' },
        { id: 'city_stroll', label: '在城里逛逛', hint: '两个月 · 酒楼、摊位、丹坊里转转，可能撞上找茬的人', action: 'cityEncounter', effect: 'primary' },
        { id: 'city_fair', label: '坊间盛会（赌石、斗丹、茶会）', hint: '一个月 · 每样每年只能参加一次', action: 'openFair' },
        { id: 'city_grudge', label: pendingGrudges ? `恩怨簿（有 ${pendingGrudges} 个仇人未报）` : '恩怨簿', hint: pendingGrudges ? '看你记下的仇人，可以找上门算账' : '看你结下的仇，以及各地势力有多怕你', action: 'openGrudgeBook' },
        { id: 'city_techs', label: '书肆', hint: '用灵石买功法残卷', action: 'openTechShop' },
        { id: 'city_auction', label: '通远商会 · 拍卖', hint: aucHint, action: 'auction' },
        { id: 'city_arena', label: '问道擂台', hint: `一月 · 与同境界的人比试（已胜 ${s.counters.arena_win || 0} 场），赢声望与灵石`, action: 'openArena' },
        { id: 'city_tianji', label: s.youthBoard?.overtakenAlert ? `${boardNameForRealm(c.realm)} · 五域五榜【骨龄榜告急】` : `${boardNameForRealm(c.realm)} · 五域五榜`, hint: '同境百强（前十全大圆满）/ 骨龄百强（数万同龄争锋）/ 逆伐越阶 / 神兵试剑 / 通缉黑榜', action: 'openTianji', effect: 'primary' },
        { id: 'back_hub', label: '离开', hint: '返回主界面', action: 'backHub' },
      ],
      subhub: true,
    };
  }

  act_openArena() {
    this.state.scene = { id: 'arena', result: null };
    this.emit();
  }

  buildArenaNode() {
    const s = this.state;
    const c = s.char;
    const cdLeft = Math.max(0, (s.arenaCdUntil || 0) - c.age);
    const champions = [
      { id: 'cultivator', title: '散修擂主' },
      { id: 'blade_rogue', title: '霸刀守擂客' },
      { id: 'sword_rogue', title: '青锋剑主' },
      { id: 'crimson_sword', title: '赤霄剑客' },
    ];
    const champ = champions[Math.min(champions.length - 1, Math.floor((c.realm || 0) / 2))];
    const rewardStones = Math.round(95 * Math.pow(REALMS[c.realm]?.powerMult || 1, 0.55));
    return {
      id: 'arena',
      title: '坊间 · 问道擂台',
      text: `青石擂台四面观者如潮。同境守擂者「${champ.title}」（${REALMS[c.realm].name}境）抱剑而立，战意凛然。\n\n当前擂台战绩：${s.counters.arena_win || 0} 胜 | 胜场奖励：声望 +${20 + c.realm * 10}、灵石 +${rewardStones.toLocaleString()}（每季一战）`,
      choices: [
        {
          id: 'arena_fight',
          label: `登台挑战 · ${champ.title}`,
          hint: cdLeft > 0 ? `刚打过一场，还需 ${cdLeft} 月再登台` : '一月 · 同境点到为止，胜场计入擂台战绩',
          action: 'arenaFight',
          params: { enemyId: champ.id, champTitle: champ.title, rewardStones },
          disabled: cdLeft > 0,
          reason: `还需 ${cdLeft} 月`,
          effect: cdLeft === 0 ? 'primary' : '',
        },
        { id: 'back_city', label: '暂不下场', hint: '', action: 'openCity' },
      ],
    };
  }

  act_arenaFight(ch) {
    const s = this.state;
    const c = s.char;
    if ((s.arenaCdUntil || 0) > c.age) return { error: `刚打过一场，还需 ${s.arenaCdUntil - c.age} 月` };
    const lines = advanceMonths(s, 1, this.rng);
    s.arenaCdUntil = c.age + 3;
    const { enemyId, champTitle, rewardStones } = ch.params || {};
    // 审计修复：人类同境武修守擂 + 3月冷却 + 经验低于洞府闭关，杜绝擂台替代闭关与怪物站擂
    return this.startCombat({
      enemy: enemyId || 'cultivator',
      matchRealm: c.realm,
      displayName: champTitle || '同境擂主',
      desc: `坊间问道擂台的${REALMS[c.realm].name}境守擂好手，剑势沉稳。`,
      isDemon: false,
      nonLethal: true,
      returnToOnFlee: 'arena',
      win: {
        text: '胜负已分。擂台执事高声报出你的名号，奉上彩头。',
        arenaWin: true,
        effects: { stones: rewardStones || 95, reputation: 20 + c.realm * 10, exp: Math.round(monthlyExp(s) * 0.65) },
        returnTo: 'arena',
        fx: 'breakthrough',
        log: '问道擂台获胜',
      },
      lose: {
        text: '你力竭退下擂台，虽失一城，实战所得亦颇有启发。',
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.4)), exp: Math.round(monthlyExp(s) * 0.35) },
        returnTo: 'cityHub',
      },
    }, { lines: [...lines, '锣声一响，比试开始。'] });
  }

  act_openTechShop(ch = {}) {
    const page = Math.max(0, Number(ch?.params?.page) || 0);
    const tier = ch?.params?.tier || 'all';
    this.state.scene = { id: 'techShop', page, tier, result: null };
    this.emit();
  }

  shopDiscountMult() {
    const s = this.state;
    const c = s.char;
    const eraDisc = currentWorldEra(s).shopDiscount || 0;
    return Math.max(0.5, (1 - Math.min(0.25, c.attrs.魅力 * 0.004))
      * (c.sectId === 'wanbao' ? 0.85 : 1)
      * (isGoldenFingerActive(s, 'gf_karma_mirror') ? 0.85 : 1)
      * (1 - Math.min(0.15, s.buffs?.shopDiscount || 0))
      * (1 - eraDisc));
  }

  buildTechShopNode() {
    const s = this.state;
    const c = s.char;
    const gradeOrder = TECH_GRADE_ORDER;
    const gradePrice = { 凡: 260, 黄: 1100, 玄: 3800, 地: 16000, 天: 120000, 仙: 900000 };
    const discount = this.shopDiscountMult();
    const tier = s.scene.tier || 'all';
    const tierSets = { all: null, low: new Set(['凡', '黄']), mid: new Set(['玄', '地']), high: new Set(['天', '仙']) };
    const tierNames = { all: '全部', low: '凡·黄', mid: '玄·地', high: '天·仙' };
    const nextTier = { all: 'low', low: 'mid', mid: 'high', high: 'all' }[tier] || 'all';

    const highStock = this.techShopHighStock();
    // 严格排除 12 位道友的唯一传艺功法，按品阶由高到低排列，支持分页与品阶筛选
    const available = WORLD_TECHNIQUES.filter((t) => {
      if (NPC_EXCLUSIVE_TECH_IDS.has(t.id)) return false;
      // v9.8.1：天品须化神、仙品须合体方能在书肆购得（顶级功法不再随便买）
      if ((gradeOrder[t.grade] ?? 0) > c.realm + 1) return false;
      if (t.grade === '天' && c.realm < 4) return false;
      if (t.grade === '仙' && c.realm < 6) return false;
      // v9.11：天品、仙品残卷每三十年进一回货，每地天品三部、仙品两部，各地不同（后期不再一次买齐）
      if ((t.grade === '天' || t.grade === '仙') && !highStock.has(t.id)) return false;
      if (c.techniques.some((x) => x.id === t.id)) return false;
      if (tierSets[tier] && !tierSets[tier].has(t.grade)) return false;
      return true;
    }).sort((a, b) => (gradeOrder[b.grade] ?? 0) - (gradeOrder[a.grade] ?? 0));

    const perPage = 6;
    const totalPages = Math.max(1, Math.ceil(available.length / perPage));
    const page = clamp(Number(s.scene.page) || 0, 0, totalPages - 1);
    const shown = available.slice(page * perPage, (page + 1) * perPage);

    const choices = shown.map((t) => {
      const price = Math.round((gradePrice[t.grade] || 1200) * discount);
      return {
        id: `wt_${t.id}`,
        label: `【${t.grade}·${t.align || '中'}】${t.name}（${price.toLocaleString()} 灵石）`,
        hint: `修炼+${Math.round(t.speed * 100)}% 攻+${Math.round(t.atk * 100)}% 防+${Math.round((t.def || 0) * 100)}% · 「${t.artName}」`,
        action: 'buyWorldTech',
        params: { techId: t.id, price, page, tier },
        disabled: c.stones < price,
        reason: `需 ${price.toLocaleString()} 灵石`,
      };
    });
    if (totalPages > 1) {
      if (page > 0) choices.push({ id: 'ts_prev', label: `上一页（${page}/${totalPages}）`, hint: '浏览前页孤本', action: 'openTechShop', params: { page: page - 1, tier } });
      if (page < totalPages - 1) choices.push({ id: 'ts_next', label: `下一页（${page + 2}/${totalPages}）`, hint: `余下可购共 ${available.length} 部`, action: 'openTechShop', params: { page: page + 1, tier } });
    }
    choices.push({
      id: 'ts_filter',
      label: `品阶：${tierNames[tier]}（点此换成 ${tierNames[nextTier]}）`,
      hint: '按品阶筛选',
      action: 'openTechShop',
      params: { page: 0, tier: nextTier },
    });
    choices.push({ id: 'back_city', label: '离开书肆', hint: '', action: 'openCity' });
    return {
      id: 'techShop',
      title: `书肆（${tierNames[tier]} · 第${page + 1}/${totalPages}页）`,
      text: `店里收着各地散落的功法残卷。故人的独门功法不卖，只能由本人传授。${c.realm < 6 ? `\n\n掌柜说：高品阶的残卷不给修为浅的人看。${c.realm < 4 ? '天品要化神才肯拿出来，' : ''}仙品要合体。` : ''}${c.realm >= 4 ? `\n\n天品、仙品的残卷少，三十年才进一回货，五域书肆同一批，每回天品三部、仙品两部，买走就没了。${c.realm >= 4 && ![...highStock].some((id) => !c.techniques.some((x) => x.id === id) && (WORLD_TECH_BY_ID[id]?.grade !== '仙' || c.realm >= 6)) ? '这一回进的你都已收下了。' : ''}下一回进货在 ${(Math.floor(worldYear(s) / 30) + 1) * 30 - worldYear(s)} 年后。` : ''}\n\n可买：${available.length} 部　·　已学：${c.techniques.length} 部　·　身上灵石：${c.stones.toLocaleString()}`,
      choices,
    };
  }

  /**
   * v9.11/v9.12：这三十年里五域书肆进的天品、仙品残卷（同一批货，天品三部、仙品两部）。
   * 只从你还没学过的里挑；进货那一刻定下来存进存档，买走一部不补货，读档、换地方都不变。
   */
  techShopHighStock() {
    const s = this.state;
    const period = Math.floor(worldYear(s) / 30);
    if (!s.techStock || s.techStock.period !== period || !Array.isArray(s.techStock.ids)) {
      const learned = new Set((s.char.techniques || []).map((t) => t.id));
      const ids = [];
      for (const [grade, n] of [['天', 3], ['仙', 2]]) {
        const pool = WORLD_TECHNIQUES.filter((t) => !NPC_EXCLUSIVE_TECH_IDS.has(t.id) && t.grade === grade && !learned.has(t.id));
        pool.map((t) => [eraHash(`${s.seed}|${period}|${t.id}`), t.id]).sort((a, b) => a[0] - b[0]).slice(0, n).forEach((x) => ids.push(x[1]));
      }
      s.techStock = { period, ids };
    }
    return new Set(s.techStock.ids);
  }

  act_buyWorldTech(ch) {
    const s = this.state;
    const c = s.char;
    const { techId, price } = ch.params || {};
    const t = WORLD_TECH_BY_ID[techId];
    if (!t || NPC_EXCLUSIVE_TECH_IDS.has(t.id)) return { error: '此绝学非卖品' };
    if (c.techniques.some((x) => x.id === t.id)) return { error: '已参悟此典' };
    if ((t.grade === '天' || t.grade === '仙') && !this.techShopHighStock().has(t.id)) return { error: '这部残卷这回没有进货' };
    if (c.stones < price) return { error: `灵石不足（需 ${price.toLocaleString()}）` };
    c.stones -= price;
    s.stats.goldSpent = (s.stats.goldSpent || 0) + price;
    const techObj = {
      id: t.id, name: t.name, speed: t.speed, atk: t.atk, def: t.def,
      lifespan: t.lifespan, lawId: t.lawId, artName: t.artName, grade: t.grade, align: t.align,
    };
    c.techniques.push(techObj);
    const equipped = this.autoEquipIfSpace(techObj);
    const lawLines = t.lawId ? gainLawExp(s, 30, t.lawId) : [];
    recomputeDerived(c);
    this.pushLog(`购藏参悟${t.name}`);
    s.scene.result = {
      text: `你拂去玉简微尘，神识沉入其中，领悟【${t.grade}品】${t.name}与绝招「${t.artName}」。\n\n${t.desc}`,
      lines: [
        `消耗 ${price.toLocaleString()} 灵石，习得 ${t.name}${equipped ? '（已自动选用）' : '（可到洞府「功法」里选用）'}`,
        ...lawLines,
      ],
      fx: 'breakthrough',
      returnTo: 'techShop',
      returnMeta: { page: ch.params?.page || 0, tier: ch.params?.tier || 'all' },
    };
    this.afterAction();
    this.emit();
  }

  act_openTianji(ch = {}) {
    const prevBoard = this.state.scene?.id === 'tianji' ? this.state.scene?.board : null;
    const board = ch?.params?.board || this.state.scene?.board || 'prodigy';
    // 仅在玩家看完骨龄榜并切往他榜时清除「榜位被夺」警讯，绝不在渲染 getter 里提前清零
    if (prevBoard === 'youth' && board !== 'youth' && this.state.youthBoard) {
      this.state.youthBoard.overtakenAlert = null;
    }
    tickYouthBoard(this);
    this.state.scene = { id: 'tianji', board, result: null };
    this.emit();
  }

  buildTianjiNode() {
    return buildLadderNode(this);
  }

  act_ladderChallenge(ch = {}) {
    return startLadderChallenge(this, ch.params || {});
  }

  act_ladderDefend() {
    return startLadderDefend(this);
  }

  /** v9.2/v9.4：从五域任一榜单（天骄/骨龄/试剑/越阶）将NPC「结交为友」，收入活人好友名录持续演算年岁与修为！ */
  act_befriendRival(ch = {}) {
    const s = this.state;
    const { board = 'prodigy', rank, tier, name, rivalId } = ch.params || {};
    let rival = null;
    let upsetStageRef = null;
    let boardName = '五域榜单';
    const matchRv = (list, keyField, keyVal) => {
      if (rivalId) {
        const byId = list.find((rv) => rv.rivalId === rivalId);
        if (byId) return byId;
      }
      if (name) {
        const byName = list.find((rv) => rv.name === name);
        return byName || null;
      }
      return list.find((rv) => rv[keyField] === keyVal) || null;
    };
    if (board === 'youth') {
      const { bracket, cur } = ensureYouthBoard(this);
      boardName = bracket.name;
      rival = matchRv(cur.rivals, 'rank', rank);
    } else if (board === 'weapon') {
      const wb = ensureWeaponBoard(this);
      boardName = '神兵试剑榜';
      rival = matchRv(wb.rivals, 'rank', rank);
    } else if (board === 'upset') {
      const up = ensureUpsetBoard(this);
      boardName = '逆伐越阶榜';
      const st = matchRv(up.stages, 'tier', tier);
      if (st) {
        upsetStageRef = st;
        rival = { ...st, realm: st.targetRealm, layer: Math.min(2, (st.tier || 1) - 1) };
      }
    } else {
      const lad = ensureLadder(this);
      boardName = lad.boardName || '同境天骄榜';
      rival = matchRv(lad.rivals, 'rank', rank);
    }
    if (!rival) return { error: '此人已不在榜上，暂无从寻访' };
    if (rival.isNemesis) return { error: '此乃与你结下死仇的宿敌，岂可轻易结交' };
    const res = befriendLadderRival(this, rival, boardName);
    if (res.error) return res;
    if (upsetStageRef) upsetStageRef.friendId = res.id;
    const lines = advanceMonths(s, 1, this.rng);
    const snap = liveNpcSnapshot(s, res.id);
    lines.push(`已与「${snap.name}」（${snap.age}岁 · ${snap.realmStr} · ${snap.sectName}）互留传讯玉简，好感 22。`);
    lines.push('此后对方会随岁月与你一同长岁、修炼、破境，可随时在「故人」中拜访、助破或并肩探秘。');
    this.pushLog(`结交榜上天骄${snap.name}`);
    this.pushRumor(`【风闻】「${s.char.name}」与《${boardName}》名宿「${snap.name}」不打不相识，互留玉简结为道友。`);
    s.scene.result = {
      text: `你在坊间茶肆邀得${snap.sectName}天骄「${snap.name}」对饮三盏。对方拱手大笑：「五域修士虽众，能入我眼的同道却没几个！今日互留传讯玉简，他日无论风浪高低，你我互通声气！」`,
      lines,
      fx: 'heal',
      returnTo: 'npcDetail',
      returnMeta: { npcId: res.id },
    };
    this.afterAction();
    this.emit();
  }

  /* ---------------- 支柱五：活人道友与挚友系统（实时演算年岁/寿元/修为/破境/点化/助破/并肩探秘） ---------------- */

  act_openNpcHub() {
    tickFriends(this);
    this.state.scene = { id: 'npcHub', result: null };
    this.emit();
  }

  buildNpcHubNode() {
    const s = this.state;
    const c = s.char;
    const yr = worldYear(s);
    s.metNpcs = s.metNpcs || {};
    const allDefs = getAllFriendDefs(s);
    const isMet = (npc) => Boolean(s.metNpcs[npc.id] || (c.relations?.[npc.relationKey] || 0) !== 0 || c.spouseNpcId === npc.id);

    const metList = allDefs.filter((npc) => isMet(npc));
    const localUnmet = NPCS.filter((npc) => !isMet(npc) && npc.region === c.regionId && c.realm >= npc.minRealm);
    const localLocked = NPCS.filter((npc) => !isMet(npc) && npc.region === c.regionId && c.realm < npc.minRealm);
    const remoteUnmet = NPCS.filter((npc) => !isMet(npc) && npc.region !== c.regionId && npc.minRealm <= c.realm + 1);

    const choices = [];
    for (const npc of metList) {
      const snap = liveNpcSnapshot(s, npc.id);
      const rel = c.relations?.[npc.relationKey] || 0;
      const regName = REGION_BY_ID[npc.region]?.name || '五域';
      const metYear = s.metNpcs[npc.id]?.metYear || 1;
      const knownYears = Math.max(0, yr - metYear);
      const helpInfo = friendBreakthroughHelpInfo(s, npc.id);
      const alertMark = snap.deceased
        ? '已坐化·可祭奠'
        : (!snap.isSpouse && snap.age >= snap.lifespan * 0.84)
          ? '大限将至!'
          : (helpInfo.available && helpInfo.kind === 'assist')
            ? `卡关待破${REALMS[helpInfo.nextRealm]?.name || ''}`
            : snap.realm < 0
              ? '凡躯可点化'
              : `${knownYears > 0 ? `识${knownYears}年` : '初识'}`;
      choices.push({
        id: `npc_${npc.id}`,
        label: `${snap.name}（${snap.realmStr}）${rel ? ` · 好感 ${rel}` : ''}`,
        hint: `${snap.bondLabel} · ${snap.statusTag} · ${snap.isDynamic ? snap.sectName : regName} · ${alertMark}`,
        action: 'openNpc',
        params: { npcId: npc.id },
      });
    }
    for (const npc of localUnmet) {
      const snap = liveNpcSnapshot(s, npc.id, { persist: false });
      choices.push({
        id: `meet_${npc.id}`,
        label: `去结识 ${snap.name}（${snap.realmStr}）`,
        hint: `一月 · 本地人物（${snap.title} · ${snap.age}岁）`,
        action: 'meetNpc',
        params: { npcId: npc.id },
        effect: 'primary',
      });
    }
    for (const npc of localLocked) {
      const snap = liveNpcSnapshot(s, npc.id, { persist: false });
      choices.push({
        id: `meet_lock_${npc.id}`,
        label: `${snap.name}（${snap.realmStr} · 本地名人）`,
        hint: `${snap.title} · 需${REALMS[npc.minRealm]?.name}境方可登门拜见`,
        action: 'meetNpc',
        params: { npcId: npc.id },
        disabled: true,
        reason: `需${REALMS[npc.minRealm]?.name}境`,
      });
    }
    choices.push({ id: 'back_hub', label: '回主界', hint: '', action: 'backHub' });

    const curRegName = REGION_BY_ID[c.regionId]?.name || c.location || '本地';
    const swornCount = metList.filter((n) => liveNpcSnapshot(s, n.id)?.isSworn).length;
    const parts = [];
    if (metList.length) {
      parts.push(`你在五域已结识 ${metList.length} 位相知之人${swornCount ? `（含 ${swornCount} 位莫逆挚友）` : ''}。每位故人都会随纪元真实长岁、修炼与破境——凡俗好友可「引气点化」踏入仙途续命，卡关挚友可「赠丹护法」助其延寿破境，亦可前往五域榜单结交更多活人天骄！`);
    } else {
      parts.push(`你初来${curRegName}，眼下尚未结交深交故人。可先在当地寻访人物，或去五域榜单结交同代天骄为友。`);
    }
    if (remoteUnmet.length) {
      const byReg = new Map();
      for (const npc of remoteUnmet) {
        const rn = REGION_BY_ID[npc.region]?.name || '他域';
        const snap = liveNpcSnapshot(s, npc.id, { persist: false });
        if (!byReg.has(rn)) byReg.set(rn, []);
        byReg.get(rn).push(`${snap.name}（${snap.realmStr}·${snap.title}${npc.minRealm > c.realm ? `，需${REALMS[npc.minRealm]?.name}` : ''}）`);
      }
      const rumors = [...byReg.entries()].slice(0, 3).map(([rn, arr]) => `· ${rn}：${arr.join('、')}`);
      parts.push(`【别处的人物（去了当地才能结识）】\n${rumors.join('\n')}`);
    }
    return {
      id: 'npcHub',
      title: `人脉交游 · ${formatWorldYear(yr, true)}`,
      text: parts.join('\n\n'),
      choices,
      subhub: true,
    };
  }

  act_meetNpc(ch) {
    const s = this.state;
    const c = s.char;
    const npc = NPC_BY_ID[ch.params?.npcId];
    if (!npc) return;
    if (c.realm < (npc.minRealm || 0)) return { error: `需达${REALMS[npc.minRealm]?.name}境方可登门拜见` };
    const yr = worldYear(s);
    const snap = liveNpcSnapshot(s, npc.id);
    const lines = advanceMonths(s, 1, this.rng);
    s.metNpcs = s.metNpcs || {};
    s.metNpcs[npc.id] = { metYear: yr, note: `${REGION_BY_ID[npc.region]?.name || c.location}初识` };
    c.relations[npc.relationKey] = Math.max(c.relations[npc.relationKey] || 0, 5);
    const st = ensureNpcState(s, npc.id);
    pushHistory(st, yr, `与你于${REGION_BY_ID[npc.region]?.name || c.location}初识`);
    lines.push(`已结识「${snap.name}」（${snap.age}岁 · ${snap.realmStr} · ${snap.title}），初始好感 5。`);
    const intro = snap.agedOut
      ? `你在${REGION_BY_ID[npc.region]?.name || c.location}寻访旧迹，得知${npc.name}早已故去多年，如今当家的是${snap.name}（${snap.title}）。一番寒暄后，彼此颇为投缘，就此结识。`
      : (npc.meetIntro || `你在${REGION_BY_ID[npc.region]?.name || c.location}登门拜访${snap.name}，寒暄叙话后就此相识。`);
    s.scene.result = {
      text: intro,
      lines,
      returnTo: 'npcDetail',
      returnMeta: { npcId: npc.id },
    };
    this.pushLog(`结识${snap.name}`);
    this.afterAction();
    this.emit();
  }

  act_openNpc(ch) {
    const npcId = ch.params?.npcId;
    if (!getFriendDef(this.state, npcId)) return;
    this.state.metNpcs = this.state.metNpcs || {};
    if (!this.state.metNpcs[npcId]) this.state.metNpcs[npcId] = { metYear: worldYear(this.state), note: '结识' };
    ensureNpcState(this.state, npcId);
    this.state.scene = { id: 'npcDetail', npcId, result: null };
    this.emit();
  }

  buildNpcDetailNode() {
    const s = this.state;
    const c = s.char;
    const npc = getFriendDef(s, s.scene.npcId) || NPCS[0];
    const snap = liveNpcSnapshot(s, npc.id);
    const npcGender = npcGenderOf(npc);
    const playerGender = c.gender || '男';
    const sameGender = npcGender === playerGender;
    const rel = c.relations?.[npc.relationKey] || 0;
    const likeNames = (npc.likeItems || []).map((id) => ITEM_BY_ID[id]?.name || id).join(' / ');
    const choices = [];

    if (snap.deceased) {
      const mourned = Boolean(s.flags[`mourned:${npc.id}`]);
      choices.push({
        id: 'npc_mourn',
        label: mourned ? '再敬一杯薄酒' : '墓前祭奠 · 启阅绝笔遗物',
        hint: mourned ? '一月 · 伫立片刻，缅怀故交' : '一月 · 送故人最后一程，收下绝笔遗物与道心感悟',
        action: 'npcMourn',
        params: { npcId: npc.id },
        effect: mourned ? '' : 'primary',
      });
      choices.push({ id: 'back_npc', label: '告辞离去', hint: '', action: 'openNpcHub' });
    } else {
      choices.push({ id: 'npc_chat', label: '品茶论道', hint: '两月 · 叙旧论道，交情加深，偶可触动悟道机缘', action: 'npcChat', params: { npcId: npc.id } });

      // 正式结为莫逆挚友（好感 >= 45，不占道侣名额；同性结金兰道契/八拜莫逆）
      if (!snap.isSpouse && !snap.isSworn && rel >= 45) {
        const swornLabel = sameGender ? (playerGender === '女' ? '结为金兰道契' : '结为八拜莫逆') : '结为莫逆挚友';
        choices.push({
          id: 'npc_swear',
          label: swornLabel,
          hint: '一月 · 义结金兰/莫逆之交（不占道侣位），解锁高频飞剑传书与更深并肩情谊',
          action: 'npcSwearFriend',
          params: { npcId: npc.id },
          effect: 'primary',
        });
      }

      // 引气点化（凡人好友）或 赠丹护法助破（卡关/大圆满好友，可借高阶聚灵阵强破化神！）
      const helpInfo = friendBreakthroughHelpInfo(s, npc.id);
      if (helpInfo.available) {
        choices.push({
          id: 'npc_help_break',
          label: helpInfo.label,
          hint: helpInfo.hint,
          action: 'npcHelpBreak',
          params: { npcId: npc.id },
          disabled: !helpInfo.canExecute,
          reason: helpInfo.reason || '',
          effect: helpInfo.canExecute ? 'primary' : '',
        });
      }

      // 邀约并肩探秘（好友/挚友/道侣，每 3 年一次）
      if (rel >= 25 || snap.isSworn || snap.isSpouse) {
        const coopCd = Math.max(0, ((snap.stateRef?.lastCoopAge ?? -999) + 36) - c.age);
        choices.push({
          id: 'npc_coop',
          label: `邀约并肩探秘`,
          hint: coopCd > 0
            ? `刚同游过一次，还需 ${coopCd} 月再邀同行`
            : `四月 · 携${snap.name}（${snap.realmStr}）共探险地灵脉，双方长修为、分灵宝、增交情`,
          action: 'npcCoopExplore',
          params: { npcId: npc.id },
          disabled: coopCd > 0,
          reason: `还需 ${coopCd} 月`,
        });
      }

      // 展示储物袋中所有对方喜爱的物品（按价值由高到低排序）
      const ownedGifts = (npc.likeItems || [])
        .filter((id) => hasItem(s, id))
        .sort((a, b) => (ITEM_BY_ID[b]?.price || 0) - (ITEM_BY_ID[a]?.price || 0));
      if (ownedGifts.length) {
        for (const gid of ownedGifts) {
          const gdef = ITEM_BY_ID[gid];
          const gain = this.giftAffinityGain(gdef);
          choices.push({
            id: `npc_gift_${gid}`,
            label: `赠礼 · ${gdef?.name || gid}（有${itemCount(s, gid)}）`,
            hint: `一月 · 估价 ${(gdef?.price || 0).toLocaleString()} 石，好感 +${gain}（上限100）`,
            action: 'npcGift',
            params: { npcId: npc.id, itemId: gid },
            disabled: rel >= 100,
            reason: '好感已至生死之交（100）',
          });
        }
      } else {
        choices.push({
          id: 'npc_gift_none',
          label: '送礼',
          hint: `喜好：${likeNames}`,
          action: 'npcGift',
          params: { npcId: npc.id, itemId: null },
          disabled: true,
          reason: rel >= 100 ? '好感已至生死之交（100）' : `无对方喜好之物（${likeNames}）`,
        });
      }

      choices.push({
        id: 'npc_spar',
        label: `切磋过招（对方：${snap.realmStr}）`,
        hint: '一月 · 按对方此刻真实修为点到为止地过招',
        action: 'npcSpar',
        params: { npcId: npc.id },
      });

      const teachTech = npc.teachTechId ? WORLD_TECH_BY_ID[npc.teachTechId] : null;
      if (teachTech && !c.techniques.some((t) => t.id === teachTech.id)) {
        const req = npcTeachRequirement(teachTech);
        const okRel = rel >= req.rel;
        const okRealm = (c.realm || 0) >= req.realm;
        if (rel >= 35 || okRel) {
          choices.push({
            id: 'npc_teach',
            label: `求教独门功法 · ${teachTech.name}`,
            hint: `${teachTech.grade}品，绝招「${teachTech.artName}」 · 需交情 ${req.rel}、${REALMS[req.realm]?.name || '炼气'}以上`,
            action: 'npcTeach',
            params: { npcId: npc.id, techId: teachTech.id },
            effect: 'primary',
            disabled: !okRel || !okRealm,
            reason: !okRealm ? `压箱底的${teachTech.grade}品绝学，${REALMS[req.realm]?.name}以上才肯传你` : `交情需达 ${req.rel}`,
          });
        }
      }
      const canRomanceCanon = !npc.isDynamic && !npc.isNemesis && !NON_ROMANCE_NPCS.has(npc.id) && !snap.agedOut && !snap.deceased;
      const canRomanceDynamic = Boolean(npc.isDynamic && !snap.deceased && Math.abs((snap.realm || 0) - (c.realm || 0)) <= 1);
      const bondThreshold = npc.isDynamic ? 75 : (['npc_su', 'npc_lu', 'npc_lin'].includes(npc.id) ? 40 : 65);
      if (!sameGender && (canRomanceCanon || canRomanceDynamic) && rel >= bondThreshold && !s.flags['道侣'] && !s.flags['道侣已故']) {
        choices.push({
          id: 'npc_bond',
          label: npc.isDynamic || (snap.realm || 0) >= 4 ? '结为仙侣' : '结为道侣',
          hint: '立下同心道誓，与你共赴长生大道（一生只能结一次）',
          action: 'npcBond',
          params: { npcId: npc.id },
          effect: 'primary',
        });
      }
      if (npc.isDynamic && !snap.isSpouse) {
        choices.push({
          id: 'npc_sever',
          label: '疏远绝交 · 释放道友名额',
          hint: '收回传讯玉简不再往来，腾出动态道友席位结交新天骄',
          action: 'npcSever',
          params: { npcId: npc.id },
        });
      }
      choices.push({ id: 'back_npc', label: '告辞', hint: '', action: 'openNpcHub' });
    }

    const metInfo = s.metNpcs?.[npc.id];
    const metText = metInfo ? `（${formatWorldYear(metInfo.metYear, true)}结识${metInfo.note ? ` · ${metInfo.note}` : ''}）` : '';
    const realmInfo = snap.realm < 0
      ? `${snap.realmStr}（未引气入体 · 赠丹可点化踏入仙途）`
      : `${snap.realmStr}（当前小境进境 ${snap.expPct}%${snap.stuck ? ` · 瓶颈卡关${snap.stuckReason ? `：${snap.stuckReason}` : ''}` : ''}）`;
    const histLines = (snap.history || []).slice(0, 5).map((h) => `· ${formatWorldYear(h.year, true)}：${h.text}`);
    const histBlock = histLines.length ? `\n\n【故人生平纪事】\n${histLines.join('\n')}` : '';

    return {
      id: 'npcDetail',
      title: `${snap.name} · ${snap.title}`,
      text: `${snap.desc}\n\n性别：${npcGender}　·　修为：${realmInfo}\n年岁寿元：${snap.statusTag}${metText}\n近况动向：${snap.activity}\n当前交情：${rel} / 100（${snap.bondLabel}）\n喜好之物：${likeNames}\n往来之益：${npc.perkDesc || '同道相知，长生路上彼此照应。'}${histBlock}`,
      choices,
    };
  }

  giftAffinityGain(itemDef) {
    const price = Math.max(10, itemDef?.price || 30);
    const raw = Math.round(3 + Math.log2(price / 10) * 1.8);
    const charmMult = 1 + (this.state.buffs?.npcAffinity || 0) + (sectPerks(this.state.char).charm ? 0.25 : 0);
    return clamp(Math.round(raw * charmMult), 4, 32);
  }

  act_npcChat(ch) {
    const s = this.state;
    const c = s.char;
    const npc = getFriendDef(s, ch.params?.npcId);
    if (!npc) return;
    const snap = liveNpcSnapshot(s, npc.id);
    if (snap.deceased) return { error: '故人已逝，唯有墓前祭奠' };
    const lines = advanceMonths(s, 2, this.rng);
    const charmMult = 1 + (s.buffs?.npcAffinity || 0) + (sectPerks(c).charm ? 0.25 : 0);
    const addRel = Math.round(6 * charmMult);
    c.relations[npc.relationKey] = clamp((c.relations[npc.relationKey] || 0) + addRel, -100, 100);
    const rel = c.relations[npc.relationKey];
    const line = this.rng.pick(snap.chatLines);
    lines.push(`与${snap.name}（${snap.realmStr}）对坐论道，交情 +${addRel}（当前 ${rel}/100）。`);

    // 同一人一年只有一次真正的「论道所得」，一世至多十二次
    // 试玩修复：按人记（动态天骄绝交再结交会换编号，但还是同一个人）
    const who = snap?.name ? `名:${snap.name}` : npc.id;
    const cdKey = `论道冷却:${who}`;
    const cntKey = `论道:${who}`;
    const onCooldown = (s.flags[cdKey] || 0) > c.age;
    const exhausted = (s.counters[cntKey] || 0) >= 12;
    const minRealm = npc.minRealm || 0;
    const alreadyAcquainted = Boolean(s.metNpcs?.[npc.id]);
    if (onCooldown || exhausted || (c.realm < minRealm && !alreadyAcquainted)) {
      lines.push(exhausted ? '该说的话都已说尽，此番只是叙旧。' : (c.realm < minRealm ? '对方境界远在你之上，只当寻常晚辈招待。' : '一年之内已论过一回，此番只是叙旧。'));
      s.scene.result = { text: `${snap.name}与你闲谈片刻。\n\n${line}`, lines, returnTo: 'npcDetail', returnMeta: { npcId: npc.id } };
      this.afterAction();
      this.emit();
      return;
    }
    if (c.realm < minRealm && alreadyAcquainted) {
      s.flags[cdKey] = c.age + 12;
      const smallExp = gainExp(s, Math.round(monthlyExp(s) * 0.8));
      lines.push(`${snap.name}念着旧识之情，顺手指点了几句浅显行气法门${smallExp > 0 ? `（修为 +${smallExp.toLocaleString()}）` : ''}。`);
      s.scene.result = { text: `${snap.name}笑看你一眼，随口点拨了两句当下最用得上的基本功。\n\n${line}`, lines, returnTo: 'npcDetail', returnMeta: { npcId: npc.id } };
      this.afterAction();
      this.emit();
      return;
    }
    s.flags[cdKey] = c.age + 12;
    s.counters[cntKey] = (s.counters[cntKey] || 0) + 1;

    const talker = snap.name;
    if (npc.isDynamic) {
      // 榜单结交的活人天骄：论道按双方修为互印招式、各长修为与法则感悟！
      const expGot = gainExp(s, Math.round(monthlyExp(s) * (1.2 + Math.min(3, Math.max(0, snap.realm - c.realm + 1)) * 0.35)));
      c.attrs.悟性 += 1;
      const st = snap.stateRef;
      const fProg = gainFriendExp(s, npc.id, 12);
      lines.push(`【${talker}】与你拆解「${npc.style || '独门招式'}」玄妙，悟性 +1，修为 +${expGot.toLocaleString()}（${fProg?.leveled ? `对方借机破入${fProg.realmStr}` : '对方亦有所得'}）。`, ...gainLawExp(s, 18, st?.lawId || 'sword'));
    } else {
      switch (npc.id) {
        case 'npc_su':
          c.attrs.道心 += 1;
          if (rel >= 20) { c.attrs.悟性 += 1; lines.push(`【${talker}】剑心澄澈，悟性 +1，道心 +1。`, ...gainLawExp(s, 14, 'sword')); }
          else lines.push(`【${talker}】道心 +1。`);
          break;
        case 'npc_lu':
          c.attrs.根骨 += 1;
          lines.push(`【${talker}】根骨 +1。`, ...gainLawExp(s, rel >= 30 ? 28 : 15, 'sword'));
          break;
        case 'npc_yao':
          lines.push(...gainLawExp(s, 18, 'pill'));
          if (rel >= 25 && this.rng.chance(0.45)) {
            const pill = c.realm >= 2 ? 'dahuan_dan' : 'juling_dan';
            addItem(s, pill, 1);
            lines.push(`【${talker}】临走塞给你一瓶「${ITEM_BY_ID[pill]?.name}」。`);
          }
          break;
        case 'npc_gu':
          c.attrs.神识 += 1;
          c.attrs.气运 += 1;
          lines.push(`【${talker}】神识 +1，气运 +1。`, ...gainLawExp(s, 16, 'karma'));
          break;
        case 'npc_xuesha': {
          const got = gainExp(s, Math.round(monthlyExp(s) * 2.2));
          c.demon = clamp(c.demon + 2, 0, 100);
          lines.push(`【${talker}】修为 +${got.toLocaleString()}，心魔 +2。`, ...gainLawExp(s, 22, 'blood'));
          break;
        }
        case 'npc_lin':
          c.reputation += 12;
          c.attrs.根骨 += 1;
          lines.push(`【${talker}】声望 +12，根骨 +1。`, ...gainLawExp(s, 12, 'thunder'));
          break;
        case 'npc_yunni':
          c.attrs.神识 += 1;
          c.demon = Math.max(0, c.demon - 4);
          lines.push(`【${talker}】神识 +1，心魔 -4。`, ...gainLawExp(s, 22, 'space'));
          break;
        case 'npc_xuanji': {
          c.attrs.悟性 += 1;
          const tipStones = Math.round(180 * Math.pow(REALMS[c.realm]?.powerMult || 1, 0.52));
          c.stones += tipStones;
          lines.push(`【${talker}】悟性 +1，鉴宝分红灵石 +${tipStones.toLocaleString()}。`, ...gainLawExp(s, 24, 'array'));
          break;
        }
        case 'npc_moheng':
          c.attrs.神识 += 2;
          c.karma -= 3;
          lines.push(`【${talker}】神识 +2，业力 -3。`, ...gainLawExp(s, 26, 'time'));
          break;
        case 'npc_baiyou':
          c.attrs.魅力 += 1;
          c.attrs.气运 += 1;
          c.demon = Math.max(0, c.demon - 5);
          lines.push(`【${talker}】魅力 +1，气运 +1，心魔 -5。`, ...gainLawExp(s, 18, 'karma'));
          break;
        case 'npc_qinglian':
          c.attrs.悟性 += 2;
          lines.push(`【${talker}】剑道感悟暴涨，悟性 +2。`, ...gainLawExp(s, 45, 'sword'));
          break;
        case 'npc_siming':
          s.buffs.breakBonus = Math.max(s.buffs.breakBonus || 0, Math.min(45, (s.buffs.breakBonus || 0) + 6));
          c.bonusLifespan = (c.bonusLifespan || 0) + 12 * 10;
          recomputeDerived(c);
          lines.push(`【${talker}】窥破天劫玄机，下次破境成算 +6%、寿元微增。`, ...gainLawExp(s, 45, 'star'));
          break;
        default:
          break;
      }
    }

    // 与高好感高修道友论道时，亦偶可触发「重大顿悟」助破灵气壁垒（真仙极境不再触发）
    const lpChat = breakthroughLingqiPlan(s);
    if (!s.buffs?.majorEpiphany && c.realm < REALMS.length - 1 && (c.realm >= 2 || !lpChat.naturalEnough) && (rel >= 45 || snap.realm >= 3) && this.rng.chance(0.14)) {
      s.buffs.majorEpiphany = { title: `与${talker}论道顿悟`, year: worldYear(s) };
      lines.push(`【重大顿悟】听${talker}一言如醍醐灌顶！下次冲关可无视当世灵气不足强破，且成算 +12%！`);
    }
    recomputeDerived(c);

    s.scene.result = {
      text: `${snap.name}与你对坐，说起近来的事：\n\n${line}`,
      lines,
      returnTo: 'npcDetail',
      returnMeta: { npcId: npc.id },
    };
    this.afterAction();
    this.emit();
  }

  act_npcGift(ch) {
    const s = this.state;
    const c = s.char;
    const npc = getFriendDef(s, ch.params?.npcId);
    const itemId = ch.params?.itemId;
    if (!npc || !itemId) return { error: '储物袋中无此物' };
    const snap = liveNpcSnapshot(s, npc.id);
    if (!snap || snap.deceased) return { error: '故人已逝，无法赠礼' };
    if ((c.relations?.[npc.relationKey] || 0) >= 100) return { error: '好感已至生死之交（100）' };
    if (!removeItem(s, itemId, 1)) return { error: '储物袋中无此物' };
    const def = ITEM_BY_ID[itemId];
    const gain = this.giftAffinityGain(def);
    const lines = advanceMonths(s, 1, this.rng);
    c.relations[npc.relationKey] = clamp((c.relations[npc.relationKey] || 0) + gain, -100, 100);
    lines.push(`赠出 ${def?.name || itemId}（估价 ${def?.price || 0} 石），${snap.name}交情 +${gain}（当前 ${c.relations[npc.relationKey]}/100）。`);
    // 赠丹药/灵材/奇珍也会切实帮助修士道友加速积累修为甚至破小层！
    if (snap.stateRef && snap.stateRef.realm >= 0 && ['丹药', '灵材', '奇珍'].includes(def?.type)) {
      const fProg = gainFriendExp(s, npc.id, 18);
      if (fProg) {
        lines.push(fProg.leveled
          ? `${snap.name}将此物用于修行，一举破入【${fProg.realmStr}】！`
          : `${snap.name}将此物用于修行，当前进境涨至 ${fProg.expPct}%。`);
      }
    }
    if (npc.id === 'npc_yao' && (s.counters.yao_gift_wuxing || 0) < 4) {
      s.counters.yao_gift_wuxing = (s.counters.yao_gift_wuxing || 0) + 1;
      c.attrs.悟性 += 1;
      recomputeDerived(c);
      lines.push(`${snap.name}收下礼，顺手指点了几句药理（悟性 +1，余 ${4 - s.counters.yao_gift_wuxing} 次）。`);
    }
    s.scene.result = {
      text: `${snap.name}接过「${def?.name}」，拱手道：「你倒是有心了。这份情谊，我记下。」`,
      lines,
      fx: 'heal',
      returnTo: 'npcDetail',
      returnMeta: { npcId: npc.id },
    };
    this.afterAction();
    this.emit();
  }

  act_npcSpar(ch) {
    const s = this.state;
    const c = s.char;
    const npc = getFriendDef(s, ch.params?.npcId);
    if (!npc) return;
    const snap = liveNpcSnapshot(s, npc.id);
    if (snap.deceased) return { error: '故人已逝，无法切磋' };
    const lines = advanceMonths(s, 1, this.rng);
    const sparLaw = WORLD_TECH_BY_ID[npc.teachTechId]?.lawId || snap.stateRef?.lawId || 'sword';
    const liveRealm = snap.realm;
    const isMortal = liveRealm < 0;
    const targetRealm = isMortal ? 0 : liveRealm;
    const expGain = Math.round(monthlyExp(s) * (1.8 + Math.max(0, targetRealm) * 0.25));
    const sparEnemyId = npc.sparEnemy || 'cultivator';
    const cdKey = `切磋冷却:${npc.id}`;
    const fresh = (s.flags[cdKey] || 0) <= c.age;
    if (fresh) s.flags[cdKey] = c.age + 12;
    const winEffects = fresh
      ? { exp: expGain, attrs: { 根骨: 1 }, relation: { [npc.relationKey]: 8 }, lawExp: 25 + targetRealm * 6, lawId: sparLaw }
      : { exp: Math.round(expGain * 0.3), relation: { [npc.relationKey]: 2 } };
    const loseEffects = fresh
      ? { hp: Math.max(10, Math.round(c.maxHp * 0.45)), exp: Math.round(expGain * 0.6), attrs: { 悟性: 1 }, relation: { [npc.relationKey]: 3 }, lawExp: 12, lawId: sparLaw }
      : { hp: Math.max(10, Math.round(c.maxHp * 0.45)), exp: Math.round(expGain * 0.2) };
    return this.startCombat({
      enemy: sparEnemyId,
      matchRealm: targetRealm,
      mortal: isMortal,
      realmLabel: snap.realmStr,
      scaleMult: isMortal ? 0.45 : (0.92 + (snap.layer || 0) * 0.04),
      isDemon: false,
      nonLethal: true,
      displayName: snap.name,
      returnToOnFlee: 'npcDetail',
      returnMetaOnFlee: { npcId: npc.id },
      win: {
        text: `收招罢手，${snap.name}（${snap.realmStr}）抚掌笑道：「好俊的功夫，此战痛快。」${fresh ? '' : '（一年内再战，所得有限）'}`,
        effects: winEffects,
        returnTo: 'npcDetail',
        returnMeta: { npcId: npc.id },
        log: `与${snap.name}切磋获胜`,
      },
      lose: {
        text: `${snap.name}（${snap.realmStr}）及时收招点到为止，将你扶起：「招式仍有破绽，回去再悟三日罢。」${fresh ? '' : '（一年内再战，所得有限）'}`,
        effects: loseEffects,
        returnTo: 'npcDetail',
        returnMeta: { npcId: npc.id },
      },
    }, { lines: [...lines, `你向${snap.name}（${snap.age}岁 · ${snap.realmStr}）拱手请教，双方点到为止。`] });
  }

  /** v9.2/v9.8：与高好感好友正式「结为莫逆挚友」（同性为结为金兰道契 / 结为八拜莫逆，不占道侣位）。 */
  act_npcSworn(ch) {
    return this.act_npcSwearFriend(ch);
  }

  act_npcSwearFriend(ch) {
    const s = this.state;
    const c = s.char;
    const targetId = typeof ch === 'string' ? ch : (ch?.params?.npcId || ch?.npcId);
    const npc = getFriendDef(s, targetId);
    if (!npc) return;
    const snap = liveNpcSnapshot(s, npc.id);
    if (snap.deceased) return { error: '故人已逝' };
    if (snap.isSpouse) return { error: '你们早已结为道侣' };
    if (snap.isSworn) return { error: '你们早已是莫逆挚友' };
    const playerGender = c.gender || '男';
    const sameGender = npcGenderOf(npc) === playerGender;
    const swornLabel = sameGender ? (playerGender === '女' ? '结为金兰道契' : '结为八拜莫逆') : '结为莫逆挚友';
    const rel = c.relations?.[npc.relationKey] || 0;
    if (rel < 45) return { error: `与${snap.name}交情需达 45 方可${swornLabel}` };
    const st = snap.stateRef;
    st.bond = 'sworn';
    const lines = advanceMonths(s, 1, this.rng);
    c.attrs.道心 += 3;
    c.demon = Math.max(0, c.demon - 6);
    c.relations[npc.relationKey] = clamp(rel + 10, -100, 100);
    pushHistory(st, worldYear(s), `与你焚香对酌，正式${swornLabel}`);
    recomputeDerived(c);
    this.pushRumor(`【风闻】「${c.name}」与「${snap.name}」（${snap.realmStr}）${swornLabel}，成为五域莫逆之交。`);
    lines.push(`与${snap.name}${swornLabel}！道心 +3，心魔 -6，交情 +10。`);
    s.scene.result = {
      text: `青灯古酒，明月当窗。${snap.name}举杯与你一饮而尽，朗声笑道：\n\n「仙途动辄千载，多少人走着走着便散了。今日你我${swornLabel}，日后无论是破境护法，还是共探绝地，彼此皆可托付后背！」`,
      lines,
      fx: 'breakthrough',
      returnTo: 'npcDetail',
      returnMeta: { npcId: npc.id },
    };
    this.afterAction();
    this.emit();
    return { ok: true, bond: 'sworn', label: swornLabel };
  }

  /** v9.2：引气点化凡人故交踏入仙途，或赠丹护法助卡关挚友破境延寿（含借高阶聚灵阵助破化神）！ */
  act_npcHelpBreak(ch) {
    const s = this.state;
    const c = s.char;
    const npcId = ch.params?.npcId;
    const res = executeFriendBreakthroughHelp(this, npcId);
    if (res.error) return res;
    const lines = advanceMonths(s, 3, this.rng);
    const lawGot = gainLawExp(s, res.kind === 'awaken' ? 16 : 28, res.snap.stateRef?.lawId || 'sword');
    c.attrs.道心 += res.kind === 'awaken' ? 2 : 3;
    c.attrs.悟性 += 1;
    recomputeDerived(c);
    lines.push(
      res.kind === 'awaken'
        ? `耗去 ${res.pillName} ×1，成功点化「${res.snap.name}」踏入【${res.newRealmStr}】（寿元延至 ${res.lifespanYears} 岁），好感 +${res.relGain}！`
        : `耗去 ${res.pillName} ×1${res.borrowedArray ? ` 并开启 ${c.caveLevel || 1} 阶洞府聚灵阵` : ''}护法三月，「${res.snap.name}」终破【${res.newRealmStr}】（寿元延至 ${res.lifespanYears} 岁），好感 +${res.relGain}！`,
      `旁观印证大道：道心 +${res.kind === 'awaken' ? 2 : 3}，悟性 +1。`,
      ...lawGot,
    );
    const pron = npcGenderOf(res.snap.def) === '女' ? '她' : '他';
    const text = res.kind === 'awaken'
      ? `静室之中，你将「${res.pillName}」化开药力，以自身灵力轻柔牵引着${res.snap.name}的凡俗经脉。三日后，一丝微弱却真实的灵气终于在${pron}丹田定驻——\n\n${res.snap.name}睁眼望向掌心浮现的淡淡灵光，眼眶微热，郑重起身向你长揖：「若非道友亲手点化，我这凡胎不过百年黄土。此后仙途漫漫，愿随君同行！」`
      : `${res.borrowedArray ? `你全力催动 ${c.caveLevel || 1} 阶洞府聚灵大阵，将方圆百里稀薄灵气强行抽卷入室，为` : '你亲坐阵眼为'}${res.snap.name}护法三月。随着「${res.pillName}」药力炸开，一道冲天灵压终于破茧而出！\n\n${res.snap.name}稳住【${res.newRealmStr}】气息，长笑出关：「此番若非你赠丹护法，我怕是要老死在旧境门前！这份延寿再造之恩，永世不忘！」`;
    s.scene.result = {
      text,
      lines,
      fx: 'breakthrough',
      returnTo: 'npcDetail',
      returnMeta: { npcId },
    };
    this.afterAction();
    this.emit();
  }

  /** v9.2：邀约好友/挚友/道侣并肩探秘，按对方实时境界提供战力与收获加成！ */
  act_npcCoopExplore(ch) {
    const s = this.state;
    const c = s.char;
    const npc = getFriendDef(s, ch.params?.npcId);
    if (!npc) return;
    const snap = liveNpcSnapshot(s, npc.id);
    if (snap.deceased) return { error: '故人已逝' };
    const rel = c.relations?.[npc.relationKey] || 0;
    if (!snap.isSpouse && !snap.isSworn && rel < 25) return { error: '与对方交情尚不足 25，难邀并肩探秘' };
    const st = snap.stateRef;
    if (((st.lastCoopAge ?? -999) + 36) > c.age) return { error: '三年内已同游过一次，容对方先消化所得' };
    st.lastCoopAge = c.age;

    const lines = advanceMonths(s, 4, this.rng);
    // 审计修复（P0-7）：并肩探秘收益按「不超过主角自身 +1 境」封顶，杜绝炼气新手抱元婴大腿刷数万灵石
    const effRealm = Math.min(c.realm + 1, Math.max(c.realm, Math.max(0, snap.realm)));
    const pm = REALMS[effRealm]?.powerMult || 1;
    const stones = Math.round((160 + this.rng.int(40, 140)) * Math.pow(pm, 0.52));
    const expGot = gainExp(s, Math.round(monthlyExp(s) * (2.6 + Math.min(c.realm + 1, Math.max(0, snap.realm)) * 0.25)));
    c.stones += stones;
    c.relations[npc.relationKey] = clamp((c.relations[npc.relationKey] || 0) + 10, -100, 100);
    const lawLines = gainLawExp(s, 22, st.lawId || 'sword');
    gainFriendExp(s, npc.id, 22);

    const regName = REGION_BY_ID[npc.region || c.regionId]?.name || '五域山脉';
    let bonusItemLine = '';
    if (this.rng.chance(0.55)) {
      const dropPool = effRealm >= 3
        ? ['faze_canpian', 'qiannian_lingcao', 'pozhang_dan', 'xingchen_sha']
        : ['juling_dan', 'lingcao', 'xuantie', 'peiyuan_dan'];
      const dropId = this.rng.pick(dropPool);
      addItem(s, dropId, 1);
      bonusItemLine = `共同分得秘藏：「${ITEM_BY_ID[dropId]?.name || dropId}」×1`;
      lines.push(bonusItemLine);
    }
    pushHistory(st, worldYear(s), `与你并肩深入${regName}古迹探秘，收获颇丰`);
    lines.push(
      `与${snap.name}（${snap.realmStr}）并肩探秘四月：修为 +${expGot.toLocaleString()}，灵石 +${stones.toLocaleString()}，交情 +10。`,
      ...lawLines,
    );
    const coopRole = snap.realm < 0
      ? `${snap.name}虽尚未入仙途，却极通地形与旧闻，一路替你避开三处暗陷`
      : `${snap.name}祭出【${snap.realmStr}】神通替你挡下古阵余波，两人背靠背斩破守关傀儡`;
    s.scene.result = {
      text: `你与${snap.name}结伴深入${regName}一处少有人迹的古修残窟。${coopRole}，终在石室深处寻得先人遗藏。\n\n归途夜宿山崖，两人对火分宝、笑谈五域旧事，四月光阴竟觉弹指而过。`,
      lines,
      fx: 'breakthrough',
      returnTo: 'npcDetail',
      returnMeta: { npcId: npc.id },
    };
    this.afterAction();
    this.emit();
  }

  /** v9.2：墓前祭奠寿尽坐化的榜单好友。 */
  act_npcMourn(ch) {
    const s = this.state;
    const c = s.char;
    const npc = getFriendDef(s, ch.params?.npcId);
    if (!npc) return;
    const snap = liveNpcSnapshot(s, npc.id);
    if (!snap || !snap.deceased) return { error: '故人尚在人世，何须墓前祭奠' };
    const lines = advanceMonths(s, 1, this.rng);
    const firstTime = !s.flags[`mourned:${npc.id}`];
    if (firstTime) {
      s.flags[`mourned:${npc.id}`] = true;
      c.attrs.道心 += 2;
      c.demon = Math.max(0, c.demon - 8);
      const relic = snap.realm >= 3 ? 'faze_canpian' : 'pozhang_dan';
      addItem(s, relic, 1);
      recomputeDerived(c);
      lines.push(`启阅${snap.name}留下的绝笔手札，得其遗物「${ITEM_BY_ID[relic]?.name}」×1，道心 +2，心魔 -8。`);
    } else {
      c.demon = Math.max(0, c.demon - 3);
      lines.push('墓前酌酒片刻，心境澄明，心魔 -3。');
    }
    s.scene.result = {
      text: firstTime
        ? `山风吹过青碑，碑上刻着「${snap.name} · ${snap.realmStr}之墓」。守墓童子递来一只封蜡木匣，匣中绝笔只余数行：\n\n「此生未能陪道友走到万载之巅，甚憾。这枚残物留作念想，望君替我看一看灵潮极盛那日的山海。」`
        : `你在${snap.name}墓前倒下一杯清酒，静坐半日方才起身。故人虽已归尘，昔年并肩之谊犹在心头。`,
      lines,
      fx: 'heal',
      returnTo: 'npcDetail',
      returnMeta: { npcId: npc.id },
    };
    this.afterAction();
    this.emit();
  }

  act_npcTeach(ch) {
    const s = this.state;
    const c = s.char;
    const npc = getFriendDef(s, ch.params?.npcId);
    const tech = WORLD_TECH_BY_ID[ch.params?.techId];
    if (!npc || !tech) return;
    const snap = liveNpcSnapshot(s, npc.id);
    const req = npcTeachRequirement(tech);
    if ((c.relations?.[npc.relationKey] || 0) < req.rel) return { error: `与${snap.name}好感尚不足 ${req.rel}` };
    if ((c.realm || 0) < req.realm) return { error: `${tech.grade}品绝学需${REALMS[req.realm]?.name}以上方肯传授` };
    if (c.techniques.some((t) => t.id === tech.id)) return { error: '已习得此绝学' };
    const techObj = {
      id: tech.id, name: tech.name, speed: tech.speed, atk: tech.atk, def: tech.def,
      lifespan: tech.lifespan, lawId: tech.lawId, artName: tech.artName, grade: tech.grade, align: tech.align,
    };
    c.techniques.push(techObj);
    const equipped = this.autoEquipIfSpace(techObj);
    const lawLines = tech.lawId ? gainLawExp(s, 50, tech.lawId) : [];
    recomputeDerived(c);
    this.pushLog(`${snap.name}亲传唯一绝学${tech.name}`);
    s.scene.result = {
      text: `${snap.name}沉吟片刻，以指代笔在虚空中划出七道微光道纹：「这套【${tech.grade}品】${tech.name}乃${snap.agedOut ? `${npc.name}留下的` : '我压箱底的'}唯一传承，今日便传予你罢。」\n\n${tech.desc}`,
      lines: [`习得唯一绝学 ${tech.name}（绝招：${tech.artName}）${equipped ? '（已自动选用）' : '（可到洞府「功法」里选用）'}`, ...lawLines],
      fx: 'breakthrough',
      returnTo: 'npcDetail',
      returnMeta: { npcId: npc.id },
    };
    this.afterAction();
    this.emit();
  }

  act_npcBond(ch) {
    const s = this.state;
    const c = s.char;
    const targetId = typeof ch === 'string' ? ch : (ch?.params?.npcId || ch?.npcId);
    const npc = getFriendDef(s, targetId);
    if (!npc) return;
    if (s.flags['道侣'] || s.flags['道侣已故']) return { error: '此生已立过同心道誓' };
    const snap = liveNpcSnapshot(s, npc.id);
    if (!snap || snap.deceased || (!npc.isDynamic && snap.agedOut)) return { error: '故人已逝，无法结为道侣' };
    if (npcGenderOf(npc) === (c.gender || '男')) {
      return { error: '同道相交宜结金兰莫逆之契，不结同心婚誓' };
    }
    if (npc.isNemesis || NON_ROMANCE_NPCS.has(npc.id)) return { error: '对方道途孤绝，无意结为道侣' };
    if (npc.isDynamic && Math.abs((snap.realm || 0) - (c.realm || 0)) > 1) {
      return { error: '双方境界相差悬殊（需相差不超过一大境），难结同心仙侣' };
    }
    const threshold = npc.isDynamic ? 75 : (['npc_su', 'npc_lu', 'npc_lin'].includes(npc.id) ? 40 : 65);
    if ((c.relations?.[npc.relationKey] || 0) < threshold) {
      return { error: `与${snap.name}好感需达 ${threshold} 方可结侣` };
    }
    s.flags['道侣'] = true;
    s.flags[`道侣名_${snap.name}`] = true;
    c.spouseNpcId = npc.id;
    c.relations['道侣'] = Math.max(c.relations['道侣'] || 0, c.relations[npc.relationKey] || threshold);
    const st = snap.stateRef || ensureNpcState(s, npc.id);
    if (st) {
      st.bond = 'spouse';
      pushHistory(st, worldYear(s), '与你立下同心道誓，正式结为仙侣');
    }
    c.attrs.道心 += 8;
    c.demon = Math.max(0, c.demon - 15);
    recomputeDerived(c);
    this.pushRumor(`【风闻】「${c.name}」与「${snap.name}」立下同心道誓，结为仙侣。`);
    s.scene.result = {
      text: `霞光漫天，清风拂袖。${snap.name}轻执你手，以神魂立下同心道誓：\n\n「此生无论身在人间抑或万古仙巅，长生路远，我与你同行。」`,
      lines: [`与${snap.name}结为仙侣。道心 +8，心魔 -15`],
      fx: 'breakthrough',
      returnTo: 'npcDetail',
      returnMeta: { npcId: npc.id },
    };
    this.afterAction();
    this.emit();
  }

  act_npcSever(ch) {
    const s = this.state;
    const npcId = ch?.params?.npcId;
    const res = severDynamicFriend(s, npcId);
    if (!res?.ok) return { error: res?.reason || '无法疏远该道友' };
    this.pushLog(`与${res.name}疏远绝交`);
    s.scene = {
      id: 'npcHub',
      result: {
        text: `你收回留给「${res.name}」的传讯玉简，道不同不相为谋，自此山水不相逢。`,
        lines: [`已解除与「${res.name}」的道友往来，释放 1 个动态天骄名额`],
        returnTo: 'npcHub',
      },
    };
    this.afterAction();
    this.emit();
  }

  /* ---------------- 核心修行动作 ---------------- */

  act_continue() { return this.proceed(); }

  act_cultivate(ch = {}) {
    const s = this.state;
    const months = ch.params?.months || MONTHS;
    const isDeep = Boolean(ch.params?.demonRisk && months >= 24);
    const deepMult = isDeep ? 1.15 : 1;
    const taiyinMult = (s.char.rootId === 'taiyin' && months >= 24) ? 1.15 : 1;
    const cVeinOn = veinsOn(s);
    const cVeinEff = (cVeinOn ? veinEff(regionVein(s, s.char.regionId)) : 1) * seclusionTideMult(s) * markExpMult(s);
    const gain = Math.round(monthlyExp(s) * months * deepMult * taiyinMult * cVeinEff);
    const got = gainExp(s, gain);
    if (cVeinOn) setRegionVein(s, s.char.regionId, regionVein(s, s.char.regionId) - veinDrainPerYear(s.char) * veinDrainTideMult(s) * (months / 12));
    s.counters.night_cultivate = (s.counters.night_cultivate || 0) + Math.max(1, Math.round(months / 3));
    const bonusTag = `${isDeep ? '（闭关苦修 +15%' : ''}${taiyinMult > 1 ? `${isDeep ? '、' : '（'}太阴月华 +15%` : ''}${isDeep || taiyinMult > 1 ? '）' : ''}`;
    const lines = [`${isDeep ? '闭关苦修' : '修炼'}${months}个月${bonusTag}${got > 0 ? `，修为 +${got.toLocaleString()}` : '（已臻极境，吐纳静心）'}。`];
    if (!isDeep && months >= 6) {
      const healHp = Math.round(s.char.maxHp * 0.2);
      const healMp = Math.round(s.char.maxMp * 0.2);
      const hpAdd = Math.min(s.char.maxHp - s.char.hp, healHp);
      const mpAdd = Math.min(s.char.maxMp - s.char.mp, healMp);
      s.char.hp = Math.min(s.char.maxHp, s.char.hp + healHp);
      s.char.mp = Math.min(s.char.maxMp, s.char.mp + healMp);
      if (hpAdd > 0 || mpAdd > 0) lines.push(`气血 +${Math.round(hpAdd)}，灵力 +${Math.round(mpAdd)}。`);
    }
    if (isGoldenFingerActive(s, 'gf_bottle') && this.rng.chance(months >= 24 ? 0.72 : 0.35)) {
      const herb = s.char.realm >= 2 ? 'qiannian_lingcao' : 'lingcao';
      addItem(s, herb, 1);
      const bName = isGoldenFingerAscended(s, 'gf_bottle') ? '先天岁华瓶' : (GOLDEN_FINGER_BY_ID.gf_bottle?.name || '机缘');
      lines.push(`【${bName}】月夜凝露，催熟出一株${ITEM_BY_ID[herb]?.name}。`);
    }
    const petDemRes = petBonuses(s.char).demonResist || 0;
    if (ch.params?.demonRisk && !isGoldenFingerAscended(s, 'gf_none') && this.rng.chance(0.25 + s.char.demon * 0.005)) {
      let d = this.rng.int(2, 5);
      if (isGoldenFingerActive(s, 'gf_stealth')) d = Math.max(1, Math.round(d * 0.5));
      if (petDemRes > 0) d = Math.max(1, Math.round(d * (1 - petDemRes)));
      s.char.demon = clamp(s.char.demon + d, 0, 100);
      lines.push(`出关时神魂微颤，恍惚难辨梦醒。心魔 +${d}。`);
      s.counters.deep_streak = (s.counters.deep_streak || 0) + 1;
      if (s.char.demon >= 60) lines.push('识海深处那道低语，竟越来越像你自己的声音。');
    } else if (ch.params?.demonRisk) {
      s.counters.deep_streak = (s.counters.deep_streak || 0) + 1;
    } else {
      s.counters.deep_streak = 0;
    }
    lines.push(...advanceMonths(s, months, this.rng));
    if (isDead(s) || (s.char.demon || 0) >= 100) {
      this.afterAction();
      this.emit();
      return;
    }
    if (months >= 24 && this.rng.chance(0.22)) {
      const innerEv = pickEvent(s, this.rng, this, 'inner');
      if (innerEv) {
        this.openEvent(innerEv);
        this.afterAction();
        this.emit();
        return;
      }
    }
    const gfLine = this.rng.chance(0.55) ? goldenFingerVoice(s, 'cultivate', this.rng) : null;
    s.scene.result = {
      text: gfLine ? `${this.cultivationFlavor(months)}\n\n${gfLine}` : this.cultivationFlavor(months),
      lines,
      returnTo: ch.params?.returnTo || null,
    };
    this.afterAction();
    this.emit();
  }

  cultivationFlavor() {
    const c = this.state.char;
    const realm = REALMS[c.realm];
    const pool = [
      '灵气循周天经脉游走，如春水润物，缓缓沉入丹田气海。',
      '一呼一吸与山风相应，识海澄净，尘念俱消。',
      '丹田气旋又凝实了一圈，灵压隐隐外溢，衣袂无风自动。',
      '月升日落，静室灯火明灭，你双目微阖，神游太虚。',
      `灵力一遍遍冲刷着${realm.name}壁垒，虽未即刻破关，根基已更见浑厚。`,
    ];
    return pool[this.rng.int(0, pool.length - 1)];
  }

  act_explore() { return this.act_regionExplore(); }

  act_travel() {
    const s = this.state;
    const c = s.char;
    const unlocked = REGIONS.filter((r) => c.realm >= r.minRealm && r.id !== c.regionId);
    const target = unlocked.length ? this.rng.pick(unlocked) : REGIONS[0];
    const months = c.rootId === 'kongjian' ? 3 : this.travelMonthsTo(target);
    return this.act_gotoRegion({ params: { regionId: target.id, months } });
  }

  act_bloodCultivate(ch = {}) {
    const s = this.state;
    const c = s.char;
    const hpCost = Math.max(10, Math.round(c.maxHp * 0.22));
    c.hp = Math.max(1, c.hp - hpCost);
    const gain = Math.round(monthlyExp(s) * 5.4);
    const got = gainExp(s, gain);
    c.demon = clamp(c.demon + 3, 0, 100);
    const lines = [`燃血苦修，气血 -${hpCost}，修为 +${got.toLocaleString()}，心魔 +3。`, ...advanceMonths(s, 3, this.rng)];
    s.scene.result = {
      text: '精血在经脉中倒流如沸，丹田炽热欲裂。你以肉身作薪，换来一日千里的进境。',
      lines,
      fx: 'combat_hit',
      returnTo: ch.params?.returnTo || null,
    };
    this.afterAction();
    this.emit();
  }

  // 兼容直调单炉炼丹（测试及快捷调用）
  act_alchemy() {
    if (hasItem(this.state, 'lingcao') && ALCHEMY_RECIPES[0]) {
      return this.act_brewRecipe({ params: { recipeId: ALCHEMY_RECIPES[0].id } });
    }
    return this.act_openAlchemy();
  }

  act_secretRealm() {
    const s = this.state;
    const c = s.char;
    const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
    const ctx = contextOf(s, this);
    const lines = advanceMonths(s, 6, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    // 严格校验每个候选秘境事件的 LEGACY 过滤与 minRealm / maxRealm / require，杜绝旧世界事件与绕过条件！
    const validEntry = (id) => {
      if (LEGACY_EVENT_IDS.has(id)) return false;
      if (s.flags[`ev:${id}`]) return false;
      const ev = this.registry.get(id);
      if (!ev) return false;
      if (ev.minRealm != null && c.realm < ev.minRealm) return false;
      if (ev.maxRealm != null && c.realm > ev.maxRealm) return false;
      if (ev.require) {
        try { if (!compileCondition(ev.require)(ctx)) return false; } catch { return false; }
      }
      return true;
    };
    const entries = (region.secretRealms || []).filter(validEntry);
    if (entries.length) {
      const nextId = this.rng.pick(entries);
      c.secretsCleared = c.secretsCleared || [];
      if (!c.secretsCleared.includes(nextId)) {
        c.secretsCleared.push(nextId);
        s.counters.secrets = Math.max((s.counters.secrets || 0) + 1, c.secretsCleared.length);
      }
      this.openScene(nextId);
      this.afterAction();
      this.emit();
      return;
    }
    const ev = pickEvent(s, this.rng, this, 'wild', region.id);
    if (ev) {
      this.openEvent(ev);
      this.afterAction();
      this.emit();
      return;
    }
    s.scene.result = { text: `你循着古图深入${region.name}禁地，眼下契合你境界与身份的古境阵纹均已沉寂。`, lines, returnTo: 'regionHub' };
    this.afterAction();
    this.emit();
  }

  act_revisitGate() {
    // v8：此世无飞升，天门已不存在
    return this.act_backHub();
  }


  act_useItem(ch) {
    const id = typeof ch === 'string' ? ch : (ch?.params?.id || ch?.params?.itemId || ch?.id || ch?.itemId);
    return this.useInventoryItem(id);
  }

  useInventoryItem(id) {
    const s = this.state;
    if (!s || s.flags.finished) return { error: '此生已尽' };
    if (s.scene.id === 'combat' || s.scene.id === 'tribulation' || s.scene.id === 'reviveOffer' || s.scene.id === 'ending') {
      return { error: '此刻分身乏术，无法开启储物袋' };
    }
    const def = ITEM_BY_ID[id];
    if (!def || !hasItem(s, id)) return { error: '储物袋里没有此物' };
    if (def.technique) {
      if (s.char.techniques.some((t) => t.id === id)) return { error: `已参悟过${def.name}` };
      removeItem(s, id, 1);
      const techObj = { id, name: def.name, ...def.technique };
      s.char.techniques.push(techObj);
      const eq = this.autoEquipIfSpace(techObj);
      const lines = [`习得功法 ${def.name}${eq ? '（已自动选用）' : '（可到洞府「功法」里选用）'}`];
      if (def.technique.attrs) lines.push(...applyEffects(s, { attrs: def.technique.attrs }, this.effectCtx()));
      if (def.technique.lawId) lines.push(...gainLawExp(s, 28, def.technique.lawId));
      recomputeDerived(s.char);
      this.pushLog(`研读${def.name}`);
      this.checkAchievements();
      this.emit();
      return { ok: true, fx: 'breakthrough', lines };
    }
    if (def.use) {
      // v9.8.1 丹毒攻心：丹毒过六十、心魔将满时不再让人吞丹（防止连点服丹当场走火入魔）
      if (def.type === '丹药' && isNewRulesRun(s) && (s.char.danDu || 0) >= 60 && (s.char.demon || 0) >= 88 && !(def.use.demon < 0)) {
        return { error: `丹毒攻心（丹毒 ${Math.round(s.char.danDu)}、心魔 ${Math.round(s.char.demon)}），再吞一颗就要走火入魔。先闭关静养，让丹毒散去，或服清心类丹药压住心魔。` };
      }
      removeItem(s, id, 1);
      if (def.type === '丹药') s.stats.pills = (s.stats.pills || 0) + 1;
      const isExpConsumable = Boolean(def.type === '丹药' || def.use.exp || def.use.expPct || id === 'xisui_lingye');
      const isImmortalTalisman = id === 'taiyi_hudaofu' || id === 'jiuxiao_leifu';
      const eff = {
        ...def.use,
        ...(def.use.attrs ? { attrs: { ...def.use.attrs } } : {}),
        _fromItem: true,
        _fromPill: isExpConsumable,
        ...(isImmortalTalisman && def.use.shield ? { immortalShield: def.use.shield } : {}),
      };
      // v9.8.1 丹毒：服丹积毒，过六十药效减半、心魔滋长，随年月慢慢散去（新规矩的一世）
      const attrItem = def.use.attrs && Object.values(def.use.attrs).some((v) => v > 0);
      if ((def.type === '丹药' || attrItem) && isNewRulesRun(s)) {
        const c0 = s.char;
        const tox = ({ 凡: 1, 黄: 2, 玄: 4, 地: 7, 天: 12, 仙: 18 })[def.tier] || 3;
        if ((c0.danDu || 0) >= 60) {
          for (const k of ['exp', 'expPct', 'hpPct', 'mpPct', 'hp', 'mp', 'lawExp']) {
            if (typeof eff[k] === 'number' && eff[k] > 0) eff[k] = k.endsWith('Pct') ? Number((eff[k] / 2).toFixed(4)) : Math.round(eff[k] / 2);
          }
          // 试玩修复：属性和压心魔也只化开一半，不能靠连吞把属性堆满、把心魔一口清空
          if (eff.attrs) eff.attrs = Object.fromEntries(Object.entries(eff.attrs).map(([k, v]) => [k, v > 0 ? Math.max(0, Math.floor(v / 2)) : v]));
          if (typeof eff.demon === 'number' && eff.demon < 0) eff.demon = Math.round(eff.demon / 2);
          eff.demon = (eff.demon || 0) + 2;
          eff._toxNote = `丹毒积了 ${Math.round(c0.danDu)}，药力只化开一半，心魔也跟着躁动。`;
        }
        c0.danDu = Math.min(100, (c0.danDu || 0) + tox);
      }
      let purifyLine = null;
      if (id === 'xisui_lingye') {
        const c = s.char;
        const purifyChain = ['wulinggen', 'wuling', 'siling', 'sanling', 'shuangling'];
        const pIdx = purifyChain.indexOf(c.rootId);
        if (pIdx >= 0 && pIdx < purifyChain.length - 1) {
          c.rootId = purifyChain[pIdx + 1];
          if (s.meta) {
            s.meta.rootsSeen = Array.from(new Set([...(s.meta.rootsSeen || []), c.rootId]));
            s.counters.roots_seen = s.meta.rootsSeen.length;
          }
          recomputeDerived(c);
          purifyLine = `【洗髓易脉】浊气涤尽，你的灵根逆天提纯为【${ROOT_BY_ID[c.rootId]?.name || c.rootId}】！`;
        } else {
          eff.attrs = { ...(eff.attrs || {}), 根骨: (eff.attrs?.根骨 || 0) + 2 };
          eff.expPct = Number(((eff.expPct || 0) + 0.15).toFixed(4));
          eff._effRealm = Math.max(4, c.realm || 0);
          purifyLine = '【洗髓固本】你的灵根已臻澄澈，先天灵髓尽数化入百骸（额外根骨 +2、修为精进）！';
        }
      }
      if (eff._effRealm == null) {
        if (def.use.effRealm != null) {
          eff._effRealm = def.use.effRealm;
        } else if (eff.expPct) {
          const p = def.price || 0;
          eff._effRealm = p < 1000 ? 1 : p < 5000 ? 2 : p < 25000 ? 4 : p < 150000 ? 6 : p < 1500000 ? 9 : p < 3500000 ? 10 : p < 7000000 ? 11 : 12;
        }
      }
      if (def.use.lawMaxLevel != null) eff._lawMaxLevel = def.use.lawMaxLevel;
      if (def.type === '丹药' && isGoldenFingerActive(s, 'gf_bottle')) {
        const bMult = isGoldenFingerAscended(s, 'gf_bottle') ? 1.45 : 1.3;
        const bPctMult = isGoldenFingerAscended(s, 'gf_bottle') ? 1.35 : 1.25;
        if (eff.exp) eff.exp = Math.round(eff.exp * bMult);
        if (eff.expPct) eff.expPct = Number((eff.expPct * bPctMult).toFixed(2));
        if (eff.hp && eff.hp > 0) eff.hp = Math.round(eff.hp * bMult);
        if (eff.hpPct) eff.hpPct = Math.min(1, eff.hpPct * bPctMult);
        if (eff.breakBonus && eff.breakBonus > 0) eff.breakBonus = Math.round(eff.breakBonus * bPctMult);
        if (eff.lawExp && eff.lawExp > 0) eff.lawExp = Math.round(eff.lawExp * bPctMult);
        if (eff.lifespan && eff.lifespan > 0) eff.lifespan = Math.round(eff.lifespan * bPctMult);
        if (eff.demon && eff.demon < 0) eff.demon = Math.round(eff.demon * bPctMult);
      }
      let pillEffNote = null;
      if (def.type === '丹药' && (eff.exp || eff.expPct)) {
        const effMult = rootPillEfficiency(s);
        if (eff.exp) eff.exp = Math.max(1, Math.round(eff.exp * effMult));
        if (eff.expPct) eff.expPct = Number((eff.expPct * effMult).toFixed(4));
        if (effMult < 0.99) {
          pillEffNote = `经脉驳杂，仅化开 ${Math.round(effMult * 100)}% 药力`;
        }
      }
      const toxNote = eff._toxNote;
      delete eff._toxNote;
      const lines = applyEffects(s, eff, this.effectCtx());
      if (purifyLine) lines.unshift(purifyLine);
      if (toxNote) lines.push(toxNote);
      if (pillEffNote) lines.push(pillEffNote);
      // 非战斗服丹/启符不会自损致死，至少保留 1 点气血
      if (s.char.hp <= 0) s.char.hp = 1;
      recomputeDerived(s.char);
      this.pushLog(`使用${def.name}`);
      if ((s.char.demon || 0) >= 100) {
        this.afterAction();
        this.emit();
        return { ok: true, fx: 'combat_hit', lines: lines.length ? lines : [`已使用 ${def.name}`] };
      }
      this.checkAchievements();
      this.emit();
      return { ok: true, fx: purifyLine ? 'breakthrough' : 'heal', lines: lines.length ? lines : [`已使用 ${def.name}`] };
    }
    // v10.0.14 装备可以自己换：点「换上」就戴这件；戴着的是自己选的，点「改回自动」就回到自动戴分最高的
    if (def.equip) {
      const slot = gearSlotOf(def);
      const names = { weapon: '武器', armor: '护甲', accessory: '饰物' };
      const c = s.char;
      const worn = equippedGearBonuses(c).slots?.[slot];
      if (worn?.id === id && c.gearPick?.[slot] === id) {
        const next = { ...(c.gearPick || {}) };
        delete next[slot];
        c.gearPick = next;
        recomputeDerived(c);
        const now = equippedGearBonuses(c).slots?.[slot];
        this.emit();
        return { ok: true, fx: 'heal', lines: [`${names[slot]}改回自动佩戴${now ? `，现在戴的是「${now.name}」` : ''}`] };
      }
      if (worn?.id === id) return { error: `已经戴着${def.name}了` };
      c.gearPick = { ...(c.gearPick || {}), [slot]: id };
      recomputeDerived(c);
      this.pushLog(`换上${def.name}`);
      this.emit();
      return { ok: true, fx: 'heal', lines: [`${names[slot]}换上「${def.name}」${worn ? `（换下「${worn.name}」）` : ''}`] };
    }
    return { error: `${def.name}（${def.type}）随身佩戴或突破/炼器时自动生效` };
  }

  act_bottleRipen(ch = {}) {
    const s = this.state;
    if (!isGoldenFingerActive(s, 'gf_bottle')) return;
    const asc = isGoldenFingerAscended(s, 'gf_bottle');
    const cdLeft = Math.max(0, (s.bottleCdUntil || 0) - s.char.age);
    if (cdLeft > 0) {
      s.scene.result = { text: `${asc ? '先天岁华瓶' : '掌天小绿瓶'}尚在吸纳月华凝聚灵液，还需 ${cdLeft} 个月方可再次催熟。`, lines: [], returnTo: ch.params?.returnTo || null };
      this.emit();
      return;
    }
    const lines = [];
    if (asc) {
      s.bottleCdUntil = s.char.age + 36;
      if (!removeItem(s, 'qiannian_lingcao', 1)) {
        addItem(s, 'qiannian_lingcao', 1);
        const lawLines = gainLawExp(s, 24, 'time');
        lines.push('【先天岁华瓶】光阴仙露滴落药圃，凝成千年灵草 ×1（蓄液冷却 3 年）。', ...lawLines);
        s.scene.result = {
          text: '储物袋中暂无千年灵草，你引动岁华瓶中一缕光阴清辉浇灌灵土，顷刻间催生出一株灵气盎然的千年灵草。',
          lines,
          fx: 'alchemy',
          returnTo: ch.params?.returnTo || null,
        };
      } else {
        const r = s.char.realm || 10;
        const roll = this.rng.next();
        const rareItem = r >= 11
          ? (roll < 0.42 ? 'yuwaixinghe' : roll < 0.78 ? 'hundun_lingye' : 'changsheng_guo')
          : (roll < 0.42 ? 'yuwaixinghe' : roll < 0.76 ? 'xukong_jing' : 'changsheng_guo');
        addItem(s, rareItem, 1);
        const got = gainExp(s, Math.round(monthlyExp(s) * 3.6));
        const lawLines = gainLawExp(s, 45, 'time');
        lines.push(`【先天岁华瓶·光阴仙露】炼化千年灵草，凝成「${ITEM_BY_ID[rareItem]?.name || rareItem}」×1${got > 0 ? `，修为 +${got.toLocaleString()}` : ''}（蓄液冷却 3 年）。`, ...lawLines);
        s.scene.result = {
          text: '一滴先天岁华仙露悬于虚空，光阴长河微澜泛起！千年灵草在刹那间历尽万载枯荣蜕变，直接化作高阶仙材与精纯光阴感悟。',
          lines,
          fx: 'alchemy',
          returnTo: ch.params?.returnTo || null,
        };
      }
    } else if ((s.char.realm >= 4 && hasItem(s, 'qiannian_lingcao')) || hasItem(s, 'lingcao')) {
      s.bottleCdUntil = s.char.age + 6;
      const r = s.char.realm || 0;
      const usedHerb = (r >= 4 && removeItem(s, 'qiannian_lingcao', 1)) ? 'qiannian_lingcao' : (removeItem(s, 'lingcao', 1) ? 'lingcao' : null);
      const roll = this.rng.next();
      let reward = 'yinqi_dan';
      let rewardQty = 1;
      if (r === 0) {
        if (roll < 0.65) { reward = 'yinqi_dan'; rewardQty = 2; }
        else { reward = 'zhuji_dan'; rewardQty = 1; }
      }
      else if (r === 1) { reward = roll < 0.6 ? 'peiyuan_dan' : 'jiejin_dan'; }
      else if (r === 2) { reward = roll < 0.6 ? 'juling_dan' : 'huaying_dan'; }
      else if (r === 3) { reward = roll < 0.6 ? 'dahuan_dan' : 'huashen_dan'; }
      else if (r === 4) { reward = roll < 0.55 ? 'xukong_jing' : 'faze_canpian'; }
      else if (r === 5) { reward = roll < 0.55 ? 'dao_fruit' : 'xukong_jing'; }
      else if (r === 6) { reward = roll < 0.55 ? 'tiandao_lotus' : 'dao_fruit'; }
      else if (r === 7) { reward = roll < 0.55 ? 'dujie_shengdan' : 'tianjie_dan'; }
      else if (r === 8) { reward = roll < 0.55 ? 'dujie_shengdan' : 'yuwaixinghe'; }
      else { reward = roll < 0.55 ? 'yuwaixinghe' : 'changsheng_guo'; }
      addItem(s, reward, rewardQty);
      const got = gainExp(s, Math.round(monthlyExp(s) * 2.4));
      const lawLines = r >= 2 ? gainLawExp(s, 12, 'time') : [];
      lines.push(`绿液催熟${ITEM_BY_ID[usedHerb]?.name || '灵草'}，凝成 ${ITEM_BY_ID[reward]?.name || reward} ×${rewardQty}${got > 0 ? `，修为 +${got.toLocaleString()}` : ''}（蓄液冷却 6 月）。`, ...lawLines);
      s.scene.result = {
        text: '一滴翠绿瓶露滴落根茎，药香瞬间冲破石室禁制。灵草眨眼蜕变为当境宝药，直接凝炼成丹！',
        lines,
        fx: 'alchemy',
        returnTo: ch.params?.returnTo || null,
      };
    } else {
      s.bottleCdUntil = s.char.age + 6;
      if ((s.char.realm || 0) >= 2) {
        addItem(s, 'qiannian_lingcao', 1);
        lines.push('夜里吐纳的灵气沉进绿瓶，凝出一株千年灵草（蓄液冷却 6 月）。');
      } else {
        addItem(s, 'lingcao', 2);
        lines.push('夜里吐纳的灵气沉进绿瓶，凝出两株百年灵草（蓄液冷却 6 月）。');
      }
      s.scene.result = {
        text: '夜半，掌天瓶中积下的一点翠露滴进药盆，嫩芽转眼抽枝成株，灵气沛然。',
        lines,
        fx: 'alchemy',
        returnTo: ch.params?.returnTo || null,
      };
    }
    this.afterAction();
    this.emit();
  }

  act_refine(ch = {}) {
    const s = this.state;
    const c = s.char;
    const lvl = c.artifactLevel || 0;
    const maxArtLvl = c.realm >= 9 ? ARTIFACT_TIERS.length - 1 : 9;
    if (lvl >= maxArtLvl) {
      const capText = c.realm < 9
        ? `你的本命法宝「${c.artifactName}」已达凡间九阶顶峰，待证就真仙后方可开启 10~12 阶仙器重铸。`
        : `你的本命法宝「${c.artifactName}」已到十二阶顶峰「${ARTIFACT_TIERS[ARTIFACT_TIERS.length - 1]}」，无法再炼。`;
      s.scene.result = { text: capText, lines: [], returnTo: ch.params?.returnTo || null };
      this.emit();
      return;
    }
    let method = ch.params?.method || null;
    if (method && !['safe', 'fine', 'gamble'].includes(method)) return { error: '没有这种炼法' };
    if (!method && isNewRulesRun(s)) method = 'fine';
    const keyMat = method && isNewRulesRun(s) ? pickRefineKeyMat(s, lvl) : null;
    if (method && isNewRulesRun(s) && !keyMat) {
      s.scene.result = { text: `这一阶祭炼少不了${refineKeyMatText(lvl)}，手头没有。可在坊市、秘境或矿脉里找。`, lines: [], returnTo: 'forge' };
      this.emit();
      return;
    }
    const stoneCost = this.refineStoneCost();
    // 审计修复：灵材按市价 1.65 倍折抵（一块玄铁恰够起锻一阶剑胎，同时大幅收紧旧 4 倍折抵的高阶套利空间，且绝不误烧高价天材补小额零头）
    let remaining = stoneCost;
    const usedMats = [];
    for (const id of REFINE_MATS_BY_PRICE) {
      if (!refineMatUsable(s, id)) continue;
      while (remaining > 0 && hasItem(s, id)) {
        const worth = refineMatWorth(s, id, this);
        if (worth > remaining * 1.5 && usedMats.length && c.stones >= remaining) break; // 灵石够补零头时才省下贵料
        if (worth > remaining * 4 && usedMats.length) break; // 绝不烧掉比缺口贵 4 倍以上的天材地宝
        removeItem(s, id, 1);
        usedMats.push(ITEM_BY_ID[id]?.name || id);
        remaining -= worth;
      }
      if (remaining <= 0) break;
    }
    remaining = Math.max(0, remaining);
    if (c.stones < remaining) {
      // 退回已扣的灵材
      for (const name of usedMats) {
        const id = REFINE_MATS_BY_PRICE.find((x) => (ITEM_BY_ID[x]?.name || x) === name);
        if (id) addItem(s, id, 1);
      }
      s.scene.result = { text: `此阶祭炼需折合 ${stoneCost.toLocaleString()} 灵石（自备灵材可折抵${isNewRulesRun(s) ? '，关键灵材与丹方药材不拿来抵' : ''}），还差 ${(remaining - c.stones).toLocaleString()} 灵石。`, lines: [], returnTo: ch.params?.returnTo || null };
      this.emit();
      return;
    }
    const lines = advanceMonths(s, 3, this.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    c.stones -= remaining;
    s.stats.goldSpent = (s.stats.goldSpent || 0) + remaining;
    if (keyMat) removeItem(s, keyMat, 1);
    const matUsed = [usedMats.length ? `灵材 ${usedMats.length} 份` : '', keyMat ? (ITEM_BY_ID[keyMat]?.name || keyMat) : '', remaining ? `${remaining.toLocaleString()} 灵石` : ''].filter(Boolean).join(' + ');
    let gradeIdx = null;
    if (method) {
      const p = this.refineSuccessChance(lvl, method);
      if (!this.rng.chance(p)) {
        s.counters.craft_fail = (s.counters.craft_fail || 0) + 1;
        let crackLine = '';
        if (method === 'gamble' && isNewRulesRun(s) && lvl > 0 && this.rng.chance(0.3)) {
          c.artifactLevel = lvl - 1;
          c.artifactName = ARTIFACT_TIERS[c.artifactLevel];
          crackLine = `器身崩出一道裂纹，退回【${c.artifactName}】。`;
        }
        lines.push(`消耗 ${matUsed}，祭炼失败。${crackLine}`);
        recomputeDerived(c);
        s.scene.result = {
          text: `地火烧了三个月，最后一道纹刻下去，器身嗡的一声，灵光散了。${crackLine ? '\n\n你捧起法宝，指腹摸到一道细细的裂痕。' : '\n\n材料白费了，法宝倒还完好。'}`,
          lines,
          fx: 'combat_hit',
          returnTo: 'forge',
        };
        this.afterAction();
        this.emit();
        return;
      }
      const r = this.rng.next();
      gradeIdx = method === 'safe' ? (r < 0.6 ? 0 : 1) : method === 'fine' ? (r < 0.5 ? 1 : 2) : (r < 0.6 ? 2 : 3);
      // 升阶是在原器上续炼，成色最多比原来降一档（老法宝没有成色记录按中品算）
      gradeIdx = Math.max(gradeIdx, (c.artifactGrade ?? 1) - 1);
      c.artifactGrade = gradeIdx;
    }
    c.artifactLevel = lvl + 1;
    c.artifactName = ARTIFACT_TIERS[c.artifactLevel];
    s.counters.craft = (s.counters.craft || 0) + 1;
    if (c.artifactLevel >= 5) s.flags['得地阶法宝'] = true;
    lines.push(`消耗 ${matUsed}，本命法宝晋升为【${c.artifactName}】${gradeIdx != null ? `，成色「${ARTIFACT_GRADES[gradeIdx].name}」` : ''}（战力共 +${Math.round(c.artifactLevel * 8 * artifactGradeMult(c) * (sectPerks(c).craft ? 1.1 : 1))}%）。`);
    if (gradeIdx === 3 && c.artifactLevel >= 6 && !c.artifactSpirit) {
      c.artifactSpirit = true;
      lines.push('【器灵初醒】极品祭成的那一刻，器身里有什么东西睁开了眼。此后它会在斗法中替你挡下一些。');
    }
    this.pushRumor(`【器道风闻】「${c.name}」以地火祭炼出「${c.artifactName}」，剑鸣震彻云霄。`);
    s.scene.result = {
      text: `三昧真火昼夜不熄，你在剑胎上刻下最后一道本命道纹。\n\n清越剑鸣震落屋檐积灰——你的本命法宝已晋升为【${c.artifactName}】。`,
      lines,
      fx: 'breakthrough',
      returnTo: method ? 'forge' : (ch.params?.returnTo || null),
    };
    recomputeDerived(c);
    this.afterAction();
    this.emit();
  }

  refineSuccessChance(lvl, method) {
    const c = this.state.char;
    const base = lvl < 3 ? 0.95 : lvl < 6 ? 0.8 : lvl < 9 ? 0.62 : 0.45;
    const m = method === 'safe' ? 0.12 : method === 'gamble' ? -0.2 : 0;
    const bonus = Math.min(0.12, effectiveAttr(c, '神识') * 0.0015) + Math.min(0.1, sectPerks(c).craft || 0) + (c.rootId === 'huo' ? 0.05 : 0);
    return clamp(base + m + bonus, 0.1, 0.98);
  }

  /* ---------------- v9.8.1 多纪元 ---------------- */

  /** 上一纪元一句话的收场（第二纪元接第一纪元的终局，以后接上纪元母题的结局）。 */
  eraPrevSummary(no) {
    const s = this.state;
    if (no <= 2) {
      const f = ERA1_FINALE.find((x) => x.id === s.flags.e1d_end) || ERA1_FINALE.find((x) => x.id === 'era1_xiezuo');
      return `第一纪元以「${f.name}」收场，${f.summary.replace(/。$/, '')}`;
    }
    const prev = eraList(s).find((e) => e.no === no - 1);
    const m = prev && MOTIF_BY_ID[prev.motif];
    const e = prev?.ending && m?.endings.find((x) => x.tag === prev.ending);
    return e ? `${eraName(no - 1)}在「${m.name}」中走到尽头，终以「${e.name}」收场：${e.desc}` : '上一纪元已经落幕';
  }

  /** 落幕画面上推演下一纪元的灵气走向（灵气往下走时提醒寿元会缩短）。 */
  eraForecast(no) {
    const ph = phaseFor(this.state.seed, no);
    const word = { 回升: '灵气会一年年回涨', 高潮: '灵气会涨到极盛', 回落: '灵气会一年年退去', 低谷: '灵气会跌进谷底' }[ph];
    const warn = ph === '回落' || ph === '低谷' ? '灵气一薄，修仙得来的寿元也会跟着缩短，境界不够高的要早做打算。' : '';
    return `观天象推演，${eraName(no)}${word}。${warn}`;
  }

  buildEraIntroNode() {
    const s = this.state;
    const rec = currentEraRec(s);
    const m = MOTIF_BY_ID[rec.motif];
    return {
      id: 'eraIntro',
      title: `${eraName(rec.no)} · ${m.name}`,
      text: `${rec.introText}\n\n——这一纪元的大势：${m.conflict}。每过一千年，天下会到一个要站队的关口；你站到哪一边，这一纪元就更可能往哪种结局走。${this.eraRuleIntro(rec)}`,
      choices: [{ id: 'era_enter', label: `入${eraName(rec.no)}`, hint: `灵气${rec.L1 > rec.L0 ? '会慢慢回涨' : rec.L1 < rec.L0 ? '会慢慢退去' : '大体持平'}`, action: 'eraIntroDone' }],
    };
  }

  act_eraIntroDone() {
    const s = this.state;
    const rec = currentEraRec(s);
    if (rec) rec.intro = true;
    s.scene = { id: 'hub', result: null };
    this.emit();
  }

  /** 破界超脱：能不能打、劫威多少。 */
  transcendInfo() {
    const s = this.state;
    const marks = markCount(s);
    const tr = s.transcend || {};
    const threat = Math.max(1, ({ 3: 1.6, 4: 1.45 })[Math.min(5, marks)] ?? (marks >= 5 ? 1.3 : 1.6)) - 0.1 * Math.min(2, tr.losses || 0);
    if (marks < TRANSCEND_MARKS) return { ready: false, threat, reason: `需集齐 ${TRANSCEND_MARKS} 枚不同的大道印记（现有 ${marks} 枚；千年关口站队、做成千年试炼得道痕）` };
    if ((tr.coolUntil || 0) > worldYear(s)) return { ready: false, threat, reason: `道伤未愈，还要 ${tr.coolUntil - worldYear(s)} 年才能再试` };
    return { ready: true, threat, reason: '' };
  }

  act_transcend() {
    const s = this.state;
    const c = s.char;
    const tc = this.transcendInfo();
    if (!tidesOn(s) || (c.realm || 0) < REALMS.length - 1) return { error: '还没到大罗' };
    if (!tc.ready) return { error: tc.reason };
    return this.startCombat({
      enemy: 'heaven_envoy',
      matchRealm: 'player',
      // 守界者照着你自己的气血、攻防成比例生成（大罗时各人强弱差太远，固定对手要么白给要么必败），再按劫威放大
      overrideStats: (() => { const k = TRANSCEND_BASE * (0.6 + 0.4 * tc.threat); return { hp: c.maxHp * k, atk: this.playerAtk() * k, def: this.playerDef() * k, exp: 0, stones: 0 }; })(),
      displayName: '归墟守界者',
      desc: '界壁背后归墟里涌出来的东西，没有名字，也不说话，只拦着往外走的人。',
      nonLethal: true,
      noFlee: true,
      noFleeText: '破界之战，退无可退',
      win: {
        text: '归墟守界者散成一片灰光。你面前那道看不见的壁垒，裂开了一道缝。',
        effects: { flag: { 破界超脱: true } },
      },
      lose: {
        text: '你被打回了界内，伤得很重。那道壁垒还在原处，像什么都没发生过。',
        effects: { flag: { 超脱受挫: true } },
      },
    }, { lines: [`【破界超脱】劫威 ${Math.round(tc.threat * 100)}%`] });
  }

  act_breakTide() {
    const s = this.state;
    const t = activeTide(s);
    if (!t || t.tag !== '封闭自守') return { error: '眼下没有在封闭自守' };
    t.broke = true;
    const lines = settleTide(s);
    s.scene = { id: 'hub', result: { text: '你推开封了多年的石门，外头的风灌了进来。这一千年的自守就此作罢。', lines, returnTo: null } };
    this.afterAction();
    this.emit();
  }

  /** 千年关口：顺势还是逆势（第一纪元都算顺势）。 */
  tideLeadTag(rec) {
    if (!rec) return null;
    const anyCount = Object.values(rec.counts || {}).some((v) => v > 0);
    if (anyCount) return eraEndingFor(this.state, rec, this.state.seed)?.tag || null;
    return MOTIF_BY_ID[rec.motif]?.endings?.[0]?.tag || null;
  }

  tideChoiceHint(tag, contra) {
    const fx = TIDE_FX[tag];
    if (!fx || !tidesOn(this.state)) return '耗三年';
    const marked = (this.state.dao?.marks || []).includes(tag);
    const trace = marked ? '这一走向已成印，不再得道痕' : contra ? '逆势（试炼成了得道痕两道，这一千年劫威 +10%）' : '顺势（试炼成了得道痕一道）';
    return `此后千年：${fx.gain}；代价：${fx.cost} · ${trace} · 耗三年`;
  }

  buildEraTideNode() {
    const s = this.state;
    const c = s.char;
    const rec = currentEraRec(s);
    const curTide = activeTide(s);
    const curLine = curTide ? `眼下还借着「${curTide.tag}」的势，再站一次队，那一段就提前了结、当场结算。` : '';
    if (!rec) {
      const k = Math.max(0, (s.counters.e1_tides || 0) - (s.scene.result ? 1 : 0));
      const lines = [
        `第一纪元第 ${worldYear(s).toLocaleString()} 年。又一个千年过去，五域各方都在掂量下一步怎么走。你这样的人往哪边使力，往后一千年的风向就偏一分。`,
        '站到哪一边，接下来一千年就得那一边的「势」：一样好处，一样代价，外加一项千年试炼。试炼做到了得道痕一道，同一走向两道痕炼成一枚大道印记；集齐三枚不同的印记，大罗境可以破界超脱。',
        curLine,
      ].filter(Boolean);
      const choices = ERA_TAGS.map((tag, idx) => ({ id: `tide_${idx}`, label: `顺应「${tag}」`, hint: this.tideChoiceHint(tag, false), action: 'eraTide', params: { tag } }));
      choices.push({ id: 'tide_none', label: '置身事外', hint: '不站队，也不耗时日，回主界', action: 'eraTide', params: { tag: null } });
      return { id: 'eraTide', title: `第一纪元 · 第${k + 1}个千年关口`, text: lines.join('\n\n'), choices };
    }
    const m = MOTIF_BY_ID[rec.motif];
    const minor = rec.minor ? MOTIF_BY_ID[rec.minor] : null;
    const k = Math.max(0, rec.tides - (s.scene.result ? 1 : 0));
    const lead = eraEndingFor(s, rec, s.seed);
    const anyCount = Object.values(rec.counts || {}).some((v) => v > 0);
    const weight = c.realm >= 9 ? 2 : 1;
    const leadTag = this.tideLeadTag(rec);
    const lines = [
      `${eraName(rec.no)}第 ${(k + 1) * 1000 - 400} 年前后。${k < 3 ? `${m.conflict}，这股势头刚刚起来，各方还在试探。` : k < 6 ? `${m.conflict}，几方僵持了几千年，谁也吃不下谁。` : `${m.conflict}，拖到这时，已到见分晓的时候。`}`,
      minor && k % 3 === 1 ? minor.insert : '',
      `${rec.names.power}与${rec.names.sect}各有打算，五域都在等一个说法。你这样的人站到哪一边，分量不轻${weight > 1 ? '（仙人一言，抵得上凡间一国）' : ''}。`,
      anyCount ? `眼下的大势，偏向「${lead.name}」。` : '眼下的大势还没有定。',
      tidesOn(s) ? '站到哪一边，接下来一千年就得那一边的「势」。顺着大势走稳当；逆着走，试炼成了道痕翻倍，只是这一千年大劫更凶。' : '',
      curLine,
    ].filter(Boolean);
    const choices = m.endings.map((e, idx) => ({
      id: `tide_${idx}`,
      label: `促成「${e.name}」`,
      hint: this.tideChoiceHint(e.tag, Boolean(leadTag) && e.tag !== leadTag),
      action: 'eraTide',
      params: { tag: e.tag },
    }));
    choices.push({ id: 'tide_none', label: '置身事外', hint: '不站队，也不耗时日，回主界', action: 'eraTide', params: { tag: null } });
    return { id: 'eraTide', title: `${m.name} · 第${k + 1}个千年关口`, text: lines.join('\n\n'), choices };
  }

  act_eraTide(ch = {}) {
    const s = this.state;
    const c = s.char;
    if (s.scene.id !== 'eraTide') return { error: '眼下没有要站队的事' };
    const rec = currentEraRec(s);
    if (!rec && !tidesOn(s)) return { error: '眼下没有要站队的事' };
    const tag = ch.params?.tag || null;
    let contra = false;
    let e = null;
    if (rec) {
      const leadTag = this.tideLeadTag(rec);
      rec.tides = Math.min(ERA_TIDES, (rec.tides || 0) + 1);
      if (tag) {
        e = MOTIF_BY_ID[rec.motif].endings.find((x) => x.tag === tag);
        contra = Boolean(leadTag) && tag !== leadTag;
      }
    } else {
      s.counters.e1_tides = (s.counters.e1_tides || 0) + 1;
    }
    if (!tag || !ERA_TAGS.includes(tag) || (rec && !e)) {
      s.scene = { id: 'hub', result: null };
      this.afterAction();
      this.emit();
      return;
    }
    if (rec) {
      rec.counts = rec.counts || {};
      rec.counts[tag] = (rec.counts[tag] || 0) + (c.realm >= 9 ? 2 : 1);
    }
    const lines = [...advanceMonths(s, 36, this.rng)];
    const scale = Math.max(1, c.realm - 5);
    lines.push(...applyEffects(s, { reputation: 80 * scale, lawExp: 40 * scale, stones: 2000 * scale }, this.effectCtx()));
    s.counters.era_tides = (s.counters.era_tides || 0) + 1;
    let tideText = '';
    if (tidesOn(s)) {
      lines.push(...beginTide(s, tag, contra));
      const fx = TIDE_FX[tag];
      tideText = `\n\n接下来一千年，你借着「${tag}」的势${contra ? '（逆势）' : ''}：${fx.gain}；代价是${fx.cost}。\n千年试炼：${fx.trial}。${(c.realm || 0) < TIDE_MIN_REALM ? '（元婴以后站队才结道痕）' : ''}`;
    }
    const story = e
      ? `你用了三年，替「${e.name}」那一方奔走：${e.desc}。\n\n这件事不会写进哪一本书里，可是往后几千年的走向，有一分是你推出来的。`
      : `你用了三年，在五域各处替「${tag}」那一边说话、出力。这件事不会写进哪一本书里，可是往后一千年的风向，有一分是你推出来的。`;
    s.scene.result = { text: `${story}${tideText}`, lines, returnTo: null };
    this.afterAction();
    this.emit();
  }

  /** 纪元导语末尾的天时说明。 */
  eraRuleIntro(rec) {
    const r = rec?.rulesV >= 1 ? eraRule(this.state) : null;
    if (!r) return '';
    return `\n\n这一纪元的天时是「${r.name}」：${r.gain}；代价是${r.cost}。整整一万年都算数。另有三件纪元大事，会在第 2000、5000、8000 年前后找上门。`;
  }

  /** 纪元大事里四种做法的花费、回报。 */
  eraHapTerms() {
    const s = this.state;
    const c = s.char;
    const scale = Math.max(1, (c.realm || 0) - 5);
    const fort = fortifyCost(c, s);
    return {
      scale,
      weight: (c.realm || 0) >= 9 ? 2 : 1,
      payCost: Math.round(fort * 0.6),
      gainStones: Math.round(fort * 1.5),
    };
  }

  buildEraHapNode() {
    const s = this.state;
    const c = s.char;
    const rec = currentEraRec(s);
    const h = rec ? eraHappening(rec, rec.haps || 0) : null;
    if (!h) return { id: 'eraHap', title: '纪元大事', text: '眼下天下无事。', choices: [{ id: 'hap_back', label: '回主界', hint: '', action: 'eraHap', params: { way: null } }] };
    const m = MOTIF_BY_ID[rec.motif];
    const t = this.eraHapTerms();
    const order = ['协作稳态', '垄断繁盛', '分裂耗竭', '对外开拓'];
    const choices = [];
    for (const tag of order) {
      const w = h.ways[tag];
      if (!w) continue;
      const end = m.endings.find((e) => e.tag === tag);
      const push = end ? ` · 大势偏向「${end.name}」+${t.weight}` : '';
      const ch = { id: `hap_${tag}`, label: fillEraText(rec, w.label), hint: `${fillEraText(rec, w.hint)}${push}`, action: 'eraHap', params: { way: tag } };
      if (tag === '协作稳态') {
        ch.hint = `${fillEraText(rec, w.hint)}：${t.payCost.toLocaleString()} 灵石；得声望、法则感悟，心魔 -5${push}`;
        if ((c.stones || 0) < t.payCost) { ch.disabled = true; ch.reason = `需 ${t.payCost.toLocaleString()} 灵石`; }
      } else if (tag === '垄断繁盛') {
        ch.hint = `${fillEraText(rec, w.hint)}（约 ${Math.round(t.gainStones * stonesGainMult(s)).toLocaleString()} 灵石）${push}`;
      } else if (tag === '对外开拓' && travelBlocked(s)) {
        ch.disabled = true;
        ch.reason = '封闭自守期间不能远行';
      }
      choices.push(ch);
    }
    choices.push({ id: 'hap_none', label: '置身事外', hint: '不插手，回主界', action: 'eraHap', params: { way: null } });
    const lines = [
      fillEraText(rec, h.text),
      `这件事怎么了结，会把${eraName(rec.no)}往某种结局推一把。${c.realm >= 9 ? '仙人出手，分量加倍。' : ''}`,
    ];
    return { id: 'eraHap', title: `${eraName(rec.no)}第 ${h.year} 年前后 · ${fillEraText(rec, h.title)}`, text: lines.join('\n\n'), choices };
  }

  act_eraHap(ch = {}) {
    const s = this.state;
    const c = s.char;
    if (s.scene.id !== 'eraHap') return { error: '眼下没有纪元大事' };
    const rec = currentEraRec(s);
    const idx = rec ? (rec.haps || 0) : 0;
    const h = rec ? eraHappening(rec, idx) : null;
    const tag = ch.params?.way || null;
    if (rec) rec.haps = idx + 1;
    if (!h || !tag || !h.ways[tag]) {
      s.scene = { id: 'hub', result: tag === null && h ? { text: `你没有插手${fillEraText(rec, h.title)}的事。天下照样往下走，只是这一回，没有你的分量。`, lines: [], returnTo: null } : null };
      this.afterAction();
      this.emit();
      return;
    }
    const t = this.eraHapTerms();
    if (tag === '协作稳态' && (c.stones || 0) < t.payCost) { rec.haps = idx; return { error: `需 ${t.payCost.toLocaleString()} 灵石` }; }
    if (tag === '对外开拓' && travelBlocked(s)) { rec.haps = idx; return { error: '封闭自守期间不能远行' }; }
    rec.counts = rec.counts || {};
    rec.counts[tag] = (rec.counts[tag] || 0) + t.weight;
    s.counters.era_haps = (s.counters.era_haps || 0) + 1;
    noteDeed(s, 'worldly');
    const m = MOTIF_BY_ID[rec.motif];
    const end = m.endings.find((e) => e.tag === tag);
    const pushLine = end ? `【大势】${eraName(rec.no)}往「${end.name}」偏了${t.weight > 1 ? '两' : '一'}分` : '';
    const title = fillEraText(rec, h.title);
    this.pushLog(`${formatWorldYear(worldYear(s), true)}，${title}：${fillEraText(rec, h.ways[tag].label)}。`);
    if (tag === '分裂耗竭') {
      const foeName = fillEraText(rec, h.foe?.name || '拦路的人');
      const k = 0.9;
      return this.startCombat({
        enemy: 'cultivator',
        matchRealm: 'player',
        overrideStats: { hp: c.maxHp * k, atk: this.playerAtk() * 0.85, def: this.playerDef() * 0.85, exp: 0, stones: 0 },
        displayName: foeName,
        desc: fillEraText(rec, h.foe?.desc || ''),
        nonLethal: true,
        win: {
          text: `${foeName}倒下了。${title}这件事，从此按你的意思往下走。`,
          effects: { expPct: 0.25, lawExp: 80 * t.scale, reputation: 100 * t.scale },
        },
        lose: {
          text: `你没能拿下${foeName}，带着伤退了回来。这件事还是闹大了，只是收场的不是你。`,
          effects: { demon: 5 },
        },
        draw: {
          text: `你和${foeName}斗到两败俱伤，各自退走。事情算是压住了，谁也没占到便宜。`,
          effects: { lawExp: 40 * t.scale },
        },
      }, { lines: [pushLine].filter(Boolean) });
    }
    const lines = [pushLine].filter(Boolean);
    const wayLabel = fillEraText(rec, h.ways[tag].label);
    let text = '';
    if (tag === '协作稳态') {
      c.stones -= t.payCost;
      s.stats.goldSpent = (s.stats.goldSpent || 0) + t.payCost;
      lines.push(`灵石 -${t.payCost.toLocaleString()}`);
      lines.push(...advanceMonths(s, 6, this.rng));
      lines.push(...applyEffects(s, { reputation: 120 * t.scale, lawExp: 60 * t.scale, demon: -5 }, this.effectCtx()));
      text = `你拿出 ${t.payCost.toLocaleString()} 灵石，去「${wayLabel}」。前前后后忙了半年，事情总算平了下来。没有人专门谢你，可这件事没有闹大。`;
    } else if (tag === '垄断繁盛') {
      lines.push(...advanceMonths(s, 6, this.rng));
      lines.push(...applyEffects(s, { stones: t.gainStones, demon: 6, reputation: 40 * t.scale }, this.effectCtx()));
      text = `你选了「${wayLabel}」。事情办得很快，酬劳也给得爽快。只是吃了亏的那些人，从此记住了你的名字。`;
    } else if (tag === '对外开拓') {
      lines.push(...advanceMonths(s, 120, this.rng));
      lines.push(...applyEffects(s, { items: [{ id: 'dimai_lingjing', qty: 2 }], expPct: 0.3, lifespan: 30 }, this.effectCtx()));
      text = `为了「${wayLabel}」，你在外域走了十年。回来的时候，行囊里多了两枚在外域地脉里采到的灵晶。`;
    }
    s.scene = { id: 'hub', result: { text: `【${title}】${text}`, lines, returnTo: null } };
    this.afterAction();
    this.emit();
  }

  /** v9.11：传书相邀的那件大事（按场景里记的 key 找）。 */
  histInviteEvent() {
    const key = this.state.scene?.key;
    if (!key) return null;
    for (const ev of this.registry.values()) if (ev.history?.key === key) return ev;
    return null;
  }

  /** 赴约要花多少个月、去不去得成（不能去时给原因，能去但有风险时给提醒）。 */
  histInvitePlan(ev) {
    const s = this.state;
    const c = s.char;
    const h = ev.history;
    const y = worldYear(s);
    const rid = inviteRegion(ev);
    const region = REGION_BY_ID[rid];
    const here = c.regionId === rid;
    const travel = here ? 0 : (region ? this.travelMonthsTo(region) : 0);
    const months = Math.min(Math.max(travel, (h.window[0] - y) * 12), Math.max(0, (h.window[1] - y) * 12));
    const remain = (c.lifespan || 0) - (c.age || 0);
    let block = '';
    if (!region) block = '去不了那里';
    else if ((c.realm || 0) < (region.minRealm || 0)) block = `需达${REALMS[region.minRealm]?.name}境方可前往`;
    else if (!here && travelBlocked(s)) block = '封闭自守期间不能远行';
    else if (months + 60 > remain) block = `余寿只剩约 ${Math.max(0, Math.floor(remain / 12))} 年，等不到那一天`;
    else if (calamityOn(s) && s.calamity?.at && s.calamity.at < (c.age || 0) + months) block = `大劫约 ${Math.max(0, Math.ceil((s.calamity.at - c.age) / 12))} 年后就到，赶过去等不到就要在路上迎劫`;
    const warn = (c.demon || 0) >= 90 ? '心魔已近失控，路上几十年没人照应，去之前最好先压一压。' : '';
    return { region, rid, here, months, block, warn, remainYears: Math.max(0, Math.floor(remain / 12)) };
  }

  buildHistInviteNode() {
    const s = this.state;
    const c = s.char;
    const ev = this.histInviteEvent();
    const back = { id: 'inv_back', label: '回主界', hint: '', action: 'histInvite', params: { go: 'no' } };
    if (!ev || !inviteStillOpen(s, ev)) return { id: 'histInvite', title: '飞剑传书', text: '信上说的那件事已经过去了。', choices: [back] };
    const h = ev.history;
    const y = worldYear(s);
    const plan = this.histInvitePlan(ev);
    const { region, here } = plan;
    const waitMonths = plan.months;
    const span = waitMonths >= 12 ? `约 ${Math.round(waitMonths / 12)} 年` : waitMonths > 0 ? `${waitMonths} 个月` : '眼下就去';
    const lawShown = Math.round(inviteReward(s).lawExp * lawTideMult(s));
    const r = inviteReward(s);
    const lvl = hongchenLevel(s);
    const n = inviteState(s).count || 0;
    const nextTier = HONGCHEN_TIERS.find((t) => n < t);
    const lines = [
      `${inviteSender(ev)}飞剑传书，请你去一趟${inviteWhere(ev)}。`,
      h.window[0] > y ? `${h.window[0] - y} 年后，那里要出一件事：「${ev.title}」。` : `那里眼下正出一件事：「${ev.title}」。`,
      h.baseline ? `信里说，照眼下的势头，多半会是这样：${h.baseline}` : '',
      `${here ? (waitMonths > 0 ? `人就在当地，等${span}就能亲历其事。` : '人就在当地，眼下就赶得上。') : `连赶路带等候，约需${span.replace(/^约 /, '')}，到场就能亲历其事。`}路上和等候的这些年修为不长。你这样的人肯来，当地人记得住；你自己在人间走一趟，对法则也有所得。`,
      `眼下余寿约 ${plan.remainYears.toLocaleString()} 年。${plan.warn}`,
      n > 0
        ? `已赴约 ${n} 回${lvl ? `，红尘历练 ${lvl} 层（法则感悟 +${lvl * 10}%）` : ''}${nextTier ? `；满 ${nextTier} 回${lvl ? '再进一层' : '炼成红尘历练一层'}` : ''}。`
        : `还没赴过约；赴约满 ${HONGCHEN_TIERS[0]} 回可炼成红尘历练一层（法则感悟 +10%）。`,
    ].filter(Boolean);
    return {
      id: 'histInvite',
      title: `飞剑传书 · ${ev.title}`,
      text: lines.join('\n\n'),
      choices: [
        { id: 'inv_go', label: `赴约 · ${region?.name || '当地'}`, hint: `${span} · 到场即得法则感悟约 +${lawShown}、声望 +${r.reputation}，心魔 -3`, action: 'histInvite', params: { go: 'yes' }, effect: plan.block ? '' : 'primary', disabled: Boolean(plan.block), reason: plan.block },
        { id: 'inv_no', label: '回信婉拒', hint: '不去，这件事照常发生，以后也不再为它来信', action: 'histInvite', params: { go: 'no' } },
        { id: 'inv_mute', label: '这一百年不必再来信', hint: `这封也不去，一百年内不再收这类来信（平时每 ${INVITE_GAP} 年左右一封）`, action: 'histInvite', params: { go: 'mute' } },
      ],
    };
  }

  act_histInvite(ch = {}) {
    const s = this.state;
    const c = s.char;
    if (s.scene.id !== 'histInvite') return { error: '眼下没有来信' };
    const ev = this.histInviteEvent();
    const inv = inviteState(s);
    const go = ch.params?.go || 'no';
    if (!ev || !inviteStillOpen(s, ev) || go !== 'yes') {
      if (ev?.history?.key && !inv.declined.includes(ev.history.key)) inv.declined = [...inv.declined, ev.history.key].slice(-200);
      if (go === 'mute') inv.muteUntil = worldYear(s) + 100;
      s.scene = { id: 'hub', result: null };
      this.afterAction();
      this.emit();
      return;
    }
    const h = ev.history;
    const plan = this.histInvitePlan(ev);
    if (plan.block) return { error: plan.block };
    const { region, months } = plan;
    const lines = months > 0 ? [...advanceMonths(s, months, this.rng)] : [];
    if (isDead(s) || (c.demon || 0) >= 100) { this.afterAction(); this.emit(); return; }
    c.regionId = region.id;
    c.location = region.name;
    c.stayRegionMonths = 0;
    c.regionProgress = c.regionProgress || {};
    if (c.regionProgress[region.id] == null) c.regionProgress[region.id] = 0;
    lines.push(...this.firstArrivalGifts(region));
    // 传书时没赶上（读档等）就不开场，也不发到场的回报
    if (s.history?.[h.key] || worldYear(s) > h.window[1]) {
      s.scene = { id: 'hub', result: { text: `你赶到${region.name}时，「${ev.title}」已经收场了。`, lines, returnTo: null } };
      this.afterAction();
      this.emit();
      return;
    }
    const before = hongchenLevel(s);
    inv.count = (inv.count || 0) + 1;
    lines.push(...applyEffects(s, inviteReward(s), this.effectCtx()));
    const after = hongchenLevel(s);
    if (after > before) lines.push(`【红尘历练】赴约满 ${inv.count} 回，红尘历练进到第 ${after} 层：法则感悟 +${after * 10}%。`);
    this.pushLog(`${formatWorldYear(worldYear(s), true)}，应${inviteSender(ev)}之邀赴${region.name}，亲历「${ev.title}」。`);
    const preface = beginHistoryEvent(s, ev);
    this.openScene(ev.id);
    const head = `你应${inviteSender(ev)}之邀，${months >= 12 ? `赶路、等候了约 ${Math.round(months / 12)} 年，` : ''}来到${region.name}。\n${lines.join('\n')}`;
    s.scene.preface = preface ? `${head}\n\n${preface}` : head;
    this.afterAction();
    this.emit();
  }

  buildEraEndNode() {
    const s = this.state;
    const c = s.char;
    const rec = currentEraRec(s);
    const no = rec ? rec.no : 1;
    const remainYears = Math.max(0, Math.floor(((c.lifespan || 0) - c.age) / 12));
    let text;
    if (!rec) {
      const f = ERA1_FINALE.find((x) => x.id === s.flags.e1d_end) || ERA1_FINALE.find((x) => x.id === 'era1_xiezuo');
      text = `第一纪元落幕了，以「${f.name}」收场。${f.summary}\n\n天地合拢又分开之后，日子还在往下过。${this.eraForecast(no + 1)}你还剩约 ${remainYears.toLocaleString()} 年寿数。`;
    } else {
      const m = MOTIF_BY_ID[rec.motif];
      const e = eraEndingFor(s, rec, s.seed);
      const minor = rec.minor ? MOTIF_BY_ID[rec.minor] : null;
      text = `${eraName(no)}满一万年。这一纪元在「${m.name}」里走到了尽头，终以「${e.name}」收场：${e.desc}。${minor ? `\n\n这一纪里还有${minor.name}的事，${minor.conflict.replace(/。$/, '')}，也都随着纪元一起翻过去了。` : ''}\n\n${this.eraForecast(no + 1)}你还剩约 ${remainYears.toLocaleString()} 年寿数。`;
    }
    return {
      id: 'eraEnd',
      title: `${eraName(no)}落幕`,
      text,
      choices: [
        { id: 'era_next', label: `活下去，看${eraName(no + 1)}`, hint: '下一纪元的灵气、大势都会变，可能更好修，也可能更难', action: 'eraContinue' },
        { id: 'era_finish', label: '随纪元落幕', hint: '就此结束这一世，记下纪元结局', action: 'eraFinish' },
      ],
    };
  }

  act_eraContinue() {
    const s = this.state;
    if (s.scene.id !== 'eraEnd') return { error: '纪元还没到头' };
    if (!s.eras) s.eras = { list: [] };
    const list = s.eras.list;
    const prevRec = list.length ? list[list.length - 1] : null;
    const no = prevRec ? prevRec.no + 1 : 2;
    let tag;
    if (prevRec) {
      prevRec.ending = eraEndingFor(s, prevRec, s.seed).tag;
      tag = prevRec.ending;
    } else {
      tag = (ERA1_FINALE.find((x) => x.id === s.flags.e1d_end) || {}).tag || '协作稳态';
      s.eras.era1Tag = tag;
    }
    const L0 = lingqiAt((no - 1) * ERA_LEN);
    const rec = rollEra({ seed: s.seed, no, prev: prevRec, tag, recent: list.map((e) => e.motif), L0, prevSummary: this.eraPrevSummary(no) });
    // v9.10：这次更新以后才进入的纪元，才有纪元天时和纪元大事（已经在纪元中途的一世不变）
    if (tidesOn(s)) {
      rec.rulesV = 1;
      rec.haps = 0;
      rec.hapIds = pickHappenings(s.seed, rec, list.flatMap((e) => e.hapIds || []));
    }
    list.push(rec);
    syncEraTimeline(s);
    s.meta.maxEra = Math.max(s.meta.maxEra || 1, no);
    this.pushRumor(`【天下】${eraName(no)}开启。${MOTIF_BY_ID[rec.motif].conflict}。`);
    s.scene = { id: 'eraIntro', result: null };
    this.emit();
  }

  act_eraFinish() {
    const s = this.state;
    const rec = currentEraRec(s);
    if (rec) rec.ending = eraEndingFor(s, rec, s.seed).tag;
    const no = rec ? rec.no : 1;
    return this.finishEnding(this.pickNaturalEnding({ kind: 'era_end', era: no }), { kind: 'era_end', era: no });
  }

  act_openCalamityPrep() {
    if (!this.state.calamity?.type) return { error: '眼下没有劫象' };
    this.state.scene = { id: 'calamityPrep', result: null };
    this.emit();
  }

  buildCalamityPrepNode() {
    const s = this.state;
    const c = s.char;
    const cal = s.calamity;
    if (!cal?.type) return { id: 'calamityPrep', title: '大劫筹备', text: '眼下天清地宁，没有劫象。', choices: [{ id: 'back_cave', label: '返回洞府', hint: '', action: 'openCave' }] };
    const def = GC_TYPES[cal.type];
    const localV = regionVein(s, c.regionId);
    const st = prepStatus(s, localV);
    const threat = calamityThreat(s, localV);
    const cost = fortifyCost(c, s);
    const choices = st.map((p) => {
      const base = { id: `prep_${p.id}`, label: `${p.ok ? '✓ ' : ''}${p.label}`, hint: p.desc };
      if (p.ok) return { ...base, action: 'openCalamityPrep', disabled: true, reason: '已备好' };
      if (p.kind === 'pay') return { ...base, hint: `${p.desc} · ${cost.toLocaleString()} 灵石`, action: 'calamityPrep', params: { id: p.id }, disabled: c.stones < cost, reason: `需 ${cost.toLocaleString()} 灵石` };
      if (p.kind === 'item') return { ...base, hint: `${p.desc}（持有 ${itemCount(s, p.item)} 枚）`, action: 'calamityPrep', params: { id: p.id }, disabled: itemCount(s, p.item) < p.qty, reason: `需地脉灵晶 ${p.qty} 枚（去探索满了的地方采灵脉）` };
      if (p.kind === 'fight') return { ...base, action: 'calamityPrep', params: { id: p.id } };
      let now = '';
      if (p.id === 'arms') now = `眼下：成色「${ARTIFACT_GRADES[c.artifactGrade ?? 1]?.name || '中品'}」· 祭炼 ${c.artifactLevel || 0} 阶，需 ${Math.min(12, (c.realm || 0) + 1)} 阶`;
      else if (p.id === 'veinfull') now = `眼下当地灵脉 ${Math.round(localV)}%`;
      else if (p.id === 'clean') now = `眼下丹毒 ${Math.round(c.danDu || 0)}、心魔 ${Math.round(c.demon || 0)}`;
      return { ...base, hint: now ? `${p.desc} · ${now}` : p.desc, action: 'openCalamityPrep', disabled: true, reason: p.desc };
    });
    choices.push({ id: 'back_cave', label: '返回洞府', hint: '', action: 'openCave' });
    return {
      id: 'calamityPrep',
      title: `大劫预警 · ${def.name}`,
      text: `约 ${yearsUntil(s)} 年后到。${def.omen}\n\n现在劫威 ${Math.round(threat * 100)}%（${threatWord(threat)}）。三项准备各降两成到两成五，做满最低到三成五。到期那一天，不管你在闭关、修炼还是在外游历，它都会找上门。`,
      choices,
    };
  }

  act_calamityPrep(ch = {}) {
    const s = this.state;
    const c = s.char;
    const cal = s.calamity;
    if (!cal?.type) return { error: '眼下没有劫象' };
    const id = ch.params?.id;
    const def = GC_TYPES[cal.type];
    const p = def.preps.find((x) => x.id === id);
    if (!p) return { error: '没有这项准备' };
    if (p.kind === 'pay') {
      const cost = fortifyCost(c, s);
      if (c.stones < cost) return { error: '灵石不够' };
      c.stones -= cost;
      s.stats.goldSpent = (s.stats.goldSpent || 0) + cost;
      cal.done[id] = true;
      const lines = advanceMonths(s, 6, this.rng);
      s.scene.result = { text: '你花了半年，把洞府的禁制一层层重新刻过，又在石门外埋了三道暗阵。', lines: [`消耗 ${cost.toLocaleString()} 灵石`, ...lines], returnTo: 'calamityPrep' };
    } else if (p.kind === 'item') {
      if (itemCount(s, p.item) < p.qty) return { error: '地脉灵晶不够' };
      removeItem(s, p.item, p.qty);
      cal.done[id] = true;
      const lines = advanceMonths(s, 3, this.rng);
      s.scene.result = { text: '你把两枚地脉灵晶埋进洞府四角，用阵纹连成一圈。地底的异响低了下去。', lines, returnTo: 'calamityPrep' };
    } else if (p.kind === 'fight') {
      this.openScene('gc_prep_scout');
      this.emit();
      return;
    } else return { error: '这一项要在外面做' };
    this.afterAction();
    this.emit();
  }

  act_openVeinCare() {
    this.state.scene = { id: 'veinCare', result: null };
    this.emit();
  }

  buildVeinCareNode() {
    const s = this.state;
    const c = s.char;
    const v = regionVein(s, c.regionId);
    const have = itemCount(s, VEIN_ITEM);
    const cost = veinStoneCost(c, s);
    const full = v >= 100;
    return {
      id: 'veinCare',
      title: '养脉注灵',
      text: `${veinLine(s, c.regionId)}\n\n在一个地方闭关久了，灵脉会被吸薄，修得越来越慢；离开以后它会慢慢回来，天地灵气越足回得越快。\n\n地脉灵晶要去探索满了的地方「采灵脉」得来，一枚能补回两成五。手头紧也可以拿灵石硬灌，只是贵。`,
      choices: [
        { id: 'vein_crystal', label: `注入地脉灵晶（持有 ${have} 枚）`, hint: `当地灵脉 +${VEIN_CRYSTAL_GAIN}%，不耗时`, action: 'veinInfuse', params: { mode: 'crystal' }, disabled: full || have < 1, reason: full ? '灵脉已满' : '手头没有地脉灵晶' },
        { id: 'vein_stone', label: `以灵石灌脉（${cost.toLocaleString()} 灵石）`, hint: `当地灵脉 +${VEIN_STONE_GAIN}%，不耗时`, action: 'veinInfuse', params: { mode: 'stone' }, disabled: full || c.stones < cost, reason: full ? '灵脉已满' : `需 ${cost.toLocaleString()} 灵石` },
        { id: 'back_cave', label: '返回洞府', hint: '', action: 'openCave' },
      ],
    };
  }

  act_veinInfuse(ch = {}) {
    const s = this.state;
    const c = s.char;
    if (!veinsOn(s)) return { error: '此生不必养脉' };
    const mode = ch.params?.mode;
    const v = regionVein(s, c.regionId);
    if (v >= 100) return { error: '灵脉已满' };
    let add = 0;
    let used = '';
    if (mode === 'crystal') {
      if (!hasItem(s, VEIN_ITEM)) return { error: '手头没有地脉灵晶' };
      removeItem(s, VEIN_ITEM, 1);
      add = VEIN_CRYSTAL_GAIN;
      used = '一枚地脉灵晶';
    } else if (mode === 'stone') {
      const cost = veinStoneCost(c, s);
      if (c.stones < cost) return { error: '灵石不够' };
      c.stones -= cost;
      s.stats.goldSpent = (s.stats.goldSpent || 0) + cost;
      add = VEIN_STONE_GAIN;
      used = `${cost.toLocaleString()} 灵石`;
    } else return { error: '没有这种法子' };
    setRegionVein(s, c.regionId, v + add);
    s.scene.result = { text: `你化开${used}，顺着阵纹送进地脉。`, lines: [`当地灵脉 ${Math.round(v)}% → ${Math.round(regionVein(s, c.regionId))}%`], returnTo: 'veinCare' };
    this.emit();
  }

  act_openGarden() {
    ensureGarden(this.state);
    this.state.scene = { id: 'garden', result: null };
    this.emit();
  }

  buildGardenNode() {
    const s = this.state;
    const c = s.char;
    const plots = ensureGarden(s);
    const choices = [];
    plots.forEach((p, idx) => {
      if (!p) {
        for (const seed of Object.keys(GARDEN_SEEDS)) {
          const def = GARDEN_SEEDS[seed];
          choices.push({
            id: `plant_${idx}_${seed}`,
            label: `第${idx + 1}块地 · 种下${ITEM_BY_ID[seed]?.name || seed}`,
            hint: `耗一株作种 · ${def.tip}`,
            action: 'gardenPlant',
            params: { idx, seed },
            disabled: !hasItem(s, seed),
            reason: `手头没有${ITEM_BY_ID[seed]?.name || seed}作种`,
          });
        }
      } else {
        const years = Math.floor((c.age - p.at) / 12);
        const y = gardenYield(p.seed, years);
        choices.push({
          id: `harvest_${idx}`,
          label: `第${idx + 1}块地 · ${ITEM_BY_ID[p.seed]?.name || p.seed}已长 ${years} 年 · 采收`,
          hint: y.length ? `现在采：${y.map((x) => `${ITEM_BY_ID[x.id]?.name || x.id}×${x.qty}`).join('、')}` : '还太嫩，现在采就废了',
          action: 'gardenHarvest',
          params: { idx },
        });
      }
    });
    choices.push({ id: 'back_cave', label: '离开药园', hint: '返回洞府', action: 'openCave' });
    return {
      id: 'garden',
      title: '药园',
      text: '洞府后头开出的几垄灵田，聚灵阵的余气养着。灵草种下去不用管，闭关的年月它自己长，长得越久成色越好：百年灵草熬过两百年能长成千年灵草，千年灵草熬到五百年，偶尔还能结出一颗菱湖莲心。聚灵阵每高三阶多一块地。',
      choices,
    };
  }

  act_gardenPlant(ch = {}) {
    const s = this.state;
    const plots = ensureGarden(s);
    const idx = Number(ch.params?.idx);
    const seed = ch.params?.seed;
    if (!GARDEN_SEEDS[seed] || !Number.isInteger(idx) || !(idx >= 0 && idx < plots.length) || plots[idx]) return { error: '这块地种不了' };
    if (!hasItem(s, seed)) return { error: '没有种子' };
    removeItem(s, seed, 1);
    plots[idx] = { seed, at: s.char.age };
    s.scene.result = { text: `你把${ITEM_BY_ID[seed]?.name || seed}埋进第${idx + 1}块地，浇了一瓢灵泉。剩下的交给年月。`, lines: [], returnTo: 'garden' };
    this.emit();
  }

  act_gardenHarvest(ch = {}) {
    const s = this.state;
    const c = s.char;
    const plots = ensureGarden(s);
    const idx = Number(ch.params?.idx);
    const p = plots[idx];
    if (!p) return { error: '这块地是空的' };
    const years = Math.floor((c.age - p.at) / 12);
    const y = gardenYield(p.seed, years, this.rng);
    plots[idx] = null;
    const lines = y.map((x) => addItem(s, x.id, x.qty));
    s.counters.garden_harvest = (s.counters.garden_harvest || 0) + 1;
    s.scene.result = {
      text: y.length ? `第${idx + 1}块地长了 ${years} 年，连根起出，药香扑鼻。` : '你把那株还没长开的苗拔了出来，药气未成，只能丢掉。',
      lines,
      returnTo: 'garden',
    };
    this.emit();
  }

  act_openForge() {
    this.state.scene = { id: 'forge', result: null };
    this.emit();
  }

  buildForgeNode() {
    const s = this.state;
    const c = s.char;
    const lvl = c.artifactLevel || 0;
    const maxArtLvl = c.realm >= 9 ? ARTIFACT_TIERS.length - 1 : 9;
    const cost = this.refineStoneCost();
    const worth = this.availableRefineWorth();
    const needKey = isNewRulesRun(s);
    const keyMat = needKey ? pickRefineKeyMat(s, lvl) : true;
    const capped = lvl >= maxArtLvl;
    const pct = (m) => Math.round(this.refineSuccessChance(lvl, m) * 100);
    const reason = capped ? '已到这一境能祭炼的顶' : worth < cost ? `灵石与灵材不足，需折合 ${cost.toLocaleString()} 灵石` : `缺${refineKeyMatText(lvl)}`;
    const disabled = capped || worth < cost || !keyMat;
    const mk = (method, label, hint) => ({ id: `forge_${method}`, label: `${label}（成 ${pct(method)}%）`, hint, action: 'refine', params: { method }, disabled, reason });
    const gradeNow = c.artifactGrade != null ? ARTIFACT_GRADES[c.artifactGrade]?.name : '中品';
    return {
      id: 'forge',
      title: '炼器房',
      text: `本命法宝【${c.artifactName || ARTIFACT_TIERS[lvl]}】${lvl} 阶 · 成色「${gradeNow}」${c.artifactSpirit ? ' · 器灵已醒' : ''}\n\n${capped ? (c.realm < 9 ? '凡间法宝到九阶就是顶了，证得真仙后才能往上重铸仙器。' : '法宝已到十二阶，再没有可炼的了。') : `祭炼到下一阶要三个月、${cost.toLocaleString()} 灵石${needKey ? `，外加${refineKeyMatText(lvl)}` : ''}。阶数越高越容易失败，失败了材料和灵石都白费。`}\n\n稳着炼成功率高，但成色一般；搏一把成色好${needKey ? '，失败还可能把法宝炼裂、退回一阶' : ''}。升阶时成色最多比原来降一档。成色影响法宝加成，极品祭到六阶以上能唤醒器灵。`,
      choices: [
        mk('safe', '稳炼', '成色多为下品、中品'),
        mk('fine', '精炼', '成色多为中品、上品'),
        mk('gamble', '搏一把', needKey ? '成色多为上品、极品 · 失败三成会炼裂退阶' : '成色多为上品、极品'),
        { id: 'back_cave', label: '离开炼器房', hint: '返回洞府', action: 'openCave' },
      ],
    };
  }

  /* ---------------- 十年一届限量竞价拍卖会 ---------------- */

  ensureAuctionRound() {
    const s = this.state;
    const c = s.char;
    if (s.auctionRound && c.age < s.auctionRound.nextAt) return s.auctionRound;
    const r = c.realm || 0;
    const tieredPool = r <= 1
      ? ['zhuji_dan', 'jiejin_dan', 'xisui_dan', 'dahuan_dan', 'pozhang_dan', 'jiuzhuan_gong', 'faze_canpian']
      : r <= 3
        ? ['jiejin_dan', 'huaying_dan', 'huashen_dan', 'faze_canpian', 'jiuzhuan_gong', 'xisui_dan', 'xukong_jing']
        : ['huaying_dan', 'huashen_dan', 'faze_canpian', 'dao_fruit', 'xukong_jing', 'tiandao_lotus', 'tianjie_dan', 'dujie_shengdan'];
    const picked = [...tieredPool].sort(() => this.rng.next() - 0.5).slice(0, 4);
    const lots = picked.map((id) => {
      const def = ITEM_BY_ID[id];
      const base = def?.price || 1000;
      // 溢价起拍：市价 1.05x–1.35x（不再 2 折倾销！）
      const startPrice = Math.round(base * (1.05 + this.rng.next() * 0.3));
      return { id, startPrice, curPrice: startPrice, sold: false, bids: 0, baited: false };
    });
    const salvageNames = ['蒙尘锈剑柄', '裂纹旧药鼎', '焦黑残玉匣', '无字玄铁牌'];
    const salvagePrice = Math.round(220 * Math.pow(REALMS[r]?.powerMult || 1, 0.55));
    s.auctionRound = {
      nextAt: c.age + 120,
      lots,
      salvage: { name: this.rng.pick(salvageNames), price: salvagePrice, taken: false },
    };
    return s.auctionRound;
  }

  act_auction() {
    const s = this.state;
    advanceMonths(s, 1, this.rng);
    this.ensureAuctionRound();
    s.scene = { id: 'auction', result: null };
    this.afterAction();
    this.emit();
  }

  buildAuctionNode() {
    const s = this.state;
    const c = s.char;
    const round = this.ensureAuctionRound();
    const remainYears = Math.max(1, Math.ceil((round.nextAt - c.age) / 12));
    const choices = [];
    round.lots.forEach((lot, idx) => {
      const def = ITEM_BY_ID[lot.id];
      // 拍卖会真金白银竞价，不适用商行折扣（杜绝出 7,800 压过对手 12,000 的出价穿帮）
      const price = lot.curPrice;
      choices.push({
        id: `bid_${lot.id}`,
        label: lot.sold ? `【已成交】${def?.name || lot.id}` : `出价 · ${def?.name || lot.id}（${price.toLocaleString()} 灵石）`,
        hint: lot.sold ? `本届仅此一件，${remainYears} 年后换新` : `${def?.desc || ''}（已叫价 ${lot.bids} 轮）`,
        action: 'bidItem',
        params: { idx, id: lot.id, price, highValue: (def?.price || 0) >= 4000 },
        disabled: lot.sold || c.stones < price,
        reason: lot.sold ? '已售罄' : `灵石不足（需 ${price.toLocaleString()}）`,
      });
      // 网文经典桥段：二楼包厢恶意抬价时，可故意再抬猛火后突然撒手，坑冤大头溢价接盘！
      if (!lot.sold && lot.bids >= 1 && !lot.baited) {
        choices.push({
          id: `bait_${lot.id}`,
          label: `阴二楼一手 · 故意哄抬「${def?.name || lot.id}」再突然撤手`,
          hint: '悟性/魅力博弈 · 坑得二楼天价接盘、当众出丑（每品限一次）',
          action: 'auctionBait',
          params: { idx },
          effect: 'primary',
        });
      }
    });
    // 每届限量一件：无人识货的流拍蒙尘残物，慧眼捡漏
    if (round.salvage) {
      const sv = round.salvage;
      const keen = isGoldenFingerActive(s, 'gf_karma_mirror') || s.flags?.['金手指_因果融魂'] || c.originId === 'merchant' || c.originId === 'artifact_spirit';
      choices.push({
        id: 'auction_salvage',
        label: sv.taken ? `【已拍走】流拍残件 · ${sv.name}` : `捡漏流拍残件 · ${sv.name}（${sv.price.toLocaleString()} 灵石）`,
        hint: sv.taken ? `本届残件已无，${remainYears} 年后再来` : `满场无人问津的旧物 · 神识/气运鉴定${keen ? '（你的慧眼极占优势）' : ''}`,
        action: 'auctionSalvage',
        disabled: sv.taken || c.stones < sv.price,
        reason: sv.taken ? '已拍走' : `需 ${sv.price.toLocaleString()} 灵石`,
      });
    }
    choices.push({ id: 'leave_auction', label: '离开拍卖', hint: '', action: 'openCity' });
    return {
      id: 'auction',
      title: `通远商会 · 拍卖（${remainYears} 年后换下一批）`,
      text: `商会十年一次的大拍，二楼天字包厢坐满各方门阀与宗门执事。每件奇珍仅此一份——既可凭财力竞拍，遇上包厢恶意抬价也可设局坑杀，顺道还能在流拍残件里碰碰慧眼。\n\n当前身家：${c.stones.toLocaleString()} 灵石`,
      choices,
    };
  }

  act_auctionBait(ch = {}) {
    const s = this.state;
    const c = s.char;
    const round = this.ensureAuctionRound();
    const lot = round.lots[ch.params?.idx];
    if (!lot || lot.sold || lot.bids < 1 || lot.baited) return { error: '此时无法设局坑拍' };
    lot.baited = true;
    const name = ITEM_BY_ID[lot.id]?.name || lot.id;
    const p = clamp(0.56 + (c.attrs.悟性 || 10) * 0.008 + (c.attrs.魅力 || 5) * 0.006 + ((isGoldenFingerActive(s, 'gf_karma_mirror') || s.flags?.['金手指_因果融魂']) ? 0.16 : 0), 0.4, 0.93);
    if (this.rng.chance(p)) {
      const skyPrice = Math.round(lot.curPrice * 1.45);
      lot.curPrice = skyPrice;
      lot.sold = true;
      c.reputation += 45 + c.realm * 10;
      s.counters.auction_bait_wins = (s.counters.auction_bait_wins || 0) + 1;
      const gotDaoxin = s.counters.auction_bait_wins <= 4;
      if (gotDaoxin) { c.attrs.道心 += 1; recomputeDerived(c); }
      s.counters.faceslap_wins = (s.counters.faceslap_wins || 0) + 1;
      s.counters.lowkey_wins = (s.counters.lowkey_wins || 0) + 1;
      this.pushRumor(`【拍场笑谈】「${c.name}」在通远商会故意抬价后撒手，坑得二楼天字包厢以 ${skyPrice.toLocaleString()} 灵石冤大头价接盘「${name}」！`);
      s.scene.result = {
        text: `你故意面露急切，连举两次牌将「${name}」推高三成。二楼天字包厢那名嚣张阔少果然彻底上头，冷笑着拍案砸出 ${skyPrice.toLocaleString()} 灵石的高价死压你一头。\n\n下一瞬，你笑着把号牌往桌上一扣，高声抱拳：「兄台家底丰厚，在下甘拜下风，让了！」\n\n金槌应声落地。全场沉默一息，随即哄堂大笑！二楼包厢里猛地传来一声「咔嚓」——紫檀扶手被那冤大头当场捏碎。`,
        lines: [`【拍场坑杀】零花费坑得二楼天价接盘：声望 +${45 + c.realm * 10}${gotDaoxin ? '，道心 +1' : ''}`],
        fx: 'breakthrough',
        returnTo: 'auction',
      };
    } else {
      c.reputation -= 15;
      const forfeit = Math.min(c.stones, Math.round(lot.curPrice * 0.1));
      if (forfeit > 0) {
        c.stones -= forfeit;
        s.stats.goldSpent = (s.stats.goldSpent || 0) + forfeit;
      }
      s.scene.result = {
        text: `你故意挑眉加价试探，二楼包厢里那位老江湖却眼光毒辣，哈哈一笑直接收回号牌：「既然道友如此钟爱，那便让给道友了。」\n\n你只得当众摆手悔拍，被商会按规矩没收保证金，场中响起几声低笑，颜面微损。`,
        lines: [`二楼看穿了你的试探，设局未成，声望 -15${forfeit > 0 ? `，没收悔拍保证金 ${forfeit.toLocaleString()} 灵石` : ''}。`],
        returnTo: 'auction',
      };
    }
    this.afterAction();
    this.emit();
  }

  act_auctionSalvage() {
    const s = this.state;
    const c = s.char;
    const round = this.ensureAuctionRound();
    const sv = round.salvage;
    if (!sv || sv.taken) return { error: '本届流拍残件已被拍走' };
    if (c.stones < sv.price) return { error: `灵石不足（需 ${sv.price.toLocaleString()}）` };
    c.stones -= sv.price;
    s.stats.goldSpent = (s.stats.goldSpent || 0) + sv.price;
    sv.taken = true;
    const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
    const bonus = ((isGoldenFingerActive(s, 'gf_karma_mirror') || s.flags?.['金手指_因果融魂']) ? 0.25 : 0)
      + (c.originId === 'merchant' || c.originId === 'artifact_spirit' ? 0.16 : 0)
      + (isGoldenFingerActive(s, 'gf_sword_elder') ? 0.12 : 0);
    const p = clamp(0.36 + (c.attrs.神识 || 10) * 0.008 + (c.attrs.气运 || 5) * 0.007 + bonus, 0.28, 0.9);
    if (this.rng.chance(p)) {
      const SALVAGE_EXCLUDE = new Set(['tiandao_lotus', 'dujie_shengdan']);
      const rawPool = region.veinYield?.items?.length ? region.veinYield.items : ['pozhang_dan', 'dahuan_dan'];
      const filtered = rawPool.filter((id) => !SALVAGE_EXCLUDE.has(id));
      const rarePool = filtered.length ? filtered : ['faze_canpian', 'pozhang_dan'];
      const gotId = this.rng.pick(rarePool);
      const gotName = ITEM_BY_ID[gotId]?.name || gotId;
      addItem(s, gotId, 1);
      recomputeDerived(c);
      const gotExp = gainExp(s, Math.round(monthlyExp(s) * 1.4));
      const lawLines = gainLawExp(s, 18 + c.realm * 5);
      c.reputation += 40 + c.realm * 8;
      this.pushRumor(`【慧眼捡漏】「${c.name}」在通远商会以 ${sv.price.toLocaleString()} 灵石买下流拍的「${sv.name}」，当场震出「${gotName}」，全场悔青肠子！`);
      const gfNote = goldenFingerVoice(s, 'salvage', this.rng);
      s.scene.result = {
        text: `台上拍卖师刚要撤下这件无人出价的「${sv.name}」，你平静举牌买断。周围几个世家子弟低声嗤笑你捡破烂。\n\n你指尖灌注灵力朝锈壳轻轻一叩——灰皮寸寸剥落，一道清亮宝光冲天而起，竟藏着一件完好无损的「${gotName}」与一缕古修残韵！满场哄笑戛然而止，连二楼包厢都齐刷刷探出头来。${gfNote ? `\n\n${gfNote}` : ''}`,
        lines: [`【拍场捡漏】耗 ${sv.price.toLocaleString()} 灵石，开出「${gotName}」×1${gotExp > 0 ? `，修为 +${gotExp.toLocaleString()}` : ''}，声望 +${40 + c.realm * 8}`, ...lawLines],
        fx: 'breakthrough',
        returnTo: 'auction',
      };
    } else {
      s.counters.salvage_fail_sense = (s.counters.salvage_fail_sense || 0) + 1;
      const gotSense = s.counters.salvage_fail_sense <= 4;
      if (gotSense) { c.attrs.神识 += 1; recomputeDerived(c); }
      s.scene.result = {
        text: `你拍下这件「${sv.name}」带回雅座细细拆解，里头果真只是块耗尽灵气的寻常旧铁。虽亏了 ${sv.price.toLocaleString()} 灵石，${gotSense ? '倒也磨砺了一分鉴物神识。' : '下次且再留神。'}`,
        lines: [`捡漏走眼（-${sv.price.toLocaleString()} 灵石）${gotSense ? '，神识 +1' : ''}`],
        returnTo: 'auction',
      };
    }
    this.afterAction();
    this.emit();
  }

  act_bidItem(ch) {
    const s = this.state;
    const c = s.char;
    const round = this.ensureAuctionRound();
    const lot = round.lots[ch.params?.idx];
    if (!lot || lot.sold) return { error: '此拍品已成交' };
    const price = ch.params.price;
    if (c.stones < price) return { error: `灵石不足（需 ${price.toLocaleString()} 灵石）` };

    // 真实 NPC 竞价抬价（前两轮有概率被二楼老怪加价竞争）
    const rivalChance = lot.bids === 0 ? 0.45 : lot.bids === 1 ? 0.22 : 0;
    const mirrorSuppress = isGoldenFingerActive(s, 'gf_karma_mirror') ? 0.5 : 1;
    if (this.rng.chance(rivalChance * mirrorSuppress)) {
      lot.bids++;
      lot.curPrice = Math.round(lot.curPrice * (1.14 + this.rng.next() * 0.1));
      s.scene.result = {
        text: `你刚举起号牌，二楼天字包厢便传出一声冷笑，直接将「${ITEM_BY_ID[lot.id]?.name}」抬价至 ${lot.curPrice.toLocaleString()} 灵石。是否继续跟拍？`,
        lines: [`对手加价竞争，当前叫价升至 ${lot.curPrice.toLocaleString()} 灵石`],
        returnTo: 'auction',
      };
      this.emit();
      return;
    }

    c.stones -= price;
    s.stats.goldSpent = (s.stats.goldSpent || 0) + price;
    lot.sold = true;
    addItem(s, lot.id, 1);
    recomputeDerived(c);
    const name = ITEM_BY_ID[lot.id]?.name || lot.id;
    this.pushRumor(`【通远商会】「${c.name}」以 ${price.toLocaleString()} 灵石拍得「${name}」。`);
    if (ch.params.highValue && (c.realm || 0) <= 5 && (s.flags.auctionAmbushCd || 0) <= c.age && this.rng.chance(0.28)) {
      s.flags.auctionAmbushCd = c.age + 120;
      s.scene.result = {
        text: `你一锤定音拍下【${name}】，满场哗然。刚出侧门，暗巷里已盯上来三道不善的气机。`,
        lines: [`拍得 ${name}（-${price.toLocaleString()} 灵石）`, '【财不露白】遭遇暗中尾随。'],
        goto: 'wg_auction_ambush',
        fx: 'alchemy',
      };
    } else {
      s.scene.result = {
        text: `「${price.toLocaleString()} 灵石，成交！」金槌落下，侍女捧着封禁玉盒送入包厢。你收好【${name}】，借密道悄然脱身。`,
        lines: [`拍得限量奇珍 ${name}（-${price.toLocaleString()} 灵石）`],
        fx: 'alchemy',
        returnTo: 'auction',
      };
    }
    this.afterAction();
    this.emit();
  }

  pushRumor(text) {
    const s = this.state;
    if (!s || !text) return;
    s.rumors = s.rumors || [];
    s.rumorAt = s.char?.age ?? null;
    const base = text.replace(/ ×\d+$/, '');
    const idx = s.rumors.findIndex((r) => r.replace(/ ×\d+$/, '') === base);
    if (idx >= 0) {
      const m = s.rumors[idx].match(/ ×(\d+)$/);
      const count = (m ? Number(m[1]) : 1) + 1;
      s.rumors.splice(idx, 1);
      s.rumors.unshift(`${base} ×${count}`);
    } else {
      s.rumors.unshift(base);
    }
    if (s.rumors.length > 16) s.rumors.pop();
  }

  act_sectTask(ch = {}) {
    const s = this.state;
    const sect = SECT_BY_ID[s.char.sectId];
    const rankIdx = s.char.sectRank || 0;
    const lines = advanceMonths(s, 3, this.rng);
    const base = 35 + rankIdx * 45 + s.char.realm * 30;
    const contribution = base + this.rng.int(0, Math.round(base * 0.6));
    const pm = REALMS[s.char.realm]?.powerMult || 1;
    const stones = Math.round((45 + rankIdx * 28) * Math.pow(pm, 0.55));
    const exp = Math.round(monthlyExp(s) * 0.9);
    s.char.contribution += contribution;
    s.char.stones += stones;
    const got = gainExp(s, exp);
    const highRank = (s.char.sectRank || 0) >= 4 || (s.char.realm || 0) >= 6;
    const flavorPool = highRank
      ? (sect?.taskFlavorHigh?.length ? sect.taskFlavorHigh : ELDER_TASK_FALLBACK)
      : (sect?.taskFlavor?.length ? sect.taskFlavor : ['巡山杂务']);
    const flavor = this.rng.pick(flavorPool);
    lines.push(`${flavor}。贡献 +${contribution}，灵石 +${stones}，修为 +${got.toLocaleString()}。`);
    if (this.rng.chance(0.12)) s.counters.slack = (s.counters.slack || 0) + 1;
    if (this.rng.chance(0.22)) {
      startFaceSlapEncounter(this, { context: 'sect', returnTo: ch.params?.returnTo || 'sectHall', note: lines });
      this.afterAction();
      this.emit();
      return;
    }
    const ev = pickEvent(s, this.rng, this, 'sect');
    if (ev && this.rng.chance(0.38)) {
      this.openEvent(ev);
      this.afterAction();
      this.emit();
      return;
    }
    s.scene.result = {
      text: '日常差事虽然平淡，日积月累也是功劳。',
      lines,
      returnTo: ch.params?.returnTo || null,
    };
    this.afterAction();
    this.emit();
  }

  act_comprehend(ch = {}) {
    const s = this.state;
    const c = s.char;
    const lines = advanceMonths(s, 6, this.rng);
    s.counters.night_cultivate = (s.counters.night_cultivate || 0) + 2;
    // 静坐所得只到「本境所能领会」为止（30 + 境界×18，支持真仙/金仙/太乙突破道心门槛），再往上只涨法则感悟
    const attrCap = 30 + c.realm * 18;
    let gain = 1 + (this.rng.chance(0.32) ? 1 : 0) + (isGoldenFingerActive(s, 'gf_sword_elder') ? 1 : 0);
    gain = Math.max(0, Math.min(gain, attrCap - c.attrs.悟性));
    const dao = Math.max(0, Math.min(2, attrCap - c.attrs.道心));
    c.attrs.悟性 += gain;
    c.attrs.道心 += dao;
    c.demon = Math.max(0, c.demon - 2);
    const lawAmt = 18 + Math.round(Math.min(c.attrs.悟性, 200) * 0.5) + c.realm * 8;
    const curLawId = defaultLawFor(c);
    const lawLines = gainLawExp(s, lawAmt);
    if (isGoldenFingerActive(s, 'gf_panel')) {
      lawLines.push(...gainTechProficiency(s, 2));
    }
    if ((c.laws?.[curLawId] || 0) >= LAW_STAGES.length - 1 && fullLawCount(c) < LAWS.length) {
      lawLines.push(`提示：「${LAW_BY_ID[curLawId]?.name || curLawId}」法则已臻圆满，可到洞府「切换参悟法则」专攻下一道大道！`);
    }
    lines.push(gain || dao ? `参悟半年，悟性 +${gain}，道心 +${dao}，心魔 -2。` : '参悟半年，心境已到此境所能及，只在法则上有所进益。心魔 -2。', ...lawLines);
    const bonusDao = dao > 0 && this.rng.chance(0.25) ? Math.max(0, Math.min(2, attrCap - c.attrs.道心)) : 0;
    if (bonusDao > 0) {
      lines.push(`灵光一闪，你豁然贯通一道滞涩多年的道纹（道心额外 +${bonusDao}）。`);
      c.attrs.道心 += bonusDao;
    }
    // v9.3/v9.4.1 重大顿悟机制（真仙极境不再触发；低灵气卡大境瓶颈时含保底机制，含末法低境也可顿悟破局）
    let gotEpiphany = false;
    if (!s.buffs?.majorEpiphany && c.realm < REALMS.length - 1) {
      const lp = breakthroughLingqiPlan(s);
      if (c.realm >= 2 || !lp.naturalEnough) {
        const bnNeedDaoxin = REALMS[c.realm]?.bottleneck?.minDaoxin || 0;
        const daoxinReady = (c.attrs.道心 || 0) >= bnNeedDaoxin;
        const blockedByQi = canBreakthrough(c) && daoxinReady && !lp.naturalEnough && !lp.canBypassLingqi;
        if (daoxinReady) s.counters.epiphany_pity = (s.counters.epiphany_pity || 0) + (blockedByQi ? 1 : 0.4);
        const baseChance = 0.05 + Math.min(0.12, c.attrs.悟性 * 0.0014 + c.attrs.道心 * 0.0009);
        const chance = blockedByQi ? Math.min(1, baseChance + (s.counters.epiphany_pity || 0) * 0.09) : baseChance;
        if (daoxinReady && this.rng.chance(chance)) {
          const titles = ['太虚明心', '观天悟道', '一念通玄', '枯坐见真', '心灯破暗'];
          const title = this.rng.pick(titles);
          s.buffs.majorEpiphany = { title, year: worldYear(s) };
          s.counters.epiphany_pity = 0;
          gotEpiphany = true;
          lines.push(`【重大顿悟 · ${title}】神念一瞬贯通天地玄机！下次冲击大境可无视当世灵气不足强行叩关，且破境成算 +12%！`);
          this.pushRumor(`【悟道风闻】「${c.name}」静室枯坐忽生「${title}」重大顿悟，周身道韵自成小天地！`);
        }
      }
    }
    recomputeDerived(c);
    // 这一境的内省奇遇已经轮过一遍的，之后少见得多
    if (!gotEpiphany && this.rng.chance(0.24 * innerEventRate(s))) {
      const innerEv = pickEvent(s, this.rng, this, 'inner');
      if (innerEv) {
        this.openEvent(innerEv);
        this.afterAction();
        this.emit();
        return;
      }
    }
    s.scene.result = {
      text: gotEpiphany
        ? `静室炉香将烬的一瞬，你心中多年滞涩豁然冰消——脑海似有一道清越道音轰然炸开，天地灵机的流转脉络尽数映入神识！\n\n【重大顿悟 · ${s.buffs.majorEpiphany.title}】已成！纵使如今天地灵气稀薄，你亦可凭此一念大道强行引灵叩关！`
        : '你于静室中闭目内观，将平生所学与天地法则逐一印证，识海渐生清光。',
      lines,
      fx: gotEpiphany ? 'breakthrough' : null,
      returnTo: ch.params?.returnTo || null,
    };
    this.afterAction();
    this.emit();
  }

  act_comprehendDeep(ch = {}) {
    const s = this.state;
    const c = s.char;
    if ((c.realm || 0) < 4) return { error: '化神境以上方可开启十载深度悟道' };
    if (techAlignmentConflict(c).conflict) return { error: '正邪功法相冲，请先在功法界面调整' };
    noteDeed(s, 'deep');
    if ((c.lifespan - c.age) <= 180) return { error: '余寿不足十五年，不宜十载深度悟道' };

    const attrCap = 30 + c.realm * 18;
    let totalWuxing = 0;
    let totalDaoxin = 0;
    let totalLawAmt = 0;
    let gotEpiphany = false;
    const notes = [];
    for (let i = 0; i < 20; i++) {
      const tick = advanceMonths(s, 6, this.rng);
      for (const n of tick) {
        if ((n.includes('灵气') || n.includes('心魔')) && notes.length < 3) notes.push(n);
      }
      if (isDead(s) || (c.demon || 0) >= 100) {
        this.afterAction();
        this.emit();
        return;
      }
      let gain = 1 + (this.rng.chance(0.32) ? 1 : 0) + (isGoldenFingerActive(s, 'gf_sword_elder') ? 1 : 0);
      gain = Math.max(0, Math.min(gain, attrCap - c.attrs.悟性));
      const dao = Math.max(0, Math.min(2, attrCap - c.attrs.道心));
      c.attrs.悟性 += gain;
      c.attrs.道心 += dao;
      totalWuxing += gain;
      totalDaoxin += dao;
      if (dao > 0 && this.rng.chance(0.25)) {
        const bDao = Math.max(0, Math.min(2, attrCap - c.attrs.道心));
        c.attrs.道心 += bDao;
        totalDaoxin += bDao;
      }
      c.demon = Math.max(0, c.demon - 1.5);
      totalLawAmt += 18 + Math.round(Math.min(c.attrs.悟性, 200) * 0.5) + c.realm * 8;
      if (!s.buffs?.majorEpiphany && c.realm < REALMS.length - 1) {
        const lp = breakthroughLingqiPlan(s);
        const bnNeedDaoxin = REALMS[c.realm]?.bottleneck?.minDaoxin || 0;
        const daoxinReady = (c.attrs.道心 || 0) >= bnNeedDaoxin;
        const blockedByQi = canBreakthrough(c) && daoxinReady && !lp.naturalEnough && !lp.canBypassLingqi;
        if (daoxinReady) s.counters.epiphany_pity = (s.counters.epiphany_pity || 0) + (blockedByQi ? 1 : 0.4);
        const baseChance = 0.05 + Math.min(0.12, c.attrs.悟性 * 0.0014 + c.attrs.道心 * 0.0009);
        const chance = blockedByQi ? Math.min(1, baseChance + (s.counters.epiphany_pity || 0) * 0.09) : baseChance;
        if (daoxinReady && this.rng.chance(chance)) {
          const title = this.rng.pick(['太虚明心', '观天悟道', '一念通玄', '枯坐见真', '心灯破暗']);
          s.buffs.majorEpiphany = { title, year: worldYear(s) };
          s.counters.epiphany_pity = 0;
          gotEpiphany = true;
        }
      }
    }
    c.demon = Math.round(Math.max(0, c.demon));
    s.counters.night_cultivate = (s.counters.night_cultivate || 0) + 40;
    const lawLines = gainLawExp(s, totalLawAmt);
    const profLines = isGoldenFingerActive(s, 'gf_panel') ? gainTechProficiency(s, 18) : [];
    recomputeDerived(c);
    const statMsg = (totalWuxing || totalDaoxin)
      ? `十载深度悟道：悟性 +${totalWuxing}，道心 +${totalDaoxin}，心魔涤荡一空。`
      : '十载深度悟道：悟性道心已臻本境极境，全数心神尽化入天地法则！';
    const outLines = [statMsg, ...lawLines, ...profLines.slice(0, 2), ...notes];
    if (gotEpiphany && s.buffs?.majorEpiphany) {
      outLines.push(`【重大顿悟 · ${s.buffs.majorEpiphany.title}】下次冲击大境无视灵气不足，且成算 +12%！`);
    }
    s.scene.result = {
      text: gotEpiphany
        ? `静室十年寒暑不觉，万千道纹在你周身织成星图。第十载春雷乍响之际，你霍然睁眼，【重大顿悟 · ${s.buffs.majorEpiphany.title}】自然天成！`
        : '你在静室枯坐十载，将十道天地法则与自身大道反复推演印证，识海澄澈如万顷琉璃。',
      lines: outLines,
      fx: 'breakthrough',
      returnTo: ch.params?.returnTo || 'cave',
    };
    const calamity = this.maybeGreatCalamity(10, 'deep');
    if (calamity) {
      s.scene.result.goto = calamity;
      s.scene.result.lines.unshift('【大劫临头】十载将尽，变故骤起——');
      s.scene.result.fx = null;
    }
    this.afterAction();
    this.emit();
  }

  act_panelConvert(ch = {}) {
    const s = this.state;
    const c = s.char;
    if (!isGoldenFingerActive(s, 'gf_panel')) return { error: '未开启修仙面板机缘' };
    const asc = isGoldenFingerAscended(s, 'gf_panel');
    const pName = asc ? '问道玉碟' : '修仙面板';
    const isMaxRealm = c.realm >= REALMS.length - 1;
    const expCost = isMaxRealm ? 0 : Math.max(80, Math.round(needExp(c) * 0.25));
    const stoneCost = isMaxRealm ? 500000 : 0;
    if (isMaxRealm && c.stones < stoneCost) return { error: '需 500,000 灵石方可推演加点' };
    if (!isMaxRealm && c.exp < expCost) return { error: `当前修为不足 ${expCost.toLocaleString()} 点` };
    if (isMaxRealm) {
      c.stones -= stoneCost;
      s.stats.goldSpent = (s.stats.goldSpent || 0) + stoneCost;
    } else {
      c.exp = Math.max(0, c.exp - expCost);
    }
    const keys = ['悟性', '根骨', '神识', '道心', '气运'];
    keys.sort((a, b) => (c.attrs[a] || 0) - (c.attrs[b] || 0));
    const targetAttr = keys[0] || '道心';
    const addAttr = asc ? 3 : 2;
    c.attrs[targetAttr] = (c.attrs[targetAttr] || 0) + addAttr;
    const lawLines = gainLawExp(s, asc ? 130 : 90);
    const profLines = gainTechProficiency(s, 8);
    recomputeDerived(c);
    s.scene.result = {
      text: `你心念微动，在识海【${pName}】上将积蓄的${isMaxRealm ? '灵机源质' : '精纯修为'}定向灌入短板根基——道躯微震间，${targetAttr}与主修法则同步跃升！`,
      lines: [
        `【${pName} · 定向加点】消耗${isMaxRealm ? ' 500,000 灵石' : `修为 ${expCost.toLocaleString()} 点`}，${targetAttr} +${addAttr}`,
        ...lawLines,
        ...profLines.slice(0, 1),
      ],
      fx: 'breakthrough',
      returnTo: ch.params?.returnTo || 'cave',
    };
    this.afterAction();
    this.emit();
  }

  act_settle(ch = {}) {
    const s = this.state;
    noteDeed(s, 'settle');
    const demon0 = Math.round(s.char.demon || 0);
    const inj0 = s.char.injuries || 0;
    const lines = advanceMonths(s, 3, this.rng);
    const d = this.rng.int(5, 11);
    s.char.demon = Math.max(0, s.char.demon - d);
    s.char.injuries = Math.max(0, s.char.injuries - 1);
    s.counters.settle = (s.counters.settle || 0) + 1;
    const demon1 = Math.round(s.char.demon || 0);
    lines.push(`焚香调息三月，心魔 ${demon0} → ${demon1}${inj0 > 0 ? `，内伤 ${inj0} → ${s.char.injuries} 处` : ''}。`);
    s.scene.result = {
      text: '你熄去灵火，于静室中独坐听松。识海翻涌的杂念如潮退去，道心重归清朗。',
      lines,
      fx: 'heal',
      returnTo: ch.params?.returnTo || null,
    };
    this.afterAction();
    this.emit();
  }

  act_market() {
    const s = this.state;
    s.scene = { id: 'market', result: null };
    advanceMonths(s, 1, this.rng);
    this.afterAction();
    this.emit();
  }

  buildFateLines() {
    const s = this.state;
    const c = s.char;
    const qEntries = [];
    for (let r = 1; r < REALMS.length; r++) {
      const qid = r === 1 ? (c.daoBaseQuality || c.realmQualities?.[1]) : r === 2 ? (c.goldenCoreQuality || c.realmQualities?.[2]) : c.realmQualities?.[r];
      const qDef = getRealmQualityDef(r, qid);
      if (qDef) qEntries.push(`${REALM_QUALITY_LABELS[r]}【${qDef.name}】`);
    }
    const qualSummary = qEntries.length ? `${qEntries.join(' · ')}（总倍率 ×${qualityMultiplier(c).toFixed(2)}）` : '尚未筑基定品';
    const lawList = Object.entries(c.laws || {})
      .filter(([, lvl]) => lvl > 0)
      .map(([id, lvl]) => `${LAW_BY_ID[id]?.name || id}(${LAW_STAGES[lvl]})`)
      .join('、') || '尚未入门';
    const active = activeTechniques(c);
    return [
      `战力评估：攻 ${this.playerAtk().toLocaleString()} · 术 ${this.playerSpellAtk().toLocaleString()} · 防 ${this.playerDef().toLocaleString()}`,
      `各境品阶：${qualSummary}`,
      `在用功法：${active.length}/${maxTechSlots(c.realm)} 部`,
      `法则领悟：${lawList}`,
      `此生记录：抉择 ${s.stats.actions} 次 · 奇遇 ${s.stats.events} 次 · 斩敌 ${s.stats.kills} · 花费灵石 ${(s.stats.goldSpent || 0).toLocaleString()}`,
      `坊间遇事：胜 ${s.counters.faceslap_wins || 0} 次（扮猪吃虎 ${s.counters.lowkey_wins || 0} · 威压震场 ${s.counters.flex_wins || 0} · 连收拾靠山 ${s.counters.elder_slaps || 0} · 清算旧怨 ${s.counters.revenge_wins || 0}）`,
      `坊间盛会：赌石 ${s.counters.fair_stone_wins || 0} 胜 · 丹器 ${s.counters.fair_craft_wins || 0} 胜 · 茶会 ${s.counters.fair_salon_wins || 0} 胜 · 待报旧怨 ${(s.grudges || []).filter((g) => g.status === 'owe').length} 笔`,
      `已解锁结局：${s.meta.unlockedEndings.length} / ${ENDINGS.length} · 成就：${Object.keys(s.meta.achievements).length} / ${ACHIEVEMENTS.length}`,
    ];
  }

  buildFateNode() {
    const lines = this.buildFateLines();
    return {
      id: 'fateView',
      title: '此生履历 · 道途总览',
      text: `你静坐回望此生：道基、功法、法则、功业与因果，历历在目。\n\n${lines.map((l) => `· ${l}`).join('\n')}`,
      choices: [
        { id: 'back_hub', label: '返回主界', hint: '', action: 'backHub' },
      ],
      subhub: true,
    };
  }

  act_fate() {
    const s = this.state;
    if (s.flags.finished || s.scene.id === 'ending') {
      s.scene.result = {
        text: '你静坐回望此生：道基、功法、法则、功业与因果，历历在目。',
        lines: this.buildFateLines(),
        returnTo: 'ending',
      };
      this.emit();
      return;
    }
    s.scene = { id: 'fateView', result: null };
    this.emit();
  }

  act_foundSect() {
    const s = this.state;
    const c = s.char;
    if (s.flags.开宗立派) return;
    if (c.sectId && (c.sectRank || 0) < 5) return { error: '须先离开原门户，或升到最高职阶，才能自立门户' };
    if (c.stones < 10000) return { error: '自立门户需 10,000 灵石' };
    c.stones -= 10000;
    s.stats.goldSpent = (s.stats.goldSpent || 0) + 10000;
    s.flags.开宗立派 = true;
    s.flags.道号 = true;
    c.sectId = 'player_sect';
    c.playerSectName = `${c.name}道宗`;
    c.playerSectLevel = 1;
    c.playerSectDisciples = Math.max(c.playerSectDisciples || 0, s.counters.disciples || 0);
    c.sectRank = 5;
    s.sectBoard = null;
    if (!c.titles.includes('开山祖师')) c.titles.push('开山祖师');
    c.reputation += 200;
    recomputeDerived(c);
    this.pushRumor(`【开宗立派】「${c.name}」自立「${c.playerSectName}」，八方修士前来观礼。`);
    s.scene.result = {
      text: `你在灵峰绝顶立下山门石碑，亲手题刻「${c.playerSectName}」。自此你成为一宗开山祖师，可扩建山门、招收门徒、收取岁贡。`,
      lines: [`正式建立「${c.playerSectName}」`, '获得称号「开山祖师」，声望 +200'],
      fx: 'breakthrough',
      returnTo: 'sectHall',
    };
    this.afterAction();
    this.emit();
  }

  act_sectRecruit() {
    const s = this.state;
    if (s.char.sectId) return;
    advanceMonths(s, 1, this.rng);
    s.scene = { id: 'recruit', result: null };
    this.afterAction();
    this.emit();
  }

  entryRankForRealm(realm) {
    // 至多礼聘至长老（rank 4），最高职阶太上长老（rank 5）须凭本门功劳与考核实打实晋升
    if (realm >= 4) return 4;
    if (realm === 3) return 3;
    if (realm === 2) return 2;
    if (realm === 1) return 1;
    return 0;
  }

  act_joinSect(ch) {
    const s = this.state;
    const c = s.char;
    if (!ch || !ch.sectId) return;
    if (c.sectBlacklist?.[ch.sectId]) return { error: '你曾叛离此宗，已被永除名籍' };
    if (c.sectLeaveUntil && c.age < c.sectLeaveUntil) {
      const leftM = Math.max(1, c.sectLeaveUntil - c.age);
      return {
        error: c.sectLeaveReason === 'sanxiu'
          ? `辞别散修未满一年，还需 ${leftM} 个月才能另投门户`
          : `叛离原门户未满五年，还需 ${Math.ceil(leftM / 12)} 年才能再投身`,
      };
    }
    const sect = SECT_BY_ID[ch.sectId];
    if (!sect) return;
    if (c.sectId) return { error: '你已有门户在身' };
    if (sect.requireExpr) {
      try { if (!compileCondition(sect.requireExpr)(contextOf(s, this))) return { error: sect.requirement || '不合入门条件' }; } catch { /* 条件错误由校验脚本报告 */ }
    }
    if (sect.align === '正' && c.karma <= -150) return { error: '你恶行太多，正道门户不收' };
    const startRank = this.entryRankForRealm(c.realm);
    c.sectId = sect.id;
    c.sectRank = startRank;
    c.contribution = 0;
    s.sectBoard = null;
    s.counters.sects_joined = (s.counters.sects_joined || 0) + 1;
    s.meta.sectsJoined = Array.from(new Set([...(s.meta.sectsJoined || []), sect.id]));
    s.flags[`入宗:${sect.id}`] = true;
    // 审计修复：入门效果每一世每个门户只给一次（防止辞别重入叠属性）
    const firstJoin = !s.flags[`入门礼:${sect.id}`];
    s.flags[`入门礼:${sect.id}`] = true;
    const lines = firstJoin ? applyEffects(s, { ...(sect.joinEffects || {}), attrs: { ...(sect.joinEffects?.attrs || {}) } }, this.effectCtx()) : [];
    const rankName = sectRankName(sect.id, startRank, c.gender);
    lines.push(startRank > 0
      ? `【破格录用】以你${realmLabel(c)}的修为，直接录为「${sect.name} · ${rankName}」。`
      : `你成了${sect.name}的${rankName}，可随时到主界「门户」接差事、学功法、换物资。`);
    s.scene.result = {
      text: startRank > 0
        ? `${sect.name}的首领亲自接见，授你「${rankName}」之职。`
        : `${sect.entry}\n\n考核通过。你成了${sect.name}的${rankName}。`,
      lines,
      goto: null,
      returnTo: 'sectHall',
    };
    this.afterAction();
    this.emit();
  }

  /* ---------------- 境界 / 瓶颈 / 天劫 ---------------- */

  buildBreakthroughNode() {
    const s = this.state;
    const c = s.char;
    const p = breakthroughChance(s);
    const major = isRealmMaxLayer(c);
    const bn = bottleneckStatus(s);
    const needItemId = bn.bottleneck?.needItem || null;
    const needItemName = needItemId ? (ITEM_BY_ID[needItemId]?.name || needItemId) : null;
    const hasSpecPill = needItemId && hasItem(s, needItemId);
    const hasGenPill = hasItem(s, 'pozhang_dan') || (c.realm === 0 && hasItem(s, 'zhuji_dan'));
    const pillLabel = hasSpecPill ? `服${needItemName}冲关` : '服丹冲关';
    const pillHint = hasSpecPill
      ? `消耗${needItemName}，成功率更高，根基也更好`
      : (needItemName ? `要有「${needItemName}」或破障丹` : '消耗破障丹或筑基丹，成功率更高');

    const rawPenalty = major ? (c.realm >= 3 ? 0.24 : c.realm >= 1 ? 0.22 : 0.14) : 0;
    const rawP = clamp(p - rawPenalty, 0.05, 0.96);
    const conflict = techAlignmentConflict(c);
    const lp = bn.lingqiPlan;
    let defyBanner = '';
    if (major && bn.forcedBy && lp) {
      if (bn.forcedBy === 'epiphany') {
        defyBanner = `【重大顿悟 · 逆天叩关】当世天地灵气尚${lingqiWord(lp.worldLingqi)}，但你正怀「${s.buffs?.majorEpiphany?.title || '太虚明心'}」顿悟，神念直契太虚，可无视灵气掣肘强行冲关（成算额外 +12%，天劫威压微增 8%，底蕴评定 +${c.realm + 1 <= 2 ? 14 : 16} 分）！`;
      } else if (bn.forcedBy === 'array') {
        defyBanner = `【聚灵大阵 · 强聚百里灵机】当世天地灵气尚${lingqiWord(lp.worldLingqi)}，但你凭 ${lp.caveLvl} 阶洞府聚灵阵${lp.sectBonus ? '与宗门护山大阵' : ''}${lp.regionBonus >= 4 ? '兼借地脉福地' : ''}强行抽聚百里灵气，勉强撑起破境灵机（天劫反噬威压增近两成，功成必震动五域）！`;
      } else if (bn.forcedBy === 'law') {
        defyBanner = `【法则登极 · 以道引灵】当世天地灵气尚${lingqiWord(lp.worldLingqi)}，但你的天地法则已至「${LAW_STAGES[maxLawLevel(c)]}」，可凭一己大道撕开灵气壁垒强行冲关（天劫反噬威压增近两成）！`;
      }
    }
    // v9.5 全十二大境界品阶预览（含金仙/太乙/大罗）：清晰区分专丹与通用破障丹预估
    let qualityPreview = '';
    if (major && c.realm + 1 < REALMS.length) {
      const targetR = c.realm + 1;
      const rawEval = evaluateRealmQuality(s, targetR, 0);
      const specEval = evaluateRealmQuality(s, targetR, 28);
      const genPillName = (c.realm === 0 && hasItem(s, 'zhuji_dan')) ? '筑基丹' : '破障丹';
      const genBonus = (c.realm === 0 && hasItem(s, 'zhuji_dan')) ? 18 : 16;
      const genEval = hasGenPill ? evaluateRealmQuality(s, targetR, genBonus) : null;
      if (rawEval) {
        const tierChain = rawEval.table.map((q) => q.name).join(' → ');
        let withPillPart = '';
        if (hasSpecPill && specEval) {
          withPillPart = `；服「${needItemName}」冲关预计成【${specEval.quality.name}】（底蕴 ${specEval.score} 分）`;
        } else if (hasGenPill && genEval && !bn.bottleneck?.requireNeedItem) {
          withPillPart = `；服「${genPillName}」预计成【${genEval.quality.name}】（${genEval.score} 分）${specEval ? `，备齐「${needItemName || '破境专丹'}」可达【${specEval.quality.name}】（${specEval.score} 分）` : ''}`;
        } else if (specEval) {
          withPillPart = `；若备齐「${needItemName || '破境专丹'}」预计可达【${specEval.quality.name}】（${specEval.score} 分）`;
        }
        const refEval = hasSpecPill ? specEval : ((hasGenPill && !bn.bottleneck?.requireNeedItem) ? genEval : rawEval);
        const gapTip = refEval.gapToTop > 0
          ? `\n距最高品阶「${refEval.topQuality.name}」（需 ${refEval.topQuality.minScore} 分）尚差 ${refEval.gapToTop} 分：可继续打磨道心/根骨/悟性/神识、清除心魔伤势、祭炼法宝、升级洞府或参悟法则后再叩关！`
          : `\n你的底蕴已达此境极巅，有望冲击至高品阶【${refEval.topQuality.name}】！`;
        const tribWarn = REALMS[targetR]?.tribulation ? '\n（此境必降天劫：渡劫每失稳一重，品阶将跌落一等；气血扛不住就会身死，血不够时可选「放弃渡劫」保命）' : '';
        const chanceTip = rawEval.topNeed ? `\n【天道契机】${rawEval.topNeed}。${targetR === 1 ? '只有天道筑基此生才能冲击真仙。' : '只有九纹天道结丹此生才能冲击金仙以上。'}` : '';
        qualityPreview = `【品阶预估 · ${rawEval.label}】${tierChain}\n当前底蕴 ${rawEval.score} 分：直接冲关预计成【${rawEval.quality.name}】${withPillPart}${gapTip}${chanceTip}${tribWarn}`;
      }
    }
    const mustUseSpecPill = Boolean(major && bn.bottleneck?.requireNeedItem && needItemId);
    const lines = [
      `你盘坐蒲团，敛息凝神。${realmLabel(c)}的壁垒就在眼前。`,
      // v9.12：渡劫推演放在前面，小屏不用往下翻很久
      major && bn.ok ? this.tribulationOutlookText() : '',
      major && bn.bottleneck ? `【大境瓶颈】${bn.bottleneck.trialDesc}` : '此次仅需破开小境隔膜，顺势进阶。',
      qualityPreview,
      defyBanner,
      conflict.conflict ? '正邪功法同修，破境更难且拉低品阶评定。建议先到洞府「功法」里调整。' : '',
      major && bn.missing.length
        ? `【尚未达标】${bn.missing.join('；')}`
        : mustUseSpecPill
          ? `此仙境叩关必须消耗「${needItemName}」护道，服丹后必可引动${REALMS[c.realm + 1]?.name}仙劫（须渡过仙劫方证新境）。`
          : `不服丹，成功率约 ${Math.round(rawP * 100)}%${rawPenalty > 0 && needItemName ? `（无「${needItemName}」护持，凶险倍增）` : ''}。`,
      s.buffs?.adBreakBless ? '【天机护道已启】本次大境叩关成算 +15%、品阶底蕴 +10 分、首两重天劫雷威 -15%。' : '',
      s.buffs?.postReviveBless ? '【劫后余生庇佑】紫气余韵未散，本次冲关成算 +15%、天劫全重雷威 -12%。' : '',
    ].filter(Boolean);

    const choices = [];
    if (mustUseSpecPill) {
      choices.push({
        label: `服${needItemName}叩关`,
        hint: bn.ok ? `消耗${needItemName}，直引${REALMS[c.realm + 1]?.name}仙劫（必入天劫，无丹损空耗风险）` : bn.missing[0],
        action: 'breakWithPill',
        disabled: !bn.ok || !hasSpecPill,
        reason: !bn.ok ? bn.missing[0] : `需 ${needItemName}`,
        effect: 'primary',
      });
    } else {
      choices.push(
        {
          label: '直接冲关',
          hint: bn.ok ? `成功率 ${Math.round(rawP * 100)}%${major && REALMS[c.realm + 1]?.tribulation ? ' · 成了还要渡天劫，渡不过会死' : ''}` : bn.missing[0],
          action: 'breakAttempt',
          params: { p: rawP },
          disabled: !bn.ok,
          reason: bn.missing[0] || '',
          effect: 'primary',
        },
        {
          label: pillLabel,
          hint: pillHint,
          action: 'breakWithPill',
          disabled: !bn.ok || (!hasSpecPill && !hasGenPill),
          reason: !bn.ok ? bn.missing[0] : `需 ${needItemName || '破障丹'}`,
        },
      );
    }
    const blessUsed = s.counters?.ad_break_bless || 0;
    if (major && bn.ok && this.isAdReady() && !s.buffs?.adBreakBless && blessUsed < AD_BREAK_BLESS_MAX_PER_RUN) {
      choices.push({
        id: 'ad_break_bless',
        label: `天机护道 · 看视频稳固叩关（余 ${AD_BREAK_BLESS_MAX_PER_RUN - blessUsed} 次）`,
        hint: '本次叩关成算 +15% · 品阶底蕴 +10 分 · 首两重劫雷 -15%（不绕过硬门槛，不看亦可直接冲关）',
        action: 'adBreakBless',
      });
    }
    choices.push({ label: '暂不冲关', hint: '回主界', action: 'backHub' });

    return {
      id: 'breakthrough',
      title: major ? `大境叩关 · 冲击${REALMS[c.realm + 1]?.name || '下一境'}` : '小境叩关',
      text: lines.join('\n\n'),
      choices,
    };
  }

  act_breakAttempt(ch) {
    const s = this.state;
    const c = s.char;
    if (!canBreakthrough(c)) return { error: '当前修为未满，尚不可冲关' };
    const bn = bottleneckStatus(s);
    if (!bn.ok) return { error: bn.missing[0] || '瓶颈未解，无法冲关' };
    const major = isRealmMaxLayer(c);
    if (major && bn.bottleneck?.requireNeedItem) {
      const needName = ITEM_BY_ID[bn.bottleneck.needItem]?.name || bn.bottleneck.needItem;
      return { error: `此仙境叩关必须服「${needName}」护道，不可徒手硬冲` };
    }
    const rawPenalty = major ? (c.realm >= 3 ? 0.24 : c.realm >= 1 ? 0.22 : 0.14) : 0;
    const computedP = clamp(breakthroughChance(s) - rawPenalty, 0.05, 0.96);
    const p = ch?.params?.p != null ? clamp(Number(ch.params.p), 0.05, 0.96) : computedP;
    return this.resolveBreakthrough(p, '', 0);
  }

  act_breakWithPill() {
    const s = this.state;
    const c = s.char;
    if (!canBreakthrough(c)) return { error: '当前修为未满，尚不可冲关' };
    const bn = bottleneckStatus(s);
    if (!bn.ok) return { error: bn.missing[0] || '瓶颈未解，无法冲关' };
    const needItemId = bn.bottleneck?.needItem || null;
    let bonus = 0;
    let qualityBonus = 0;
    let usedName = '';
    let usedPillId = null;
    if (needItemId && hasItem(s, needItemId)) {
      removeItem(s, needItemId, 1);
      bonus = 0.28;
      qualityBonus = 28;
      usedName = ITEM_BY_ID[needItemId]?.name || needItemId;
      usedPillId = needItemId;
    } else if (bn.bottleneck?.requireNeedItem) {
      return { error: `此仙境叩关必须消耗「${ITEM_BY_ID[needItemId]?.name || needItemId}」` };
    } else if (hasItem(s, 'pozhang_dan')) {
      removeItem(s, 'pozhang_dan', 1);
      bonus = 0.22;
      qualityBonus = 16;
      usedName = '破障丹';
      usedPillId = 'pozhang_dan';
    } else if (c.realm === 0 && hasItem(s, 'zhuji_dan')) {
      removeItem(s, 'zhuji_dan', 1);
      bonus = 0.2;
      qualityBonus = 18;
      usedName = '筑基丹';
      usedPillId = 'zhuji_dan';
    } else {
      return { error: `储物袋中没有可用的破境丹药（需${needItemId ? (ITEM_BY_ID[needItemId]?.name || needItemId) : '破障丹'}）` };
    }
    if (isGoldenFingerActive(s, 'gf_bottle')) {
      bonus += 0.08;
      qualityBonus += 8;
    }
    s.stats.pills = (s.stats.pills || 0) + 1;
    s.buffs.breakBonus = (s.buffs.breakBonus || 0) + bonus * 100;
    const finalChance = bn.bottleneck?.requireNeedItem ? 1 : breakthroughChance(s);
    return this.resolveBreakthrough(finalChance, `你吞下${usedName}，磅礴药力化作洪流直冲瓶颈。`, qualityBonus, usedPillId);
  }

  grantMajorRealmRewards(targetRealm) {
    const s = this.state;
    const c = s.char;
    const notes = [];
    if (isGoldenFingerActive(s, 'gf_panel') && !s.flags[`面板破境:${targetRealm}`]) {
      s.flags[`面板破境:${targetRealm}`] = true;
      const wuGain = isGoldenFingerAscended(s, 'gf_panel') ? 4 : 2;
      c.attrs.悟性 += wuGain;
      notes.push(`【${isGoldenFingerAscended(s, 'gf_panel') ? '问道玉碟' : '修仙面板'}】大境界突破，悟性 +${wuGain}。`);
    }
    if (c.rootId === 'xingchen' && !s.flags[`星辰大境:${targetRealm}`]) {
      s.flags[`星辰大境:${targetRealm}`] = true;
      const pick = this.rng.pick(['悟性', '根骨', '神识', '道心']);
      c.attrs[pick] += 2;
      notes.push(`星辰窍穴共鸣：${pick} +2`);
    }
    if (s.flags['前世秘藏'] && !s.flags[`秘藏已领:${targetRealm}`]) {
      s.flags[`秘藏已领:${targetRealm}`] = true;
      const legacy = Math.round(1500 * Math.pow(REALMS[targetRealm]?.powerMult || 1, 0.5));
      c.stones += legacy;
      notes.push(`【轮回余财】破境后想起埋财之处，灵石 +${legacy.toLocaleString()}`);
    }
    return notes;
  }

  resolveBreakthrough(p, prefix = '', qualityBonus = 0, consumedPillId = null) {
    const s = this.state;
    const c = s.char;
    const wasMajor = isRealmMaxLayer(c);
    const bnBefore = wasMajor ? bottleneckStatus(s) : null;
    const preQualityEval = wasMajor && c.realm + 1 < REALMS.length ? evaluateRealmQuality(s, c.realm + 1, qualityBonus) : null;
    const consumedEpiphany = wasMajor && s.buffs?.majorEpiphany ? { ...s.buffs.majorEpiphany } : null;
    const consumedAdBless = Boolean(wasMajor && s.buffs?.adBreakBless);
    const consumedPostRevive = Boolean(wasMajor && s.buffs?.postReviveBless);
    const ok = this.rng.chance(p);
    s.buffs.breakBonus = 0;
    if (ok) {
      // 审计修复：仅在成功叩关时消耗「重大顿悟」与护道祝福，失败时予以保留免得心血白费
      if (consumedEpiphany) s.buffs.majorEpiphany = null;
      if (consumedAdBless) s.buffs.adBreakBless = false;
      if (consumedPostRevive) s.buffs.postReviveBless = false;
      s.stats.breakthroughs++;
      s.counters.streak_break = (s.counters.streak_break || 0) + 1;
      s.counters.streak_fail = 0;
      c.layer++;
      c.exp = 0;
      const inMofaNow = lingqiAt(worldYear(s)) <= 10;
      if (c.layer >= REALMS[c.realm].layers) {
        c.realm++;
        c.layer = 0;
        // v9.8.1：刚破大境给二十年喘息，不让新晋结丹的第一次闭关就撞上大劫
        s.flags.__calamityGraceAge = Math.max(Number(s.flags.__calamityGraceAge) || 0, (c.age || 0) + 20 * 12);
        const extraMajor = [];
        const hasTrib = Boolean(REALMS[c.realm]?.tribulation);
        if (inMofaNow && !hasTrib) s.counters.mofa_breakthroughs = (s.counters.mofa_breakthroughs || 0) + 1;
        const defyPlan = (bnBefore?.forcedBy && bnBefore.lingqiPlan)
          ? {
            mode: bnBefore.forcedBy,
            worldLingqi: bnBefore.lingqiPlan.worldLingqi,
            bypassLabel: bnBefore.lingqiPlan.bypassLabel,
          }
          : null;
        // 审计修复（P0-2）：有天劫的大境须待渡劫成功后再发逆天破境奖励与五域风闻，并按境界幂等去重
        if (defyPlan && !hasTrib && !s.flags[`逆天破境:${c.realm}`]) {
          s.flags[`逆天破境:${c.realm}`] = true;
          s.counters.defy_lingqi_breaks = (s.counters.defy_lingqi_breaks || 0) + 1;
          c.reputation += 80;
          c.attrs.道心 += 3;
          extraMajor.push(`【逆天破境】当世天地灵气尚${lingqiWord(defyPlan.worldLingqi)}，你竟凭${defyPlan.bypassLabel}强行打破天地灵机桎梏！（声望 +80，道心 +3）`);
          this.pushRumor(`【五域惊变 · 逆天${REALMS[c.realm].name}】当世灵气尚${lingqiWord(defyPlan.worldLingqi)}，世人皆言高境无望，「${c.name}」竟凭${defyPlan.bypassLabel}强破【${REALMS[c.realm].name}】！连隐世古洞中的旧纪元遗老皆睁眼侧目！`);
        }
        if (!hasTrib) {
          extraMajor.push(...this.grantMajorRealmRewards(c.realm));
        }
        if (s.buffs?.jipinPill?.[c.realm]) { const jp = { ...s.buffs.jipinPill }; delete jp[c.realm]; s.buffs.jipinPill = jp; }
        let chosenDaoBase = null;
        let chosenGoldCore = null;
        let pendingQuality = null;
        c.realmQualities = c.realmQualities || {};
        if (preQualityEval && !c.realmQualities[c.realm]) {
          if (hasTrib) {
            // 审计修复（P0-5）：有天劫的大境品质须渡过天劫方成，且渡劫失稳会跌落品阶！
            pendingQuality = preQualityEval;
            if (c.realm === 2) chosenGoldCore = preQualityEval.quality;
          } else {
            const chosen = preQualityEval.quality;
            c.realmQualities[c.realm] = chosen.id;
            if (c.realm === 1) {
              c.daoBaseQuality = chosen.id;
              chosenDaoBase = chosen;
            }
            extraMajor.push(`【${preQualityEval.label}】底蕴 ${preQualityEval.score} 分，成「${chosen.name}」（战力倍率 ×${chosen.mult.toFixed(2)}）。${chosen.desc}`);
            const ceil = foundationCeilingText(s, c.realm, chosen.id);
            if (ceil) extraMajor.push(`【根基前途】${ceil}`);
            if (preQualityEval.topBlocked) extraMajor.push(`【差一点】底蕴已够最高品阶，但缺天道契机：${preQualityEval.topBlocked}`);
          }
        }
        recomputeDerived(c);
        c.hp = c.maxHp;
        c.mp = c.maxMp;
        if (hasTrib) {
          return this.startTribulation([prefix, ...extraMajor].filter(Boolean).join('\n'), {
            pendingGoldCore: chosenGoldCore,
            pendingQuality,
            forcedDefy: defyPlan?.mode || null,
            defyPlan,
            consumedEpiphany,
            consumedPillId,
            wasMofaBreak: inMofaNow,
            adBreakBless: consumedAdBless,
            postReviveBless: consumedPostRevive,
          });
        }
        const curQDef = getRealmQualityDef(c.realm, c.realmQualities?.[c.realm]);
        const spec = breakthroughSpectacle(s, { daoBase: chosenDaoBase, goldCore: chosenGoldCore, realmQuality: curQDef });
        if (spec.rumor) this.pushRumor(spec.rumor);
        const gfVoice = goldenFingerVoice(s, 'breakthrough', this.rng);
        s.scene = {
          id: 'hub',
          result: {
            text: `${prefix ? `${prefix}\n\n` : ''}${spec.text}\n\n可同时修的功法增至 ${maxTechSlots(c.realm)} 部。${gfVoice ? `\n\n${gfVoice}` : ''}`,
            lines: [`大境突破：${realmLabel(c)}`, ...extraMajor],
            fx: 'breakthrough',
          },
        };
        this.pushLog(`突破大境·${REALMS[c.realm].name}`);
        this.afterAction();
        this.emit();
        return;
      }
      recomputeDerived(c);
      if (inMofaNow) s.counters.mofa_breakthroughs = (s.counters.mofa_breakthroughs || 0) + 1;
      const extraLines = [`突破成功：${realmLabel(c)}（攻 ${this.playerAtk().toLocaleString()}）`];
      if (c.rootId === 'xingchen') {
        const pick = this.rng.pick(['悟性', '根骨', '神识', '道心']);
        c.attrs[pick] += 2;
        recomputeDerived(c);
        extraLines.push(`星辰窍穴共鸣：${pick} +2`);
      }
      const gfMinor = this.rng.chance(0.45) ? goldenFingerVoice(s, 'breakthrough', this.rng) : null;
      s.scene.result = {
        text: `${prefix ? `${prefix}\n\n` : ''}壁垒轰然碎裂，灵气如春潮倒灌丹田。你睁开双目，天地气机较先前更清澈一分。${gfMinor ? `\n\n${gfMinor}` : ''}`,
        lines: extraLines,
        fx: 'breakthrough',
      };
    } else {
      s.stats.failures++;
      s.counters.streak_fail = (s.counters.streak_fail || 0) + 1;
      s.counters.streak_break = 0;
      const lossRate = wasMajor ? 0.4 : 0.35;
      const hpLossRate = wasMajor ? 0.28 : 0.2;
      const loss = Math.round(c.exp * lossRate);
      c.exp = Math.max(0, c.exp - loss);
      c.hp = Math.max(1, c.hp - Math.round(c.maxHp * hpLossRate));
      const rawDemonGain = wasMajor ? this.rng.int(5, 12) : this.rng.int(3, 8);
      const demonGain = c.gender === '女' ? Math.max(1, Math.round(rawDemonGain * 0.88)) : rawDemonGain;
      c.demon = clamp(c.demon + demonGain, 0, 100);
      if (wasMajor) c.injuries = (c.injuries || 0) + 1;
      s.scene.result = {
        text: `${prefix ? `${prefix}\n\n` : ''}壁垒纹丝不动，反震之力令你喉头一甜。修为溃散 ${loss.toLocaleString()}，心魔趁隙滋长${wasMajor ? '，经脉亦受了内伤' : ''}。\n\n留得青山在，先稳固道心、备好破境专丹再叩关。`,
        lines: [`突破失败：修为 -${Math.round(lossRate * 100)}%，气血受损，心魔 +${demonGain}${wasMajor ? '，内伤 +1' : ''}`],
        fx: 'combat_hit',
      };
    }
    this.afterAction();
    this.emit();
  }

  startTribulation(prefix = '', opts = {}) {
    const s = this.state;
    const c = s.char;
    s.scene = { id: 'tribulation', result: null };
    // v9.5：天劫随境界加重（结丹/元婴三重，化神~合体四重，大乘~真仙五重，金仙六重不朽金仙劫，太乙七重天人五衰劫，大罗九重大罗无量劫）
    const r = c.realm || 0;
    const total = r >= 12 ? 9 : r === 11 ? 7 : r === 10 ? 6 : 3 + (r >= 4 ? 1 : 0) + (r >= 7 ? 1 : 0);
    // v9.5 护道人判定：在世道侣 / 莫逆挚友（好感≥45且修为不低于你两境以内） / 自创宗门二阶以上护山大阵
    let protector = null;
    for (const def of getAllFriendDefs(s)) {
      const snap = liveNpcSnapshot(s, def.id, { persist: false });
      if (!snap || snap.deceased) continue;
      if (snap.isSpouse && !s.flags?.['道侣已故'] && snap.realm >= Math.max(0, r - 3)) {
        protector = { name: snap.name, kind: '道侣', absorbRate: 0.2 };
        break;
      }
      if (((snap.rel || 0) >= 45 || snap.isSworn) && snap.realm >= Math.max(0, r - 2)) {
        if (!protector || snap.realm > (protector.realm || -1)) {
          protector = { name: snap.name, kind: '挚友', realm: snap.realm, absorbRate: 0.16 };
        }
      }
    }
    if (!protector && c.sectId === 'player_sect' && (c.playerSectLevel || 0) >= 2) {
      protector = { name: `${c.playerSectName || '本宗'}护山大阵`, kind: '宗门大阵', absorbRate: 0.14 };
    }
    // v9.6 仇家乘劫偷袭判定：结丹起若未敛息藏锋且尚有同级未了旧怨，有五成机会在第二重雷落下时暗中搅局
    let ambusher = null;
    const hidden = c.auraStance === 'hide' || isGoldenFingerActive(s, 'gf_stealth');
    if (r >= 2 && !hidden && Array.isArray(s.grudges) && s.grudges.length) {
      const threat = s.grudges.find((g) => g.status === 'owe' && (g.provokerRealm || 0) >= Math.max(1, r - 2));
      if (threat && this.rng.chance(0.50)) {
        ambusher = { name: threat.provokerName || '宿怨仇家', triggered: false, intercepted: false };
      }
    }
    const initLogs = [prefix].filter(Boolean);
    if (protector) {
      initLogs.push(`【护道相守】${protector.kind}「${protector.name}」早已布阵守在劫云百丈之外，愿为你分担约 ${Math.round(protector.absorbRate * 100)}% 天雷之威！`);
    }
    if (opts.adBreakBless) {
      initLogs.push('【天机护道】天机祥云垂落护身，前两重劫雷威压降低 15%！');
    }
    if (opts.postReviveBless) {
      initLogs.push('【劫后余生】紫气余韵犹在，本次天劫全重雷威降低 12%！');
    }
    s.tribulation = {
      stage: 1,
      total,
      logs: initLogs,
      pendingGoldCore: opts.pendingGoldCore || null,
      pendingQuality: opts.pendingQuality || null,
      forcedDefy: opts.forcedDefy || null,
      defyPlan: opts.defyPlan || null,
      consumedEpiphany: opts.consumedEpiphany || null,
      consumedPillId: opts.consumedPillId || null,
      wasMofaBreak: Boolean(opts.wasMofaBreak),
      adBreakBless: Boolean(opts.adBreakBless),
      postReviveBless: Boolean(opts.postReviveBless),
      shieldNextStage: false,
      protector,
      ambusher,
      lifespanLostMonths: 0,
    };
    this.emit();
  }

  buildTribulationNode() {
    const s = this.state;
    const t = s.tribulation || { stage: 1, total: 3, logs: [] };
    const realm = REALMS[s.char.realm];
    const r = s.char.realm || 0;
    const lawResist = clamp(lawBonusSum(s.char, 'tribulationResist') + (petBonuses(s.char).tribResist || 0), 0, 0.35);
    // v9.6 天劫精校：结丹裸渡仍保留一线生机，元婴→大罗裸渡极具威压，稳住心神考验道心/法宝/护道人/天劫丹/紫霄护道
    const jPen = jieshuMods(s.char.jieshu || 0).breakPenalty / 100;
    const shieldBoost = t.shieldNextStage ? 0.25 : 0;
    const p = clamp(0.68 - r * 0.028 + Math.min(s.char.attrs.道心, 240) * 0.0012 + lawResist * 0.7 - s.char.demon * 0.0038 - jPen + shieldBoost, 0.18, 0.94);
    const est = (mode) => `稳住约掉气血 ${this.tribulationHit(t.stage, t.total, mode).toLocaleString()}，没稳住约掉 ${this.tribulationHit(t.stage, t.total, mode, true).toLocaleString()}`;
    const tribName = tribulationNameFor(r);
    const cnNum = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'][t.total] || t.total;
    const choices = [
      { label: '用肉身硬扛', hint: `稳住心神的把握 ${Math.round(p * 100)}% · ${est('body')}`, action: 'tribulationStage', params: { p, mode: 'body' } },
      { label: '用本命法宝挡', hint: `耗二成半灵力 · 稳住心神的把握 ${Math.round(Math.min(0.95, p + 0.06) * 100)}% · ${est('artifact')}`, action: 'tribulationStage', params: { p: Math.min(0.95, p + 0.06), mode: 'artifact' }, require: 'char.mp >= char.maxMp * 0.25', requireHint: '灵力不足二成半，难以御使法宝' },
      { label: '服天劫丹', hint: `消耗天劫丹 · 稳住心神的把握 ${Math.round(Math.min(0.98, p + 0.3) * 100)}% · ${est('pill')}`, action: 'tribulationStage', params: { p: Math.min(0.98, p + 0.3), mode: 'pill' }, require: 'has("tianjie_dan")', requireHint: '没有天劫丹' },
    ];
    // v9.13 劫雷敕箓：舍身纳雷，扛过得一枚雷印
    if (isGoldenFingerActive(s, 'gf_leiji') && (Number(s.flags.leiYin) || 0) < 6) {
      const pa = Math.max(0.12, p - 0.1);
      choices.push({ label: `纳雷入箓（雷印 ${Number(s.flags.leiYin) || 0}/6）`, hint: `本段雷劫重三成 · 稳住心神的把握 ${Math.round(pa * 100)}% · 扛过得一枚雷印 · ${est('absorb')}`, action: 'tribulationStage', params: { p: pa, mode: 'absorb' } });
    }
    if ((s.buffs?.shield || 0) > 0) {
      const hasHighShield = r < 3 || (s.buffs?.immortalShield || 0) > 0;
      const sBoost = hasHighShield ? 0.14 : 0.05;
      const sCap = hasHighShield ? 0.96 : 0.92;
      const sProb = Math.min(sCap, p + sBoost);
      choices.push({
        label: hasHighShield ? `启护道仙符抵劫（余 ${s.buffs.shield} 层）` : `启凡品护体符抵劫（余 ${s.buffs.shield} 层）`,
        hint: `耗 1 层护体符${hasHighShield ? '' : ' · 高阶天劫下凡符大幅衰减'} · 稳住把握 ${Math.round(sProb * 100)}% · ${est('shield')}`,
        action: 'tribulationStage',
        params: { p: sProb, mode: 'shield' },
      });
    }
    if (s.char.hp < s.char.maxHp * 0.6 && !hasItem(s, 'tianjie_dan') && !s.flags?.adTribShieldUsed && this.isAdReady()) {
      choices.push({
        id: 'ad_trib_shield',
        label: '紫霄护道 · 看视频稳血续劫',
        hint: '立刻回血 45% + 回蓝 35%，本重稳住把握 +25%、雷威 -30%（每世限 1 次）',
        action: 'adTribShield',
        effect: 'primary',
        urgent: true,
      });
    }
    choices.push({ label: '放弃渡劫', hint: '保住性命，但境界会往下掉', action: 'tribulationFlee' });
    return {
      id: 'tribulation',
      title: `${tribName} · 第${t.stage}重`,
      text: `天色骤暗，墨云压顶，紫霄神雷在云海翻滚。${tribName}，既是天道拷问，亦是脱凡洗礼。\n\n此劫共${cnNum}重，第${t.stage}重天雷正在凝聚。气血 ${Math.round(s.char.hp).toLocaleString()} / ${s.char.maxHp.toLocaleString()}。${t.protector ? `\n【护道相助】${t.protector.kind}「${t.protector.name}」在阵外护法，雷威减免 ${Math.round(t.protector.absorbRate * 100)}%。` : ''}${t.shieldNextStage ? '\n【紫霄庇佑已启】本重稳住把握 +25%、雷威直降三成！' : ''}\n\n每一重雷都要硬接：稳住心神只受正常的伤；没稳住伤得更重，还会添内伤、涨心魔、折寿并跌落品阶。气血打光就身死道消。${t.logs?.length ? `\n\n${t.logs.slice(-2).join('\n')}` : ''}`,
      choices,
    };
  }

  /**
   * 天劫雷威：结丹锚定标准气血保持新手可过，元婴起锚定 max(标准, 自身气血*0.68) 杜绝血牛高境 0% 死亡率。
   * 越往后一重越重；高阶洞府聚灵阵可抵消法则强破部分反噬；护道人/天机护道/紫霄庇佑皆生效。
   */
  tribulationHit(stage, total, mode, failed = false) {
    const c = this.state.char;
    const t = this.state?.tribulation;
    const std = standardOf(c.realm).hp;
    // v9.12：气血低于本境标准的人（多是没有轮回加成的新手），雷威改按自身气血算、比标准气血的人略重一点，
    // 不再出现「三重全稳住也必死」；准备和运气决定生死。气血高于标准的照旧按自身气血的比例算。
    const hpRef = c.maxHp || 1;
    const baseAnchor = c.realm >= 4 ? Math.max(Math.min(std, hpRef * 0.98), hpRef * 0.74)
      : c.realm === 3 ? Math.max(Math.min(std, hpRef * 0.96), hpRef * 0.68)
        : Math.min(std, hpRef * 1.1);
    const baseScale = c.realm >= 4 ? 1.15 : c.realm === 3 ? 1.08 : 0.86;
    const weights = Array.from({ length: total }, (_, i) => 1 + 0.25 * i);
    const sum = weights.reduce((x, y) => x + y, 0);
    const immortalMult = c.realm >= 12 ? 1.38 : c.realm === 11 ? 1.28 : c.realm === 10 ? 1.18 : 1;
    let thunder = baseAnchor * baseScale * immortalMult * (weights[Math.min(total, stage) - 1] || 1) / sum;
    if (t?.forcedDefy === 'array') thunder *= 1.18;
    else if (t?.forcedDefy === 'law') {
      const caveOffset = Math.max(0, (c.caveLevel || 1) - 6) * 0.04;
      thunder *= Math.max(1.06, 1.16 - caveOffset);
    } else if (t?.forcedDefy === 'epiphany') thunder *= 1.08;
    if (t?.protector) thunder *= (1 - (t.protector.absorbRate || 0));
    if (isGoldenFingerAscended(this.state, 'gf_panel')) thunder *= 0.88;
    if (isGoldenFingerActive(this.state, 'gf_beast') && c.petId) thunder *= 0.85;
    if (t?.ambusher && t.ambusher.triggered && !t.ambusher.intercepted && !t.protector && (stage === 2 || stage === total)) thunder *= 1.22;
    if (t?.adBreakBless && stage <= 2) thunder *= 0.85;
    if (t?.postReviveBless) thunder *= 0.88;
    if (t?.shieldNextStage) thunder *= 0.70;
    if (failed) thunder *= 1.72;
    const lawResist = clamp(lawBonusSum(c, 'tribulationResist') + (petBonuses(c).tribResist || 0), 0, 0.35);
    const rootMult = c.rootId === 'lei' ? 0.7 : c.rootId === 'hundun' ? 1.3 : 1;
    const highShield = (c.realm || 0) < 3 || (this.state?.buffs?.immortalShield || 0) > 0;
    const modeMult = mode === 'artifact'
      ? 1 - Math.min(0.48, 0.14 + (c.artifactLevel || 0) * 0.035)
      : mode === 'pill'
        ? 0.5
        : mode === 'shield'
          ? (highShield ? 0.65 : 0.88)
          : mode === 'absorb' ? 1.3 : 1;
    const defPerBolt = this.playerDef() * 0.6 * (3 / Math.max(3, total));
    const afterDef = Math.max(thunder * 0.58, thunder - defPerBolt);
    return Math.max(1, Math.round(afterDef * rootMult * (1 - lawResist) * modeMult));
  }

  act_tribulationStage(ch) {
    const s = this.state;
    const t = s.tribulation;
    const mode = ch.params.mode;
    if (mode === 'pill' && hasItem(s, 'tianjie_dan')) { removeItem(s, 'tianjie_dan'); s.stats.pills = (s.stats.pills || 0) + 1; }
    if (mode === 'artifact') s.char.mp = Math.max(0, s.char.mp - Math.round(s.char.maxMp * 0.25));
    if (mode !== 'body') t.notBodyOnly = true;
    // v9.6：第二重天雷时若存在仇家偷袭，护道人挺身拦截或仇家搅动劫云（第2重与最终重均受影响，心魔 +10）
    if (t.stage === 2 && t.ambusher && !t.ambusher.triggered) {
      t.ambusher.triggered = true;
      if (t.protector) {
        t.ambusher.intercepted = true;
        s.char.attrs.道心 += 2;
        t.logs.push(`【护道破袭】旧怨仇家「${t.ambusher.name}」趁劫暗中偷袭，被${t.protector.kind}「${t.protector.name}」当场截杀击退！你心神大定（道心 +2）！`);
      } else {
        s.char.demon = clamp((s.char.demon || 0) + 10, 0, 100);
        t.logs.push(`【仇家搅劫】旧怨仇家「${t.ambusher.name}」趁你渡劫之际暗投血符扰乱劫云，此重与末重雷威暴涨，心魔 +10！`);
      }
    }
    const ok = this.rng.chance(ch.params.p);
    // 心神没稳住，这一重雷整个落在身上；稳住了也要实打实挨一下，只是不至于伤到根本（先算减伤再扣仙符层数）
    const dmg = Math.round(this.tribulationHit(t.stage, t.total, mode, !ok) * (0.9 + this.rng.next() * 0.2));
    if (mode === 'shield' && (s.buffs?.shield || 0) > 0) {
      s.buffs.shield--;
      if ((s.buffs.immortalShield || 0) > 0) s.buffs.immortalShield--;
    }
    if (t.shieldNextStage) t.shieldNextStage = false;
    s.char.hp = Math.max(0, s.char.hp - dmg);
    t.pSum = (t.pSum || 0) + (Number(ch.params.p) || 0);
    t.pN = (t.pN || 0) + 1;
    if (mode === 'absorb' && s.char.hp > 0 && isGoldenFingerActive(s, 'gf_leiji')) {
      s.flags.leiYin = Math.min(6, (Number(s.flags.leiYin) || 0) + 1);
      t.absorbed = true;
      t.logs.push(`【纳雷入箓】你张开秘箓，把这一重劫雷的余威封了进去（雷印 ${s.flags.leiYin}/6）。`);
    }
    const failLifeMonths = s.char.realm >= 11 ? 600 : s.char.realm === 10 ? 360 : 120;
    if (!ok) {
      t.failedCount = (t.failedCount || 0) + 1;
      s.char.injuries = (s.char.injuries || 0) + 2;
      s.char.demon = clamp(s.char.demon + 6, 0, 100);
      s.char.bonusLifespan = (s.char.bonusLifespan || 0) - failLifeMonths;
      t.lifespanLostMonths = (t.lifespanLostMonths || 0) + failLifeMonths;
      recomputeDerived(s.char);
      t.logs.push(`第${t.stage}重紫雷劈落，你心神一乱没能化开，气血 -${dmg.toLocaleString()}，受创极重（折寿 ${Math.round(failLifeMonths / 12)} 年）。`);
      s.scene.fx = 'tribulation_hit';
      if (s.char.hp <= 0) {
        s.flags['渡劫失败'] = true;
        const cause = { kind: 'tribulation', scene: { title: `天劫 · 第${t.stage}重`, text: (t.logs || []).slice(-3).join('\n\n') } };
        return this.finishEnding(this.pickNaturalEnding(cause), cause);
      }
      if (s.char.demon >= 100 || s.char.age >= s.char.lifespan) {
        s.flags['渡劫失败'] = true;
        const cause = s.char.demon >= 100
          ? { kind: 'demon', scene: { title: `天劫 · 第${t.stage}重`, text: [...(t.logs || []).slice(-2), '劫雷轰心，心魔趁隙彻底反噬。'].join('\n\n') } }
          : { kind: 'tribulation', scene: { title: `天劫 · 第${t.stage}重`, text: [...(t.logs || []).slice(-2), `重创折损 ${Math.round(failLifeMonths / 12)} 年寿元，你油尽灯枯倒在劫云之下。`].join('\n\n') } };
        return this.finishEnding(this.pickNaturalEnding(cause), cause);
      }
      t.stage++;
      if (t.stage > t.total) {
        return this.finishTribulation(t);
      }
      this.emit();
      return;
    }
    if (s.char.hp <= 0 || s.char.demon >= 100) {
      s.flags['渡劫失败'] = true;
      const cause = s.char.demon >= 100
        ? { kind: 'demon', scene: { title: `天劫 · 第${t.stage}重`, text: [...(t.logs || []).slice(-2), '仇家血符勾动识海心魔，你于劫云之下走火入魔。'].join('\n\n') } }
        : { kind: 'tribulation', scene: { title: `天劫 · 第${t.stage}重`, text: [...(t.logs || []).slice(-2), `第${t.stage}重神雷落下，气血 -${dmg.toLocaleString()}，你没能扛住。`].join('\n\n') } };
      return this.finishEnding(this.pickNaturalEnding(cause), cause);
    }
    if (mode === 'body' && dmg > s.char.maxHp * 0.25) s.char.injuries = (s.char.injuries || 0) + 1;
    t.logs.push(`第${t.stage}重神雷为你硬生生震散，气血 -${dmg.toLocaleString()}。${s.char.rootId === 'lei' ? '雷灵根鲸吞余电，反淬经脉。' : ''}`);
    s.scene.fx = 'tribulation_pass';
    t.stage++;
    if (t.stage > t.total) {
      return this.finishTribulation(t);
    }
    this.emit();
  }

  finishTribulation(t) {
    const s = this.state;
    const failedCount = t.failedCount || 0;
    // v9.13 劫雷敕箓：纳过雷又渡成，雷淬道体；成算不到六成五还渡成，记一次「险渡」（解锁劫雷敕箓用）
    if (t.absorbed && s.char.goldenFingerId === 'gf_leiji') {
      s.counters.leiCui = Math.min(10, (Number(s.counters.leiCui) || 0) + 1);
      (t.logs || []).push(`【雷淬道体】劫雷入骨，攻防再涨一分（${s.counters.leiCui}/10）。`);
    }
    // 记在本世，等这一世结局时才并进存档（中途读档重渡刷不出次数）
    if (t.pN && t.pSum / t.pN < 0.65) s.counters.hardTribRun = (Number(s.counters.hardTribRun) || 0) + 1;
    const lostYears = Math.round((t.lifespanLostMonths || failedCount * 120) / 12);
    s.tribulation = null;
    s.stats.tribulations = (s.stats.tribulations || 0) + 1;
    if (t.wasMofaBreak) s.counters.mofa_breakthroughs = (s.counters.mofa_breakthroughs || 0) + 1;
    const extraTrib = [];
    if (t.protector) {
      extraTrib.push(`【护道之谊】${t.protector.kind}「${t.protector.name}」全程阵外护法，为你卸去诸多劫威。`);
    }
    if (isGoldenFingerActive(s, 'gf_beast') && s.char.petId) {
      extraTrib.push(`【灵契护主】伴生灵兽「${PET_BY_ID[s.char.petId]?.name || '灵兽'}」仰天吞雷，替你分担一成半天劫余威！`);
    }
    extraTrib.push(...this.grantMajorRealmRewards(s.char.realm));
    // 审计修复（P0-2）：天劫彻底渡过后，才正式授予逆天破境声望/道心与五域风闻（且每境至多一次）
    if (t.defyPlan && !s.flags[`逆天破境:${s.char.realm}`]) {
      s.flags[`逆天破境:${s.char.realm}`] = true;
      s.counters.defy_lingqi_breaks = (s.counters.defy_lingqi_breaks || 0) + 1;
      s.char.reputation += 80;
      s.char.attrs.道心 += 3;
      extraTrib.push(`【逆天破境】当世天地灵气尚${lingqiWord(t.defyPlan.worldLingqi)}，你竟凭${t.defyPlan.bypassLabel}硬扛天劫破开天地灵机桎梏！（声望 +80，道心 +3）`);
      this.pushRumor(`【五域惊变 · 逆天${REALMS[s.char.realm].name}】当世灵气尚${lingqiWord(t.defyPlan.worldLingqi)}，世人皆言高境无望，「${s.char.name}」竟凭${t.defyPlan.bypassLabel}硬扛天劫强破【${REALMS[s.char.realm].name}】！连隐世古洞中的旧纪元遗老皆睁眼侧目！`);
    }
    s.char.realmQualities = s.char.realmQualities || {};
    const pq = t.pendingQuality || (!s.char.realmQualities[s.char.realm] && s.char.realm >= 2 && s.char.realm < REALMS.length ? evaluateRealmQuality(s, s.char.realm, 0) : null);
    if (pq && pq.targetRealm === s.char.realm && !s.char.realmQualities[s.char.realm]) {
      const table = REALM_QUALITIES[s.char.realm] || pq.table || [];
      const rawIdx = clamp(pq.idx ?? 0, 0, Math.max(0, table.length - 1));
      const finalIdx = Math.max(0, rawIdx - failedCount);
      const finalQ = table[finalIdx] || pq.quality;
      if (finalQ) {
        s.char.realmQualities[s.char.realm] = finalQ.id;
        if (s.char.realm === 2 && !s.char.goldenCoreQuality) s.char.goldenCoreQuality = finalQ.id;
        if (failedCount > 0 && finalIdx < rawIdx && table[rawIdx]) {
          extraTrib.push(`【${pq.label}】原可成「${table[rawIdx].name}」，因天劫 ${failedCount} 重失稳跌落为「${finalQ.name}」（战力倍率 ×${finalQ.mult.toFixed(2)}）。${finalQ.desc}`);
        } else {
          extraTrib.push(`【${pq.label}】底蕴 ${pq.score} 分、渡劫圆满，成「${finalQ.name}」（战力倍率 ×${finalQ.mult.toFixed(2)}）！${finalQ.desc}`);
        }
        const ceil = foundationCeilingText(s, s.char.realm, finalQ.id);
        if (ceil) extraTrib.push(`【根基前途】${ceil}`);
        if (pq.topBlocked && finalIdx === rawIdx) extraTrib.push(`【差一点】底蕴已够最高品阶，但缺天道契机：${pq.topBlocked}`);
      }
    } else if (t.pendingGoldCore && s.char.realm === 2 && !s.char.goldenCoreQuality) {
      const table = GOLDEN_CORE_QUALITIES;
      const rawIdx = Math.max(0, table.findIndex((q) => q.id === t.pendingGoldCore.id));
      const finalQ = table[Math.max(0, rawIdx - failedCount)] || t.pendingGoldCore;
      s.char.goldenCoreQuality = finalQ.id;
      s.char.realmQualities[2] = finalQ.id;
      extraTrib.push(`【结丹】丹成「${finalQ.name}」，此后战力长久提升。${finalQ.desc}`);
      const ceil2 = foundationCeilingText(s, 2, finalQ.id);
      if (ceil2) extraTrib.push(`【根基前途】${ceil2}`);
    }
    if (failedCount === 0) {
      s.char.attrs.道心 += s.char.rootId === 'hundun' ? 10 : 5;
      const bodyTempered = !t.notBodyOnly;
      if (bodyTempered) s.char.attrs.根骨 += 2; // 整场天劫全凭肉身无失误扛下，雷火淬体
      if (s.char.rootId === 'hundun') {
        s.char.attrs.根骨 += 2;
        s.char.attrs.悟性 += 2;
      }
      recomputeDerived(s.char);
      s.char.hp = s.char.maxHp;
      s.char.mp = s.char.maxMp;
      extraTrib.push(`渡劫圆满：踏入 ${realmLabel(s.char)}`);
      if (bodyTempered) extraTrib.push('全凭肉身扛过天雷，雷火淬体：根骨 +2');
    } else {
      recomputeDerived(s.char);
      extraTrib.push(`渡劫有损：踏入 ${realmLabel(s.char)}（${failedCount} 重未稳住，累计折寿 ${lostYears} 年）`);
    }
    if (isGoldenFingerActive(s, 'gf_signin')) {
      const signAsc = isGoldenFingerAscended(s, 'gf_signin');
      const r = s.char.realm || 2;
      const bonusStones = Math.round((signAsc ? 900 : 520) * Math.pow(REALMS[r]?.powerMult || 1, 0.55));
      s.char.stones += bonusStones;
      const signItem = r >= 9 ? 'yuwaixinghe'
        : r >= 7 ? 'dujie_shengdan'
          : r === 6 ? 'tiandao_lotus'
            : r === 5 ? 'dao_fruit'
              : r === 4 ? 'xukong_jing'
                : r === 3 ? 'huashen_dan'
                  : 'huaying_dan';
      addItem(s, signItem, 1);
      extraTrib.push(`【${signAsc ? '星海行道碑' : (GOLDEN_FINGER_BY_ID.gf_signin?.name || '机缘')}】渡劫嘉赏：灵石 +${bonusStones.toLocaleString()}，${ITEM_BY_ID[signItem]?.name || signItem} ×1`);
    }
    const gc = GOLDEN_CORE_QUALITIES.find((q) => q.id === s.char.goldenCoreQuality) || null;
    const rqDef = getRealmQualityDef(s.char.realm, s.char.realmQualities?.[s.char.realm]);
    const spec = breakthroughSpectacle(s, { goldCore: gc, realmQuality: rqDef });
    const gfVoice = failedCount === 0 ? goldenFingerVoice(s, 'breakthrough', this.rng) : null;
    const cnTotal = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'][t.total] || t.total;
    this.pushRumor(failedCount === 0 && spec.rumor
      ? spec.rumor
      : `【五域风闻】「${s.char.name}」渡过${cnTotal}重天雷，踏入${REALMS[s.char.realm].name}之境。`);
    s.scene = {
      id: 'hub',
      result: {
        text: failedCount === 0
          ? `劫云散尽，霞光漫天。\n\n${spec.text}${gfVoice ? `\n\n${gfVoice}` : ''}`
          : `劫云散去。你虽捡回一命踏入${REALMS[s.char.realm].name}之境，此劫终未圆满，累计折损寿元 ${lostYears} 年。`,
        lines: extraTrib,
        fx: failedCount === 0 ? 'breakthrough' : 'tribulation_hit',
      },
    };
    s.flags['渡过天劫'] = (s.flags['渡过天劫'] || 0) + 1;
    this.pushLog(`${failedCount === 0 ? '渡劫圆满' : '渡劫受创'}·${REALMS[s.char.realm].name}`);
    this.afterAction();
    this.emit();
  }

  act_tribulationFlee() {
    const s = this.state;
    const c = s.char;
    s.tribulation = null;
    c.realm = Math.max(0, c.realm - 1);
    c.layer = Math.max(0, (REALMS[c.realm]?.layers || 1) - 1);
    const fullNeed = needExp(c);
    c.exp = Number.isFinite(fullNeed) ? Math.round(fullNeed * 0.5) : 0;
    c.injuries = (c.injuries || 0) + 1;
    c.demon = clamp(c.demon + 20, 0, 100);
    if (c.realmQualities) {
      for (let r = c.realm + 1; r < REALMS.length; r++) delete c.realmQualities[r];
    }
    if (c.realm < 2) c.goldenCoreQuality = null;
    if (c.realm < 1) c.daoBaseQuality = null;
    recomputeDerived(c);
    // P0-3：散功避劫至少保留 18 个月余寿，绝不让「保住性命」下一秒因天劫折寿变 old_age 暴毙
    if ((c.lifespan - c.age) < 18) {
      const deficit = 18 - (c.lifespan - c.age);
      const denom = Math.max(0.25, Math.max(0.4, c.mofaMult || 1) * (jieshuMods(c.jieshu || 0).lifespanMult || 1));
      c.bonusLifespan = (c.bonusLifespan || 0) + Math.ceil(deficit / denom);
      c.lifespanFloor = Math.max(c.lifespanFloor || 0, c.age + 18);
      recomputeDerived(c);
    }
    c.hp = Math.max(1, c.hp);
    s.scene = {
      id: 'hub',
      result: {
        text: '你果断散去半数冲关真元避开天劫锋芒，劫云在头顶盘旋三匝后散去。虽保住了原境圆满道基，但修为折半、经脉受创，心魔亦随之滋长。',
        lines: [`退回 ${realmLabel(c)}（保留五成修为）`, '内伤 +1，心魔 +20'],
      },
    };
    this.afterAction();
    this.emit();
  }

  act_breakthrough() {
    this.state.scene = { id: 'breakthrough', result: null };
    this.emit();
  }

  act_backHub() {
    this.state.currentHistoryKey = null;
    this.state.scene = { id: 'hub', result: null };
    this.emit();
  }

  /* ---------------- 战术斗法 2.0（敌手意图预告 + 守势蓄力反击 + 战斗符箓 + 法则领域 + 全特性实装） ---------------- */

  rollEnemyIntent(enemy, turn, hpRatio = 1, cb = null) {
    const ACTIVE_TRAITS = new Set(['猛扑', '快刀', '快剑', '剑意', '天威', '水煞', '毒煞', '噬灵', '血煞', '血海', '心魔']);
    const canGuardBreak = !enemy.mortal && (!enemy.isDemon || (enemy.realm || 0) >= 3 || Boolean(enemy.bossOnly));
    const gStreak = cb?.guardStreak || 0;
    // v9.12：敌人出招的冷却单独记，不再和你的重击、破罡按钮共用（否则「调息」两个字会泄露虚实）
    const gbCd = cb?.eGuardBreakCd || 0;
    const hCd = cb?.eHeavyCd || 0;
    const aStreak = cb?.attackStreak || 0;
    const pCd = cb?.parryCd || 0;
    // v9.12 虚实：结丹以上的对手，蓄力重击和破罡变招有三成看不出是哪一种，得自己猜（刚守过一合，多半是破罡）
    const feint = (it) => ((!enemy.mortal && (enemy.realm || 0) >= 2 && this.rng.chance(0.3))
      ? { ...it, hidden: true, label: `气机晦暗·虚实难辨（不是蓄力重击，就是破罡变招${gStreak > 0 ? '；你刚守过一合，它多半要破你的守势' : ''}）` }
      : it);

    // v9.12 以静制动：你连着硬攻两合以上，对手可能收势等你，硬攻会被卸力反震，法术、破罡、符箓能破
    if (!enemy.mortal && turn >= 3 && aStreak >= 2 && pCd <= 0 && this.rng.chance(Math.min(0.5, 0.24 + (aStreak - 2) * 0.1))) {
      if (cb) cb.parryCd = 3;
      return { kind: 'parry', label: '沉肩敛息·以静制动（出手、重击、绝招都会被卸掉一半力道，还要挨反震；法术、破罡、用符可破；防守则双方对峙）', mult: 1.2 };
    }
    if (canGuardBreak && turn >= 2 && gbCd <= 0) {
      const gbChance = Math.min(0.78, gStreak > 0 ? 0.24 + gStreak * 0.28 : 0.14);
      if (this.rng.chance(gbChance)) {
        if (cb) cb.eGuardBreakCd = 3;
        return feint({
          kind: 'guard_break',
          label: enemy.isDemon
            ? '凶煞锁拿·专碎护体（守御反遭穿甲重创，出手或绝招抢攻可破！）'
            : '破罡变招·专锁守势（守御将被震碎封禁，出手或绝招抢攻可破！）',
          mult: 1.32,
        });
      }
    }
    if (turn >= 2 && hCd <= 0 && this.rng.chance(turn === 2 ? 0.44 : 0.36)) {
      if (cb) cb.eHeavyCd = 3;
      return feint({ kind: 'heavy', label: '周身灵压骤聚·蓄力重击（防守可卸力并蓄下合反击！）', mult: 1.75 });
    }
    if (hpRatio < 0.5 && turn > 1 && this.rng.chance(0.28)) {
      return { kind: 'heal', label: '吐纳回气·聚气疗伤（绝招或符箓可打断）', mult: 0.72 };
    }
    if (enemy.trait && ACTIVE_TRAITS.has(enemy.trait) && this.rng.chance(0.38)) {
      return { kind: 'special', label: `杀机外溢·欲展【${enemy.trait}】秘术`, mult: 1.15 };
    }
    return { kind: 'strike', label: '气机流转·伺机进招', mult: 1.0 };
  }

  /**
   * 遇事里的对手多半只是借个敌人模板起名（「角兽」「擂台光头」），并非有意让你越大境界：
   * 模板境界比你高时按你的境界换算，比同境稍强一些，斗法标题也写你的境界。
   * 明写了境界（matchRealm / customRealm / preserveEnemyRealm）和宿敌照旧。
   */
  fitEventEnemy(spec) {
    const sp = typeof spec === 'string' ? { enemy: spec } : spec;
    const def = ENEMY_BY_ID[sp?.enemy];
    const r = this.state.char.realm || 0;
    if (!def || def.isRival || def.special || sp.preserveEnemyRealm || sp.matchRealm != null || sp.customRealm != null) return spec;
    if ((def.realm || 0) <= r) return spec;
    const out = { ...sp, matchRealm: r, scaleMult: (sp.scaleMult || 1) * 1.1 };
    // 模板名里带着更高的境界（「筑基修士」「结丹长老」），换算后把境界字样去掉，免得写成「筑基修士（炼气）」
    if (!sp.displayName) {
      const higher = REALMS.slice(r + 1).map((x) => x.name).find((n) => def.name.includes(n));
      if (higher) { out.displayName = def.name.replace(higher, '') || '修士'; out.desc = `${out.displayName}拦在你面前，气息与你相仿。`; }
    }
    return out;
  }

  bestCombatTalisman() {
    return COMBAT_TALISMAN_IDS.find((id) => hasItem(this.state, id)) || null;
  }

  /**
   * v9.8.1 掂量对手：在当前局面下用本游戏自己的斗法规则把这一战私下推演十二遍（不动真实存档和随机数），
   * 按身死的次数给一句大概的提示。推演时按寻常打法：血少服丹、对方蓄力就守、以静制动就用法术、灵力足放绝招、其余出手。
   * 结果按局面缓存，同一屏反复刷新不会重算。推演用的副本自己不再推演（防止套娃）。
   */
  combatOdds({ choiceIndex = 0 } = {}) {
    if (this.__oddsSim) return null;
    const s = this.state;
    const c = s?.char;
    if (!c || !s.scene || s.scene.result) return null;
    const key = [s.scene.id, choiceIndex, s.turn, c.age, c.hp, c.maxHp, c.mp, c.realm, c.layer,
      (c.equippedTechs || []).join(','), c.artifactLevel, c.jieshu || 0].join('|');
    if (this.__oddsCache?.key === key) return this.__oddsCache.value;
    let value = null;
    try {
      const snap = JSON.stringify(s);
      const N = 12;
      let dead = 0;
      let ran = 0;
      for (let i = 0; i < N; i++) {
        const g = new Game({ meta: {}, registry: this.registry });
        g.__oddsSim = true;
        g.adAvailable = false;
        g.setState(JSON.parse(snap));
        g.rng = new RNG(((Number(s.seed) || 1) * 31 + i * 7919 + (s.turn || 0)) >>> 0);
        g.choose(choiceIndex);
        if (g.state.scene.id !== 'combat') continue;
        ran += 1;
        const gc = g.state.char;
        for (let n = 0; n < 80 && g.state.scene.id === 'combat' && g.state.combat; n++) {
          const ch = g.choices().filter((x) => !x.disabled);
          const by = (k) => ch.find((x) => String(x.label).includes(k));
          // v9.12：会看招——对方以静制动就用法术破，蓄力重击就守，其余照常
          const it = g.state.combat?.intent || {};
          const k = it.hidden ? 'hidden' : it.kind;
          const pick = (gc.hp < gc.maxHp * 0.35 && by('服丹')) || by('反击')
            || (k === 'parry' && (by('施展法术') || by('破罡')))
            || (k === 'heavy' && by('防守'))
            || (gc.mp > gc.maxMp * 0.5 && by('绝招')) || by('出手') || by('抢攻') || ch[0];
          if (!pick) break;
          g.choose(pick.index);
        }
        if (g.state.flags.finished || g.state.pendingDeath || g.state.scene.id === 'reviveOffer' || g.state.scene.id === 'ending') dead += 1;
      }
      if (ran > 0) {
        const rate = dead / ran;
        const label = rate <= 0.09 ? '掂量对手：你占上风'
          : rate <= 0.5 ? '掂量对手：势均力敌，胜负难料'
            : rate <= 0.85 ? '掂量对手：他比你强，凶多吉少'
              : '掂量对手：他远强于你，硬拼几乎必死';
        value = { rate, label };
      }
    } catch { value = null; }
    this.__oddsCache = { key, value };
    return value;
  }

  /**
   * v9.12 渡劫推演：冲关前按游戏自己的规则把「冲关成功 → 渡天劫」私下推演十二遍（不动真实存档和随机数），
   * 渡劫按寻常打法：有天劫丹服丹，灵力够用法宝挡，有护体符用符，否则硬扛。返回 { rate, ran } 或 null。
   */
  tribulationOdds({ spendPill = null } = {}) {
    if (this.__oddsSim) return null;
    const s = this.state;
    const c = s?.char;
    if (!c || s.scene?.id !== 'breakthrough' || s.scene.result) return null;
    if (!isRealmMaxLayer(c) || !REALMS[c.realm + 1]?.tribulation) return null;
    const snap = JSON.stringify(s);
    // 局面里任何一项变了（敛息、护道人、仇家、护符……）都重算
    const key = `trib|${spendPill || ''}|${snap.length}|${eraHash(snap)}`;
    this.__tribOddsCache = this.__tribOddsCache || {};
    if (key in this.__tribOddsCache) return this.__tribOddsCache[key];
    let value = null;
    // 必须服特定丹叩关的，推演时先把那颗丹扣掉（比如大乘冲渡劫要吃掉天劫丹）
    const bnNow = bottleneckStatus(s);
    const mustPill = spendPill || (bnNow.bottleneck?.requireNeedItem ? bnNow.bottleneck.needItem : null);
    try {
      const N = 36;
      let dead = 0;
      let ran = 0;
      for (let i = 0; i < N; i++) {
        const g = new Game({ meta: {}, registry: this.registry });
        g.__oddsSim = true;
        g.adAvailable = false;
        g.setState(JSON.parse(snap));
        g.rng = new RNG(((Number(s.seed) || 1) * 37 + i * 6007 + (s.turn || 0)) >>> 0);
        if (mustPill && hasItem(g.state, mustPill)) removeItem(g.state, mustPill, 1);
        g.resolveBreakthrough(0.99, '', 0);
        for (let n = 0; n < 40 && g.state.scene.id !== 'tribulation' && g.state.scene.result; n++) {
          const ch = g.choices().filter((x) => !x.disabled);
          if (!ch.length) break;
          g.choose(ch[0].index);
        }
        if (g.state.scene.id !== 'tribulation') continue;
        ran += 1;
        for (let n = 0; n < 20 && g.state.scene.id === 'tribulation' && g.state.tribulation; n++) {
          const ch = g.choices().filter((x) => !x.disabled);
          const by = (k) => ch.find((x) => String(x.label).includes(k));
          const pick = by('服天劫丹') || by('用本命法宝挡') || by('抵劫') || by('用肉身硬扛') || ch[0];
          if (!pick) break;
          g.choose(pick.index);
        }
        if (g.state.flags.finished || g.state.pendingDeath || g.state.scene.id === 'reviveOffer' || g.state.scene.id === 'ending') dead += 1;
      }
      if (ran > 0) value = { rate: dead / ran, ran, dead };
    } catch { value = null; }
    this.__tribOddsCache = { ...(Object.keys(this.__tribOddsCache).length > 6 ? {} : this.__tribOddsCache), [key]: value };
    return value;
  }

  /** 渡劫推演的一段说明（冲关画面用）。 */
  tribulationOutlookText() {
    const o = this.tribulationOdds();
    if (!o) return '';
    const s = this.state;
    const c = s.char;
    const word = o.rate <= 0.09 ? '十有八九能渡过' : o.rate <= 0.34 ? '多半能渡过，但有风险' : o.rate < 0.6 ? '生死各半' : '凶多吉少';
    const tips = [];
    if ((c.hp || 0) < (c.maxHp || 1) * 0.95) tips.push('先静养把气血养满');
    if (!this.hasTribulationProtector()) tips.push('请道侣（最多比你低两个大境界），或结拜兄弟、交情很深的挚友（最多比你低一个大境界）来护道，雷威能减一成六到两成');
    if ((c.artifactLevel || 0) < Math.min(12, (c.realm || 0) + 2)) tips.push('把本命法宝多祭炼几阶（用法宝挡时减伤更多）');
    if ((c.demon || 0) >= 20) tips.push('压一压心魔（心魔越重越难稳住心神）');
    if (!hasItem(s, 'tianjie_dan') && (c.realm || 0) >= 6) tips.push('备一颗天劫丹');
    const tipText = o.rate > 0.09 && tips.length ? `\n能降风险的准备：${tips.slice(0, 3).join('；')}。` : '';
    // 冲关丹就是天劫丹、身上只有一颗时：服丹冲关就没丹渡劫了，另推一遍
    let pillNote = '';
    const bn = bottleneckStatus(s);
    if (bn.bottleneck?.needItem === 'tianjie_dan' && !bn.bottleneck.requireNeedItem && itemCount(s, 'tianjie_dan') === 1) {
      const o2 = this.tribulationOdds({ spendPill: 'tianjie_dan' });
      if (o2) pillNote = `\n要是服天劫丹冲关，渡劫时就没丹可服了：推演 ${o2.ran} 次，有 ${o2.dead} 次死在雷下。`;
    }
    const tn = tribulationNameFor(c.realm + 1);
    return `【渡劫推演】按你眼下的气血和准备，若直接冲关成功、接着过${tn.endsWith('之劫') && tn.startsWith('渡劫') ? '渡劫境的天劫' : tn}，推演 ${o.ran} 次，有 ${o.dead} 次死在雷下：${word}。${tipText}${pillNote}`;
  }

  /** 眼下渡劫有没有人护道（和 startTribulation 的判定一致，只看不改）。 */
  hasTribulationProtector() {
    const s = this.state;
    const c = s.char;
    const r = (c.realm || 0) + 1;
    for (const def of getAllFriendDefs(s)) {
      const snap = liveNpcSnapshot(s, def.id, { persist: false });
      if (!snap || snap.deceased) continue;
      if (snap.isSpouse && !s.flags?.['道侣已故'] && snap.realm >= Math.max(0, r - 3)) return true;
      if (((snap.rel || 0) >= 45 || snap.isSworn) && snap.realm >= Math.max(0, r - 2)) return true;
    }
    return c.sectId === 'player_sect' && (c.playerSectLevel || 0) >= 2;
  }

  /** 按斗法配置算出敌手面板（不开战）。大劫选项的「对手强弱」提示也用它。 */
  buildCombatEnemy(spec) {
    const s = this.state;
    const defId = typeof spec === 'string' ? spec : spec.enemy;
    const def = ENEMY_BY_ID[defId];
    if (!def) return null;
    const preserve = typeof spec === 'object' && spec.preserveEnemyRealm;
    const customRealm = typeof spec === 'object' && spec.customRealm != null ? spec.customRealm : null;
    let enemy = (preserve || def.isRival) ? { ...def } : scaleEnemy(def, customRealm != null ? customRealm : s.char.realm);
    // 匹配境界：按境界战力倍率把敌手整体换算到指定境界（含向下缩放到低境玩家，彻底杜绝炼气撞上筑基满血怪）
    const matchTo = typeof spec === 'object' && spec.matchRealm === 'player' ? s.char.realm : (typeof spec === 'object' ? spec.matchRealm : null);
    if (typeof spec === 'object' && matchTo != null) {
      const from = REALMS[def.realm || 0]?.powerMult || 1;
      const to = REALMS[matchTo]?.powerMult || 1;
      const k = to / from;
      const isMidHigh = !def.mortal && !spec.mortal && matchTo >= 1;
      // v9.8.1：与 scaleEnemy 一致，结丹以后的对手再强一截，化神以后更甚
      const lateHp = (!def.mortal && !spec.mortal) ? (matchTo >= 4 ? 1.6 : matchTo >= 2 ? 1.35 : 1) : 1;
      const lateAtk = (!def.mortal && !spec.mortal) ? (matchTo >= 4 ? 1.9 : matchTo >= 2 ? 1.5 : 1) : 1;
      const hpBoost = (isMidHigh ? 1.12 : 1) * lateHp;
      const atkBoost = (isMidHigh ? 1.10 : 1) * lateAtk;
      enemy = {
        ...enemy,
        realm: matchTo,
        hp: Math.round(def.hp * k * hpBoost),
        atk: Math.round(def.atk * k * atkBoost),
        def: Math.round(def.def * k * atkBoost),
        exp: Math.round(def.exp * k),
        stones: Math.max(10, Math.round(def.stones * Math.pow(k, 0.55))),
      };
    }
    // v9.8.1：按玩家境界取不同强度倍率（大劫用，曲线由模拟标定：中等养成硬拼约四分之一会死）
    if (typeof spec === 'object' && Array.isArray(spec.scaleMultByRealm) && spec.scaleMultByRealm.length) {
      const arr = spec.scaleMultByRealm;
      let sm2 = Number(arr[Math.max(0, Math.min(arr.length - 1, s.char.realm || 0))]) || 1;
      if (Number.isFinite(s.flags.__gcThreat)) sm2 *= 0.6 + 0.4 * s.flags.__gcThreat; // v9.9 准备得越足，大劫对手越弱
      enemy = { ...enemy, hp: Math.max(12, Math.round(enemy.hp * sm2)), atk: Math.max(4, Math.round(enemy.atk * sm2)), def: Math.max(1, Math.round(enemy.def * sm2)) };
    }
    if (typeof spec === 'object' && spec.scaleMult != null && spec.scaleMult !== 1) {
      const sm = spec.scaleMult;
      enemy = { ...enemy, hp: Math.max(12, Math.round(enemy.hp * sm)), atk: Math.max(4, Math.round(enemy.atk * sm)), def: Math.max(1, Math.round(enemy.def * sm)) };
    }
    // v8：宿敌显示其名；劫数让敌手更凶
    if (def.isRival && s.flags['宿敌名']) enemy.name = s.flags['宿敌名'];
    if (typeof spec === 'object' && spec.displayName && spec.displayName !== def.name) {
      // 换了显示名就别再用原敌手的介绍，免得「石鳞蛇」配着「铁甲妖猪」的描述
      enemy.name = spec.displayName;
      enemy.desc = spec.desc || `${spec.displayName}拦在你面前。`;
    }
    // 显示用的境界写法（如「炼气三层」「凡人」），不影响数值
    if (typeof spec === 'object' && spec.realmLabel) enemy.realmLabel = spec.realmLabel;
    if (typeof spec === 'object' && spec.mortal) enemy.mortal = true;
    if (typeof spec === 'object' && spec.isDemon !== undefined) enemy.isDemon = Boolean(spec.isDemon);
    if (typeof spec === 'object' && spec.trait) enemy.trait = spec.trait;
    // 按境界标准表补齐境界成长（凡人不补）
    if (!enemy.mortal) {
      const eg = enemyGrowth(enemy.realm || 0);
      enemy = { ...enemy, hp: Math.round(enemy.hp * eg.hp), atk: Math.round(enemy.atk * eg.atk), def: Math.round(enemy.def * eg.def) };
    }
    // v9.13 敌势加强：炼气之后的修士、妖兽按境界整体加血加攻（玩家反馈「同境两三招打死、顶层还能越境」）；
    // 大劫对手另有标定曲线，不叠加；榜单对手再提一截
    if (!enemy.mortal && !(typeof spec === 'object' && (spec.scaleMultByRealm || spec.overrideStats))) {
      const er = enemy.realm || 0;
      // 榜单对手（擂台、悬赏）有自己的标定，只吃榜单加成，不叠普通敌人的敌势
      const onBoard = typeof spec === 'object' && spec.returnToOnFlee === 'tianji';
      const boost = onBoard ? { hp: LADDER_BOOST_V913, atk: Math.sqrt(LADDER_BOOST_V913), def: 1.05 } : ENEMY_BOOST_V913[Math.max(0, Math.min(ENEMY_BOOST_V913.length - 1, er))];
      enemy = { ...enemy, hp: Math.round(enemy.hp * boost.hp), atk: Math.round(enemy.atk * boost.atk), def: Math.round(enemy.def * boost.def) };
    }
    // v9.5：诸天万界理论数值上限怪物支持直接锚定理论极限面板
    if (typeof spec === 'object' && spec.overrideStats) {
      const ov = spec.overrideStats;
      if (ov.hp != null) enemy.hp = Math.max(100, Math.round(ov.hp));
      if (ov.atk != null) enemy.atk = Math.max(50, Math.round(ov.atk));
      if (ov.def != null) enemy.def = Math.max(10, Math.round(ov.def));
      if (ov.exp != null) enemy.exp = Math.max(0, Math.round(ov.exp));
      if (ov.stones != null) enemy.stones = Math.max(0, Math.round(ov.stones));
    }
    const jm = jieshuMods(s.char.jieshu || 0);
    if (jm.enemyMult > 1 && !(typeof spec === 'object' && spec.ignoreJieshu)) {
      enemy.hp = Math.round(enemy.hp * jm.enemyMult);
      enemy.atk = Math.round(enemy.atk * jm.enemyMult);
    }
    const loot = combatLootMult(s); // 千年之势·分裂耗竭：以战养战
    if (loot.stones !== 1) enemy.stones = Math.round((enemy.stones || 0) * loot.stones);
    if (loot.exp !== 1) enemy.exp = Math.round((enemy.exp || 0) * loot.exp);
    return enemy;
  }

  startCombat(spec, { lines = [] } = {}) {
    const s = this.state;
    // 审计修复（P0-3）：推进时间后若已寿尽、气血归零或心魔爆表，直接走结局结算，绝不以亡魂之身进入斗法
    if (isDead(s) || (s.char.demon || 0) >= 100) {
      this.afterAction();
      this.emit();
      return;
    }
    const defId = typeof spec === 'string' ? spec : spec.enemy;
    const def = ENEMY_BY_ID[defId];
    if (!def) { this.state.scene.result = { text: '敌手见势不妙，早已远遁。', lines }; return; }
    const enemy = this.buildCombatEnemy(spec);
    s.stats.encounters = (s.stats.encounters || 0) + 1;
    const maxTurns = (typeof spec === 'object' && (spec.overrideStats || spec.returnToOnFlee === 'tianji' || spec.returnToOnFlee === 'immortalTrials')) ? 48 : 40;
    const cbInit = {
      enemy, hp: enemy.hp, maxHp: enemy.hp, turn: 1, log: [...lines], introCount: lines.length,
      intent: null,
      counterReady: false,
      counterWindow: 0,
      heavyCd: 1,
      guardBreakCd: 1,
      guardStreak: 0,
      guardSealed: 0,
      pillsUsed: 0,
      maxTurns,
      noFlee: typeof spec === 'object' ? Boolean(spec.noFlee) : false,
      noFleeText: typeof spec === 'object' && spec.noFleeText ? String(spec.noFleeText) : '',
      domainTurns: 0,
      domainUsed: false,
      talismansUsed: 0,
      shieldUsed: false,
      fleePenalty: typeof spec === 'object' ? (Number(spec.fleePenalty) || 0) : 0,
      nonLethal: typeof spec === 'object' ? Boolean(spec.nonLethal) : false,
      returnToOnFlee: typeof spec === 'object' ? (spec.returnToOnFlee || null) : null,
      returnMetaOnFlee: typeof spec === 'object' ? (spec.returnMetaOnFlee || null) : null,
      onFleeLoseDefend: typeof spec === 'object' ? (spec.onFleeLoseDefend || null) : null,
      storySceneId: typeof spec === 'object' ? (spec.storySceneId || null) : null,
      // 按性别临时生成的胜负文本是函数，存档存不进去：进斗法时就先生成好文字。
      onWin: typeof spec === 'object' ? freezeOutcomeText(spec.win, s) : null,
      onLose: typeof spec === 'object' ? freezeOutcomeText(spec.lose, s) : null,
      onDraw: typeof spec === 'object' ? freezeOutcomeText(spec.draw, s) : null,
    };
    cbInit.intent = this.rollEnemyIntent(enemy, 1, 1, cbInit);
    s.combat = cbInit;
    s.scene = { id: 'combat', result: null };
    this.emit();
  }

  bestSignatureArt() {
    const c = this.state.char;
    const withArt = activeTechniques(c).filter((t) => t.artName);
    if (withArt.length) return withArt[withArt.length - 1].artName;
    if (c.artifactLevel > 0) return `本命「${c.artifactName}」剑意绝杀`;
    return '周天灵压绝杀';
  }

  buildCombatNode() {
    const s = this.state;
    const cb = s.combat;
    if (!cb) return buildHub(this);
    const c = s.char;
    const e = cb.enemy;
    const artName = this.bestSignatureArt();
    const traitTag = e.trait ? `【特性：${e.trait}】` : '';
    const realmTag = e.realmLabel || (e.mortal ? '凡人' : (REALMS[e.realm]?.name || '炼气'));
    if (!cb.intent) cb.intent = this.rollEnemyIntent(e, cb.turn || 1, cb.hp / Math.max(1, cb.maxHp), cb);
    const statusTags = [];
    const gapUp = (e.mortal ? 0 : (e.realm || 0)) - (c.realm || 0);
    if (gapUp > 0) statusTags.push(`【境界压制：对方高你${gapUp === 1 ? '一' : gapUp === 2 ? '两' : '数'}个大境界，你出手威力大减，受创更重】`);
    if (cb.counterReady) statusTags.push('【可反击：仅本合有效，下一击必中要害】');
    if ((cb.guardSealed || 0) > 0) statusTags.push('【破罡余震：本合无法守御】');
    if (cb.noFlee) statusTags.push(cb.noFleeText ? `【${cb.noFleeText}】` : '【死斗封殿：禁绝逃遁】');
    if (cb.domainTurns > 0) statusTags.push(`【领域：余 ${cb.domainTurns} 合】`);
    if (hasWulingResonance(c)) statusTags.push('【五行轮转：受创-18%】');
    const talismanId = this.bestCombatTalisman();
    const talismanDef = talismanId ? ITEM_BY_ID[talismanId] : null;
    const mainLaw = LAW_BY_ID[defaultLawFor(c)];
    const canDomain = maxLawLevel(c) >= 1 && !cb.domainUsed;
    // v9.12：虚实难辨时按钮也不点破是哪一种
    const shownKind = cb.intent.hidden ? 'hidden' : cb.intent.kind;
    const isGuardBreak = shownKind === 'guard_break';
    const pillsLeft = Math.max(0, 3 - (cb.pillsUsed || 0));
    const bodyShockPreview = c.rootId === 'wulinggen' ? `，附带 ${Math.round(c.maxHp * 0.08).toLocaleString()} 气血真伤` : '';

    const choices = [
      {
        label: cb.counterReady ? '反击' : (isGuardBreak ? '抢攻破招' : '出手'),
        hint: cb.counterReady
          ? `反击，必中要害（攻 ${this.playerAtk().toLocaleString()}）`
          : isGuardBreak
            ? `看破变招空门抢攻，打断破罡并获暴击增伤（攻 ${this.playerAtk().toLocaleString()}）`
            : shownKind === 'parry'
              ? '慎选：对方以静制动，硬攻会被卸掉一半力道，还要挨一记反震'
              : shownKind === 'hidden'
                ? `猜它是破罡变招就抢攻（可打断）；若是蓄力重击，这一下要硬吃（攻 ${this.playerAtk().toLocaleString()}）`
                : `近身强攻（攻 ${this.playerAtk().toLocaleString()}）`,
        action: 'combatAttack',
        effect: (cb.counterReady || isGuardBreak) ? 'primary' : '',
      },
      {
        label: (cb.heavyCd || 0) > 0 ? '重击（调息）' : '重击',
        hint: shownKind === 'parry' ? '慎选：对方以静制动，重击也会被卸掉一半力道，还要挨反震' : `耗 7% 灵力，隔合可用 · 沉身猛劈（受击微增）${c.gender === '男' ? '，阳刚+8%' : ''}${bodyShockPreview}`,
        action: 'combatHeavy',
        require: 'char.mp >= char.maxMp * 0.07',
        requireHint: '灵力不足以催动重击',
        disabled: (cb.heavyCd || 0) > 0,
        reason: '重击劲力未平，需隔一合再用',
      },
      {
        label: (cb.guardBreakCd || 0) > 0 ? '破罡（调息）' : '破罡',
        hint: `耗 8% 灵力，隔合可用 · 专破护甲蓄势与疗伤${shownKind === 'parry' ? '，能破开对方的守势' : ''}${c.gender === '男' ? '，阳刚+8%' : ''}${bodyShockPreview}`,
        action: 'combatGuardBreak',
        require: 'char.mp >= char.maxMp * 0.08',
        requireHint: '灵力不足以施展破罡',
        disabled: (cb.guardBreakCd || 0) > 0,
        reason: '破罡气机回转，需隔一合再用',
      },
      { label: '施展法术', hint: `耗 12% 灵力，用术法打，对方的防御只挡得住四分之一${shownKind === 'parry' ? '，能破开对方的守势' : ''}（术 ${this.playerSpellAtk().toLocaleString()}）`, effect: shownKind === 'parry' ? 'primary' : '', action: 'combatSpell', require: 'char.mp >= char.maxMp * 0.12', requireHint: '灵力不足以施展法术' },
      {
        label: `绝招 · ${artName}`,
        hint: shownKind === 'parry'
          ? '耗 24% 灵力 · 慎选：对方以静制动，绝招也会被卸掉一半力道'
          : cb.intent.kind === 'heal'
          ? '耗 24% 灵力 · 可打断对方疗伤'
          : isGuardBreak
            ? '耗 24% 灵力 · 抢攻打断破罡杀式并重创敌手'
            : '耗 24% 灵力，大半防御挡不住',
        action: 'combatArt',
        require: 'char.mp >= char.maxMp * 0.24',
        requireHint: '灵力不足以施展绝招',
      },
      {
        label: shownKind === 'heavy' ? '防守，等着反击' : '防守',
        hint: shownKind === 'parry'
          ? '对方收势等你出手：防守则两相对峙，不受伤，回一成灵力'
          : shownKind === 'hidden'
          ? '猜它是蓄力重击就守（可蓄反击）；若是破罡变招，守势会被震碎'
          : shownKind === 'heavy'
          ? '挡下大半伤害，仅限下一合可反击，并回一成灵力'
          : isGuardBreak
            ? '慎选：敌手正酝酿破罡变招，强行守御将被震碎并封禁下合守御！'
            : '先卸防再减免四成半伤害，抵御毒煞并回一成灵力',
        action: 'combatGuard',
        disabled: (cb.guardSealed || 0) > 0,
        reason: '护体罡气刚被震散，本合无法结印守御',
        effect: shownKind === 'heavy' && !(cb.guardSealed > 0) ? 'primary' : '',
      },
    ];
    if (talismanDef) {
      const tUsed = cb.talismansUsed || 0;
      const tLeft = Math.max(0, 3 - tUsed);
      choices.push({
        label: `用符 · ${talismanDef.name}（本战余 ${tLeft}/3）`,
        hint: '用掉一张符 · 破甲，并打断对方蓄力或疗伤（每场斗法至多 3 张）',
        action: 'combatTalisman',
        params: { itemId: talismanId },
        disabled: tLeft <= 0,
        reason: '本场斗法符箓已达 3 张上限',
      });
    }
    // v9.13 劫雷敕箓：消耗雷印看敌势敕雷
    const leiYin = Number(s.flags.leiYin) || 0;
    if (isGoldenFingerActive(s, 'gf_leiji') && leiYin > 0) {
      const it = cb.intent || {};
      const resist = (cb.thunderResist || 0) > 0;
      choices.push({
        label: `敕雷（雷印 ${leiYin}/6）`,
        hint: it.hidden ? '慎用：敌势虚实难辨，敕雷落空会被雷气反噬（自损一成半气血）'
          : it.kind === 'heavy' ? (resist ? '对方刚被雷劈过，有了防备：只伤不断' : '断其重击：打断蓄力并重创（约一点六倍）')
            : it.kind === 'parry' ? '破其守势：无视以静制动，重创并破开空门'
              : '寻常敕雷：一点一倍伤害，不如留到对方蓄力或以静制动时用',
        action: 'combatThunder',
        effect: !it.hidden && (it.kind === 'heavy' || it.kind === 'parry') && !resist ? 'primary' : '',
      });
    }
    if (canDomain) {
      choices.push({
        label: `展开${mainLaw?.name || '大道'}领域`,
        hint: '每战一次 · 三合内攻守大增',
        action: 'combatDomain',
        effect: 'primary',
      });
    }
    choices.push(
      {
        label: `服丹（本战余 ${pillsLeft}/3）`,
        hint: '大还丹 / 碧血丹 / 疗伤丹 / 回灵丹（每战至多服 3 颗）',
        action: 'combatPill',
        disabled: pillsLeft <= 0,
        reason: '本场斗法服丹已达 3 颗上限',
        require: 'has("dahuan_dan") || has("bixue_dan") || has("liaoshang_dan") || has("huiling_dan") || has("jiexin_dan")',
        requireHint: '储物袋无战斗丹药',
      },
      {
        label: '逃跑',
        hint: cb.noFlee ? (cb.noFleeText || '死斗禁制封锁全殿，此战无路可退') : '成功率看气运；风灵根或身上有神行符必定逃掉（神行符会用掉一张）',
        action: 'combatFlee',
        disabled: Boolean(cb.noFlee),
        reason: cb.noFleeText || '死斗禁制封锁全殿，无路可退',
      },
    );

    const recentLog = (cb.turn <= 1 && cb.introCount > 0)
      ? cb.log.slice(-4)
      : cb.log.slice(Math.max(cb.introCount || 0, cb.log.length - 4));
    return {
      id: 'combat',
      title: `斗法 · ${e.name}（${realmTag}）`,
      // 敌手意图已在场景上方的战况条里显示，正文留描述与最近交手（首合保留开场交代）
      text: `${e.desc}${traitTag ? ` ${traitTag}` : ''}${statusTags.length ? `\n${statusTags.join(' ')}` : ''}${recentLog.length ? `\n\n${recentLog.join('\n')}` : ''}`,
      choices,
    };
  }

  /** 战后只留要紧的：开打前的交代、最后两句交手、所有【】标出的大事和战利。 */
  combatSummary(log, cb) {
    const intro = log.slice(0, cb?.introCount || 0);
    const rest = log.slice(cb?.introCount || 0);
    const key = rest.filter((l) => l.startsWith('【') || /伏诛|搜得|灵石|修为 \+/.test(l));
    const tail = rest.filter((l) => !key.includes(l)).slice(-2);
    return [...intro, ...tail, ...key];
  }

  gfCombatMult() {
    const s = this.state;
    const c = s.char;
    // v9.13 道果：劫中每显化一级，攻、防、术 +2%
    let mult = 1 + 0.02 * (Number(c.daoGuoEff) || 0);
    // v9.13 青史孤笔「史册垂青」：本世每改写一桩大历史 +3%（至多四层）；劫雷敕箓「雷淬道体」：每次 +2%（至多十次）
    if (isGoldenFingerActive(s, 'gf_qingshi')) mult *= 1 + 0.03 * Math.min(4, Number(s.counters?.history_rewrites) || 0);
    if (c.goldenFingerId === 'gf_leiji') mult *= 1 + 0.02 * Math.min(10, Number(s.counters?.leiCui) || 0);
    if (isGoldenFingerAscended(s, 'gf_bottle')) mult *= 1.20;
    else if (isGoldenFingerAscended(s, 'gf_panel')) mult *= 1.18;
    else if (isGoldenFingerAscended(s, 'gf_signin')) mult *= 1.16;
    else if (isGoldenFingerAscended(s, 'gf_devour')) mult *= 1.16;
    else if (c.goldenFingerId === 'gf_beast' && (isGoldenFingerAscended(s, 'gf_beast') || c.gfConcluded || s.flags?.['金手指_已落幕']) && (c.realm || 0) >= 10) mult *= 1.14;
    else if (isGoldenFingerAscended(s, 'gf_none')) mult *= 1.10;
    if (isGoldenFingerActive(s, 'gf_signin')) {
      const rubCnt = Math.min(13, s.counters?.stele_rubbings || 0);
      if (rubCnt > 0) mult *= (1 + rubCnt * 0.025);
    }
    return mult;
  }

  playerAtk() {
    const c = this.state.char;
    const pm = REALMS[c.realm]?.powerMult || 1;
    const layerMult = 1 + (c.layer || 0) * 0.1;
    const qMult = qualityMultiplier(c);
    const gear = equippedGearBonuses(c);
    const craftBoost = sectPerks(c).craft ? 1.1 : 1;
    const artifactMult = 1 + (c.artifactLevel || 0) * 0.08 * craftBoost * artifactGradeMult(c);
    const sectAtk = sectPerks(c).atk || 0;
    const techAtk = activeTechniques(c).reduce((acc, t) => acc + (t.atk || 0) * techStatMult(c, t.id), 0)
      + techCollectionBonus(c)
      + techAlignmentConflict(c).evilMasteryBonus;
    const rootAtk = c.rootId === 'jin' ? 0.2 : c.rootId === 'xue' ? 0.15 : 0;
    const gfAtk = isGoldenFingerActive(this.state, 'gf_sword_elder') ? 0.14 : 0;
    const petAtk = petBonuses(c).atk || 0;
    const titleAtk = titleBonuses(c).atk || 0;
    const lawAtk = lawBonusSum(c, 'atk');
    const domainMult = (this.state.combat?.domainTurns || 0) > 0 ? 1.3 : 1;
    const gfMult = this.gfCombatMult();
    const gengu = effectiveAttr(c, '根骨');
    const statTerm = (Math.min(gengu, 160) + Math.max(0, gengu - 160) * 0.45) * 0.65;
    const raw = (14 + statTerm + gear.atk * 0.35) * pm * layerMult * qMult * artifactMult
      * (1 + sectAtk + techAtk + rootAtk + gfAtk + petAtk + titleAtk + lawAtk);
    return Math.round(toStandard(raw, c.realm, c.layer, 'atk') * domainMult * gfMult);
  }

  playerSpellAtk() {
    const c = this.state.char;
    const pm = REALMS[c.realm]?.powerMult || 1;
    const layerMult = 1 + (c.layer || 0) * 0.1;
    const qMult = qualityMultiplier(c);
    const gear = equippedGearBonuses(c);
    const craftBoost = sectPerks(c).craft ? 1.1 : 1;
    const artifactMult = 1 + (c.artifactLevel || 0) * 0.08 * craftBoost * artifactGradeMult(c);
    const techAtk = activeTechniques(c).reduce((acc, t) => acc + (t.atk || 0) * techStatMult(c, t.id), 0) + techCollectionBonus(c);
    const lawAtk = lawBonusSum(c, 'atk');
    const titleAtk = titleBonuses(c).atk || 0;
    const arrayBoost = sectPerks(c).array ? 0.12 : 0;
    const rootSpell = c.rootId === 'jin' ? 0.2 : 0;
    const domainMult = (this.state.combat?.domainTurns || 0) > 0 ? 1.3 : 1;
    const gfMult = this.gfCombatMult();
    const shenshi = effectiveAttr(c, '神识');
    const statTerm = (Math.min(shenshi, 160) + Math.max(0, shenshi - 160) * 0.45) * 0.8;
    const raw = (16 + statTerm + gear.weaponAtk * 0.30) * pm * layerMult * qMult * artifactMult
      * (1 + techAtk * 0.75 + lawAtk + titleAtk + arrayBoost + rootSpell);
    return Math.round(toStandard(raw, c.realm, c.layer, 'spell') * domainMult * gfMult);
  }

  playerDef() {
    const c = this.state.char;
    const pm = REALMS[c.realm]?.powerMult || 1;
    const layerMult = 1 + (c.layer || 0) * 0.1;
    const qMult = qualityMultiplier(c);
    const gear = equippedGearBonuses(c);
    const craftBoost = sectPerks(c).craft ? 1.1 : 1;
    const artifactMult = 1 + (c.artifactLevel || 0) * 0.08 * craftBoost * artifactGradeMult(c);
    const sectDef = sectPerks(c).def || 0;
    const techDef = activeTechniques(c).reduce((acc, t) => acc + (t.def || 0) * techStatMult(c, t.id), 0);
    const petDef = petBonuses(c).def || 0;
    const lawDef = lawBonusSum(c, 'def');
    const titleDef = titleBonuses(c).def || 0;
    const domainMult = (this.state.combat?.domainTurns || 0) > 0 ? 1.3 : 1;
    const gfMult = this.gfCombatMult();
    const gengu = effectiveAttr(c, '根骨');
    const statTerm = (Math.min(gengu, 160) + Math.max(0, gengu - 160) * 0.45) * 0.32;
    const raw = (4 + statTerm + gear.def * 0.4) * pm * layerMult * qMult * artifactMult
      * (1 + sectDef + techDef + petDef + lawDef + titleDef);
    return Math.round(toStandard(raw, c.realm, c.layer, 'def') * domainMult * gfMult);
  }

  act_combatAttack() { return this.combatRound('attack'); }
  act_combatHeavy() { return this.combatRound('heavy'); }
  act_combatGuardBreak() { return this.combatRound('guard_break'); }
  act_combatSpell() { return this.combatRound('spell'); }
  act_combatArt() { return this.combatRound('art'); }
  act_combatThunder() {
    if (!isGoldenFingerActive(this.state, 'gf_leiji') || (Number(this.state.flags.leiYin) || 0) <= 0) return { error: '没有雷印可用' };
    return this.combatRound('thunder');
  }
  act_combatGuard() {
    if ((this.state.combat?.guardSealed || 0) > 0) return { error: '护体罡气刚被震散，本合无法结印守御' };
    return this.combatRound('guard');
  }
  act_combatFlee() {
    if (this.state.combat?.noFlee) return { error: this.state.combat.noFleeText || '死斗禁制封锁全殿，无路可退' };
    return this.combatRound('flee');
  }

  act_combatTalisman(ch = {}) {
    if ((this.state.combat?.talismansUsed || 0) >= 3) return { error: '本场斗法符箓威压已达上限（至多 3 张）' };
    const id = ch.params?.itemId || this.bestCombatTalisman();
    if (!id || !hasItem(this.state, id)) return { error: '储物袋无可用战符' };
    return this.combatRound('talisman', { itemId: id });
  }

  act_combatDomain() {
    const s = this.state;
    const cb = s.combat;
    if (!cb || cb.domainUsed || maxLawLevel(s.char) < 1) return { error: '尚未展开法则领域条件' };
    return this.combatRound('domain');
  }

  act_combatPill() {
    const s = this.state;
    const c = s.char;
    if (!s.combat) return;
    if ((s.combat.pillsUsed || 0) >= 3) return { error: '本场斗法服丹已达 3 颗上限' };
    let used = '';
    const healMult = (c.rootId === 'mu' ? 1.3 : 1) * (isGoldenFingerActive(s, 'gf_bottle') ? (isGoldenFingerAscended(s, 'gf_bottle') ? 1.35 : 1.2) : 1);
    const useDahuan = () => {
      removeItem(s, 'dahuan_dan', 1);
      const hpG = Math.round(c.maxHp * 0.75 * healMult);
      const mpG = Math.round(c.maxMp * 0.5);
      c.hp = Math.min(c.maxHp, c.hp + hpG);
      c.mp = Math.min(c.maxMp, c.mp + mpG);
      return `大还丹（气血 +${hpG.toLocaleString()}，灵力 +${mpG.toLocaleString()}）`;
    };
    if (hasItem(s, 'dahuan_dan') && (c.hp < c.maxHp * 0.55 || c.mp < c.maxMp * 0.4)) {
      used = useDahuan();
    } else if (hasItem(s, 'bixue_dan') && c.hp < c.maxHp * 0.85) {
      removeItem(s, 'bixue_dan', 1);
      const hpG = Math.round(c.maxHp * 0.45 * healMult);
      c.hp = Math.min(c.maxHp, c.hp + hpG);
      used = `碧血生肌丹（气血 +${hpG.toLocaleString()}）`;
    } else if (hasItem(s, 'liaoshang_dan')) {
      removeItem(s, 'liaoshang_dan', 1);
      const hpG = Math.round(c.maxHp * 0.4 * healMult);
      c.hp = Math.min(c.maxHp, c.hp + hpG);
      used = `疗伤丹（气血 +${hpG.toLocaleString()}）`;
    } else if (hasItem(s, 'huiling_dan')) {
      removeItem(s, 'huiling_dan', 1);
      const mpG = Math.round(c.maxMp * 0.45);
      c.mp = Math.min(c.maxMp, c.mp + mpG);
      used = `回灵丹（灵力 +${mpG.toLocaleString()}）`;
    } else if (hasItem(s, 'jiexin_dan')) {
      removeItem(s, 'jiexin_dan', 1);
      const hpG = Math.round(c.maxHp * 0.25 * healMult);
      c.hp = Math.min(c.maxHp, c.hp + hpG);
      c.demon = Math.max(0, c.demon - 8);
      used = `清毒解障丹（气血 +${hpG.toLocaleString()}，心魔 -8）`;
    } else if (hasItem(s, 'dahuan_dan')) {
      used = useDahuan();
    } else {
      return { error: '储物袋无战斗丹药' };
    }
    s.stats.pills = (s.stats.pills || 0) + 1;
    s.combat.pillsUsed = (s.combat.pillsUsed || 0) + 1;
    s.combat.log.push(`你迅速吞服${used}（本战服丹 ${s.combat.pillsUsed}/3）。`);
    return this.combatRound('item');
  }

  combatRound(mode, extra = {}) {
    const s = this.state;
    const cb = s.combat;
    if (!cb) return;
    if (mode === 'flee' && cb.noFlee) return { error: cb.noFleeText || '死斗禁制封锁全殿，无路可退' };
    if (mode === 'guard' && (cb.guardSealed || 0) > 0) return { error: '护体罡气刚被震散，本合无法结印守御' };
    if (mode === 'heavy' && (cb.heavyCd || 0) > 0) return { error: '重击劲力未平，需隔一合再用' };
    if (mode === 'guard_break' && (cb.guardBreakCd || 0) > 0) return { error: '破罡气机回转，需隔一合再用' };
    const c = s.char;
    const e = cb.enemy;
    const log = cb.log;
    const intent = cb.intent || { kind: 'strike', mult: 1 };
    let interrupted = false;
    let guardBroken = false;
    const hadCounter = Boolean(cb.counterReady || (cb.counterWindow || 0) > 0);
    if ((cb.guardSealed || 0) > 0) cb.guardSealed = Math.max(0, cb.guardSealed - 1);
    if ((cb.heavyCd || 0) > 0) cb.heavyCd = Math.max(0, cb.heavyCd - 1);
    if ((cb.guardBreakCd || 0) > 0) cb.guardBreakCd = Math.max(0, cb.guardBreakCd - 1);
    cb.guardStreak = mode === 'guard' ? (cb.guardStreak || 0) + 1 : 0;
    cb.attackStreak = ['attack', 'heavy', 'art'].includes(mode) ? (cb.attackStreak || 0) + 1 : 0;
    if ((cb.parryCd || 0) > 0) cb.parryCd = Math.max(0, cb.parryCd - 1);
    if ((cb.eHeavyCd || 0) > 0) cb.eHeavyCd = Math.max(0, cb.eHeavyCd - 1);
    if ((cb.eGuardBreakCd || 0) > 0) cb.eGuardBreakCd = Math.max(0, cb.eGuardBreakCd - 1);
    if ((cb.thunderResist || 0) > 0) cb.thunderResist = Math.max(0, cb.thunderResist - 1);

    if (mode === 'flee') {
      const hasTalisman = (s.buffs.escape || 0) > 0 || hasItem(s, 'shenxing_fu');
      const stealthBonus = isGoldenFingerActive(s, 'gf_stealth') ? 0.25 : 0;
      const spaceLaw = lawBonusSum(c, 'flee');
      const fleePen = cb.fleePenalty || 0;
      const chance = (c.rootId === 'feng' || hasTalisman) ? 1 : clamp(0.45 + c.attrs.气运 * 0.01 + stealthBonus + spaceLaw - fleePen, 0.12, 0.96);
      if (this.rng.chance(chance)) {
        if (c.rootId !== 'feng') {
          if ((s.buffs.escape || 0) > 0) s.buffs.escape--;
          else if (hasItem(s, 'shenxing_fu')) removeItem(s, 'shenxing_fu', 1);
        }
        log.push(c.rootId === 'feng' ? '风灵根御风而起，瞬息千里脱身。' : hasTalisman ? '神行符化作青风托身，你瞬息千里。' : '你寻隙抽身而退。');
        s.stats.escapes = (s.stats.escapes || 0) + 1;
        const fleeStoryId = cb.storySceneId;
        const fleeReturnTo = cb.returnToOnFlee;
        const fleeReturnMeta = cb.returnMetaOnFlee;
        const fleeLoseDefend = cb.onFleeLoseDefend;
        if (fleeStoryId) {
          // 审计修复（P0-11）：宿敌/伏笔/归来决战逃离后重置 story 与 ev 标记，避免永久锁死后续剧情与结局
          delete s.flags[`story:${fleeStoryId}`];
          delete s.flags[`ev:${fleeStoryId}`];
        }
        s.combat = null;
        s.faceSlap = null; // 逃出遇事斗法，这场风波就算了结
        if (fleeLoseDefend) {
          // 审计修复（P1-7）：公开守榜弃台而逃视为放弃榜首
          this.resolveOutcome({
            text: `你临阵抽身离台，观战众人一片哗然。「${fleeLoseDefend.challenger?.name || '踢馆者'}」顺势接下第一宝座，你暂退第二。`,
            ladderLoseDefend: fleeLoseDefend,
            returnTo: fleeReturnTo || 'tianji',
            returnMeta: fleeReturnMeta || { board: 'prodigy' },
          }, log.slice(-2));
        } else if (s.delve) {
          const escapeLines = this.bankDelveHaul(0.5, false);
          s.scene = { id: 'regionHub', result: { text: '你催动遁术强行脱离秘境，保住性命并带出半数战利。', lines: [...log.slice(-1), ...escapeLines], returnTo: 'regionHub' } };
        } else {
          s.scene = {
            id: fleeReturnTo || 'hub',
            ...(fleeReturnMeta || {}),
            result: {
              text: fleeStoryId
                ? '你暂避锋芒抽身离去。此番因果尚未了结，待修为精进、来日再作了断。'
                : '你成功脱身。留得青山在，来日再论高低。',
              lines: log.slice(-2),
              returnTo: fleeReturnTo || null,
              returnMeta: fleeReturnMeta || null,
            },
          };
        }
        this.afterAction();
        this.emit();
        return;
      }
      log.push('敌手杀机封锁退路，遁术未能奏效。');
    }

    const sunMult = c.rootId === 'taiyang' && e.isDemon ? 1.4 : 1;
    const armorMult = e.trait === '护甲' ? 1.35 : e.trait === '横练' ? 1.25 : 1;
    const bestEquipCrit = (equippedGearBonuses(c).crit || 0) / 100;
    const eraCrit = currentWorldEra(s).crit || 0;
    const qiyun = effectiveAttr(c, '气运');
    const critChance = clamp(0.08 + (qiyun + (petBonuses(c).luck || 0)) * 0.004 + lawBonusSum(c, 'crit') + bestEquipCrit + eraCrit, 0.05, 0.72);
    const lifesteal = lawBonusSum(c, 'lifesteal');
    let dealt = 0;
    const sup = realmSuppression(c.realm, e.realm);

    const yangHeavyMult = c.gender === '男' ? 1.08 : 1;
    const bodyShock = c.rootId === 'wulinggen' ? Math.round(c.maxHp * 0.08) : 0;

    // 守势反击窗口仅限下 1 合有效：若本合未选出手/重击/破罡/绝招消耗，立即过期（杜绝存反击先开领域再砍核弹）
    if (hadCounter && !['attack', 'art', 'heavy', 'guard_break'].includes(mode)) {
      cb.counterReady = false;
      cb.counterWindow = 0;
    }

    if (mode === 'attack') {
      const counter = hadCounter;
      cb.counterReady = false;
      cb.counterWindow = 0;
      const breakInterrupt = intent.kind === 'guard_break';
      if (breakInterrupt) interrupted = true;
      if (!counter && !breakInterrupt && e.trait === '虚空' && this.rng.chance(0.18)) {
        log.push(`${e.name}【虚空闪烁】化实为虚，你的平剑斩空了。`);
      } else {
        const effCrit = clamp(critChance + (breakInterrupt ? 0.30 : 0), 0.05, 0.90);
        const crit = counter || this.rng.chance(effCrit);
        const cMult = (counter ? 1.55 : 1) * (breakInterrupt ? 1.28 : 1);
        let baseDmg = Math.max(1, Math.round(Math.max(1, Math.round(this.playerAtk() * sunMult * cMult * (crit ? 1.75 : 1) - e.def * (counter ? 0.2 : 0.45) * armorMult)) * sup.dealt));
        if (breakInterrupt && bodyShock > 0) baseDmg += bodyShock;
        const dmg = breakInterrupt ? Math.max(1, Math.round(baseDmg * yangHeavyMult)) : baseDmg;
        cb.hp -= dmg;
        dealt = dmg;
        s.scene.fx = 'combat_slash';
        log.push(formatCombatAttackLine(s, e, dmg, { crit, counter, mode: 'attack', rng: this.rng }));
        if (breakInterrupt) log.push('【抢攻破招】看准对方破罡变招空门先发制人，一剑截断其杀式！');
        if (breakInterrupt && bodyShock > 0) log.push(`【凡躯武圣】肉身气血轰鸣，附带 ${bodyShock.toLocaleString()} 点气血真伤！`);
        if ((crit || counter) && this.rng.chance(0.45)) {
          const gfCrit = goldenFingerVoice(s, 'combat_crit', this.rng);
          if (gfCrit) log.push(gfCrit);
        }
      }
    } else if (mode === 'thunder') {
      s.flags.leiYin = Math.max(0, (Number(s.flags.leiYin) || 0) - 1);
      const resist = (cb.thunderResist || 0) > 0;
      const thunderHit = (m) => Math.max(1, Math.round(Math.max(1, Math.round(Math.max(this.playerAtk(), this.playerSpellAtk()) * m * sunMult - e.def * 0.1 * armorMult)) * sup.dealt));
      if (intent.hidden) {
        const back = Math.max(1, Math.round(c.maxHp * 0.15));
        c.hp = Math.max(1, c.hp - back);
        log.push(`【敕雷落空】敌势虚实难辨，你一道雷劈进空处，雷气倒灌经脉，气血 -${back.toLocaleString()}！`);
      } else if (intent.kind === 'heavy' && !resist) {
        const dmg = thunderHit(1.6);
        cb.hp -= dmg; dealt = dmg; interrupted = true;
        cb.thunderResist = 3;
        s.scene.fx = 'combat_slash';
        log.push(`【敕雷断势】${e.name}灵压正聚，一道紫雷当头劈落，蓄力当场溃散，受创 ${dmg.toLocaleString()}！`);
      } else if (intent.kind === 'parry') {
        const dmg = thunderHit(1.3);
        cb.hp -= dmg; dealt = dmg;
        s.scene.fx = 'combat_slash';
        log.push(`【敕雷破妄】雷光不走招式，直贯${e.name}的守势，受创 ${dmg.toLocaleString()}！`);
      } else {
        const dmg = thunderHit(resist ? 1.0 : 1.1);
        cb.hp -= dmg; dealt = dmg;
        s.scene.fx = 'combat_slash';
        log.push(`【敕雷】一道雷光劈中${e.name}，受创 ${dmg.toLocaleString()}。`);
      }
    } else if (mode === 'heavy') {
      const mpCost = Math.round(c.maxMp * 0.07);
      if (c.mp < mpCost) return { error: '灵力不足以催动重击' };
      c.mp = Math.max(0, c.mp - mpCost);
      cb.heavyCd = 2;
      const counter = hadCounter;
      cb.counterReady = false;
      cb.counterWindow = 0;
      const crit = counter || this.rng.chance(critChance);
      const cMult = 1.38 * (counter ? 1.45 : 1);
      const rawHit = Math.max(1, Math.round(Math.max(1, Math.round(this.playerAtk() * sunMult * cMult * (crit ? 1.75 : 1) - e.def * (counter ? 0.2 : 0.36) * armorMult)) * sup.dealt));
      const dmg = Math.max(1, Math.round((rawHit + bodyShock) * yangHeavyMult));
      cb.hp -= dmg;
      dealt = dmg;
      s.scene.fx = 'combat_slash';
      log.push(`【千钧重击】你沉肩坠肘倾力猛劈，${crit ? '正中要害，' : ''}重创 ${e.name} ${dmg.toLocaleString()} 伤害！`);
      if (bodyShock > 0) log.push(`【凡躯武圣】肉身气血轰鸣，附带 ${bodyShock.toLocaleString()} 点气血真伤！`);
    } else if (mode === 'guard_break') {
      const mpCost = Math.round(c.maxMp * 0.08);
      if (c.mp < mpCost) return { error: '灵力不足以施展破罡' };
      c.mp = Math.max(0, c.mp - mpCost);
      cb.guardBreakCd = 2;
      const counter = hadCounter;
      cb.counterReady = false;
      cb.counterWindow = 0;
      const armoredTarget = intent.kind === 'heavy' || intent.kind === 'heal' || e.trait === '护甲' || e.trait === '横练';
      if (intent.kind === 'heal' || intent.kind === 'heavy') interrupted = true;
      const crit = counter || this.rng.chance(clamp(critChance + (armoredTarget ? 0.16 : 0), 0.05, 0.88));
      const cMult = (armoredTarget ? 1.30 : 0.88) * (counter ? 1.4 : 1);
      const defKeep = armoredTarget ? 0.15 : 0.35;
      const rawHit = Math.max(1, Math.round(Math.max(1, Math.round(this.playerAtk() * sunMult * cMult * (crit ? 1.7 : 1) - e.def * defKeep)) * sup.dealt));
      const dmg = Math.max(1, Math.round((rawHit + bodyShock) * yangHeavyMult));
      cb.hp -= dmg;
      dealt = dmg;
      s.scene.fx = 'combat_slash';
      log.push(armoredTarget
        ? `【破罡崩山】你气沉丹田直贯中宫，震碎护体罡气轰出 ${dmg.toLocaleString()} 破甲重伤${interrupted ? '并打断敌手蓄势' : ''}！`
        : `【破罡落偏】对方并未凝甲蓄势，破罡重劲落入空处，仅造成 ${dmg.toLocaleString()} 伤害。`);
      if (bodyShock > 0) log.push(`【凡躯武圣】肉身气血轰鸣，附带 ${bodyShock.toLocaleString()} 点气血真伤！`);
    } else if (mode === 'art') {
      const counter = hadCounter;
      cb.counterReady = false;
      cb.counterWindow = 0;
      const breakInterrupt = intent.kind === 'guard_break';
      if (breakInterrupt || intent.kind === 'heal') interrupted = true;
      const cost = Math.round(c.maxMp * 0.24);
      c.mp = Math.max(0, c.mp - cost);
      const breakMult = breakInterrupt ? 1.24 : 1;
      let baseDmg = Math.max(1, Math.round(Math.max(2, Math.round((this.playerAtk() * 1.7 + this.playerSpellAtk() * 0.45) * sunMult * (counter ? 1.35 : 1) * breakMult - e.def * 0.15 * armorMult)) * sup.dealt));
      if (breakInterrupt && bodyShock > 0) baseDmg += bodyShock;
      const dmg = breakInterrupt ? Math.max(1, Math.round(baseDmg * yangHeavyMult)) : baseDmg;
      cb.hp -= dmg;
      dealt = dmg;
      s.scene.fx = 'combat_slash';
      log.push(formatCombatAttackLine(s, e, dmg, { mode: 'art', artName: this.bestSignatureArt(), interrupted, rng: this.rng }));
      if (breakInterrupt) log.push('【绝招破罡】磅礴杀招迎面轰碎敌手破罡起手式！');
      if (breakInterrupt && bodyShock > 0) log.push(`【凡躯武圣】肉身气血轰鸣，附带 ${bodyShock.toLocaleString()} 点气血真伤！`);
    } else if (mode === 'spell') {
      const cost = Math.round(c.maxMp * 0.12);
      if (c.mp >= cost) {
        c.mp -= cost;
        const dmg = Math.max(1, Math.round(Math.max(1, Math.round(this.playerSpellAtk() * sunMult - e.def * 0.25 * armorMult)) * sup.dealt));
        cb.hp -= dmg;
        dealt = dmg;
        s.scene.fx = 'combat_spell';
        log.push(formatCombatAttackLine(s, e, dmg, { mode: 'spell', rng: this.rng }));
      } else {
        log.push('灵力不济，法诀半途溃散。');
      }
    } else if (mode === 'talisman') {
      const tid = extra.itemId;
      if (removeItem(s, tid, 1)) {
        cb.talismansUsed = (cb.talismansUsed || 0) + 1;
        const tdef = ITEM_BY_ID[tid];
        let mult = 1.9;
        if (tid === 'jianqi_fu') mult = 2.0;
        else if (tid === 'poxie_fu') {
          mult = e.isDemon ? 2.4 : 1.7;
          c.demon = Math.max(0, c.demon - 8);
          s.buffs.shield = Math.min(3, (s.buffs.shield || 0) + 1);
        } else if (tid === 'jiuxiao_leifu') {
          mult = 2.6;
          s.buffs.shield = Math.min(3, (s.buffs.shield || 0) + 1);
          s.buffs.immortalShield = Math.min(3, (s.buffs.immortalShield || 0) + 1);
        } else if (tid === 'taiyi_hudaofu') {
          mult = 3.2;
          s.buffs.shield = Math.min(3, (s.buffs.shield || 0) + 2);
          s.buffs.immortalShield = Math.min(3, (s.buffs.immortalShield || 0) + 2);
          c.hp = Math.min(c.maxHp, c.hp + Math.round(c.maxHp * 0.35));
        }
        const dmg = Math.max(1, Math.round(Math.max(2, Math.round(Math.max(this.playerAtk(), this.playerSpellAtk()) * mult * sunMult - e.def * 0.1 * armorMult)) * sup.dealt));
        cb.hp -= dmg;
        dealt = dmg;
        interrupted = true;
        s.scene.fx = 'combat_spell';
        log.push(`祭出【${tdef?.name || tid}】。神光炸裂轰出 ${dmg.toLocaleString()} 破甲伤害并震散敌手蓄势。`);
      }
    } else if (mode === 'domain') {
      cb.domainUsed = true;
      const mainLaw = LAW_BY_ID[defaultLawFor(c)];
      const lawLvl = Math.max(1, maxLawLevel(c));
      const mpCost = Math.max(15, Math.round(c.maxMp * 0.18));
      const fullPulse = c.mp >= mpCost;
      if (fullPulse) c.mp -= mpCost;
      const pulseFactor = fullPulse ? 1.0 : 0.5;
      const rawPulse = (this.playerSpellAtk() * 0.9 + this.playerAtk() * 0.45) * (1 + Math.min(8, lawLvl) * 0.08) * pulseFactor - e.def * 0.35 * armorMult;
      const dmg = Math.max(1, Math.round(Math.max(2, Math.round(rawPulse)) * sup.dealt));
      cb.domainTurns = 3;
      cb.hp -= dmg;
      dealt = dmg;
      interrupted = true;
      s.scene.fx = 'breakthrough';
      log.push(`【${mainLaw?.name || '大道'}法则领域】轰然展开（持续 3 合，攻防 +30%${fullPulse ? `，耗灵 ${mpCost}` : '，灵力不足震荡减半'}）。法则威压震伤 ${dmg.toLocaleString()} 并打断敌招。`);
    } else if (mode === 'guard') {
      if (intent.kind === 'guard_break') {
        guardBroken = true;
        cb.guardSealed = 1;
        log.push('【守势被破】敌手变招专锁你的护体罡气，守印当场崩碎，下合无法结印守御！');
      } else {
        c.mp = Math.min(c.maxMp, c.mp + Math.round(c.maxMp * 0.10));
        if (intent.kind === 'heavy') {
          cb.counterWindow = 1;
          cb.counterReady = true;
          log.push('你稳扎马步卸去千钧重击，看破敌手旧力已尽——【蓄势反击】已就绪（限下合有效）。');
        } else {
          log.push('你收剑结印护体，化解来势并吐纳回灵。');
        }
      }
    } else if (mode === 'item') {
      s.scene.fx = 'heal';
    }

    // v9.12 以静制动：硬攻打进守势，一半力道被卸掉；法术、破罡、符箓破开守势，多伤两成半
    let parryHold = false;
    if (intent.kind === 'parry') {
      if (['attack', 'heavy', 'art'].includes(mode)) {
        if (dealt > 0) {
          const back = Math.round(dealt * 0.5);
          cb.hp += back;
          dealt -= back;
          log.push(`【以静制动】${e.name}早有防备，卸去你一半力道（只伤到 ${dealt.toLocaleString()}），顺势反震回来！`);
        }
      } else if (['spell', 'guard_break', 'talisman', 'domain', 'thunder'].includes(mode)) {
        interrupted = true;
        if (dealt > 0) {
          const more = Math.round(dealt * 0.25);
          cb.hp -= more;
          dealt += more;
        }
        log.push(`【破其守势】${e.name}收势待攻，被你一招破开，空门大露！`);
      } else if (mode === 'guard') {
        parryHold = true;
      }
    }

    if (dealt > 0 && lifesteal > 0) {
      const vamp = Math.max(1, Math.round(dealt * lifesteal));
      c.hp = Math.min(c.maxHp, c.hp + vamp);
      log.push(`【血海法则】汲取气血 +${vamp.toLocaleString()}。`);
    }

    if (cb.hp <= 0 && (e.isRival || cb.nonLethal)) {
      // 宿敌或点到为止的比试（切磋/擂台/晋升/风云榜/域外征战/仙道试炼）：不计击杀、不摸尸、不发「斩杀」传闻
      const onWin = cb.onWin;
      const gap = (c.realm || 0) - (e.realm || 0);
      log.push(e.isRival ? `${e.name}落败。` : `${e.name}拱手认负，胜负已分。`);
      if (e.isRival) s.counters.rival_wins = (s.counters.rival_wins || 0) + 1;
      if (isGoldenFingerActive(s, 'gf_panel')) {
        log.push(...gainTechProficiency(s, 3));
      }
      if (isGoldenFingerActive(s, 'gf_devour')) {
        const asc = isGoldenFingerAscended(s, 'gf_devour');
        const dLabel = asc ? '血海极道' : '吞天魔功';
        const dExp = gainExp(s, Math.round(monthlyExp(s) * (asc ? 3.5 : 2.2)));
        if (this.rng.chance(0.20)) {
          const k = this.rng.chance(0.5) ? '根骨' : '神识';
          c.attrs[k] += 1;
          recomputeDerived(c);
          log.push(`【${dLabel}】暗中吞炼${e.name}逸散的战意精气，${k} +1${dExp > 0 ? `，修为 +${dExp.toLocaleString()}` : ''}（切磋点到为止，未生心魔）。`);
        } else if (dExp > 0) {
          log.push(`【${dLabel}】吞炼${e.name}逸散的战意精气，修为 +${dExp.toLocaleString()}。`);
        } else {
          log.push(`【${dLabel}】暗中吞炼${e.name}逸散的战意余气淬炼魔躯。`);
        }
      }
      if (gap < 0 || this.rng.chance(0.45)) {
        const gfWin = goldenFingerVoice(s, gap < 0 ? 'combat_upset' : 'combat_win', this.rng);
        if (gfWin && !/储物袋|暗格|灵石/.test(gfWin)) log.push(gfWin);
      }
      s.combat = null;
      s.scene = { id: 'hub', result: null };
      if (onWin) this.resolveOutcome(onWin, log);
      else s.scene.result = { text: '胜负已分。', lines: this.combatSummary(log, cb) };
      this.afterAction();
      this.emit();
      return;
    }

    if (cb.hp <= 0) {
      s.stats.kills++;
      if (e.id === 'demon_king') s.flags['斩妖王'] = true;
      if (e.isDemon) s.counters.demons_slain = (s.counters.demons_slain || 0) + 1;
      if (e.id === 'cultivator' && (e.realm || 0) >= 1 && !c.inventory.some((it) => ITEM_BY_ID[it.id]?.equip)) s.flags['空手胜筑基'] = true;
      const eraLoot = 1 + (currentWorldEra(s).combatLoot || 0);
      // v8：越阶斩杀重赏；一招毙敌与境界压制单独播报
      const gap = (c.realm || 0) - (e.realm || 0);
      const upset = gap < 0 ? 1 + 0.8 * Math.min(3, -gap) : 1;
      const jLoot = jieshuMods(c.jieshu || 0).lootMult;
      const devour = isGoldenFingerActive(s, 'gf_devour') || Boolean(s.flags?.['金手指_吞噬'] && !c.gfConcluded && !s.flags?.['金手指_已落幕']);
      const devourMult = devour ? (isGoldenFingerAscended(s, 'gf_devour') ? 1.8 : 1.6) : 1;
      const exp = Math.round(e.exp * (1 + c.attrs.气运 * 0.01) * eraLoot * upset * devourMult * (isLegacyPaceRun(s) ? 1 : lateExpDamp(c.realm)));
      const stones = Math.round(e.stones * (1 + (petBonuses(c).stones || 0)) * eraLoot * upset * jLoot);
      c.stones += stones;
      const extTake = takeExternalExp(s, exp, { bottle: isGoldenFingerActive(s, 'gf_bottle') });
      const gained = gainExp(s, extTake.exp);
      if (cb.turn <= 1 && dealt >= cb.maxHp) {
        s.counters.one_hit_kills = (s.counters.one_hit_kills || 0) + 1;
        log.push(gap >= 1
          ? `【境界压制】${e.name}在你的气机之下连护体灵光都未能撑起，一招毙命。`
          : `【一击毙敌】${e.name}尚未出手，已被你一招斩落。`);
        s.scene.fx = 'breakthrough';
      }
      if (gap < 0) {
        s.counters.yuejie_kills = (s.counters.yuejie_kills || 0) + 1;
        s.flags['越阶斩敌'] = true;
        log.push(`【越阶斩杀】以${REALMS[c.realm]?.name}之身斩落${REALMS[e.realm]?.name || '强敌'}，所得更丰。`);
        this.pushRumor(`【风闻】「${c.name}」以${REALMS[c.realm]?.name}修为越阶斩了${e.name}。`);
      }
      log.push(`${e.name}伏诛。搜得灵石 +${stones.toLocaleString()}，实战修为 +${gained.toLocaleString()}。`);
      if (gap < 0 || this.rng.chance(0.55)) {
        const gfWin = goldenFingerVoice(s, gap < 0 ? 'combat_upset' : 'combat_win', this.rng);
        if (gfWin) log.push(gfWin);
      }
      if (isGoldenFingerActive(s, 'gf_panel')) {
        log.push(...gainTechProficiency(s, 3));
      }
      if (devour) {
        const dLabel = isGoldenFingerAscended(s, 'gf_devour') ? '血海极道' : '吞天魔功';
        const dDemon = c.gender === '女' ? Math.max(1, Math.round(2 * 0.88)) : 2;
        c.demon = Math.min(100, (c.demon || 0) + dDemon);
        if (this.rng.chance(0.25)) {
          const k = this.rng.chance(0.5) ? '根骨' : '神识';
          c.attrs[k] += 1;
          log.push(`【${dLabel}】吞下${e.name}残存的精元，${k} +1。心魔 +${dDemon}。`);
        } else log.push(`【${dLabel}】精元入体，修为涨得更快。心魔 +${dDemon}。`);
        if (!e.mortal && (e.realm ?? 0) >= (c.realm || 0)) {
          s.counters.devour_peers = (s.counters.devour_peers || 0) + 1;
          const purifyChain = ['wulinggen', 'wuling', 'siling', 'sanling', 'shuangling'];
          const pIdx = purifyChain.indexOf(c.rootId);
          if (s.counters.devour_peers % 8 === 0 && pIdx >= 0 && pIdx < purifyChain.length - 1) {
            c.rootId = purifyChain[pIdx + 1];
            if (s.meta) {
              s.meta.rootsSeen = Array.from(new Set([...(s.meta.rootsSeen || []), c.rootId]));
              s.counters.roots_seen = s.meta.rootsSeen.length;
            }
            recomputeDerived(c);
            log.push(`【吞天炼根】吞炼诸修本源精粹，你的灵根逆天蜕变为【${ROOT_BY_ID[c.rootId]?.name || c.rootId}】！`);
          }
        }
      }
      if (e.realm >= 2) this.pushRumor(`【风闻】「${c.name}」在${c.location}斩了${e.name}。`);
      const onWin = cb.onWin;
      s.combat = null;
      s.scene = { id: 'hub', result: null };
      if (onWin) {
        this.resolveOutcome(onWin, log);
      } else {
        s.scene.result = { text: `交手 ${cb.turn} 合，${e.name}倒下了。你收势调息。`, lines: this.combatSummary(log, cb) };
      }
      this.afterAction();
      this.emit();
      return;
    }

    // 敌手回合结算（结合意图与打断）
    if (intent.kind === 'heal' && !interrupted) {
      const eHeal = Math.max(1, Math.round(cb.maxHp * 0.12));
      cb.hp = Math.min(cb.maxHp, cb.hp + eHeal);
      log.push(`${e.name}聚气疗伤，回复气血 +${eHeal.toLocaleString()}。`);
    }

    const defMult = (c.rootId === 'tu' ? 0.8 : 1)
      * (isGoldenFingerActive(s, 'gf_stealth') ? 0.82 : 1)
      * (hasWulingResonance(c) ? 0.82 : 1)
      * (1 - Math.min(0.18, (petBonuses(c).def || 0) * 0.35));
    const guardCoeff = (mode === 'guard' && !guardBroken) ? (intent.kind === 'heavy' ? 0.42 : 0.55) : 1;
    let traitAtkMult = interrupted ? 0.68 : (intent.mult || 1);
    if (intent.kind === 'parry' && !interrupted && !['attack', 'heavy', 'art'].includes(mode)) traitAtkMult = 1;
    let defIgnore = guardBroken ? 0.45 : 1;
    let traitNote = intent.kind === 'parry' && !interrupted && ['attack', 'heavy', 'art'].includes(mode)
      ? '【卸力反震】'
      : intent.kind === 'heavy' && !interrupted
      ? '【蓄力重击】'
      : guardBroken
        ? '【破罡重创】'
        : '';

    if (guardBroken) {
      traitAtkMult *= 1.18;
    } else if (mode === 'heavy' && !interrupted) {
      traitAtkMult *= 1.15;
    }

    if (!interrupted && !parryHold) {
      if (e.trait === '猛扑' && this.rng.chance(0.26)) { traitAtkMult *= 1.25; traitNote += '【猛扑】'; }
      else if (e.trait === '快刀' && this.rng.chance(0.28)) { traitAtkMult *= 1.22; traitNote += '【快刀连斩】'; }
      else if (e.trait === '快剑' && this.rng.chance(0.28)) { traitAtkMult *= 1.24; defIgnore = Math.min(defIgnore, 0.78); traitNote += '【快剑掠影】'; }
      else if (e.trait === '剑意') { defIgnore = Math.min(defIgnore, 0.65); }
      else if (e.trait === '天威') { traitAtkMult *= 1.12; if (mode !== 'guard' || guardBroken) c.demon = clamp(c.demon + 1, 0, 100); }
      else if (e.trait === '水煞') { traitAtkMult *= 1.08; c.mp = Math.max(0, c.mp - Math.round(c.maxMp * 0.06)); traitNote += '【水煞】'; }
      else if (e.trait === '心魔') { traitAtkMult *= 1 + c.demon * 0.004; }
    }

    const effectiveDef = this.playerDef() * defIgnore;
    const rawEnemyHit = e.atk * traitAtkMult;
    const afterArmorHit = Math.max(rawEnemyHit * 0.25, rawEnemyHit - effectiveDef * 0.55);
    let edmg = parryHold ? 0 : Math.max(1, Math.round(afterArmorHit * guardCoeff * defMult * sup.taken));
    if (e.trait === '毒煞' && (mode !== 'guard' || guardBroken) && !interrupted && !parryHold) {
      const poison = Math.max(1, Math.round(e.atk * 0.3 * sup.taken));
      edmg += poison;
      traitNote += '【毒煞蚀体】';
    }
    c.hp -= edmg;
    if (e.trait === '噬灵' && !interrupted && !parryHold) {
      const drain = Math.round(c.maxMp * 0.08);
      c.mp = Math.max(0, c.mp - drain);
      traitNote += '【噬灵】';
    }
    if ((e.trait === '血煞' || e.trait === '血海') && !interrupted && !parryHold) {
      const eHeal = Math.max(1, Math.round(edmg * 0.25));
      cb.hp = Math.min(cb.maxHp, cb.hp + eHeal);
      traitNote += `【血海回气 +${eHeal.toLocaleString()}】`;
    }
    const enemyVerb = (['attack', 'heavy', 'guard_break', 'art', 'spell', 'talisman'].includes(mode)) ? '反击' : '趁势猛攻';
    if (parryHold) log.push(`你和${e.name}都收着势，两相对峙，谁也没动手。`);
    else log.push(`${e.name}${traitNote}${enemyVerb}，你受了 ${edmg.toLocaleString()} 点伤。`);
    cb.turn++;
    if (cb.domainTurns > 0) cb.domainTurns--;
    cb.intent = this.rollEnemyIntent(e, cb.turn, cb.hp / Math.max(1, cb.maxHp), cb);

    if (c.hp <= 0) {
      if (cb.nonLethal && (s.buffs.shield || 0) > 0 && !cb.shieldUsed) {
        s.buffs.shield--;
        if ((s.buffs.immortalShield || 0) > 0) s.buffs.immortalShield--;
        cb.shieldUsed = true;
        c.hp = Math.max(1, Math.round(c.maxHp * 0.20));
        log.push('周身护体仙符轰然亮起，替你硬生生卸下这记绝杀重击并稳住真元！');
        s.scene.fx = 'heal';
        this.emit();
        return;
      }
      if (!cb.nonLethal && !cb.shieldUsed && ((s.buffs.shield || 0) > 0 || hasItem(s, 'huxin_fu'))) {
        cb.shieldUsed = true;
        if ((s.buffs.shield || 0) > 0) {
          s.buffs.shield--;
          if ((s.buffs.immortalShield || 0) > 0) s.buffs.immortalShield--;
        } else {
          removeItem(s, 'huxin_fu', 1);
        }
        c.hp = Math.max(1, Math.round(c.maxHp * 0.18));
        log.push('怀中护心符轰然碎裂，一道金光替你挡下必杀一击（每战仅可免死一次）。');
        s.scene.fx = 'heal';
        this.emit();
        return;
      }
      const onLose = cb.onLose;
      const killer = cb.enemy?.name || '';
      s.combat = null;
      s.scene = { id: 'hub', result: null };
      if (onLose) {
        if (!onLose.ending) c.hp = Math.max(1, Math.round(c.maxHp * 0.12));
        this.resolveOutcome(onLose, log);
        if (!onLose.ending && c.hp <= 0) c.hp = 1;
        this.afterAction();
      } else {
        const cause = { kind: 'combat', enemy: killer, scene: { title: `斗法 · ${killer}`, text: [...log.slice(-4), '你没能再站起来。'].join('\n\n') } };
        this.finishEnding(this.pickNaturalEnding(cause), cause);
      }
      this.emit();
      return;
    }

    if (cb.turn > (cb.maxTurns || 40)) {
      const onLose = cb.onLose;
      const returnTo = cb.returnToOnFlee || 'hub';
      const returnMeta = cb.returnMetaOnFlee || null;
      log.push(`【久战力竭】双方缠斗逾 ${cb.maxTurns || 40} 合仍未分胜负。`);
      s.combat = null;
      if (cb.onDraw) {
        this.resolveOutcome(cb.onDraw, log);
      } else if (onLose && !onLose.ending) {
        this.resolveOutcome({
          ...onLose,
          text: `双方激战逾 ${cb.maxTurns || 48} 合未能破局，按试炼与榜单规矩判挑战未竟。`,
        }, log);
      } else {
        s.scene = {
          id: returnTo,
          ...(returnMeta || {}),
          result: {
            text: `你与${e.name}鏖战数十合难分高下，各自卖个破绽收招退开。`,
            lines: log.slice(-2),
            returnTo,
            returnMeta,
          },
        };
      }
      this.afterAction();
      this.emit();
      return;
    }
    this.emit();
  }

  /* ---------------- 结局 / 成就（跨世死亡计数 + 成就换轮回点） ---------------- */

  canOfferAdRevive(cause = null) {
    const s = this.state;
    if (!s || s.flags?.finished || s.flags?.adRevived) return false;
    if (!this.isAdReady()) return false;
    return ['combat', 'wound', 'tribulation', 'demon'].includes(cause?.kind);
  }

  buildReviveOfferNode() {
    const s = this.state;
    const pd = s.pendingDeath || {};
    const causeText = {
      combat: `你与${pd.cause?.enemy || '强敌'}一战力竭重创，生机将绝`,
      wound: '经脉寸断、气血枯竭，眼前已渐归沉暗',
      tribulation: `冲击${REALMS[s.char.realm]?.name || '高境'}天劫失手，紫雷贯体，道躯濒临崩解`,
      demon: '心魔破关反噬，神识将要坠入无尽幻魇',
    }[pd.cause?.kind] || '性命垂危，一息尚存';
    const lastSnippet = pd.lastText ? `\n\n${pd.lastText}` : '';
    return {
      id: 'reviveOffer',
      title: '一线生机 · 逆天改命',
      text: `${causeText}。${lastSnippet}\n\n冥冥之中似有一缕紫气垂落——此刻可借「逆天改命」秘法保住此世修为与家当原地生还，亦可顺应天命直接结算轮回积分。\n\n（每世仅限 1 次，不看视频完全不影响正常轮回结算）`,
      choices: [
        {
          label: '逆天改命 · 看视频原地复活',
          hint: '满血满蓝复原、清伤压魔，保住本世修为与所有宝物（每世限 1 次）',
          action: 'adRevive',
          effect: 'primary',
        },
        {
          label: '顺应天命，步入轮回',
          hint: '直接进入终局评定与轮回积分结算',
          action: 'declineRevive',
        },
      ],
    };
  }

  act_adRevive(ch = {}) {
    if (ch?.params?.rewarded === true) return this.applyAdRevive();
    return { needAd: 'revive' };
  }

  act_declineRevive() {
    const s = this.state;
    const pd = s?.pendingDeath;
    if (!pd) return this.finishEnding(this.pickNaturalEnding({ kind: 'wound' }), { kind: 'wound' }, { skipReviveOffer: true });
    s.pendingDeath = null;
    return this.finishEnding(pd.endingId, pd.cause, { skipReviveOffer: true, fallbackLastScene: pd.lastScene || null });
  }

  applyAdRevive() {
    const s = this.state;
    const pd = s?.pendingDeath;
    if (!s || s.flags.finished || s.flags.adRevived || !pd) return { error: '当前无法触发逆天改命' };
    const c = s.char;
    const wasTrib = pd.cause?.kind === 'tribulation' || Boolean(s.tribulation || s.flags['渡劫失败']);
    s.flags.adRevived = true;
    s.pendingDeath = null;
    s.combat = null;
    s.faceSlap = null;
    const notes = ['气血与灵力已回满', '所有内伤已尽数化解'];
    if (wasTrib && c.realm > 0) {
      s.tribulation = null;
      delete s.flags['渡劫失败'];
      c.realm = Math.max(0, c.realm - 1);
      c.layer = Math.max(0, (REALMS[c.realm]?.layers || 1) - 1);
      const fullExp = needExp(c);
      if (Number.isFinite(fullExp)) c.exp = fullExp;
      if (c.realmQualities) {
        for (let r = c.realm + 1; r < REALMS.length; r++) delete c.realmQualities[r];
      }
      if (c.realm < 2) c.goldenCoreQuality = null;
      if (c.realm < 1) c.daoBaseQuality = null;
      // 审计修复（P0-1/v9.5）：逆天改命归还本次渡劫失稳扣掉的寿元、消耗的破境专丹与重大顿悟
      if (pd.tribLifespanLost) {
        c.bonusLifespan = (c.bonusLifespan || 0) + pd.tribLifespanLost;
        notes.push(`天劫所损寿元已如数追回（+${Math.round(pd.tribLifespanLost / 12)} 年）`);
      }
      if (pd.tribConsumedPillId && ITEM_BY_ID[pd.tribConsumedPillId]) {
        addItem(s, pd.tribConsumedPillId, 1);
        notes.push(`护道破境丹「${ITEM_BY_ID[pd.tribConsumedPillId].name}」完好归还储物袋`);
      }
      if (pd.tribConsumedEpiphany && !s.buffs?.majorEpiphany) {
        s.buffs = s.buffs || {};
        s.buffs.majorEpiphany = pd.tribConsumedEpiphany;
        notes.push('紫气护住识海，「重大顿悟」得以保全');
      }
      s.buffs = s.buffs || {};
      s.buffs.postReviveBless = true;
      notes.push('【劫后余生】紫气余韵护道：下次大境冲关成算 +15%、天劫全重雷威 -12%');
      notes.push(`天劫已散，安然保住${realmLabel(c)}修为，可整备后再冲关`);
    }
    if ((c.demon || 0) > 30) {
      c.demon = 30;
      notes.push('心魔已强行镇压至 30');
    }
    c.injuries = 0;
    recomputeDerived(c);
    // 审计修复（P0-1）：写入持久化 lifespanFloor，后续任何 recomputeDerived 均不再把紫气续命抹回老死！
    if (c.age >= c.lifespan) {
      const deficit = (c.age - c.lifespan) + 60;
      const denom = Math.max(0.25, Math.max(0.4, c.mofaMult || 1) * (jieshuMods(c.jieshu || 0).lifespanMult || 1));
      c.bonusLifespan = (c.bonusLifespan || 0) + Math.ceil(deficit / denom);
      c.lifespanFloor = Math.max(c.lifespanFloor || 0, c.age + 60);
      recomputeDerived(c);
      notes.push('紫气续命，保住至少五载余寿以备重整道途');
    }
    c.hp = c.maxHp;
    c.mp = c.maxMp;
    let returnTo = wasTrib || pd.cause?.kind === 'demon' || pd.cause?.kind === 'wound' ? 'cave' : 'hub';
    if (s.delve) {
      notes.push(...this.bankDelveHaul(1, false));
      returnTo = 'regionHub';
    }
    this.pushLog(`${formatWorldYear(worldYear(s), true)}，逆天改命于绝境生还`);
    s.scene = {
      id: returnTo,
      result: {
        text: '紫气垂落识海，断脉重续，散逸的真元重新归于丹田。你睁开双眼，劫后余生，一身修为与宝物分毫未失。',
        lines: notes,
        fx: 'breakthrough',
        returnTo,
      },
    };
    this.emit();
    return { ok: true, revived: true };
  }

  act_adLifespanExtend(ch = {}) {
    if (ch?.params?.rewarded === true) return this.applyAdLifespanExtend();
    return { needAd: 'lifespan_extend' };
  }

  applyAdLifespanExtend() {
    const s = this.state;
    if (!s || s.flags.finished) return { error: '此生已尽' };
    if (s.flags.adLifespanExtended) return { error: `本世已借寿 ${AD_LIFESPAN_MAX_PER_RUN} 次，天地不再垂怜` };
    const c = s.char;
    const alertLvl = lifespanAlert(c).level;
    if (alertLvl !== 'warn' && alertLvl !== 'critical') return { error: '尚未到寿元预警之时' };
    const extendYears = Math.max(25, Math.min(300, Math.round((REALMS[c.realm]?.lifespan || 120) * 0.25)));
    const extendMonths = extendYears * 12;
    const denom = Math.max(0.25, Math.max(0.4, c.mofaMult || 1) * (jieshuMods(c.jieshu || 0).lifespanMult || 1));
    c.bonusLifespan = (c.bonusLifespan || 0) + Math.ceil(extendMonths / denom);
    c.lifespanFloor = Math.max(c.lifespanFloor || 0, Math.max(c.lifespan, c.age) + extendMonths);
    c.injuries = 0;
    s.flags.adLifespanExtended = true;
    s.buffs = s.buffs || {};
    s.buffs.lifespanEpiphanyUntil = c.age + 120;
    recomputeDerived(c);
    c.hp = c.maxHp;
    c.mp = c.maxMp;
    const back = s.scene?.id === 'cave' ? 'cave' : 'hub';
    this.pushLog(`${formatWorldYear(worldYear(s), true)}，向天借寿 +${extendYears} 年`);
    s.scene = {
      id: back,
      result: {
        text: `你以道心燃魂，强行自天地残阳间截取一缕生机！枯竭的经脉重焕生机，白发竟复黑数缕——硬生生抢回 ${extendYears} 载寿元，并借生死一线之感踏入十年悟道提速之境！`,
        lines: [`向天借寿成功：寿元 +${extendYears} 年（当前上限 ${Math.floor(c.lifespan / 12)} 岁）`, '气血与灵力回满，内伤尽愈，未来十年修炼速度 +25%'],
        fx: 'breakthrough',
        returnTo: back,
      },
    };
    this.emit();
    return { ok: true, extendYears };
  }

  act_adBreakBless(ch = {}) {
    if (ch?.params?.rewarded === true) return this.applyAdBreakBless();
    return { needAd: 'breakthrough_bless' };
  }

  applyAdBreakBless() {
    const s = this.state;
    if (!s || s.flags.finished) return { error: '此生已尽' };
    if (s.scene?.id !== 'breakthrough' || !isRealmMaxLayer(s.char)) return { error: '仅限大境叩关界面开启天机护道' };
    const used = s.counters?.ad_break_bless || 0;
    if (s.buffs?.adBreakBless) return { error: '本次叩关已开启天机护道' };
    if (used >= AD_BREAK_BLESS_MAX_PER_RUN) return { error: `本世天机护道已用满 ${AD_BREAK_BLESS_MAX_PER_RUN} 次` };
    s.buffs = s.buffs || {};
    s.counters = s.counters || {};
    s.buffs.adBreakBless = true;
    s.counters.ad_break_bless = used + 1;
    this.pushLog(`${formatWorldYear(worldYear(s), true)}，叩关前启「天机护道」`);
    this.emit();
    return { ok: true, remaining: AD_BREAK_BLESS_MAX_PER_RUN - s.counters.ad_break_bless };
  }

  /**
   * v9.13 洞府积蓄：界面在玩家回到游戏时调用，按现实时间记下离开了多久（最多攒 12 小时）。
   * 时间往回拨、离开不到半小时都不记。只记账，不发东西；回主界领取。
   */
  accrueOffline(now = Date.now()) {
    const s = this.state;
    if (!s || s.flags.finished || !s.char) return 0;
    const last = Number(s.lastSeenAt) || 0;
    // 记账起点只往后走：手机时间往回拨时不改写，防止来回拨时间反复刷
    if (last && now <= last) return 0;
    s.lastSeenAt = now;
    if (!last) return 0;
    const hours = (now - last) / 3600000;
    if (hours < OFFLINE_MIN_HOURS) return 0;
    s.offline = { hours: Math.min(OFFLINE_MAX_HOURS, (Number(s.offline?.hours) || 0) + hours) };
    return s.offline.hours;
  }

  markSeen(now = Date.now()) {
    const s = this.state;
    if (s && !s.flags.finished) s.lastSeenAt = Math.max(Number(s.lastSeenAt) || 0, now);
  }

  /** 眼下能领的洞府积蓄（没有就 null）：每小时折一个月的修炼，另有法则感悟（境界越高越多）和一小份灵石。 */
  offlineReward() {
    const s = this.state;
    const h = Number(s?.offline?.hours) || 0;
    if (!s || s.flags.finished || h < OFFLINE_MIN_HOURS) return null;
    // 每小时折寿元的千分之二点五那么久的修炼（炼气约三四个月，元婴以后几年），12 小时最多约折寿元的 3%；修为按实际小时数算，已满时照实显示为 0
    const perHour = Math.max(1, (Number(s.char.lifespan) || 0) * 0.0025);
    const months = h * perHour;
    const need = needExp(s.char);
    const room = s.char.realm >= REALMS.length - 1 ? 0 : (Number.isFinite(need) ? Math.max(0, need - (s.char.exp || 0)) : Infinity);
    const rawExp = Math.max(1, Math.round(monthlyExp(s) * months));
    const exp = Math.min(rawExp, room);
    const stones = Math.max(10, Math.round(fortifyCost(s.char) * 0.02 * h));
    const lawExp = Math.max(1, Math.round(h * 2 * Math.max(1, (s.char.realm || 0) - 3)));
    const hoursText = h >= 1 ? `${Math.floor(h)} 小时` : `${Math.round(h * 60)} 分钟`;
    const expAd = Math.min(rawExp * 2, room);
    const monthsText = months < 12 ? `${Math.max(1, Math.round(months))} 个月` : `${Math.round(months / 12 * 10) / 10} 年`;
    return { hours: h, months, monthsText, exp, expAd, expFull: room <= 0, stones, lawExp, hoursText };
  }

  act_claimOffline(ch = {}) {
    const s = this.state;
    const r = this.offlineReward();
    if (!r) return { error: '眼下没有可领的洞府积蓄' };
    if (ch?.params?.ad === true && ch?.params?.rewarded !== true) return { needAd: 'offline_double' };
    const mult = ch?.params?.rewarded === true ? 2 : 1;
    s.offline = null;
    const got = gainExp(s, mult > 1 ? r.expAd : r.exp);
    s.char.stones += r.stones * mult;
    const lawLines = gainLawExp(s, r.lawExp * mult);
    s.stats.offlineClaims = (s.stats.offlineClaims || 0) + 1;
    s.scene = { id: 'hub', result: {
      text: `你不在的这 ${r.hoursText}，洞府的聚灵阵一直开着，灵气一点点渗进经脉，抵得上闭关${mult > 1 ? '两倍的' : ''}约 ${r.monthsText}。${mult > 1 ? '这回看了视频，多领了一份。' : ''}`,
      lines: [got > 0 ? `修为 +${got.toLocaleString()}` : (s.char.realm >= REALMS.length - 1 ? '已是极境，修为不再涨' : '修为已满，这回没再涨（先去突破）'), ...lawLines, `灵石 +${(r.stones * mult).toLocaleString()}`, '没有耗费寿元。'],
      returnTo: null,
    } };
    this.emit();
  }

  act_adTribShield(ch = {}) {
    if (ch?.params?.rewarded === true) return this.applyAdTribShield();
    return { needAd: 'tribulation_shield' };
  }

  applyAdTribShield() {
    const s = this.state;
    if (!s || s.flags.finished || s.scene?.id !== 'tribulation' || !s.tribulation) return { error: '仅限天劫之中启用紫霄护道' };
    if (s.flags.adTribShieldUsed) return { error: `本世紫霄护道已用满 ${AD_TRIB_SHIELD_MAX_PER_RUN} 次` };
    const c = s.char;
    const hpAdd = Math.max(1, Math.round(c.maxHp * 0.45));
    const mpAdd = Math.max(1, Math.round(c.maxMp * 0.35));
    c.hp = Math.min(c.maxHp, c.hp + hpAdd);
    c.mp = Math.min(c.maxMp, c.mp + mpAdd);
    s.flags.adTribShieldUsed = true;
    s.tribulation.shieldNextStage = true;
    s.tribulation.logs = s.tribulation.logs || [];
    s.tribulation.logs.push(`【紫霄护道】紫霄清辉垂落护身：气血 +${hpAdd.toLocaleString()}、灵力 +${mpAdd.toLocaleString()}，本重稳住把握 +25%、雷威 -30%！`);
    s.scene.fx = 'heal';
    this.pushLog(`${formatWorldYear(worldYear(s), true)}，天劫中启「紫霄护道」`);
    this.emit();
    return { ok: true, hpAdd, mpAdd };
  }

  canDoubleEndingKarma() {
    const s = this.state;
    if (!s || !s.flags?.finished || s.flags?.endingKarmaDoubled) return false;
    if (s.runId && (s.meta?.doubledRuns || []).includes(s.runId)) return false;
    return (s.endingReport?.karma?.total || 0) > 0;
  }

  doubleEndingKarmaAfterAd() {
    const s = this.state;
    if (!this.canDoubleEndingKarma()) return { ok: false, reason: '本世已加领过' };
    const bonus = adKarmaBonus(s.endingReport.karma.total);
    if (s.meta.karmaEarned == null) s.meta.karmaEarned = (s.meta.karmaPoints || 0) + spentTotalKarma(s.meta);
    s.meta.karmaPoints = (s.meta.karmaPoints || 0) + bonus;
    s.meta.karmaEarned += bonus;
    s.flags.endingKarmaDoubled = true;
    s.endingReport.doubledBonus = bonus;
    if (s.runId) {
      s.meta.doubledRuns = Array.from(new Set([...(s.meta.doubledRuns || []), s.runId])).slice(-512);
    }
    this.emit();
    return { ok: true, bonus, totalPoints: s.meta.karmaPoints };
  }

  finishEnding(id, cause = null, { skipReviveOffer = false, fallbackLastScene = null } = {}) {
    const s = this.state;
    const ending = ENDING_BY_ID[id] || ENDINGS[ENDINGS.length - 1];
    if (s.flags.finished) return;
    // 战死/伤重/渡劫/心魔陨落且本世未复活过、激励视频可用时，先给玩家「一线生机·逆天改命」选择
    if (!skipReviveOffer && this.canOfferAdRevive(cause)) {
      const prev = s.scene || {};
      const prevNode = prev.id && this.registry.get(prev.id);
      const lastText = cause?.scene?.text
        ? cause.scene.text
        : (prev.result?.text ? formatText(prev.result.text, s) : '');
      const lastScene = cause?.scene?.text
        ? { title: cause.scene.title || '', text: cause.scene.text }
        : (lastText ? { title: prevNode?.title || '', text: lastText } : null);
      s.pendingDeath = {
        endingId: ending.id,
        cause,
        lastText,
        lastScene,
        tribLifespanLost: s.tribulation?.lifespanLostMonths || ((s.tribulation?.failedCount || 0) * 120),
        tribConsumedEpiphany: s.tribulation?.consumedEpiphany || null,
        tribConsumedPillId: s.tribulation?.consumedPillId || null,
      };
      s.char.hp = Math.max(0, s.char.hp);
      s.scene = { id: 'reviveOffer', result: null };
      this.emit();
      return;
    }
    // 生平评定在标记结束之前算（trackLife 结束后不再记）
    const review = buildLifeReview(s, cause || { kind: s.char.hp <= 0 ? 'wound' : 'old_age' });
    // 临终那一幕（事件结果、战报）别被结局画面吞掉，留到结局里先交代
    const prev = s.scene || {};
    const prevNode = prev.id && this.registry.get(prev.id);
    const lastText = prev.result?.text ? formatText(prev.result.text, s) : '';
    // 只有死在这一幕里（战死、伤重、渡劫、事件致死、心魔）才交代；寿终、兵解时上一件事和死无关
    const diedHere = ['combat', 'wound', 'tribulation', 'event', 'demon'].includes(review.cause?.kind);
    review.lastScene = fallbackLastScene
      || (cause?.scene?.text
        ? { title: cause.scene.title || '', text: cause.scene.text }
        : (diedHere && lastText ? { title: prevNode?.title || '', text: lastText } : null));
    if (review.cause) delete review.cause.scene;
    s.pendingDeath = null;
    s.flags.finished = true;
    s.flags.endingId = ending.id;
    // 结局条件已经判过；人物栏别显示负的气血
    s.char.hp = Math.max(0, s.char.hp);
    s.scene = { id: 'ending', result: null };
    const firstTime = !s.meta.unlockedEndings.includes(ending.id);
    if (firstTime) s.meta.unlockedEndings.push(ending.id);
    s.meta.runs = (s.meta.runs || 0) + 1;
    s.meta.totalDeaths = (s.meta.totalDeaths || 0) + 1;
    // v9：轮回积分 = 保底 + 境界 + 一世评等 + 修道年岁 + 改写史册 + 首见结局 + 凡骨挑战，再乘劫数与轮回印记倍率
    // 防刷守门：入世未深（不足 5 载且未筑基零斩敌）主动兵解不给保底；同一世读档反复终局不重复发基础分（仅保留新结局首见奖励）
    const settledRealm = (s.tribulation || s.flags['渡劫失败']) ? Math.max(0, (s.char.realm || 0) - 1) : (s.char.realm || 0);
    const settledRuns = Array.isArray(s.meta.settledRuns) ? s.meta.settledRuns : [];
    s.meta.settledRunKarma = (s.meta.settledRunKarma && typeof s.meta.settledRunKarma === 'object' && !Array.isArray(s.meta.settledRunKarma))
      ? s.meta.settledRunKarma
      : {};
    const repeatRun = Boolean(s.runId && settledRuns.includes(s.runId));
    const hasRecordedMax = Boolean(s.runId && Object.prototype.hasOwnProperty.call(s.meta.settledRunKarma, s.runId));
    const prevMaxBase = hasRecordedMax ? Number(s.meta.settledRunKarma[s.runId] || 0) : (repeatRun ? 999999 : 0);
    const earlyBingjie = cause?.kind === 'bingjie'
      && worldYear(s) < 5
      && settledRealm === 0
      && (s.stats?.kills || 0) === 0
      && (s.rewrites || []).length === 0;
    const karma = endingKarma({
      ending,
      firstTime,
      realm: settledRealm,
      jieshu: s.char.jieshu || 0,
      pureMortal: s.char.goldenFingerId === 'gf_none',
      pureMortalAscended: isGoldenFingerAscended(s, 'gf_none'),
      lifeScore: review.total,
      years: worldYear(s),
      rewrites: (s.rewrites || []).length,
      meta: s.meta,
      earlyBingjie,
      repeatRun,
      prevMaxBase,
      marks: markCount(s),
      transcend: ending.id === 'e_transcend',
      designatePenalty: s.flags.rootDesignated?.penalty || 0,
    });
    // v9.13 每日机缘按「一世最多拿到的轮回点」折算（不含首见结局的一次性奖励），只升不降
    s.meta.bestLifeKarma = Math.max(Number(s.meta.bestLifeKarma) || 0, Math.max(0, (karma.total || 0) - (karma.first || 0)));
    // v9.13 险渡次数：这一世第一次结算时才并进存档（同一世读档再结算不重复记）
    if (!repeatRun && Number(s.counters.hardTribRun) > 0) s.meta.hardTribWins = (Number(s.meta.hardTribWins) || 0) + Number(s.counters.hardTribRun);
    if (s.meta.karmaEarned == null) s.meta.karmaEarned = (s.meta.karmaPoints || 0) + spentTotalKarma(s.meta);
    if (karma.total > 0) {
      s.meta.karmaPoints = (s.meta.karmaPoints || 0) + karma.total;
      s.meta.karmaEarned += karma.total;
    }
    // 试玩修复：零分的一世不占结算记录（防止开一堆空号把高分那一世挤出记录、读档再结算一遍）；记录上限 512
    if (s.runId && ((karma.rawBase || 0) > 0 || repeatRun || hasRecordedMax)) {
      if (!repeatRun) s.meta.settledRuns = [...settledRuns, s.runId].slice(-512);
      const curMax = hasRecordedMax ? Number(s.meta.settledRunKarma[s.runId] || 0) : 0;
      s.meta.settledRunKarma[s.runId] = Math.max(curMax, karma.rawBase || 0);
      const keys = Object.keys(s.meta.settledRunKarma);
      if (keys.length > 512) {
        for (const k of keys.slice(0, keys.length - 512)) delete s.meta.settledRunKarma[k];
      }
    }
    const prevJc = s.meta.jieshuCleared ?? -1;
    recordLifeStats(s.meta, s);
    // v9.13 劫数：第一次过某一重劫，另给轮回点
    let jieshuBonus = null;
    const newJc = s.meta.jieshuCleared ?? -1;
    if (newJc > prevJc && newJc >= 1) {
      let add = 0;
      for (let j = Math.max(1, prevJc + 1); j <= newJc; j++) add += jieshuFirstClearKarma(j);
      if (add > 0) {
        if (s.meta.karmaEarned == null) s.meta.karmaEarned = (s.meta.karmaPoints || 0) + spentTotalKarma(s.meta);
        s.meta.karmaPoints = (s.meta.karmaPoints || 0) + add;
        s.meta.karmaEarned += add;
        jieshuBonus = { level: newJc, karma: add };
      }
    }
    const unlocks = refreshUnlocks(s.meta);
    s.endingReport = { firstTime, karma, unlocks, review, jieshuBonus };
    // v9.13 今日一世：记成绩，当天第一次走完给轮回点
    if (s.flags.dailyLife) s.endingReport.daily = recordDailyLife(s.meta, s.flags.dailyLife, review.total, todayKey());
    // v10 轮回余泽：凡界走完一世，仙身得一点道行（每天最多两世；同一世读档再结算不重复）
    if (s.meta.xian && !repeatRun) s.endingReport.xianDx = lifeBonus(s.meta.xian, review.total, Date.now());
    // 历世最高分（只作展示）
    const prevBest = s.meta.bestLifeScore || null;
    review.prevBest = prevBest;
    if (!prevBest || review.total > prevBest.total) s.meta.bestLifeScore = { total: review.total, cycle: s.meta.cycle || 1 };
    s.stats.deaths++;
    this.pushLog(`结局：${ending.name}`);
    this.checkAchievements();
    this.emit();
  }

  buildEndingNode() {
    const s = this.state;
    const ending = ENDING_BY_ID[s.flags.endingId] || ENDINGS[ENDINGS.length - 1];
    const rep = s.endingReport || {};
    const slots = totalLegacySlots(s.meta, s.char.jieshu || 0);
    const picked = s.legacyPicks || [];
    const opts = s.flags.dailyLife ? [] : legacyOptions(s);
    const lines = [
      formatText(ending.text, s),
      '',
      rep.firstTime ? '（新收录结局）' : '',
      rep.karma ? `此世轮回积分 +${rep.karma.total}${rep.karma.first ? `（含首见结局 +${rep.karma.first}）` : ''} · 现有可用 ${s.meta.karmaPoints || 0} 点` : '',
      rep.unlocks?.length ? `里程碑免费解锁：${rep.unlocks.join('、')}` : '',
      rep.jieshuBonus ? `【劫数】第一次过了第 ${rep.jieshuBonus.level} 重劫，轮回点 +${rep.jieshuBonus.karma}${rep.jieshuBonus.level < JIESHU_MAX ? `，可以试第 ${rep.jieshuBonus.level + 1} 重了（要修到${REALMS[JIESHU_CLEAR_REALM[rep.jieshuBonus.level + 1]]?.name}才算过）` : ''}` : '',
      !rep.jieshuBonus && (s.char.jieshu || 0) > 0 && (s.meta.jieshuCleared ?? -1) < (s.char.jieshu || 0) ? `【劫数】这一世是第 ${s.char.jieshu} 重劫，要修到${REALMS[JIESHU_CLEAR_REALM[s.char.jieshu]]?.name}才算过关。` : '',
      rep.xianDx ? `【轮回余泽】凡界一世千年，仙界不过一年：仙身道行 +${rep.xianDx}` : '',
      rep.daily ? `【今日一世 · ${s.flags.dailyLife}】这一局评分 ${rep.review?.total ?? 0}，今日最佳 ${rep.daily.best}${rep.daily.reward ? `，今日首次走完，轮回点 +${rep.daily.reward}` : rep.daily.late ? '（这一局开得太早，已过了领奖的日子，只记成绩）' : '（今日奖励已领过）'}` : '',
      s.flags.dailyLife ? '今日一世不留遗泽；上一世留下的遗泽还在，下一个正常的一世照样带上。' : '',
      `轮回手札已记 ${Object.keys(s.meta.handbook || {}).length} 件大事 · 结局 ${s.meta.unlockedEndings.length}/${ENDINGS.length}`,
      opts.length ? `\n【轮回遗泽】可带入来世 ${slots} 样（已择 ${picked.length}）：` : '',
    ].filter((x) => x !== '');
    const choices = opts.map((o) => {
      const on = picked.some((p) => p.kind === o.kind && p.id === o.id);
      return {
        label: `${on ? '✓ ' : ''}${o.label}`,
        hint: on ? '已择，再点取消' : (picked.length >= slots ? '名额已满' : '带入来世'),
        action: 'pickLegacy',
        params: { kind: o.kind, id: o.id },
        disabled: !on && picked.length >= slots,
      };
    });
    choices.push(s.flags.dailyLife
      ? { label: '走完今日一世', hint: '轮回点已入账；若之前收着一世，就接着玩那一世，否则回到青石镇重新开始', action: 'reincarnate', effect: 'primary' }
      : { label: '回到第一年重来', hint: '带着轮回手札、轮回点与遗泽回到青石镇重新开始', action: 'reincarnate', effect: 'primary' });
    choices.push({ label: '回看此生', hint: '查看战力、法则与成就总览', action: 'fate' });
    return {
      id: 'ending',
      title: ending.name,
      text: lines.join('\n'),
      choices,
      review: rep.review || null,
      karmaReport: rep.karma || null,
      canDoubleKarma: this.canDoubleEndingKarma(),
      doubledBonus: rep.doubledBonus || 0,
      runAchKarma: s.runAchKarma || 0,
      unlocks: rep.unlocks || [],
      firstTime: Boolean(rep.firstTime),
      endingTier: ending.tier,
      endingSummary: ending.summary || '',
    };
  }

  act_pickLegacy(ch) {
    const s = this.state;
    if (s.flags.dailyLife) return { error: '今日一世不留遗泽' };
    const { kind, id } = ch.params || {};
    const picked = s.legacyPicks || [];
    const idx = picked.findIndex((p) => p.kind === kind && p.id === id);
    if (idx >= 0) picked.splice(idx, 1);
    else if (picked.length < totalLegacySlots(s.meta, s.char.jieshu || 0)) {
      const opt = legacyOptions(s).find((o) => o.kind === kind && o.id === id);
      if (opt) picked.push(opt);
    }
    s.legacyPicks = picked;
    setLegacy(s.meta, picked);
    this.emit();
  }

  act_reincarnate() {
    const s = this.state;
    if (!s) return { reincarnate: true, meta: this.meta };
    if (!s.flags.reincarnated) {
      s.flags.reincarnated = true;
      // 今日一世不算一世：不加世数，免得挂起的那一世回来后把自己刚亲历的事当成「前世手札」
      if (!s.flags.dailyLife) s.meta.cycle = (s.meta.cycle || 1) + 1;
    }
    this.meta = s.meta;
    this.state = null;
    this.emit();
    return { reincarnate: true, meta: this.meta };
  }

  checkAchievements() {
    const s = this.state;
    if (!s) return [];
    s.counters.inventory_kinds = s.char.inventory.length;
    s.counters.techniques = s.char.techniques.length;
    s.counters.titles = s.char.titles.length;
    s.counters.endings_seen = s.meta.unlockedEndings.length;
    s.counters.roots_seen = (s.counters.roots_seen || 0);
    s.counters.laws = Object.values(s.char.laws || {}).reduce((a, b) => a + Number(b || 0), 0);
    s.counters.handbook_size = Object.keys(s.meta?.handbook || {}).length;
    s.counters.max_faction_dread = Math.max(0, ...Object.values(s.factionDread || {}).map(Number));
    // v8：第一纪元终局（五种纪元结局）记进跨世存档
    if (s.flags.e1d_end && !(s.meta.era1Endings || []).includes(s.flags.e1d_end)) {
      s.meta.era1Endings = [...(s.meta.era1Endings || []), s.flags.e1d_end];
    }
    // 渡劫尚未通过或渡劫失败时，按实际已成之境判成就，防止渡劫陨落误解锁「真仙」成就
    const achState = (s.tribulation || s.flags['渡劫失败'])
      ? { ...s, char: { ...s.char, realm: Math.max(0, (s.char.realm || 0) - 1) } }
      : s;
    const ctx = contextOf(achState, this);
    const unlocked = [];
    for (const a of ACHIEVEMENTS) {
      if (s.meta.achievements[a.id] || s.achievements[a.id]) continue;
      let ok = false;
      try { ok = Boolean(compileCondition(a.check)(ctx)); } catch (e) { console.warn('成就条件错误', a.id, e.message); }
      if (ok) {
        this.unlockAchievement(a.id);
        unlocked.push(a);
      }
    }
    return unlocked;
  }

  unlockAchievement(id) {
    const s = this.state;
    const a = ACHIEVEMENT_BY_ID[id];
    if (!a) return null;
    if (s.meta.achievements[id]) return null;
    s.meta.achievements[id] = Date.now();
    s.achievements[id] = true;
    // 成就奖励轮回点：隐藏/天/仙阶直接赐予 + 每累计5项成就额外 +1 轮回点
    let karmaAdd = a.karmaReward || 0;
    const totalAch = Object.keys(s.meta.achievements).length;
    const expectedBuckets = Math.floor(totalAch / 5);
    const grantedBuckets = s.meta.achKarmaGranted || 0;
    if (expectedBuckets > grantedBuckets) {
      karmaAdd += (expectedBuckets - grantedBuckets);
      s.meta.achKarmaGranted = expectedBuckets;
    }
    if (karmaAdd > 0) {
      if (s.meta.karmaEarned == null) s.meta.karmaEarned = (s.meta.karmaPoints || 0) + spentTotalKarma(s.meta);
      s.meta.karmaPoints = (s.meta.karmaPoints || 0) + karmaAdd;
      s.meta.karmaEarned += karmaAdd;
      s.runAchKarma = (s.runAchKarma || 0) + karmaAdd;
    }
    if (this.meta && this.meta !== s.meta) {
      this.meta.achievements[id] = s.meta.achievements[id];
      this.meta.karmaPoints = s.meta.karmaPoints;
      if (s.meta.karmaEarned != null) this.meta.karmaEarned = s.meta.karmaEarned;
      this.meta.achKarmaGranted = s.meta.achKarmaGranted;
    }
    return a.name;
  }

  hasAchievement(id) {
    return Boolean(this.state?.meta.achievements?.[id]);
  }

  /* ---------------- 坊市 / 招徒 ---------------- */

  sellRate() {
    const s = this.state;
    const tradeBonus = sectPerks(s.char).trade ? 0.15 : 0;
    const eraBonus = currentWorldEra(s).sellBonus || 0;
    const raw = Math.min(0.85, 0.55 + tradeBonus + eraBonus * 0.5);
    // 审计修复：折扣叠满时买入价可低于回收价，买卖不耗时即可凭空刷钱。回收价永远不高于自己买入价的九成
    return Math.min(raw, this.shopDiscountMult() * 0.9);
  }

  buildSellNode() {
    const s = this.state;
    const rate = this.sellRate();
    const sellable = s.char.inventory.filter((it) => (ITEM_BY_ID[it.id]?.price || 0) > 0 && it.qty > 0);
    const perPage = 8;
    const totalPages = Math.max(1, Math.ceil(sellable.length / perPage));
    const page = clamp(Number(s.scene.page) || 0, 0, totalPages - 1);
    const slice = sellable.slice(page * perPage, (page + 1) * perPage);
    const choices = slice.map((it) => {
      const def = ITEM_BY_ID[it.id];
      const glut = marketGlutMult(s, it.id);
      const price = Math.max(1, Math.round(def.price * rate * glut));
      return {
        id: `sell_${it.id}`,
        label: `卖 ${def.name} ×1（${price.toLocaleString()} 灵石）`,
        hint: `持有 ${it.qty} 件 · 回收价 ${Math.round(rate * glut * 100)}%${glut < 0.95 ? ' · 这阵子卖得多，掌柜压价' : ''}`,
        action: 'sellItem',
        params: { id: it.id, price, page },
      };
    });
    if (totalPages > 1) {
      if (page > 0) choices.push({ id: 'sell_prev', label: `上一页（${page}/${totalPages}）`, hint: '', action: 'sellMenu', params: { page: page - 1 } });
      if (page < totalPages - 1) choices.push({ id: 'sell_next', label: `下一页（${page + 2}/${totalPages}）`, hint: '', action: 'sellMenu', params: { page: page + 1 } });
    }
    const lowExtras = sellable.filter((it) => {
      const def = ITEM_BY_ID[it.id];
      return def && (def.tier === '凡' || def.tier === '黄') && def.type === '灵材' && it.qty > 2;
    });
    if (lowExtras.length) {
      choices.push({
        id: 'sell_bulk_low',
        label: '卖掉多余的低品灵材',
        hint: '每种保留 2 份备用，其余折价变现',
        action: 'sellBulkLow',
      });
    }
    choices.push({ id: 'back_market', label: '返回商行', hint: '', action: 'marketBack' });
    return {
      id: 'sell',
      title: `出售灵材${totalPages > 1 ? `（第${page + 1}/${totalPages}页）` : ''}`,
      text: `老掌柜拨弄着算盘，只看成色不问来历（按原价 ${Math.round(rate * 100)}% 收）。`,
      choices,
    };
  }

  buildMarketNode() {
    const s = this.state;
    const region = REGION_BY_ID[s.char.regionId] || REGION_BY_ID.qingniu;
    const stock = region.marketItems?.length ? region.marketItems : ['liaoshang_dan', 'huiling_dan', 'yinqi_dan', 'zhuji_dan', 'huxin_fu', 'xuantie', 'leimu'];
    const discount = this.shopDiscountMult();
    const choices = stock
      .map((id) => ITEM_BY_ID[id])
      .filter(Boolean)
      .map((it) => {
        const price = Math.round(it.price * discount);
        return {
          id: `buy_${it.id}`,
          label: `买 ${it.name}（${price.toLocaleString()} 灵石）`,
          hint: `用途：${itemUsageText(it, s.char)}。${it.desc}`,
          action: 'buyItem',
          params: { id: it.id, price },
          disabled: s.char.stones < price,
          reason: `需 ${price.toLocaleString()} 灵石`,
          once: false,
        };
      });
    choices.push({ id: 'sell', label: '出售储物袋灵材', hint: '折价变现灵石', action: 'sellMenu' });
    choices.push({ id: 'back', label: '离开商行', hint: '回市集坊间', action: 'openCity' });
    return {
      id: 'market',
      title: `${region.name} · 灵材商行`,
      text: `商行架上陈列着「${region.name}」当令丹药与奇珍${discount < 0.995 ? `（你买东西比原价便宜 ${Math.round((1 - discount) * 100)}%）` : ''}。\n\n持有灵石：${s.char.stones.toLocaleString()}`,
      choices,
    };
  }

  act_marketBack() {
    this.state.scene = { id: 'market', result: null };
    this.emit();
  }

  act_buyItem(ch) {
    const s = this.state;
    const id = ch.params?.id;
    // 试玩修复：只认本地商行真在卖的货，价格当场重算，不信传进来的数
    const region = REGION_BY_ID[s.char.regionId] || REGION_BY_ID.qingniu;
    const stock = region.marketItems?.length ? region.marketItems : ['liaoshang_dan', 'huiling_dan', 'yinqi_dan', 'zhuji_dan', 'huxin_fu', 'xuantie', 'leimu'];
    if (!ITEM_BY_ID[id] || !stock.includes(id)) return { error: '这里不卖这个' };
    const price = Math.round(ITEM_BY_ID[id].price * this.shopDiscountMult());
    if (s.char.stones < price) return { error: '灵石不够' };
    s.char.stones -= price;
    s.stats.goldSpent = (s.stats.goldSpent || 0) + price;
    addItem(s, id, 1);
    recomputeDerived(s.char);
    s.scene.result = {
      text: `你点清 ${price.toLocaleString()} 枚灵石推过柜台，掌柜将「${ITEM_BY_ID[id].name}」装入封灵玉盒递来。`,
      lines: [`购得 ${ITEM_BY_ID[id].name}`],
      returnTo: 'market',
    };
    this.checkAchievements();
    this.emit();
  }

  act_sellMenu(ch = {}) {
    const s = this.state;
    const sellable = s.char.inventory.filter((it) => (ITEM_BY_ID[it.id]?.price || 0) > 0 && it.qty > 0);
    if (!sellable.length) {
      s.scene.result = { text: '你翻了翻储物袋，眼下并无多余可售之物。', lines: [], returnTo: 'market' };
      this.emit();
      return;
    }
    const page = Math.max(0, Number(ch?.params?.page) || 0);
    s.scene = { id: 'sell', page, result: null };
    this.emit();
  }

  act_sellItem(ch) {
    const s = this.state;
    const { id, page = 0 } = ch.params;
    const def = ITEM_BY_ID[id];
    if (!def) return { error: '没有这件东西' };
    // 价格按当下重算，不信传进来的数
    const price = Math.max(1, Math.round((def.price || 0) * this.sellRate() * marketGlutMult(s, id)));
    if (!removeItem(s, id, 1)) return { error: '没有这件东西' };
    noteMarketSale(s, id);
    s.char.stones += price;
    recomputeDerived(s.char);
    s.scene.result = {
      text: '掌柜验过成色，爽快奉上一袋灵石。',
      lines: [`出售 ${ITEM_BY_ID[id]?.name || id}，灵石 +${price.toLocaleString()}`],
      returnTo: 'sell',
      returnMeta: { page },
    };
    this.checkAchievements();
    this.emit();
  }

  act_sellBulkLow() {
    const s = this.state;
    const rate = this.sellRate();
    let total = 0;
    let count = 0;
    for (const it of [...s.char.inventory]) {
      const def = ITEM_BY_ID[it.id];
      if (!def || !(def.tier === '凡' || def.tier === '黄') || def.type !== '灵材' || it.qty <= 2) continue;
      const sellQty = it.qty - 2;
      if (removeItem(s, it.id, sellQty)) {
        total += Math.round(def.price * rate) * sellQty;
        count += sellQty;
      }
    }
    s.char.stones += total;
    s.scene.result = {
      text: count ? '掌柜拨动算盘清点成箱灵材，将整袋灵石推到你面前。' : '储物袋里没有多余的低品灵材。',
      lines: count ? [`卖出 ${count} 件低品灵材，收入灵石 +${total.toLocaleString()}`] : [],
      returnTo: 'sell',
    };
    this.checkAchievements();
    this.emit();
  }

  buildRecruitNode() {
    const s = this.state;
    const c = s.char;
    const ctx = contextOf(s, this);
    const inCooldown = Boolean(c.sectLeaveUntil && c.age < c.sectLeaveUntil);
    const cooldownM = inCooldown ? Math.max(1, c.sectLeaveUntil - c.age) : 0;
    const cooldownY = inCooldown ? Math.ceil(cooldownM / 12) : 0;
    const cooldownReason = c.sectLeaveReason === 'sanxiu' ? `还需 ${cooldownM} 月` : `还需 ${cooldownY} 年`;
    const cooldownNote = c.sectLeaveReason === 'sanxiu'
      ? `辞别散修未满一年，还需 ${cooldownM} 个月才能另投门户。`
      : `叛离原门户未满五年，还需 ${cooldownY} 年才能再投身。`;
    const entryRank = this.entryRankForRealm(c.realm);
    const alignOrder = { 正: 0, 中: 1, 邪: 2, 散: 3 };
    const eligible = SECTS.filter((sect) => {
      if (sect.id === 'sanxiu') return true;
      try { return compileCondition(sect.requireExpr || 'true')(ctx); } catch { return true; }
    }).sort((a, b) => (alignOrder[a.align] ?? 9) - (alignOrder[b.align] ?? 9));
    const choices = eligible.map((sect) => {
      const banned = Boolean(c.sectBlacklist?.[sect.id]);
      const karmaBlocked = sect.align === '正' && c.karma <= -150;
      return {
        label: `${sect.name}（${sect.align}）${banned ? ' [已除名]' : ''}`,
        hint: banned ? '曾叛离此处，永不录用' : karmaBlocked ? '恶行太多，正道不收' : `${sect.seat.split('·')[0]} · 入门「${sectRankName(sect.id, entryRank, c.gender)}」· ${sect.technique}`,
        action: 'joinSect',
        sectId: sect.id,
        disabled: banned || karmaBlocked || inCooldown,
        reason: banned ? '已被除名' : inCooldown ? cooldownReason : '恶行太多',
      };
    });
    choices.push({ id: 'recruit_later', label: '暂不投身', hint: '以后再说', action: 'backHub' });
    return {
      id: 'recruit',
      title: `投身宗门（合条件 ${eligible.length}/${SECTS.length}）`,
      text: `五域大小仙宗与地方势力林立，以下门户眼下愿收你入门。${entryRank > 0 ? `以你${realmLabel(c)}的修为，入门可破格录用。` : '入门后须从最底层做起，凭功劳与考核逐级晋升。'}${inCooldown ? `\n\n${cooldownNote}` : ''}`,
      choices,
    };
  }

  pushLog(text) {
    const s = this.state;
    if (!text) return;
    s.log.push({ t: text, at: s.char.age });
    if (s.log.length > 500) s.log.shift();
  }

  afterAction() {
    // 遇事若已离场（逃走、读档、被别的场景顶掉）而没结算，就地了结，免得一直挡住大事与剧情触发
    if (this.state?.faceSlap && !this.state.combat && this.state.scene?.id !== 'faceSlap' && this.state.scene?.result?.returnTo !== 'faceSlap') {
      this.state.faceSlap = null;
    }
    const s = this.state;
    if (!s || s.flags.finished || s.pendingDeath || s.scene?.id === 'reviveOffer') return;
    if (s.char.demon >= 100) return this.finishEnding(this.pickNaturalEnding({ kind: 'demon' }), { kind: 'demon' });
    if (isDead(s)) {
      const cause = s.char.hp <= 0 ? { kind: 'wound' } : { kind: 'old_age' };
      return this.finishEnding(this.pickNaturalEnding(cause), cause);
    }
    // 审计修复（P0-10 & P1）：每步推进先清理过期恩怨、演算骨龄榜与活人道友，再统一检测成就（确保道友来信等收益即时触发成就）
    expireGrudges(s);
    this.qingshiForesight(); // v9.13 青史孤笔：提前二十年朱批预警
    // v8.8：同代骨龄天骄随岁月动态成长、超龄换代与抢位施压
    tickYouthBoard(this);
    // v9.2：活人道友与榜单好友同步长岁、修炼、破境（严守灵气铁律）、暮年提醒与飞剑传书
    const friendNotes = tickFriends(this);
    if (friendNotes.length && s.scene.result) {
      s.scene.result.lines = [...(s.scene.result.lines || []), ...friendNotes.slice(0, 2)];
    }
    this.checkAchievements();
    // v9.8.1 多纪元：第一纪元终局落定后，问一句是随纪元落幕，还是活进第二纪元
    if (s.flags.e1d_end && !s.scene.result && worldYear(s) >= 10000 && !eraList(s).length && !s.combat && !s.tribulation && !s.delve && !s.faceSlap) {
      if (s.scene.id !== 'eraEnd') s.scene = { id: 'eraEnd', result: null };
      return;
    }
    const calm = !s.scene.result && !s.combat && !s.tribulation && !s.delve && !s.faceSlap;
    const onSafeHub = (s.scene.id === 'hub' || s.scene.id === 'regionHub' || s.scene.id === 'cave' || s.scene.id === 'expedition');
    // v9.9 千年之势到期：结算道痕（不打断，写进风闻和这一步的结果里）
    if (tideDueSettle(s)) {
      const tl = settleTide(s, { localVein: regionVein(s, s.char.regionId), fortify: fortifyCost(s.char) });
      for (const l of tl) { this.pushRumor(l); this.pushLog(`${formatWorldYear(worldYear(s), true)}，${l}`); }
      if (tl.length && s.scene.result) s.scene.result.lines = [...(s.scene.result.lines || []), ...tl];
    }
    if (s.flags['超脱受挫']) {
      delete s.flags['超脱受挫'];
      s.transcend = s.transcend || {};
      s.transcend.losses = (s.transcend.losses || 0) + 1;
      s.transcend.coolUntil = worldYear(s) + 1000;
      const tl = [...applyEffects(s, { lifespan: -6000 }, this.effectCtx()), `【道伤】一千年内不能再破界；界壁也被你打出了裂痕，下次劫威 -10%（最多 -20%）。`];
      if (s.scene.result) s.scene.result.lines = [...(s.scene.result.lines || []), ...tl];
    }
    if (s.flags['破界超脱'] && calm) {
      return this.finishEnding('e_transcend', { kind: 'transcend' });
    }
    // v9.8.1 第二纪元起：新纪元导语、每千年一次大势、满一万年纪元落幕
    const eraRec = currentEraRec(s);
    // v9.9 第一纪元也有千年关口（元婴以后；第 1600、2600……9600 年），只给势，不记纪元结局的票
    if (!eraRec && tidesOn(s) && calm && onSafeHub && worldYear(s) < 10000 && c0Realm(s) >= TIDE_MIN_REALM && !s.flags.e1d_end) {
      const idx = Math.floor((worldYear(s) - 1600) / 1000);
      if (idx >= 0 && idx < 9 && idx >= (s.counters.e1_tides || 0)) {
        s.counters.e1_tides = idx;
        s.scene = { id: 'eraTide', result: null };
        return;
      }
    }
    if (eraRec && calm && onSafeHub) {
      if (!eraRec.intro) { s.scene = { id: 'eraIntro', result: null }; return; }
      if (worldYear(s) >= eraRec.no * ERA_LEN) { s.scene = { id: 'eraEnd', result: null }; return; }
      if (tideDue(s, eraRec)) { skipMissedTides(s, eraRec); s.scene = { id: 'eraTide', result: null }; return; }
      const hapIdx = happeningDueIdx(s, eraRec);
      if (hapIdx >= 0) { eraRec.haps = hapIdx; s.scene = { id: 'eraHap', result: null }; return; }
    }
    if (worldYear(s) >= 10000 && !s.flags.e1d_end && calm && onSafeHub && s.scene.id !== 'e1d_b100_finale') {
      const finNode = this.registry.get('e1d_b100_finale');
      if (finNode) {
        const preface = beginHistoryEvent(s, finNode);
        this.openScene('e1d_b100_finale');
        if (preface) s.scene.preface = preface;
        return;
      }
      s.flags.e1d_end = 'era1_xiezuo';
      return this.finishEnding(this.pickNaturalEnding({ kind: 'era_end' }), { kind: 'era_end' });
    }
    // v9.9 大劫排期：结丹以后排下一劫；到期前几十年劫象初现；到期不管在做什么都会来
    if (calamityOn(s) && c0Realm(s) >= 2) {
      if (!s.calamity) scheduleCalamity(s, this.rng);
      const cal = s.calamity;
      const localV = regionVein(s, s.char.regionId);
      if (!cal.type && s.char.age >= cal.at - cal.lead * 12) {
        delete s.flags.gcprep_scout;
        foreshadow(s, this.rng, localV);
        const def = GC_TYPES[cal.type];
        const msg = `【劫象】约 ${yearsUntil(s)} 年后，大劫「${def.name}」将至。${def.omen}可在洞府「大劫筹备」里提前准备。`;
        this.pushRumor(msg);
        this.pushLog(`${formatWorldYear(worldYear(s), true)}，劫象初现：${def.name}`);
        if (s.scene.result) s.scene.result.lines = [...(s.scene.result.lines || []), msg];
      }
      if (cal.type && s.char.age >= cal.at && calm && onSafeHub) {
        if ((s.char.lifespan || 0) - s.char.age < 60 * 12) {
          cal.at += 20 * 12; // 余寿太短不来，免得保命选项一折寿就寿终
        } else {
          const threat = calamityThreat(s, localV);
          s.flags.__gcThreat = threat;
          if (activeTide(s) && prepStatus(s, localV).every((p) => p.ok)) s.tide.prepFull = true;
          s.calamityLast = cal.type;
          s.counters.great_calamities = (s.counters.great_calamities || 0) + 1;
          const node = this.registry.get(GC_TYPES[cal.type].event);
          delete s.calamity;
          if (node) {
            this.openEvent(node);
            s.scene.preface = `【大劫临头 · ${threatWord(threat)}，劫威 ${Math.round(threat * 100)}%】`;
            return;
          }
        }
      }
    }
    // v9.9 内省节点：破大境之后、心魔首次越过七十，各来一次（不受冷却限制，每境一次）
    if (calm && onSafeHub) {
      const intro = s.introspection || (s.introspection = {});
      if (!Number.isFinite(intro.lastRealm)) intro.lastRealm = c0Realm(s);
      let node = null;
      if (c0Realm(s) > intro.lastRealm && c0Realm(s) >= 1) {
        intro.lastRealm = c0Realm(s);
        node = `【破境立心 · 晋入${REALMS[c0Realm(s)]?.name || ''}】`;
      } else if ((s.char.demon || 0) >= 70 && !(intro.demonRealms || []).includes(c0Realm(s))) {
        intro.demonRealms = [...(intro.demonRealms || []), c0Realm(s)];
        node = '【心魔越线】';
      }
      if (node) {
        const ev = pickEvent(s, this.rng, this, 'inner', null, true);
        if (ev) {
          this.openEvent(ev);
          s.scene.preface = s.scene.preface ? `${node}\n\n${s.scene.preface}` : node;
          return;
        }
      }
    }
    // v8 大历史：到年份的大事——不在场则化为风闻，在场则亲历
    const hist = tickHistory(s, this.registry);
    for (const n of hist.notes) {
      this.pushRumor(n);
      if (s.scene.result) s.scene.result.lines = [...(s.scene.result.lines || []), n];
    }
    // 仅在返回主界且无结果弹屏/战斗/天劫/秘境探幽/遇事交锋时才触发主线插播，绝不吞掉刚打开的奇遇或结果文本！
    s.pendingChapter = null;
    if (calm && hist.open && (s.scene.id === 'hub' || s.scene.id === 'regionHub' || s.scene.id === 'cave' || s.scene.id === 'expedition')) {
      const preface = beginHistoryEvent(s, hist.open);
      this.openScene(hist.open.id);
      if (preface) s.scene.preface = preface;
      return;
    }
    if (s.scene.id !== 'hub' || !calm) return;
    const pending = this.pendingStory();
    if (pending) { this.openScene(pending); return; }
    // v9.11 第一纪元后期：化神以后，五域某地要起大事时有人传书相邀（每五十年左右一封，只往后看；排在其他剧情之后）
    if (!currentEraRec(s) && tidesOn(s) && worldYear(s) < 10000 && !s.flags.e1d_end && !travelBlocked(s)) {
      const iv = pickInvite(s, this.registry);
      if (iv) {
        inviteState(s).last = worldYear(s);
        s.scene = { id: 'histInvite', key: iv.history.key, result: null };
      }
    }
  }

  /** 开局：本地第一件大事直接开场（没有就停在主界）。 */
  openFirstHistory() {
    const s = this.state;
    const hist = tickHistory(s, this.registry);
    if (!hist.open) return;
    const preface = beginHistoryEvent(s, hist.open);
    this.openScene(hist.open.id);
    if (preface) s.scene.preface = preface;
  }

  pendingStory() {
    const s = this.state;
    if (!s) return null;
    const ctx = contextOf(s, this);
    for (const t of STORY_TRIGGERS) {
      let ok = false;
      try { ok = Boolean(compileCondition(t.when)(ctx)); } catch (e) { console.warn('剧情触发条件错误', t.id, e.message); }
      if (ok) return t.id;
    }
    return null;
  }

  /** v8：在所有满足条件的结局里，优先落入尚未收录的那一个。 */
  pickNaturalEnding(cause = null) {
    const s = this.state;
    // P0-4：渡劫尚未功成即陨落（含劫中走火入魔）时，非天劫类结局的境界判定按已证得的上一大境算，绝不把大罗天劫死发成大罗飞升
    const failedTrib = Boolean(s.tribulation || s.flags?.['渡劫失败']);
    const evalState = (failedTrib && cause?.kind !== 'tribulation')
      ? { ...s, char: { ...s.char, realm: Math.max(0, (s.char?.realm || 0) - 1) } }
      : s;
    const ctx = contextOf(evalState, this);
    let matches = [];
    for (const e of ENDINGS) {
      try { if (compileCondition(e.condition)(ctx)) matches.push(e); } catch { /* 条件错误由校验脚本报告 */ }
    }
    // 先按死因筛：心魔噬体的人不该拿到「千年一梦」，寿终的人不该拿到「死于非命」
    const kind = cause?.kind;
    if (kind) {
      const want = { demon: 'demon', combat: 'killed', wound: 'killed', tribulation: 'trib', bingjie: 'bingjie' }[kind] || 'other';
      // v9.7 P0-1：真仙~大罗全部 31 个《证道篇》结局（realm >= 9 && priority >= 100）及编年年份窗口结局在兵解时正常命中！
      const isImmortalCertEnding = (e) => (evalState.char?.realm || 0) >= 9 && (e.priority || 0) >= 100;
      const isChronicleWindowEnding = (e) => /\byear\s*\(|\boutcome\s*\(|\bcount\(\s*["']history_rewrites["']\s*\)/.test(String(e.condition || ''));
      const byCause = want === 'bingjie'
        ? matches.filter((e) => {
          const cls = endingCauseClass(e);
          if (cls === 'bingjie') return true;
          if (cls !== 'other') return false;
          return isImmortalCertEnding(e) || isChronicleWindowEnding(e);
        })
        : matches.filter((e) => endingCauseClass(e) === want);
      if (byCause.length) matches = byCause;
      else if (want === 'other') matches = matches.filter((e) => endingCauseClass(e) === 'other');
    }
    if (!matches.length) return pickEnding(s, { ctx, compile: compileCondition }).id;
    const { ending, candidates } = chooseEnding(s.meta, matches);
    s.flags.endingCandidates = candidates.length;
    return ending.id;
  }

  /* ---------------- 存档 ---------------- */

  serialize() {
    const s = this.state;
    const plain = JSON.parse(JSON.stringify(s, (k, v) => (k === 'rng' ? undefined : v)));
    plain.rngState = this.rng.getState();
    plain.version = SAVE_VERSION;
    return plain;
  }
}
