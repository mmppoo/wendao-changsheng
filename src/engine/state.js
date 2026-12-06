import { lawTideMult, markExpMult } from './tides.js';
import { RNG, clamp } from './rng.js';
import {
  REALMS, expToNext, realmLabel, LAWS, LAW_BY_ID, LAW_STAGES,
  DAO_BASE_QUALITIES, GOLDEN_CORE_QUALITIES, REALM_QUALITIES, REALM_QUALITY_LABELS, getRealmQualityDef,
} from '../data/realms.js';
import { ROOT_BY_ID } from '../data/roots.js';
import { ORIGIN_BY_ID } from '../data/origins.js';
import { ORIGIN_INITIAL_MET_NPCS } from '../data/npcs.js';
import { ITEM_BY_ID } from '../data/items.js';
import { SECT_BY_ID, SECT_RANKS, PLAYER_SECT_TEMPLATE, sectRank } from '../data/sects.js';
import { TALENT_BY_ID } from '../data/talents.js';
import {
  META_VERSION, talentLevel, talentScale, jieshuMods, migrateMeta, daoGuoLevel, daoGuoEffective,
  freeAttrPointsOf, FREE_ATTR_SINGLE_CAP,
} from './meta.js';
import { ERA1_CHAPTERS, chapterForYear } from '../data/history/chronicle.js';
import { eraLingqi, eraChapter, syncEraTimeline, eraNoOfYear, ERA_LEN } from './eras.js';
import { recoverVeins } from './veins.js';
import { freshCentury1World } from '../data/history/index.js';
import { GOLDEN_FINGER_BY_ID, PET_BY_ID } from '../data/golden_fingers.js';
import { REGIONS, REGION_BY_ID } from '../data/regions.js';
import { ALL_TECH_BY_ID } from '../data/techniques.js';
import { toStandard, fromStandard } from '../data/powerCurve.js';
export { fromStandard };

export const WUXING_CHAOS_TECH_IDS = ['wt_wuxing_za', 'wt_sanyuan_jue', 'wt_taiji_hun', 'wt_hundun_dao', 'wt_kaishi_hundun'];
export const BODY_SAINT_TECH_IDS = ['wt_tieniu_ti', 'wt_xuanjia_gong', 'wt_jinzhong_ti', 'wt_longxiang_ti', 'wt_jiuzhuan_ti'];

export const SAVE_VERSION = 8; // v8：世界换成宁朝五域，v7 及以前的「进行中的一世」不再载入（跨世进度保留）
export const START_AGE_MONTHS = 16 * 12;
/** 9.8.1 正式上线的时刻（北京时间 2026-12-02 11:00）：这之后开的一世一律按新规矩。 */
export const PACE_V981_CUTOFF_MS = Date.UTC(2026, 11, 2, 3, 0, 0);
let runSeq = 0;

/* ---------------- v8 大历史：年份、篇章、灵气 ---------------- */

/** 第一纪元第几年（每一世都从第 1 年开始，主角 16 岁）。 */
export function yearOf(state) {
  return Math.max(1, Math.floor(((state?.char?.age ?? START_AGE_MONTHS) - START_AGE_MONTHS) / 12) + 1);
}

/** 各章末的灵气（0–100）：照百章总表「修凡消长」逐章累计，起点 50。 */
const LINGQI_BY_CHAPTER = (() => {
  let L = 50;
  return ERA1_CHAPTERS.map((c) => { L = Math.max(0, Math.min(100, L + c.cult * 8)); return L; });
})();

/** 某年的灵气：章内从上一章末值线性过渡到本章末值。 */
export function lingqiAt(year) {
  const y = Math.max(1, year | 0);
  // v9.8.1 多纪元：第二纪元起按纪元母题的灵气曲线走
  if (y > 10000) return eraLingqi(y, LINGQI_BY_CHAPTER[LINGQI_BY_CHAPTER.length - 1]);
  const idx = Math.min(LINGQI_BY_CHAPTER.length - 1, Math.floor((y - 1) / 100));
  const prev = idx === 0 ? 50 : LINGQI_BY_CHAPTER[idx - 1];
  const t = ((y - 1) % 100) / 100;
  return Math.round(prev + (LINGQI_BY_CHAPTER[idx] - prev) * t);
}

/** 灵气的大白话说法（界面只给词，不给数字）。 */
export function lingqiWord(L) {
  if (L >= 85) return '鼎盛';
  if (L >= 65) return '充沛';
  if (L >= 40) return '平常';
  if (L >= 20) return '稀薄';
  if (L > 0) return '将尽';
  return '断绝';
}

/** 外人眼中的修为表象（敛息藏锋时压低一至两个大境界，配合龟息藏锋诀更隐蔽；金仙落幕后不再借凡尘龟息匿迹）。 */
export function perceivedRealmLabel(char) {
  if (!char) return '炼气一层';
  const stance = char.auraStance || 'normal';
  if (stance !== 'hide') return realmLabel(char);
  const stealth = char.goldenFingerId === 'gf_stealth' && !char.gfConcluded;
  const r = char.realm || 0;
  const layer = char.layer || 0;
  if (r === 0) {
    if (stealth || layer <= 3) return '炼气一层';
    return '炼气二层';
  }
  if (r === 1) return stealth ? '炼气一层' : '炼气三层';
  if (r === 2) return stealth ? '炼气中期' : '炼气圆满';
  const drop = stealth ? Math.min(3, r) : Math.min(2, r);
  const shown = Math.max(0, r - drop);
  return shown === 0 ? '炼气后期' : `${REALMS[shown].name}初期`;
}

/** 藏修为时别人看到的大境界（数字，炼气类都算 0）。 */
export function perceivedRealmNum(char) {
  if (!char) return 0;
  const r = char.realm || 0;
  if ((char.auraStance || 'normal') !== 'hide' || r <= 2) return (char.auraStance || 'normal') === 'hide' ? 0 : r;
  const stealth = char.goldenFingerId === 'gf_stealth' && !char.gfConcluded;
  return Math.max(0, r - (stealth ? Math.min(3, r) : Math.min(2, r)));
}

/** 冲击某一大境所需的天地灵机（平滑化神与三仙境曲线，使灵潮峰值配合洞府/法则清晰可达）。 */
export const LINGQI_FOR_REALM = [0, 10, 30, 45, 62, 72, 78, 82, 85, 86, 88, 90, 92];

/** 洞府聚灵大阵各阶提供的冲关局部灵气补正（凡间 1~9 阶，仙境开放 10~12 阶仙脉洞天）。 */
export const CAVE_LINGQI_BONUS = [0, 0, 4, 8, 12, 16, 22, 28, 34, 42, 50, 58, 68];

/** 各地界地脉福地提供的冲关局部灵机补正（严格对齐 REGIONS 8 域 ID）。 */
export const REGION_LINGQI_BONUS = {
  qingniu: 0,
  luoxia: 1,
  yaosen: 3,
  guixu: 6,
  beihuang: 5,
  zhongzhou: 8,
  kunlun: 9,
  jiuxiao: 10,
};

export function realmCapByLingqi(L) {
  let cap = 0;
  for (let r = 0; r < LINGQI_FOR_REALM.length; r++) if (L >= LINGQI_FOR_REALM[r]) cap = r;
  return cap;
}

/**
 * 计算玩家冲击下一大境时的局部灵机与三路破局条件：
 * 1. 顺天破境：当世天地灵气 L >= needLingqi
 * 2. 聚灵阵强破：洞府聚灵阵 + 护山聚灵阵 + 地脉福地叠加后的局部灵机 >= needLingqi（末法 L <= 10 时需更高造诣）
 * 3. 重大顿悟 / 法则大成以道强破：怀有「重大顿悟」状态，或任意天地法则达高阶（冲化神需大成、冲炼虚及以上需圆满）
 */
/** v9.8.1：洞府聚灵阵阶数受境界约束（凡境：境界序号 + 3，真仙后逐境开放），不能靠堆灵石绕过天地灵气的时代起伏。已建成的不降级。 */
export function caveCapForRealm(realm) {
  const r = realm || 0;
  return r >= 9 ? Math.min(12, r + 1) : Math.min(9, r + 3);
}

export function breakthroughLingqiPlan(state) {
  const c = state?.char;
  const atMaxRealm = (c?.realm || 0) >= REALMS.length - 1;
  const nextRealm = Math.min(REALMS.length - 1, (c?.realm || 0) + 1);
  const worldLingqi = lingqiAt(yearOf(state));
  const needLingqi = atMaxRealm ? 0 : (LINGQI_FOR_REALM[nextRealm] ?? 0);
  const maxCave = (c?.realm || 0) >= 9 ? 12 : 9;
  const caveLvl = clamp(Number(c?.caveLevel) || 1, 1, maxCave);
  const caveBonus = CAVE_LINGQI_BONUS[caveLvl] || 0;
  const sectBonus = c?.sectId === 'player_sect'
    ? clamp(Number(c?.playerSectLevel) || 1, 1, 8) * 2
    : (c?.sectId && c.sectId !== 'sanxiu' && (c.sectRank || 0) >= 3 ? 3 : 0);
  const regionBonus = REGION_LINGQI_BONUS[c?.regionId] || 0;
  const localBonus = caveBonus + sectBonus + regionBonus;
  const effectiveLingqi = worldLingqi + localBonus;
  const naturalEnough = atMaxRealm || worldLingqi >= needLingqi;
  // 末法绝灵（L <= 10）时单靠聚灵阵极难凭空生灵，仍允许 9 阶阵+宗门/福地或顿悟/法则破境
  const arrayEnough = !naturalEnough && effectiveLingqi >= needLingqi && (worldLingqi > 10 || caveLvl >= 9);
  const hasEpiphany = Boolean(state?.buffs?.majorEpiphany);
  const neededLawStage = nextRealm <= 4 ? 4 : 5; // v9.3 提升难度：以道强破化神及以下需「登峰造极(4)」，强破炼虚及以上需「法则圆满(5)」
  const lawStageEnough = !naturalEnough && !atMaxRealm && maxLawLevel(c) >= neededLawStage;

  // v9.5 审计修复：按天劫反噬由轻到重优先选择破局路数（重大顿悟 +8% < 法则以道引灵 +18% < 聚灵阵强抽 +30%），绝不让升级洞府反而加害玩家！
  let bypassMode = null;
  let bypassLabel = '';
  if (!naturalEnough) {
    if (hasEpiphany) {
      bypassMode = 'epiphany';
      bypassLabel = `重大顿悟「${state.buffs.majorEpiphany.title || '太虚明心'}」`;
    } else if (lawStageEnough) {
      bypassMode = 'law';
      bypassLabel = `法则${LAW_STAGES[maxLawLevel(c)]}·以道引灵`;
    } else if (arrayEnough) {
      bypassMode = 'array';
      bypassLabel = `${caveLvl}阶聚灵大阵${sectBonus ? '与宗门大阵' : ''}${regionBonus >= 4 ? '借地脉' : ''}强聚灵机`;
    }
  }

  // 推算还需把洞府聚灵阵升到几阶才能达标（给玩家明确的目标指引）；只在当前境界能建到的阶数里找，免得指向一个升不上去的阶数
  let neededCaveLevel = null;
  if (!naturalEnough && !arrayEnough) {
    for (let lvl = caveLvl + 1; lvl <= Math.min(maxCave, caveCapForRealm(c?.realm)); lvl++) {
      if (worldLingqi + CAVE_LINGQI_BONUS[lvl] + sectBonus + regionBonus >= needLingqi && (worldLingqi > 10 || lvl >= 9)) {
        neededCaveLevel = lvl;
        break;
      }
    }
  }

  return {
    atMaxRealm,
    nextRealm,
    worldLingqi,
    needLingqi,
    caveLvl,
    caveBonus,
    sectBonus,
    regionBonus,
    localBonus,
    effectiveLingqi,
    naturalEnough,
    arrayEnough,
    hasEpiphany,
    lawStageEnough,
    neededLawStage,
    canBypassLingqi: Boolean(bypassMode),
    bypassMode,
    bypassLabel,
    neededCaveLevel,
  };
}

/** 检测此纪余年（至本纪元末）天地灵气是否还能自然回升至支撑目标境界。 */
export function hasFutureLingqiRecovery(state, targetRealm) {
  const need = LINGQI_FOR_REALM[clamp(Number(targetRealm) || 0, 0, LINGQI_FOR_REALM.length - 1)] ?? 0;
  const startYr = yearOf(state);
  const endYr = eraNoOfYear(startYr) * ERA_LEN;
  if (lingqiAt(startYr) >= need) return true;
  for (let y = startYr + 1; y <= endYr; y += 20) {
    if (lingqiAt(y) >= need) return true;
  }
  return lingqiAt(endYr) >= need;
}

/**
 * 当世气象（取代旧的随机「天象纪元」）：由本章与灵气决定。
 * 字段沿用旧接口：speed / breakBonus / veinMult / shopDiscount / sellBonus / combatLoot …
 */
export function currentWorldEra(state) {
  const year = yearOf(state);
  syncEraTimeline(state);
  const ch = (year > 10000 && eraChapter(state, year)) || chapterForYear(year);
  const L = lingqiAt(year);
  const speed = (0.15 + 1.7 * L / 100) - 1;
  const techUp = ch.tech > 0;
  return {
    id: ch.id,
    name: ch.name,
    desc: ch.world,
    chapter: ch,
    lingqi: L,
    speed,
    veinMult: Math.max(0.1, L / 50),
    breakBonus: Math.round((L - 50) / 10),
    shopDiscount: techUp ? 0.08 : 0,
    sellBonus: techUp ? 0.1 : 0,
    alchemy: L >= 70 ? 0.1 : (L < 20 ? -0.2 : 0),
    lawMult: L >= 80 ? 1.3 : 1,
    combatLoot: 0,
  };
}

export function activeDaoGoal(state) {
  if (!state?.char) return { label: '踏入仙途', detail: '先修炼攒修为', priority: 'normal' };
  const c = state.char;
  const life = lifespanAlert(c);
  if (life.level === 'critical') {
    return { label: '大限告急', detail: `余寿仅 ${life.remainYears} 年，需尽快破境或寻延寿丹药`, priority: 'critical' };
  }
  if (c.demon >= 75) {
    return { label: '心魔将要失控', detail: `心魔 ${Math.round(c.demon)}，到 100 会走火入魔而死。立刻静养或服清心丹`, priority: 'critical' };
  }
  const conflict = techAlignmentConflict(c);
  if (conflict.conflict) {
    return { label: '真气相冲', detail: '正邪功法同修，到洞府「功法」里卸下相冲的功法', priority: 'warn' };
  }
  const bn = bottleneckStatus(state);
  if (canBreakthrough(c)) {
    const nextName = REALMS[c.realm + 1]?.name || '更高境界';
    if (bn.ok) {
      if (bn.forcedBy && bn.lingqiPlan) {
        return {
          label: `可逆天破入${nextName}`,
          detail: `已凭${bn.lingqiPlan.bypassLabel}破开灵气掣肘！进洞府「冲击境界」直入${nextName}`,
          priority: 'primary',
        };
      }
      return { label: '可以突破了', detail: `到洞府「冲击境界」，迈向${isRealmMaxLayer(c) ? nextName : '下一层'}`, priority: 'primary' };
    }
    if (bn.lingqiPlan && !bn.lingqiPlan.naturalEnough && !bn.lingqiPlan.canBypassLingqi) {
      const lp = bn.lingqiPlan;
      const arrayPart = lp.neededCaveLevel ? `洞府聚灵阵升至${lp.neededCaveLevel}阶强聚灵机` : '借高灵福地或宗门大阵聚灵';
      return {
        label: `灵气未足 · 三路破${nextName}`,
        detail: `不必枯等灵潮：可①${arrayPart}，②参悟/论道求「重大顿悟」，③任意法则至「${LAW_STAGES[lp.neededLawStage]}」以道强破`,
        priority: 'warn',
      };
    }
    return { label: '卡在瓶颈', detail: `${bn.missing[0]}（到洞府「参悟」）`, priority: 'warn' };
  }
  if (c.demon >= 50) {
    return { label: '镇压心魔', detail: `当前心魔 ${Math.round(c.demon)}，去洞府「静养」或服清心丹`, priority: 'warn' };
  }
  // v9.5：末法预警——置于突破与心魔之后，并于临近大末法（3600~4699 年）才提示，避免中前期误报遮挡日常指引
  const yr = yearOf(state);
  if (c.realm >= 1 && yr >= 3600 && yr < 4700) {
    const mortalMonths = 80 * 12;
    const curMofa = Math.max(0.4, c.mofaMult || 1);
    const fullExtra = Math.max(0, c.lifespan - mortalMonths) / curMofa;
    const mofaTotalMonths = mortalMonths + fullExtra * 0.4;
    const deathYear = Math.floor((mofaTotalMonths - START_AGE_MONTHS) / 12) + 1;
    if (deathYear < 8000 && (mortalMonths + fullExtra) / 12 > 4500) {
      return { label: '末法将至', detail: `灵气将在第四千七百年前后枯竭。以${REALMS[c.realm].name}之寿，灵气跌落时约第 ${Math.max(yr + 1, 4500, deathYear)} 年便撑不住，等不到第八千年灵潮`, priority: 'warn' };
    }
  }
  if (!c.sectId && c.realm <= 2 && !(c.sectLeaveUntil && c.age < c.sectLeaveUntil)) {
    return { label: '找个门路', detail: '投身一处门户，能学功法、领差事、换资源', priority: 'normal' };
  }
  const needPill = REALMS[c.realm]?.bottleneck?.needItem;
  if (needPill && isRealmMaxLayer(c) && !hasItem(state, needPill)) {
    const pillName = ITEM_BY_ID[needPill]?.name || needPill;
    return { label: `筹备${pillName}`, detail: `大境在即，可在丹房炼制，或到市集坊间、门户宝库寻「${pillName}」`, priority: 'normal' };
  }
  const reg = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
  const prog = Math.min(100, Math.round(c.regionProgress?.[reg.id] || 0));
  if (prog < 100) {
    return { label: `走遍${reg.name}`, detail: `已走过 ${prog}%。走遍之后，可采灵脉、下秘境`, priority: 'normal' };
  }
  const nextRegion = REGIONS.find((r) => c.realm >= r.minRealm && !(c.visitedLocations || []).includes(r.name));
  if (nextRegion) {
    return { label: `去${nextRegion.name}`, detail: '那里有新的人、新的事，也有更好的药材和秘境', priority: 'normal' };
  }
  if (c.realm >= 12) {
    return { label: '大罗极境 · 俯瞰纪元', detail: '一证永证，超脱时光长河。可坐看万载风云，或自择兵解携全册手札再开新局', priority: 'primary' };
  }
  if (c.realm === 11) {
    return { label: '太乙问道 · 叩击大罗', detail: '修五道圆满法则、改写三桩大史、了结旧怨，斩纪元劫主并携鸿蒙紫气渡九重大罗无量劫', priority: 'primary' };
  }
  if (c.realm === 10) {
    return { label: '金仙淬道 · 破境太乙', detail: '修三道圆满法则、过末法绝灵试炼、镇压上古金仙遗老，携太乙混元果渡七重天人五衰劫', priority: 'primary' };
  }
  if (c.realm === 9) {
    return { label: '真仙斩尸 · 证就不朽金仙', detail: '修满真仙四层与两道圆满法则，进洞府「仙道试炼」斩执念尸与杀伐尸，携九转金仙丹叩关金仙', priority: 'primary' };
  }
  if (c.realm === 8) {
    return { label: '渡劫证真', detail: '渡过天劫即成真仙，自此方入仙道之门（真仙之上尚有金仙、太乙、大罗三境）', priority: 'primary' };
  }
  const era = currentWorldEra(state);
  return { label: '四处走走', detail: '五域各有大事，人在哪里，就能亲眼看见哪里的事', priority: 'normal' };
}

const ATTR_KEYS = ['悟性', '根骨', '神识', '道心', '气运', '魅力'];
const EVIL_TECH_PREFIXES = ['xm_lib_', 'hh_lib_', 'ym_lib_', 'jy_lib_', 'xy_lib_'];
const RIGHTEOUS_TECH_PREFIXES = ['tx_lib_', 'qy_lib_', 'dx_lib_', 'ty_lib_', 'wx_lib_', 'hs_lib_', 'zx_lib_', 'fy_lib_', 'ly_lib_', 'ld_lib_'];

function isEvilSect(sectId) {
  return Boolean(sectId && SECT_BY_ID[sectId]?.align === '邪');
}

export function maxTechSlots(realm) {
  const r = Number(realm) || 0;
  if (r <= 0) return 2;
  if (r === 1) return 3;
  if (r === 2) return 4;
  if (r === 3) return 5;
  if (r <= 9) return 6;
  if (r === 10) return 7;
  return 8;
}

export function techAlign(tech) {
  if (!tech) return '中';
  if (tech.align === '正' || tech.align === '邪' || tech.align === '中') return tech.align;
  if (tech.category === '魔功') return '邪';
  if (tech.sectId && SECT_BY_ID[tech.sectId]) {
    const a = SECT_BY_ID[tech.sectId].align;
    if (a === '正' || a === '邪') return a;
    return '中';
  }
  const id = String(tech.id || '');
  if (EVIL_TECH_PREFIXES.some((p) => id.startsWith(p))) return '邪';
  if (RIGHTEOUS_TECH_PREFIXES.some((p) => id.startsWith(p))) return '正';
  const name = String(tech.name || '');
  if (/[魔血鬼煞阴幽冥合欢嗜血]/.test(name) || tech.lawId === 'blood') {
    if (!/气血|碧血/.test(name)) return '邪';
  }
  if (/正道|太玄|青云|玉清|太清|上清|三清|佛|梵|静心|问心|清音/.test(name)) return '正';
  return '中';
}

export function activeTechniques(char) {
  if (!char) return [];
  if (!Array.isArray(char.techniques)) char.techniques = [];
  const cap = maxTechSlots(char.realm);
  const byId = new Map();
  for (const t of char.techniques) {
    if (t && t.id && !byId.has(t.id)) byId.set(t.id, t);
  }
  if (!Array.isArray(char.equippedTechs)) char.equippedTechs = [];
  // 清理已不存在或重复的功法 ID，并截断至当前境界槽位上限
  const cleaned = [];
  const seen = new Set();
  for (const id of char.equippedTechs) {
    if (byId.has(id) && !seen.has(id) && cleaned.length < cap) {
      seen.add(id);
      cleaned.push(id);
    }
  }
  // 若未装备任何功法（且非手动全部卸下），自动装备前 cap 门已学功法，兼容旧档与测试
  if (cleaned.length === 0 && !char._manualUnequip && char.techniques.length > 0) {
    for (const t of char.techniques) {
      if (t && t.id && !seen.has(t.id) && cleaned.length < cap) {
        seen.add(t.id);
        cleaned.push(t.id);
      }
    }
  }
  char.equippedTechs = cleaned;
  return cleaned.map((id) => byId.get(id)).filter(Boolean);
}

export function techCollectionBonus(char) {
  if (!char) return 0;
  const total = (char.techniques || []).length;
  const activeCount = activeTechniques(char).length;
  const unequippedCount = Math.max(0, total - activeCount);
  return Math.min(0.15, unequippedCount * 0.005);
}

export function techAlignmentConflict(char) {
  const active = activeTechniques(char);
  let evilCount = 0;
  let righteousCount = 0;
  for (const t of active) {
    const a = techAlign(t);
    if (a === '邪') evilCount++;
    else if (a === '正') righteousCount++;
  }
  const sect = char?.sectId ? SECT_BY_ID[char.sectId] : null;
  const isRighteousSect = sect?.align === '正';
  const isEvilCultivator = isEvilSect(char?.sectId) || char?.rootId === 'xue' || char?.rootId === 'an';
  const conflict = (righteousCount > 0 && evilCount > 0) || (isRighteousSect && evilCount > 0);
  const demonPerHalfYear = conflict ? 4 : 0;
  const breakPenalty = conflict ? 8 : 0;
  const evilMasteryBonus = (!conflict && isEvilCultivator && evilCount > 0 && righteousCount === 0)
    ? (char?.rootId === 'an' ? 0.25 : 0.12)
    : 0;
  return { conflict, evilCount, righteousCount, demonPerHalfYear, breakPenalty, evilMasteryBonus };
}

const TECH_GRADE_RANK = { 凡: 0, 黄: 1, 玄: 2, 地: 3, 天: 4, 仙: 5 };

export function autoEquipBestTechniques(char, { keep = [] } = {}) {
  if (!char || !Array.isArray(char.techniques)) return [];
  const cap = maxTechSlots(char.realm);
  const sect = char.sectId ? SECT_BY_ID[char.sectId] : null;
  const preferEvil = isEvilSect(char.sectId) || char.rootId === 'xue' || char.rootId === 'an';
  const forbidEvil = sect?.align === '正';
  const score = (t) => (TECH_GRADE_RANK[t.grade] ?? 1) * 0.45 + (t.atk || 0) * 1.4 + (t.speed || 0) * 1.3 + (t.def || 0) * 0.9 + (t.lifespan || 0) * 0.002;
  // keep：必须留下的功法（如寿元靠它撑着的延寿功法）排在最前面，其余按分数挑、避开正邪相冲
  const keepSet = new Set(keep);
  const sorted = [...char.techniques].sort((a, b) => (keepSet.has(b.id) - keepSet.has(a.id)) || (score(b) - score(a)));
  const picked = [];
  let hasRight = false;
  let hasEvil = false;
  for (const t of sorted) {
    if (picked.length >= cap) break;
    const a = techAlign(t);
    if (forbidEvil && a === '邪') continue;
    if (a === '邪' && hasRight) continue;
    if (a === '正' && hasEvil) continue;
    if (preferEvil && a === '正' && sorted.some((x) => techAlign(x) === '邪' && !picked.includes(x.id))) continue;
    if (a === '正') hasRight = true;
    if (a === '邪') hasEvil = true;
    picked.push(t.id);
  }
  char.equippedTechs = picked;
  char._manualUnequip = picked.length === 0;
  recomputeDerived(char);
  return picked;
}

export function equipTechnique(char, techId) {
  if (!char || !Array.isArray(char.techniques)) return { ok: false, reason: '角色无功法数据' };
  const tech = char.techniques.find((t) => t.id === techId);
  if (!tech) return { ok: false, reason: '尚未习得此功法' };
  activeTechniques(char);
  if (char.equippedTechs.includes(techId)) return { ok: true, already: true, tech, reason: '已在用' };
  const cap = maxTechSlots(char.realm);
  if (char.equippedTechs.length >= cap) {
    return { ok: false, reason: '在用功法已满，请先卸下一部' };
  }
  char.equippedTechs.push(techId);
  char._manualUnequip = false;
  recomputeDerived(char);
  return { ok: true, tech };
}

export function unequipTechnique(char, techId) {
  if (!char) return { ok: false, reason: '角色数据无效' };
  activeTechniques(char);
  const idx = char.equippedTechs.indexOf(techId);
  if (idx < 0) return { ok: false, reason: '该功法没有在用' };
  char.equippedTechs.splice(idx, 1);
  if (char.equippedTechs.length === 0) char._manualUnequip = true;
  recomputeDerived(char);
  return { ok: true };
}

export function titleBonuses(char) {
  const res = { atk: 0, def: 0, speed: 0, lifespan: 0, daoxin: 0, repBonus: 0, alchemy: 0 };
  const titles = Array.isArray(char?.titles) ? char.titles : [];
  for (const t of titles) {
    const s = String(t || '');
    if (!s) continue;
    if (s === '开山祖师') { res.repBonus += 0.2; res.daoxin += 3; continue; }
    if (s === '刻碑人') { res.atk += 0.05; res.daoxin += 5; continue; }
    if (s === '洞天主人') { res.speed += 0.08; res.lifespan += 30; continue; }
    if (s === '赤手问道') { res.daoxin += 3; res.repBonus += 0.1; continue; }
    if (s === '雷池洗身') { res.def += 0.04; res.lifespan += 10; continue; }
    if (s === '星核在体') { res.atk += 0.04; res.speed += 0.04; continue; }
    if (s === '桃源客') { res.lifespan += 15; res.daoxin += 2; continue; }
    if (s === '照见') { res.daoxin += 4; continue; }
    if (s.includes('剑')) res.atk += 0.04;
    if (s.includes('丹') || s.includes('药')) res.alchemy += 0.06;
    if (s.includes('阵') || s.includes('星')) res.def += 0.03;
    if (s.includes('仙') || s.includes('圣') || s.includes('帝') || s.includes('尊')) {
      res.atk += 0.03;
      res.def += 0.03;
      res.repBonus += 0.08;
    }
  }
  return {
    atk: Math.min(0.25, +res.atk.toFixed(4)),
    def: Math.min(0.25, +res.def.toFixed(4)),
    speed: Math.min(0.2, +res.speed.toFixed(4)),
    lifespan: Math.min(100, Math.round(res.lifespan)),
    daoxin: Math.min(20, Math.round(res.daoxin)),
    repBonus: Math.min(0.5, +res.repBonus.toFixed(4)),
    alchemy: Math.min(0.25, +res.alchemy.toFixed(4)),
  };
}

export function isGoldenFingerActive(state, gfId) {
  const c = state?.char;
  if (!c || c.goldenFingerId !== gfId) return false;
  return !c.gfConcluded && !state.flags?.['金手指_已落幕'];
}

export function isGoldenFingerAscended(state, gfId) {
  const c = state?.char;
  if (!c || c.goldenFingerId !== gfId) return false;
  if (c.gfConcluded || state.flags?.['金手指_已落幕']) return false;
  return Boolean(c.gfAscended || state.flags?.['金手指_已升华']);
}

export function gfStatusText(state) {
  const c = state?.char;
  const gf = c?.goldenFingerId ? GOLDEN_FINGER_BY_ID[c.goldenFingerId] : null;
  if (!gf) return '';
  if (isGoldenFingerAscended(state, gf.id)) return '金仙升华·直通大罗';
  if (c.gfConcluded || state?.flags?.['金手指_已落幕']) return '金仙圆满落幕';
  return `${gf.tierLabel || '随身机缘'}·${gf.lawLabel || gf.tag}`;
}

export function gfCurrentPerk(state) {
  const c = state?.char;
  const gf = c?.goldenFingerId ? GOLDEN_FINGER_BY_ID[c.goldenFingerId] : null;
  if (!gf) return '';
  if (isGoldenFingerAscended(state, gf.id)) {
    const map = {
      gf_bottle: '【先天岁华瓶·已升华】光阴法则 +45%、丹道法则 +30%；独立战力 ×1.20；全类灵丹药效 +35%（抗药上限 60%）；洞府「岁华仙露」不耗月数凝仙珍与光阴感悟，直通大罗！',
      gf_panel: '【问道玉碟·已升华】全法则参悟 +30%；独立战力 ×1.18、雷劫减伤 -12%；熟练度上限提至 +90%、圆满功法 ×1.35；每破一大境悟性 +4，直通大罗！',
      gf_signin: '【星海行道碑·已升华】空间法则 +40%；独立战力 ×1.16（叠加各州/战区拓印道纹）；域外征战军功 +30%；渡仙劫赐域外星核与仙品造化，直通大罗！',
      gf_devour: '【血海极道·已升华】血海法则 +45%；独立战力 ×1.16；心魔转化为正修炼增速加成；斩敌及征战胜出吞炼精元涨修为（+80%）并几率吞属性，直通大罗！',
      gf_beast: '【万灵同寿印·已升华】造化法则 +40%；独立战力 ×1.14、寿元 +600 载；保留万灵兽契 1.5× 加成并开放十阶仙兽进化与天劫护道，直通大罗！',
      gf_none: '【无垢道骨·已升华】不借外物凭本心证金仙，全法则 +35%、修速 +25%、攻防 +10%、声望 +35%、免疫心魔滋生、本世额外轮回点升至 +10，直通大罗！',
    };
    return map[gf.id] || gf.perk;
  }
  if (c.gfConcluded || state?.flags?.['金手指_已落幕']) {
    if (gf.id === 'gf_karma_mirror' && state?.flags?.['金手指_因果融魂']) {
      return '【镜碎归元·因果融魂】古铜镜已功成身退（坊市折扣与镜体失效），但因果法则 +35% 与奇遇/鉴宝直觉已永驻金仙真灵！';
    }
    if (gf.id === 'gf_beast') {
      return '【御兽灵契·圆满落幕】已于金仙期化形解契并凝结「万灵同寿印」（永久独立战力 ×1.14），相伴千载之羁绊永驻道基！';
    }
    return `【${gf.name}·圆满落幕】已于金仙期化作永久道果、称号与法则底蕴，此后凭自身仙道底蕴纵横太乙大罗。`;
  }
  return gf.perk;
}

export function gfLawGainMult(state, lawId) {
  const c = state?.char;
  if (!c || !c.goldenFingerId) return 1;
  const gfId = c.goldenFingerId;
  const asc = isGoldenFingerAscended(state, gfId);
  const act = isGoldenFingerActive(state, gfId);
  if (gfId === 'gf_bottle' && act) {
    if (lawId === 'time') return asc ? 1.45 : 1.35;
    if (asc && lawId === 'pill') return 1.3;
  }
  if (gfId === 'gf_panel' && act) return asc ? 1.3 : 1.2;
  if (gfId === 'gf_qingshi' && act) return (lawId === 'karma' ? 1.2 : 1) * (1 + 0.1 * Math.min(4, Number(state.counters?.history_rewrites) || 0));
  if (gfId === 'gf_leiji' && act && lawId === 'thunder') return 1.25;
  if (gfId === 'gf_signin' && act && lawId === 'space') return asc ? 1.4 : 1.3;
  if (gfId === 'gf_karma_mirror' && lawId === 'karma' && (act || state.flags?.['金手指_因果融魂'])) return 1.35;
  if (gfId === 'gf_devour' && act && lawId === 'blood') return asc ? 1.45 : 1.35;
  if (gfId === 'gf_sword_elder' && act && lawId === 'sword') return 1.3;
  if (gfId === 'gf_stealth' && act && lawId === 'space') return 1.2;
  if (gfId === 'gf_beast' && act && lawId === 'star') return 1.2;
  if (gfId === 'gf_none' && asc) return 1.35;
  return 1;
}

export function maxPetLevel(char) {
  return char?.goldenFingerId === 'gf_beast' ? 10 : 5;
}

export function petBonuses(char) {
  const zero = { atk: 0, def: 0, stones: 0, luck: 0, explore: 0, demonResist: 0, tribResist: 0, lifespan: 0, charm: 0 };
  const pet = char?.petId ? PET_BY_ID[char.petId] : null;
  if (!pet) return zero;
  const lvl = clamp(Number(char.petLevel) || 1, 1, maxPetLevel(char));
  const beastBoost = (1 + (sectPerks(char).beast || 0)) * (char.goldenFingerId === 'gf_beast' && !char.gfConcluded ? 1.5 : 1);
  const lvlScale = lvl <= 5 ? (1 + (lvl - 1) * 0.35) : (2.4 + (lvl - 5) * 0.42);
  const scale = lvlScale * beastBoost;
  return {
    atk: +((pet.atkBonus || 0) * scale).toFixed(3),
    def: Math.min(0.65, +((pet.defBonus || 0) * scale).toFixed(3)),
    stones: +((pet.stonesBonus || 0) * scale).toFixed(3),
    luck: Math.round((pet.luckBonus || 0) * scale),
    explore: Math.min(0.6, +((pet.exploreBonus || 0) * scale).toFixed(3)),
    demonResist: Math.min(0.75, +((pet.demonResist || 0) * scale).toFixed(3)),
    tribResist: Math.min(0.35, +((pet.tribResist || 0) * scale).toFixed(3)),
    lifespan: Math.round((pet.lifespan || 0) * (1 + (lvl - 1) * 0.25) * beastBoost),
    charm: Math.round((pet.charm || 0) * scale),
  };
}

/**
 * 随身装备槽位系统（按「兵器 / 护甲 / 饰品」三槽各取最优 1 件生效）：
 * 封堵囤积 24 件装备无限叠灵力/攻防漏洞，同时返回主武器法宝攻击供术法共享加成与魔器心魔值。
 */
export function equippedGearBonuses(char) {
  const empty = { atk: 0, def: 0, mp: 0, crit: 0, demon: 0, weaponAtk: 0, slots: { weapon: null, armor: null, accessory: null } };
  if (!char?.inventory?.length) return empty;
  const best = { weapon: null, armor: null, accessory: null };
  const picked = {};
  for (const it of char.inventory) {
    if (!it || !(it.qty > 0)) continue;
    const def = ITEM_BY_ID[it.id];
    const eq = def?.equip;
    if (!eq) continue;
    let slot = eq.slot;
    if (!slot) {
      const name = String(def.name || '');
      if ((eq.def || 0) > (eq.atk || 0) || /甲|袍|衣|盾|铠|裳|袈裟/.test(name)) {
        slot = 'armor';
      } else if ((eq.atk || 0) > 0 && !/戒|佩|珠|镜|坠|镯|令|盘|印/.test(name)) {
        slot = 'weapon';
      } else {
        slot = 'accessory';
      }
    }
    const score = gearScore(eq);
    if (!best[slot] || score > best[slot].score) {
      best[slot] = { id: it.id, name: def.name, eq, score };
    }
    // v10.0.14 玩家自己选的那件（还在储物袋里、部位对得上）优先
    if (char.gearPick?.[slot] === it.id) picked[slot] = { id: it.id, name: def.name, eq, score, picked: true };
  }
  for (const k of Object.keys(picked)) best[k] = picked[k];
  const out = { ...empty, slots: best };
  for (const [slot, entry] of Object.entries(best)) {
    if (!entry) continue;
    const eq = entry.eq;
    out.atk += eq.atk || 0;
    out.def += eq.def || 0;
    out.mp += eq.mp || 0;
    out.crit += eq.crit || 0;
    out.demon += eq.demon || 0;
    if (slot === 'weapon') out.weaponAtk += eq.atk || 0;
  }
  return out;
}

/**
 * 装备打分（同一部位只戴分最高的一件）。暴击是百分点（8 = 暴击率 +8%，战斗里 /100），
 * 1 点暴击约等于多 0.75% 伤害，按 5 点攻击算。
 * v10.0.14 修：以前按 400 算（当成小数的权重），1 点暴击顶 333 点攻击，地阶残剑、凡阶猎弓压过所有仙阶武器（玩家反馈）。
 */
export function gearScore(eq) {
  return (eq?.atk || 0) * 1.2 + (eq?.def || 0) * 1.2 + (eq?.mp || 0) * 0.4 + (eq?.crit || 0) * 5;
}

export function effectiveAttr(char, key) {
  if (!char) return 0;
  const raw = Number(char.attrs?.[key]) || 0;
  const sectAdd = Number(sectPerks(char).attrs?.[key]) || 0;
  const petCharm = key === '魅力' ? (petBonuses(char).charm || 0) : 0;
  return raw + sectAdd + petCharm;
}

export function effectiveAttrs(char) {
  const out = {};
  for (const k of ATTR_KEYS) out[k] = effectiveAttr(char, k);
  return out;
}

export function lifespanAlert(char) {
  const lifespan = Math.max(1, Number(char?.lifespan) || 1);
  const age = Number(char?.age) || 0;
  const remainMonths = Math.max(0, lifespan - age);
  const remainYears = Math.floor(remainMonths / 12);
  const ratio = remainMonths / lifespan;
  const qiNote = (Number(char?.mofaMult) || 1) < 0.98 ? '天地灵气衰退，修仙得来的寿元正跟着缩短。' : '';
  if (remainMonths <= 60 || ratio <= 0.1) {
    return { level: 'critical', remainYears, remainMonths, text: `寿元将尽，需尽快破境或寻延寿丹药。${qiNote}` };
  }
  if (remainMonths <= 180 || ratio <= 0.25) {
    return { level: 'warn', remainYears, remainMonths, text: `大限渐近，余寿不足四分之一。${qiNote}` };
  }
  return { level: 'ok', remainYears, remainMonths, text: '' };
}

export function createRun({ seed, name, gender, originId, rootId, goldenFingerId = null, meta = {}, jieshu = 0, allocAttrs = null, pure = false }) {
  const rng = new RNG(seed);
  const origin = ORIGIN_BY_ID[originId] || ORIGIN_BY_ID.farmer;
  const root = ROOT_BY_ID[rootId] || ROOT_BY_ID.wuling;
  const gf = goldenFingerId ? (GOLDEN_FINGER_BY_ID[goldenFingerId] || null) : null;

  const attrs = { 悟性: 10, 根骨: 10, 神识: 10, 道心: 10, 气运: 5, 魅力: 5 };
  for (const k of ATTR_KEYS) if (origin.attrs?.[k]) attrs[k] += origin.attrs[k];
  if (root.id === 'tianling') for (const k of ATTR_KEYS) attrs[k] += 8;
  if (root.id === 'hundun') for (const k of ATTR_KEYS) attrs[k] += 15;
  if (root.id === 'shui') attrs.神识 += 10;
  if (root.id === 'bing') attrs.道心 += 8;

  const char = {
    name: name || '无名',
    gender: gender || '男',
    originId: origin.id,
    rootId: root.id,
    goldenFingerId: gf?.id || null,
    auraStance: gf?.id === 'gf_stealth' ? 'hide' : 'normal',
    petId: null,
    petLevel: 1,
    caveLevel: 1,
    artifactLevel: 0,
    artifactName: '无名青锋',
    sectId: null,
    sectRank: 0,
    contribution: 0,
    sectBlacklist: {},
    sectLeaveUntil: 0,
    betrayCount: 0,
    playerSectName: null,
    playerSectLevel: 0,
    playerSectDisciples: 0,
    spouseNpcId: null,
    secretsCleared: [],
    stayRegionMonths: 0,
    realm: 0,
    layer: 0,
    exp: 0,
    daoBaseQuality: null,
    goldenCoreQuality: null,
    realmQualities: {},
    laws: {},
    mainLawId: null,
    lawExp: 0,
    age: START_AGE_MONTHS,
    bonusLifespan: 0,
    lifespanBase: Math.round(((REALMS[0]?.lifespan || 100) + root.lifespan) * 12),
    lifespan: Math.round(((REALMS[0]?.lifespan || 100) + root.lifespan) * 12),
    hp: 0,
    mp: 0,
    maxHp: 0,
    maxMp: 0,
    attrs,
    stones: origin.stones || 0,
    reputation: 0,
    karma: origin.flags?.魔裔 ? -15 : 0,
    demon: 0,
    inventory: [],
    techniques: [],
    equippedTechs: [],
    titles: [],
    regionId: 'qingniu',
    location: '青石镇',
    regionProgress: { qingniu: 0 },
    visitedLocations: ['青石镇'],
    injuries: 0,
    relations: {},
  };

  for (const id of origin.items || []) addItemRaw(char, id, 1);
  if (root.tags.includes('体修')) char.attrs.根骨 += 5;

  const addStartingTech = (tech) => {
    if (!tech || !tech.id) return;
    if (!char.techniques.some((x) => x.id === tech.id)) {
      char.techniques.push({ ...tech });
      if (char.equippedTechs.length < maxTechSlots(char.realm) && !char.equippedTechs.includes(tech.id)) {
        char.equippedTechs.push(tech.id);
      }
    }
  };

  const buffs = {};
  const talentFlags = {};
  if (gf?.apply) {
    const ap = gf.apply;
    if (ap.attrs) for (const [k, v] of Object.entries(ap.attrs)) attrs[k] = (attrs[k] || 0) + v;
    if (ap.stones) char.stones += ap.stones;
    if (ap.lifespan) char.bonusLifespan += ap.lifespan * 12;
    for (const id of ap.items || []) addItemRaw(char, id, 1);
    for (const tech of ap.techniques || []) addStartingTech(tech);
    if (ap.title && !char.titles.includes(ap.title)) char.titles.push(ap.title);
    if (ap.pet) { char.petId = ap.pet; char.petLevel = ap.petLevel || 1; }
    if (ap.flag) Object.assign(talentFlags, ap.flag);
  }

  migrateMeta(meta);
  char.talentAttrBonus = {};
  // v9.13 今日一世（pure）：人人同一个开局，不带天赋、遗泽
  for (const tid of (pure ? [] : meta.talents || [])) {
    const t = TALENT_BY_ID[tid];
    if (!t?.apply) continue;
    const ap = t.apply;
    // v8：天赋分五重，数值随重数放大（一重 ×1 … 五重 ×3）；功法、物品、印记只给一次
    const f = talentScale(talentLevel(meta, tid));
    if (f <= 0) continue;
    if (ap.attrs) {
      for (const [k, v] of Object.entries(ap.attrs)) {
        const add = Math.round(v * f);
        attrs[k] = (attrs[k] || 0) + add;
        char.talentAttrBonus[k] = (char.talentAttrBonus[k] || 0) + add;
      }
    }
    if (ap.stones) char.stones += Math.round(ap.stones * f);
    if (ap.lifespan) char.bonusLifespan += Math.round(ap.lifespan * f) * 12;
    for (const id of ap.items || []) addItemRaw(char, id, 1);
    for (const tech of ap.techniques || []) addStartingTech(tech);
    if (ap.buffs) for (const [k, v] of Object.entries(ap.buffs)) buffs[k] = (buffs[k] || 0) + v * f;
    if (ap.flag) Object.assign(talentFlags, ap.flag);
  }

  // v9：先天自由加点（严格按轮回特权上限与单项上限校验，写入 talentAttrBonus 避免被基础上限裁掉）
  const maxFreePts = freeAttrPointsOf(meta);
  const appliedAlloc = {};
  if (allocAttrs && maxFreePts > 0) {
    let used = 0;
    for (const k of ATTR_KEYS) {
      const raw = Math.max(0, Math.floor(Number(allocAttrs[k]) || 0));
      const add = Math.min(raw, FREE_ATTR_SINGLE_CAP, maxFreePts - used);
      if (add > 0) {
        attrs[k] = (attrs[k] || 0) + add;
        char.talentAttrBonus[k] = (char.talentAttrBonus[k] || 0) + add;
        appliedAlloc[k] = add;
        used += add;
      }
    }
  }
  char.allocAttrs = appliedAlloc;

  // v8：轮回遗泽（剥离 sectId 防叛宗误删前世传承功法）
  const legacyNotes = [];
  for (const lg of (pure ? [] : meta.pendingLegacy || [])) {
    if (lg.kind === 'tech' && lg.payload) {
      const { sectId: _dropSect, ...cleanTech } = lg.payload;
      addStartingTech(cleanTech);
      legacyNotes.push(`上一轮功法 ${lg.payload.name}`);
    }
    if (lg.kind === 'item' && ITEM_BY_ID[lg.id]) { addItemRaw(char, lg.id, 1); legacyNotes.push(`上一轮遗宝 ${ITEM_BY_ID[lg.id].name}`); }
    if (lg.kind === 'stones') { char.stones += lg.payload?.stones || 0; legacyNotes.push(`上一轮遗财 ${(lg.payload?.stones || 0).toLocaleString()} 灵石`); }
    if (lg.kind === 'law' && lg.payload?.lawId) { char.laws = { ...(char.laws || {}), [lg.payload.lawId]: Math.max(1, char.laws?.[lg.payload.lawId] || 0) }; legacyNotes.push('上一轮道韵'); }
  }
  char.jieshu = Math.max(0, Math.min(12, jieshu | 0));
  // v9.13 道果：只在劫中显化（每重劫最多 5 级），开局定下
  char.daoGuoEff = daoGuoEffective(daoGuoLevel(meta), char.jieshu);
  char.initAttrCapBonus = {};
  for (const k of ATTR_KEYS) {
    const baseCap = 40 + (char.talentAttrBonus?.[k] || 0);
    if ((attrs[k] || 0) > baseCap) char.initAttrCapBonus[k] = attrs[k] - baseCap;
  }

  recomputeDerived(char);
  char.hp = char.maxHp;
  char.mp = char.maxMp;

  const rootsSeen = Array.from(new Set([...(meta.rootsSeen || []), root.id]));
  const sectsJoined = meta.sectsJoined || [];
  const techniquesSeen = Array.from(new Set([...(meta.techniquesSeen || []), ...char.techniques.map((t) => t.id)]));

  const now = Date.now();
  const state = {
    version: SAVE_VERSION,
    runId: `${seed}_${now}_${++runSeq}`,
    seed,
    rngState: rng.getState(),
    turn: 0,
    char,
    flags: { ...(origin.flags || {}), ...talentFlags, __calamityGraceAge: 0, __paceV981: true },
    counters: {
      roots_seen: rootsSeen.length, stay_home: 0, laws: 0, delves: 0,
      faceslap_wins: 0, flex_wins: 0, lowkey_wins: 0, elder_slaps: 0, underdog_slaps: 0,
      revenge_wins: 0, fair_stone_wins: 0, fair_craft_wins: 0, fair_salon_wins: 0, origin_comeback: 0,
    },
    recent: [],
    recentByPool: { wild: [], world: [], sect: [], inner: [] },
    achievements: {},
    endings: {},
    buffs,
    combat: null,
    delve: null,
    faceSlap: null,
    faceSlapRecent: [],
    grudges: [],
    factionDread: {},
    factionTributeAt: {},
    fairCooldowns: {},
    metNpcs: JSON.parse(JSON.stringify(ORIGIN_INITIAL_MET_NPCS[origin.id] || {})),
    sectBoard: null,
    scene: { id: 'hub', result: null },
    log: [],
    rumors: [],
    stats: {
      actions: 0, breakthroughs: 0, failures: 0, encounters: 0, kills: 0,
      deaths: 0, tribulations: 0, pills: 0, years: 0, events: 0, goldSpent: 0, contribSpent: 0,
    },
    jieshu: char.jieshu,
    legacyNotes,
    // v8：第一百年的世界指标（粮储、路运、号令、组织、堤、船……），每一世重置为剧本起点
    world: freshCentury1World(),
    history: {},
    meta: {
      ...meta,
      metaVersion: meta.metaVersion || ((meta.runs || 0) > 0 ? 0 : META_VERSION),
      // 今日一世不带也不动遗泽：原样留着给下一个正常的一世
      pendingLegacy: pure ? (Array.isArray(meta.pendingLegacy) ? meta.pendingLegacy : []) : [],
      cycle: meta.cycle || 1,
      karmaPoints: meta.karmaPoints || 0,
      talents: meta.talents || [],
      metaUpgrades: meta.metaUpgrades || {},
      purchasedOrigins: meta.purchasedOrigins || [],
      purchasedGF: meta.purchasedGF || [],
      settledRuns: meta.settledRuns || [],
      doubledRuns: meta.doubledRuns || [],
      adDailyBonus: meta.adDailyBonus || null,
      unlockedEndings: meta.unlockedEndings || [],
      achievements: meta.achievements || {},
      rootsSeen,
      sectsJoined,
      techniquesSeen,
      runs: meta.runs || 0,
      totalDeaths: meta.totalDeaths || 0,
      achKarmaGranted: meta.achKarmaGranted || 0,
    },
    runAchKarma: 0,
    createdAt: now,
    updatedAt: now,
  };

  state.rng = rng;
  return state;
}

function addItemRaw(char, id, qty = 1) {
  const def = ITEM_BY_ID[id];
  const existing = char.inventory.find((it) => it.id === id);
  if (existing && def?.stack !== false) existing.qty += qty;
  else char.inventory.push({ id, qty });
}

export function addItem(state, id, qty = 1) {
  const def = ITEM_BY_ID[id];
  if (!def) return `未知物品 ${id}`;
  // v10.0.1 这一世第一次拿到的道具记下来，界面上提示一句用途（老存档按已有的算见过，不刷屏）
  const ch = state.char;
  if (!Array.isArray(ch.itemsSeen)) ch.itemsSeen = Array.from(new Set((ch.inventory || []).map((it) => it.id)));
  if (!ch.itemsSeen.includes(id)) {
    ch.itemsSeen.push(id);
    state.newItemHints = [...(Array.isArray(state.newItemHints) ? state.newItemHints : []), id].slice(-6);
  }
  const existing = state.char.inventory.find((it) => it.id === id);
  if (existing && def.stack !== false) existing.qty += qty;
  else state.char.inventory.push({ id, qty });
  return `获得 ${def.name} ×${qty}`;
}

export function removeItem(state, id, qty = 1) {
  const idx = state.char.inventory.findIndex((it) => it.id === id);
  if (idx < 0) return false;
  const it = state.char.inventory[idx];
  if (it.qty < qty) return false;
  it.qty -= qty;
  if (it.qty <= 0) state.char.inventory.splice(idx, 1);
  return true;
}

export function hasItem(state, id) {
  return state.char.inventory.some((it) => it.id === id && it.qty > 0);
}

export function itemCount(state, id) {
  return state.char.inventory.filter((it) => it.id === id).reduce((a, b) => a + b.qty, 0);
}

export function qualityMultiplier(char) {
  let mult = 1;
  const rq = char?.realmQualities || {};
  const maxR = char?.realm != null ? clamp(Number(char.realm) || 0, 0, REALMS.length - 1) : REALMS.length - 1;
  const daoId = char?.daoBaseQuality || rq[1] || null;
  const coreId = char?.goldenCoreQuality || rq[2] || null;
  if (daoId && maxR >= 1) mult *= getRealmQualityDef(1, daoId)?.mult || 1;
  if (coreId && maxR >= 2) mult *= getRealmQualityDef(2, coreId)?.mult || 1;
  for (let r = 3; r <= maxR; r++) {
    const qid = rq[r];
    if (qid) mult *= getRealmQualityDef(r, qid)?.mult || 1;
  }
  if (maxR < 9) {
    const knee = 2.15 + maxR * 0.08;
    if (mult > knee) mult = knee + Math.pow(mult - knee, 0.55) * 0.85;
  }
  return clamp(+mult.toFixed(4), 0.82, 12);
}

/**
 * v9.3 全九大境界品阶评定引擎（支持冲关前透明预览 + 冲关后实打实定品）：
 * 每一大境都有 4~5 个细分品质（如筑基：凡品/人道/地道/上品/天道筑基；结丹：虚丹→九纹天道结丹；元婴→真仙全覆盖）。
 * 想要成就顶阶品质需要真功夫：属性打磨、本境专丹、法宝/洞府底蕴、法则悟性、前境传承与清净道心（无心魔/内伤/功法相冲）。
 */
/** 是否按 9.8.1 新规矩走的一世（更新前就在走的老一世为 false）。 */
export function isNewRulesRun(state) {
  return state?.flags?.__paceV981 === true;
}

/** 天道契机：返回 null 表示该境界不受此限；否则 { ok, need }。 */
export function topQualityChance(state, targetRealm, extraBonus = 0) {
  if (!isNewRulesRun(state) || (targetRealm !== 1 && targetRealm !== 2)) return null;
  const c = state.char;
  const lawNeed = targetRealm === 1 ? 2 : 3;
  const pill = extraBonus >= 16;
  const inner = Boolean(state.buffs?.majorEpiphany) || maxLawLevel(c) >= lawNeed;
  const top = targetRealm === 1 ? '天道筑基' : '九纹天道结丹';
  const pillName = targetRealm === 1 ? '筑基丹（临河城、青崖谷集市有卖）' : '凝丹散（青崖谷、玄衡群峰集市有卖）';
  const need = `${top}须服${pillName}叩关，且身怀重大顿悟或某道法则达「${LAW_STAGES[lawNeed]}」`;
  return { ok: pill && inner, need };
}

/**
 * v9.8.1 道基门槛（新规矩的一世才有）：真仙须天道筑基；金仙及以上还须九纹天道结丹。
 * 返回缺的那一条说明，满足则返回 ''。品阶缺失（极少见）不按最低算，直接放行。
 */
export function foundationGateMissing(state, targetRealm) {
  if (!isNewRulesRun(state)) return '';
  const c = state.char;
  const rq = c.realmQualities || {};
  const dao = c.daoBaseQuality || rq[1];
  const core = c.goldenCoreQuality || rq[2];
  if (targetRealm >= 9 && dao && dao !== 'tiandao') {
    const name = getRealmQualityDef(1, dao)?.name || dao;
    return `道基不足：真仙只认天道筑基，你是「${name}」（可在洞府「重铸根基」重铸）`;
  }
  if (targetRealm >= 10 && core && core !== 'jiuwen') {
    const name = getRealmQualityDef(2, core)?.name || core;
    return `金丹不足：金仙以上只认九纹天道结丹，你是「${name}」（可在洞府「重铸根基」重凝）`;
  }
  return '';
}

/** 这副根基此生最高能修到哪个境界（给筑基、结丹成就时提示用）。 */
export function foundationCeilingText(state, targetRealm, qualityId) {
  if (!isNewRulesRun(state)) return '';
  if (targetRealm === 1) return qualityId === 'tiandao' ? '此道基可问真仙' : '此道基此生止步渡劫（真仙只认天道筑基，可重铸）';
  if (targetRealm === 2) return qualityId === 'jiuwen' ? '此金丹可问金仙以上' : '此金丹至多止步真仙（金仙以上只认九纹天道结丹，可重凝）';
  return '';
}

export function evaluateRealmQuality(state, targetRealm, extraBonus = 0) {
  const table = REALM_QUALITIES[targetRealm];
  if (!table || !table.length) return null;
  const c = state?.char;
  const root = ROOT_BY_ID[c?.rootId];
  const conflict = techAlignmentConflict(c);
  const rq = c?.realmQualities || {};
  const prevId = targetRealm === 2
    ? (c?.daoBaseQuality || rq[1])
    : targetRealm === 3
      ? (c?.goldenCoreQuality || rq[2])
      : rq[targetRealm - 1];
  const prevHeritage = prevId ? (getRealmQualityDef(targetRealm - 1, prevId)?.heritage || 0) : 0;

  let priorTopCount = 0;
  for (let r = 1; r < targetRealm - 1; r++) {
    const id = r === 1 ? (c?.daoBaseQuality || rq[1]) : r === 2 ? (c?.goldenCoreQuality || rq[2]) : rq[r];
    const t = REALM_QUALITIES[r];
    if (id && t && id === t[t.length - 1]?.id) priorTopCount++;
  }

  const rootBonus = (c?.rootId === 'tianling' || c?.rootId === 'hundun')
    ? 20
    : (root?.grade === '仙' ? 16 : (root?.grade === '天' || root?.grade === '地' ? 10 : 0));
  const artifactBonus = Math.min(20, Math.round((c?.artifactLevel || 0) * (targetRealm === 1 ? 3 : 2.5)));
  const caveBonus = Math.min(14, Math.round(((c?.caveLevel || 1) - 1) * (targetRealm === 1 ? 2 : 1.8)));
  const lawBonus = targetRealm === 1 ? maxLawLevel(c) * 4 : targetRealm === 2 ? maxLawLevel(c) * 6 : maxLawLevel(c) * 10;
  const epiphanyBonus = (state?.buffs?.majorEpiphany ? (targetRealm <= 2 ? 14 : 16) : 0) + (state?.buffs?.adBreakBless ? 10 : 0)
    + (Number(state?.buffs?.jipinPill?.[targetRealm]) || 0); // v9.8.1 亲手炼出的极品冲关丹
  const penalty = (c?.demon || 0) * (targetRealm <= 1 ? 0.55 : 0.65)
    + (c?.injuries || 0) * 5
    + (conflict.conflict ? (targetRealm <= 1 ? 12 : 15) : 0);

  let rawScore;
  if (targetRealm === 1) {
    rawScore = effectiveAttr(c, '道心')
      + effectiveAttr(c, '根骨')
      + effectiveAttr(c, '悟性') * 0.5
      + extraBonus + rootBonus + artifactBonus + caveBonus + lawBonus + epiphanyBonus - penalty;
  } else if (targetRealm === 2) {
    rawScore = effectiveAttr(c, '道心')
      + effectiveAttr(c, '悟性') * 0.8
      + effectiveAttr(c, '神识') * 0.6
      + extraBonus + prevHeritage + Math.round(rootBonus * 0.5) + artifactBonus + caveBonus + lawBonus + epiphanyBonus - penalty;
  } else {
    rawScore = effectiveAttr(c, '道心') * 0.95
      + effectiveAttr(c, '悟性') * 0.75
      + effectiveAttr(c, '神识') * 0.65
      + effectiveAttr(c, '根骨') * 0.35
      + extraBonus + prevHeritage + priorTopCount * 5 + Math.round(rootBonus * 0.4)
      + artifactBonus + caveBonus + lawBonus + epiphanyBonus - penalty;
  }
  const score = Math.round(rawScore);
  let idx = 0;
  for (let i = 0; i < table.length; i++) {
    if (score >= table[i].minScore) idx = i;
  }
  // v9.8.1 天道契机：新规矩的一世，天道筑基 / 九纹结丹不能只靠分数，还要刻意准备——
  // 服冲关丹（筑基丹、凝丹散等）叩关，且身怀重大顿悟或某道法则够高（筑基「略有小成」、结丹「融会贯通」）。
  const topChance = topQualityChance(state, targetRealm, extraBonus);
  let topBlocked = '';
  if (topChance && !topChance.ok && idx === table.length - 1) {
    idx = table.length - 2;
    topBlocked = topChance.need;
  }
  const quality = table[idx];
  const nextQuality = table[idx + 1] || null;
  const topQuality = table[table.length - 1];
  return {
    targetRealm,
    label: REALM_QUALITY_LABELS[targetRealm] || `${REALMS[targetRealm]?.name || ''}品阶`,
    score,
    idx,
    quality,
    nextQuality,
    topQuality,
    gapToNext: nextQuality ? Math.max(0, nextQuality.minScore - score) : 0,
    gapToTop: Math.max(0, topQuality.minScore - score),
    topBlocked,
    topNeed: topChance ? topChance.need : '',
    table,
  };
}

export function lawBonusSum(char, key) {
  let sum = 0;
  for (const [lid, lvl] of Object.entries(char.laws || {})) {
    const def = LAW_BY_ID[lid];
    if (def?.bonus?.[key] && lvl > 0) sum += def.bonus[key] * lvl;
  }
  return sum;
}

export function maxLawLevel(char) {
  const vals = Object.values(char.laws || {}).map(Number);
  return vals.length ? Math.max(0, ...vals) : 0;
}

export function fullLawCount(char) {
  const top = LAW_STAGES.length - 1;
  return Object.values(char?.laws || {}).filter((v) => Number(v) >= top).length;
}

/** v9.5 真仙之上三仙境的专属「仙道试炼」清单（与洞府「仙道试炼」及纪元大事件完全互通）。 */
export const IMMORTAL_TRIAL_DEFS = {
  jinxian_zhishi: {
    id: 'jinxian_zhishi',
    forRealm: 9,
    name: '斩执念尸',
    flag: '试炼_斩执念尸',
    desc: '在洞府「仙道试炼」中击败与你同境的「真仙执念镜像」，斩断尘缘执念',
    check: (s) => Boolean(s?.flags?.['试炼_斩执念尸']),
  },
  jinxian_shashi: {
    id: 'jinxian_shashi',
    forRealm: 9,
    name: '斩杀伐尸',
    flag: '试炼_斩杀伐尸',
    desc: '在洞府「仙道试炼」或「域外天魔叩关」大事件中击败域外天魔将，或登顶《万古真仙三尊谱》榜首',
    check: (s) => Boolean(s?.flags?.['试炼_斩杀伐尸'] || s?.ladder?.[9]?.crowned),
  },
  taiyi_mofa: {
    id: 'taiyi_mofa',
    forRealm: 10,
    name: '逆抗末法',
    flag: '试炼_逆抗末法',
    desc: '渡过「大末法绝灵劫」大事件、曾在末法绝灵之世破境，或在洞府完成「绝灵淬道」试炼',
    check: (s) => Boolean(s?.flags?.['试炼_逆抗末法'] || (s?.counters?.mofa_breakthroughs || 0) >= 1),
  },
  taiyi_elder: {
    id: 'taiyi_elder',
    forRealm: 10,
    name: '镇压古仙遗老',
    flag: '试炼_镇压遗老',
    desc: '在洞府「仙道试炼」或「灵潮再兴·旧神重临」大事件中击败上古金仙遗老',
    check: (s) => Boolean(s?.flags?.['试炼_镇压遗老']),
  },
  daluo_lord: {
    id: 'daluo_lord',
    forRealm: 11,
    name: '斩纪元劫主',
    flag: '试炼_斩劫主',
    desc: '在洞府「仙道试炼」或「万载玄极·纪元终战」大事件中正面击败纪元劫主',
    check: (s) => Boolean(s?.flags?.['试炼_斩劫主']),
  },
};

export function isImmortalTrialDone(state, trialId) {
  const def = IMMORTAL_TRIAL_DEFS[trialId];
  return def ? Boolean(def.check(state)) : false;
}

/**
 * v9.5 存档无缝兼容迁移（保持 SAVE_VERSION = 8）：
 * 所有 v8/v9.1/v9.4/v9.4.1 旧存档（含已达真仙、exp=null/Infinity 或大龄高境存档）均平滑接入，绝不丢档、不暴毙。
 */
export function migrateStateInPlace(state) {
  if (!state || !state.char) return state;
  const c = state.char;
  const oldLifespan = Number.isFinite(c.lifespan) ? c.lifespan : null;
  const wasAlive = !state.flags?.finished && !state.pendingDeath && (c.hp == null || c.hp > 0) && (oldLifespan == null || c.age < oldLifespan);
  c.realm = clamp(Number(c.realm) || 0, 0, REALMS.length - 1);
  const maxL = Math.max(0, (REALMS[c.realm]?.layers || 1) - 1);
  c.layer = clamp(Number(c.layer) || 0, 0, maxL);
  if (c.realm < REALMS.length - 1) {
    if (!Number.isFinite(c.exp) || c.exp < 0) c.exp = 0;
  } else {
    c.exp = 0;
  }
  if (!c.attrs || typeof c.attrs !== 'object') c.attrs = {};
  for (const [ak, av] of Object.entries({ 悟性: 10, 根骨: 10, 神识: 10, 道心: 10, 气运: 5, 魅力: 5 })) {
    if (!Number.isFinite(Number(c.attrs[ak]))) c.attrs[ak] = av;
  }
  if (!state.scene || typeof state.scene !== 'object' || !state.scene.id) {
    state.scene = { id: 'hub', result: null };
  }
  if (!state.recentByPool || typeof state.recentByPool !== 'object') {
    state.recentByPool = { wild: [], world: [], sect: [], inner: [] };
  }
  if (!c.realmQualities || typeof c.realmQualities !== 'object') c.realmQualities = {};
  if (c.daoBaseQuality && !c.realmQualities[1]) c.realmQualities[1] = c.daoBaseQuality;
  if (c.goldenCoreQuality && !c.realmQualities[2]) c.realmQualities[2] = c.goldenCoreQuality;
  if (!c.laws || typeof c.laws !== 'object') c.laws = {};
  if (!c.lawExps || typeof c.lawExps !== 'object') {
    c.lawExps = {};
    if (c.lawExp > 0) c.lawExps[c.mainLawId || defaultLawFor(c)] = c.lawExp;
  }
  if (!state.flags || typeof state.flags !== 'object') state.flags = {};
  if (!state.counters || typeof state.counters !== 'object') state.counters = {};
  if (!state.buffs || typeof state.buffs !== 'object') state.buffs = {};
  if (!state.history || typeof state.history !== 'object') state.history = {};
  if (!Array.isArray(state.grudges)) state.grudges = [];
  if (!Array.isArray(state.rewrites)) state.rewrites = [];
  if (!state.immortalTrialCooldowns || typeof state.immortalTrialCooldowns !== 'object') state.immortalTrialCooldowns = {};
  if (!state.expedition || typeof state.expedition !== 'object') {
    state.expedition = { merit: 0, totalCampaigns: 0, zones: {}, cdUntil: 0, temperCdUntil: 0, clearedZones: [] };
  }
  if (state.expedition.temperCdUntil == null) state.expedition.temperCdUntil = 0;
  if (!state.multiverseBoard || typeof state.multiverseBoard !== 'object') state.multiverseBoard = null;
  // v9.5：同步金手指旧档标识与金仙宿命标记（双向同步，确保旧档迁入金仙必触发宿命事件且状态一致）
  if (c.goldenFingerId && GOLDEN_FINGER_BY_ID[c.goldenFingerId]?.apply?.flag) {
    for (const [fk, fv] of Object.entries(GOLDEN_FINGER_BY_ID[c.goldenFingerId].apply.flag)) {
      if (state.flags[fk] == null) state.flags[fk] = fv;
    }
  }
  if (state.flags['金手指_已落幕']) c.gfConcluded = true;
  if (c.gfConcluded) state.flags['金手指_已落幕'] = true;
  if (state.flags['金手指_已升华'] && !c.gfConcluded) c.gfAscended = true;
  if (c.gfAscended && !c.gfConcluded) state.flags['金手指_已升华'] = true;
  if (state.ladder?.[9]?.crowned && !state.flags['试炼_斩杀伐尸']) {
    state.flags['试炼_斩杀伐尸'] = true;
  }
  if (state.counters.history_rewrites == null && state.rewrites.length > 0) {
    state.counters.history_rewrites = state.rewrites.length;
  }
  if (c.sectId === 'player_sect' || c.playerSectName) {
    const syncDisc = Math.max(Number(c.playerSectDisciples) || 0, Number(state.counters.disciples) || 0);
    c.playerSectDisciples = syncDisc;
    state.counters.disciples = syncDisc;
  }
  recomputeDerived(c);
  // 审计修复：仅当「版本更新重算导致寿元比旧档实际缩短且跌破安全线」时才兜底补齐，持久化 lifespanFloor 防止下次重算暴毙
  // v9.8.1：版本更新若把寿元算短了（如 9.8 下调凡境基础寿元），老存档按读档前的寿元原样保留，不让老玩家一更新就面临大限
  // 等着看视频复活的存档也算（复活后接着活），只有已结局的不管
  const keepLifespan = !state.flags?.finished && oldLifespan != null && c.age < oldLifespan;
  if (keepLifespan && c.lifespan < oldLifespan) {
    // 补差单独记在 legacyLifespanAdj（按月，直接加在最终寿元上），不进 bonusLifespan——后者有「不超过基础寿元一半」的上限，
    // 延寿已顶满的老档补进去会被截掉，读档即寿终。
    c.legacyLifespanAdj = Math.round((Number(c.legacyLifespanAdj) || 0) + (oldLifespan - c.lifespan));
    recomputeDerived(c);
  }
  // v9.8.1：大劫是新机制，旧存档读档后给三十年缓冲，不让老玩家一更新就撞上
  if (state.flags.__calamityGraceAge == null) state.flags.__calamityGraceAge = (c.age || 0) + 30 * 12;
  // v9.8.1：更新前就在走的这一世，后期修行节奏、外力修为上限、奇遇折减都按旧规矩走完；下一世起才用新规矩
  // 试玩修复：没有标记时看这一世的开局时间（runId 里带开局毫秒数），9.8.1 上线以后开的一律按新规矩，删标记、旧客户端导档都豁免不了
  if (state.flags.__paceV981 == null) {
    const startedAt = Number(String(state.runId || '').split('_')[1]);
    state.flags.__paceV981 = Number.isFinite(startedAt) && startedAt >= PACE_V981_CUTOFF_MS;
  }
  if (wasAlive && c.hp <= 0) c.hp = Math.max(1, Math.round(c.maxHp * 0.2));
  return state;
}

export function defaultLawFor(char) {
  if (char.mainLawId && LAW_BY_ID[char.mainLawId]) return char.mainLawId;
  const rootMap = {
    jin: 'sword', huo: 'pill', lei: 'thunder', kongjian: 'space',
    xingchen: 'star', xue: 'blood', hundun: 'chaos', bing: 'time',
  };
  if (rootMap[char.rootId]) return rootMap[char.rootId];
  const sectMap = {
    taixuan: 'sword', qingyun: 'star', danxia: 'pill', tianyin: 'karma',
    wanxiang: 'array', hanshan: 'time', wanbao: 'space', wanshou: 'space',
    jiguan: 'array', xuemo: 'blood', hehuan: 'karma', youming: 'blood',
    zixiao_jian: 'sword', fanyu_chan: 'karma', leiyin_dian: 'thunder',
    lingyun_dan: 'pill', xinghe_ge: 'array', yushou_gu: 'space',
    jiuyou_gui: 'time', wuxiang_mo: 'blood',
  };
  if (sectMap[char.sectId]) return sectMap[char.sectId];
  return 'sword';
}

export function gainLawExp(state, amount, preferredLawId = null, { allowCascade = true } = {}) {
  const c = state.char;
  if (amount > 0 && lawTideMult(state) !== 1) amount = Math.round(amount * lawTideMult(state)); // 千年之势·封闭自守
  c.laws = c.laws || {};
  state.counters = state.counters || {};
  const defLaw = defaultLawFor(c);
  if (!c.lawExps || typeof c.lawExps !== 'object') {
    c.lawExps = {};
    if (c.lawExp > 0) c.lawExps[c.mainLawId || defLaw] = c.lawExp;
  }
  const origLid = preferredLawId && LAW_BY_ID[preferredLawId] ? preferredLawId : defLaw;
  if (!c.mainLawId) c.mainLawId = origLid;
  let lid = origLid;
  let cascadedFrom = null;
  if ((c.laws[lid] || 0) >= LAW_STAGES.length - 1) {
    if (!allowCascade) {
      state.counters.laws = Object.values(c.laws || {}).reduce((a, b) => a + Number(b || 0), 0);
      return [`${LAW_BY_ID[origLid].name}法则已臻圆满`];
    }
    // v9.5 审计修复：若指定/主修法则已圆满且允许溢流，自动流转至进度最高的未圆满法则（物品/符箓定向悟道禁用溢流防刷）
    const unmaxed = LAWS
      .map((l) => l.id)
      .filter((id) => (c.laws[id] || 0) < LAW_STAGES.length - 1)
      .sort((a, b) => ((c.laws[b] || 0) - (c.laws[a] || 0)) || ((c.lawExps[b] || 0) - (c.lawExps[a] || 0)));
    if (!unmaxed.length) {
      state.counters.laws = Object.values(c.laws || {}).reduce((a, b) => a + Number(b || 0), 0);
      return ['十道天地法则皆已臻圆满'];
    }
    cascadedFrom = origLid;
    lid = unmaxed[0];
  }
  const curLvl = c.laws[lid] || 0;
  const era = currentWorldEra(state);
  const perks = sectPerks(c);
  const arrayBoost = (lid === 'array' && perks.array) ? (1 + perks.array) : 1;
  const gfLawBoost = gfLawGainMult(state, lid);
  const genderLawBoost = (c.gender === '女' && (lid === 'pill' || lid === 'star')) ? 1.12 : 1;
  const taisuBoost = c.rootId === 'taisu' ? 2.2 : 1; // v9.13 太素空灵根：法则感悟 +120%
  const finalAmount = Math.max(1, Math.round(amount * (era.lawMult || 1) * arrayBoost * gfLawBoost * genderLawBoost * taisuBoost));
  c.lawExps[lid] = (c.lawExps[lid] || 0) + finalAmount;
  const out = [cascadedFrom
    ? `${LAW_BY_ID[cascadedFrom].name}法则已圆满，余韵自然流转入${LAW_BY_ID[lid].name}法则感悟 +${finalAmount}`
    : `${LAW_BY_ID[lid].name}法则感悟 +${finalAmount}`];
  let need = 60 * (curLvl + 1) * (curLvl + 1);
  while (c.lawExps[lid] >= need && (c.laws[lid] || 0) < LAW_STAGES.length - 1) {
    c.lawExps[lid] -= need;
    c.laws[lid] = (c.laws[lid] || 0) + 1;
    out.push(`【法则突破】${LAW_BY_ID[lid].name}法则迈入「${LAW_STAGES[c.laws[lid]]}」。`);
    recomputeDerived(c);
    if (c.rootId === 'taisu' && c.realm < REALMS.length - 1) {
      const add = gainExp(state, Math.round(needExp(c) * 0.2));
      if (add > 0) out.push(`【太素照见】法则进阶，化作修为 +${add.toLocaleString()}。`);
    }
    need = 60 * (c.laws[lid] + 1) * (c.laws[lid] + 1);
  }
  c.lawExp = c.lawExps[c.mainLawId || defLaw] || 0;
  state.counters.laws = Object.values(c.laws || {}).reduce((a, b) => a + Number(b || 0), 0);
  return out;
}

/** v8：六维属性上限随境界提高（炼气 40，每高一大境 +20，真仙 220）；轮回天赋加点不在此处被裁掉。 */
export function attrCap(realm = 0) {
  return 40 + Math.max(0, realm | 0) * 20;
}

export function recomputeDerived(char) {
  if (char.attrs) {
    const cap = attrCap(char.realm);
    const tBonus = char.talentAttrBonus || {};
    const initBonus = char.initAttrCapBonus || {};
    for (const k of ATTR_KEYS) {
      const kCap = cap + (tBonus[k] || 0) + (initBonus[k] || 0);
      if ((char.attrs[k] || 0) > kCap) char.attrs[k] = kCap;
    }
  }
  // 兼容旧存档与直接构造角色对象的默认字段补齐
  if (!Array.isArray(char.techniques)) char.techniques = [];
  if (!Array.isArray(char.equippedTechs)) char.equippedTechs = [];
  if (!Array.isArray(char.titles)) char.titles = [];
  if (!Array.isArray(char.secretsCleared)) char.secretsCleared = [];
  if (!char.sectBlacklist || typeof char.sectBlacklist !== 'object') char.sectBlacklist = {};
  if (char.sectLeaveUntil == null) char.sectLeaveUntil = 0;
  if (char.betrayCount == null) char.betrayCount = 0;
  if (char.playerSectName === undefined) char.playerSectName = null;
  if (char.playerSectLevel == null) char.playerSectLevel = 0;
  if (char.playerSectDisciples == null) char.playerSectDisciples = 0;
  if (char.spouseNpcId === undefined) char.spouseNpcId = null;
  if (char.stayRegionMonths == null) char.stayRegionMonths = 0;
  if (char.bonusLifespan == null) char.bonusLifespan = 0;
  if (!char.realmQualities || typeof char.realmQualities !== 'object') char.realmQualities = {};
  if (char.daoBaseQuality && !char.realmQualities[1]) char.realmQualities[1] = char.daoBaseQuality;
  if (char.goldenCoreQuality && !char.realmQualities[2]) char.realmQualities[2] = char.goldenCoreQuality;
  const maxCave = (char.realm || 0) >= 9 ? 12 : 9;
  char.caveLevel = clamp(Number(char.caveLevel) || 1, 1, maxCave);
  char.petLevel = clamp(Number(char.petLevel) || 1, 1, maxPetLevel(char));

  const active = activeTechniques(char);
  const root = ROOT_BY_ID[char.rootId];
  const realm = REALMS[char.realm] || REALMS[0];
  const pm = realm.powerMult || 1;
  const layerMult = 1 + (char.layer || 0) * 0.1;
  const qMult = qualityMultiplier(char);
  const equipMp = equippedGearBonuses(char).mp;

  const rawTechLifespan = active.reduce((acc, t) => acc + ((t.lifespan || 0) > 0 ? (t.lifespan || 0) * techStatMult(char, t.id) : (t.lifespan || 0)), 0);
  const techLifespan = clamp(rawTechLifespan, -50, 200);
  const lawLifespan = Math.min(300, lawBonusSum(char, 'lifespan'));
  const tBonus = titleBonuses(char);
  const pBonus = petBonuses(char);
  const sPerks = sectPerks(char);
  const lawHpMult = 1 + lawBonusSum(char, 'hp');
  const lawMpMult = 1 + lawBonusSum(char, 'mp');

  const baseMaxHp = toStandard((120 + effectiveAttr(char, '根骨') * 16) * pm * layerMult * qMult * lawHpMult, char.realm, char.layer, 'hp');
  const daoGuoHp = 1 + 0.02 * (Number(char.daoGuoEff) || 0);
  char.maxHp = Math.round((char.rootId === 'wulinggen' || char.rootId === 'taisu' ? baseMaxHp * 1.35 : baseMaxHp) * daoGuoHp);
  char.maxMp = Math.round((80 + effectiveAttr(char, '神识') * 14) * pm * layerMult * qMult * lawMpMult + equipMp * Math.sqrt(pm));

  const baseYears = (realm?.lifespan || 100)
    + (root?.lifespan || 0)
    + techLifespan
    + lawLifespan
    + (tBonus.lifespan || 0)
    + Math.min(240, pBonus.lifespan || 0)
    + Math.min(240, sPerks.lifespan || 0);
  const bonusCapMonths = Math.round(baseYears * 0.5 * 12);
  const bonusMinMonths = -Math.round(baseYears * 0.4 * 12);
  char.bonusLifespan = clamp(char.bonusLifespan || 0, -60000, 120000);
  const effectiveBonus = clamp(char.bonusLifespan, bonusMinMonths, bonusCapMonths);
  char.lifespanBase = Math.round(baseYears * 12);
  // v8 末法折寿：灵气低于 50 时，超出凡人 80 岁之上的修仙延寿随灵气折损至四成（确保突破高境永不倒扣寿元！）
  const yearNow = Math.max(1, Math.floor(((char.age ?? START_AGE_MONTHS) - START_AGE_MONTHS) / 12) + 1);
  const Lnow = lingqiAt(yearNow);
  let mofaMult = 0.4 + 0.6 * clamp(Lnow / 50, 0, 1);
  // v9.8.1 灵气减寿限速：灵气下滑时，这部分折寿最多按流逝时间的四倍走（防止高境界在灵气小起伏里一年少掉几百年，显示的余寿说没就没）
  {
    const extra = Math.max(1, char.lifespanBase + clamp(char.bonusLifespan, bonusMinMonths, bonusCapMonths) - 80 * 12);
    if (Number.isFinite(char._mofaEff) && Number.isFinite(char._mofaAge) && mofaMult < char._mofaEff) {
      const elapsed = Math.max(0, (char.age || 0) - char._mofaAge);
      mofaMult = Math.max(mofaMult, char._mofaEff - (elapsed * 4) / extra);
    }
    if (!Number.isFinite(char._mofaAge) || (char.age || 0) !== char._mofaAge || mofaMult > char._mofaEff) {
      char._mofaEff = mofaMult;
      char._mofaAge = char.age || 0;
    }
  }
  char.mofaMult = mofaMult;
  const mortalBaseMonths = 80 * 12;
  const totalBaseMonths = char.lifespanBase + effectiveBonus;
  const cultExtraMonths = Math.max(0, totalBaseMonths - mortalBaseMonths);
  const mofaAdjustedMonths = Math.min(totalBaseMonths, mortalBaseMonths) + cultExtraMonths * mofaMult;
  char.lifespan = Math.max(
    12 * 30,
    Math.round(char.lifespanFloor || 0),
    Math.round(mofaAdjustedMonths * jieshuMods(char.jieshu || 0).lifespanMult) + Math.round(Number(char.legacyLifespanAdj) || 0),
  );

  char.hp = clamp(char.hp, 0, char.maxHp);
  char.mp = clamp(char.mp, 0, char.maxMp);
  if (char.sectId) {
    char.sectRank = clamp(char.sectRank || 0, 0, SECT_RANKS.length - 1);
  } else {
    char.sectRank = 0;
  }
  if (!char.regionId) char.regionId = 'qingniu';
  if (!char.regionProgress) char.regionProgress = { [char.regionId]: 0 };
  if (REGION_BY_ID[char.regionId]) char.location = REGION_BY_ID[char.regionId].name;
  return char;
}

export function realmInfo(char) {
  return REALMS[char.realm];
}

export function needExp(char) {
  return expToNext(char);
}

export function isRealmMaxLayer(char) {
  return char.layer >= REALMS[char.realm].layers - 1;
}

export function canBreakthrough(char) {
  return char.exp >= needExp(char) && char.realm < REALMS.length - 1;
}

export function bottleneckStatus(state) {
  const c = state.char;
  if (!isRealmMaxLayer(c)) return { ok: true, missing: [], bottleneck: null };
  const bn = REALMS[c.realm]?.bottleneck;
  const gate = foundationGateMissing(state, (c.realm || 0) + 1);
  if (!bn) return gate ? { ok: false, missing: [gate], bottleneck: null } : { ok: true, missing: [], bottleneck: null };
  const missing = [];
  if (gate) missing.push(gate);
  const effDaoxin = effectiveAttr(c, '道心');
  if (bn.minDaoxin && effDaoxin < bn.minDaoxin) missing.push(`道心需达 ${bn.minDaoxin}（当前 ${Math.round(effDaoxin)}）`);
  if (bn.minFullLaws) {
    const fullCnt = fullLawCount(c);
    if (fullCnt < bn.minFullLaws) {
      missing.push(`须至少 ${bn.minFullLaws} 道法则达「法则圆满」（当前 ${fullCnt}/${bn.minFullLaws} 道，可在洞府切换参悟法则）`);
    }
  } else if (bn.minLawLevel && maxLawLevel(c) < bn.minLawLevel) {
    missing.push(`至少一道法则达「${LAW_STAGES[bn.minLawLevel]}」（当前 ${LAW_STAGES[maxLawLevel(c)]}）`);
  }
  if (bn.minArtifactLevel && (c.artifactLevel || 0) < bn.minArtifactLevel) {
    missing.push(`本命法宝需祭炼至 ${bn.minArtifactLevel} 阶（当前 ${c.artifactLevel || 0} 阶）`);
  }
  if (Array.isArray(bn.requiredTrials)) {
    for (const tid of bn.requiredTrials) {
      if (!isImmortalTrialDone(state, tid)) {
        const def = IMMORTAL_TRIAL_DEFS[tid];
        missing.push(`未过仙道试炼「${def?.name || tid}」（${def?.desc || '进洞府仙道试炼挑战'}）`);
      }
    }
  }
  if (bn.minRewrites) {
    const rw = Math.max(state.counters?.history_rewrites || 0, (state.rewrites || []).length);
    if (rw < bn.minRewrites) {
      missing.push(`本世须改写至少 ${bn.minRewrites} 桩大历史（当前 ${rw}/${bn.minRewrites} 桩）`);
    }
  }
  if (bn.noOweGrudges) {
    const owed = (state.grudges || []).filter((g) => g.status === 'owe').length;
    if (owed > 0) {
      missing.push(`因果未了：尚有 ${owed} 笔待报旧怨（须在「市集坊间 → 恩怨簿」了结后再证大罗）`);
    }
  }
  if (bn.requireNeedItem && bn.needItem && !hasItem(state, bn.needItem)) {
    const itemLabel = ITEM_BY_ID[bn.needItem]?.name || bn.needItem;
    missing.push(`必备仙品道引「${itemLabel}」尚未入手（可在丹房炼制，或从仙道试炼/纪元大事件获取）`);
  }
  // v9.2：天地灵机不足时不再死等数百年——可通过「高阶聚灵阵」「重大顿悟」或「高阶法则以道强破」三路破局！
  const plan = breakthroughLingqiPlan(state);
  if (!plan.naturalEnough && !plan.canBypassLingqi) {
    const nextName = REALMS[c.realm + 1]?.name || '下一境';
    const arrayHint = plan.neededCaveLevel
      ? `将洞府聚灵阵升至 ${plan.neededCaveLevel} 阶强聚灵机`
      : '本境聚灵阵已到头，可移居高灵福地或借宗门大阵';
    const lawHint = `洞府参悟求「重大顿悟」或任意法则至「${LAW_STAGES[plan.neededLawStage]}」`;
    missing.push(`当世天地灵气${lingqiWord(plan.worldLingqi)}，常规冲关撑不起${nextName}（破局：${arrayHint}，或${lawHint}，亦可静候灵潮）`);
  }
  return {
    ok: missing.length === 0,
    missing,
    bottleneck: bn,
    lingqiPlan: plan,
    forcedBy: !plan.naturalEnough && plan.canBypassLingqi ? plan.bypassMode : null,
  };
}

export function breakthroughChance(state) {
  const char = state.char;
  const root = ROOT_BY_ID[char.rootId];
  const tBonus = titleBonuses(char);
  const pBonus = petBonuses(char);
  const alignInfo = techAlignmentConflict(char);
  const era = currentWorldEra(state);
  const permBreak = (state.buffs?.permBreakBonus || 0)
    || (!state.flags?.dailyLife && talentLevel(state.meta, 't_niming') ? 6 * talentScale(talentLevel(state.meta, 't_niming')) : 0);
  // v9.3 整体提升突破难度：基础成算收紧，大境硬冲、心魔与伤势惩罚更重，更依赖专丹、道心与根基打磨
  const base = 0.84 - char.realm * 0.062;
  let p = base
    + (root?.breakBonus || 0) / 100
    + Math.min(150, effectiveAttr(char, '道心') + (tBonus.daoxin || 0)) * 0.0026
    + Math.min(120, effectiveAttr(char, '气运') + (pBonus.luck || 0)) * 0.0014
    + lawBonusSum(char, 'breakBonus') / 100
    + (state.buffs?.breakBonus || 0) / 100
    + (state.buffs?.majorEpiphany && isRealmMaxLayer(char) ? 0.12 : 0)
    + (state.buffs?.adBreakBless && isRealmMaxLayer(char) ? 0.15 : 0)
    + (state.buffs?.postReviveBless && isRealmMaxLayer(char) ? 0.15 : 0)
    + permBreak / 100
    + (era.breakBonus || 0) / 100
    - (alignInfo.breakPenalty || 0) / 100
    - char.demon * 0.0055
    - jieshuMods(char.jieshu || 0).breakPenalty / 100
    - (char.injuries || 0) * 0.025;
  if (char.rootId === 'hundun') p -= 0.05;
  if (char.rootId === 'tianling' && (char.realm || 0) < 2 && !isRealmMaxLayer(char)) {
    p = Math.max(0.95, p);
  }
  return clamp(p, 0.05, 0.96);
}

export function rootSpeed(char) {
  const root = ROOT_BY_ID[char.rootId];
  return root?.speed || 1;
}

export function rootPillEfficiency(state) {
  const c = state?.char;
  const rootId = c?.rootId || 'shuangling';
  const baseMap = {
    wulinggen: 0.50,
    taisu: 0.85,
    wuling: 0.62,
    siling: 0.76,
    sanling: 0.90,
    shuangling: 1.00,
  };
  let eff = Object.prototype.hasOwnProperty.call(baseMap, rootId) ? baseMap[rootId] : 1.12;
  if (isGoldenFingerActive(state, 'gf_bottle')) {
    eff = Math.max(1.0, eff);
  }
  const chaosCount = activeTechniques(c).filter((t) => WUXING_CHAOS_TECH_IDS.includes(t.id)).length;
  if (chaosCount > 0 && eff < 1.05) {
    eff = Math.min(1.05, eff + chaosCount * 0.15);
  }
  return +eff.toFixed(2);
}

export function hasWulingResonance(char) {
  return Boolean(
    (char?.rootId === 'wuling'
      && ((char.realm || 0) >= 4 || activeTechniques(char).some((t) => WUXING_CHAOS_TECH_IDS.includes(t.id))))
    // v9.13 五行归藏灵根：结丹起即开五行轮转
    || (char?.rootId === 'wuxing_guizang' && ((char.realm || 0) >= 2 || activeTechniques(char).some((t) => WUXING_CHAOS_TECH_IDS.includes(t.id)))),
  );
}

export function sectPerks(char) {
  if (!char?.sectId) return {};
  if (char.sectId === 'player_sect') {
    const lvl = clamp(Number(char.playerSectLevel) || 1, 1, 8);
    return {
      ...PLAYER_SECT_TEMPLATE.perks,
      speed: +(0.16 + lvl * 0.05).toFixed(2),
      atk: +(0.12 + lvl * 0.045).toFixed(2),
      def: +(0.1 + lvl * 0.035).toFixed(2),
      stones: Math.round(120 * lvl * Math.pow(1.35, Math.max(0, lvl - 3))),
      lifespan: 15 * lvl,
      attrs: { 道心: 2 + lvl, 悟性: 2 + lvl },
    };
  }
  const base = SECT_BY_ID[char.sectId]?.perks || {};
  return base;
}

export function panelMasteryCap(char) {
  if (char?.gfConcluded) return 0;
  return char?.gfAscended ? 90 : 65;
}

/** 修仙面板：解除 35 岁增速封顶，随年岁与境阶平滑成长（未升华最高 +65%，金仙「问道玉碟」升至 +90%）。 */
export function panelMastery(char) {
  if (char?.gfConcluded) return 0;
  const cap = panelMasteryCap(char);
  const years = Math.max(0, Math.floor(((char?.age || START_AGE_MONTHS) - START_AGE_MONTHS) / 12));
  const realmBonus = Math.max(0, Number(char?.realm) || 0) * (char?.gfAscended ? 4 : 2);
  const raw = years <= 35
    ? years + realmBonus
    : 35 + Math.floor(Math.pow(years - 35, 0.55) * 1.6) + realmBonus;
  return Math.max(0, Math.min(cap, raw));
}

export function techProficiencyOf(char, techId) {
  return clamp(Number(char?.techProficiency?.[techId]) || 0, 0, 100);
}

/** v9.11：本门功法在本门修行时的加成倍率（随职阶升高）。 */
export function sectTechMult(char) {
  // 自创宗门按门户等级算（一阶门户 20%，每扩建一阶多 6%）；散修自己琢磨，最多 30%
  const rank = char?.sectId === 'player_sect'
    ? Math.max(0, Math.min(5, (Number(char?.playerSectLevel) || 1) - 1))
    : Math.max(0, Math.min(5, Number(char?.sectRank) || 0));
  const m = 1.2 + 0.06 * rank;
  return +(char?.sectId === 'sanxiu' ? Math.min(1.3, m) : m).toFixed(2);
}

export function techStatMult(char, techId) {
  if (!char) return 1;
  let mult = 1;
  if (char.goldenFingerId === 'gf_panel' && !char.gfConcluded) {
    const prof = techProficiencyOf(char, techId);
    mult *= prof >= 100 ? 1.35 : (1 + Math.floor(prof / 25) * 0.06);
  }
  if ((char.rootId === 'wuling' || char.rootId === 'wuxing_guizang') && WUXING_CHAOS_TECH_IDS.includes(techId)) {
    mult *= 1.45;
  }
  // v9.8.1：本门功法在本门修行时有长辈指点、同门印证（宗门路线不再被故人功法、书肆完全取代）
  // v9.11：职阶越高，长辈越肯点拨：外门 +20%，每升一阶再 +6%，太上长老 +50%
  if (char.sectId) {
    const tObj = char.techniques?.find((t) => t.id === techId);
    if (tObj?.sectId && tObj.sectId === char.sectId) mult *= sectTechMult(char);
  }
  if (char.rootId === 'wulinggen' || char.rootId === 'taisu') {
    const tObj = char.techniques?.find((t) => t.id === techId) || ALL_TECH_BY_ID[techId];
    if (BODY_SAINT_TECH_IDS.includes(techId) || tObj?.category === '体术') {
      mult *= 1.60;
    }
  }
  return +mult.toFixed(4);
}

export function gainTechProficiency(state, delta = 4) {
  const c = state?.char;
  if (!c || !isGoldenFingerActive(state, 'gf_panel')) return [];
  c.techProficiency = c.techProficiency || {};
  const notes = [];
  for (const t of activeTechniques(c)) {
    const before = clamp(Number(c.techProficiency[t.id]) || 0, 0, 100);
    if (before >= 100) continue;
    const after = clamp(before + delta, 0, 100);
    c.techProficiency[t.id] = after;
    if (before < 100 && after >= 100) {
      notes.push(`【修仙面板·功法圆满】${t.name}熟练度达 100% 圆满，全词条加成 ×1.35！`);
    }
  }
  return notes;
}

/**
 * v9.8.1 堵口子：化神起，每个小层「靠外力」得的修为（奇遇、事件、丹药、斗法）合计不超过本层所需的四成（掌天小绿瓶五成），
 * 余下必须闭关/修炼慢慢磨。9.7.1 里刷探索奇遇（按本层百分比给、不封顶）一百多年就能到大罗，就是这个口子。
 * 返回实际可得的修为与是否被卡；会记账到 char._extExpKey / _extExpUsed（按小层清零）。
 */
/**
 * 试玩修复：宗门灵脉、域外征战这类「比闭关快」的修行，超出闭关速度（倍率 1）的那部分算外力，受每层外力上限约束。
 * 返回实际可得的修为（还没加进去，调用方自己 gainExp）。
 */
export function cultivationExp(state, months, mult = 1) {
  mult *= markExpMult(state); // 大道印记每枚 +4%
  const base = Math.round(monthlyExp(state) * months);
  if (!(mult > 1)) return Math.round(base * Math.max(0, mult));
  const extra = takeExternalExp(state, Math.round(base * (mult - 1))).exp;
  return base + extra;
}

export function takeExternalExp(state, want, { bottle = false } = {}) {
  const c = state.char;
  const w = Math.max(0, Math.round(want || 0));
  if (isLegacyPaceRun(state)) return { exp: w, capped: false };
  if (!w || (c.realm || 0) < 4 || (c.realm || 0) >= REALMS.length - 1) return { exp: w, capped: false };
  const key = `${c.realm}:${c.layer}`;
  if (c._extExpKey !== key) { c._extExpKey = key; c._extExpUsed = 0; }
  const cap = Math.max(50, Math.round(needExp(c) * (bottle ? 0.5 : 0.4)));
  const room = Math.max(0, cap - (c._extExpUsed || 0));
  const exp = Math.min(w, room);
  c._extExpUsed = (c._extExpUsed || 0) + exp;
  return { exp, capped: exp < w };
}

/**
 * v9.8.1 后期「奇遇/斗法给修为」的折减：按比例给修为的奖励（expPct）与斗法所得修为，化神起逐境打折。
 * 玩家反馈后期靠刷奇遇、斗法几百年就到大罗；闭关速度不在这里动。只影响以后的所得，已有修为不动。
 */
export function lateExpDamp(realm) {
  const r = realm || 0;
  return r <= 3 ? 1 : r === 4 ? 0.5 : r === 5 ? 0.4 : r === 6 ? 0.33 : r === 7 ? 0.28 : r === 8 ? 0.24 : 0.2;
}

/**
 * v9.8.1 后期修行节奏：化神起闭关/修炼的月修为整体放慢（配合每层外力修为上限），
 * 让满养成的最优打法到大罗约三千年以上。只影响以后的修炼速度，已有修为、进度不动。
 */
// 下标 = 境界。化神到渡劫寿元偏紧（末法还会折寿），放慢得少；真仙以后寿元以万年计，放慢得多。
export const LATE_PACE = [1, 1, 1, 1, 0.5, 0.45, 0.42, 0.4, 0.42, 0.12, 0.12, 0.12, 1];
export function latePaceMult(realm, state = null) {
  if (state?.flags?.__paceV981 === false) return 1;
  return LATE_PACE[Math.max(0, Math.min(LATE_PACE.length - 1, realm || 0))];
}

/** 这一世是否还按 9.8.1 之前的旧节奏走（更新前已开始的一世）。 */
export function isLegacyPaceRun(state) {
  return state?.flags?.__paceV981 === false;
}

export function monthlyExp(state) {
  const char = state.char;
  if (char.realm >= REALMS.length - 1) return 0;
  const realm = REALMS[char.realm];
  const perks = sectPerks(char);
  const era = currentWorldEra(state);
  const activeTechSpeed = activeTechniques(char).reduce((acc, t) => acc + (t.speed || 0) * techStatMult(char, t.id), 0);
  const collectionSpeed = techCollectionBonus(char);
  const alignInfo = techAlignmentConflict(char);
  const cLvl = clamp(char.caveLevel || 1, 1, (char.realm || 0) >= 9 ? 12 : 9);
  const caveMult = cLvl <= 9 ? (1 + (cLvl - 1) * 0.18) : (2.44 + (cLvl - 9) * 0.32);
  const tBonus = titleBonuses(char);
  const techniques = activeTechSpeed + collectionSpeed + (alignInfo.evilMasteryBonus || 0);
  const lawSpd = lawBonusSum(char, 'speed');
  const lifeEpiBoost = (state.buffs?.lifespanEpiphanyUntil || 0) > (char.age || 0) ? 0.25 : 0;
  const buff = (state.buffs?.speed || 0) + lifeEpiBoost;
  const wuxingVal = effectiveAttr(char, '悟性');
  const genguVal = effectiveAttr(char, '根骨');
  const effWuxing = Math.min(80, wuxingVal) + Math.max(0, wuxingVal - 80) * 0.35;
  const effGengu = Math.min(80, genguVal) + Math.max(0, genguVal - 80) * 0.35;
  const base = 3.8 + effWuxing * 0.12 + effGengu * 0.035;
  const rawExt = (1 + (perks.speed || 0))
    * (1 + techniques)
    * caveMult
    * (1 + lawSpd)
    * (1 + (tBonus.speed || 0))
    * (1 + buff);
  const knee = 2.6 + (char.realm || 0) * 0.5;
  const rawCapped = rawExt <= knee ? rawExt : knee + Math.pow(rawExt - knee, 0.72);
  const extMult = Math.min(4.85 + (char.realm || 0) * 1.25, rawCapped);
  const minEraFactor = char.realm >= 10 ? 0.72 : char.realm === 9 ? 0.56 : 0.15;
  const eraFactor = clamp(1 + (era.speed || 0), minEraFactor, 1.85);
  const highRealmDrag = char.realm >= 11 ? 0.24
    : char.realm === 10 ? 0.24
      : char.realm === 9 ? 0.22
        : char.realm >= 7 ? 0.155
          : char.realm === 6 ? 0.175
            : char.realm === 5 ? 0.205
              : char.realm === 4 ? 0.31
                : 1;
  const speed = rootSpeed(char) * extMult * eraFactor * highRealmDrag;
  const demonFactor = isGoldenFingerAscended(state, 'gf_devour')
    ? (1 + clamp((char.demon || 0) / 220, 0, 0.35))
    : (1 - clamp(char.demon / 260, 0, 0.7));
  const jMult = jieshuMods(char.jieshu || 0).speedMult;
  const panel = char.goldenFingerId === 'gf_panel' ? 1 + panelMastery(char) / 100 : 1;
  const pureMortalBoost = isGoldenFingerAscended(state, 'gf_none') ? 1.25 : 1;
  const yinYangMult = (
    (char.gender === '男' && ['taiyang', 'huo', 'jin', 'lei'].includes(char.rootId))
    || (char.gender === '女' && ['taiyin', 'shui', 'bing', 'mu'].includes(char.rootId))
  ) ? 1.10 : 1;
  return Math.max(1, Math.round(base * speed * realm.monthly * demonFactor * jMult * panel * pureMortalBoost * yinYangMult * latePaceMult(char.realm, state)));
}

export function gainExp(state, amount) {
  const char = state.char;
  if (char.realm >= REALMS.length - 1) return 0;
  const before = char.exp;
  char.exp = Math.min(needExp(char), char.exp + Math.max(0, Math.round(amount)));
  return char.exp - before;
}

export function advanceMonths(state, months, rng) {
  const char = state.char;
  const notes = [];
  char.age += months;
  char.stayRegionMonths = (char.stayRegionMonths || 0) + months;
  if (char.danDu) char.danDu = Math.max(0, char.danDu - 2 * months); // v9.8.1 丹毒随年月慢慢散去
  recoverVeins(state, months, lingqiAt(yearOf(state))); // v9.9 不在那里闭关的地方，灵脉慢慢回来
  state.counters = state.counters || {};
  state.counters.stay_home = Math.max(state.counters.stay_home || 0, Math.floor(char.stayRegionMonths / 12));

  const healMult = char.rootId === 'mu' ? 1.5 : 1;
  const regen = Math.round(char.maxHp * 0.12 * months * healMult);
  char.hp = clamp(char.hp + regen, 0, char.maxHp);
  const mpRegenMult = hasWulingResonance(char) ? 2 : 1;
  char.mp = clamp(char.mp + Math.round(char.maxMp * 0.2 * months * mpRegenMult), 0, char.maxMp);
  const perks = sectPerks(char);
  if (char.sectId && char.sectId !== 'sanxiu') {
    const pm = REALMS[char.realm]?.powerMult || 1;
    const stipend = Math.round(((perks.stones || 0) + (char.sectRank || 0) * 15) * Math.sqrt(pm) * months * 0.5);
    if (stipend) { char.stones += stipend; notes.push(`门户月俸 +${stipend} 灵石`); }
    char.contribution += Math.round((char.sectRank || 0) * 2 * months);
  }
  const era = currentWorldEra(state);
  const pBonus = petBonuses(char);
  const pureMortalImmune = isGoldenFingerAscended(state, 'gf_none');
  const femDemonMult = char.gender === '女' ? 0.88 : 1;
  const demonResist = clamp((perks.demonResist || 0) + lawBonusSum(char, 'demonResist') + (pBonus.demonResist || 0) + (char.gender === '女' ? 0.12 : 0), 0, 0.88);
  const demonChance = 0.02 * months * (1 - demonResist) * (era.demonMult || 1);
  if (!pureMortalImmune && char.demon > 0 && rng && rng.chance(demonChance)) {
    const dStep = +(1 * femDemonMult).toFixed(2);
    char.demon = Math.min(100, char.demon + dStep);
    notes.push(`夜半梦魇惊魂，心魔 +${Number.isInteger(dStep) ? dStep : +dStep.toFixed(1)}`);
  }
  if (!pureMortalImmune && perks.demon && months >= 6 && rng && rng.chance(0.35 * (1 - demonResist))) {
    const dGain = +(Math.max(1, Math.round(perks.demon * (months / 12))) * femDemonMult).toFixed(2);
    char.demon = clamp(char.demon + dGain, 0, 100);
    notes.push(`魔道血气侵蚀神魂，心魔 +${Number.isInteger(dGain) ? dGain : +dGain.toFixed(1)}`);
  }
  const gearDemon = equippedGearBonuses(char).demon;
  if (!pureMortalImmune && gearDemon > 0 && months >= 6 && rng && rng.chance(0.4 * (1 - demonResist))) {
    const dGain = +(Math.max(1, Math.round(gearDemon * (months / 12) * 0.5)) * femDemonMult).toFixed(2);
    char.demon = clamp(char.demon + dGain, 0, 100);
    notes.push(`随身魔器煞气侵染识海，心魔 +${Number.isInteger(dGain) ? dGain : +dGain.toFixed(1)}`);
  }
  const alignInfo = techAlignmentConflict(char);
  if (alignInfo.conflict && months >= 6) {
    const rawGain = Math.round(alignInfo.demonPerHalfYear * (months / 6) * (1 - demonResist * 0.5));
    const gain = +(Math.max(1, rawGain) * femDemonMult).toFixed(2);
    char.demon = clamp(char.demon + gain, 0, 100);
    notes.push(`正邪功法同修气机相冲，心魔 +${Number.isInteger(gain) ? gain : +gain.toFixed(1)}`);
  }
  if (char.injuries > 0 && months >= 3) char.injuries = Math.max(0, char.injuries - 1);
  // v8：灵气随年代起落。不播报「篇章」，只在灵气明显变了的时候说一句人话
  syncEraTimeline(state);
  const chNow = (yearOf(state) > 10000 && eraChapter(state, yearOf(state))) || chapterForYear(yearOf(state));
  state.chapterId = chNow.id;
  const wordNow = lingqiWord(lingqiAt(yearOf(state)));
  if (state.lingqiWord && state.lingqiWord !== wordNow) {
    const order = ['断绝', '将尽', '稀薄', '平常', '充沛', '鼎盛'];
    const up = order.indexOf(wordNow) > order.indexOf(state.lingqiWord);
    notes.push(up
      ? `这些年，天地间的灵气一年比一年足（灵气${wordNow}），吐纳比从前快了。`
      : `这些年，天地间的灵气一年比一年薄（灵气${wordNow}），修行比从前慢了。`);
  }
  state.lingqiWord = wordNow;
  recomputeDerived(char);
  state.stats.years = Math.floor((char.age - START_AGE_MONTHS) / 12);
  return notes;
}

export function isDead(state) {
  const c = state.char;
  return c.hp <= 0 || c.age >= c.lifespan;
}

export function attrSum(char, keys) {
  return keys.reduce((a, k) => a + (char.attrs[k] || 0), 0);
}
