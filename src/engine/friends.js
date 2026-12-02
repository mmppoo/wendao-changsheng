/**
 * 活人道友与挚友生态系统（v9.2）：
 *
 * 1. 每位道友（12 位原典人物 + 玩家在五域榜单中「结交为友」的天骄）均拥有持续演化的独立档案 state.npcStates[id]：
 *    - 真实年岁与动态寿元（随破境真实延寿，步入暮年触发警讯，寿尽由后人接棒或立碑留遗物）；
 *    - 真实修为境界（-1=凡人/武者，0..9=炼气..真仙）与小层进度，随岁月自然修炼、卡关或突破；
 *    - 严格遵守天地灵气铁律：在当世灵气不足以支撑化神/炼虚时，任何道友绝不凭空偷破高境，
 *      除非玩家主动借高阶洞府聚灵阵为其护法！
 *    - 实时生平纪事（history[]）与近期动向（activity），让你清楚看到故人这些年都在干什么。
 * 2. 丰富的人情互动：
 *    - 结为莫逆挚友（好感 >= 45，不占道侣位）；
 *    - 引气点化（赠丹助凡人好友踏入炼气仙途，从此逆天延寿同行）；
 *    - 赠丹助破 / 亲身护法（帮卡关好友突破大境、寿元暴涨，且高阶聚灵阵可帮元婴挚友强冲化神）；
 *    - 邀约并肩探秘（按对方实时修为协同御敌探宝，双方涨修为、得灵宝并写入彼此生平）；
 *    - 飞剑传书（挚友/道侣随岁月偶发来信问候、分享五域风闻或捎来灵草丹药）。
 */
import { REALMS } from '../data/realms.js';
import { NPCS, NPC_BY_ID } from '../data/npcs.js';
import { REGION_BY_ID } from '../data/regions.js';
import { ITEM_BY_ID } from '../data/items.js';
import { clamp } from './rng.js';
import {
  yearOf, lingqiAt, lingqiWord, realmCapByLingqi,
  breakthroughLingqiPlan, hasItem, removeItem, addItem, gainLawExp, recomputeDerived,
} from './state.js';

/** 12 位原典道友的初始修为档案（realm=-1 代表凡人/武人，经玩家「引气点化」可踏入炼气仙途）。 */
export const CANON_NPC_CULT = {
  npc_su:       { realm: -1, layer: 0, mortalTitle: '凡人仓吏', talent: 1.05, baseLifespan: 86,  lawId: 'sword' },
  npc_lu:       { realm: -1, layer: 0, mortalTitle: '七品武人', talent: 1.00, baseLifespan: 88,  lawId: 'sword' },
  npc_lin:      { realm: -1, layer: 0, mortalTitle: '凡人灵农', talent: 0.92, baseLifespan: 82,  lawId: 'thunder' },
  npc_yao:      { realm: 0,  layer: 3, mortalTitle: '青石医修', talent: 0.96, baseLifespan: 118, lawId: 'pill' },
  npc_gu:       { realm: 0,  layer: 6, mortalTitle: '观星器修', talent: 1.08, baseLifespan: 126, lawId: 'karma' },
  npc_baiyou:   { realm: 1,  layer: 0, mortalTitle: '五域行商', talent: 1.02, baseLifespan: 215, lawId: 'karma' },
  npc_xuesha:   { realm: 1,  layer: 1, mortalTitle: '黑风凶修', talent: 1.12, baseLifespan: 220, lawId: 'blood' },
  npc_xuanji:   { realm: 1,  layer: 2, mortalTitle: '铜谷器师', talent: 1.06, baseLifespan: 230, lawId: 'array' },
  npc_yunni:    { realm: 1,  layer: 3, mortalTitle: '东岭药修', talent: 1.10, baseLifespan: 240, lawId: 'space' },
  npc_qinglian: { realm: 2,  layer: 2, mortalTitle: '镇关剑修', talent: 1.28, baseLifespan: 490, lawId: 'sword' },
  npc_moheng:   { realm: 2,  layer: 3, mortalTitle: '朔部大修', talent: 1.25, baseLifespan: 500, lawId: 'time' },
  npc_siming:   { realm: 3,  layer: 3, mortalTitle: '玄衡元婴', talent: 1.35, baseLifespan: 1180, lawId: 'star' },
};

/** 各境界基础寿元（年），道友破入新大境后真实延寿！ */
export const NPC_REALM_LIFESPAN = [125, 235, 480, 960, 2100, 4200, 7200, 12000, 20000, 60000, 120000, 250000, 500000];

/** 助友破境所需的对应丹药（覆盖凡人至太乙全十三境，化神以上严禁以廉价破障丹充数）。 */
export const FRIEND_BREAK_PILLS = {
  '-1': ['yinqi_dan', 'juling_dan', 'peiyuan_dan'],   // 凡人引气点化 -> 炼气一层
  '0':  ['zhuji_dan', 'pozhang_dan'],                 // 炼气大圆满 -> 筑基初期
  '1':  ['jiejin_dan', 'pozhang_dan'],                // 筑基大圆满 -> 结丹初期
  '2':  ['huaying_dan', 'pozhang_dan'],               // 结丹大圆满 -> 元婴初期
  '3':  ['huashen_dan', 'pozhang_dan'],               // 元婴大圆满 -> 化神初期
  '4':  ['xukong_jing', 'lianxu_dan'],                // 化神大圆满 -> 炼虚初期
  '5':  ['dao_fruit', 'heti_dan'],                    // 炼虚大圆满 -> 合体初期
  '6':  ['tiandao_lotus', 'dacheng_dan'],             // 合体大圆满 -> 大乘初期
  '7':  ['tianjie_dan', 'dacheng_dan'],               // 大乘大圆满 -> 渡劫一劫
  '8':  ['dujie_shengdan', 'tianjie_dan'],            // 渡劫三劫圆满 -> 真仙初期
  '9':  ['jiuzhuan_jinxian_dan'],                     // 真仙大圆满 -> 金仙初期
  '10': ['taiyi_hunyuan_guo'],                        // 金仙大圆满 -> 太乙初期
  '11': ['hongmeng_ziqi'],                            // 太乙大圆满 -> 大罗极境
};

const FRIEND_LETTERS = [
  { text: '近来山中灵雾渐浓，我将前月采得的一份灵物托商队捎来，望道友修行顺遂。', gift: 'lingcao' },
  { text: '前日路过坊市听闻五域风声渐紧，道友在外行走务必多留一分神识。顺附几块灵石备作盘缠。', stones: 180 },
  { text: '昨夜静坐忽悟你先前所言一语，心境大畅，已记入修行手札。待他日得闲，定当再与道友煮茶论道！', lawExp: 16 },
  { text: '近日与同道切磋颇有所得，特修书一封问安。长生路远，能有一二知己同行，实乃幸事。', daoxin: 1 },
  { text: '听坊间老人说起，上古高修曾在灵气未兴之世以高阶聚灵大阵强抽百里地脉破境。不知是真是假，权作趣闻捎与你一听。', lawExp: 12 },
  { text: '昨夜在驿栈遇到个自称旧纪元遗老的怪人，一身深不可测的气息，却闭口不谈当代之事。这五域水深得很，道友保重。', daoxin: 1 },
];

/** 凡人故人的家书：托商队捎来，不讲修行，不送法则感悟。 */
const MORTAL_LETTERS = [
  { text: '家里一切都好，今年收成还行。托商队捎去一包晒干的山货，你在外头别忘了吃饭。', gift: 'lingcao' },
  { text: '听来往的客商说你如今很有出息，我们这些老人逢人就提。捎去几块碎银折的灵石，路上买碗热汤。', stones: 120 },
  { text: '镇上新修了桥，河湾渡的老船夫前年走了。你若得空回来看看，还能认得路。', daoxin: 1 },
  { text: '近来眼睛不大好，这封信是请人代笔的。没什么要紧事，就是想问问你过得怎样。', daoxin: 1 },
];

export function formatFriendRealm(realm, layer = 0, mortalTitle = '凡人') {
  if (realm == null || realm < 0) return mortalTitle || '凡人';
  const def = REALMS[clamp(realm, 0, REALMS.length - 1)];
  if (!def) return '炼气一层';
  if (def.layers === 9) {
    const cn = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
    return `${def.name}${cn[clamp(layer, 0, 8)]}层`;
  }
  if (def.layers === 4) {
    const st = ['初期', '中期', '后期', '大圆满'];
    return `${def.name}${st[clamp(layer, 0, 3)]}`;
  }
  if (def.layers === 3) {
    const st = ['一劫', '二劫', '三劫圆满'];
    return `${def.name}${st[clamp(layer, 0, 2)]}`;
  }
  return def.name;
}

export function friendMaxLayer(realm) {
  if (realm < 0) return 0;
  return Math.max(0, (REALMS[realm]?.layers || 1) - 1);
}

export function friendLifespanFor(realm, bonusLifespan = 0, baseMortal = 85) {
  if (realm < 0) return baseMortal + (bonusLifespan || 0);
  const base = NPC_REALM_LIFESPAN[clamp(realm, 0, NPC_REALM_LIFESPAN.length - 1)] || 125;
  return base + (bonusLifespan || 0);
}

/** 获取全部人物定义（12 位原典道友 + 玩家从榜单结交的活人天骄好友）。 */
export function getAllFriendDefs(state) {
  const dyn = Object.values(state?.dynamicFriends || {});
  return [...NPCS, ...dyn];
}

export function getFriendDef(state, id) {
  return NPC_BY_ID[id] || state?.dynamicFriends?.[id] || null;
}

export function npcGenderOf(npc) {
  if (!npc) return '男';
  const g = npc.gender || npc.def?.gender || (npc.id && NPC_BY_ID[npc.id]?.gender);
  if (g === '女' || g === '男') return g;
  const key = String(npc.rivalId || npc.id || npc.name || '');
  if (!key) return '男';
  let h = 2166136261 >>> 0;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  }
  return (h % 2 === 1) ? '女' : '男';
}

export function isSpouseNpc(state, id) {
  const c = state?.char;
  if (!c || state.flags?.['道侣已故']) return false;
  return c.spouseNpcId === id || (id === 'npc_su' && Boolean(state.flags?.['道侣']) && !c.spouseNpcId && !state.flags?.['道侣_同船'] && !state.flags?.['道侣名_苏晚晴']);
}

function isFormerDeceasedSpouse(state, id) {
  const c = state?.char;
  if (!c || !state?.flags?.['道侣已故']) return false;
  return c.spouseNpcId === id || (id === 'npc_su' && Boolean(state.flags?.['道侣']) && !c.spouseNpcId && !state.flags?.['道侣_同船'] && !state.flags?.['道侣名_苏晚晴']);
}

export function pushHistory(st, year, text) {
  st.history = Array.isArray(st.history) ? st.history : [];
  st.history.unshift({ year, text });
  if (st.history.length > 10) st.history.length = 10;
}

/** 玩家互动（论道/赠礼/并肩探秘）推动修士好友真实进境，满 100% 时自动晋升本境小层直至触及大境瓶颈。 */
export function gainFriendExp(state, id, deltaPct) {
  const st = ensureNpcState(state, id);
  if (!st || st.deceased || st.realm < 0 || st.realm >= REALMS.length - 1) return null;
  const maxL = friendMaxLayer(st.realm);
  const raw = (st.expPct || 0) + Math.max(0, Number(deltaPct) || 0);
  let leveled = false;
  if (raw >= 100 && st.layer < maxL) {
    const steps = Math.min(maxL - st.layer, Math.max(1, Math.floor(raw / 100)));
    st.layer += steps;
    st.expPct = st.layer >= maxL ? Math.min(100, raw - steps * 100) : clamp(raw - steps * 100, 0, 95);
    st.stuck = st.layer >= maxL;
    leveled = true;
    const realmStr = formatFriendRealm(st.realm, st.layer, st.mortalTitle);
    st.activity = st.stuck
      ? `得你助益修至【${realmStr}】，已触及下一大境瓶颈`
      : `得你助益突破至【${realmStr}】，道心愈发稳固`;
    pushHistory(st, yearOf(state), `与你互动大有所得，修为进至【${realmStr}】`);
  } else {
    st.expPct = Math.min(100, raw);
    if (st.layer >= maxL && st.expPct >= 100) st.stuck = true;
  }
  return {
    leveled,
    realmStr: formatFriendRealm(st.realm, st.layer, st.mortalTitle),
    expPct: Math.round(st.expPct || 0),
  };
}

function buildInitialNpcState(state, def, id) {
  const yr = yearOf(state);
  const hasCanonCult = Boolean(CANON_NPC_CULT[id]);
  const cult = CANON_NPC_CULT[id] || {
    realm: def.initRealm ?? 0,
    layer: def.initLayer ?? 0,
    mortalTitle: def.title || '修士',
    talent: def.talent || 1.15,
    baseLifespan: def.lifespanYears || 90,
    lawId: def.lawId || 'sword',
  };
  const initRealm = cult.realm;
  const initLayer = cult.layer;
  const bornYear = def.bornYear ?? (yr - (def.initAge || 28));
  const initBonus = def.initBonusLifespan || 0;
  const lifespanYears = hasCanonCult
    ? friendLifespanFor(initRealm, initBonus, cult.baseLifespan || 85)
    : Math.max(
      def.lifespanYears || 85,
      friendLifespanFor(initRealm, initBonus, cult.baseLifespan || 85),
    );
  const st = {
    v: 1,
    id,
    name: def.name,
    title: def.title,
    bornYear,
    realm: initRealm,
    layer: initLayer,
    expPct: 20,
    talent: cult.talent || 1.0,
    mortalTitle: cult.mortalTitle || '凡人',
    lawId: cult.lawId || 'sword',
    bonusLifespan: initBonus,
    lifespanYears,
    generation: 1,
    spouseAwakenYears: 0,
    bond: isSpouseNpc(state, id) ? 'spouse' : 'acquaintance',
    stuck: initRealm >= 0 && initLayer >= friendMaxLayer(initRealm),
    stuckReason: '',
    agedOut: false,
    deceased: false,
    awakenedByPlayer: false,
    warnedOldAge: false,
    lastTickYear: yr,
    lastLetterYear: yr,
    lastCoopAge: -999,
    activity: initRealm < 0 ? '在凡尘忙于本业，尚未引气入体' : '正循序吐纳修行，稳固根基',
    history: [],
  };
  // 若旧存档已经过百年，首次初始化时按原典寿命先对齐是否已由后人接棒
  const initAge = Math.max(16, yr - bornYear);
  if (!isSpouseNpc(state, id) && initAge > lifespanYears) {
    applyNpcAgingOut(state, def, st, yr, true);
  }
  return st;
}

/** 确保指定道友/好友拥有完整动态成长档案（兼容所有旧存档无缝升级）。 */
export function ensureNpcState(state, id) {
  state.npcStates = state.npcStates || {};
  const existing = state.npcStates[id];
  if (existing && existing.v >= 1) return existing;

  const def = getFriendDef(state, id);
  if (!def) return null;
  const st = buildInitialNpcState(state, def, id);
  state.npcStates[id] = st;
  return st;
}

function applyNpcAgingOut(state, def, st, yr, silent = false) {
  st.generation = (st.generation || 1) + 1;
  if (def.successor) {
    const oldName = st.name;
    st.agedOut = true;
    const baseSuccName = def.successor.name;
    st.name = st.generation <= 2 ? baseSuccName : `${baseSuccName}（第${st.generation - 1}代传人）`;
    st.title = st.generation <= 2 ? def.successor.title : def.successor.title.replace(/（.*?）/g, '');
    st.bornYear = yr - 26;
    if (state.char?.relations && def.relationKey) {
      const rel = state.char.relations[def.relationKey] || 0;
      if (rel > 0) state.char.relations[def.relationKey] = Math.min(25, Math.round(rel * 0.3));
    }
    st.bond = 'acquaintance';
    // 后人继承衣钵，凡人仍为凡人，修士则从先辈低一境或炼气中期起步，重新开始长岁与修炼！
    const isMortal = (st.realm != null && st.realm < 0) || Boolean(def.mortal);
    const nextRealm = isMortal ? -1 : (st.realm >= 2 ? st.realm - 1 : Math.max(0, st.realm));
    st.realm = nextRealm;
    st.layer = nextRealm === 0 ? 3 : 0;
    st.expPct = 15;
    st.bonusLifespan = 0;
    st.lifespanYears = friendLifespanFor(st.realm, 0, 90);
    st.stuck = false;
    st.stuckReason = '';
    st.warnedOldAge = false;
    st.activity = `刚接掌${oldName}留下的旧业，正在整理先辈遗札`;
    pushHistory(st, yr, `故人${oldName}寿终坐化，由${st.name}接掌旧业与传承`);
    if (state.metNpcs?.[def.id]) state.metNpcs[def.id] = { metYear: yr, note: `${oldName}的传人` };
    if (!silent) {
      return `【故人仙逝】相识多年的「${oldName}」终究寿尽归尘，其旧业与传承现已由「${st.name}」（${formatFriendRealm(st.realm, st.layer)}）接掌。`;
    }
  } else {
    st.deceased = true;
    st.agedOut = true;
    st.activity = '已寿终坐化，唯留衣冠冢与昔年手札';
    pushHistory(st, yr, `${st.name}修至${formatFriendRealm(st.realm, st.layer, st.mortalTitle)}，终因寿元耗尽坐化尘世`);
    if (!silent) {
      return `【故人坐化】昔年榜上结交的好友「${st.name}」（${formatFriendRealm(st.realm, st.layer, st.mortalTitle)}）寿元耗尽坐化，临终托人送来一封绝笔信。`;
    }
  }
  return null;
}

/** 获取道友/好友此刻的完整动态快照（合并原典设定与实时年岁、修为、寿元、动向、生平；persist=false 时纯只读预览）。 */
export function liveNpcSnapshot(state, id, { persist = true } = {}) {
  const def = getFriendDef(state, id);
  if (!def) return null;
  const rawSt = persist
    ? ensureNpcState(state, id)
    : (state?.npcStates?.[id]?.v >= 1 ? state.npcStates[id] : buildInitialNpcState(state, def, id));
  const st = (!persist && isFormerDeceasedSpouse(state, id))
    ? { ...rawSt, deceased: true, agedOut: true, bond: 'acquaintance', activity: '已先你一步长眠尘土，唯留坟前孤灯' }
    : rawSt;
  if (persist && isFormerDeceasedSpouse(state, id)) {
    st.deceased = true;
    st.agedOut = true;
    if (st.bond === 'spouse') st.bond = 'acquaintance';
    st.activity = '已先你一步长眠尘土，唯留坟前孤灯';
  }
  const yr = yearOf(state);
  const sp = isSpouseNpc(state, id);
  if (persist && sp && st.bond !== 'spouse') st.bond = 'spouse';
  const age = Math.max(16, yr - st.bornYear);
  const lifespan = Math.max(st.lifespanYears || 85, friendLifespanFor(st.realm, st.bonusLifespan, 85));
  const remainYears = Math.max(0, lifespan - age);
  const realmStr = formatFriendRealm(st.realm, st.layer, st.mortalTitle);
  const rel = state.char?.relations?.[def.relationKey] || 0;

  let bondLabel = '初识';
  if (sp) bondLabel = '道侣';
  else if (st.bond === 'sworn') bondLabel = '莫逆挚友';
  else if (rel >= 25) bondLabel = '相知好友';
  else if (rel >= 10) bondLabel = '故交';

  let lifeTag;
  if (st.deceased) lifeTag = '故人已逝 · 留碑可祭';
  else if (sp) lifeTag = `${age}岁 · 道侣同行（${realmStr}）`;
  else if (age >= lifespan * 0.85) lifeTag = `${age}/${lifespan}岁 · 大限将至`;
  else if (age >= lifespan * 0.65) lifeTag = `${age}/${lifespan}岁 · 暮年霜鬓`;
  else lifeTag = `${age}/${lifespan}岁`;

  const useSucc = Boolean(st.agedOut && def.successor);
  return {
    id: def.id,
    name: st.name,
    gender: npcGenderOf(def),
    title: st.title,
    originalName: def.name,
    desc: useSucc
      ? ((st.generation || 2) > 2 ? `${def.successor.title.replace(/（.*?）/g, '')}一脉传到这一代，由${st.name.replace(/（.*?）/g, '')}接掌。先辈的旧业还在，认得你的老人却已经不多了。` : def.successor.desc)
      : (age >= 300 ? `（初识时）${def.desc}` : def.desc),
    chatLines: useSucc ? def.successor.chatLines : (def.chatLines || ['「大道漫漫，幸得与道友同行一程。」']),
    age,
    lifespan,
    remainYears,
    realm: st.realm,
    layer: st.layer,
    realmStr,
    expPct: Math.round(st.expPct || 0),
    stuck: Boolean(st.stuck),
    stuckReason: st.stuckReason || '',
    agedOut: Boolean(st.agedOut),
    deceased: Boolean(st.deceased),
    isSpouse: sp,
    isSworn: st.bond === 'sworn',
    rel,
    bondLabel,
    statusTag: lifeTag,
    activity: st.activity,
    history: st.history || [],
    isDynamic: Boolean(def.isDynamic),
    sectName: def.sectName || '',
    style: def.style || '',
    region: def.region || 'qingniu',
    stateRef: st,
    def,
  };
}

/** 玩家从五域榜单将某位交手过的天骄「结交为友」，从此他进入活人好友系统一起长岁、修行！ */
export function befriendLadderRival(game, rival, boardName = '五域榜单') {
  const s = game.state;
  const c = s.char;
  if (!rival || rival.isNemesis) return { error: '此乃与你结下死仇的宿敌，岂可轻易结交' };
  s.dynamicFriends = s.dynamicFriends || {};
  const existing = Object.values(s.dynamicFriends).find((f) => (rival.rivalId && f.rivalId && f.rivalId === rival.rivalId) || f.name === rival.name);
  if (existing) return { error: `你早已与「${rival.name}」结交为友，可在「人脉交游」里随时拜访` };
  const activeCount = Object.values(s.dynamicFriends).filter((f) => !s.npcStates?.[f.id]?.deceased).length;
  if (activeCount >= 8) return { error: '榜单结交的活人道友已满 8 位（精力有限，难以照应更多）' };

  const yr = yearOf(s);
  const seq = Object.keys(s.dynamicFriends).length + 1;
  const id = `dyn_${rival.rivalId || rival.name}_${yr}_${seq}`;
  const initRealm = clamp(Number(rival.realm ?? c.realm ?? 0), 0, REALMS.length - 1);
  const initLayer = clamp(Number(rival.layer ?? 0), 0, friendMaxLayer(initRealm));
  const initAge = rival.bornYear != null
    ? Math.max(16, yr - rival.bornYear)
    : (rival.age || Math.max(20, Math.round(22 + initRealm * 38 + initLayer * 5)));
  const bornYear = rival.bornYear != null ? rival.bornYear : (yr - initAge);
  const baseLife = friendLifespanFor(initRealm, 0, 120);
  // 关键审计修复（P0-3）：旧纪元遗老结交时保证余寿充裕（至少 +80 年），杜绝当帧坐化白领法则残片
  const minLifespan = Math.max(friendLifespanFor(initRealm, rival.isAncientLegacy ? 260 : 0, 120), initAge + 80);
  const initBonusLifespan = Math.max(rival.isAncientLegacy ? 260 : 0, minLifespan - baseLife);
  const regionId = c.regionId || 'qingniu';
  const def = {
    id,
    rivalId: rival.rivalId || null,
    name: rival.name,
    gender: rival.gender === '女' ? '女' : '男',
    title: `${rival.sectName || '五域'}天骄`,
    align: '中',
    region: regionId,
    minRealm: 0,
    relationKey: rival.name,
    bornYear,
    initAge,
    initRealm,
    initLayer,
    initBonusLifespan,
    talent: rival.isAncientLegacy ? 1.1 : clamp(1.12 + initRealm * 0.08, 1.1, 1.55),
    lifespanYears: minLifespan,
    likeItems: initRealm >= 3
      ? ['faze_canpian', 'huaying_dan', 'dao_fruit', 'xingchen_sha']
      : ['juling_dan', 'zhuji_dan', 'xuantie', 'pozhang_dan'],
    teachTechId: null,
    sparEnemy: rival.enemyId || 'sword_rogue',
    sectName: rival.sectName || '散修',
    style: rival.style || '剑法',
    isDynamic: true,
    isAncientLegacy: Boolean(rival.isAncientLegacy),
    desc: `昔年在《${boardName}》上与你交锋相识的${rival.sectName || '五域'}天骄，擅使「${rival.style || '独门绝艺'}」。不打不相识，如今与你互留传讯玉简，同赴长生大道。`,
    chatLines: [
      `「当日在《${boardName}》上与你过招，至今想来仍觉痛快！」`,
      `「五域风起云涌，你我切莫松懈，下回再比过！」`,
      `「听闻近来地脉异动频频，道友若要冲关，记得多备几份稳妥手段。」`,
    ],
    perkDesc: '榜单结交的活人天骄好友：会与你同步长岁、修炼、破境；论道可互印招式得修为与法则感悟，也可切磋、赠丹助破或邀约并肩探秘。',
  };
  s.dynamicFriends[id] = def;
  if (typeof rival === 'object') rival.friendId = id;
  s.metNpcs = s.metNpcs || {};
  s.metNpcs[id] = { metYear: yr, note: `${boardName}不打不相识` };
  c.relations[def.relationKey] = Math.max(c.relations[def.relationKey] || 0, 22);
  const st = ensureNpcState(s, id);
  st.bond = 'friend';
  st.activity = `刚与你在《${boardName}》结交，正在${def.sectName}潜修精进`;
  pushHistory(st, yr, `于《${boardName}》与你交锋后惺惺相惜，互留玉简结为好友`);
  return { ok: true, id, def, st };
}

/** 主动疏远并移除一名动态天骄好友（道侣除外），释放 8 个动态道友名额上限。 */
export function severDynamicFriend(state, id) {
  const s = state;
  const def = s?.dynamicFriends?.[id];
  if (!def || !def.isDynamic) return { ok: false, reason: '仅可疏远天骄榜结识的动态道友' };
  if (isSpouseNpc(s, id)) return { ok: false, reason: '已结为仙侣，不可轻易绝交疏远' };
  delete s.dynamicFriends[id];
  if (s.metNpcs) delete s.metNpcs[id];
  if (s.npcStates) delete s.npcStates[id];
  if (s.char?.relations && def.relationKey) delete s.char.relations[def.relationKey];
  if (s.ladder && typeof s.ladder === 'object') {
    for (const lad of Object.values(s.ladder)) {
      for (const rv of lad?.rivals || []) {
        if (rv && rv.friendId === id) delete rv.friendId;
      }
    }
  }
  return { ok: true, name: def.name };
}

/**
 * 随岁月流逝演算所有已结识道友与好友的年岁、修为、破境、寿元警讯与飞剑传书。
 * 严格遵守天地灵气上限 worldCapRealm —— 绝不让任何道友在低灵气年代偷破化神！
 */
export function tickFriends(game) {
  const s = game?.state;
  const c = s?.char;
  if (!s || !c || s.flags?.finished) return [];
  const yr = yearOf(s);
  const L = lingqiAt(yr);
  const worldCapRealm = realmCapByLingqi(L);
  const rng = game.rng;
  const notes = [];

  // 全服灵潮重开化神风闻（仅触发一次，第 851 年左右灵气达 70 时播报）
  if (worldCapRealm >= 4 && !s.flags.huashenEraOpened && yr >= 100) {
    s.flags.huashenEraOpened = true;
    const msg = `【灵潮初兴 · 化神重开】第 ${yr} 年，沉寂数百载的天地灵机终于${lingqiWord(L)}！五域无数枯守元婴大圆满的老祖纷纷闭关叩关，化神盛世重启！`;
    game.pushRumor(msg);
    notes.push(msg);
  }

  const metIds = Array.from(new Set([
    ...Object.keys(s.metNpcs || {}),
    ...Object.keys(s.dynamicFriends || {}),
    ...NPCS.filter((n) => (c.relations?.[n.relationKey] || 0) !== 0 || c.spouseNpcId === n.id).map((n) => n.id),
  ]));
  if (!metIds.length) return notes;

  for (const id of metIds) {
    const def = getFriendDef(s, id);
    if (!def) continue;
    const st = ensureNpcState(s, id);
    if (isFormerDeceasedSpouse(s, id) && st) {
      st.deceased = true;
      st.agedOut = true;
      if (st.bond === 'spouse') st.bond = 'acquaintance';
    }
    if (!st || st.deceased) continue;

    const totalDelta = yr - (st.lastTickYear || yr);
    if (totalDelta <= 0) continue;
    const startYear = st.lastTickYear || yr;
    st.lastTickYear = yr;

    const sp = isSpouseNpc(s, id);
    if (sp) st.bond = 'spouse';
    const rel = c.relations?.[def.relationKey] || 0;
    const isClose = sp || st.bond === 'sworn' || rel >= 25;

    // 按每步至多 5 年分段演算：确保闭关数十年时，好友真实经历多小层精进、跨大境破关、暮年预警与准确纪事年份
    let simYr = startYear;
    while (simYr < yr && !st.deceased) {
      const stepYears = Math.min(5, yr - simYr);
      simYr += stepYears;
      const sliceL = lingqiAt(simYr);
      const sliceCapRealm = realmCapByLingqi(sliceL);
      const qiSpeed = 0.35 + (sliceL / 100) * 1.15;

      // 1. 寿元核查与暮年警讯（道侣得你灵力长年滋养，与你同寿不计凡限）
      const age = Math.max(16, simYr - st.bornYear);
      const lifespan = Math.max(st.lifespanYears || 85, friendLifespanFor(st.realm, st.bonusLifespan, 85));
      st.lifespanYears = lifespan;

      if (!sp && age > lifespan) {
        const obit = applyNpcAgingOut(s, def, st, simYr, false);
        if (obit) {
          game.pushRumor(obit);
          if (notes.length < 3) notes.push(obit);
        }
        continue;
      }

      if (!sp && !st.warnedOldAge && age >= lifespan * 0.84 && isClose) {
        st.warnedOldAge = true;
        const hint = st.realm < 0
          ? '若赠丹引气点化，或可助其踏入仙途续命'
          : '若赠丹护法助其破境，尚可再延百载寿元';
        const warn = `【故人暮年】你的${st.bond === 'sworn' ? '挚友' : '好友'}「${st.name}」（${age}/${lifespan}岁 · ${formatFriendRealm(st.realm, st.layer, st.mortalTitle)}）已霜鬓渐深、大限将近；${hint}！`;
        st.activity = '气血渐衰，常于灯下翻看旧信，大限将近';
        pushHistory(st, simYr, `年届 ${age} 岁，气血渐衰、大限将近`);
        game.pushRumor(warn);
        if (notes.length < 3) notes.push(warn);
      }

      // 2. 修为自然推进（凡人未获点化不涨仙道修为；道侣若仍是凡人则受你双修滋养累计满两年踏入炼气）
      if (st.realm < 0) {
        if (sp) {
          st.spouseAwakenYears = (st.spouseAwakenYears || 0) + stepYears;
          if (st.spouseAwakenYears >= 2) {
            st.realm = 0;
            st.layer = 0;
            st.expPct = 20;
            st.lifespanYears = friendLifespanFor(0, st.bonusLifespan, 85);
            st.activity = '与你结侣同修后初感灵气，正式踏入炼气一层';
            pushHistory(st, simYr, '与你日夕同修，引气入体踏入【炼气一层】');
            const msg = `【道侣入道】道侣「${st.name}」受你长年灵气滋养，终于引气入体踏入【炼气一层】，寿元增至 ${st.lifespanYears} 岁！`;
            game.pushRumor(msg);
            if (notes.length < 3) notes.push(msg);
          } else {
            st.activity = '与你日夕同修，经脉已渐通灵气';
          }
        } else {
          st.activity = age >= lifespan * 0.7
            ? '虽步入暮年，仍守着旧业安稳度日'
            : '在尘世打理本业，尚未踏入仙途（可赠丹引气点化）';
        }
        continue;
      }

      // 修士道友按真实年限与灵气推进修为
      if (st.realm < REALMS.length - 1) {
        const yearsPerLayer = [4.5, 16, 48, 120, 260, 480, 760, 1100, 1600, 2600, 4200, 6800][st.realm] || 6800;
        const gainPct = (stepYears / yearsPerLayer) * 100 * (st.talent || 1) * qiSpeed * (sp ? 1.25 : 1);
        const rawExp = (st.expPct || 0) + gainPct;

        const maxL = friendMaxLayer(st.realm);
        if (rawExp >= 100) {
          if (st.layer < maxL) {
            // 小层自然精进（支持跨多年连破数小层）
            const steps = Math.min(maxL - st.layer, Math.max(1, Math.floor(rawExp / 100)));
            st.layer += steps;
            st.expPct = st.layer >= maxL ? Math.min(100, rawExp - steps * 100) : clamp(rawExp - steps * 100, 0, 95);
            st.stuck = st.layer >= maxL;
            st.activity = st.stuck
              ? `已修至${formatFriendRealm(st.realm, st.layer)}，正在筹备冲击${REALMS[st.realm + 1]?.name}瓶颈`
              : `近来勤修不辍，修为稳步进至${formatFriendRealm(st.realm, st.layer)}`;
            if (st.layer >= maxL && isClose) {
              pushHistory(st, simYr, `苦修有成，达【${formatFriendRealm(st.realm, st.layer)}】，触及下一大境瓶颈`);
            }
          } else {
            // 处于本境大圆满，尝试冲击下一大境 —— 严格受天地灵气上限 sliceCapRealm 约束！
            st.expPct = 100;
            st.stuck = true;
            const nextRealm = st.realm + 1;
            if (nextRealm > sliceCapRealm) {
              st.stuckReason = nextRealm >= 10
                ? `常世天地灵机难支${REALMS[nextRealm]?.name}，须借高阶聚灵大阵与福地护法`
                : `当世灵气${lingqiWord(sliceL)}，天地灵机撑不起${REALMS[nextRealm]?.name}`;
              st.activity = nextRealm >= 10
                ? `修至${formatFriendRealm(st.realm, st.layer)}，冲击${REALMS[nextRealm]?.name}超越常世灵机极限，须借你的高阶洞府聚灵阵与福地护法`
                : `修至${formatFriendRealm(st.realm, st.layer)}，受当世灵气掣肘暂难破入${REALMS[nextRealm]?.name}，只得静候灵潮（或借你的高阶洞府聚灵阵护法）`;
            } else {
              st.stuckReason = '';
              // 允许在灵气达标时尝试自然破境（每 5 年检定一次，绝不违背灵气上限）
              const tryChance = clamp(0.16 * (st.talent || 1) * stepYears / 3, 0.08, 0.45);
              if (rng && rng.chance(tryChance)) {
                st.realm = nextRealm;
                st.layer = 0;
                st.expPct = 10;
                st.stuck = false;
                st.warnedOldAge = false;
                st.lifespanYears = Math.max(st.lifespanYears, friendLifespanFor(st.realm, st.bonusLifespan, 85));
                const newLabel = formatFriendRealm(st.realm, st.layer);
                st.activity = `闭关多年终破瓶颈，新晋【${newLabel}】，意气风发`;
                pushHistory(st, simYr, `第 ${simYr} 年闭关破关，一举踏入【${newLabel}】，寿元增至 ${st.lifespanYears} 岁`);
                if (isClose) {
                  const msg = `【故人喜讯】你的${sp ? '道侣' : (st.bond === 'sworn' ? '挚友' : '好友')}「${st.name}」（${age}岁）破境成功，踏入【${newLabel}】，寿元增至 ${st.lifespanYears} 岁！`;
                  game.pushRumor(msg);
                  if (notes.length < 3) notes.push(msg);
                }
              } else {
                st.activity = `卡在${formatFriendRealm(st.realm, st.layer)}瓶颈多时，正筹措丹药谋求破入${REALMS[nextRealm]?.name}`;
              }
            }
          }
        } else {
          st.expPct = Math.min(99, rawExp);
          st.activity = st.stuck
            ? `卡在${formatFriendRealm(st.realm, st.layer)}瓶颈，苦思破关之法`
            : `在${REGION_BY_ID[def.region]?.name || '五域'}闭关吐纳（${formatFriendRealm(st.realm, st.layer)} · 进境 ${Math.round(st.expPct)}%）`;
        }
      }
    }

    if (st.deceased) continue;

    // 3. 高好感挚友/道侣主动飞剑传书（每 ≥8 年至多触发一封，不刷屏、极有温度）
    if (isClose && (yr - (st.lastLetterYear || 0)) >= 8 && rng && rng.chance(0.28) && notes.length < 2) {
      st.lastLetterYear = yr;
      const hasTopCave = (c.caveLevel || 1) >= 9;
      const isMortalFriend = (st.realm != null && st.realm < 0) || Boolean(getFriendDef(s, id)?.mortal);
      const tpl = (st.stuck && st.stuckReason && !isMortalFriend)
        ? {
          text: hasTopCave
            ? `我已卡在${formatFriendRealm(st.realm, st.layer)}多载，闻道友九阶洞府聚灵大阵早已大成，他日若得便，盼能借宝地一护！`
            : `我已卡在${formatFriendRealm(st.realm, st.layer)}多载，苦于当世灵气撑不起破境。听闻高阶聚灵大阵可逆天引灵，不知你洞府如今可曾筑成？`,
          lawExp: 18,
        }
        : rng.pick(isMortalFriend ? MORTAL_LETTERS : FRIEND_LETTERS);
      let extra = '';
      if (tpl.gift) {
        addItem(s, tpl.gift, 1);
        extra = `（随信附赠：${ITEM_BY_ID[tpl.gift]?.name} ×1）`;
      } else if (tpl.stones) {
        const amt = Math.round(tpl.stones * Math.pow(REALMS[Math.max(0, st.realm)]?.powerMult || 1, 0.45));
        c.stones += amt;
        extra = `（随信附赠：灵石 +${amt.toLocaleString()}）`;
      } else if (tpl.lawExp) {
        const lawOut = gainLawExp(s, tpl.lawExp, st.lawId || 'sword');
        extra = `（阅信触动：${lawOut[0] || `法则感悟 +${tpl.lawExp}`}）`;
      } else if (tpl.daoxin) {
        c.attrs.道心 += tpl.daoxin;
        recomputeDerived(c);
        extra = `（阅信明心：道心 +${tpl.daoxin}）`;
      }
      const msg = `【${isMortalFriend ? '家书' : '飞剑传书'} · ${st.name}】「${tpl.text}」${extra}`;
      pushHistory(st, yr, `${isMortalFriend ? '托人捎来家书问安' : '遣飞剑向你传书问安'}${extra}`);
      game.pushRumor(msg);
      notes.push(msg);
    }
  }

  return notes;
}

/** 计算玩家当前能帮该好友提供的破境方案（引气点化 / 赠丹助破 / 借高阶聚灵阵强破化神）。 */
export function friendBreakthroughHelpInfo(state, id, { persist = true } = {}) {
  const snap = liveNpcSnapshot(state, id, { persist });
  if (!snap || snap.deceased) return { available: false, reason: '故人已逝' };
  const st = snap.stateRef;
  if (st.realm >= REALMS.length - 1) return { available: false, reason: '对方已达此世绝巅' };

  const yr = yearOf(state);
  const worldCapRealm = realmCapByLingqi(lingqiAt(yr));
  const nextRealm = st.realm + 1;
  const rel = state.char?.relations?.[snap.def?.relationKey] || 0;
  const closeBond = snap.isSpouse || snap.isSworn;

  // 情形 A：凡人好友 -> 引气点化踏入炼气一层！
  if (st.realm < 0) {
    const pills = FRIEND_BREAK_PILLS['-1'];
    const ownedPill = pills.find((pid) => hasItem(state, pid)) || null;
    if (!closeBond && rel < 10) {
      return {
        available: true,
        kind: 'awaken',
        label: '引气点化（交情尚浅）',
        hint: '需先与对方交情达到 10，并备「引气丹 / 聚灵丹 / 培元丹」任一，方可引其踏入仙途',
        pillId: ownedPill,
        canExecute: false,
        reason: '需好感达到 10',
        nextRealm: 0,
      };
    }
    return {
      available: true,
      kind: 'awaken',
      label: ownedPill ? `引气点化（赠${ITEM_BY_ID[ownedPill]?.name}助其踏入仙途）` : '引气点化（助其踏入炼气仙途）',
      hint: ownedPill
        ? `三月 · 消耗 ${ITEM_BY_ID[ownedPill]?.name} ×1，引其踏入炼气一层、寿元延至 125 岁，好感 +18`
        : '需备「引气丹 / 聚灵丹 / 培元丹」任一，助凡人故交踏入仙途续命',
      pillId: ownedPill,
      canExecute: Boolean(ownedPill),
      reason: ownedPill ? '' : '需引气丹 / 聚灵丹 / 培元丹',
      nextRealm: 0,
    };
  }

  // 情形 B：修士好友未到大圆满，但已卡关或接近大圆满 -> 赠丹助破仅在大圆满/卡关时开放
  const maxL = friendMaxLayer(st.realm);
  const atPeak = st.layer >= maxL && (st.expPct >= 60 || st.stuck);
  if (!atPeak) {
    return { available: false, reason: '对方尚未触及大境瓶颈' };
  }

  const needArrayHelp = nextRealm > worldCapRealm;
  const plan = breakthroughLingqiPlan({ ...state, char: { ...state.char, realm: st.realm } });
  const canBorrowArray = !needArrayHelp || plan.arrayEnough;
  const pills = FRIEND_BREAK_PILLS[String(st.realm)] || ['dujie_shengdan'];
  const ownedPill = pills.find((pid) => hasItem(state, pid)) || null;
  const pillNames = pills.map((pid) => ITEM_BY_ID[pid]?.name || pid).join(' / ');
  const nextName = REALMS[nextRealm]?.name || '下一境';

  // 审计修复（P0-7）：护法须自身境界足够且交情深厚（杜绝炼气新手跨境白嫖高阶老祖道心与法则）
  const needPlayerRealm = needArrayHelp ? st.realm : Math.max(0, st.realm - 1);
  if ((state.char?.realm || 0) < needPlayerRealm) {
    return {
      available: true,
      kind: 'assist',
      label: `护法助破${nextName}（自身境界不足）`,
      hint: `需你自身修至${REALMS[needPlayerRealm]?.name}境，方有余力为${snap.realmStr}故人坐镇护法`,
      pillId: ownedPill,
      canExecute: false,
      reason: `需自身达${REALMS[needPlayerRealm]?.name}境`,
      nextRealm,
      borrowedArray: needArrayHelp,
    };
  }
  const needRel = needArrayHelp ? 35 : 25;
  if (!closeBond && rel < needRel) {
    return {
      available: true,
      kind: 'assist',
      label: `护法助破${nextName}（交情未足）`,
      hint: `破境护法关乎生死，需与对方好感达 ${needRel}（或结为莫逆挚友/道侣）方可托付后背`,
      pillId: ownedPill,
      canExecute: false,
      reason: `需好感达到 ${needRel}`,
      nextRealm,
      borrowedArray: needArrayHelp,
    };
  }

  if (needArrayHelp && !canBorrowArray) {
    const needLvl = plan.neededCaveLevel;
    const hintMsg = needLvl
      ? `当世灵气尚不足${nextName}，需你将洞府聚灵阵升至 ${needLvl} 阶以上方可借阵替其护法强冲`
      : `当前所在地域灵脉与九阶聚灵阵相加仍不足以撑起${nextName}（可移步赤霞旧府/玉门沙州等高灵福地、扩建宗门大阵或待灵潮更盛时再护法）`;
    const reasonMsg = needLvl
      ? `灵气不足且洞府聚灵阵阶位不够（需 ${needLvl} 阶）`
      : '当前灵气与局部聚灵尚不足（需高灵福地/宗门大阵或灵潮更盛）';
    return {
      available: true,
      kind: 'assist',
      label: needLvl ? `护法助破${nextName}（需 ${needLvl} 阶聚灵阵）` : `护法助破${nextName}（局部灵机尚不足）`,
      hint: hintMsg,
      pillId: ownedPill,
      canExecute: false,
      reason: reasonMsg,
      nextRealm,
      borrowedArray: true,
    };
  }

  return {
    available: true,
    kind: 'assist',
    label: needArrayHelp
      ? `借${state.char.caveLevel || 1}阶聚灵阵护法 · 助其强破${nextName}`
      : `赠丹护法 · 助其突破${nextName}`,
    hint: ownedPill
      ? `三月 · 消耗 ${ITEM_BY_ID[ownedPill]?.name} ×1${needArrayHelp ? '并借洞府聚灵阵强聚灵机' : ''}，助其破入${nextName}、寿元大涨，你亦可观摩印证大道`
      : `需备「${pillNames}」任一，方可护法助其破入${nextName}`,
    pillId: ownedPill,
    canExecute: Boolean(ownedPill),
    reason: ownedPill ? '' : `需 ${pillNames}`,
    nextRealm,
    borrowedArray: needArrayHelp,
  };
}

/** 执行「引气点化」或「赠丹护法助破」。 */
export function executeFriendBreakthroughHelp(game, id) {
  const s = game.state;
  const c = s.char;
  const info = friendBreakthroughHelpInfo(s, id);
  if (!info.available || !info.canExecute || !info.pillId) {
    return { error: info.reason || '当前无法助其破境' };
  }
  const snap = liveNpcSnapshot(s, id);
  const st = snap.stateRef;
  const def = snap.def;
  const pillName = ITEM_BY_ID[info.pillId]?.name || info.pillId;
  if (!removeItem(s, info.pillId, 1)) return { error: `储物袋中缺少${pillName}` };

  const yr = yearOf(s);
  const oldRealmStr = snap.realmStr;
  st.realm = info.nextRealm;
  st.layer = 0;
  st.expPct = st.realm >= REALMS.length - 1 ? 100 : 15;
  st.stuck = false;
  st.stuckReason = '';
  st.warnedOldAge = false;
  if (info.kind === 'awaken') st.awakenedByPlayer = true;
  st.lifespanYears = Math.max(st.lifespanYears, friendLifespanFor(st.realm, st.bonusLifespan, 85));
  const newRealmStr = formatFriendRealm(st.realm, st.layer);
  const relGain = info.kind === 'awaken' ? 18 : 15;
  c.relations[def.relationKey] = clamp((c.relations[def.relationKey] || 0) + relGain, -100, 100);

  if (info.kind === 'awaken') {
    st.activity = `得你以${pillName}引气点化，初入【${newRealmStr}】，正满怀欣喜吐纳修行`;
    pushHistory(st, yr, `得你赠予${pillName}并亲手引气点化，自凡躯踏入【${newRealmStr}】，寿元增至 ${st.lifespanYears} 岁`);
    game.pushRumor(`【点化故人】「${c.name}」以${pillName}亲手替故交「${st.name}」引气入体，助其踏入仙途！`);
  } else {
    st.activity = `得你护法破入【${newRealmStr}】，寿元暴涨至 ${st.lifespanYears} 岁，正在稳固境界`;
    pushHistory(
      st,
      yr,
      `得你赠予${pillName}${info.borrowedArray ? `并借 ${c.caveLevel || 1} 阶洞府聚灵阵强聚灵机` : ''}护法，自${oldRealmStr}一举破入【${newRealmStr}】，寿元增至 ${st.lifespanYears} 岁`,
    );
    game.pushRumor(`【护法破境】「${c.name}」${info.borrowedArray ? '开高阶聚灵阵' : ''}替挚友「${st.name}」护法，助其成功破入【${newRealmStr}】！`);
  }

  return {
    ok: true,
    kind: info.kind,
    borrowedArray: Boolean(info.borrowedArray),
    pillName,
    oldRealmStr,
    newRealmStr,
    lifespanYears: st.lifespanYears,
    relGain,
    snap: liveNpcSnapshot(s, id),
  };
}
