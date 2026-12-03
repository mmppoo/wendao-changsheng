/**
 * 五域五大可挑战榜单体系（v8.9 · 全维度人口矩阵、灵气时间线与实战数值精校）：
 *
 * 按宁朝五域真实修士体量建榜（同境十境总和 === 骨龄五档总和 === 46,000 名活跃修士，零幽灵人口）：
 * - 炼气期：37,000 人角逐【百强榜（100 席）】—— 第 100 名守门员已是炼气七层巅峰，前十清一色炼气九层大圆满！
 * - 筑基期：6,800 人角逐【百强榜（100 席）】—— 前十全员筑基大圆满（上品/天道道基）！
 * - 结丹期：1,550 人角逐【七十二榜（72 席）】；元婴期：430 人【三十六榜（36 席）】；
 * - 化神期：120 人【十八榜】；炼虚 45 人【十二榜】；合体 26 人【九尊榜】；大乘 14 人【六尊录】；
 * - 渡劫 9 人【五劫谱（严格三劫制：一劫/二劫/三劫圆满）】；真仙 6 人【万古三尊谱（3 席）】。
 *
 * 五大榜单：
 * 1. 同境天骄榜（prodigy）：按金字塔录席，前排大圆满凭底蕴词条拉出真实战力天堑；未入榜精准显示估位；
 *    越位跳级补发跨阶嘉奖，夺魁后防逃跑重刷第 1 名全额奖励，支持每 36 月大圆满踢馆守榜。
 * 2. 骨龄天骄榜（youth · 激烈高压争锋）：严格对齐第一纪元天地灵气解封时间线：
 *    ≤50岁（24,000人争百强）/ 51~120岁两甲子（16,500人争百强）/ 121~350岁（4,400人争36强，元婴绝巅）/
 *    351~1200岁（960人争24强，化神~炼虚绝巅）/ 1201岁+万古神话榜（140位大能争12尊，涵盖大乘/渡劫/真仙）。
 * 3. 逆伐越阶榜（upset）：跨一大境硬撼高阶守关名宿（按境界分执事/长老/老祖/古仙称谓）。
 * 4. 神兵试剑榜（weapon）：同境金字塔兵谱，兵器与温养岁月按境界分档，前排大圆满器修。
 * 5. 五域通缉黑榜（bounty）：每境 5 名生死悬赏恶修，按境界分罪状、地域、赏丹与显式危级预警。
 */
import { REALMS, realmLabel } from '../data/realms.js';
import { SECTS, SECT_BY_ID } from '../data/sects.js';
import { REGIONS } from '../data/regions.js';
import { ITEM_BY_ID } from '../data/items.js';
import { ENEMY_BY_ID } from '../data/enemies.js';
import { PROVOKER_SURNAMES, PROVOKER_GIVENS } from '../data/faceSlapScenarios.js';
import {
  MULTIVERSE_PRODIGIES, MULTIVERSE_BY_RANK, computeTheoreticalCeiling, diagnoseMultiverseGap,
} from '../data/multiverse_board.js';
import { advanceMonths, monthlyExp, realmCapByLingqi, yearOf, lingqiAt, isDead } from './state.js';
import { liveNpcSnapshot, NPC_REALM_LIFESPAN } from './friends.js';

const BOARD_NAMES = [
  '五域炼气百强榜', '五域筑基百强榜', '五域结丹七十二榜', '五域元婴三十六榜',
  '五域化神十八榜', '五域炼虚十二榜', '五域合体九尊榜', '五域大乘六尊录', '五域渡劫五劫谱', '万古真仙三尊谱',
  '古今金仙录', '太乙道尊谱', '大罗万古碑',
];

const CROWN_TITLES = [
  '炼气魁首', '潜龙第一', '结丹第一人', '元婴独尊',
  '化神榜首', '炼虚魁首', '合体至尊', '大乘魁首', '渡劫第一人', '万古仙尊',
  '金仙绝巅', '太乙道主', '大罗道祖',
];

const UPSET_TITLES = [
  '逆伐筑基', '跨境斩丹', '逆伐元婴', '越阶撼化神',
  '逆伐炼虚', '越阶压合体', '跨境战大乘', '逆伐渡劫', '半步逆仙',
  '真仙撼金', '金仙叩乙', '太乙问大罗',
];

const WEAPON_CROWN_TITLES = [
  '铁锋初鸣', '利刃魁首', '灵兵第一', '玄器独尊',
  '器榜尊者', '神兵巨擘', '山海器首', '大乘剑魁', '绝世神兵主', '万兵共尊',
  '不朽仙兵主', '太乙道器尊', '太初万兵祖',
];

const SIGNATURE_STYLES = [
  '惊雷快剑', '赤阳重拳', '玄冰符剑', '百影身法', '裂石霸刀',
  '星斗困阵', '碧玉指劲', '焚火掌印', '幽影寒枪', '紫霄剑气',
];

/** 按宗门气质约束招牌招式，避免佛门高僧使魔枪、魔教使紫霄剑气等违和组合。 */
const SECT_STYLES = {
  taixuan: ['玄冰符剑', '星斗困阵', '惊雷快剑'],
  qingyun: ['星斗困阵', '玄冰符剑', '碧玉指劲'],
  danxia: ['焚火掌印', '碧玉指劲', '百影身法'],
  wanxiang: ['星斗困阵', '玄冰符剑', '裂石霸刀'],
  hanshan: ['裂石霸刀', '幽影寒枪', '赤阳重拳'],
  wanbao: ['百影身法', '碧玉指劲', '裂石霸刀'],
  wanshou: ['幽影寒枪', '百影身法', '赤阳重拳'],
  jiguan: ['赤阳重拳', '裂石霸刀', '焚火掌印'],
  zixiao_jian: ['紫霄剑气', '惊雷快剑', '玄冰符剑'],
  fanyu_chan: ['赤阳重拳', '碧玉指劲', '焚火掌印'],
  leiyin_dian: ['惊雷快剑', '赤阳重拳', '裂石霸刀'],
  lingyun_dan: ['焚火掌印', '碧玉指劲', '星斗困阵'],
  xinghe_ge: ['星斗困阵', '玄冰符剑', '紫霄剑气'],
  yushou_gu: ['百影身法', '赤阳重拳', '幽影寒枪'],
  xuemo: ['幽影寒枪', '裂石霸刀', '焚火掌印'],
  jiuyou_gui: ['幽影寒枪', '百影身法', '玄冰符剑'],
  wuxiang_mo: ['裂石霸刀', '焚火掌印', '幽影寒枪'],
};

/** 兵器谱按境界分三档，不再让真仙手执凡铁「玄铁重刀」温养「数十载」。 */
const WEAPONS_BY_TIER = [
  ['玄铁重刀', '青霜法剑', '寒铁长戈', '碎玉双环', '墨竹判官笔', '流云折扇', '赤焰铁枪'],
  ['紫霄灵剑', '赤焰龙枪', '紫雷古戟', '玄星宝印', '金乌宝轮', '青荷法戟', '碧玉降魔杵'],
  ['太虚仙剑', '混元造化钟', '紫极雷神戟', '星河周天印', '诛仙残锋', '太初玄金刀', '乾坤定海轮'],
];

/** 通缉黑榜罪状按境界分三档：炼气不杀筑基护卫，真仙不劫商队伤州府巡差！ */
const OUTLAW_CRIMES_BY_TIER = [
  [
    '在荒道设伏截杀落单炼气散修夺宝',
    '私盗州府灵矿，打伤护矿执役',
    '劫掠行商货栈，灭口随行练气护卫',
    '以邪符掠夺偏镇药田灵气，民怨沸腾',
    '暗算同门师兄卷走丹药后潜逃',
  ],
  [
    '血洗三座边郡坊市，炼化数十修士精血',
    '勾结魔修掘断东岭支脉灵眼，重伤守阵长老',
    '在古秘境出口专杀重伤归客夺取结丹灵材',
    '屠灭两支护送灵石的宗门车队，拒捕逃窜',
    '窃取大宗镇阁秘卷并毒杀看守执事',
  ],
  [
    '妄抽一域地脉炼制魔幡，引动方圆千里灵气枯竭',
    '公然袭杀各大道统巡山太上，手段酷烈',
    '强闯古修遗址破毁封印，放出上古凶煞祸乱五域',
    '以万魂献祭冲击瓶颈，惹得五域诸大能联合通缉',
    '截杀渡劫前辈抢夺劫雷灵宝，因果滔天',
  ],
];

const OUTLAW_EPITHETS = [
  '血手屠夫', '断魂毒婆', '赤眉劫修', '黑水凶盗', '阴风煞客',
  '噬骨狂徒', '裂喉恶修', '夺魄散人', '铁钩悍匪', '枯木邪道',
];

const WEAPON_MATS = ['chiyang_shi', 'xuantie', 'leimu', 'leimu', 'xingchen_sha', 'xingchen_sha', 'longxue_jing', 'longxue_jing', 'kunlun_shenmu', 'hundun_muqi', 'yuwaixinghe', 'yuwaixinghe', 'yuwaixinghe'];

export const BOARD_TABS = [
  { id: 'prodigy', name: '同境天骄榜', short: '天骄榜' },
  { id: 'youth', name: '骨龄天骄榜（烈）', short: '骨龄榜' },
  { id: 'upset', name: '逆伐越阶榜', short: '越阶榜' },
  { id: 'weapon', name: '神兵试剑榜', short: '试剑榜' },
  { id: 'bounty', name: '五域通缉黑榜', short: '通缉榜' },
  { id: 'multiverse', name: '诸天万界天骄榜', short: '诸天榜' },
];

/**
 * 各大境界真实修仙人口体量与榜席规模（总计严格 === 46,000，与骨龄五档总和完全一致！）。
 * 越高境人数越稀、席位越精贵，且前排（100/72/36 榜前十、18/12/9/6/5 榜前五）全员本境大圆满！
 */
export const REALM_BOARD_SCALE = [
  { realm: 0, capacity: 100, population: 37000, popLabel: '约三万七千炼气修士', seats: [100, 50, 20, 10, 5, 3, 1] },
  { realm: 1, capacity: 100, population: 6800, popLabel: '约六千八百筑基修士', seats: [100, 50, 20, 10, 5, 3, 1] },
  { realm: 2, capacity: 72, population: 1550, popLabel: '约一千五百余位结丹宗师', seats: [72, 36, 18, 10, 5, 3, 1] },
  { realm: 3, capacity: 36, population: 430, popLabel: '约四百三十位元婴老祖', seats: [36, 18, 10, 5, 3, 1] },
  { realm: 4, capacity: 18, population: 120, popLabel: '约百二十位化神尊者', seats: [18, 10, 5, 3, 1] },
  { realm: 5, capacity: 12, population: 45, popLabel: '约四十五位炼虚大能', seats: [12, 5, 3, 2, 1] },
  { realm: 6, capacity: 9, population: 26, popLabel: '约二十六位合体巨擘', seats: [9, 5, 3, 2, 1] },
  { realm: 7, capacity: 6, population: 14, popLabel: '约十四位大乘至尊', seats: [6, 5, 3, 2, 1] },
  { realm: 8, capacity: 5, population: 9, popLabel: '仅九位渡劫老怪', seats: [5, 4, 3, 2, 1] },
  { realm: 9, capacity: 3, population: 6, popLabel: '古今仅存六位真仙', seats: [3, 2, 1] },
];

/** v9.5 真仙之上超脱五域四万六千在册名籍的古今仙尊录（金仙 / 太乙 / 大罗）。 */
export const IMMORTAL_BOARD_SCALE = [
  { realm: 10, capacity: 3, population: 4, popLabel: '跨纪元仅存四位金仙', seats: [3, 2, 1] },
  { realm: 11, capacity: 2, population: 2, popLabel: '万古仅见两位太乙遗尊', seats: [2, 1] },
  { realm: 12, capacity: 1, population: 1, popLabel: '万古纪元唯独一席大罗', seats: [1] },
];

/** 各境界大圆满前排的底蕴词条（说明同为大圆满为何战力天差地别）。 */
const PEAK_PEDIGREE = {
  0: { 10: '宗门精英', 5: '玄品绝学', 3: '地品灵根·杀伐无双', 1: '极境压修·同境无敌' },
  1: { 10: '根基浑厚', 5: '上品道基·真传绝学', 3: '上品道基·灵宝护身', 1: '天道筑基·同境称尊' },
  2: { 10: '上品结丹', 5: '上品丹火·法宝初成', 3: '九纹结丹·法宝通灵', 1: '九纹结丹·压境称王' },
  3: { 10: '灵婴圆满', 5: '灵婴圆满·本命神通', 3: '混沌元婴·法域雏形', 1: '混沌元婴·老祖魁首' },
  4: { 10: '玄神初满', 5: '玄神圆满·法则小成', 3: '法相化神·斩虚神通', 1: '法相化神·五域绝巅' },
  5: { 5: '洞虚圆满', 3: '太虚真身·空间法则', 2: '太虚极境·半步合体', 1: '太虚真身·炼虚无双' },
  6: { 5: '道合圆满', 3: '混元合体·法则融通', 2: '混元极境·身道合一', 1: '混元合体·山海第一' },
  7: { 5: '大乘圆满', 3: '极道大乘·万法归宗', 2: '极道巅峰·半步渡劫', 1: '极道大乘·绝世魁首' },
  8: { 4: '三劫初满', 3: '抗雷金身·法则登极', 2: '半步真仙·威压五域', 1: '渡劫绝巅·只差临门' },
  9: { 3: '真仙初成·执掌一脉', 2: '真仙高阶·古今少见', 1: '真仙大圆满·万古第一' },
  10: { 3: '不朽金身·双法圆满', 2: '紫微金仙·跨纪不灭', 1: '混元金仙·半步太乙' },
  11: { 2: '无极太乙·历劫不枯', 1: '太乙道尊·执掌万道' },
  12: { 1: '大罗道祖·一证永证' },
};

/**
 * 五域骨龄天骄榜五大世代（总计 24,000 + 16,500 + 4,400 + 960 + 140 === 46,000，与同境十境人口完全平账！）：
 * 同时严格对齐第一纪元灵气解封时间线：
 * - b50 (16~50岁，第1~35年)：筑基极境称王；
 * - b120 (51~120岁，两甲子，第36~105年)：结丹大圆满称王；
 * - b350 (121~350岁，第106~335年，世间未开化神)：元婴大圆满称王；
 * - b1200 (351~1200岁，第336~1185年，第845年开化神、第945年开炼虚)：化神~炼虚大圆满称王；
 * - b99999 (1201岁+，第1186年以后，大乘/渡劫/真仙陆续现世)：合体大圆满守门，渡劫三劫、真仙绝顶称尊！
 */
export const YOUTH_BRACKETS = [
  {
    id: 'b50', name: '五域潜龙百强榜', maxAge: 50, minAge: 16,
    capacity: 100, population: 24000, popLabel: '约两万四千名五十岁以下修士',
    ceilingRealm: 2, ceilingLayer: 0,
    crownTitle: '少年至尊', crownAttrs: { 道心: 3, 悟性: 2, 气运: 2 },
    desc: '五域两万四千名五十岁以下年轻修士争这百强名额！第 100 名已须炼气八层，前二十皆为五十岁以下的筑基天骄，榜首更是四十八岁筑基大圆满极境！超龄即封碑出榜！',
    slots: [
      { rank: 100, age: 34, realm: 0, layer: 7, enemyId: 'cultivator', tag: '百强守门' },
      { rank: 50, age: 37, realm: 0, layer: 8, enemyId: 'blade_rogue', tag: '半步筑基' },
      { rank: 20, age: 39, realm: 1, layer: 0, enemyId: 'blade_rogue', tag: '四十前筑基' },
      { rank: 10, age: 42, realm: 1, layer: 1, enemyId: 'sword_rogue', tag: '宗门真传' },
      { rank: 5, age: 44, realm: 1, layer: 2, enemyId: 'sword_rogue', tag: '上品道基' },
      { rank: 3, age: 46, realm: 1, layer: 3, enemyId: 'crimson_sword', tag: '大圆满妖孽' },
      { rank: 1, age: 48, realm: 1, layer: 3, enemyId: 'jindan_elder', tag: '天道极境·压代至尊' },
    ],
  },
  {
    id: 'b120', name: '两甲子五域百强榜', maxAge: 120, minAge: 51,
    capacity: 100, population: 16500, popLabel: '约一万六千五百名百廿岁以内修士',
    ceilingRealm: 3, ceilingLayer: 0,
    crownTitle: '甲子无双', crownAttrs: { 道心: 3, 悟性: 2, 根骨: 2 },
    desc: '一万六千余名两甲子（120 岁）以内的五域中坚争百强！筑基大圆满仅列中游，前二十皆为两甲子内结丹的宗门奇才，前五更已达结丹后期至九纹大圆满！',
    slots: [
      { rank: 100, age: 74, realm: 1, layer: 2, enemyId: 'cultivator', tag: '百强守门' },
      { rank: 50, age: 82, realm: 1, layer: 3, enemyId: 'blade_rogue', tag: '筑基大圆满' },
      { rank: 20, age: 90, realm: 2, layer: 0, enemyId: 'blade_rogue', tag: '两甲子结丹' },
      { rank: 10, age: 98, realm: 2, layer: 1, enemyId: 'sword_rogue', tag: '大宗首徒' },
      { rank: 5, age: 106, realm: 2, layer: 2, enemyId: 'sword_rogue', tag: '上品结丹' },
      { rank: 3, age: 112, realm: 2, layer: 3, enemyId: 'crimson_sword', tag: '结丹大圆满' },
      { rank: 1, age: 117, realm: 2, layer: 3, enemyId: 'jindan_elder', tag: '九纹极境·半步结婴' },
    ],
  },
  {
    id: 'b350', name: '三百载真君榜', maxAge: 350, minAge: 121,
    capacity: 36, population: 4400, popLabel: '约四千四百位三百五十岁以内修士',
    ceilingRealm: 3, ceilingLayer: 3,
    crownTitle: '三百载无双', crownAttrs: { 道心: 4, 悟性: 2, 神识: 2 },
    desc: '四千四百位三百五十岁以内菁英争三十六强！此世天地灵机尚以元婴为绝巅，结丹后期堪堪守门，前十清一色元婴真君，榜首已是混沌元婴大圆满！',
    slots: [
      { rank: 36, age: 165, realm: 2, layer: 2, enemyId: 'cultivator', tag: '三十六强守门' },
      { rank: 18, age: 195, realm: 2, layer: 3, enemyId: 'blade_rogue', tag: '九纹大圆满' },
      { rank: 10, age: 230, realm: 3, layer: 0, enemyId: 'blade_rogue', tag: '双百结婴' },
      { rank: 5, age: 265, realm: 3, layer: 1, enemyId: 'sword_rogue', tag: '灵婴真君' },
      { rank: 3, age: 295, realm: 3, layer: 2, enemyId: 'sword_rogue', tag: '元婴后期' },
      { rank: 2, age: 318, realm: 3, layer: 3, enemyId: 'crimson_sword', tag: '混沌元婴' },
      { rank: 1, age: 338, realm: 3, layer: 3, enemyId: 'jindan_elder', tag: '极境元婴·压世真君' },
    ],
  },
  {
    id: 'b1200', name: '千载绝代榜', maxAge: 1200, minAge: 351,
    capacity: 24, population: 960, popLabel: '约九百六十位千二百岁以内大能',
    ceilingRealm: 5, ceilingLayer: 3,
    crownTitle: '千古妖孽', crownAttrs: { 道心: 4, 神识: 3, 气运: 2 },
    desc: '近千位千二百岁以内顶尖老祖与尊者争二十四席！元婴后期仅够守门，随灵潮大兴，前六皆为化神尊者与千载炼虚大能，稍有懈怠便跌出榜单！',
    slots: [
      { rank: 24, age: 460, realm: 3, layer: 2, enemyId: 'cultivator', tag: '二十四强守门' },
      { rank: 12, age: 620, realm: 3, layer: 3, enemyId: 'blade_rogue', tag: '元婴大圆满' },
      { rank: 6, age: 870, realm: 4, layer: 0, enemyId: 'blade_rogue', tag: '灵潮化神' },
      { rank: 4, age: 930, realm: 4, layer: 2, enemyId: 'sword_rogue', tag: '玄神尊者' },
      { rank: 3, age: 990, realm: 4, layer: 3, enemyId: 'sword_rogue', tag: '法相化神大圆满' },
      { rank: 2, age: 1080, realm: 5, layer: 1, enemyId: 'crimson_sword', tag: '千载炼虚' },
      { rank: 1, age: 1160, realm: 5, layer: 3, enemyId: 'jindan_elder', tag: '太虚真身·千古无双' },
    ],
  },
  {
    id: 'b99999', name: '万古神话榜', maxAge: 999999, minAge: 1201,
    capacity: 12, population: 140, popLabel: '百四十位历代活化石与绝世巨擘',
    ceilingRealm: 9, ceilingLayer: 3,
    crownTitle: '万古第一骄', crownAttrs: { 道心: 5, 悟性: 3, 根骨: 3 },
    desc: '古今百四十位隐世活化石与绝代神话共争十二尊位！合体大圆满仅列末席，非大乘、渡劫三劫乃至真仙绝顶者无缘问鼎！',
    slots: [
      { rank: 12, age: 1420, realm: 6, layer: 3, enemyId: 'cultivator', tag: '十二尊守门' },
      { rank: 8, age: 1850, realm: 7, layer: 1, enemyId: 'blade_rogue', tag: '大乘中期' },
      { rank: 5, age: 2350, realm: 7, layer: 3, enemyId: 'blade_rogue', tag: '大乘大圆满' },
      { rank: 4, age: 2900, realm: 8, layer: 1, enemyId: 'sword_rogue', tag: '二劫老怪' },
      { rank: 3, age: 3400, realm: 8, layer: 2, enemyId: 'sword_rogue', tag: '三劫圆满' },
      { rank: 2, age: 4200, realm: 9, layer: 2, tierLabel: '真仙高阶', enemyId: 'primordial_sword_immortal', tag: '古今少见' },
      { rank: 1, age: 5600, realm: 9, layer: 3, tierLabel: '真仙大圆满·绝顶', enemyId: 'outer_demon_general', tag: '万古第一' },
    ],
  },
];

export function boardNameForRealm(realm = 0) {
  return BOARD_NAMES[Math.max(0, Math.min(BOARD_NAMES.length - 1, realm | 0))];
}

export function realmBoardScale(realm = 0) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  if (r >= 10) return IMMORTAL_BOARD_SCALE[Math.min(IMMORTAL_BOARD_SCALE.length - 1, r - 10)];
  return REALM_BOARD_SCALE[r];
}

/** 连续累计小境界序号（炼气 0..8, 筑基 9..12, ..., 渡劫 37..39, 真仙 40..43, 金仙 44..47, 太乙 48..51, 大罗 52），消除 realm*10 断崖。 */
export function cumulativeSubLayer(realm = 0, layer = 0) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  let total = 0;
  for (let i = 0; i < r; i++) total += REALMS[i].layers || 4;
  const maxL = Math.max(0, (REALMS[r]?.layers || 1) - 1);
  return total + Math.max(0, Math.min(maxL, layer | 0));
}

/** 通用小境界称谓：严格读取 REALMS[r].layers - 1（渡劫三劫、大罗极境、真仙/金仙/太乙四层圆满即大圆满）。 */
export function formatSubRealm(realm, layer = 0, tierOverride = null) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  const def = REALMS[r];
  if (r === 12) return typeof tierOverride === 'string' && tierOverride ? tierOverride : '大罗极境';
  if (r === 9 && tierOverride) {
    if (typeof tierOverride === 'string') return tierOverride;
    return '真仙大圆满·绝顶';
  }
  const maxL = Math.max(0, (def.layers || 4) - 1);
  const l = Math.max(0, Math.min(maxL, layer | 0));
  if (r === 0) return l >= maxL ? '炼气九层大圆满' : `炼气${def.layerNames[l]}`;
  if (r === 8) return l >= maxL ? '渡劫三劫圆满' : `渡劫${def.layerNames[l]}`;
  return l >= maxL ? `${def.name}大圆满` : `${def.name}${def.layerNames[l]}`;
}

/**
 * 同境榜（天骄榜 / 兵器谱）按真实人口规模标定的卡位小境界与战力梯级：
 * - 前四境榜首适度拉高 scaleMult，保证满装大圆满玩家仍需 7~10 回合激战而非 4 回合碾压；
 * - 渡劫严格遵守 3 层（layer 0/1/2），最高为 渡劫三劫圆满（layer: 2），杜绝越界 layer 3！
 */
/** v9.13 诸天第一尊的加成（其余按名次递减）。 */
export const MV_BOOST = { hp: 1.15, atk: 1.06, def: 1.05 };

/** v9.13 榜首与前列加强：榜首 ×1.25、二三名 ×1.18、前十 ×1.12、前三十六 ×1.06（另有榜单整体 ×1.2 血）。 */
// 各境界原表的底子不一样：结丹到化神榜首原本就硬，大乘、渡劫榜首原本偏软，按境界再校一道（实测标定）
export const PRODIGY_REALM_FACTOR = [1, 1, 0.84, 0.84, 0.8, 1.08, 1.08, 1.4, 1.75, 1.4, 1.4, 1.4, 1.4];
export function prodigyRankBoost(rank, realm = 2) {
  const rk = Math.max(1, rank | 0);
  const base = rk === 1 ? 1.25 : rk <= 3 ? 1.18 : rk <= 10 ? 1.12 : rk <= 36 ? 1.06 : 1.02;
  const rf = PRODIGY_REALM_FACTOR[Math.max(0, Math.min(PRODIGY_REALM_FACTOR.length - 1, realm | 0))];
  return Math.max(1, +(base * rf).toFixed(3));
}

export function prodigySubRealmSpec(realm, rank) {
  const spec = prodigySubRealmSpecBase(realm, rank);
  return { ...spec, scaleMult: +((spec.scaleMult || 1) * prodigyRankBoost(rank, realm)).toFixed(3) };
}

function prodigySubRealmSpecBase(realm, rank) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  const rk = Math.max(1, rank | 0);
  const ped = PEAK_PEDIGREE[r] || {};

  if (r === 0) {
    if (rk >= 100) return { label: '炼气七层巅峰', pedigree: '百强守门', layer: 6, scaleMult: 1.54, enemyId: 'cultivator' };
    if (rk >= 50) return { label: '炼气八层巅峰', pedigree: '外门精锐', layer: 7, scaleMult: 1.66, enemyId: 'blade_rogue' };
    if (rk >= 20) return { label: '炼气九层', pedigree: '内门翘楚', layer: 8, scaleMult: 1.80, enemyId: 'sword_rogue' };
    if (rk >= 10) return { label: '炼气九层大圆满', pedigree: ped[10] || '宗门精英', layer: 8, scaleMult: 1.96, enemyId: 'sword_rogue' };
    if (rk >= 5) return { label: '炼气九层大圆满', pedigree: ped[5] || '玄品绝学', layer: 8, scaleMult: 2.12, enemyId: 'crimson_sword' };
    if (rk >= 3) return { label: '炼气九层大圆满', pedigree: ped[3] || '杀伐无双', layer: 8, scaleMult: 2.24, enemyId: 'jindan_elder' };
    if (rk === 2) return { label: '炼气九层大圆满', pedigree: '半步筑基', layer: 8, scaleMult: 2.34, enemyId: 'jindan_elder' };
    return { label: '炼气九层大圆满', pedigree: ped[1] || '极境压修', layer: 8, scaleMult: 2.45, enemyId: 'jindan_elder' };
  }

  if (r === 9) {
    if (rk >= 3) return { label: '真仙初成', pedigree: ped[3] || '执掌一脉', layer: 0, scaleMult: 1.24, enemyId: 'celestial_warden' };
    if (rk === 2) return { label: '真仙高阶', pedigree: ped[2] || '古今少见', layer: 2, scaleMult: 1.48, enemyId: 'primordial_sword_immortal' };
    return { label: '真仙大圆满·绝顶', pedigree: ped[1] || '万古第一', layer: 3, scaleMult: 1.72, enemyId: 'outer_demon_general' };
  }

  if (r === 10) {
    if (rk >= 3) return { label: '金仙中期', pedigree: ped[3] || '不朽金身', layer: 1, scaleMult: 1.32, enemyId: 'void_mofa_warden' };
    if (rk === 2) return { label: '金仙后期', pedigree: ped[2] || '紫微金仙', layer: 2, scaleMult: 1.54, enemyId: 'ancient_jinxian_elder' };
    return { label: '金仙大圆满', pedigree: ped[1] || '混元金仙', layer: 3, scaleMult: 1.78, enemyId: 'ancient_jinxian_elder' };
  }

  if (r === 11) {
    if (rk >= 2) return { label: '太乙后期', pedigree: ped[2] || '无极太乙', layer: 2, scaleMult: 1.50, enemyId: 'epoch_tribulation_lord' };
    return { label: '太乙大圆满', pedigree: ped[1] || '太乙道尊', layer: 3, scaleMult: 1.82, enemyId: 'epoch_tribulation_lord' };
  }

  if (r === 12) {
    return { label: '大罗极境', pedigree: ped[1] || '大罗道祖', layer: 0, scaleMult: 1.90, enemyId: 'daluo_echo' };
  }

  if (r === 8) {
    if (rk >= 5) return { label: '渡劫二劫巅峰', pedigree: '五劫守门', layer: 1, scaleMult: 1.24, enemyId: 'cultivator' };
    if (rk >= 4) return { label: '渡劫三劫圆满', pedigree: ped[4] || '三劫初满', layer: 2, scaleMult: 1.38, enemyId: 'blade_rogue' };
    if (rk >= 3) return { label: '渡劫三劫圆满', pedigree: ped[3] || '法则登极', layer: 2, scaleMult: 1.50, enemyId: 'sword_rogue' };
    if (rk === 2) return { label: '渡劫三劫圆满', pedigree: ped[2] || '半步真仙', layer: 2, scaleMult: 1.60, enemyId: 'crimson_sword' };
    return { label: '渡劫三劫圆满', pedigree: ped[1] || '渡劫绝巅', layer: 2, scaleMult: 1.70, enemyId: 'jindan_elder' };
  }

  const rn = REALMS[r].name;
  // 筑基 / 结丹（100 / 72 强）— 适度提高前十倍率，避免成装玩家 4 回合碾压榜首
  if (r <= 2) {
    if (rk >= 72) return { label: `${rn}中期巅峰`, pedigree: '入榜守门', layer: 1, scaleMult: 1.22, enemyId: 'cultivator' };
    if (rk >= 36) return { label: `${rn}后期`, pedigree: '中游悍将', layer: 2, scaleMult: 1.34, enemyId: 'blade_rogue' };
    if (rk >= 18) return { label: `${rn}后期巅峰`, pedigree: '半步圆满', layer: 2, scaleMult: 1.46, enemyId: 'sword_rogue' };
    if (rk >= 10) return { label: `${rn}大圆满`, pedigree: ped[10] || '大圆满强手', layer: 3, scaleMult: 1.58, enemyId: 'sword_rogue' };
    if (rk >= 5) return { label: `${rn}大圆满`, pedigree: ped[5] || '宗门真传', layer: 3, scaleMult: 1.70, enemyId: 'crimson_sword' };
    if (rk >= 3) return { label: `${rn}大圆满`, pedigree: ped[3] || '极品根基', layer: 3, scaleMult: 1.80, enemyId: 'jindan_elder' };
    if (rk === 2) return { label: `${rn}大圆满`, pedigree: '半步破境', layer: 3, scaleMult: 1.86, enemyId: 'jindan_elder' };
    return { label: `${rn}大圆满`, pedigree: ped[1] || '同境绝顶', layer: 3, scaleMult: 1.94, enemyId: 'jindan_elder' };
  }

  // 元婴 / 化神（36 / 18 强）
  if (r <= 4) {
    if (rk >= 18) return { label: `${rn}后期`, pedigree: '入榜守门', layer: 2, scaleMult: 1.26, enemyId: 'cultivator' };
    if (rk >= 10) return { label: `${rn}大圆满`, pedigree: ped[10] || '大圆满老祖', layer: 3, scaleMult: 1.42, enemyId: 'sword_rogue' };
    if (rk >= 5) return { label: `${rn}大圆满`, pedigree: ped[5] || '本命神通', layer: 3, scaleMult: 1.56, enemyId: 'crimson_sword' };
    if (rk >= 3) return { label: `${rn}大圆满`, pedigree: ped[3] || '法域雏形', layer: 3, scaleMult: 1.68, enemyId: 'jindan_elder' };
    if (rk === 2) return { label: `${rn}大圆满`, pedigree: '半步破境', layer: 3, scaleMult: 1.74, enemyId: 'jindan_elder' };
    return { label: `${rn}大圆满`, pedigree: ped[1] || '同境称尊', layer: 3, scaleMult: 1.82, enemyId: 'jindan_elder' };
  }

  // 炼虚 / 合体 / 大乘（12 / 9 / 6 强）
  if (rk >= 6) return { label: `${rn}后期巅峰`, pedigree: '入榜守门', layer: 2, scaleMult: 1.26, enemyId: 'cultivator' };
  if (rk >= 5) return { label: `${rn}大圆满`, pedigree: ped[5] || '大圆满巨擘', layer: 3, scaleMult: 1.42, enemyId: 'blade_rogue' };
  if (rk >= 3) return { label: `${rn}大圆满`, pedigree: ped[3] || '法则融通', layer: 3, scaleMult: 1.56, enemyId: 'sword_rogue' };
  if (rk === 2) return { label: `${rn}大圆满`, pedigree: ped[2] || '极境巅峰', layer: 3, scaleMult: 1.64, enemyId: 'crimson_sword' };
  return { label: `${rn}大圆满`, pedigree: ped[1] || '同境无双', layer: 3, scaleMult: 1.74, enemyId: 'jindan_elder' };
}

/** 骨龄天骄榜敌手的真实小境界倍率（前五带绝世天骄压迫加权）。 */
export function youthScaleMult(realm, layer = 0, rank = 50) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  const l = Math.max(0, layer | 0);
  const layerFactor = r === 0 ? (1 + l * 0.11) : r === 12 ? 1.42 : (1 + l * 0.14);
  const rankBonus = rank === 1 ? 0.24 : rank <= 3 ? 0.14 : rank <= 5 ? 0.08 : rank <= 10 ? 0.03 : 0;
  return Number((layerFactor + rankBonus).toFixed(2));
}

export function youthBracketForAge(ageYears) {
  const y = Math.max(16, Number(ageYears) || 16);
  return YOUTH_BRACKETS.find((b) => y <= b.maxAge) || YOUTH_BRACKETS[YOUTH_BRACKETS.length - 1];
}

/** 动态挑衅台词：按本境实际人数与席位生成，绝不让 6 位真仙吹嘘「数万人争百强」。 */
function dynamicProdigyBoast(scaleMeta, rank, spec) {
  const cap = scaleMeta.capacity;
  if (scaleMeta.realm >= 8) {
    return rank === 1
      ? `「${scaleMeta.popLabel}，能压尽同境绝巅者唯有我一人！」`
      : `「古今${scaleMeta.popLabel}，想要挤进这${cap}席之列，且拿出真本事来！」`;
  }
  if (rank === 1) return `「${scaleMeta.popLabel}争此第一，本境大圆满之下皆为陪衬！」`;
  if (rank <= 10 && cap >= 18) return `「前十席位清一色大圆满，拼的是灵根、绝学与本命底蕴，你拿什么跟我争？」`;
  if (rank === cap) return `「${scaleMeta.popLabel}里杀进前 ${cap} 强，哪一个不是从苦修与血战里熬出来的？」`;
  return `「连${spec.label}的火候都还未稳，也敢来叩第 ${rank} 名的门？」`;
}

function dynamicYouthBoast(bracket, rank) {
  if (bracket.id === 'b99999') {
    return rank <= 3
      ? '「千载光阴不过弹指，敢与万古神话争高下，先接我一招试试！」'
      : '「十二尊位皆是熬过漫长岁月的绝代巨擘，凭你几分底蕴也敢递帖？」';
  }
  if (bracket.capacity <= 36) {
    return `「${bracket.popLabel}争这 ${bracket.capacity} 席，一步慢、步步慢，超龄之前拿不下前排便只剩仰望！」`;
  }
  return `「${bracket.popLabel}同争百强席位，慢一步便被后辈甩在尘埃里！」`;
}

/** 未入榜时精准估位：严格落在 [cap + 1, pop] 内，绝不会出现「24 名 / 16 人」的越界荒谬值！ */
function estimateUnrankedStanding(char, scaleMeta) {
  const r = char.realm || 0;
  const pop = scaleMeta.population;
  const cap = scaleMeta.capacity;
  if (pop <= cap) return `榜外候补（本境共 ${pop} 位，可随时叩关争席）`;
  const maxL = Math.max(1, (REALMS[r]?.layers || 1) - 1);
  const ratio = r >= 12 ? 0.5 : Math.min(1, (char.layer || 0) / maxL);
  const span = pop - cap;
  const rawEst = Math.round(cap + 1 + (span - 1) * 0.84 * Math.pow(1 - ratio * 0.9, 1.7));
  const est = Math.min(pop, Math.max(cap + 1, rawEst));
  if (est >= 10000) return `约 ${(est / 10000).toFixed(1)} 万名开外`;
  if (est >= 1000) return `约 ${Math.round(est / 100) * 100} 名开外`;
  if (est <= cap + Math.max(8, Math.round(cap * 0.4))) return `约第 ${est} 名（已逼近入榜门槛！）`;
  return `约第 ${est} 名`;
}

function estimateYouthUnrankedStanding(char, bracket) {
  const bottom = bracket.slots[0];
  const myScore = cumulativeSubLayer(char.realm, char.layer);
  const gateScore = cumulativeSubLayer(bottom.realm, bottom.layer);
  const gap = gateScore - myScore;
  const cap = bracket.capacity;
  const pop = bracket.population;
  if (gap <= 0) return `已摸到第 ${cap} 名门槛，随时可踹门入榜！`;
  const frac = Math.min(0.84, Math.pow(Math.min(1, gap / 10), 0.72) * 0.84);
  const rawEst = Math.round(cap + 1 + (pop - cap - 1) * frac);
  const est = Math.min(pop, Math.max(cap + 1, rawEst));
  if (est >= 10000) return `约 ${(est / 10000).toFixed(1)} 万名开外`;
  if (est >= 1000) return `约 ${Math.round(est / 100) * 100} 名左右`;
  return `约第 ${est} 名`;
}

const MINOR_LOCAL_SECTS = new Set(['sanxiu', 'tianyin', 'youming', 'hehuan']);
function boardSectPool(realm = 0) {
  // 高境榜（元婴及以上）进一步排除凡俗炉坊/商号/边军，优先真正修仙大宗与朝廷供奉
  const lowInst = realm >= 3 ? new Set(['sanxiu', 'tianyin', 'youming', 'hehuan', 'jiguan', 'wanbao', 'wanshou', 'hanshan']) : MINOR_LOCAL_SECTS;
  const elite = SECTS.filter((x) => !lowInst.has(x.id));
  return elite.length ? elite : SECTS.filter((x) => !MINOR_LOCAL_SECTS.has(x.id));
}

function styleForSect(sectId, rng) {
  const pool = SECT_STYLES[sectId] || SIGNATURE_STYLES;
  return rng.pick(pool);
}

function collectUsedWorldNames(s) {
  const used = new Set();
  if (s?.char?.name) used.add(s.char.name);
  if (s?.flags?.['宿敌名']) used.add(s.flags['宿敌名']);
  for (const f of Object.values(s?.dynamicFriends || {})) {
    if (f?.name) used.add(f.name);
  }
  for (const lad of Object.values(s?.ladder || {})) {
    for (const rv of lad?.rivals || []) if (rv?.name) used.add(rv.name);
  }
  for (const wb of Object.values(s?.ladderWeapon || {})) {
    for (const rv of wb?.rivals || []) if (rv?.name) used.add(rv.name);
  }
  for (const up of Object.values(s?.ladderUpset || {})) {
    for (const st of up?.stages || []) if (st?.name) used.add(st.name);
  }
  for (const bb of Object.values(s?.ladderBounty || {})) {
    for (const tg of bb?.targets || []) if (tg?.name) used.add(tg.name);
  }
  for (const b of Object.values(s?.youthBoard?.brackets || {})) {
    for (const rv of b?.rivals || []) if (rv?.name) used.add(rv.name);
  }
  return used;
}

function nextRivalId(s, prefix) {
  s._rivalSeq = (s._rivalSeq || 0) + 1;
  return `${prefix}_${s._rivalSeq}`;
}

function legacyEstAge(realm, rng, extra = 0) {
  const r = Math.max(0, Math.min(NPC_REALM_LIFESPAN.length - 1, realm | 0));
  const capLife = NPC_REALM_LIFESPAN[r] || 2100;
  const raw = Math.max(420, 480 + r * 115 + extra + (rng ? rng.int(10, 80) : 30));
  if (r >= 9) return Math.max(1680, raw);
  const maxSafe = Math.max(380, Math.round(capLife * 0.78));
  const minSafe = Math.min(maxSafe - 40, Math.max(320, Math.round(capLife * 0.52)));
  return Math.max(minSafe, Math.min(maxSafe, raw));
}

function resolveFriendForRival(s, rv) {
  if (!rv || rv.isNemesis) return null;
  const dyn = s?.dynamicFriends || {};
  if (rv.friendId && dyn[rv.friendId]) return rv.friendId;
  if (rv.rivalId) {
    for (const [fid, fdef] of Object.entries(dyn)) {
      if (fdef?.rivalId && fdef.rivalId === rv.rivalId) return fid;
    }
  }
  for (const [fid, fdef] of Object.entries(dyn)) {
    if (fdef?.name === rv.name && (!fdef.rivalId || !rv.rivalId || fdef.rivalId === rv.rivalId)) {
      return fid;
    }
  }
  return null;
}

const FEMALE_PRODIGY_GIVENS = [
  '清漪', '若雪', '素衣', '青禾', '知微', '映雪', '念初', '疏影',
  '云舒', '听澜', '明月', '书瑶', '微凉', '枕霜', '寒酥', '凝霜',
  '挽月', '凌薇', '芷兰', '望舒', '清商', '照水', '栖云', '漱玉',
  '鸣鸾', '绛雪', '怀袖', '秋水', '慕雪', '洛微', '泠音', '惊鸿',
];

function deterministicGender(seed = 1, key = '', index = 0) {
  let h = ((Number(seed) >>> 0) ^ 0x9e3779b9) >>> 0;
  const str = String(key || '');
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
  }
  return ((h + (index | 0)) & 1) === 0 ? '女' : '男';
}

function pickUniqueName(rng, usedNames, fallback, gender = '男') {
  const givPool = gender === '女' ? FEMALE_PRODIGY_GIVENS : PROVOKER_GIVENS;
  for (let k = 0; k < 40; k++) {
    const cand = rng.pick(PROVOKER_SURNAMES) + rng.pick(givPool);
    if (!usedNames.has(cand)) {
      usedNames.add(cand);
      return cand;
    }
  }
  let fb = fallback;
  let n = 2;
  while (usedNames.has(fb)) {
    fb = `${fallback}${n}`;
    n += 1;
  }
  usedNames.add(fb);
  return fb;
}

/** 校验并刷新同境天骄榜 / 器榜中已坐化或已破境超脱本境的未败道友席位，避免卡死冲榜。 */
function refreshSameRealmLinkedRivals(game, boardObj, kind) {
  const s = game.state;
  const r = boardObj.realm ?? (s.char.realm || 0);
  const yrNow = yearOf(s);
  const rng = game.rng;
  const sectPool = boardSectPool(r);
  const scaleMeta = realmBoardScale(r);
  const worldCap = realmCapByLingqi(lingqiAt(yrNow));
  const isLegacy = r > worldCap;
  const wpnPool = kind === 'weapon' ? WEAPONS_BY_TIER[r <= 1 ? 0 : r <= 4 ? 1 : 2] : null;
  const nurtureSpan = r <= 1 ? '数十载' : r <= 4 ? '数百年' : '千余载';
  let usedNames = null;

  for (const [rvIdx, rv] of (boardObj.rivals || []).entries()) {
    if (!rv.rivalId) rv.rivalId = nextRivalId(s, kind === 'weapon' ? `w${r}` : `p${r}`);
    if (!rv.gender) rv.gender = rv.isNemesis ? '男' : deterministicGender(s.seed, `${kind}_${r}`, rvIdx);
    if (rv.realm == null) rv.realm = r;
    if (rv.age == null) rv.age = rv.isAncientLegacy ? legacyEstAge(r, rng) : Math.max(20, 24 + r * 44);
    if (rv.bornYear == null) rv.bornYear = yrNow - rv.age;
    if (kind === 'weapon' && !rv.style) rv.style = `${rv.weapon || '兵刃'}器道`;

    if (rv.defeated || rv.bypassed || rv.isNemesis) continue;
    const fid = resolveFriendForRival(s, rv);
    if (!fid) continue;
    const snap = liveNpcSnapshot(s, fid, { persist: false });
    if (!snap) continue;
    if (snap.deceased || snap.realm > r) {
      if (!usedNames) usedNames = collectUsedWorldNames(s);
      const oldName = rv.name;
      const spec = prodigySubRealmSpec(r, rv.rank);
      const sect = rng.pick(sectPool);
      const estAge = isLegacy
        ? legacyEstAge(r, rng)
        : Math.max(20, Math.round(24 + r * 44 + (spec.layer || 0) * 4 + rng.int(-3, 6)));
      rv.rivalId = nextRivalId(s, kind === 'weapon' ? `w${r}` : `p${r}`);
      delete rv.friendId;
      rv.gender = deterministicGender(s.seed, rv.rivalId, rvIdx);
      rv.name = pickUniqueName(rng, usedNames, kind === 'weapon' ? `补位器修${rv.rank}` : `补位天骄${rv.rank}`, rv.gender);
      rv.sectId = sect.id;
      rv.sectName = isLegacy ? `${sect.name}·旧代遗老` : sect.name;
      rv.realm = r;
      rv.layer = spec.layer;
      rv.age = estAge;
      rv.bornYear = yrNow - estAge;
      rv.isAncientLegacy = isLegacy;
      rv.subRealmLabel = spec.label;
      rv.pedigree = isLegacy ? `旧纪元遗老·${spec.pedigree}` : spec.pedigree;
      rv.enemyId = spec.enemyId;
      if (kind === 'weapon') {
        const wpn = rng.pick(wpnPool);
        rv.weapon = wpn;
        rv.style = `${wpn}器道`;
        rv.scaleMult = Number((spec.scaleMult * 1.02).toFixed(2));
        rv.boast = `「我以${spec.label}修为温养这口「${wpn}」${nurtureSpan}，且看你的法宝经不经得住一磕！」`;
      } else {
        rv.style = styleForSect(sect.id, rng);
        rv.scaleMult = spec.scaleMult;
        rv.boast = isLegacy
          ? `「${rv.gender === '女' ? '老身' : '老夫'}乃上个灵盛纪元便已踏入${REALMS[r].name}的遗老，封洞避世数百载。当世灵气未开，你一介当代后辈竟能逆天入谱？」`
          : dynamicProdigyBoast(scaleMeta, rv.rank, spec);
      }
      boardObj.replacedNote = snap.deceased
        ? `（故友「${oldName}」已寿尽归尘，现由${rv.sectName}「${rv.name}」补入第 ${rv.rank} 席。）`
        : `（故友「${oldName}」已破入${snap.realmStr}超脱本境，现由${rv.sectName}「${rv.name}」补入第 ${rv.rank} 席。）`;
    }
  }
}

/** 校验并刷新逆伐越阶榜中已坐化或已突破超出目标大境的未通关守关人。 */
function refreshUpsetLinkedStages(game, upObj) {
  const s = game.state;
  const r = upObj.realm ?? (s.char.realm || 0);
  const yrNow = yearOf(s);
  const rng = game.rng;
  const sectPool = boardSectPool(r + 1);
  let usedNames = null;

  for (const [stIdx, st] of (upObj.stages || []).entries()) {
    if (!st.rivalId) st.rivalId = nextRivalId(s, `u${r}_t${st.tier}`);
    if (!st.gender) st.gender = deterministicGender(s.seed, `upset_${r}`, stIdx);
    if (st.realm == null) st.realm = st.targetRealm;
    if (st.layer == null) st.layer = Math.min(Math.max(0, (REALMS[st.targetRealm]?.layers || 1) - 1), Math.max(0, (st.tier || 1) - 1));
    if (st.age == null) st.age = st.isAncientLegacy ? legacyEstAge(st.targetRealm, rng, (st.tier || 1) * 35) : Math.max(28, 30 + st.targetRealm * 52 + (st.tier || 1) * 16);
    if (st.bornYear == null) st.bornYear = yrNow - st.age;

    if (st.cleared) continue;
    const fid = resolveFriendForRival(s, st);
    if (!fid) continue;
    const snap = liveNpcSnapshot(s, fid, { persist: false });
    if (snap && (snap.deceased || snap.realm > st.targetRealm)) {
      if (!usedNames) usedNames = collectUsedWorldNames(s);
      const sect = st.tier === 1 ? null : rng.pick(sectPool);
      const estAge = st.isAncientLegacy
        ? legacyEstAge(st.targetRealm, rng, st.tier * 35)
        : Math.max(28, 30 + st.targetRealm * 52 + st.tier * 16 + rng.int(-4, 8));
      st.rivalId = nextRivalId(s, `u${r}_t${st.tier}`);
      delete st.friendId;
      st.gender = deterministicGender(s.seed, st.rivalId, stIdx);
      st.name = pickUniqueName(rng, usedNames, `守关${st.tier}`, st.gender);
      st.age = estAge;
      st.bornYear = yrNow - estAge;
      st.realm = st.targetRealm;
      st.layer = Math.min(Math.max(0, (REALMS[st.targetRealm]?.layers || 1) - 1), Math.max(0, (st.tier || 1) - 1));
      st.sectName = st.isAncientLegacy ? (sect ? `${sect.name}·旧代遗老` : '上古遗老') : (sect ? sect.name : '散修名宿');
      st.style = sect ? styleForSect(sect.id, rng) : rng.pick(SIGNATURE_STYLES);
    }
  }
}

function hasWeaponReady(char) {
  if ((char.artifactLevel || 0) >= 1) return true;
  return (char.inventory || []).some((it) => {
    const def = ITEM_BY_ID[it.id];
    return (it.qty ?? 1) > 0 && def?.equip && (def.equip.atk || 0) > 0;
  });
}

function playerWeaponLabel(char) {
  if ((char.artifactLevel || 0) >= 1 && char.artifactName) {
    return `本命「${char.artifactName}」（${char.artifactLevel}阶）`;
  }
  const eq = (char.inventory || [])
    .filter((it) => (it.qty ?? 1) > 0)
    .map((it) => ITEM_BY_ID[it.id])
    .filter((d) => d?.equip?.atk > 0)
    .sort((a, b) => (b.equip.atk || 0) - (a.equip.atk || 0))[0];
  return eq ? `佩兵「${eq.name}」` : '尚无趁手神兵';
}

/** 从卡位池中挑出最具张力的 3 个挑战按钮（紧邻晋升位 + 中段跳级位 + 越位直挑榜首），保证不挤爆选项栏。 */
function pickHighlightTargets(unbeatenAsc) {
  if (unbeatenAsc.length <= 3) return unbeatenAsc;
  const picked = [unbeatenAsc[0]];
  const mid = unbeatenAsc[Math.floor(unbeatenAsc.length / 2)];
  if (mid && !picked.includes(mid)) picked.push(mid);
  const top = unbeatenAsc[unbeatenAsc.length - 1];
  if (top && !picked.includes(top)) picked.push(top);
  return picked;
}

/** 同境榜彩头统一公式（压低 R0 过度膨胀，高境按 pm^0.62 合理拉升）。 */
function prodigyPrizeStones(tierWeight, pm) {
  return Math.round((85 + tierWeight * 48) * Math.pow(pm, 0.62));
}

/**
 * 榜单真实顺延引擎（v8.9.1）：
 * 玩家从 oldRank 升至 newRank（击败原第 newRank 名）时：
 * - 所有原名次在 [newRank, oldRank - 1] 之间的在榜对手全部顺延 +1（原第 1 名变第 2 名，原第 3 变第 4……）；
 * - 原第 newRank 名标记 defeated=true 并记住原巅峰名次（绝不凭空消失！），越位甩开者标记 bypassed=true；
 * - 顺延后超出总席位 cap 的末席自然跌出榜单，返回 dropped 供战报播报。
 */
export function applyBoardRankShift(boardObj, newRank, cap) {
  const maxCap = cap || boardObj.boardCapacity || 100;
  const oldRank = boardObj.playerRank || (maxCap + 1);
  if (newRank >= oldRank) return { dropped: [] };

  const dropped = [];
  const kept = [];
  for (const rv of boardObj.rivals || []) {
    const origRank = rv.rank;
    if (origRank === newRank) {
      rv.defeated = true;
      if (!rv.prevPeakRank) rv.prevPeakRank = origRank;
    } else if (origRank > newRank && origRank < oldRank && !rv.defeated) {
      rv.bypassed = true;
    }
    if (origRank >= newRank && origRank < oldRank) {
      rv.rank = origRank + 1;
    }
    if (rv.rank > maxCap) {
      dropped.push(rv);
    } else {
      kept.push(rv);
    }
  }
  kept.sort((a, b) => a.rank - b.rank);
  boardObj.rivals = kept;
  boardObj.playerRank = newRank;
  return { dropped };
}

/**
 * 踢馆易主 / 骨龄妖孽抢位时的真实顺延引擎：
 * 新强者坐上 targetRank，玩家与原名次 >= targetRank 的所有在榜对手整体顺延 +1（挤出 cap 者自然出榜）。
 */
export function applyBoardUsurp(boardObj, usurper, targetRank, cap) {
  const maxCap = cap || boardObj.boardCapacity || 100;
  const playerAtTarget = (boardObj.playerRank || (maxCap + 1)) === targetRank;
  // 若外部直接修改 playerRank 导致某对手与玩家暂撞同一名次，先令撞位及以下对手让出 1 席
  if (playerAtTarget && (boardObj.rivals || []).some((rv) => rv.rank === targetRank)) {
    for (const rv of boardObj.rivals) {
      if (rv.rank >= targetRank) rv.rank += 1;
    }
  }
  const dropped = [];
  const shifted = [];
  for (const rv of boardObj.rivals || []) {
    if (rv.rank >= targetRank) rv.rank += 1;
    if (rv.rank > maxCap) dropped.push(rv);
    else shifted.push(rv);
  }
  usurper.rank = targetRank;
  shifted.push(usurper);
  shifted.sort((a, b) => a.rank - b.rank);
  // 控制名录长度上限（8 名对手），避免反复易主把界面撑爆，仅优先裁剪最末端的已败/已越位旧人
  while (shifted.length > 8) {
    const revIdx = [...shifted].reverse().findIndex((x) => x.defeated || x.bypassed);
    if (revIdx >= 0) shifted.splice(shifted.length - 1 - revIdx, 1);
    else shifted.pop();
  }
  boardObj.rivals = shifted;
  if ((boardObj.playerRank || (maxCap + 1)) >= targetRank) {
    boardObj.playerRank = Math.min(maxCap + 1, (boardObj.playerRank || (maxCap + 1)) + 1);
  }
  return { dropped };
}

/** 将玩家当前席位与在榜对手按真实名次升序合并输出，确保原第 1 名顺延为第 2 名时清晰同框展示、绝不消失。 */
function mergeBoardRoster(rivals, playerRank, cap, renderPlayer, renderRival) {
  const entries = (rivals || []).map((rv) => ({ rank: rv.rank, isPlayer: false, rv }));
  if (playerRank <= cap) {
    entries.push({ rank: playerRank, isPlayer: true });
  }
  entries.sort((a, b) => (a.rank - b.rank) || (a.isPlayer ? -1 : 1));
  return entries.map((e) => (e.isPlayer ? renderPlayer(e.rank) : renderRival(e.rv)));
}

/** 确保当前境界的同境天骄榜已生成（按真实人口规模设卡位，前排大圆满），并动态同步宿敌生死状态。 */
export function ensureLadder(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  s.ladder = s.ladder || {};
  const rng = game.rng;
  const scaleMeta = realmBoardScale(r);
  const sectPool = boardSectPool(r);
  const rivalName = s.flags?.['宿敌名'] || null;
  const rivalAlive = Boolean(rivalName && !s.flags?.['宿敌_了']);

  const existing = s.ladder[r];
  if (r >= REALMS.length - 1) {
    if (existing && existing.v === 3 && existing.daluoSole === true) return existing;
    s.ladder[r] = {
      realm: r,
      boardName: boardNameForRealm(r),
      boardCapacity: scaleMeta.capacity,
      population: scaleMeta.population,
      popLabel: scaleMeta.popLabel,
      playerRank: 1,
      crowned: true,
      daluoSole: true,
      defendWins: existing?.defendWins || 0,
      claimedRanks: [1],
      v: 3,
      rivals: [],
    };
    return s.ladder[r];
  }
  if (
    existing
    && existing.v === 3
    && existing.boardCapacity === scaleMeta.capacity
    && existing.population === scaleMeta.population
    && Array.isArray(existing.rivals)
  ) {
    const top = existing.rivals.find((x) => x.isNemesis && !x.defeated);
    if (top && !rivalAlive) {
      const used = collectUsedWorldNames(s);
      const sect = rng.pick(sectPool);
      top.rivalId = nextRivalId(s, `p${r}`);
      top.gender = deterministicGender(s.seed, top.rivalId, 0);
      top.name = pickUniqueName(rng, used, '补位魁首', top.gender);
      top.sectId = sect.id;
      top.sectName = sect.name;
      top.style = styleForSect(sect.id, rng);
      top.isNemesis = false;
      top.boast = `「原榜首既已退隐，这${top.subRealmLabel}第一人的位子便由我来坐！」`;
      existing.replacedNote = `（原榜首「${rivalName}」已退出五域风云，现由${top.sectName}「${top.name}」（${top.subRealmLabel}）接掌榜首。）`;
    }
    refreshSameRealmLinkedRivals(game, existing, 'prodigy');
    return existing;
  }

  // 新建或从旧席位存档平滑迁移至新金字塔卡位
  const prevCrowned = Boolean(existing?.crowned);
  const prevDefends = existing?.defendWins || 0;
  const prevClaimed = Array.isArray(existing?.claimedRanks) ? [...existing.claimedRanks] : [];
  const sortedSeatsAsc = [...scaleMeta.seats].sort((a, b) => a - b);
  let prevRank = scaleMeta.capacity + 1;
  if (existing?.playerRank && existing.playerRank <= scaleMeta.capacity) {
    prevRank = existing.playerRank === 2 || sortedSeatsAsc.includes(existing.playerRank)
      ? existing.playerRank
      : (sortedSeatsAsc.find((rk) => rk >= existing.playerRank) || (scaleMeta.capacity + 1));
  }

  const worldCapRealm = realmCapByLingqi(lingqiAt(yearOf(s)));
  const isLegacyBoard = r > worldCapRealm;
  const yrNow = yearOf(s);
  const usedNames = collectUsedWorldNames(s);
  const rivals = [];
  for (const [seatIdx, rank] of scaleMeta.seats.entries()) {
    const spec = prodigySubRealmSpec(r, rank);
    let name;
    let gender;
    let sectId = null;
    let sectName;
    let isNemesis = false;
    if (rank === 1 && rivalAlive && [1, 2, 3, 6].includes(r) && !isLegacyBoard) {
      name = rivalName;
      gender = '男';
      sectName = '平生宿敌';
      isNemesis = true;
      usedNames.add(name);
    } else {
      gender = deterministicGender(s.seed, `prodigy_${r}`, seatIdx);
      name = pickUniqueName(rng, usedNames, `榜客${rank}`, gender);
      const sect = rng.pick(sectPool);
      sectId = sect.id;
      sectName = isLegacyBoard ? `${sect.name}·旧代遗老` : sect.name;
    }
    const estAge = isLegacyBoard
      ? legacyEstAge(r, rng)
      : Math.max(19, Math.round(22 + r * 44 + (spec.layer || 0) * 4 + (rank <= 5 ? 8 : 0) + rng.int(-3, 6)));
    rivals.push({
      rivalId: nextRivalId(s, `p${r}`),
      rank,
      name,
      gender,
      sectId,
      sectName,
      isNemesis,
      isAncientLegacy: isLegacyBoard,
      realm: r,
      age: estAge,
      bornYear: yrNow - estAge,
      subRealmLabel: spec.label,
      pedigree: isLegacyBoard ? `旧纪元遗老·${spec.pedigree}` : spec.pedigree,
      layer: spec.layer,
      style: isNemesis ? rng.pick(SIGNATURE_STYLES) : styleForSect(sectId, rng),
      boast: isNemesis
        ? `「我已修至${spec.label}。想登顶此榜？先跨过我这一关再说。」`
        : isLegacyBoard
          ? `「${gender === '女' ? '老身' : '老夫'}乃上个灵盛纪元便已踏入${REALMS[r].name}的遗老，封洞避世数百载。当世灵气未开，你一介当代后辈竟能逆天入谱？」`
          : dynamicProdigyBoast(scaleMeta, rank, spec),
      enemyId: spec.enemyId,
      scaleMult: spec.scaleMult,
      defeated: false,
      bypassed: false,
    });
  }
  rivals.sort((a, b) => a.rank - b.rank);
  s.ladder[r] = {
    realm: r,
    boardName: boardNameForRealm(r),
    boardCapacity: scaleMeta.capacity,
    population: scaleMeta.population,
    popLabel: scaleMeta.popLabel,
    playerRank: scaleMeta.capacity + 1,
    crowned: prevCrowned,
    defendWins: prevDefends,
    claimedRanks: prevClaimed,
    v: 3,
    rivals,
  };
  if (prevRank <= scaleMeta.capacity) {
    applyBoardRankShift(s.ladder[r], prevRank, scaleMeta.capacity);
  }
  return s.ladder[r];
}

function buildYouthRoster(game, bracket) {
  const s = game.state;
  const rng = game.rng;
  const used = collectUsedWorldNames(s);
  const yrNow = yearOf(s);
  const worldCapRealm = realmCapByLingqi(lingqiAt(yrNow));

  const rivals = bracket.slots.map((slot, slotIdx) => {
    const sectPool = boardSectPool(Math.min(slot.realm, Math.max(worldCapRealm, 3)));
    const sect = rng.pick(sectPool);
    const gender = deterministicGender(s.seed, `youth_${bracket.id}`, slotIdx);
    const name = pickUniqueName(rng, used, `天骄${slot.rank}`, gender);
    const ageJitter = bracket.maxAge <= 120 ? rng.int(-1, 1) : rng.int(-6, 6);
    let age = Math.max(bracket.minAge, Math.min(bracket.maxAge - 1, slot.age + ageJitter));
    let realm = slot.realm;
    let layer = slot.layer;
    let tag = slot.tag || '';
    let isAncientLegacy = false;
    let boast = dynamicYouthBoast(bracket, slot.rank);

    // v9.2 灵气铁律：当世天地灵气撑不起高境时，绝不凭空刷出一堆当代化神/炼虚！
    // 高阶榜前 1~2 席仅保留极少数「旧纪元遗老」（上个灵潮纪元早已破境、闭死关苟存至今），其余当代天骄一律锁在当世灵气上限内！
    if (realm > worldCapRealm) {
      const legacySlots = bracket.id === 'b99999' ? 3 : 2;
      if ((bracket.id === 'b1200' || bracket.id === 'b99999') && slot.rank <= legacySlots) {
        isAncientLegacy = true;
        realm = bracket.id === 'b1200' ? Math.min(realm, worldCapRealm + 1) : Math.min(realm, Math.max(worldCapRealm + 1, 5));
        layer = Math.min(layer, Math.max(0, (REALMS[realm]?.layers || 1) - 1), bracket.id === 'b1200' ? 1 : 2);
        const capLife = NPC_REALM_LIFESPAN[Math.min(NPC_REALM_LIFESPAN.length - 1, realm)] || 2100;
        const rawLegAge = Math.max(bracket.id === 'b1200' ? 920 : 1680, age);
        age = realm >= 9 ? rawLegAge : Math.min(rawLegAge, Math.max(360, Math.round(capLife * 0.82)));
        tag = '旧纪元遗老·上古破境';
        boast = `「${gender === '女' ? '老身' : '老夫'}乃上个灵盛纪元便已踏入${REALMS[realm]?.name}的遗老，自封古洞苟延至今。此世灵气稀薄，当代小辈无人可破，你莫非也想逆天？」`;
      } else {
        realm = worldCapRealm;
        layer = Math.max(0, (REALMS[realm]?.layers || 1) - 1);
        tag = `${REALMS[realm]?.name}绝巅·候灵潮`;
      }
    }

    const keptTierLabel = (realm === slot.realm && layer === slot.layer) ? (slot.tierLabel || null) : null;
    const subRealmLabel = formatSubRealm(realm, layer, keptTierLabel || (realm === 9 && layer >= 3 && slot.rank === 1));
    return {
      rivalId: nextRivalId(s, `y_${bracket.id}`),
      rank: slot.rank,
      name,
      gender,
      age,
      bornYear: yrNow - age,
      sectId: sect.id,
      sectName: sect.name,
      realm,
      layer,
      tierLabel: keptTierLabel,
      subRealmLabel,
      tag,
      isAncientLegacy,
      style: styleForSect(sect.id, rng),
      boast,
      enemyId: slot.enemyId,
      scaleMult: youthScaleMult(realm, layer, slot.rank),
      defeated: false,
      bypassed: false,
    };
  });
  rivals.sort((a, b) => a.rank - b.rank);
  return {
    bracketId: bracket.id,
    name: bracket.name,
    maxAge: bracket.maxAge,
    boardCapacity: bracket.capacity,
    population: bracket.population,
    popLabel: bracket.popLabel,
    crownTitle: bracket.crownTitle,
    playerRank: bracket.capacity + 1,
    bestRank: bracket.capacity + 1,
    bestAge: null,
    crowned: false,
    claimedRanks: [],
    rivals,
  };
}

/** 确保当前骨龄段的《五域骨龄天骄榜》已生成，并在跨越年龄段时自动封碑归档旧世代。 */
export function ensureYouthBoard(game) {
  const s = game.state;
  const c = s.char;
  const ageYears = Math.max(16, Math.floor((c.age || 192) / 12));
  const bracket = youthBracketForAge(ageYears);
  s.youthBoard = s.youthBoard || {
    activeBracketId: null,
    brackets: {},
    archive: {},
    lastTickAge: c.age || 192,
    lastPressureAt: c.age || 192,
    overtakenAlert: null,
  };
  const yb = s.youthBoard;

  // 若主角骨龄跨入新世代，把上一世代（含闭关跨越的中间世代）归档封碑
  if (yb.activeBracketId && yb.activeBracketId !== bracket.id) {
    const prevIdx = YOUTH_BRACKETS.findIndex((b) => b.id === yb.activeBracketId);
    const curIdx = YOUTH_BRACKETS.findIndex((b) => b.id === bracket.id);
    const toArchive = prevIdx >= 0 && curIdx > prevIdx
      ? YOUTH_BRACKETS.slice(prevIdx, curIdx)
      : [YOUTH_BRACKETS.find((b) => b.id === yb.activeBracketId)].filter(Boolean);
    for (const spec of toArchive) {
      if (yb.archive[spec.id]) continue;
      const prev = yb.brackets[spec.id];
      const cap = prev?.boardCapacity || spec.capacity;
      yb.archive[spec.id] = {
        name: spec.name,
        maxAge: spec.maxAge,
        capacity: cap,
        crownTitle: spec.crownTitle,
        bestRank: prev?.bestRank || (cap + 1),
        bestAge: prev?.bestAge || null,
        crowned: Boolean(prev?.crowned),
      };
      if (prev?.crowned) {
        game.pushRumor(`【封碑留名】你年过 ${spec.maxAge} 岁告别《${spec.name}》，昔年登顶「${spec.crownTitle}」之名永镌碑首！`);
      } else if ((prev?.bestRank || (cap + 1)) <= cap) {
        game.pushRumor(`【超龄跨代】你年过 ${spec.maxAge} 岁告别《${spec.name}》（曾列第 ${prev.bestRank}），踏入更残酷的《${bracket.name}》！`);
      } else {
        game.pushRumor(`【岁月催人】你已过 ${spec.maxAge} 岁，未及挤进《${spec.name}》前 ${cap} 强，新世代《${bracket.name}》强敌环伺！`);
      }
    }
    yb.overtakenAlert = null;
    yb.lastTickAge = c.age;
    yb.lastPressureAt = c.age;
  }

  yb.activeBracketId = bracket.id;
  const existing = yb.brackets[bracket.id];
  if (!existing || existing.boardCapacity !== bracket.capacity || existing.population !== bracket.population || existing.name !== bracket.name) {
    const freshB = buildYouthRoster(game, bracket);
    if (existing?.crowned) {
      freshB.crowned = true;
      freshB.bestRank = 1;
      freshB.bestAge = existing.bestAge;
      freshB.claimedRanks = Array.from(new Set([...(existing.claimedRanks || []), 1]));
    }
    yb.brackets[bracket.id] = freshB;
    yb.lastTickAge = c.age;
  } else {
    // 补全旧存档字段并替换已坐化/已超龄的未败结交好友，避免卡死骨龄榜
    const yrNow = yearOf(s);
    const rng = game.rng;
    const worldCap = realmCapByLingqi(lingqiAt(yrNow));
    let usedNames = null;
    for (const [rvIdx, rv] of (existing.rivals || []).entries()) {
      if (!rv.rivalId) rv.rivalId = nextRivalId(s, `y_${bracket.id}`);
      if (!rv.gender) rv.gender = deterministicGender(s.seed, `youth_${bracket.id}`, rvIdx);
      if (rv.bornYear == null) rv.bornYear = yrNow - (rv.age || bracket.minAge);
      if (rv.defeated || rv.bypassed || existing.playerRank === rv.rank) continue;
      const fid = resolveFriendForRival(s, rv);
      if (!fid) continue;
      const snap = liveNpcSnapshot(s, fid, { persist: false });
      if (!snap) continue;
      const friendOverAge = bracket.maxAge < 999999 && snap.age > bracket.maxAge;
      if (snap.deceased || friendOverAge) {
        if (!usedNames) usedNames = collectUsedWorldNames(s);
        const slot = bracket.slots.reduce((best, sl) => (
          Math.abs(sl.rank - rv.rank) < Math.abs(best.rank - rv.rank) ? sl : best
        ), bracket.slots[0]);
        const cappedRealm = Math.min(slot.realm, worldCap);
        const cappedLayer = cappedRealm < slot.realm ? Math.max(0, (REALMS[cappedRealm]?.layers || 1) - 1) : slot.layer;
        const sect = rng.pick(boardSectPool(cappedRealm));
        const freshAge = Math.max(bracket.minAge, Math.min(bracket.maxAge - 2, slot.age - rng.int(0, 2)));
        rv.rivalId = nextRivalId(s, `y_${bracket.id}`);
        delete rv.friendId;
        rv.gender = deterministicGender(s.seed, rv.rivalId, rvIdx);
        rv.name = pickUniqueName(rng, usedNames, `新锐${rv.rank}`, rv.gender);
        rv.age = freshAge;
        rv.bornYear = yrNow - freshAge;
        rv.sectId = sect.id;
        rv.sectName = sect.name;
        rv.realm = cappedRealm;
        rv.layer = cappedLayer;
        rv.isAncientLegacy = false;
        rv.tag = cappedRealm < slot.realm ? `${REALMS[cappedRealm]?.name}绝巅·候灵潮` : (slot.tag || '');
        rv.tierLabel = (cappedRealm === slot.realm && cappedLayer === slot.layer) ? (slot.tierLabel || null) : null;
        rv.subRealmLabel = formatSubRealm(rv.realm, rv.layer, rv.tierLabel || (rv.realm === 9 && rv.layer >= 3 && rv.rank === 1));
        rv.style = styleForSect(sect.id, rng);
        rv.boast = dynamicYouthBoast(bracket, rv.rank);
        rv.scaleMult = youthScaleMult(rv.realm, rv.layer, rv.rank);
      } else {
        rv.age = snap.age;
        rv.realm = Math.max(0, snap.realm);
        rv.layer = Math.max(0, snap.layer);
        rv.subRealmLabel = snap.realmStr;
        rv.scaleMult = youthScaleMult(rv.realm, rv.layer, rv.rank);
      }
    }
  }
  return { yb, bracket, cur: yb.brackets[bracket.id], ageYears };
}

/**
 * 岁月流逝时的同代天骄动态成长与高压抢位引擎：
 * 1. 榜上妖孽同步长岁；超龄（或万古榜超本境寿元）自然出榜换新锐；
 * 2. 自主突破严格不倒挂上方非玩家卡位，且受当世天地灵气上限约束（绝不无视灵气硬破化神/炼虚）；
 * 3. 若玩家摸鱼未及时精进，后起妖孽抢走当前卡位；但若玩家修为已彻底凌驾于该世代上限之上，绝不被弱者强行挤落！
 */
export function tickYouthBoard(game) {
  const s = game.state;
  const c = s?.char;
  if (!s || !c || s.flags?.finished) return [];
  const { yb, bracket, cur, ageYears } = ensureYouthBoard(game);
  const elapsedMonths = (c.age || 192) - (yb.lastTickAge || 192);
  if (elapsedMonths < 24) return [];

  const deltaYears = Math.max(1, Math.floor(elapsedMonths / 12));
  // 保留不足 12 月的余数，避免长期累计丢月
  yb.lastTickAge = (yb.lastTickAge || 192) + deltaYears * 12;
  const rng = game.rng;
  const notes = [];
  const usedNames = collectUsedWorldNames(s);
  const cap = bracket.capacity;
  const yrTick = yearOf(s);
  const worldCapRealm = realmCapByLingqi(lingqiAt(yrTick));
  // v9.2 灵气铁律：当代天骄严格受当世天地灵气上限 worldCapRealm 约束，绝不因榜首存在上古遗老而让当代 NPC 偷破化神！
  const effCeilingRealm = Math.min(bracket.ceilingRealm, worldCapRealm);

  // 1. 榜上妖孽同步长岁 + 超龄/坐化更迭 + 自主突破
  for (let idx = 0; idx < cur.rivals.length; idx++) {
    const rv = cur.rivals[idx];
    if (cur.playerRank === rv.rank) continue;

    // 若已与玩家结交为活人好友，由 friends.js 统一驱动其年岁、修为与生死，杜绝双套成长分叉
    const linkedFid = resolveFriendForRival(s, rv);
    const linkedSnap = linkedFid ? liveNpcSnapshot(s, linkedFid, { persist: false }) : null;
    if (linkedSnap) {
      rv.age = linkedSnap.age;
      if (!linkedSnap.deceased) {
        rv.realm = Math.max(0, linkedSnap.realm);
        rv.layer = Math.max(0, linkedSnap.layer);
        rv.subRealmLabel = linkedSnap.realmStr;
        rv.scaleMult = youthScaleMult(rv.realm, rv.layer, rv.rank);
      }
    } else {
      rv.age = (rv.age || bracket.minAge) + deltaYears;
    }

    const maxLifespanForRival = (REALMS[rv.realm]?.lifespan || 1000) + 80;
    const agedOut = Boolean(linkedSnap?.deceased && !rv.defeated && !rv.bypassed)
      || (bracket.maxAge < 999999 && rv.age > bracket.maxAge)
      || (bracket.maxAge >= 999999 && rv.realm < 9 && rv.age > maxLifespanForRival);

    if (agedOut) {
      const slot = bracket.slots.reduce((best, sl) => (
        Math.abs(sl.rank - rv.rank) < Math.abs(best.rank - rv.rank) ? sl : best
      ), bracket.slots[0]);
      const oldName = rv.name;
      const wasLegacy = Boolean(rv.isAncientLegacy);
      const wasDeceasedFriend = Boolean(linkedSnap?.deceased);
      const cappedRealm = Math.min(slot.realm, worldCapRealm);
      const cappedLayer = cappedRealm < slot.realm
        ? Math.max(0, (REALMS[cappedRealm]?.layers || 1) - 1)
        : slot.layer;
      const sect = rng.pick(boardSectPool(cappedRealm));
      const freshAge = Math.max(bracket.minAge, Math.min(bracket.maxAge - 2, slot.age - rng.int(0, 2)));
      rv.rivalId = nextRivalId(s, `y_${bracket.id}`);
      delete rv.friendId;
      rv.gender = deterministicGender(s.seed, rv.rivalId, idx);
      rv.name = pickUniqueName(rng, usedNames, `新锐${rv.rank}`, rv.gender);
      rv.age = freshAge;
      rv.bornYear = yrTick - freshAge;
      rv.sectId = sect.id;
      rv.sectName = sect.name;
      rv.realm = cappedRealm;
      rv.layer = cappedLayer;
      rv.isAncientLegacy = false;
      rv.tag = cappedRealm < slot.realm ? `${REALMS[cappedRealm]?.name}绝巅·候灵潮` : (slot.tag || '');
      rv.tierLabel = (cappedRealm === slot.realm && cappedLayer === slot.layer) ? (slot.tierLabel || null) : null;
      rv.subRealmLabel = formatSubRealm(rv.realm, rv.layer, rv.tierLabel || (rv.realm === 9 && rv.layer >= 3 && rv.rank === 1));
      rv.style = styleForSect(sect.id, rng);
      rv.boast = dynamicYouthBoast(bracket, rv.rank);
      rv.scaleMult = youthScaleMult(rv.realm, rv.layer, rv.rank);
      rv.defeated = false;
      rv.bypassed = false;
      if (notes.length === 0 && rv.rank <= 5) {
        notes.push(wasLegacy || wasDeceasedFriend
          ? `【旧代落幕】《${bracket.name}》原第 ${rv.rank}「${oldName}」终究寿尽坐化，当代${rv.sectName}「${rv.name}」（${rv.subRealmLabel}）顺势顶位！`
          : `【骨龄榜更迭】《${bracket.name}》原第 ${rv.rank}「${oldName}」${bracket.maxAge >= 999999 ? '寿尽坐化' : '超龄出榜'}，${rv.sectName}${rv.age} 岁的「${rv.name}」（${rv.subRealmLabel}）强势顶位！`);
      }
      continue;
    }

    if (linkedSnap) continue;
    // 上古遗老在低灵气年代只耗寿、绝不继续突破更高大境；当代天骄亦严守 worldCapRealm 上限！
    if (rv.isAncientLegacy && rv.realm >= worldCapRealm) continue;

    // 向上跳过玩家所在席位，寻找真正的上方非玩家参照卡位（彻底杜绝金字塔倒挂！）
    let aboveNonPlayer = null;
    for (let j = idx - 1; j >= 0; j--) {
      if (cur.playerRank !== cur.rivals[j].rank) {
        aboveNonPlayer = cur.rivals[j];
        break;
      }
    }
    const maxAllowedScore = aboveNonPlayer
      ? cumulativeSubLayer(aboveNonPlayer.realm, aboveNonPlayer.layer)
      : cumulativeSubLayer(effCeilingRealm, effCeilingRealm === bracket.ceilingRealm ? bracket.ceilingLayer : Math.max(0, (REALMS[effCeilingRealm]?.layers || 1) - 1));
    const curScore = cumulativeSubLayer(rv.realm, rv.layer);
    const maxL = Math.max(0, (REALMS[rv.realm]?.layers || 1) - 1);
    let nextRealm = rv.realm;
    let nextLayer = rv.layer;
    if (rv.layer < maxL) nextLayer += 1;
    else if (rv.realm < effCeilingRealm) { nextRealm += 1; nextLayer = 0; }
    // 双重保险：任何非遗老角色绝不可跨过当世天地灵气上限
    if (nextRealm > worldCapRealm) continue;
    const nextScore = cumulativeSubLayer(nextRealm, nextLayer);
    const canAdvance = nextScore > curScore && nextScore <= maxAllowedScore;
    const btChance = Math.min(0.42, deltaYears * 0.055);
    if (canAdvance && rng.chance(btChance)) {
      rv.realm = nextRealm;
      rv.layer = nextLayer;
      rv.lastBreakYear = yrTick;
      rv.tierLabel = (rv.realm === 9 && rv.layer >= 3 && rv.rank === 1) ? '真仙大圆满·绝顶' : null;
      rv.subRealmLabel = formatSubRealm(rv.realm, rv.layer, rv.tierLabel);
      rv.scaleMult = youthScaleMult(rv.realm, rv.layer, rv.rank);
      if (notes.length === 0 && rv.rank <= 10) {
        notes.push(`【骨龄榜急报】${rv.age} 岁的${rv.sectName}天骄「${rv.name}」破入【${rv.subRealmLabel}】，稳居《${bracket.name}》第 ${rv.rank}！`);
      }
    }
  }

  // v9.4：同境天骄榜与神兵试剑榜上未大圆满的当代修士亦随岁月真实长岁、精进小层（严守榜位上限、战力同步与灵气铁律）
  for (const boardMap of [s.ladder, s.ladderWeapon]) {
    const bObj = boardMap?.[c.realm];
    if (!bObj || !Array.isArray(bObj.rivals)) continue;
    for (let i = 0; i < bObj.rivals.length; i++) {
      const rv = bObj.rivals[i];
      if (rv.bornYear == null) rv.bornYear = yrTick - (rv.age || Math.max(22, 24 + (c.realm || 0) * 42));
      rv.age = Math.max(18, yrTick - rv.bornYear);
      if (rv.defeated || rv.isAncientLegacy || resolveFriendForRival(s, rv)) continue;
      const rIdx = rv.realm ?? (c.realm || 0);
      if (rIdx > worldCapRealm) continue;
      const maxL = Math.max(0, (REALMS[rIdx]?.layers || 1) - 1);
      const above = i > 0 ? bObj.rivals[i - 1] : null;
      // 炼气 20 名及以后保留阶梯感，不涨成炼气九层大圆满；其余严守上方席位上限
      const rankCapL = (rIdx === 0 && rv.rank >= 20) ? Math.max(0, maxL - 1) : maxL;
      const ceilL = above ? Math.min(rankCapL, above.layer ?? rankCapL) : rankCapL;
      if ((rv.layer || 0) < ceilL && rng.chance(Math.min(0.28, deltaYears * 0.035))) {
        rv.layer = (rv.layer || 0) + 1;
        rv.lastBreakYear = yrTick;
        rv.subRealmLabel = formatSubRealm(rIdx, rv.layer);
        const capMult = above ? Math.max(rv.scaleMult || 1, Number(((above.scaleMult || 1.9) - 0.02).toFixed(2))) : ((rv.scaleMult || 1) + 0.06);
        rv.scaleMult = Number(Math.min(capMult, (rv.scaleMult || 1) + 0.05).toFixed(2));
      }
    }
  }

  // 2. 高压反超机制：玩家若已入榜却摸鱼滞步，每隔 ≥3 年可能被势头更猛的同代妖孽反超抢位（原席位与身后在榜者全部顺延 +1！）
  if (cur.playerRank <= cap && (c.age - (yb.lastPressureAt || 0)) >= 36) {
    const pScore = cumulativeSubLayer(c.realm, c.layer);
    const oldRank = cur.playerRank;
    const seatSlot = bracket.slots.reduce((best, sl) => (
      Math.abs(sl.rank - oldRank) < Math.abs(best.rank - oldRank) ? sl : best
    ), bracket.slots[0]);
    const cappedSeatRealm = Math.min(seatSlot.realm, effCeilingRealm);
    const cappedSeatLayer = cappedSeatRealm < seatSlot.realm ? Math.max(0, (REALMS[cappedSeatRealm]?.layers || 1) - 1) : seatSlot.layer;
    const seatScore = cumulativeSubLayer(cappedSeatRealm, cappedSeatLayer);
    const aboveSeat = [...cur.rivals].filter((x) => x.rank < oldRank).sort((a, b) => b.rank - a.rank)[0] || null;
    const nextLower = cur.rivals.find((x) => x.rank > oldRank) || null;
    const capRealm = Math.min(effCeilingRealm, aboveSeat ? aboveSeat.realm : effCeilingRealm);
    const capLayer = aboveSeat && aboveSeat.realm <= effCeilingRealm
      ? aboveSeat.layer
      : (capRealm === bracket.ceilingRealm ? bracket.ceilingLayer : Math.max(0, (REALMS[capRealm]?.layers || 1) - 1));
    const capScore = cumulativeSubLayer(capRealm, capLayer);

    // 若玩家修为已经彻底凌驾于该席位/当世灵气上限之上（如低灵年代逆天化神），绝不被当代元婴强行挤落！
    if (pScore <= capScore) {
      const pressureChance = pScore < seatScore ? 0.55 : (pScore <= seatScore + 2 ? 0.32 : 0.12);
      if (rng.chance(pressureChance)) {
        yb.lastPressureAt = c.age;
        const usurperAge = Math.max(bracket.minAge, Math.min(ageYears - rng.int(0, 2), bracket.maxAge - 1));
        const rawFloorRealm = nextLower ? Math.max(cappedSeatRealm, nextLower.realm) : cappedSeatRealm;
        const floorRealm = Math.min(capRealm, rawFloorRealm);
        const floorLayer = nextLower && nextLower.realm === floorRealm
          ? Math.max(cappedSeatRealm === floorRealm ? cappedSeatLayer : 0, nextLower.layer)
          : (cappedSeatRealm === floorRealm ? cappedSeatLayer : 0);
        let uRealm = Math.min(capRealm, Math.max(floorRealm, Math.min(c.realm, effCeilingRealm)));
        const uMaxL = Math.max(0, (REALMS[uRealm]?.layers || 1) - 1);
        let uLayer = uRealm > floorRealm ? 0 : Math.min(uMaxL, Math.max(floorLayer, (uRealm === c.realm ? c.layer : 0)));
        if (uRealm === capRealm && uLayer > capLayer) uLayer = capLayer;

        const sect = rng.pick(boardSectPool(uRealm));
        const usurpRid = nextRivalId(s, `yu_${bracket.id}`);
        const usurpGender = deterministicGender(s.seed, usurpRid, oldRank);
        const usurper = {
          rivalId: usurpRid,
          rank: oldRank,
          name: pickUniqueName(rng, usedNames, '后起妖孽', usurpGender),
          gender: usurpGender,
          age: usurperAge,
          bornYear: yrTick - usurperAge,
          sectId: sect.id,
          sectName: sect.name,
          realm: uRealm,
          layer: uLayer,
          tierLabel: (uRealm === seatSlot.realm && uLayer === seatSlot.layer) ? (seatSlot.tierLabel || null) : null,
          subRealmLabel: formatSubRealm(
            uRealm,
            uLayer,
            ((uRealm === seatSlot.realm && uLayer === seatSlot.layer) ? (seatSlot.tierLabel || null) : null)
              || (uRealm === 9 && uLayer >= 3 && oldRank === 1),
          ),
          tag: '新锐黑马',
          style: styleForSect(sect.id, rng),
          boast: `「${bracket.popLabel}日夜苦修，你原地踏步这些年，这第 ${oldRank} 的位子该换人来坐了！」`,
          enemyId: seatSlot.enemyId || 'crimson_sword',
          scaleMult: youthScaleMult(uRealm, uLayer, oldRank),
          defeated: false,
          bypassed: false,
        };
        applyBoardUsurp(cur, usurper, oldRank, cap);
        const msg = `【榜位被夺！】${usurper.age} 岁的${usurper.sectName}妖孽「${usurper.name}」（${usurper.subRealmLabel}）强势破境夺下第 ${oldRank} 名，你与身后诸强顺延退居${cur.playerRank <= cap ? `第 ${cur.playerRank} 名` : '榜外'}！`;
        yb.overtakenAlert = msg;
        notes.push(msg);
      }
    }
  }

  for (const n of notes) game.pushRumor(n);
  return notes;
}

/** 确保当前境界的 3 关「逆伐越阶榜」已生成（按境界分执事/长老/老祖/古仙称谓，绝不出现真仙门户执事）。 */
export function ensureUpsetBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderUpset = s.ladderUpset || {};
  if (r >= REALMS.length - 1) return { realm: r, maxed: true, stages: [], cleared: false };
  const worldCapRealm = realmCapByLingqi(lingqiAt(yearOf(s)));
  const isLegacyTier = (r + 1) > worldCapRealm;
  if (
    s.ladderUpset[r]
    && Array.isArray(s.ladderUpset[r].stages)
    && s.ladderUpset[r].stages.length === 3
    && s.ladderUpset[r].v === 3
    && Boolean(s.ladderUpset[r].isLegacyTier) === isLegacyTier
  ) {
    refreshUpsetLinkedStages(game, s.ladderUpset[r]);
    return s.ladderUpset[r];
  }
  const rng = game.rng;
  const sectPool = boardSectPool(r + 1);
  const nextRealmName = REALMS[r + 1]?.name || '高境';
  const used = collectUsedWorldNames(s);
  const tier2Role = r + 1 <= 2 ? '门户执事' : r + 1 <= 4 ? '宗门长老' : r + 1 <= 6 ? '太上长老' : r + 1 >= 9 ? '古仙尊者' : '隐世巨擘';
  const tier3Role = r + 1 <= 2 ? '成名宿老' : r + 1 <= 5 ? '镇宗老祖' : r + 1 >= 9 ? '万古仙尊' : '绝代老怪';
  const stageLabels = r + 1 === 12
    ? ['大罗初影', `太古遗尊·${tier2Role}`, `太初大罗道影·${tier3Role}`]
    : isLegacyTier
      ? r + 1 === 8
        ? ['旧纪元渡劫一劫遗老', '古洞自封·旧纪元渡劫二劫老怪', '上古存世·旧纪元渡劫三劫巨擘']
        : [
          `旧纪元${nextRealmName}初期遗老`,
          `古洞自封·旧纪元${nextRealmName}中期老怪`,
          `上古存世·旧纪元${nextRealmName}后期巨擘`,
        ]
      : r + 1 >= 9
        ? [`初成${nextRealmName}散修`, `${nextRealmName}中阶${tier2Role}`, `${nextRealmName}高阶${tier3Role}`]
        : r + 1 === 8
          ? ['渡劫一劫散修', `渡劫二劫${tier2Role}`, `渡劫三劫${tier3Role}`]
          : [`新晋${nextRealmName}初期散修`, `${nextRealmName}中期${tier2Role}`, `${nextRealmName}后期${tier3Role}`];
  const defs = [
    {
      tier: 1, label: stageLabels[0], enemyId: r + 1 >= 9 ? 'celestial_warden' : 'cultivator', scaleMult: 0.88,
      boast: isLegacyTier
        ? `「本座乃上个灵盛纪元便已破入${nextRealmName}的旧代遗老，此世灵气稀薄，你一介${REALMS[r].name}后辈竟敢叩门？」`
        : `「刚破${nextRealmName}也是高你一整个大境，岂容下境小辈挑衅！」`,
    },
    {
      tier: 2, label: stageLabels[1], enemyId: r + 1 >= 9 ? 'primordial_sword_immortal' : 'sword_rogue', scaleMult: 1.04,
      boast: isLegacyTier
        ? `「自封古洞数百年静候灵潮，没想到先等来个不怕死的${REALMS[r].name}小辈！」`
        : `「境界鸿沟如天堑，你真以为靠些奇遇就能跨过来？」`,
    },
    {
      tier: 3, label: stageLabels[2], enemyId: r + 1 === 12 ? 'daluo_echo' : r + 1 >= 9 ? 'void_mofa_warden' : 'jindan_elder', scaleMult: 1.22,
      boast: `「若能以${REALMS[r].name}之身正面胜过本座，五域从此记你之名！」`,
    },
  ];
  const prevCleared = new Set((s.ladderUpset[r]?.stages || []).filter((x) => x.cleared).map((x) => x.tier));
  const yrNow = yearOf(s);
  const nextMaxLayer = Math.max(0, (REALMS[r + 1]?.layers || 1) - 1);
  const stages = defs.map((d, stIdx) => {
    const sect = d.tier === 1 ? null : rng.pick(sectPool);
    const estAge = isLegacyTier
      ? legacyEstAge(r + 1, rng, d.tier * 35)
      : Math.max(28, 30 + (r + 1) * 52 + d.tier * 16 + rng.int(-4, 8));
    const gender = deterministicGender(s.seed, `upset_${r}`, stIdx);
    return {
      rivalId: nextRivalId(s, `u${r}_t${d.tier}`),
      tier: d.tier,
      name: pickUniqueName(rng, used, `守关${d.tier}`, gender),
      gender,
      title: d.label,
      realm: r + 1,
      layer: Math.min(nextMaxLayer, d.tier - 1),
      age: estAge,
      bornYear: yrNow - estAge,
      sectName: isLegacyTier ? (sect ? `${sect.name}·旧代遗老` : '上古遗老') : (sect ? sect.name : '散修名宿'),
      style: sect ? styleForSect(sect.id, rng) : rng.pick(SIGNATURE_STYLES),
      boast: d.boast,
      enemyId: d.enemyId,
      targetRealm: r + 1,
      scaleMult: d.scaleMult,
      isAncientLegacy: isLegacyTier,
      cleared: prevCleared.has(d.tier),
    };
  });
  s.ladderUpset[r] = { realm: r, nextRealmName, stages, isLegacyTier, crowned: Boolean(s.ladderUpset[r]?.crowned), v: 3 };
  return s.ladderUpset[r];
}

/** 确保当前境界的「神兵试剑榜」已生成（按真实人口规模设卡位，兵器与温养岁月按境界分档）。 */
export function ensureWeaponBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderWeapon = s.ladderWeapon || {};
  const scaleMeta = realmBoardScale(r);
  const existing = s.ladderWeapon[r];
  if (
    existing
    && existing.boardCapacity === scaleMeta.capacity
    && existing.v === 3
    && Array.isArray(existing.rivals)
  ) {
    refreshSameRealmLinkedRivals(game, existing, 'weapon');
    return existing;
  }
  const prevCrowned = Boolean(existing?.crowned);
  const prevClaimed = Array.isArray(existing?.claimedRanks) ? [...existing.claimedRanks] : [];
  const sortedSeatsAsc = [...scaleMeta.seats].sort((a, b) => a - b);
  let prevRank = scaleMeta.capacity + 1;
  if (existing?.playerRank && existing.playerRank <= scaleMeta.capacity) {
    prevRank = sortedSeatsAsc.includes(existing.playerRank)
      ? existing.playerRank
      : (sortedSeatsAsc.find((rk) => rk >= existing.playerRank) || (scaleMeta.capacity + 1));
  }
  const rng = game.rng;
  const sectPool = boardSectPool(r);
  const wpnPool = WEAPONS_BY_TIER[r <= 1 ? 0 : r <= 4 ? 1 : 2];
  const nurtureSpan = r <= 1 ? '数十载' : r <= 4 ? '数百年' : '千余载';
  const used = collectUsedWorldNames(s);
  const usedWeapons = new Set();
  const yrW = yearOf(s);
  const worldCapW = realmCapByLingqi(lingqiAt(yrW));
  const isLegacyW = r > worldCapW;
  const rivals = [];
  for (const [seatIdx, rank] of scaleMeta.seats.entries()) {
    const spec = prodigySubRealmSpec(r, rank);
    const sect = rng.pick(sectPool);
    let wpn = rng.pick(wpnPool);
    for (let k = 0; k < 12 && usedWeapons.has(wpn); k++) wpn = rng.pick(wpnPool);
    usedWeapons.add(wpn);
    const estAge = isLegacyW
      ? legacyEstAge(r, rng)
      : Math.max(20, Math.round(24 + r * 44 + (spec.layer || 0) * 4 + rng.int(-3, 6)));
    const gender = deterministicGender(s.seed, `weapon_${r}`, seatIdx);
    rivals.push({
      rivalId: nextRivalId(s, `w${r}`),
      rank,
      name: pickUniqueName(rng, used, `器修${rank}`, gender),
      gender,
      sectId: sect.id,
      sectName: isLegacyW ? `${sect.name}·旧代遗老` : sect.name,
      realm: r,
      age: estAge,
      bornYear: yrW - estAge,
      isAncientLegacy: isLegacyW,
      subRealmLabel: spec.label,
      pedigree: isLegacyW ? `旧纪元遗老·${spec.pedigree}` : spec.pedigree,
      layer: spec.layer,
      weapon: wpn,
      style: `${wpn}器道`,
      boast: `「我以${spec.label}修为温养这口「${wpn}」${nurtureSpan}，且看你的法宝经不经得住一磕！」`,
      enemyId: spec.enemyId,
      scaleMult: Number((spec.scaleMult * 1.02).toFixed(2)),
      defeated: false,
      bypassed: false,
    });
  }
  rivals.sort((a, b) => a.rank - b.rank);
  s.ladderWeapon[r] = {
    realm: r,
    boardCapacity: scaleMeta.capacity,
    popLabel: scaleMeta.popLabel,
    playerRank: scaleMeta.capacity + 1,
    crowned: prevCrowned,
    claimedRanks: prevClaimed,
    v: 3,
    rivals,
  };
  if (prevRank <= scaleMeta.capacity) {
    applyBoardRankShift(s.ladderWeapon[r], prevRank, scaleMeta.capacity);
  }
  return s.ladderWeapon[r];
}

/** 确保当前境界的 5 名「五域通缉黑榜」恶修已生成（按境界过滤出没地、罪状、小境界危级与赏丹）。 */
export function ensureBountyBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderBounty = s.ladderBounty || {};
  if (s.ladderBounty[r] && s.ladderBounty[r].v === 2 && Array.isArray(s.ladderBounty[r].targets) && s.ladderBounty[r].targets.length === 5) {
    return s.ladderBounty[r];
  }
  const rng = game.rng;
  const used = collectUsedWorldNames(s);
  const usedEp = new Set();
  const bountyEnemies = r >= 9
    ? ['celestial_warden', 'primordial_sword_immortal', 'void_mofa_warden', 'celestial_warden', 'primordial_sword_immortal']
    : ['rogue', 'blade_rogue', 'crimson_sword', 'blood_elder', 'jindan_elder'];
  const bountyMults = r === 0 ? [1.08, 1.30, 1.52, 1.72, 1.94] : [1.08, 1.24, 1.44, 1.65, 1.88];
  const bountyLayers = r === 0
    ? [2, 4, 6, 7, 8]
    : r === 8
      ? [0, 0, 1, 1, 2]
      : r === 12
        ? [0, 0, 0, 0, 0]
        : [0, 1, 2, 2, 3];
  const crimeTier = r <= 1 ? 0 : r <= 4 ? 1 : 2;
  const crimes = OUTLAW_CRIMES_BY_TIER[crimeTier];
  const eligibleRegions = REGIONS.filter((rg) => (rg.minRealm || 0) <= r);
  const regPool = eligibleRegions.length ? eligibleRegions : [REGIONS[0]];
  const prevSlain = new Set((s.ladderBounty[r]?.targets || []).filter((t) => t.slain).map((t) => t.idx));

  const targets = [];
  for (let i = 0; i < 5; i++) {
    let ep = rng.pick(OUTLAW_EPITHETS);
    for (let k = 0; k < 12 && usedEp.has(ep); k++) ep = rng.pick(OUTLAW_EPITHETS);
    usedEp.add(ep);
    const region = rng.pick(regPool);
    const subTier = r === 12 ? '大罗极境' : null;
    targets.push({
      idx: i,
      epithet: ep,
      name: pickUniqueName(rng, used, `凶徒${i + 1}`),
      regionName: region?.name || '青石镇',
      crime: crimes[i % crimes.length],
      layer: bountyLayers[i],
      subRealmLabel: formatSubRealm(r, bountyLayers[i], subTier),
      enemyId: bountyEnemies[i],
      scaleMult: bountyMults[i],
      slain: prevSlain.has(i),
    });
  }
  s.ladderBounty[r] = { realm: r, v: 2, targets };
  return s.ladderBounty[r];
}

function bountyBonusItem(realm, idx) {
  if (realm === 0) return idx >= 3 ? 'juling_dan' : (idx >= 1 ? 'peiyuan_dan' : 'liaoshang_dan');
  if (realm === 1) return idx >= 3 ? 'pozhang_dan' : 'juling_dan';
  if (realm <= 3) return idx >= 3 ? 'dahuan_dan' : 'pozhang_dan';
  if (realm <= 5) return idx >= 3 ? 'faze_canpian' : 'yuanying_dan';
  if (realm >= 9) return idx >= 3 ? 'yuwaixinghe' : 'dujie_shengdan';
  return idx >= 3 ? 'xukong_jing' : 'faze_canpian';
}

export function ensureMultiverseBoard(game) {
  const s = game.state;
  if (!s.multiverseBoard || typeof s.multiverseBoard !== 'object') {
    s.multiverseBoard = { bestRank: 13, defeated: [] };
  }
  const mb = s.multiverseBoard;
  if (!Array.isArray(mb.defeated)) mb.defeated = [];
  if (typeof mb.bestRank !== 'number') mb.bestRank = 13;
  return mb;
}

function boardSwitchChoices(currentBoard, youthAlert = false) {
  return BOARD_TABS.filter((t) => t.id !== currentBoard).map((t) => ({
    id: `tab_${t.id}`,
    label: t.id === 'youth' && youthAlert ? `切换 · ${t.name}【榜位告急！】` : `切换 · ${t.name}`,
    hint: t.id === 'bounty'
      ? '高危生死悬赏 · 斩恶修领官府重赏'
      : t.id === 'youth'
        ? '五域同龄金字塔争锋 · 实时突破换代与高压抢位！'
        : t.id === 'upset'
          ? '跨大境挑战高一境守关名宿'
          : t.id === 'weapon'
            ? '以本命法宝/佩兵问剑本境兵器谱'
            : t.id === 'multiverse'
              ? '诸天十二尊理论数值上限绝世妖孽总榜（极难！）'
              : '查看本境金字塔排位、踢榜或守榜',
    action: 'openTianji',
    params: { board: t.id },
    effect: t.id === 'youth' && youthAlert ? 'primary' : '',
  }));
}

/** 注意：buildLadderNode 是纯视图构建函数，严禁在此修改 overtakenAlert 或推进 tickYouthBoard！ */
export function buildLadderNode(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const board = s.scene?.board || 'prodigy';
  const cdLeft = Math.max(0, (s.ladderCdUntil || 0) - c.age);
  const youthCdLeft = Math.max(0, (s.youthCdUntil || 0) - c.age);
  const defendCdLeft = Math.max(0, (s.ladderDefendCdUntil || 0) - c.age);
  const bountyCdLeft = Math.max(0, (s.bountyCdUntil || 0) - c.age);
  const rumorLines = (s.rumors || []).slice(0, 3).map((rm) => `· ${rm}`);
  const pm = REALMS[r]?.powerMult || 1;
  const choices = [];
  let title = '';
  let body = '';

  const youthAlert = Boolean(s.youthBoard?.overtakenAlert);

  if (board === 'prodigy') {
    const lad = ensureLadder(game);
    const scaleMeta = realmBoardScale(r);
    const cap = lad.boardCapacity || scaleMeta.capacity;
    const myLayer = c.layer || 0;

    const rosterLines = mergeBoardRoster(
      lad.rivals,
      lad.playerRank,
      cap,
      (rk) => `第 ${rk} 名：【你 · ${c.name}】（${realmLabel(c)} · 当前坐镇）`,
      (rv) => {
        const rankPad = `第 ${rv.rank} 名`;
        const pedTag = rv.pedigree ? ` · ${rv.pedigree}` : '';
        const peakTag = rv.prevPeakRank ? `原第 ${rv.prevPeakRank} 名，` : '';
        if (rv.defeated) return `${rankPad}：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}）— ${peakTag}已被你击败`;
        if (rv.bypassed) return `${rankPad}：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}）— 已被你越位甩在身后`;
        return `${rankPad}：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}${pedTag} · 擅${rv.style}）`;
      },
    );

    const unbeatenAsc = lad.rivals
      .filter((rv) => !rv.defeated && !rv.bypassed && rv.rank < lad.playerRank)
      .sort((a, b) => b.rank - a.rank);
    const pickTargets = pickHighlightTargets(unbeatenAsc);

    for (const rv of pickTargets) {
      const isJump = rv !== unbeatenAsc[0];
      const layerGap = (rv.layer || 0) - myLayer;
      const tierWeight = Math.max(1, lad.rivals.length - lad.rivals.findIndex((x) => x.rank === rv.rank));
      const prize = prodigyPrizeStones(tierWeight, pm);
      const pressureTag = layerGap > 0
        ? `【越层硬撼】对方${rv.subRealmLabel}（高你 ${layerGap} 小阶）`
        : `${rv.subRealmLabel}${rv.pedigree ? `·${rv.pedigree}` : ''}`;
      choices.push({
        id: `ladder_ch_${rv.rank}`,
        label: `${isJump ? '越位直挑' : '下战书踢榜'} · 第 ${rv.rank} 名「${rv.name}」（${rv.subRealmLabel}）`,
        hint: cdLeft > 0
          ? `刚打完一场，还需 ${cdLeft} 月再下战书`
          : `三月 · ${pressureTag}${isJump ? ' · 胜则空降上位并领跨阶嘉奖' : ''} · 彩头 ${prize.toLocaleString()} 石`,
        action: 'ladderChallenge',
        params: { board: 'prodigy', rank: rv.rank },
        disabled: cdLeft > 0,
        reason: `还需 ${cdLeft} 月`,
        effect: rv === pickTargets[0] ? 'primary' : '',
      });
    }
    if (lad.playerRank === 1) {
      const defendLeft = Math.max(0, 3 - (lad.defendWins || 0));
      choices.push({
        id: 'ladder_defend',
        label: defendLeft > 0
          ? `应战守榜 · 迎战本境绝顶踢馆者（本境余 ${defendLeft} 次有赏）`
          : `你已稳坐「${lad.boardName}」第一人`,
        hint: defendLeft <= 0
          ? (r >= REALMS.length - 1 ? '万古绝巅再无敌手，可切往骨龄榜、试剑榜或黑榜' : '本境群雄皆已折服，破入下一大境后开启新榜')
          : defendCdLeft > 0
            ? `刚打退踢馆者，还需 ${defendCdLeft} 月才有新挑战者递帖`
            : '三月 · 迎战本境绝顶踢馆妖孽，胜则卫冕拿重赏，败或逃则榜首易主！',
        action: 'ladderDefend',
        disabled: defendLeft <= 0 || defendCdLeft > 0,
        reason: defendLeft <= 0 ? '群雄已折服' : `还需 ${defendCdLeft} 月`,
        effect: defendLeft > 0 && defendCdLeft === 0 ? 'primary' : '',
      });
    }
    // v9.2：与交手过/敬重的榜单天骄惺惺相惜「结交为友」，收入活人道友名录一起长岁修行！
    const friendCand = lad.rivals.find((rv) => rv.defeated && !rv.isNemesis && !resolveFriendForRival(s, rv))
      || lad.rivals.find((rv) => !rv.isNemesis && !resolveFriendForRival(s, rv));
    if (friendCand) {
      choices.push({
        id: `befriend_prodigy_${friendCand.rank}`,
        label: `结交为友 · 第 ${friendCand.rank} 名「${friendCand.name}」`,
        hint: `一月 · 互留传讯玉简，收入「故人」长期演算年岁与修为（${friendCand.sectName} · ${friendCand.subRealmLabel}）`,
        action: 'befriendRival',
        params: { board: 'prodigy', rank: friendCand.rank, name: friendCand.name, rivalId: friendCand.rivalId },
      });
    }
    if (r >= REALMS.length - 1) {
      choices.unshift({
        id: 'daluo_goto_multiverse',
        label: '前往「诸天万界天骄榜」迎战跨界十二尊',
        hint: '五域当世唯你一尊大罗，同世已无散修天骄可堪一战；请引动诸天星碑跨界争锋！',
        action: 'openTianji',
        params: { board: 'multiverse' },
        effect: 'primary',
      });
    }
    const nextTarget = pickTargets[0] || null;
    const headRankText = lad.playerRank <= cap
      ? `当前名次：【${lad.boardName} · 第 ${lad.playerRank} 名 / 录 ${cap} 席】${lad.playerRank === 1 ? '（本境第一人）' : ''}`
      : `当前名次：未入前 ${cap} 席（${scaleMeta.popLabel}中，估位${estimateUnrankedStanding(c, scaleMeta)}）`;
    const tierRuleDesc = r >= 12
      ? '五域当世唯你一尊大罗，无同世散修并列，唯可迎战岁月长河道影或转战诸天万界榜'
      : r >= 9
        ? '诸仙按仙道造诣分高下'
        : cap >= 36
          ? '前十清一色本境大圆满，以灵根、绝学与根基分高低'
          : cap >= 12
            ? '前五清一色本境大圆满，以法则与神通分高下'
            : '榜上诸尊皆为本境巅峰老怪，寸步必争';
    const taunt = nextTarget
      ? `\n\n【第 ${nextTarget.rank} 名 · ${nextTarget.name}（${nextTarget.subRealmLabel}${nextTarget.pedigree ? `·${nextTarget.pedigree}` : ''}）】${nextTarget.boast}`
      : r >= 12
        ? '\n\n五域当世唯你一尊大罗，同世再无散修敌手；欲寻旗鼓相当之战，请切往「诸天万界天骄榜」迎战跨界十二尊！'
        : '\n\n五域茶肆与隐世道场皆传你稳坐本境第一，仍有无数强手暗中磨剑欲踩你上位。';
    const repNote = lad.replacedNote ? `\n${lad.replacedNote}` : '';
    const worldCapNow = realmCapByLingqi(lingqiAt(yearOf(s)));
    const scopeNote = r > worldCapNow
      ? `（当世灵气未开${REALMS[r].name}，此古谱所录皆为上一灵盛纪元存世的「旧纪元遗老」；你以当代之身逆天入列，震动隐世诸老！）`
      : r >= 4
        ? '（元婴以上为隐世古谱密录，寻常凡尘无从得知）'
        : '';
    title = `${lad.boardName}（录 ${cap} 席）`;
    body = `榜单体量：${scaleMeta.popLabel}角逐 ${cap} 席（${tierRuleDesc}）${scopeNote}\n${headRankText}${repNote}\n当前修为：${realmLabel(c)} · 战力：攻 ${game.playerAtk().toLocaleString()} / 术 ${game.playerSpellAtk().toLocaleString()} / 防 ${game.playerDef().toLocaleString()}\n\n【${lad.boardName} · 关键卡位名录】\n${rosterLines.join('\n')}${taunt}\n\n【近期五域风闻】\n${rumorLines.join('\n') || '· 近期风平浪静。'}`;
  } else if (board === 'youth') {
    const { yb, bracket, cur, ageYears } = ensureYouthBoard(game);
    const cap = cur.boardCapacity || bracket.capacity;
    const alertLine = yb.overtakenAlert ? `\n\n${yb.overtakenAlert}` : '';

    const myScore = cumulativeSubLayer(c.realm, c.layer);
    const yearsLeft = bracket.maxAge < 999999 ? Math.max(0, bracket.maxAge - ageYears) : null;
    const topRv = cur.rivals[0] || null;
    const topScore = topRv ? cumulativeSubLayer(topRv.realm, topRv.layer) : 0;

    let pressureDiag;
    if (cur.playerRank === 1) {
      const ageAdv = topRv ? Math.max(0, (topRv.age || ageYears) - ageYears) : 0;
      const agePhrase = bracket.id === 'b99999' ? `以 ${ageYears} 岁之龄` : `年仅 ${ageYears} 岁便`;
      pressureDiag = `【压尽一世天骄】你${agePhrase}在${bracket.popLabel}中杀穿前 ${cap} 强、登顶《${bracket.name}》第 1！${ageAdv > 0 ? `比原榜首年轻 ${ageAdv} 岁，` : ''}但无数同代妖孽正拼命冲关，原地踏步就会被挤下神坛！`;
    } else if (cur.playerRank <= cap) {
      pressureDiag = `【惨烈角逐】你 ${ageYears} 岁（${realmLabel(c)}）暂列《${bracket.name}》第 ${cur.playerRank} / ${cap} 名！${yearsLeft != null ? `距超龄封碑余 ${yearsLeft} 年，` : ''}前排皆是绝世妖孽，身后强敌正虎视眈眈！`;
    } else if (topRv && myScore < topScore - 4) {
      pressureDiag = `【窒息压迫 · 警讯】${bracket.popLabel}同台角逐 ${cap} 席！你如今 ${ageYears} 岁（${realmLabel(c)}，估位${estimateYouthUnrankedStanding(c, bracket)}），而榜首「${topRv.name}」${bracket.id === 'b99999' ? `${topRv.age} 岁` : `仅 ${topRv.age} 岁`}已【${topRv.subRealmLabel}】！${yearsLeft != null ? `距超龄封碑仅剩 ${yearsLeft} 年，` : ''}再不拼命破境，连前 ${cap} 强的门都摸不到！`;
    } else {
      pressureDiag = `【叩关入榜】你如今 ${ageYears} 岁（${realmLabel(c)}，${estimateYouthUnrankedStanding(c, bracket)}）。${yearsLeft != null ? `距超龄封碑余 ${yearsLeft} 年，` : ''}挑落守门天骄即可跻身《${bracket.name}》！`;
    }

    const rosterLines = mergeBoardRoster(
      cur.rivals,
      cur.playerRank,
      cap,
      (rk) => `第 ${rk} 名：【你 · ${c.name}】（${ageYears}岁 · ${realmLabel(c)} · 当前坐镇）`,
      (rv) => {
        const gap = (rv.realm || 0) - r;
        const dangerTag = gap > 0 ? ` · 高你${gap}大境` : ((rv.layer || 0) > (c.layer || 0) ? ` · 高${rv.layer - (c.layer || 0)}小阶` : '');
        const tagStr = rv.tag ? ` · ${rv.tag}` : '';
        const peakTag = rv.prevPeakRank ? `原第 ${rv.prevPeakRank} 名，` : '';
        const stateTag = rv.defeated ? ` — ${peakTag}曾败于你手` : (rv.bypassed ? ' — 已被你越位甩开' : '');
        return `第 ${rv.rank} 名：${rv.name}（${rv.age}岁 · ${rv.subRealmLabel}${tagStr} · ${rv.sectName}${dangerTag}）${stateTag}`;
      },
    );

    const unbeatenAsc = cur.rivals
      .filter((rv) => rv.rank < cur.playerRank && !rv.defeated && !rv.bypassed)
      .sort((a, b) => b.rank - a.rank);
    const pickTargets = pickHighlightTargets(unbeatenAsc);

    for (const rv of pickTargets) {
      const isJump = rv !== unbeatenAsc[0];
      const gap = (rv.realm || 0) - r;
      const ageYounger = ageYears < rv.age;
      const warn = gap > 0
        ? `【越 ${gap} 大境硬撼！极险】对方实打实为${rv.subRealmLabel}`
        : ((rv.layer || 0) > (c.layer || 0) ? `【越层硬撼】对方为${rv.subRealmLabel}` : `对方 ${rv.age} 岁 · ${rv.subRealmLabel}`);
      const bonusTag = ageYounger ? ' · 以幼伐长额外重赏' : '';
      choices.push({
        id: `youth_ch_${rv.rank}`,
        label: `${isJump ? '越位死磕' : '递帖争锋'} · 第 ${rv.rank} 名「${rv.name}」（${rv.age}岁·${rv.subRealmLabel}）`,
        hint: youthCdLeft > 0
          ? `刚争锋过一场，还需 ${youthCdLeft} 月再战骨龄榜`
          : `二月 · ${warn}${bonusTag}${rv.rank === 1 ? ` · 登顶赐「${bracket.crownTitle}」` : ''}`,
        action: 'ladderChallenge',
        params: { board: 'youth', rank: rv.rank },
        disabled: youthCdLeft > 0,
        reason: `还需 ${youthCdLeft} 月`,
        effect: rv === pickTargets[0] ? 'primary' : '',
      });
    }
    const youthFriendCand = cur.rivals.find((rv) => rv.defeated && !resolveFriendForRival(s, rv))
      || cur.rivals.find((rv) => !rv.isAncientLegacy && !resolveFriendForRival(s, rv));
    if (youthFriendCand) {
      choices.push({
        id: `befriend_youth_${youthFriendCand.rank}`,
        label: `结交同代天骄 · 「${youthFriendCand.name}」（${youthFriendCand.age}岁）`,
        hint: `一月 · 互留玉简收入「故人」一起长岁修行、助破、探秘（${youthFriendCand.sectName} · ${youthFriendCand.subRealmLabel}）`,
        action: 'befriendRival',
        params: { board: 'youth', rank: youthFriendCand.rank, name: youthFriendCand.name, rivalId: youthFriendCand.rivalId },
      });
    }

    const archiveLines = Object.values(yb.archive || {}).map((ar) => (
      ar.crowned
        ? `· ${ar.name}（≤${ar.maxAge}岁）：登顶第 1 · 永镌称号「${ar.crownTitle}」`
        : ar.bestRank <= (ar.capacity || 100)
          ? `· ${ar.name}（≤${ar.maxAge}岁）：最高第 ${ar.bestRank} 名${ar.bestAge ? `（${ar.bestAge}岁）` : ''}`
          : `· ${ar.name}（≤${ar.maxAge}岁）：未曾挤入前 ${ar.capacity || 100} 强`
    ));

    const nextRival = pickTargets[0] || null;
    title = `${bracket.name} · 骨龄榜（${bracket.maxAge < 999999 ? `≤${bracket.maxAge}岁` : '万古共争'} · 录 ${cap} 席）`;
    body = `${bracket.desc}\n\n${pressureDiag}${alertLine}\n\n【${bracket.name} · 关键席位（真实骨龄 · 境界绝不缩水 · 随岁月突破抢位）】\n${rosterLines.join('\n')}${nextRival ? `\n\n【第 ${nextRival.rank} 名 · ${nextRival.name}（${nextRival.age}岁）】${nextRival.boast}` : '\n\n你已压服当代全部绝世妖孽！'}${archiveLines.length ? `\n\n【历代骨龄封碑录】\n${archiveLines.join('\n')}` : ''}`;
  } else if (board === 'upset') {
    const up = ensureUpsetBoard(game);
    title = `五域逆伐越阶榜 · ${REALMS[r].name}境`;
    if (up.maxed) {
      body = `你已证得【大罗】极境，立于五域岁月绝巅，世间再无高你一境的守关之人。\n\n可前往「诸天万界天骄榜」挑战十二尊理论极限妖孽，或于「大罗万古碑」「万古神话榜」「神兵试剑榜」继续试锋。`;
    } else {
      const stageLines = up.stages.map((st) => (
        st.cleared
          ? `第 ${st.tier} 关：${st.name}（${st.title} · ${st.sectName}）— 【已逆伐】`
          : `第 ${st.tier} 关：${st.name}（${st.title} · ${st.sectName} · 擅${st.style}）`
      ));
      for (const st of up.stages) {
        if (st.cleared) continue;
        const prize = Math.round((200 + st.tier * 140) * Math.pow(pm, 0.62));
        choices.push({
          id: `upset_ch_${st.tier}`,
          label: `逆伐第 ${st.tier} 关 · 挑${st.title}「${st.name}」`,
          hint: cdLeft > 0
            ? `刚打完一场，还需 ${cdLeft} 月`
            : `三月 · 对方实打实为【${up.nextRealmName}】境（受境界压制，极难！非致死但败会重伤） · 彩头 ${prize.toLocaleString()} 石`,
          action: 'ladderChallenge',
          params: { board: 'upset', tier: st.tier },
          disabled: cdLeft > 0,
          reason: `还需 ${cdLeft} 月`,
          effect: st.tier === up.stages.find((x) => !x.cleared)?.tier ? 'primary' : '',
        });
      }
      const nextSt = up.stages.find((x) => !x.cleared);
      body = `以【${REALMS[r].name}】之身硬撼【${up.nextRealmName}】守关名宿——绝不缩水，实吃跨大境威压。打通本境三关，即赐一次性绝世称号「${UPSET_TITLES[r] || '逆伐天下'}」！\n\n【本境越阶三关】\n${stageLines.join('\n')}\n\n${nextSt ? `【${nextSt.name}】${nextSt.boast}` : '本境三关已全数逆伐，五域皆惊！'}`;
    }
  } else if (board === 'weapon') {
    const wb = ensureWeaponBoard(game);
    const scaleMeta = realmBoardScale(r);
    const cap = wb.boardCapacity || scaleMeta.capacity;
    const ready = hasWeaponReady(c);
    const matId = WEAPON_MATS[Math.min(WEAPON_MATS.length - 1, r)];
    const matName = ITEM_BY_ID[matId]?.name || '灵材';
    const rosterLines = mergeBoardRoster(
      wb.rivals,
      wb.playerRank,
      cap,
      (rk) => `器榜第 ${rk}：【你 · ${c.name}】${ready ? `（${realmLabel(c)} · 持${playerWeaponLabel(c)}）` : '（暂未佩兵）'}`,
      (rv) => {
        const peakTag = rv.prevPeakRank ? `原第 ${rv.prevPeakRank} 名，` : '';
        if (rv.defeated) return `器榜第 ${rv.rank}：${rv.name}（${rv.subRealmLabel} · 持「${rv.weapon}」）— ${peakTag}已折锋认负`;
        if (rv.bypassed) return `器榜第 ${rv.rank}：${rv.name}（${rv.subRealmLabel} · 持「${rv.weapon}」）— 已被你越位压下`;
        return `器榜第 ${rv.rank}：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}${rv.pedigree ? `·${rv.pedigree}` : ''} · 持「${rv.weapon}」）`;
      },
    );
    const unbeatenAsc = wb.rivals
      .filter((rv) => !rv.defeated && !rv.bypassed && rv.rank < wb.playerRank)
      .sort((a, b) => b.rank - a.rank);
    const pickTargets = pickHighlightTargets(unbeatenAsc);
    for (const rv of pickTargets) {
      const isJump = rv !== unbeatenAsc[0];
      choices.push({
        id: `weapon_ch_${rv.rank}`,
        label: `${isJump ? '越位问剑' : '递帖试剑'} · 器榜第 ${rv.rank}「${rv.name}」（${rv.subRealmLabel}）`,
        hint: !ready
          ? '请先在洞府祭炼本命法宝或备妥攻击法器'
          : cdLeft > 0
            ? `还需 ${cdLeft} 月再试剑`
            : `三月 · 胜赠祭炼珍材「${matName}」与灵石${rv.rank === 1 ? `，登顶赐称号「${WEAPON_CROWN_TITLES[r] || '器榜魁首'}」` : ''}`,
        action: 'ladderChallenge',
        params: { board: 'weapon', rank: rv.rank },
        disabled: !ready || cdLeft > 0,
        reason: !ready ? '尚无本命法宝或佩兵' : `还需 ${cdLeft} 月`,
        effect: ready && rv === pickTargets[0] ? 'primary' : '',
      });
    }
    const weaponTierNote = r >= 12 ? '大罗道兵镇压古今' : r >= 9 ? '诸仙神兵各显仙道绝威' : cap >= 36 ? '前十清一色本境大圆满器修' : '榜上皆为本境绝顶器修';
    title = `五域兵器谱 · 神兵试剑榜（${REALMS[r].name}境 · 录 ${cap} 席）`;
    body = `当前佩兵：${playerWeaponLabel(c)}\n当前器榜排位：${wb.playerRank <= cap ? `第 ${wb.playerRank} / ${cap} 名` : `未入前 ${cap} 席`}\n\n【本境器榜关键席位（${weaponTierNote}）】\n${rosterLines.join('\n')}\n\n${pickTargets.length ? `【器榜第 ${pickTargets[0].rank} · ${pickTargets[0].name}（${pickTargets[0].subRealmLabel}）】${pickTargets[0].boast}` : '你已压服本境全部神兵名家，锋芒独绝！'}`;
  } else if (board === 'multiverse') {
    const mb = ensureMultiverseBoard(game);
    const canChallengeMV = r >= 8;
    const mvLines = [...MULTIVERSE_PRODIGIES].reverse().map((p) => {
      const won = mb.defeated.includes(p.rank);
      const ceil = computeTheoreticalCeiling(p.realm, p.layer, p.ceilingRatio);
      return `第 ${p.rank} 尊：${p.name}（${p.world} · ${p.realmTitle} · 理论战力 ${ceil.powerIndex.toLocaleString()}）${won ? ' — 【已击败】' : ''}`;
    });
    const nextMv = MULTIVERSE_PRODIGIES.find((p) => !mb.defeated.includes(p.rank));
    if (nextMv) {
      const gaps = diagnoseMultiverseGap(c, nextMv);
      choices.push({
        id: `mv_ch_${nextMv.rank}`,
        label: `神念挑战 · 诸天第 ${nextMv.rank} 尊「${nextMv.name}」（${nextMv.realmTitle}）`,
        hint: !canChallengeMV
          ? '需踏入渡劫境方可引动诸天星碑神念投影'
          : cdLeft > 0
            ? `刚交锋过一场，还需 ${cdLeft} 月`
            : `半年 · 理论数值上限级怪物（非致死，可反复钻研配装）${gaps.length ? ` · 差距：${gaps.join(' / ')}` : ''}`,
        action: 'ladderChallenge',
        params: { board: 'multiverse', rank: nextMv.rank },
        disabled: !canChallengeMV || cdLeft > 0,
        reason: !canChallengeMV ? '需渡劫境' : `还需 ${cdLeft} 月`,
        effect: canChallengeMV && cdLeft === 0 ? 'primary' : '',
      });
    }
    title = '诸天万界天骄榜（理论上限十二尊）';
    body = `此碑映照诸天万界、亿万纪元间将养成推至【理论数值上限】的十二尊绝世怪物——全境绝巅道果、十阶仙兵、满槽仙功与多道法则圆满俱全！\n\n你的诸天排位：${mb.bestRank <= 12 ? `【诸天第 ${mb.bestRank} 尊】` : '尚未上榜（需正面击败至少一尊）'}${!canChallengeMV ? '\n（当前境界尚低，可提前瞻仰诸天十二尊履历；踏入渡劫境即可引动跨界神念交锋）' : ''}\n\n【诸天十二尊名录】\n${mvLines.join('\n')}${nextMv ? `\n\n【第 ${nextMv.rank} 尊 · ${nextMv.name}】${nextMv.boast}` : '\n\n你已横压诸天十二尊，登临万界第一！'}`;
  } else {
    // board === 'bounty'
    const bb = ensureBountyBoard(game);
    const evilPc = SECT_BY_ID[c.sectId]?.align === '邪';
    const targetLines = bb.targets.map((tg, i) => (
      tg.slain
        ? `${i + 1}. 【已伏诛】${tg.epithet}·${tg.name}（${tg.subRealmLabel} · 原窜扰${tg.regionName}）`
        : `${i + 1}. 【悬赏·${tg.subRealmLabel}】${tg.epithet}·${tg.name}（出没${tg.regionName} · ${tg.crime}）`
    ));
    const alive = bb.targets.filter((t) => !t.slain);
    for (const tg of alive) {
      const rewardStones = Math.round((140 + tg.idx * 80) * Math.pow(pm, 0.62));
      const gap = (tg.layer || 0) - (c.layer || 0);
      const dangerHint = gap >= 3
        ? `【极危！高你 ${gap} 小阶】`
        : gap >= 1
          ? `【高你 ${gap} 小阶】`
          : '【同阶恶修】';
      choices.push({
        id: `bounty_ch_${tg.idx}`,
        label: `揭榜追凶 · 斩「${tg.epithet}·${tg.name}」（${tg.subRealmLabel}）`,
        hint: bountyCdLeft > 0
          ? `刚清剿一名凶徒，还需 ${bountyCdLeft} 月再揭新榜`
          : `二月 · 【生死斗法·败会陨落】${dangerHint} · 赏银 ${rewardStones.toLocaleString()} 石 + 高额声望${c.sectId ? ' + 贡献' : ''}`,
        action: 'ladderChallenge',
        params: { board: 'bounty', idx: tg.idx },
        disabled: bountyCdLeft > 0,
        reason: `还需 ${bountyCdLeft} 月`,
        effect: tg === alive[0] ? 'primary' : '',
      });
    }
    const issuer = r >= 5 ? '五域诸大宗与隐世道场联名悬赏' : '州府与各大门户联名悬赏';
    title = `五域通缉黑榜 · 生死悬赏（${REALMS[r].name}境）`;
    body = `${evilPc ? `${issuer}的这帮惹祸精——管他正邪，杀完拿赏格才叫实在。` : `${issuer}的本境凶徒，个个心狠手辣。揭榜即是真生死搏杀，非擂台点到为止，请务必对照自身小境界量力而行！`}\n\n【本境黑榜五凶】\n${targetLines.join('\n')}\n\n${alive.length ? `尚余 ${alive.length}/5 名凶徒在逃。` : '本境通缉黑榜已清剿一空，五域记你大功！'}`;
  }

  choices.push(...boardSwitchChoices(board, youthAlert));
  choices.push({ id: 'back_city', label: '离开榜单', hint: '回市集坊间', action: 'openCity' });

  const ladderView = buildStructuredLadderView(game, {
    board, title, cdLeft, youthCdLeft, defendCdLeft, bountyCdLeft, youthAlert, rumorLines,
  });

  return {
    id: 'tianji',
    title,
    text: body,
    choices,
    subhub: true,
    ladderView,
  };
}

/**
 * v9.4 榜单一体化面板数据：直接嵌入主文本框渲染（顶部 Tab + 排位名录 + 逐行挑战/结交/拜访 + 人物实时成长）。
 * 凡是玩家已结交的榜上天骄，均直接同步 liveNpcSnapshot 的真实年岁、境界与修行进境！
 */
function buildStructuredLadderView(game, ctx) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const yr = yearOf(s);
  const pm = REALMS[r]?.powerMult || 1;
  const playerAge = Math.max(16, Math.floor((c.age || 192) / 12));
  const { board, cdLeft, youthCdLeft, defendCdLeft, bountyCdLeft, youthAlert, rumorLines } = ctx;

  // 按唯一 rivalId / friendId 优先联动已结交好友的真实年龄、境界与进境（纯只读快照，不污染存档状态）
  const friendOverlay = (rv) => {
    const fid = resolveFriendForRival(s, rv);
    if (!fid) return null;
    const snap = liveNpcSnapshot(s, fid, { persist: false });
    if (!snap) return null;
    return {
      friendId: fid,
      age: snap.age,
      realm: snap.realm,
      realmStr: snap.realmStr,
      bondLabel: snap.bondLabel,
      expPct: snap.expPct,
      activity: snap.activity,
      deceased: snap.deceased,
      stuck: snap.stuck,
    };
  };
  const activeDynCount = Object.values(s.dynamicFriends || {}).filter((f) => !s.npcStates?.[f.id]?.deceased).length;
  const dynFull = activeDynCount >= 8;
  const befriendHintText = dynFull
    ? '榜单活人道友已满 8 位（精力有限，暂无法再结交更多）'
    : '一月 · 互留玉简收入「故人」，持续演算年岁与修为成长';
  const liveAgeOf = (rv, fallbackRealm = r) => {
    if (rv.bornYear != null) return Math.max(16, yr - rv.bornYear);
    if (rv.age != null) return rv.age;
    return rv.isAncientLegacy ? legacyEstAge(fallbackRealm, null) : Math.max(20, 24 + fallbackRealm * 42 + (rv.layer || 0) * 4);
  };

  const bbForBadge = ensureBountyBoard(game);
  const bountyAlive = (bbForBadge.targets || []).filter((t) => !t.slain).length;

  const tabs = BOARD_TABS.map((t) => ({
    id: t.id,
    label: t.short,
    active: t.id === board,
    badge: t.id === 'youth' && youthAlert
      ? '告急'
      : t.id === 'bounty' && bountyAlive > 0
        ? String(bountyAlive)
        : null,
    badgeDanger: t.id === 'youth' && youthAlert,
  }));

  const summary = {
    title: ctx.title,
    subtitle: '',
    myRankText: '',
    powerText: `攻 ${game.playerAtk().toLocaleString()} · 术 ${game.playerSpellAtk().toLocaleString()} · 防 ${game.playerDef().toLocaleString()}`,
    friendSlotText: (board === 'bounty' || board === 'multiverse') ? '' : `榜单道友 ${activeDynCount}/8`,
    scopeNote: '',
    alertText: '',
    defendAction: null,
  };
  const rows = [];
  let quote = '';
  let archive = [];

  if (board === 'prodigy') {
    const lad = ensureLadder(game);
    const scaleMeta = realmBoardScale(r);
    const cap = lad.boardCapacity || scaleMeta.capacity;
    const worldCapNow = realmCapByLingqi(lingqiAt(yr));
    summary.subtitle = `${scaleMeta.popLabel}角逐 ${cap} 席`;
    summary.myRankText = lad.playerRank <= cap
      ? `第 ${lad.playerRank} / ${cap} 名${lad.playerRank === 1 ? ' · 本境魁首' : ''}`
      : `未入前 ${cap} 席（估位${estimateUnrankedStanding(c, scaleMeta)}）`;
    if (r > worldCapNow) {
      summary.scopeNote = `旧纪元隐世古谱：当世灵气未开${REALMS[r].name}，榜上皆为上古遗老，你竟逆天入列！`;
    } else if (lad.replacedNote) {
      summary.scopeNote = lad.replacedNote;
    }
    if (lad.playerRank === 1) {
      const defendLeft = Math.max(0, 3 - (lad.defendWins || 0));
      summary.defendAction = {
        label: defendLeft <= 0 ? '已稳坐第一' : defendCdLeft > 0 ? `守榜冷却(${defendCdLeft}月)` : `应战守榜（余 ${defendLeft} 次）`,
        hint: defendLeft <= 0 ? '本境群雄已服' : defendCdLeft > 0 ? `还需 ${defendCdLeft} 月` : '迎战本境绝顶踢馆者',
        disabled: defendLeft <= 0 || defendCdLeft > 0,
      };
    }

    const unbeatenAsc = lad.rivals.filter((rv) => !rv.defeated && !rv.bypassed && rv.rank < lad.playerRank && !friendOverlay(rv)?.deceased).sort((a, b) => b.rank - a.rank);
    const firstUnbeaten = unbeatenAsc[0] || null;
    if (firstUnbeaten) quote = `【第 ${firstUnbeaten.rank} 名 · ${firstUnbeaten.name}】${firstUnbeaten.boast}`;

    let insertedPlayer = false;
    const makePlayerRow = (rk) => ({
      key: 'player',
      rankLabel: `第 ${rk} 名`,
      rankNum: rk,
      isPlayer: true,
      name: c.name,
      ageText: `${playerAge}岁`,
      realmStr: realmLabel(c),
      sectName: game.currentSectName(),
      tag: rk === 1 ? '本境第一人' : '当前坐镇',
      extraLine: summary.powerText,
      statusBadge: '你',
    });

    for (const rv of lad.rivals) {
      if (!insertedPlayer && lad.playerRank <= cap && lad.playerRank < rv.rank) {
        rows.push(makePlayerRow(lad.playerRank));
        insertedPlayer = true;
      }
      if (lad.playerRank === rv.rank) {
        rows.push(makePlayerRow(lad.playerRank));
        insertedPlayer = true;
        continue;
      }
      const fo = friendOverlay(rv);
      const canCh = !rv.defeated && !rv.bypassed && rv.rank < lad.playerRank && !fo?.deceased;
      const isJump = canCh && firstUnbeaten && rv.rank < firstUnbeaten.rank;
      const tierWeight = Math.max(1, lad.rivals.length - lad.rivals.findIndex((x) => x.rank === rv.rank));
      const prize = prodigyPrizeStones(tierWeight, pm);
      const grewRecent = rv.lastBreakYear != null && yr - rv.lastBreakYear <= 10;
      rows.push({
        key: `p_${rv.rank}_${rv.rivalId || rv.name}`,
        rankLabel: `第 ${rv.rank} 名`,
        rankNum: rv.rank,
        isPlayer: false,
        name: rv.name,
        ageText: fo ? (fo.deceased ? '已故' : `${fo.age}岁`) : `${liveAgeOf(rv, r)}岁`,
        realmStr: fo ? fo.realmStr : rv.subRealmLabel,
        sectName: rv.sectName,
        tag: rv.isAncientLegacy ? '旧纪元遗老' : grewRecent ? '近期破境' : (rv.pedigree || ''),
        extraLine: fo
          ? `${fo.bondLabel} · ${fo.activity}`
          : `擅${rv.style}${canCh ? ` · 彩头 ${prize.toLocaleString()} 石` : ''}`,
        statusBadge: rv.defeated ? '已击败' : rv.bypassed ? '已越位' : (fo ? (fo.deceased ? '故人已逝' : fo.bondLabel) : null),
        isLegacy: Boolean(rv.isAncientLegacy),
        isNemesis: Boolean(rv.isNemesis),
        isFriend: Boolean(fo),
        friendId: fo?.friendId || null,
        friendDeceased: Boolean(fo?.deceased),
        friendExpPct: fo && !fo.deceased && (fo.realm ?? 0) < REALMS.length - 1 ? fo.expPct : null,
        canChallenge: canCh,
        challengeLabel: cdLeft > 0 ? `冷却(${cdLeft}月)` : (isJump ? '越位挑' : '挑战'),
        challengeDisabled: cdLeft > 0,
        challengeHint: cdLeft > 0 ? `冷却余 ${cdLeft} 月` : `三月 · 彩头 ${prize.toLocaleString()} 石`,
        challengeParams: { board: 'prodigy', rank: rv.rank, rivalId: rv.rivalId },
        canBefriend: !rv.isNemesis && !fo,
        befriendDisabled: dynFull,
        befriendHint: befriendHintText,
        befriendParams: { board: 'prodigy', rank: rv.rank, name: rv.name, rivalId: rv.rivalId },
      });
    }
    if (!insertedPlayer && lad.playerRank <= cap) rows.push(makePlayerRow(lad.playerRank));
  } else if (board === 'youth') {
    const { yb, bracket, cur, ageYears } = ensureYouthBoard(game);
    const cap = cur.boardCapacity || bracket.capacity;
    const yearsLeft = bracket.maxAge < 999999 ? Math.max(0, bracket.maxAge - ageYears) : null;
    summary.subtitle = `${bracket.popLabel} · 录 ${cap} 席${yearsLeft != null ? ` · 距超龄封碑余 ${yearsLeft} 年` : ''}`;
    summary.myRankText = cur.playerRank <= cap
      ? `第 ${cur.playerRank} / ${cap} 名${cur.playerRank === 1 ? ` · ${bracket.crownTitle}` : ''}`
      : `未入前 ${cap} 席（${estimateYouthUnrankedStanding(c, bracket)}）`;
    if (yb.overtakenAlert) summary.alertText = yb.overtakenAlert;

    const unbeatenAsc = cur.rivals.filter((rv) => rv.rank < cur.playerRank && !rv.defeated && !rv.bypassed && !friendOverlay(rv)?.deceased).sort((a, b) => b.rank - a.rank);
    const firstUnbeaten = unbeatenAsc[0] || null;
    if (firstUnbeaten) quote = `【第 ${firstUnbeaten.rank} 名 · ${firstUnbeaten.name}（${firstUnbeaten.age}岁）】${firstUnbeaten.boast}`;

    let insertedPlayer = false;
    const makePlayerRow = (rk) => ({
      key: 'player',
      rankLabel: `第 ${rk} 名`,
      rankNum: rk,
      isPlayer: true,
      name: c.name,
      ageText: `${ageYears}岁`,
      realmStr: realmLabel(c),
      sectName: game.currentSectName(),
      tag: rk === 1 ? bracket.crownTitle : '当前坐镇',
      extraLine: summary.powerText,
      statusBadge: '你',
    });

    for (const rv of cur.rivals) {
      if (!insertedPlayer && cur.playerRank <= cap && cur.playerRank < rv.rank) {
        rows.push(makePlayerRow(cur.playerRank));
        insertedPlayer = true;
      }
      if (cur.playerRank === rv.rank) {
        rows.push(makePlayerRow(cur.playerRank));
        insertedPlayer = true;
        continue;
      }
      const fo = friendOverlay(rv);
      const canCh = rv.rank < cur.playerRank && !rv.defeated && !rv.bypassed && !fo?.deceased;
      const isJump = canCh && firstUnbeaten && rv.rank < firstUnbeaten.rank;
      const effRealm = fo && !fo.deceased ? fo.realm : (rv.realm || 0);
      const gap = effRealm - r;
      const grewRecent = rv.lastBreakYear != null && yr - rv.lastBreakYear <= 10;
      rows.push({
        key: `y_${rv.rank}_${rv.rivalId || rv.name}`,
        rankLabel: `第 ${rv.rank} 名`,
        rankNum: rv.rank,
        isPlayer: false,
        name: rv.name,
        ageText: fo ? (fo.deceased ? '已故' : `${fo.age}岁`) : `${rv.age}岁`,
        realmStr: fo ? fo.realmStr : rv.subRealmLabel,
        sectName: rv.sectName,
        tag: rv.isAncientLegacy ? '旧纪元遗老' : grewRecent ? '近期破境!' : (rv.tag || ''),
        extraLine: fo
          ? `${fo.bondLabel} · ${fo.activity}`
          : `${gap > 0 ? `高你 ${gap} 大境 · ` : ''}擅${rv.style}${ageYears < rv.age ? ' · 以幼伐长重赏' : ''}`,
        statusBadge: rv.defeated ? '曾败于你' : rv.bypassed ? '已越位' : (fo ? (fo.deceased ? '故人已逝' : fo.bondLabel) : null),
        isLegacy: Boolean(rv.isAncientLegacy),
        isFriend: Boolean(fo),
        friendId: fo?.friendId || null,
        friendDeceased: Boolean(fo?.deceased),
        friendExpPct: fo && !fo.deceased && (fo.realm ?? 0) < REALMS.length - 1 ? fo.expPct : null,
        canChallenge: canCh,
        challengeLabel: youthCdLeft > 0 ? `冷却(${youthCdLeft}月)` : (isJump ? '越位死磕' : '争锋'),
        challengeDisabled: youthCdLeft > 0,
        challengeDanger: gap > 0,
        challengeHint: youthCdLeft > 0 ? `冷却余 ${youthCdLeft} 月` : (gap > 0 ? `二月 · 越 ${gap} 大境极险` : '二月 · 骨龄榜争锋'),
        challengeParams: { board: 'youth', rank: rv.rank, rivalId: rv.rivalId },
        canBefriend: !fo,
        befriendDisabled: dynFull,
        befriendHint: befriendHintText,
        befriendParams: { board: 'youth', rank: rv.rank, name: rv.name, rivalId: rv.rivalId },
      });
    }
    if (!insertedPlayer && cur.playerRank <= cap) rows.push(makePlayerRow(cur.playerRank));

    archive = Object.values(yb.archive || {}).map((ar) => (
      ar.crowned
        ? `${ar.name}（≤${ar.maxAge}岁）：登顶第 1 · 称号「${ar.crownTitle}」`
        : ar.bestRank <= (ar.capacity || 100)
          ? `${ar.name}（≤${ar.maxAge}岁）：最高第 ${ar.bestRank} 名${ar.bestAge ? `（${ar.bestAge}岁）` : ''}`
          : `${ar.name}（≤${ar.maxAge}岁）：未入前 ${ar.capacity || 100} 强`
    ));
  } else if (board === 'upset') {
    const up = ensureUpsetBoard(game);
    if (up.maxed) {
      summary.subtitle = '已证大罗极境，世间再无高你一境的守关之人（可转战「诸天榜」挑战理论上限十二尊）';
      summary.myRankText = '大罗极境';
    } else {
      const clearedCnt = up.stages.filter((x) => x.cleared).length;
      summary.subtitle = `以【${REALMS[r].name}】硬撼【${up.nextRealmName}】三关 · 通关赐「${UPSET_TITLES[r] || '逆伐天下'}」`;
      summary.myRankText = `已逆伐 ${clearedCnt} / 3 关`;
      if (up.isLegacyTier) {
        summary.scopeNote = `旧纪元遗老守关：当世灵气尚不足以自然诞生${up.nextRealmName}，三关守关者皆为上古遗老！`;
      }
      const nextSt = up.stages.find((x) => !x.cleared && !friendOverlay(x)?.deceased);
      if (nextSt) quote = `【${nextSt.name}】${nextSt.boast}`;
      for (const st of up.stages) {
        const fo = friendOverlay(st);
        const prize = Math.round((200 + st.tier * 140) * Math.pow(pm, 0.62));
        rows.push({
          key: `u_${st.tier}_${st.rivalId || st.name}`,
          rankLabel: `第 ${st.tier} 关`,
          rankNum: st.tier,
          isPlayer: false,
          name: st.name,
          ageText: fo ? (fo.deceased ? '已故' : `${fo.age}岁`) : `${liveAgeOf(st, st.targetRealm)}岁`,
          realmStr: fo ? fo.realmStr : st.title,
          sectName: st.sectName,
          tag: st.isAncientLegacy ? '旧纪元遗老' : `${up.nextRealmName}守关`,
          extraLine: fo ? `${fo.bondLabel} · ${fo.activity}` : `擅${st.style} · 实吃跨大境威压 · 彩头 ${prize.toLocaleString()} 石`,
          statusBadge: st.cleared ? '已逆伐' : (fo ? (fo.deceased ? '故人已逝' : fo.bondLabel) : null),
          isLegacy: Boolean(st.isAncientLegacy),
          isFriend: Boolean(fo),
          friendId: fo?.friendId || null,
          friendDeceased: Boolean(fo?.deceased),
          friendExpPct: fo && !fo.deceased && (fo.realm ?? 0) < REALMS.length - 1 ? fo.expPct : null,
          canChallenge: !st.cleared && !fo?.deceased,
          challengeLabel: cdLeft > 0 ? `冷却(${cdLeft}月)` : '逆伐',
          challengeDisabled: cdLeft > 0,
          challengeDanger: true,
          challengeHint: cdLeft > 0 ? `冷却余 ${cdLeft} 月` : `三月 · 越境死磕，彩头 ${prize.toLocaleString()} 石`,
          challengeParams: { board: 'upset', tier: st.tier, rivalId: st.rivalId },
          canBefriend: !fo,
          befriendDisabled: dynFull,
          befriendHint: befriendHintText,
          befriendParams: { board: 'upset', tier: st.tier, name: st.name, rivalId: st.rivalId },
        });
      }
    }
  } else if (board === 'weapon') {
    const wb = ensureWeaponBoard(game);
    const scaleMeta = realmBoardScale(r);
    const cap = wb.boardCapacity || scaleMeta.capacity;
    const ready = hasWeaponReady(c);
    const matName = ITEM_BY_ID[WEAPON_MATS[Math.min(WEAPON_MATS.length - 1, r)]]?.name || '灵材';
    summary.subtitle = `当前佩兵：${playerWeaponLabel(c)} · 胜赠「${matName}」与灵石`;
    summary.myRankText = wb.playerRank <= cap ? `器榜第 ${wb.playerRank} / ${cap} 名` : `未入前 ${cap} 席`;
    if (wb.replacedNote) summary.scopeNote = wb.replacedNote;
    if (!ready) summary.alertText = '尚未祭炼本命法宝或装备攻击法器，无法递帖试剑（先到洞府祭炼或市集购兵）。';

    const unbeatenAsc = wb.rivals.filter((rv) => !rv.defeated && !rv.bypassed && rv.rank < wb.playerRank && !friendOverlay(rv)?.deceased).sort((a, b) => b.rank - a.rank);
    const firstUnbeaten = unbeatenAsc[0] || null;
    if (firstUnbeaten) quote = `【器榜第 ${firstUnbeaten.rank} · ${firstUnbeaten.name}】${firstUnbeaten.boast}`;

    let insertedPlayer = false;
    const makePlayerRow = (rk) => ({
      key: 'player',
      rankLabel: `器榜第 ${rk}`,
      rankNum: rk,
      isPlayer: true,
      name: c.name,
      ageText: `${playerAge}岁`,
      realmStr: realmLabel(c),
      sectName: game.currentSectName(),
      tag: `持${playerWeaponLabel(c)}`,
      extraLine: summary.powerText,
      statusBadge: '你',
    });

    for (const rv of wb.rivals) {
      if (!insertedPlayer && wb.playerRank <= cap && wb.playerRank < rv.rank) {
        rows.push(makePlayerRow(wb.playerRank));
        insertedPlayer = true;
      }
      if (wb.playerRank === rv.rank) {
        rows.push(makePlayerRow(wb.playerRank));
        insertedPlayer = true;
        continue;
      }
      const fo = friendOverlay(rv);
      const canCh = !rv.defeated && !rv.bypassed && rv.rank < wb.playerRank && !fo?.deceased;
      const isJump = canCh && firstUnbeaten && rv.rank < firstUnbeaten.rank;
      rows.push({
        key: `w_${rv.rank}_${rv.rivalId || rv.name}`,
        rankLabel: `器榜第 ${rv.rank}`,
        rankNum: rv.rank,
        isPlayer: false,
        name: rv.name,
        ageText: fo ? (fo.deceased ? '已故' : `${fo.age}岁`) : `${liveAgeOf(rv, r)}岁`,
        realmStr: fo ? fo.realmStr : rv.subRealmLabel,
        sectName: rv.sectName,
        tag: `持「${rv.weapon}」`,
        extraLine: fo ? `${fo.bondLabel} · ${fo.activity}` : `${rv.pedigree || '本境器修'} · 胜赠「${matName}」`,
        statusBadge: rv.defeated ? '已折锋' : rv.bypassed ? '已越位' : (fo ? (fo.deceased ? '故人已逝' : fo.bondLabel) : null),
        isLegacy: Boolean(rv.isAncientLegacy),
        isFriend: Boolean(fo),
        friendId: fo?.friendId || null,
        friendDeceased: Boolean(fo?.deceased),
        friendExpPct: fo && !fo.deceased && (fo.realm ?? 0) < REALMS.length - 1 ? fo.expPct : null,
        canChallenge: canCh,
        challengeLabel: !ready ? '需佩兵' : cdLeft > 0 ? `冷却(${cdLeft}月)` : (isJump ? '越位问剑' : '试剑'),
        challengeDisabled: !ready || cdLeft > 0,
        challengeHint: !ready ? '需先祭炼本命法宝或备佩兵' : cdLeft > 0 ? `冷却余 ${cdLeft} 月` : `三月 · 胜赠${matName}`,
        challengeParams: { board: 'weapon', rank: rv.rank, rivalId: rv.rivalId },
        canBefriend: !fo,
        befriendDisabled: dynFull,
        befriendHint: befriendHintText,
        befriendParams: { board: 'weapon', rank: rv.rank, name: rv.name, rivalId: rv.rivalId },
      });
    }
    if (!insertedPlayer && wb.playerRank <= cap) rows.push(makePlayerRow(wb.playerRank));
  } else if (board === 'multiverse') {
    const mb = ensureMultiverseBoard(game);
    const canChallengeMV = r >= 8;
    summary.subtitle = '诸天万界亿万纪元理论数值上限十二尊 · 跨界神念交锋（非致死 · 极难！）';
    summary.myRankText = mb.bestRank <= 12
      ? `诸天第 ${mb.bestRank} 尊${mb.bestRank === 1 ? ' · 万界绝巅' : ''}`
      : '未登诸天榜（共录 12 尊）';
    if (!canChallengeMV) {
      summary.scopeNote = '当前境界尚浅，仅可仰望诸天星碑；踏入「渡劫境」后可引动跨界神念投影挑战！';
    } else {
      summary.scopeNote = '此榜皆为理论满配数值怪物：需极品道果、高阶仙兵、圆满法则与战术防反/领域/仙符方有一线胜机！';
    }
    const nextMv = MULTIVERSE_PRODIGIES.find((p) => !mb.defeated.includes(p.rank));
    if (nextMv && (mb.bestRank || 13) > 1) quote = `【诸天第 ${nextMv.rank} 尊 · ${nextMv.name}（${nextMv.world}）】${nextMv.boast}`;
    // 从第 1 尊排到第 12 尊展示，一览众山小
    for (const p of [...MULTIVERSE_PRODIGIES].reverse()) {
      const won = mb.defeated.includes(p.rank);
      const ceil = computeTheoreticalCeiling(p.realm, p.layer, p.ceilingRatio);
      const gaps = diagnoseMultiverseGap(c, p);
      rows.push({
        key: `mv_${p.rank}_${p.id}`,
        rankLabel: `诸天第 ${p.rank}`,
        rankNum: p.rank,
        isPlayer: false,
        name: p.name,
        ageText: p.world,
        realmStr: p.realmTitle,
        sectName: p.weapon,
        tag: `理论战力 ${ceil.powerIndex.toLocaleString()}`,
        extraLine: `${p.buildSummary}${!won && gaps.length ? ` · 差距：${gaps[0]}` : ''}`,
        statusBadge: won ? '已击败' : `上限 ${Math.round(p.ceilingRatio * 100)}%`,
        isLegacy: true,
        canChallenge: true,
        challengeLabel: !canChallengeMV ? '需渡劫' : cdLeft > 0 ? `冷却(${cdLeft}月)` : (won ? '再战' : '神念挑战'),
        challengeDisabled: !canChallengeMV || cdLeft > 0,
        challengeDanger: !won,
        challengeHint: !canChallengeMV
          ? '踏入渡劫境后方可跨界神念交锋'
          : cdLeft > 0
            ? `冷却余 ${cdLeft} 月`
            : won
              ? '半年 · 与已败之诸天尊者神念切磋（非致死 · 获少量灵石与感悟，不再重复发放军功与仙珍）'
              : `半年 · 理论上限极难斗法（非致死 · 首胜赠军功 +${p.rewardMerit}、灵石与仙珍）`,
        challengeParams: { board: 'multiverse', rank: p.rank },
        canBefriend: false,
      });
    }
  } else {
    const bb = ensureBountyBoard(game);
    const alive = bb.targets.filter((t) => !t.slain);
    summary.subtitle = '生死悬赏 · 败即身死道消，量力而行！';
    summary.myRankText = `在逃凶徒 ${alive.length} / 5 名`;
    for (const tg of bb.targets) {
      const rewardStones = Math.round((140 + tg.idx * 80) * Math.pow(pm, 0.62));
      const gap = (tg.layer || 0) - (c.layer || 0);
      rows.push({
        key: `b_${tg.idx}_${tg.name}`,
        rankLabel: `通缉 ${tg.idx + 1}`,
        rankNum: tg.idx + 1,
        isPlayer: false,
        name: `${tg.epithet}·${tg.name}`,
        ageText: tg.regionName,
        realmStr: tg.subRealmLabel,
        sectName: '五域黑榜恶修',
        tag: gap >= 3 ? `高你 ${gap} 阶·极危` : gap >= 1 ? `高你 ${gap} 阶` : '同阶恶修',
        extraLine: `${tg.crime}（赏银 ${rewardStones.toLocaleString()} 石）`,
        statusBadge: tg.slain ? '已伏诛' : '生死悬赏',
        isBounty: true,
        canChallenge: !tg.slain,
        challengeLabel: bountyCdLeft > 0 ? `冷却(${bountyCdLeft}月)` : '揭榜追凶',
        challengeDisabled: bountyCdLeft > 0,
        challengeDanger: true,
        challengeHint: bountyCdLeft > 0 ? `冷却余 ${bountyCdLeft} 月` : `二月 · 生死斗法，赏 ${rewardStones.toLocaleString()} 石`,
        challengeParams: { board: 'bounty', idx: tg.idx },
        canBefriend: false,
      });
    }
  }

  return {
    board,
    tabs,
    summary,
    rows,
    quote,
    archive,
    rumors: rumorLines,
  };
}

export function startLadderChallenge(game, params = {}) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const board = params.board || 'prodigy';
  const pm = REALMS[r]?.powerMult || 1;

  // ==================== 1. 同境天骄榜（金字塔卡位 · 前排大圆满） ====================
  if (board === 'prodigy') {
    const rank = Number(params.rank);
    const lad = ensureLadder(game);
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const target = lad.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < lad.playerRank);
    if (!target) return { error: '该榜位已拿下或已越过' };
    const linkedFid = resolveFriendForRival(s, target);
    if (linkedFid && liveNpcSnapshot(s, linkedFid, { persist: false })?.deceased) {
      return { error: `故人「${target.name}」已逝，无法再战` };
    }

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const unbeatenBelow = lad.rivals.filter((x) => !x.defeated && !x.bypassed && x.rank < lad.playerRank && x.rank > target.rank);
    const isJump = unbeatenBelow.length > 0;
    const layerGap = (target.layer || 0) - (c.layer || 0);
    const isSubUpset = r === 0 ? layerGap >= 2 : layerGap >= 1;
    const tierWeight = Math.max(1, lad.rivals.length - lad.rivals.findIndex((x) => x.rank === target.rank));
    const alreadyClaimed = (lad.claimedRanks || []).includes(target.rank);
    const baseStones = prodigyPrizeStones(tierWeight, pm);
    // 越位直挑甩开低位时按跳过的卡位数补发 35% 跨阶嘉奖，既不吃亏又防反复刷第 1 名
    const skipBonus = alreadyClaimed ? 0 : Math.round(baseStones * 0.35 * unbeatenBelow.length);
    const prizeStones = alreadyClaimed ? Math.round(baseStones * 0.25) : baseStones + skipBonus;
    const prizeRep = (alreadyClaimed ? 25 : 42 + tierWeight * 18 + r * 12) + (isJump ? 35 + unbeatenBelow.length * 15 : 0) + (isSubUpset ? 30 : 0);
    const prizeExp = r >= REALMS.length - 1 ? 0 : Math.round(monthlyExp(s) * (alreadyClaimed ? 0.6 : (1.3 + tierWeight * 0.18)));
    const isCrown = target.rank === 1;
    const firstCrown = isCrown && !lad.crowned;
    const crownTitle = CROWN_TITLES[Math.min(CROWN_TITLES.length - 1, r)];
    const targetDesc = target.isNemesis
      ? `你的平生宿敌，已修至【${target.subRealmLabel}】，擅使${target.style}。${target.boast}`
      : `${target.sectName}出身的【${target.subRealmLabel}${target.pedigree ? `·${target.pedigree}` : ''}】天骄，擅使${target.style}。${target.boast}`;

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: r,
      scaleMult: Math.max(target.scaleMult || 1, prodigySubRealmSpec(r, target.rank).scaleMult), // v9.13 老存档里的旧倍率按新表补上
      realmLabel: target.subRealmLabel,
      isDemon: false,
      nonLethal: true,
      displayName: `${lad.boardName}第${target.rank}·${target.name}`,
      desc: targetDesc,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'prodigy' },
      win: {
        text: isCrown
          ? (firstCrown
            ? `最后一击尘埃落定！【${target.subRealmLabel}】魁首「${target.name}」踉跄倒退三步，手中兵刃脱手落地。${isSubUpset ? `你竟以${realmLabel(c)}之身硬生生越层掀翻了${target.subRealmLabel}极境榜首！` : (isJump ? '你竟直接越位挑落绝顶榜首，一步登天！' : '')}满场观战修士沉默两息，旋即爆出冲天喝彩——从今日起，【${lad.boardName}】第一人的位置，刻上了「${c.name}」的名字！`
            : `你一鼓作气击退【${target.subRealmLabel}】「${target.name}」，当众夺回【${lad.boardName}】第一宝座！满场喝彩雷动，失而复得的榜首更显威严！`)
          : `你硬生生破开【${target.subRealmLabel}】「${target.name}」的${target.style}，当众将其逼出青石擂台！${isSubUpset ? `以${realmLabel(c)}跨小阶逆伐${target.subRealmLabel}，满座哗然！` : (isJump ? '越位空降高位并得跨阶嘉奖，满座哗然！' : '')}坊间录事提笔划去旧名，将「${c.name}」写上【${lad.boardName} · 第 ${target.rank} 名】！`,
        ladderWin: { board: 'prodigy', realm: r, rank: target.rank, targetName: target.name, subRealmLabel: target.subRealmLabel, boardName: lad.boardName, isCrown, firstCrown, crownTitle, isJump, isSubUpset },
        effects: {
          stones: prizeStones + (firstCrown ? Math.round(baseStones * 0.8) : 0),
          reputation: prizeRep + (firstCrown ? 120 : 0),
          ...(prizeExp > 0 ? { exp: prizeExp } : {}),
          attrs: firstCrown ? { 道心: 2 } : {},
          ...(firstCrown ? { title: crownTitle } : {}),
          counter: { faceslap_wins: 1 },
        },
        returnTo: 'tianji',
        returnMeta: { board: 'prodigy' },
        fx: 'breakthrough',
        log: isCrown ? `登顶${lad.boardName}第一，力压${target.subRealmLabel}「${target.name}」` : `踢榜击败${lad.boardName}第${target.rank}「${target.name}」（${target.subRealmLabel}）`,
      },
      lose: {
        text: `「${target.name}」不愧【${target.subRealmLabel}${target.pedigree ? `·${target.pedigree}` : ''}】强手，厚重真元配一招${target.style}直接将你震下擂台。对方收招冷笑：「你才${realmLabel(c)}，就敢来碰五域第 ${target.rank} 名的霉头？回去把境界磨扎实再来罢！」`,
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.22)), ...(r < REALMS.length - 1 ? { exp: Math.round(monthlyExp(s) * 0.85) } : {}), injury: 1 },
        returnTo: 'tianji',
        returnMeta: { board: 'prodigy' },
      },
    }, {
      lines: [...lines, `【${isJump ? '越位直挑' : '公开踢榜'}】你以${realmLabel(c)}向${lad.boardName}第 ${target.rank}「${target.name}」（${target.subRealmLabel}）递出战书！`],
    });
  }

  // ==================== 2. 五域骨龄天骄榜（金字塔骨龄争锋 · 绝不缩水） ====================
  if (board === 'youth') {
    if ((s.youthCdUntil || 0) > c.age) return { error: `刚争锋过一场，还需 ${s.youthCdUntil - c.age} 月` };
    const { bracket, cur } = ensureYouthBoard(game);
    const rank = Number(params.rank);
    const target = cur.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < cur.playerRank);
    if (!target) return { error: '该骨龄榜席位已拿下或已越过' };
    const linkedYouthFid = resolveFriendForRival(s, target);
    if (linkedYouthFid) {
      const fSnap = liveNpcSnapshot(s, linkedYouthFid, { persist: false });
      if (fSnap?.deceased) return { error: `故人「${target.name}」已逝，无法再战` };
      if (fSnap) {
        target.realm = Math.max(0, fSnap.realm);
        target.layer = Math.max(0, fSnap.layer);
        target.age = fSnap.age;
        target.subRealmLabel = fSnap.realmStr;
        target.scaleMult = youthScaleMult(target.realm, target.layer, target.rank);
      }
    }

    const lines = advanceMonths(s, 2, game.rng);
    // 按开战前报名的骨龄算本届（即使 50 岁 11 月开打跨入 51 岁也记 50 岁决战！）
    const ageYears = Math.min(bracket.maxAge, Math.max(16, Math.floor(((c.age || 192) - 2) / 12)));
    s.youthCdUntil = c.age + 4;
    const unbeatenBelow = cur.rivals.filter((x) => !x.defeated && !x.bypassed && x.rank < cur.playerRank && x.rank > target.rank);
    const isJump = unbeatenBelow.length > 0;
    const realmGap = (target.realm || 0) - r;
    const isRealmUpset = realmGap > 0;
    const isYounger = ageYears < target.age;
    const alreadyClaimed = (cur.claimedRanks || []).includes(target.rank);
    const isCrown = target.rank === 1;
    const firstCrown = isCrown && !cur.crowned;
    const tierWeight = Math.max(1, cur.rivals.length - cur.rivals.findIndex((x) => x.rank === target.rank));
    const targetPm = REALMS[target.realm || 0]?.powerMult || pm;
    const baseStones = Math.round((110 + tierWeight * 58) * Math.pow(targetPm, 0.62));
    const skipBonus = alreadyClaimed ? 0 : Math.round(baseStones * 0.3 * unbeatenBelow.length);
    const prizeStones = alreadyClaimed ? Math.round(baseStones * 0.25) : baseStones + skipBonus + (isRealmUpset ? Math.round(baseStones * 0.45) : 0);
    const prizeRep = (alreadyClaimed ? 35 : 70 + tierWeight * 25) + (isRealmUpset ? 90 : 0) + (isYounger ? 40 : 0);
    const prizeExp = r >= REALMS.length - 1 ? 0 : Math.round(monthlyExp(s) * (alreadyClaimed ? 0.7 : (1.6 + tierWeight * 0.22 + (isRealmUpset ? 0.9 : 0))));

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: target.realm,
      scaleMult: target.scaleMult,
      realmLabel: `${target.age}岁·${target.subRealmLabel}`,
      isDemon: false,
      nonLethal: true,
      displayName: `${bracket.name}第${target.rank}·${target.name}`,
      desc: `${target.sectName}${bracket.id === 'b99999' ? `${target.age} 岁` : `年仅 ${target.age} 岁`}的【${target.subRealmLabel}${target.tag ? `·${target.tag}` : ''}】绝世妖孽，擅使${target.style}。${target.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'youth' },
      win: {
        text: isCrown
          ? (firstCrown
            ? `震彻五域！你以 ${ageYears} 岁（${realmLabel(c)}）之身，在${bracket.popLabel}中杀穿群雄，正面将 ${target.age} 岁的【${target.subRealmLabel}】妖孽「${target.name}」挑落马下！${isRealmUpset ? '跨越整个大境斩落当代至尊，' : ''}${isYounger ? `更比对方年轻 ${target.age - ageYears} 岁，` : ''}满场老辈大能齐齐失色——《${bracket.name}》榜首易主，五域从此尊称你为【${bracket.crownTitle}】！`
            : `你以雷霆之势击溃抢位妖孽「${target.name}」（${target.age}岁·${target.subRealmLabel}），堂堂正正夺回《${bracket.name}》第一宝座！`)
          : `好一场同代恶战！你以 ${ageYears} 岁（${realmLabel(c)}）硬生生压垮了 ${target.age} 岁的【${target.subRealmLabel}】天骄「${target.name}」！${isRealmUpset ? '以弱胜强跨大境反杀，' : ''}${isYounger ? '以幼伐长更令四座骇然，' : ''}你的名字当场压上《${bracket.name}》第 ${target.rank} 席！`,
        ladderWin: {
          board: 'youth',
          bracketId: bracket.id,
          boardName: bracket.name,
          rank: target.rank,
          targetName: target.name,
          targetAge: target.age,
          targetSubRealm: target.subRealmLabel,
          playerAge: ageYears,
          isCrown,
          firstCrown,
          crownTitle: bracket.crownTitle,
          isJump,
          isRealmUpset,
          isYounger,
        },
        effects: {
          stones: prizeStones + (firstCrown ? Math.round(baseStones * 0.9) : 0),
          reputation: prizeRep + (firstCrown ? 170 : 0),
          ...(prizeExp > 0 ? { exp: prizeExp } : {}),
          ...(firstCrown ? { attrs: bracket.crownAttrs, title: bracket.crownTitle } : (isRealmUpset && !alreadyClaimed ? { lawExp: 32 } : {})),
          counter: { faceslap_wins: 1, ...(isRealmUpset ? { underdog_slaps: 1 } : {}) },
        },
        returnTo: 'tianji',
        returnMeta: { board: 'youth' },
        fx: 'breakthrough',
        log: isCrown
          ? `${ageYears}岁登顶《${bracket.name}》第一，斩落${target.age}岁「${target.name}」`
          : `${ageYears}岁杀入《${bracket.name}》第${target.rank}，力克「${target.name}」（${target.subRealmLabel}）`,
      },
      lose: {
        text: `窒息般的同代压迫！「${target.name}」（${target.age}岁·${target.subRealmLabel}）一招${target.style}直接破开你的防线将你轰飞。对方俯视着你冷笑：「${bracket.popLabel}里杀出来的位子，你这点修为也敢来碰？等你追上我的背影再说罢！」\n\n这股耻辱如烈火灼心，反倒逼出你几分拼命苦修的狠劲！`,
        effects: {
          hp: Math.max(10, Math.round(c.maxHp * 0.16)),
          ...(r < REALMS.length - 1 ? { exp: Math.round(monthlyExp(s) * 1.1) } : {}),
          injury: isRealmUpset ? 2 : 1,
        },
        returnTo: 'tianji',
        returnMeta: { board: 'youth' },
      },
    }, {
      lines: [...lines, `【骨龄争锋】你以 ${ageYears} 岁（${realmLabel(c)}）向《${bracket.name}》第 ${target.rank}「${target.name}」（${target.age}岁·${target.subRealmLabel}）递出战书，同代天骄齐聚观战！`],
    });
  }

  // ==================== 3. 逆伐越阶榜（真高一境守关） ====================
  if (board === 'upset') {
    if (r >= REALMS.length - 1) return { error: '已立于五域绝巅，无更高境界可越' };
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const up = ensureUpsetBoard(game);
    const tier = Number(params.tier);
    const st = up.stages.find((x) => x.tier === tier && !x.cleared);
    if (!st) return { error: '该越阶关卡已打通' };
    const linkedUpFid = resolveFriendForRival(s, st);
    if (linkedUpFid) {
      const fSnap = liveNpcSnapshot(s, linkedUpFid, { persist: false });
      if (fSnap?.deceased) return { error: `故人「${st.name}」已逝，无法再战` };
      if (fSnap && fSnap.realm >= 0) {
        st.realm = fSnap.realm;
        st.targetRealm = fSnap.realm;
        st.layer = Math.max(0, fSnap.layer);
        st.age = fSnap.age;
      }
    }

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const prizeStones = Math.round((200 + st.tier * 140) * Math.pow(pm, 0.62));
    const prizeRep = 90 + st.tier * 45 + r * 18;
    const prizeExp = Math.round(monthlyExp(s) * (2.0 + st.tier * 0.4));
    const willCrown = up.stages.filter((x) => !x.cleared).length === 1;
    const upsetTitle = UPSET_TITLES[Math.min(UPSET_TITLES.length - 1, r)];

    return game.startCombat({
      enemy: st.enemyId,
      matchRealm: st.targetRealm,
      scaleMult: st.scaleMult,
      realmLabel: st.title,
      isDemon: false,
      nonLethal: true,
      displayName: `${st.title}·${st.name}`,
      desc: `${st.sectName}出身的【${up.nextRealmName}】境守关名宿，擅使${st.style}。${st.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'upset' },
      win: {
        text: `难以置信！你硬生生扛住高一大境的真元压制，一招破开「${st.name}」的护体灵光，将其震退五步！满场死寂三息，旋即爆出骇然惊呼——「${c.name}」竟以【${REALMS[r].name}】之身正面逆伐了【${up.nextRealmName}】名宿！${willCrown ? `\n\n本境越阶三关全数打通，五域传颂你为「${upsetTitle}」！` : ''}`,
        ladderWin: { board: 'upset', realm: r, tier: st.tier, targetName: st.name, nextRealmName: up.nextRealmName, isCrown: willCrown, crownTitle: upsetTitle },
        effects: {
          stones: prizeStones + (willCrown ? Math.round(prizeStones * 0.7) : 0),
          reputation: prizeRep + (willCrown ? 140 : 0),
          exp: prizeExp,
          lawExp: 24 + st.tier * 12 + r * 6,
          attrs: willCrown ? { 道心: 3, 根骨: 1 } : {},
          ...(willCrown ? { title: upsetTitle } : {}),
          counter: { faceslap_wins: 1, underdog_slaps: 1 },
        },
        returnTo: 'tianji',
        returnMeta: { board: 'upset' },
        fx: 'breakthrough',
        log: `以${REALMS[r].name}之身逆伐${up.nextRealmName}名宿「${st.name}」`,
      },
      lose: {
        text: `高一大境的真元压制宛如山岳。「${st.name}」一掌震碎你的架势，收手叹道：「敢递越阶战书便已有几分胆气，只可惜境界鸿沟难填，且回去养伤再谋。」`,
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.15)), exp: Math.round(monthlyExp(s) * 1.0), injury: 2 },
        returnTo: 'tianji',
        returnMeta: { board: 'upset' },
      },
    }, {
      lines: [...lines, `【逆伐越阶】你以${REALMS[r].name}修为向${up.nextRealmName}境「${st.name}」递出越阶战书，四座皆惊！`],
    });
  }

  // ==================== 4. 神兵试剑榜（五域兵器谱 · 金字塔卡位） ====================
  if (board === 'weapon') {
    if (!hasWeaponReady(c)) return { error: '请先在洞府祭炼本命法宝或备妥攻击法器，再来试剑器榜' };
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const wb = ensureWeaponBoard(game);
    const rank = Number(params.rank);
    const target = wb.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < wb.playerRank);
    if (!target) return { error: '该器榜席位已拿下或已越过' };
    const linkedWpnFid = resolveFriendForRival(s, target);
    if (linkedWpnFid && liveNpcSnapshot(s, linkedWpnFid, { persist: false })?.deceased) {
      return { error: `故人「${target.name}」已逝，无法再战` };
    }

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const unbeatenBelow = wb.rivals.filter((x) => !x.defeated && !x.bypassed && x.rank < wb.playerRank && x.rank > target.rank);
    const isJump = unbeatenBelow.length > 0;
    const isCrown = target.rank === 1;
    const firstCrown = isCrown && !wb.crowned;
    const matId = WEAPON_MATS[Math.min(WEAPON_MATS.length - 1, r)];
    const matName = ITEM_BY_ID[matId]?.name || '灵材';
    const tierWeight = Math.max(1, wb.rivals.length - wb.rivals.findIndex((x) => x.rank === target.rank));
    const baseStones = Math.round((80 + tierWeight * 45) * Math.pow(pm, 0.62));
    const prizeStones = baseStones + Math.round(baseStones * 0.3 * unbeatenBelow.length);
    const prizeRep = 40 + tierWeight * 18 + r * 12 + unbeatenBelow.length * 12;
    const crownTitle = WEAPON_CROWN_TITLES[Math.min(WEAPON_CROWN_TITLES.length - 1, r)];
    // 越位跳级也补发额外一块祭炼灵材（最多 2 块），不让敢越位直挑的玩家亏掉灵材
    const matCount = isJump ? Math.min(2, 1 + Math.floor(unbeatenBelow.length / 2)) : 1;
    const matRewards = Array.from({ length: matCount }, () => matId);

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: r,
      scaleMult: Math.max(target.scaleMult || 1, prodigySubRealmSpec(r, target.rank).scaleMult),
      realmLabel: target.subRealmLabel,
      isDemon: false,
      nonLethal: true,
      displayName: `器榜第${target.rank}·${target.name}`,
      desc: `${target.sectName}器修名家（${target.subRealmLabel}${target.pedigree ? `·${target.pedigree}` : ''}），手执「${target.weapon}」。${target.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'weapon' },
      win: {
        text: `锵然金铁交鸣震彻擂台！你的${playerWeaponLabel(c)}硬生生压弯了「${target.name}」（${target.subRealmLabel}）的「${target.weapon}」，对方虎口震裂，抱拳叹服：「好锋芒，这器榜第 ${target.rank} 的位置归阁下了！」临别还依约奉上祭炼珍材「${matName}」×${matCount}。`,
        ladderWin: { board: 'weapon', realm: r, rank: target.rank, targetName: target.name, weapon: target.weapon, isCrown, firstCrown, crownTitle, isJump },
        effects: {
          stones: prizeStones,
          items: matRewards,
          reputation: prizeRep + (firstCrown ? 95 : 0),
          lawExp: 18 + tierWeight * 5,
          lawId: 'sword',
          ...(firstCrown ? { title: crownTitle } : {}),
          counter: { faceslap_wins: 1 },
        },
        returnTo: 'tianji',
        returnMeta: { board: 'weapon' },
        fx: 'breakthrough',
        log: isCrown ? `问剑登顶${REALMS[r].name}器榜第一，压服「${target.weapon}」` : `器榜试剑击败第${target.rank}「${target.name}」`,
      },
      lose: {
        text: `「${target.weapon}」借【${target.subRealmLabel}】真元催动势大力沉，震得你掌心发麻。你见锋芒稍逊一筹，收兵退下擂台——回去再把本命法宝与修为磨炼几分，来日再战。`,
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.25)), lawExp: 10, lawId: 'sword', injury: 1 },
        returnTo: 'tianji',
        returnMeta: { board: 'weapon' },
      },
    }, {
      lines: [...lines, `【问剑器榜】你携${playerWeaponLabel(c)}挑战器榜第 ${target.rank}「${target.name}」（${target.subRealmLabel} · 持「${target.weapon}」）！`],
    });
  }

  // ==================== 5. 五域通缉黑榜（真生死悬赏！） ====================
  if (board === 'bounty') {
    if ((s.bountyCdUntil || 0) > c.age) return { error: `刚清剿一名恶修，还需 ${s.bountyCdUntil - c.age} 月再揭新榜` };
    const bb = ensureBountyBoard(game);
    const idx = Number(params.idx);
    const tg = bb.targets.find((t) => t.idx === idx && !t.slain);
    if (!tg) return { error: '该通缉要犯已伏诛' };

    const lines = advanceMonths(s, 2, game.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { game.afterAction(); game.emit(); return {}; }
    s.bountyCdUntil = c.age + 3;
    const evilPc = SECT_BY_ID[c.sectId]?.align === '邪';
    const rewardStones = Math.round((140 + tg.idx * 80) * Math.pow(pm, 0.62));
    const rewardRep = 50 + tg.idx * 18 + r * 12;
    const rewardContrib = c.sectId ? 100 + tg.idx * 40 + r * 35 : 0;
    const bonusItem = bountyBonusItem(r, tg.idx);
    const officeText = r >= 5 ? '各大宗门议事堂' : '州府悬红司';

    return game.startCombat({
      enemy: tg.enemyId,
      matchRealm: r,
      scaleMult: tg.scaleMult,
      realmLabel: tg.subRealmLabel,
      isDemon: true,
      fleePenalty: 0.20,
      displayName: `黑榜凶徒·${tg.epithet}${tg.name}`,
      desc: `窜扰${tg.regionName}的通缉恶修（${tg.subRealmLabel} · ${tg.crime}），见你揭榜而来，二话不说便下死手！`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'bounty' },
      win: {
        text: evilPc
          ? `生死搏杀尘埃落定，「${tg.epithet}·${tg.name}」伏诛倒地！你顺手搜光对方家当，凭信物去${officeText}换了赏格——管他什么正邪规矩，黑吃黑领赏才叫痛快！`
          : `一番恶战，作恶多端的「${tg.epithet}·${tg.name}」终被你当场格杀！你持信物赴${officeText}销榜领赏，四方修士拍手称快，记你一笔实打实的功绩。`,
        ladderWin: { board: 'bounty', realm: r, idx: tg.idx, targetName: `${tg.epithet}·${tg.name}` },
        effects: {
          stones: rewardStones,
          reputation: rewardRep,
          ...(rewardContrib > 0 ? { contribution: rewardContrib } : {}),
          items: [bonusItem],
          karma: evilPc ? 0 : 12,
        },
        returnTo: 'tianji',
        returnMeta: { board: 'bounty' },
        fx: 'breakthrough',
        log: `揭黑榜斩杀通缉凶徒「${tg.epithet}·${tg.name}」`,
      },
    }, {
      lines: [...lines, `【生死悬赏】你在${tg.regionName}荒道截住黑榜恶修「${tg.epithet}·${tg.name}」（${tg.subRealmLabel}）——此战不留活口！`],
    });
  }

  // ==================== 6. 诸天万界天骄榜（理论数值上限十二尊） ====================
  if (board === 'multiverse') {
    if (r < 8) return { error: '需踏入渡劫境方可引动诸天星碑跨界神念交锋' };
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const rank = Number(params.rank);
    const target = MULTIVERSE_BY_RANK[rank];
    if (!target) return { error: '未找到该诸天席位' };
    const mb = ensureMultiverseBoard(game);
    const firstWin = !mb.defeated.includes(rank);
    const improvesRank = rank < (mb.bestRank || 13);
    const ceil0 = computeTheoreticalCeiling(target.realm, target.layer, target.ceilingRatio);
    // v9.13 诸天榜加强：越靠前越强（第一尊血 ×MV_HP、攻 ×MV_ATK；第十二尊约为一成）
    const mvT = (13 - rank) / 12;
    const ceil = { ...ceil0, hp: Math.round(ceil0.hp * (1 + mvT * (MV_BOOST.hp - 1))), atk: Math.round(ceil0.atk * (1 + mvT * (MV_BOOST.atk - 1))), def: Math.round(ceil0.def * (1 + mvT * (MV_BOOST.def - 1))) };
    const lines = advanceMonths(s, 6, game.rng);
    if (isDead(s) || (c.demon || 0) >= 100) { game.afterAction(); game.emit(); return {}; }
    s.ladderCdUntil = c.age + 6;
    const rewardItems = firstWin ? target.rewardItems.filter((id) => ITEM_BY_ID[id]) : [];
    const rewardStones = Math.round((firstWin ? 260000 : 40000) * Math.pow(REALMS[target.realm]?.powerMult || 10000, 0.22));
    const rewardExp = (firstWin && r < REALMS.length - 1) ? Math.round(monthlyExp(s) * 16) : 0;

    return game.startCombat({
      enemy: target.enemyId,
      trait: target.trait || ENEMY_BY_ID[target.enemyId]?.trait,
      matchRealm: target.realm,
      realmLabel: target.realmTitle,
      ignoreJieshu: true,
      overrideStats: {
        hp: ceil.hp,
        atk: ceil.atk,
        def: ceil.def,
      },
      isDemon: false,
      nonLethal: true,
      displayName: `诸天第${rank}尊·${target.name}`,
      desc: `来自【${target.world}】的理论极限绝世妖孽，持「${target.weapon}」，擅「${target.style}」。${target.buildSummary}。`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'multiverse' },
      win: {
        text: firstWin
          ? (improvesRank
            ? `诸天星碑剧震！你竟正面击碎了来自【${target.world}】的理论极限妖孽「${target.name}」的跨界神念投影！亿万星海刻下你的道号——你正式跻身【诸天万界天骄榜 · 第 ${rank} 尊】，获封「${target.titleReward}」！`
            : `诸天星碑泛起星澜！你以诸天第 ${mb.bestRank} 尊之威横扫【${target.world}】第 ${rank} 尊「${target.name}」的神念投影，顺手摘下称号「${target.titleReward}」与首胜奇珍！`)
          : `你再度正面压服【${target.world}】「${target.name}」的神念投影，于切磋间略有所得。`,
        ladderWin: {
          board: 'multiverse',
          rank,
          targetName: target.name,
          world: target.world,
          firstWin,
          titleReward: target.titleReward,
          rewardMerit: firstWin ? target.rewardMerit : 0,
        },
        effects: {
          stones: rewardStones,
          ...(rewardExp > 0 ? { exp: rewardExp } : {}),
          reputation: firstWin ? 800 + (13 - rank) * 200 : 80,
          lawExp: firstWin ? target.rewardLawExp : 50,
          attrs: firstWin ? (rank === 1 ? { 道心: 8, 悟性: 6, 根骨: 6, 神识: 6 } : { 道心: 2, 悟性: 2 }) : {},
          ...(firstWin && target.titleReward ? { title: target.titleReward } : {}),
          items: rewardItems,
          ...(firstWin ? { counter: { faceslap_wins: 1 } } : {}),
        },
        returnTo: 'tianji',
        returnMeta: { board: 'multiverse' },
        fx: 'breakthrough',
        log: `诸天万界榜正面击败第${rank}尊「${target.name}」（${target.world}）`,
      },
      lose: {
        text: `理论上限级妖孽的威压令人窒息！「${target.name}」的「${target.style}」横扫星海，直接震散了你的神念投影。对方淡淡留音：「差得还远——把道果、十阶仙兵与圆满法则全部打磨到极限，再来叩我的碑吧！」`,
        effects: {
          hpPct: -0.05,
          injury: 1,
          lawExp: 45,
          ...(r < REALMS.length - 1 ? { exp: Math.round(monthlyExp(s) * 2.5) } : {}),
        },
        returnTo: 'tianji',
        returnMeta: { board: 'multiverse' },
      },
    }, {
      lines: [...lines, `【诸天交锋】你引动诸天星碑，与【${target.world}】第 ${rank} 尊「${target.name}」（${target.realmTitle}）展开理论极限神念对决！`],
    });
  }

  return { error: '未知榜单类型' };
}

/** 登顶天骄榜后「应战守榜」：每 36 月迎战本境绝顶踢馆者（每境领赏封顶 3 次；战败/逃跑则榜首易主）。 */
export function startLadderDefend(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const lad = ensureLadder(game);
  if (lad.playerRank !== 1) return { error: '尚未登顶本境第一，无需守榜' };
  if ((lad.defendWins || 0) >= 3) return { error: '本境同辈皆已折服，无人再敢踢馆' };
  if ((s.ladderDefendCdUntil || 0) > c.age) return { error: `刚打退踢馆者，还需 ${s.ladderDefendCdUntil - c.age} 月` };

  const rng = game.rng;
  const sect = rng.pick(boardSectPool(r));
  const used = collectUsedWorldNames(s);
  const peakSpec = prodigySubRealmSpec(r, 1);
  const yrDef = yearOf(s);
  const worldCapDef = realmCapByLingqi(lingqiAt(yrDef));
  const isLegacyDef = r > worldCapDef;
  const estAge = isLegacyDef
    ? legacyEstAge(r, rng)
    : Math.max(22, Math.round(24 + r * 44 + (peakSpec.layer || 0) * 4 + rng.int(-2, 6)));
  const defRid = nextRivalId(s, `ld${r}`);
  const defGender = deterministicGender(s.seed, defRid, lad.defendWins || 0);
  const challenger = {
    rivalId: defRid,
    name: pickUniqueName(rng, used, '踢馆新秀', defGender),
    gender: defGender,
    sectId: sect.id,
    sectName: sect.name,
    style: styleForSect(sect.id, rng),
    realm: r,
    age: estAge,
    bornYear: yrDef - estAge,
    subRealmLabel: peakSpec.label,
    pedigree: peakSpec.pedigree,
    layer: peakSpec.layer,
    enemyId: peakSpec.enemyId || 'jindan_elder',
    scaleMult: Number((peakSpec.scaleMult + (lad.defendWins || 0) * 0.06).toFixed(2)),
    isAncientLegacy: isLegacyDef,
    isNemesis: false,
    defeated: false,
    bypassed: false,
    boast: r === 12
      ? '「岁月长河尽头唯有一尊，你这大罗之位，容我一试成色！」'
      : '「昔日魁首亦不过如此，这榜首宝座我便笑纳了！」',
  };

  const lines = advanceMonths(s, 3, rng);
  s.ladderDefendCdUntil = c.age + 36;
  const pm = REALMS[r]?.powerMult || 1;
  const prizeStones = Math.round((220 + (lad.defendWins || 0) * 90) * Math.pow(pm, 0.62));
  const prizeRep = 90 + r * 18;

  return game.startCombat({
    enemy: challenger.enemyId,
    matchRealm: r,
    scaleMult: Number((peakSpec.scaleMult + (lad.defendWins || 0) * 0.06).toFixed(2)),
    realmLabel: peakSpec.label,
    isDemon: false,
    nonLethal: true,
    displayName: r === 12 ? `时光长河道影·${challenger.name}` : `踢馆天骄·${challenger.name}`,
    desc: r === 12
      ? `自太古岁月长河逆流显化的一道【${peakSpec.label}·${peakSpec.pedigree}】绝代道影，专程叩关试你「${lad.boardName}」独尊之位，擅使${challenger.style}。`
      : `${challenger.sectName}新崛起的【${peakSpec.label}·${peakSpec.pedigree}】妖孽，专程携战帖上门挑战你的「${lad.boardName}」第一宝座，擅使${challenger.style}。`,
    returnToOnFlee: 'tianji',
    returnMetaOnFlee: { board: 'prodigy' },
    onFleeLoseDefend: { realm: r, challenger },
    win: {
      text: `你稳立擂台中央，硬接【${peakSpec.label}】「${challenger.name}」的杀招后反手一击将其震出圈外！满城观战者齐声喝彩——你第 ${(lad.defendWins || 0) + 1} 次卫冕成功，「${lad.boardName}」第一人之威愈发无可撼动！`,
      ladderWin: { board: 'defend', realm: r, targetName: challenger.name, boardName: lad.boardName },
      effects: {
        stones: prizeStones,
        reputation: prizeRep,
        ...(r < REALMS.length - 1 ? { exp: Math.round(monthlyExp(s) * 1.6) } : {}),
        counter: { faceslap_wins: 1 },
      },
      returnTo: 'tianji',
      returnMeta: { board: 'prodigy' },
      fx: 'breakthrough',
      log: `卫冕${lad.boardName}第一，打退${peakSpec.label}踢馆天骄「${challenger.name}」`,
    },
    lose: {
      text: `长江后浪推前浪！【${peakSpec.label}】「${challenger.name}」一招${challenger.style}势如破竹，竟硬生生将你逼下榜首宝座！坊间录事改写头名，你退居其后——待养精蓄锐，大可亲手夺回来！`,
      ladderLoseDefend: { realm: r, challenger },
      effects: { hp: Math.max(10, Math.round(c.maxHp * 0.2)), injury: 1 },
      returnTo: 'tianji',
      returnMeta: { board: 'prodigy' },
    },
  }, {
    lines: [...lines, `【榜首守擂】${challenger.sectName}的【${peakSpec.label}】妖孽「${challenger.name}」公开向你递出踢馆战书！`],
  });
}
