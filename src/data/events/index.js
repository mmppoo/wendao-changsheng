import { cleanHint } from './hintClean.js';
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
import { ERA1_EVENTS_A } from '../history/era1_b002_b025.js';
import { ERA1_EVENTS_B } from '../history/era1_b026_b050.js';
import { ERA1_EVENTS_C } from '../history/era1_b051_b075.js';
import { ERA1_EVENTS_D } from '../history/era1_b076_b100.js';
import { HISTORY_EVENTS, HISTORY_REGION_EVENTS } from '../history/index.js';

export const ALL_EVENTS = [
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
  ...ERA1_EVENTS_A,
  ...ERA1_EVENTS_B,
  ...ERA1_EVENTS_C,
  ...ERA1_EVENTS_D,
  ...HISTORY_EVENTS,
  ...HISTORY_REGION_EVENTS,
];

/**
 * v8：世界换成宁朝五域。带旧九州专名的事件一律撤出随机池与主线触发（代码保留，
 * 日后按新世界改写后再放回）。判定口径：事件全文含下列任一旧专名。
 */
export const LEGACY_TERMS = ['九州', '青牛', '落霞', '妖森', '归墟', '北荒', '昆仑', '九霄', '天门', '飞升', '太玄', '青云', '丹霞', '天音', '万象', '寒山', '万宝', '万兽', '机关城', '血魔', '合欢', '幽冥', '苏晚晴', '陆沉舟', '药尘子', '顾青衣', '血煞', '林昊', '云霓', '玄机老人', '墨衡', '白幽', '青莲', '司命', '东海', '中州圣域', '魔域', '仙城', '大梁', '仙界', '上界', '仙帝'];
/**
 * 境界上限补丁：凡人世界里能伤到你、或者把你当打零工后生的事件，境界高了还撞上就说不通
 * （化神被护院砸晕、元婴被差役架出县衙）。这里统一补上 maxRealm，不改各文件原文。
 */
const REALM_CAPS = {
  // 只在炼气期：凡人、野兽、地痞就能伤到你或拿捏你
  ev_road_bandit: 0, ev_x_chicken: 0, ev_x_wolf_pack: 0, ev_x_slave_market: 0, ev_x_prisoner_escort: 0,
  ev_x_magistrate: 0, ev_x_conscription: 0, ev_x_dice_house: 0, ev_x_escort_job: 0, ev_x_arena: 0,
  ev_x_river_pirates: 0, ev_x_herb_slope: 0, ev_herb_garden: 0,
  // 青石镇一带的短工与镇上琐事：扛包、拉风箱、押车、巡堤
  c1_r_ferry_help: 0, c1_r_east_ditch: 0, c1_r_qian_san_price: 0, c1_r_xu_niang_herbs: 0, c1_r_shen_yan_workshop: 0,
  c1_r_zhao_shou_levy: 0, c1_r_old_kiln: 0, c1_r_lu_qing_cargo: 0, c1_r_refugee_shed: 0, c1_r_after_flood: 0,
  c1_r_grain_dock: 0, c1_r_south_polder: 0, c1_r_heifeng_toll: 0, c1_r_linhe_market: 0, c1_r_garrison_pay: 0,
  c1_r_dike_patrol: 0,
  // 到筑基为止：蛇窟、同门欺生
  ev_x_snake_den: 1, ev_sect_bully: 1,
  // 到结丹为止：外门差事、杂役、守炉试药之类
  ev_sect_mission: 2, ev_sect_library: 2, ev_sect_pill_room: 2,
  ev_s_taixuan_borrow_sword: 2, ev_s_danxia_watch_fire: 2, ev_s_danxia_taste_drug: 2, ev_s_danxia_herb_garden: 2,
  ev_s_tianyin_sutra: 2, ev_s_wanxiang_frozen_ink: 2, ev_s_hanshan_snow_house: 2, ev_s_wanbao_ledger: 2,
  ev_s_wanshou_cub: 2, ev_s_wanshou_three_months: 2, ev_s_youming_ferry: 2, ev_s_youming_grave: 2,
  ev_s_monthly_wage: 2, ev_s_chore_board: 2, ev_s_law_hall: 2, wsa_ws_01: 2, wsa_ym_01: 2, wsa_sx_02: 2,
  wsa_sx_07: 3,
};
for (const ev of ALL_EVENTS) {
  const cap = REALM_CAPS[ev.id];
  if (cap != null && (ev.maxRealm == null || ev.maxRealm > cap)) ev.maxRealm = cap;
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
// 要动手的选项一律标「斗法」，其余提示只留花费、耗时、检定
const cleanChoices = (chs) => (Array.isArray(chs) ? chs : []).forEach((ch) => {
  if (typeof ch.hint === 'string') ch.hint = cleanHint(ch.hint);
  if ((ch.combat || ch.outcome?.combat || ch.roll?.success?.combat) && !/斗法/.test(ch.hint || '')) {
    ch.hint = ['斗法', ch.hint].filter(Boolean).join(' · ');
  } else if (ch.roll?.fail?.combat && !/斗法/.test(ch.hint || '')) {
    ch.hint = [ch.hint, '失手斗法'].filter(Boolean).join(' · ');
  }
});
// 事件里写死的气血、灵力增减（如受伤 -50）是按炼气写的：改成「按当前境界的分量」结算，
// 元婴挨的一刀和炼气挨的一刀都按各自境界的标准折算，根基厚的人占比自然就小
const scaleEventVitals = (o) => {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { o.forEach(scaleEventVitals); return; }
  const fx = o.effects;
  if (fx && typeof fx === 'object') {
    if (typeof fx.hp === 'number') { fx.hpStd = fx.hp; delete fx.hp; }
    if (typeof fx.mp === 'number') { fx.mpStd = fx.mp; delete fx.mp; }
  }
  for (const v of Object.values(o)) if (v && typeof v === 'object') scaleEventVitals(v);
};
for (const ev of ALL_EVENTS) {
  scaleEventVitals(ev);
  // 纪元史事件与金仙宿命事件的提示是关键机制/叙事说明，保持原样（含 h1c_*、gf_fate_*）
  if (!ev.history && !/^(c\d|e\d|era\d|h1c_|gf_fate_)/.test(ev.id || '')) {
    cleanChoices(ev.choices);
    for (const n of Object.values(ev.nodes || {})) cleanChoices(n.choices);
  }
  if (typeof ev.title === 'string' && ev.title.includes(' · ')) ev.title = ev.title.split(' · ').slice(1).join(' · ');
  if (TITLE_BY_TEXT[ev.title]) ev.title = TITLE_BY_TEXT[ev.title];
  if (TITLE_OVERRIDES[ev.id]) ev.title = TITLE_OVERRIDES[ev.id];
}

// 改白话、统一物品名时去掉了旧设定字眼，但情节仍是旧设定的事件，照旧不出场
const LEGACY_EXTRA_IDS = ['wrl_qn_s05', 'wrl_lx_s12', 'wrl_lx_s15', 'wrl_gx_s10', 'wrl_gx_s14', 'wrh_bh_06', 'wrh_bh_17', 'wsa_jg_09', 'wsa_ym_05', 'wkn_mortal_9',
  'wrl_gx_s04', 'wrh_bh_02', 'wrh_bh_12', 'wrh_bh_15', 'wrh_bh_31', 'wrh_zz_04', 'wrh_zz_25', 'wrh_zz_31', 'wrh_kl_palace_4', 'wrh_kl_river_4', 'wrh_kl_15', 'wsa_ym_04',
  // 沙道势力是沙盗，这件「师姐渡情劫」是旧设定合欢宗的事
  'ev_s_hehuan_guard',
  // v8.7：宁朝五域为内陆五域（guixu=玄衡群峰、kunlun=沙州大漠），撤出旧世界深海/冰川/孤岛生态事件
  'wrl_gx_s06', 'wrl_gx_s12', 'wrl_gx_s15', 'wrl_gx_s16', 'wrl_gx_s18', 'wrl_gx_s20', 'wrl_gx_s33',
  'wrh_kl_10', 'wrh_kl_11', 'wrh_kl_17', 'wrh_kl_22',
  'ev_sea_storm', 'ev_h_starfall_sea', 'ev_h_wreck', 'ev_h_isle', 'ev_h_immortal_ship', 'ev_h_sea_caravan'];
export const LEGACY_EVENT_IDS = new Set([...ALL_EVENTS.filter((ev) => {
  const txt = JSON.stringify(ev, (k, v) => (typeof v === 'function' ? v.toString() : v));
  return LEGACY_TERMS.some((t) => txt.includes(t));
}).map((ev) => ev.id), ...LEGACY_EXTRA_IDS]);

export const ALL_STORY_TRIGGERS = [...ORIGIN_PAYOFF_TRIGGERS, ...GF_FATE_TRIGGERS, ...STORY_TRIGGERS, ...WEBNOVEL_TRIGGERS, ...NEMESIS_TRIGGERS, ...ORIGIN_COMEBACK_TRIGGERS].filter((t) => !LEGACY_EVENT_IDS.has(t.id));
export { ALL_STORY_TRIGGERS as STORY_TRIGGERS };

export const POOL_COUNTS = ALL_EVENTS.reduce((acc, ev) => {
  acc[ev.pool] = (acc[ev.pool] || 0) + 1;
  return acc;
}, {});
