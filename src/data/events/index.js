import { cleanHint, postureFromLabel } from './hintClean.js';
import { WILD_EVENTS } from './wild.js';
import { WORLD_EVENTS } from './world.js';
import { SECT_EVENTS } from './sect.js';
import { INNER_EVENTS } from './inner.js';
import { STORY_EVENTS, STORY_TRIGGERS } from './story.js';
import { WILD_EXPANSION } from './expansion_wild.js';
import { SECT_EXPANSION } from './expansion_sect.js';
import { HIGH_EXPANSION } from './expansion_high.js';
import { ENDGAME_EXPANSION } from './expansion_endgame.js';
import { INK_EXPANSION } from './expansion_ink.js';
import { WEBNOVEL_EXPANSION, WEBNOVEL_TRIGGERS } from './expansion_webnovel.js';
import { REGION_EXPANSION } from './expansion_regions.js';
import { SECT_DEEP_EXPANSION } from './expansion_sects_deep.js';
import { WORLD_REGIONS_LOW } from './world_regions_low.js';
import { WORLD_REGIONS_HIGH } from './world_regions_high.js';
import { WORLD_SECTS_ALL } from './world_sects_all.js';
import { WORLD_KARMA_NPCS } from './world_karma_npcs.js';
import { NEMESIS_EVENTS, NEMESIS_TRIGGERS } from './nemesis.js';
import { ORIGIN_OPENINGS } from './origin_openings.js';
import { ORIGIN_PAYOFF_EVENTS, ORIGIN_PAYOFF_TRIGGERS } from './origin_payoffs.js';
import { ORIGIN_COMEBACK_EVENTS, ORIGIN_COMEBACK_TRIGGERS } from './origin_comebacks.js';
import { WANGGAN_EVENTS } from './expansion_wanggan.js';
import { EPOCH_EVENTS } from './epoch_events.js';
import { GF_FATE_EVENTS, GF_FATE_TRIGGERS } from './gf_jinxian_fates.js';
import { GENDER_WORLD_EVENTS } from './gender_world_events.js';
import { FATES_PAYOFF_EVENTS, FATES_PAYOFF_TRIGGERS } from './fates_payoff.js';
import { GREAT_CALAMITY_EVENTS } from './great_calamity.js';
import { ERA1_EVENTS_A } from '../history/era1_b002_b025.js';
import { ERA1_EVENTS_B } from '../history/era1_b026_b050.js';
import { ERA1_EVENTS_C } from '../history/era1_b051_b075.js';
import { ERA1_EVENTS_D } from '../history/era1_b076_b100.js';
import { HISTORY_EVENTS, HISTORY_REGION_EVENTS } from '../history/index.js';

export const ALL_EVENTS = [
  ...GREAT_CALAMITY_EVENTS,
  ...WILD_EVENTS,
  ...WORLD_EVENTS,
  ...SECT_EVENTS,
  ...INNER_EVENTS,
  ...STORY_EVENTS,
  ...WILD_EXPANSION,
  ...SECT_EXPANSION,
  ...HIGH_EXPANSION,
  ...ENDGAME_EXPANSION,
  ...INK_EXPANSION,
  ...WEBNOVEL_EXPANSION,
  ...REGION_EXPANSION,
  ...SECT_DEEP_EXPANSION,
  ...WORLD_REGIONS_LOW,
  ...WORLD_REGIONS_HIGH,
  ...WORLD_SECTS_ALL,
  ...WORLD_KARMA_NPCS,
  ...NEMESIS_EVENTS,
  ...ORIGIN_OPENINGS,
  ...ORIGIN_PAYOFF_EVENTS,
  ...ORIGIN_COMEBACK_EVENTS,
  ...WANGGAN_EVENTS,
  ...EPOCH_EVENTS,
  ...GF_FATE_EVENTS,
  ...GENDER_WORLD_EVENTS,
  ...FATES_PAYOFF_EVENTS,
  ...ERA1_EVENTS_A,
  ...ERA1_EVENTS_B,
  ...ERA1_EVENTS_C,
  ...ERA1_EVENTS_D,
  ...HISTORY_EVENTS,
  ...HISTORY_REGION_EVENTS,
];

/**
 * v8：世界换成宁朝五域。带旧九州专名的事件一律撤出随机池与主线触发。
 */
export const LEGACY_TERMS = ['九州', '青牛', '落霞', '妖森', '归墟', '北荒', '昆仑', '九霄', '天门', '飞升', '太玄', '青云', '丹霞', '天音', '万象', '寒山', '万宝', '万兽', '机关城', '血魔', '合欢', '幽冥', '苏晚晴', '陆沉舟', '药尘子', '顾青衣', '血煞', '林昊', '云霓', '玄机老人', '墨衡', '白幽', '青莲', '司命', '东海', '中州圣域', '魔域', '仙城', '大梁', '仙界', '上界', '仙帝'];

/**
 * 趣味成就源事件放宽上限至结丹（maxRealm: 2），防止玩家筑基太快导致趣味成就永久绝版。
 */
const RELAX_ACHIEVEMENT_CAPS = {
  ev_x_chicken: 2,
  ev_x_slave_market: 2,
  ev_x_dice_house: 2,
  ev_x_magistrate: 2,
  ev_x_prisoner_escort: 2,
  ev_x_escort_job: 2,
  ev_x_boar_snare: 2,
  ev_x_conscription: 2,
  ev_sect_bully: 2,
};

/**
 * 境界上限补丁：凡俗琐事、低阶跑腿、外门杂役、初阶洞窟与坊市摊贩，补齐合理 maxRealm，彻底消灭高境穿帮。
 */
const REALM_CAPS = {
  // 炼气期（0）：凡人盗匪、野狼、药圃短工、青石镇与临河短工琐事
  ev_road_bandit: 0, ev_x_wolf_pack: 0, ev_x_arena: 0, ev_x_river_pirates: 0,
  ev_x_herb_slope: 0, ev_herb_garden: 0,
  c1_r_ferry_help: 0, c1_r_east_ditch: 0, c1_r_qian_san_price: 0, c1_r_xu_niang_herbs: 0, c1_r_shen_yan_workshop: 0,
  c1_r_zhao_shou_levy: 0, c1_r_old_kiln: 0, c1_r_lu_qing_cargo: 0, c1_r_refugee_shed: 0, c1_r_after_flood: 0,
  c1_r_grain_dock: 0, c1_r_south_polder: 0, c1_r_heifeng_toll: 0, c1_r_linhe_market: 0, c1_r_garrison_pay: 0,
  c1_r_dike_patrol: 0,

  // 筑基期为止（1）：凡野兽崽、荒井古洞、凡俗小妖、街头打更、散修摆摊
  ev_x_snake_den: 1, ev_x_wolf_cub: 1, ev_ancient_cave: 1, ev_h_ancient_cave: 1,
  ev_old_well: 1, ev_fox_fire: 1, ev_night_cry: 1, ev_poison_marsh: 1, ev_water_ghost: 1, ev_cave_echo: 1,
  ev_lost_child: 1, ev_x_mountain_shrine: 1, ev_x_dry_well: 1, ev_x_mist_wood: 1, ev_x_old_hunter: 1,
  ev_x_hollow_tree: 1, ev_x_antler_beast: 1, ev_x_dead_village: 1, ev_x_grave_robber: 1, ev_x_dead_traveler: 1,
  ev_x_rock_ape: 1, ev_x_lost_trail: 1, ev_x_dew_grass: 1, ev_x_night_watch: 1,
  ev_s_sanxiu_temple: 1, ev_s_sanxiu_stall: 1,

  // 结丹期为止（2）：外门/内门差事、师弟借石、内门大比、坊市捡漏、凡城围城、义军揭竿、低阶秘泉等
  ev_sect_mission: 2, ev_sect_library: 2, ev_sect_pill_room: 2, ev_sect_elder: 2, ev_sect_arena: 2,
  ink_arena_1: 2, ev_s_borrow_stones: 2, ev_s_elder_silence: 2,
  ev_s_taixuan_borrow_sword: 2, ev_s_taixuan_sword_tomb: 2, ev_s_taixuan_ask_sword: 2,
  ev_s_qingyun_rule_two: 2, ev_s_qingyun_cloud_sea: 2,
  ev_s_danxia_watch_fire: 2, ev_s_danxia_taste_drug: 2, ev_s_danxia_herb_garden: 2,
  ev_s_tianyin_sutra: 2, ev_s_tianyin_bell: 2,
  ev_s_wanxiang_frozen_ink: 2, ev_s_hanshan_snow_house: 2, ev_s_hanshan_dark_hall: 2,
  ev_s_wanbao_ledger: 2, ev_s_wanbao_debt: 2,
  ev_s_wanshou_cub: 2, ev_s_wanshou_three_months: 2,
  ev_s_jiguan_stairs: 2, ev_s_jiguan_puppet: 2,
  ev_s_xuemo_quota: 2,
  ev_s_youming_ferry: 2, ev_s_youming_grave: 2,
  ev_s_monthly_wage: 2, ev_s_chore_board: 2, ev_s_law_hall: 2,
  wsa_tx_04: 2, wsa_ty_05: 2, wsa_ws_01: 2, wsa_ws_02: 2, wsa_ym_01: 2,
  wsa_sx_01: 2, wsa_sx_02: 2, wsa_sx_03: 2, wsa_sx_05: 2,
  sd_taixuan_1: 2, sd_qingyun_1: 2, sd_danxia_1: 2, sd_wanbao_1: 2, sd_sanxiu_1: 2,
  wn_stall_leak_1: 2, wn_pet_egg_1: 2, wn_blood_trial_1: 2,
  ev_temple_rain: 2, ev_talking_crane: 2, ev_dead_cultivator: 2, ev_ghost_wedding: 2, ev_broken_stele: 2,
  ev_lantern_festival: 2, ev_refugees: 2, ev_teahouse_story: 2, ev_plague_village: 2,
  ev_demon_tide: 2, ev_old_acquaintance: 2, ev_caravan: 2, ev_mortal_wedding: 2,
  ev_x_guiding_light: 2, ev_x_wandering_monk: 2, ev_x_woodcutter: 2, ev_x_fox_den: 2,
  ev_x_rogue_ambush: 2, ev_x_stone_circle: 2, ev_x_moon_spring: 2, ev_x_cliff_carving: 2,
  ev_x_wind_gorge: 2, ev_x_spirit_spring: 2, ev_x_flower_maze: 2, ev_x_broken_temple: 2,
  ev_x_earth_vein: 2, ev_x_stone_gate: 2, ev_x_abyss_edge: 2, ev_x_gourd_hermit: 2,
  ev_x_market_stall: 2, ev_x_siege_city: 2, ev_x_sword_duel: 2, ev_x_teahouse_rumor: 2,
  ev_x_exam_hall: 2, ev_x_rebel_banner: 2, ev_x_debt_note: 2, ev_x_singer: 2,
  ev_x_temple_fair: 2, ev_x_general_tent: 2, ev_x_red_dust: 2,
  ev_i_family_letter: 2, wkn_mortal_3: 2, wkn_mortal_13: 2, reg_yaosen_cave: 2,

  // 元婴期为止（3）：黑市销赃、结丹遗府、边哨拉锯、中型拍卖等
  ev_x_black_market: 3, ev_auction: 3, ev_love_meet: 3, wn_ambush_1: 3,
  ev_x_bone_bridge: 3, ev_x_ancient_altar: 3, ev_x_ice_cavern: 3, ev_x_hanging_coffins: 3,
  ev_x_blood_pool: 3, ev_x_jindan_ruin: 3, ev_x_thunder_ridge: 3, ev_x_mountain_god: 3,
  ev_s_qingyun_two_peaks: 3, ev_s_wanxiang_star: 3, ev_s_border_post: 3, ev_s_mourning_stele: 3,
  ev_i_scale: 3, ev_i_blood_color: 3, ev_i_memory_gap: 3,
  wsa_sx_07: 3,
};

for (const ev of ALL_EVENTS) {
  if (RELAX_ACHIEVEMENT_CAPS[ev.id] != null) {
    ev.maxRealm = RELAX_ACHIEVEMENT_CAPS[ev.id];
    continue;
  }
  const cap = REALM_CAPS[ev.id];
  if (cap != null && (ev.maxRealm == null || ev.maxRealm > cap)) {
    ev.maxRealm = cap;
  }
  // 为盘活的低境地域与外门池补齐兜底上限，防止高境触发炼气/筑基琐事
  if (!ev.history && ev.pool !== 'branch' && ev.pool !== 'story') {
    if ((ev.region === 'qingniu' || ev.region === 'luoxia') && ev.id !== 'wrl_lx_tea_1') {
      if (ev.maxRealm == null || ev.maxRealm > 2) ev.maxRealm = 2;
    } else if (ev.region === 'yaosen') {
      if (ev.maxRealm == null || ev.maxRealm > 3) ev.maxRealm = 3;
    } else if (ev.pool === 'sect' && (ev.minRealm || 0) === 0 && !ev.id.startsWith('gw_')) {
      if (ev.maxRealm == null || ev.maxRealm > 2) ev.maxRealm = 2;
    }
  }
}

/**
 * 标题：像网文章节名，一眼看到要点。去掉「中州 · 」「红尘 · 」「宿敌 · 」这类分类前缀，过长的另起短名。
 */
const TITLE_OVERRIDES = {
  ev_e_another_self: '另一个我',
  wrh_zz_tourney_3: '剑圣残影',
  wrh_zz_star_2: '星卫守阶',
  wrh_zz_star_4: '星盘复明',
  wrh_zz_rift_1: '江上裂空',
  wrh_zz_rift_2: '域外魔',
  wrh_zz_rift_3: '界壁凝晶',
  wrh_zz_06: '星河倒灌',
  wrh_zz_07: '黑龙出渊',
  wrh_zz_10: '镜中心魔',
  wrh_zz_14: '妖王叩关',
  wrh_zz_18: '试灵甲',
  wrh_zz_19: '九转丹会',
  wrh_zz_23: '竹林听道',
  wrh_zz_24: '地脉断裂',
  wrh_zz_26: '青铜暴走',
  wrh_zz_27: '红线断恩仇',
  wrh_zz_30: '剑灵问心',
  wrh_zz_32: '古药圃',
  wsa_sx_07: '散修傲骨',
  wkn_mortal_1: '一碗粥',
  wkn_mortal_15: '郎中遗札',
  wkn_mortal_23: '老城新颜',
  wkn_mortal_27: '公主铜镜',
  wkn_trib_2: '善尸',
  wkn_trib_3: '恶尸',
  wkn_trib_10: '紫气东来',
  cb_fallen_clan: '莫欺少年穷',
  cb_farmer: '槐下恶客',
  cb_royal: '一杯冷茶',
  cb_merchant: '二叔登门',
  cb_orphan: '旧狗拦路',
  cb_scholar: '登门求符',
  cb_hunter: '旧识遇险',
  cb_wanderer: '酒肆剑鸣',
  cb_demon_child: '魔威',
  cb_artifact_spirit: '茶肆鉴剑',
  cb_outsider: '故人一揖',
  cb_late: '物是人非',
  payoff_three_year_oath: '玄衡三年约',
  payoff_fallen_clan_alt: '河洛试探',
  payoff_farmer_sword: '槐下报恩',
  payoff_farmer_bag: '旧袋暗记',
  payoff_farmer_mislead: '槐下指路',
  payoff_royal_assassin: '大内影卫',
  payoff_royal_envoy: '东宫秘使',
  payoff_merchant_shop: '药铺断货',
  payoff_orphan_slip: '兽皮玉简',
  payoff_scholar_elder: '雨渡白衣',
  payoff_hunter_spring: '三冬灵泉',
  payoff_hunter_wolf: '雪崖狼踪',
  payoff_wanderer_letter: '荐书试剑',
  payoff_wanderer_swordsman: '酒肆剑约',
  payoff_demon_scroll: '赤霞暗影',
  payoff_demon_mark: '神识寻踪',
  payoff_artifact_sword: '残剑初醒',
  payoff_outsider_pendant: '青玉旧主',
  e1b_b028_dl_xincheng: '碎石滩新城',
  e1b_b028_nz_lanzhuang: '街下渡口',
  e1b_b040_xc_yishe: '沙下驿舍',
  e1b_b049_xc_shisanquan: '十三泉戒文',
  h1c_b051_nanze_lunji: '无桨江船',
  h1c_b053_tianxia_saiche: '汽机车',
  h1c_b055_shanchuan_hangou: '街下老井',
  h1c_b062_dongling_houmei: '三十年文书',
  h1c_b066_shanchuan_chuanwu: '机轮船',
  e1d_b091_dongling_zaohua: '造化账',
  e1d_b091_xichui_jishui: '汲水经',
  e1d_b092_zhongzhou_tongmeng: '通盟书',
  e1d_b095_zhongzhou_dingxin: '定心安民令',
  c1_y001_nanze_requisition_ferry: '征粮',
  c1_y012_nanze_omen_dock_steps: '石阶水痕',
  c1_intervention_qingshi_market_field: '青石东田',
  c1_y001_beijing_arrears: '边军欠饷',
  c1_y008_beijing_deserters_forts: '逃兵空堡',
  c1_y026_beijing_frontier_localizes: '边务自理',
  c1_intervention_zhongzhou_office_academy: '官署书院',
  c1_y015_xichui_alternative_route_full: '备道满载',
  c1_intervention_xichui_wells_sand_route: '水井沙道',
};
const TITLE_BY_TEXT = {
  '梵钟镇魔与舍利问心': '梵钟问心',
  '观星阵破域外魔影': '星阵破魔',
  '冰窟阴潮与守墓鬼王': '守墓鬼王',
  '正道远征营求援': '远征求援',
  '地火魔炉铸剑谷': '魔炉铸剑',
  '煞风古驿息戈酒': '息戈酒',
  '万旗无风古战场': '古战场',
  '剑冢镇灵试仙心': '剑冢试心',
  '玄冥寒帝残魂醒': '寒帝残魂',
  '虚空魔帝跨界投影': '魔帝投影',
  '双峰星石阴阳局': '阴阳局',
  '玄冰峡女帝寒棺': '女帝寒棺',
  '玄黄母气地喷泉': '玄黄母气',
  '悬崖悟道花雨夜': '花雨悟道',
  '冰川半截杀伐剑': '半截剑',
  '洪荒异兽饮星潭': '异兽饮星',
};

// 全池统一清洗选项提示（含历史事件与宿命事件），并为无门槛空提示选项补齐 2~6 字中性行动姿态短签
const cleanChoices = (chs) => (Array.isArray(chs) ? chs : []).forEach((ch) => {
  // v9.8.1：按当时局面现算的提示（大劫「掂量对手」）由事件自己负责措辞，不再清洗
  if (typeof ch.hint === 'function') return;
  if (typeof ch.hint === 'string') ch.hint = cleanHint(ch.hint);
  else ch.hint = '';
  const c = ch.cost || {};
  if (c.stones > 0 && !/灵石/.test(ch.hint)) {
    ch.hint = [`花费 ${c.stones} 灵石`, ch.hint].filter(Boolean).join(' · ');
  }
  if (c.month > 0 && !/[月年]/.test(ch.hint)) {
    const tLabel = c.month >= 12 && c.month % 12 === 0 ? `${c.month / 12}年` : `${c.month}月`;
    ch.hint = [tLabel, ch.hint].filter(Boolean).join(' · ');
  }
  if ((c.hpStd > 0 || c.hp > 0) && !/气血|伤/.test(ch.hint)) {
    ch.hint = ['耗损气血', ch.hint].filter(Boolean).join(' · ');
  }
  if ((c.mpStd > 0 || c.mp > 0) && !/灵力/.test(ch.hint)) {
    ch.hint = ['耗损灵力', ch.hint].filter(Boolean).join(' · ');
  }
  if ((ch.combat || ch.outcome?.combat || ch.roll?.success?.combat) && !/斗法/.test(ch.hint)) {
    ch.hint = ['斗法', ch.hint].filter(Boolean).join(' · ');
  } else if (ch.roll?.fail?.combat && !/斗法/.test(ch.hint)) {
    ch.hint = [ch.hint, '失手斗法'].filter(Boolean).join(' · ');
  }
  if (!ch.hint) {
    ch.hint = postureFromLabel(ch.label);
  }
});

// 事件气血/灵力按当前境界标准分量缩放：同步转换 effects.hp/mp 与正数 choice.cost.hp/mp 为 hpStd/mpStd
const scaleEventVitals = (o) => {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { o.forEach(scaleEventVitals); return; }
  const fx = o.effects;
  if (fx && typeof fx === 'object') {
    if (typeof fx.hp === 'number') { fx.hpStd = fx.hp; delete fx.hp; }
    if (typeof fx.mp === 'number') { fx.mpStd = fx.mp; delete fx.mp; }
  }
  const cost = o.cost;
  if (cost && typeof cost === 'object') {
    if (typeof cost.hp === 'number' && cost.hp > 0) { cost.hpStd = cost.hp; delete cost.hp; }
    if (typeof cost.mp === 'number' && cost.mp > 0) { cost.mpStd = cost.mp; delete cost.mp; }
  }
  for (const v of Object.values(o)) if (v && typeof v === 'object') scaleEventVitals(v);
};

for (const ev of ALL_EVENTS) {
  scaleEventVitals(ev);
  cleanChoices(ev.choices);
  for (const n of Object.values(ev.nodes || {})) cleanChoices(n.choices);
  if (typeof ev.title === 'string' && ev.title.includes(' · ')) ev.title = ev.title.split(' · ').slice(1).join(' · ');
  if (TITLE_BY_TEXT[ev.title]) ev.title = TITLE_BY_TEXT[ev.title];
  if (TITLE_OVERRIDES[ev.id]) ev.title = TITLE_OVERRIDES[ev.id];
}

// 独立红尘散修苏晚晴线与白驼寒墟秘境（保留旧存档/测试兼容 flag 键名）予以放行
const REVIVED_EVENT_IDS = new Set(['ink_kunlun_1', 'ink_su_1', 'ink_su_2', 'ink_su_3']);

// 情节仍属旧设定或深海孤岛生态的事件，照旧隔离不出场
const LEGACY_EXTRA_IDS = [
  'wrl_qn_s05', 'wrl_lx_s12', 'wrl_lx_s15', 'wrl_gx_s10', 'wrl_gx_s14',
  'wrh_bh_06', 'wrh_bh_17', 'wsa_jg_09', 'wsa_ym_05', 'wkn_mortal_9',
  'wrl_gx_s04', 'wrh_bh_02', 'wrh_bh_12', 'wrh_bh_15', 'wrh_bh_31',
  'wrh_zz_04', 'wrh_zz_25', 'wrh_zz_31', 'wrh_kl_15', 'wsa_ym_04',
  'ev_s_hehuan_guard',
  'wrl_gx_s06', 'wrl_gx_s12', 'wrl_gx_s15', 'wrl_gx_s16', 'wrl_gx_s18', 'wrl_gx_s20', 'wrl_gx_s33',
  'wrh_kl_10', 'wrh_kl_11', 'wrh_kl_17', 'wrh_kl_22',
  'ev_sea_storm', 'ev_h_starfall_sea', 'ev_h_wreck', 'ev_h_isle', 'ev_h_immortal_ship', 'ev_h_sea_caravan',
];

export const LEGACY_EVENT_IDS = new Set([
  ...ALL_EVENTS.filter((ev) => {
    if (REVIVED_EVENT_IDS.has(ev.id)) return false;
    const txt = JSON.stringify(ev, (k, v) => (typeof v === 'function' ? v.toString() : v));
    return LEGACY_TERMS.some((t) => txt.includes(t));
  }).map((ev) => ev.id),
  ...LEGACY_EXTRA_IDS,
]);

export const ALL_STORY_TRIGGERS = [...ORIGIN_PAYOFF_TRIGGERS, ...GF_FATE_TRIGGERS, ...FATES_PAYOFF_TRIGGERS, ...STORY_TRIGGERS, ...WEBNOVEL_TRIGGERS, ...NEMESIS_TRIGGERS, ...ORIGIN_COMEBACK_TRIGGERS].filter((t) => !LEGACY_EVENT_IDS.has(t.id));
export { ALL_STORY_TRIGGERS as STORY_TRIGGERS };

export const POOL_COUNTS = ALL_EVENTS.reduce((acc, ev) => {
  acc[ev.pool] = (acc[ev.pool] || 0) + 1;
  return acc;
}, {});
