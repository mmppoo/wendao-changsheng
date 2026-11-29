/**
 * 五域五大可挑战榜单体系（v8.8.1 · 真实人口金字塔与大圆满前十梯队）：
 *
 * 按宁朝五域真实修士体量建榜（非小打小闹的五人村榜）：
 * - 炼气期：五域约三万八千炼气修士角逐【百强榜（录 100 席）】—— 第 100 名守门员已是炼气七层巅峰，
 *   前 10、前 5、前 3、第 1 全员清一色「炼气九层大圆满」，拼的是灵根、绝学、法宝与压境极境底蕴！
 * - 筑基期：五域约六千二百筑基修士角逐【百强榜（录 100 席）】—— 前 10 全员筑基大圆满（上品/天道道基）！
 * - 结丹期：五域逾千宗师角逐【七十二强榜】；元婴期【三十六强榜】；化神期【二十四强榜】；
 *   炼虚～渡劫【十二强榜】；真仙【九尊榜】—— 越高境人数越少，席位越精贵，完全契合修仙金字塔！
 *
 * 五大榜单：
 * 1. 同境天骄榜（prodigy）：按本境体量录 100/72/36/24/12/9 席，设 5~7 个核心晋升卡位，
 *    前十全员本境大圆满并标明专属底蕴词条；未入榜实时显示你在数万/数千同境中的估位；
 *    支持稳步晋级或越位直挑榜首；登顶后每 36 月开放大圆满踢馆守榜。
 * 2. 骨龄天骄榜（youth · 激烈高压争锋）：按真实骨龄划分五大世代（≤50岁四万余人争百强、
 *    ≤120岁一万六千人争百强、≤350岁两千余人争三十六强、≤1200岁四百大能争二十四强、1200岁+万古十二尊）。
 *    50岁潜龙榜第 100 名起跳便是 34 岁炼气八层、前二十已是筑基、前五筑基后期～大圆满极境！
 *    对手修为绝不缩水，随岁月真实长岁、突破与超龄换代，摸鱼还会被后起妖孽反超挤落榜位！
 * 3. 逆伐越阶榜（upset）：跨一大境硬撼高阶守关名宿（非致死重伤，打通三关赐越阶称号）。
 * 4. 神兵试剑榜（weapon）：同样按本境人口金字塔录百强/七十二/三十六/十二/九兵谱，前十全员大圆满器修。
 * 5. 五域通缉黑榜（bounty）：每境 5 名生死悬赏恶修，真生死搏杀，杀清即止。
 */
import { REALMS, realmLabel } from '../data/realms.js';
import { SECTS, SECT_BY_ID } from '../data/sects.js';
import { REGIONS } from '../data/regions.js';
import { ITEM_BY_ID } from '../data/items.js';
import { PROVOKER_SURNAMES, PROVOKER_GIVENS } from '../data/faceSlapScenarios.js';
import { advanceMonths, monthlyExp } from './state.js';

const BOARD_NAMES = [
  '五域炼气百强榜', '五域筑基百强榜', '五域结丹七十二榜', '玄黄元婴三十六榜',
  '五域化神二十四榜', '苍穹炼虚十二榜', '山海合体十二榜', '大乘十二尊录', '渡劫十二天骄谱', '万古真仙九尊谱',
];

const CROWN_TITLES = [
  '炼气魁首', '潜龙第一', '结丹第一人', '元婴独尊',
  '化神榜首', '炼虚魁首', '合体至尊', '大乘魁首', '渡劫第一人', '万古仙尊',
];

const UPSET_TITLES = [
  '逆伐筑基', '跨境斩丹', '逆伐元婴', '越阶撼化神',
  '逆伐炼虚', '越阶压合体', '跨境战大乘', '逆伐渡劫', '半步逆仙',
];

const WEAPON_CROWN_TITLES = [
  '铁锋初鸣', '利刃魁首', '灵兵第一', '玄器独尊',
  '器榜尊者', '神兵巨擘', '山海器首', '大乘剑魁', '绝世神兵主', '万兵共尊',
];

const SIGNATURE_STYLES = [
  '惊雷快剑', '赤阳重拳', '玄冰符剑', '百影身法', '裂石霸刀',
  '星斗困阵', '碧玉指劲', '焚火掌印', '幽影寒枪', '紫霄剑气',
];

const SIGNATURE_WEAPONS = [
  '玄铁重刀', '赤焰龙枪', '青霜法剑', '紫雷古戟', '玄星宝印',
  '碎玉双环', '墨竹判官笔', '寒铁长戈', '流云折扇', '金乌宝轮',
];

const BOAST_LINES = [
  '「五域数万同境争这百强席位，能站在这儿的，哪一个不是从尸山血海里杀出来的？」',
  '「连大圆满的门槛都还没摸到，也敢来叩前十的门？」',
  '「前十席位清一色大圆满，拼的是灵根、绝学与本命底蕴，你拿什么跟我争？」',
  '「想踩着我的名字挤进榜单前列？先问过我手中兵刃答不答应。」',
  '「五域天骄如过江之鲫，今日若败于我手，便乖乖退回榜外苦修去罢！」',
];

const YOUTH_BOASTS = [
  '「五域同龄数万人争这一百个名额，慢一步便被后辈甩在尘埃里！」',
  '「等你熬到我这境界，我早就破入下一重天了——这就是天骄与庸才的鸿沟！」',
  '「骨龄相仿，我已远超你一截。超龄之前拿不下前十，这辈子便只剩仰望！」',
  '「四万同龄人里杀出来的前排席位，凭你也敢来递战书？」',
  '「别拿什么大器晚成安慰自己，大道争锋，从来一步慢、步步慢！」',
];

const OUTLAW_EPITHETS = [
  '血手屠夫', '断魂毒婆', '赤眉劫修', '黑水凶盗', '阴风煞客',
  '噬骨狂徒', '裂喉恶修', '夺魄散人', '铁钩悍匪', '枯木邪道',
];

const OUTLAW_CRIMES = [
  '劫杀三支商队，灭口筑基护卫',
  '私盗灵脉矿眼，重伤州府巡差',
  '在荒道设阵截杀落单修士夺宝',
  '以邪法掠夺凡镇生机，民怨沸腾',
  '暗杀门户长老后潜逃五域边陲',
];

const WEAPON_MATS = ['chiyang_shi', 'xuantie', 'leimu', 'leimu', 'xingchen_sha', 'xingchen_sha', 'longxue_jing', 'longxue_jing', 'kunlun_shenmu', 'hundun_muqi'];

export const BOARD_TABS = [
  { id: 'prodigy', name: '同境天骄榜', short: '天骄榜' },
  { id: 'youth', name: '骨龄天骄榜（烈）', short: '骨龄榜' },
  { id: 'upset', name: '逆伐越阶榜', short: '越阶榜' },
  { id: 'weapon', name: '神兵试剑榜', short: '试剑榜' },
  { id: 'bounty', name: '五域通缉黑榜', short: '通缉黑榜' },
];

/**
 * 各大境界真实修仙人口体量与榜席规模（金字塔结构：越高境人数越稀、席位越贵）。
 * 每个境界均含关键晋升卡位（一定包含 rank 5 与 rank 1），且前十席全员本境大圆满！
 */
export const REALM_BOARD_SCALE = [
  { realm: 0, capacity: 100, population: 38000, popLabel: '约三万八千炼气修士', seats: [100, 50, 20, 10, 5, 3, 1] },
  { realm: 1, capacity: 100, population: 6200, popLabel: '约六千二百筑基修士', seats: [100, 50, 20, 10, 5, 3, 1] },
  { realm: 2, capacity: 72, population: 1350, popLabel: '约一千三百余位结丹宗师', seats: [72, 36, 18, 10, 5, 3, 1] },
  { realm: 3, capacity: 36, population: 360, popLabel: '约三百六十位元婴老祖', seats: [36, 18, 10, 5, 3, 1] },
  { realm: 4, capacity: 24, population: 110, popLabel: '约百余位化神尊者', seats: [24, 12, 5, 3, 1] },
  { realm: 5, capacity: 12, population: 48, popLabel: '约四十八位炼虚大能', seats: [12, 5, 3, 2, 1] },
  { realm: 6, capacity: 12, population: 32, popLabel: '约三十二位合体巨擘', seats: [12, 5, 3, 2, 1] },
  { realm: 7, capacity: 12, population: 22, popLabel: '约二十二位大乘至尊', seats: [12, 5, 3, 2, 1] },
  { realm: 8, capacity: 12, population: 16, popLabel: '仅十余位渡劫老怪', seats: [12, 5, 3, 2, 1] },
  { realm: 9, capacity: 9, population: 12, popLabel: '古今屈指可数真仙', seats: [9, 5, 3, 2, 1] },
];

/** 各境界大圆满前排的底蕴词条（说明同为大圆满为何战力天差地别）。 */
const PEAK_PEDIGREE = {
  0: { 10: '宗门精英', 5: '玄品绝学', 3: '地品灵根·剑意雏形', 1: '极境压修·同境无敌' },
  1: { 10: '根基浑厚', 5: '上品道基·真传绝学', 3: '上品道基·灵宝护身', 1: '天道筑基·同境称尊' },
  2: { 10: '上品结丹', 5: '上品丹火·法宝初成', 3: '九纹结丹·法宝通灵', 1: '九纹结丹·压境称王' },
  3: { 10: '灵婴圆满', 5: '灵婴圆满·本命神通', 3: '混沌元婴·法域雏形', 1: '混沌元婴·老祖魁首' },
  4: { 5: '玄神圆满·法则小成', 3: '法相化神·斩虚神通', 1: '法相化神·五域绝巅' },
  5: { 5: '洞虚圆满', 3: '太虚真身·空间法则', 2: '太虚极境·半步合体', 1: '太虚真身·炼虚无双' },
  6: { 5: '道合圆满', 3: '混元合体·法则融通', 2: '混元极境·身道合一', 1: '混元合体·山海第一' },
  7: { 5: '大乘圆满', 3: '极道大乘·万法归宗', 2: '极道巅峰·半步渡劫', 1: '极道大乘·绝世魁首' },
  8: { 5: '渡劫圆满', 3: '抗雷金身·法则登极', 2: '半步真仙·威压五域', 1: '渡劫绝巅·只差临门' },
  9: { 5: '真仙中阶', 3: '真仙高阶·仙道法则', 2: '真仙巅峰·古今少见', 1: '真仙大圆满·万古第一' },
};

/**
 * 五域骨龄天骄榜五大世代（按真实五域同龄修士人口与百强/三十六/二十四/十二尊建榜）：
 * 50岁以下四万余人争百强——第 100 名起跳便是 34 岁炼气八层，第 20 名已筑基，榜首为 48 岁筑基大圆满极境！
 */
export const YOUTH_BRACKETS = [
  {
    id: 'b50', name: '五域潜龙百强榜', maxAge: 50, minAge: 16,
    capacity: 100, population: 42000, popLabel: '约四万两千名五十岁以下修士',
    ceilingRealm: 2, ceilingLayer: 0,
    crownTitle: '少年至尊', crownAttrs: { 道心: 3, 悟性: 2, 气运: 2 },
    desc: '五域四万余名五十岁以下年轻修士争这百强名额！第 100 名已须炼气八层，前二十皆为不足四十岁的筑基天骄，榜首更是四十八岁筑基大圆满极境（随时临门结丹）！超龄即封碑出榜！',
    slots: [
      { rank: 100, age: 34, realm: 0, layer: 7, enemyId: 'cultivator', tag: '百强守门' },
      { rank: 50, age: 37, realm: 0, layer: 8, enemyId: 'blade_rogue', tag: '半步筑基' },
      { rank: 20, age: 39, realm: 1, layer: 0, enemyId: 'blade_rogue', tag: '弱冠筑基' },
      { rank: 10, age: 42, realm: 1, layer: 1, enemyId: 'sword_rogue', tag: '宗门真传' },
      { rank: 5, age: 44, realm: 1, layer: 2, enemyId: 'sword_rogue', tag: '上品道基' },
      { rank: 3, age: 46, realm: 1, layer: 3, enemyId: 'crimson_sword', tag: '大圆满妖孽' },
      { rank: 1, age: 48, realm: 1, layer: 3, enemyId: 'jindan_elder', tag: '天道极境·压代至尊' },
    ],
  },
  {
    id: 'b120', name: '百岁青云百强榜', maxAge: 120, minAge: 51,
    capacity: 100, population: 16500, popLabel: '约一万六千名百廿岁以内修士',
    ceilingRealm: 3, ceilingLayer: 0,
    crownTitle: '百岁无双', crownAttrs: { 道心: 3, 悟性: 2, 根骨: 2 },
    desc: '一万六千名百廿岁以内的五域黄金一代争百强！筑基大圆满仅列中游，前二十皆为百岁结丹宗师，前五更已达结丹后期至九纹大圆满！',
    slots: [
      { rank: 100, age: 74, realm: 1, layer: 2, enemyId: 'cultivator', tag: '百强守门' },
      { rank: 50, age: 82, realm: 1, layer: 3, enemyId: 'blade_rogue', tag: '筑基大圆满' },
      { rank: 20, age: 90, realm: 2, layer: 0, enemyId: 'blade_rogue', tag: '百岁结丹' },
      { rank: 10, age: 98, realm: 2, layer: 1, enemyId: 'sword_rogue', tag: '大宗首徒' },
      { rank: 5, age: 106, realm: 2, layer: 2, enemyId: 'sword_rogue', tag: '上品结丹' },
      { rank: 3, age: 112, realm: 2, layer: 3, enemyId: 'crimson_sword', tag: '结丹大圆满' },
      { rank: 1, age: 117, realm: 2, layer: 3, enemyId: 'jindan_elder', tag: '九纹极境·半步结婴' },
    ],
  },
  {
    id: 'b350', name: '三百载真君榜', maxAge: 350, minAge: 121,
    capacity: 36, population: 2400, popLabel: '约两千四百位三百五十岁以内修士',
    ceilingRealm: 4, ceilingLayer: 2,
    crownTitle: '半千独尊', crownAttrs: { 道心: 4, 悟性: 2, 神识: 2 },
    desc: '两千余位三百五十岁以内菁英争三十六强！结丹大圆满堪堪守门，前十八清一色元婴真君，榜首已是触及化神中期的绝世怪胎！',
    slots: [
      { rank: 36, age: 165, realm: 2, layer: 3, enemyId: 'cultivator', tag: '三十六强守门' },
      { rank: 18, age: 195, realm: 3, layer: 0, enemyId: 'blade_rogue', tag: '双百结婴' },
      { rank: 10, age: 230, realm: 3, layer: 1, enemyId: 'blade_rogue', tag: '灵婴真君' },
      { rank: 5, age: 265, realm: 3, layer: 2, enemyId: 'sword_rogue', tag: '元婴后期' },
      { rank: 3, age: 295, realm: 3, layer: 3, enemyId: 'sword_rogue', tag: '混沌元婴大圆满' },
      { rank: 2, age: 318, realm: 4, layer: 0, enemyId: 'crimson_sword', tag: '三百载化神' },
      { rank: 1, age: 338, realm: 4, layer: 1, enemyId: 'jindan_elder', tag: '法相绝顶·压世真君' },
    ],
  },
  {
    id: 'b1200', name: '千载绝代榜', maxAge: 1200, minAge: 351,
    capacity: 24, population: 420, popLabel: '约四百余位千二百岁以内大能',
    ceilingRealm: 6, ceilingLayer: 3,
    crownTitle: '千古妖孽', crownAttrs: { 道心: 4, 神识: 3, 气运: 2 },
    desc: '四百余位千二百岁以内顶尖大能争二十四席！化神大圆满仅够守门，前六尽为炼虚巅峰与合体巨擘，稍有懈怠便跌出榜单！',
    slots: [
      { rank: 24, age: 460, realm: 4, layer: 3, enemyId: 'cultivator', tag: '二十四强守门' },
      { rank: 12, age: 580, realm: 5, layer: 0, enemyId: 'blade_rogue', tag: '六百载炼虚' },
      { rank: 6, age: 720, realm: 5, layer: 2, enemyId: 'blade_rogue', tag: '洞虚后期' },
      { rank: 4, age: 840, realm: 5, layer: 3, enemyId: 'sword_rogue', tag: '炼虚大圆满' },
      { rank: 3, age: 960, realm: 6, layer: 0, enemyId: 'sword_rogue', tag: '千载合体' },
      { rank: 2, age: 1080, realm: 6, layer: 2, enemyId: 'crimson_sword', tag: '合体后期' },
      { rank: 1, age: 1160, realm: 6, layer: 3, enemyId: 'jindan_elder', tag: '混元大圆满·千古无双' },
    ],
  },
  {
    id: 'b99999', name: '万古神话榜', maxAge: 999999, minAge: 1201,
    capacity: 12, population: 60, popLabel: '历代数十位活化石与绝世巨擘',
    ceilingRealm: 9, ceilingLayer: 0,
    crownTitle: '万古第一骄', crownAttrs: { 道心: 5, 悟性: 3, 根骨: 3 },
    desc: '古今活化石与绝代神话共争十二尊位！合体大圆满仅列末席，非大乘渡劫乃至真仙绝顶者无缘问鼎！',
    slots: [
      { rank: 12, age: 1450, realm: 6, layer: 3, enemyId: 'cultivator', tag: '十二尊守门' },
      { rank: 8, age: 1850, realm: 7, layer: 1, enemyId: 'blade_rogue', tag: '大乘中期' },
      { rank: 5, age: 2350, realm: 7, layer: 3, enemyId: 'blade_rogue', tag: '大乘大圆满' },
      { rank: 4, age: 2900, realm: 8, layer: 2, enemyId: 'sword_rogue', tag: '渡劫后期' },
      { rank: 3, age: 3500, realm: 8, layer: 3, enemyId: 'sword_rogue', tag: '渡劫大圆满' },
      { rank: 2, age: 4600, realm: 9, layer: 0, enemyId: 'crimson_sword', tag: '真仙高阶' },
      { rank: 1, age: 6200, realm: 9, layer: 0, enemyId: 'jindan_elder', tag: '真仙大圆满·万古第一' },
    ],
  },
];

export function boardNameForRealm(realm = 0) {
  return BOARD_NAMES[Math.max(0, Math.min(BOARD_NAMES.length - 1, realm | 0))];
}

export function realmBoardScale(realm = 0) {
  return REALM_BOARD_SCALE[Math.max(0, Math.min(REALM_BOARD_SCALE.length - 1, realm | 0))];
}

/** 通用小境界称谓：九层/圆满均写作「大圆满」，体现压迫感。 */
export function formatSubRealm(realm, layer = 0, isAbsolutePeak = false) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  const def = REALMS[r];
  if (r === 9) return isAbsolutePeak ? '真仙大圆满·绝顶' : '真仙初成';
  if (r === 0) {
    const l = Math.max(0, Math.min(8, layer | 0));
    return l >= 8 ? '炼气九层大圆满' : `炼气${def.layerNames[l]}`;
  }
  const l = Math.max(0, Math.min(3, layer | 0));
  return l >= 3 ? `${def.name}大圆满` : `${def.name}${def.layerNames[l]}`;
}

/**
 * 同境榜（天骄榜 / 兵器谱）按真实人口规模标定的卡位小境界与战力梯级：
 * - 炼气百强：第 100 名起跳即炼气七层巅峰，第 10、5、3、1 全员炼气九层大圆满（凭底蕴绝学拉出战力差）！
 * - 筑基～渡劫：末席至少中期巅峰/后期，前十全员本境大圆满！
 * - 真仙九尊：从真仙初成排至真仙大圆满·万古第一！
 */
export function prodigySubRealmSpec(realm, rank) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  const rk = Math.max(1, rank | 0);
  const ped = PEAK_PEDIGREE[r] || {};

  if (r === 0) {
    if (rk >= 100) return { label: '炼气七层巅峰', pedigree: '百强守门', layer: 6, scaleMult: 1.48, enemyId: 'cultivator' };
    if (rk >= 50) return { label: '炼气八层巅峰', pedigree: '外门精锐', layer: 7, scaleMult: 1.56, enemyId: 'blade_rogue' };
    if (rk >= 20) return { label: '炼气九层', pedigree: '内门翘楚', layer: 8, scaleMult: 1.66, enemyId: 'sword_rogue' };
    if (rk >= 10) return { label: '炼气九层大圆满', pedigree: ped[10] || '宗门精英', layer: 8, scaleMult: 1.78, enemyId: 'sword_rogue' };
    if (rk >= 5) return { label: '炼气九层大圆满', pedigree: ped[5] || '玄品绝学', layer: 8, scaleMult: 1.90, enemyId: 'crimson_sword' };
    if (rk >= 3) return { label: '炼气九层大圆满', pedigree: ped[3] || '剑意雏形', layer: 8, scaleMult: 1.96, enemyId: 'jindan_elder' };
    if (rk === 2) return { label: '炼气九层大圆满', pedigree: '半步筑基', layer: 8, scaleMult: 2.04, enemyId: 'jindan_elder' };
    return { label: '炼气九层大圆满', pedigree: ped[1] || '极境压修', layer: 8, scaleMult: 2.12, enemyId: 'jindan_elder' };
  }

  if (r === 9) {
    if (rk >= 9) return { label: '真仙初成', pedigree: '九尊守门', layer: 0, scaleMult: 1.16, enemyId: 'cultivator' };
    if (rk >= 5) return { label: '真仙中阶', pedigree: ped[5] || '仙道中阶', layer: 0, scaleMult: 1.28, enemyId: 'blade_rogue' };
    if (rk >= 3) return { label: '真仙高阶', pedigree: ped[3] || '仙道法则', layer: 0, scaleMult: 1.42, enemyId: 'sword_rogue' };
    if (rk === 2) return { label: '真仙巅峰', pedigree: ped[2] || '古今少见', layer: 0, scaleMult: 1.56, enemyId: 'crimson_sword' };
    return { label: '真仙大圆满·绝顶', pedigree: ped[1] || '万古第一', layer: 0, scaleMult: 1.72, enemyId: 'jindan_elder' };
  }

  const rn = REALMS[r].name;
  // 筑基 / 结丹（100 / 72 强）
  if (r <= 2) {
    if (rk >= 72) return { label: `${rn}中期巅峰`, pedigree: '入榜守门', layer: 1, scaleMult: 1.14, enemyId: 'cultivator' };
    if (rk >= 36) return { label: `${rn}后期`, pedigree: '中游悍将', layer: 2, scaleMult: 1.22, enemyId: 'blade_rogue' };
    if (rk >= 18) return { label: `${rn}后期巅峰`, pedigree: '半步圆满', layer: 2, scaleMult: 1.30, enemyId: 'sword_rogue' };
    if (rk >= 10) return { label: `${rn}大圆满`, pedigree: ped[10] || '大圆满强手', layer: 3, scaleMult: 1.38, enemyId: 'sword_rogue' };
    if (rk >= 5) return { label: `${rn}大圆满`, pedigree: ped[5] || '宗门真传', layer: 3, scaleMult: 1.46, enemyId: 'crimson_sword' };
    if (rk >= 3) return { label: `${rn}大圆满`, pedigree: ped[3] || '极品根基', layer: 3, scaleMult: 1.54, enemyId: 'jindan_elder' };
    if (rk === 2) return { label: `${rn}大圆满`, pedigree: '半步破境', layer: 3, scaleMult: 1.60, enemyId: 'jindan_elder' };
    return { label: `${rn}大圆满`, pedigree: ped[1] || '同境绝顶', layer: 3, scaleMult: 1.66, enemyId: 'jindan_elder' };
  }

  // 元婴 / 化神（36 / 24 强）
  if (r <= 4) {
    if (rk >= 24) return { label: `${rn}后期`, pedigree: '入榜守门', layer: 2, scaleMult: 1.18, enemyId: 'cultivator' };
    if (rk >= 12) return { label: `${rn}后期巅峰`, pedigree: '一方名宿', layer: 2, scaleMult: 1.28, enemyId: 'blade_rogue' };
    if (rk >= 10) return { label: `${rn}大圆满`, pedigree: ped[10] || '大圆满老祖', layer: 3, scaleMult: 1.38, enemyId: 'sword_rogue' };
    if (rk >= 5) return { label: `${rn}大圆满`, pedigree: ped[5] || '本命神通', layer: 3, scaleMult: 1.46, enemyId: 'crimson_sword' };
    if (rk >= 3) return { label: `${rn}大圆满`, pedigree: ped[3] || '法域雏形', layer: 3, scaleMult: 1.54, enemyId: 'jindan_elder' };
    if (rk === 2) return { label: `${rn}大圆满`, pedigree: '半步破境', layer: 3, scaleMult: 1.60, enemyId: 'jindan_elder' };
    return { label: `${rn}大圆满`, pedigree: ped[1] || '同境称尊', layer: 3, scaleMult: 1.66, enemyId: 'jindan_elder' };
  }

  // 炼虚～渡劫（12 强）
  if (rk >= 12) return { label: `${rn}后期巅峰`, pedigree: '十二强守门', layer: 2, scaleMult: 1.24, enemyId: 'cultivator' };
  if (rk >= 5) return { label: `${rn}大圆满`, pedigree: ped[5] || '大圆满巨擘', layer: 3, scaleMult: 1.40, enemyId: 'blade_rogue' };
  if (rk >= 3) return { label: `${rn}大圆满`, pedigree: ped[3] || '法则融通', layer: 3, scaleMult: 1.52, enemyId: 'sword_rogue' };
  if (rk === 2) return { label: `${rn}大圆满`, pedigree: ped[2] || '极境巅峰', layer: 3, scaleMult: 1.60, enemyId: 'crimson_sword' };
  return { label: `${rn}大圆满`, pedigree: ped[1] || '同境无双', layer: 3, scaleMult: 1.68, enemyId: 'jindan_elder' };
}

/** 骨龄天骄榜敌手的真实小境界倍率（严格与 powerCurve 的 layer 成长对齐，前五带绝世天骄压迫加权）。 */
export function youthScaleMult(realm, layer = 0, rank = 50) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  const l = Math.max(0, layer | 0);
  const layerFactor = r === 0 ? (1 + l * 0.1) : (r === 9 ? (rank === 1 ? 1.56 : 1.32) : (1 + l * 0.12));
  const rankBonus = rank === 1 ? 0.20 : rank <= 3 ? 0.12 : rank <= 5 ? 0.06 : rank <= 10 ? 0.02 : 0;
  return Number((layerFactor + rankBonus).toFixed(2));
}

export function youthBracketForAge(ageYears) {
  const y = Math.max(16, Number(ageYears) || 16);
  return YOUTH_BRACKETS.find((b) => y <= b.maxAge) || YOUTH_BRACKETS[YOUTH_BRACKETS.length - 1];
}

function cultScore(realm, layer) {
  return (realm || 0) * 10 + (layer || 0);
}

/** 未入榜时估算你在全五域数万/数千修士中的大致排位（强化沧海一粟→一步步登顶的真实感）。 */
function estimateUnrankedStanding(char, scaleMeta) {
  const r = char.realm || 0;
  const maxL = Math.max(1, (REALMS[r]?.layers || 4) - 1);
  const ratio = Math.min(1, (char.layer || 0) / maxL);
  const pop = scaleMeta.population;
  const cap = scaleMeta.capacity;
  // 炼气 1 层估位约 84% 处（约 3.2 万名开外），炼气 7~8 层逼近百强门槛
  const est = Math.max(cap + 12, Math.round(cap + (pop - cap) * 0.84 * Math.pow(1 - ratio * 0.92, 1.8)));
  if (est >= 10000) return `约 ${(est / 10000).toFixed(1)} 万名开外`;
  if (est >= 1000) return `约 ${Math.round(est / 100) * 100} 名开外`;
  return `约第 ${est} 名（已逼近入榜门槛！）`;
}

function estimateYouthUnrankedStanding(char, bracket) {
  const bottom = bracket.slots[0];
  const myScore = cultScore(char.realm, char.layer);
  const gateScore = cultScore(bottom.realm, bottom.layer);
  const gap = gateScore - myScore;
  const cap = bracket.capacity;
  const pop = bracket.population;
  if (gap <= 0) return `已摸到第 ${cap} 名门槛，随时可踹门入榜！`;
  const frac = Math.min(0.84, 0.14 + gap * 0.10);
  const est = Math.max(cap + 20, Math.round(cap + (pop - cap) * frac));
  if (est >= 10000) return `约 ${(est / 10000).toFixed(1)} 万名开外`;
  if (est >= 1000) return `约 ${Math.round(est / 100) * 100} 名左右`;
  return `约第 ${est} 名`;
}

const MINOR_LOCAL_SECTS = new Set(['sanxiu', 'tianyin', 'youming', 'hehuan']);
function boardSectPool() {
  const elite = SECTS.filter((x) => !MINOR_LOCAL_SECTS.has(x.id));
  return elite.length ? elite : SECTS.filter((x) => x.id !== 'sanxiu');
}

function pickUniqueName(rng, usedNames, fallback) {
  for (let k = 0; k < 20; k++) {
    const cand = rng.pick(PROVOKER_SURNAMES) + rng.pick(PROVOKER_GIVENS);
    if (!usedNames.has(cand)) {
      usedNames.add(cand);
      return cand;
    }
  }
  usedNames.add(fallback);
  return fallback;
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
  // unbeatenAsc 按 rank 从大到小（由弱到强）排列
  if (unbeatenAsc.length <= 3) return unbeatenAsc;
  const picked = [unbeatenAsc[0]]; // 下一档紧邻目标（主推）
  const mid = unbeatenAsc[Math.floor(unbeatenAsc.length / 2)];
  if (mid && !picked.includes(mid)) picked.push(mid);
  const top = unbeatenAsc[unbeatenAsc.length - 1]; // 直指榜首第 1
  if (top && !picked.includes(top)) picked.push(top);
  return picked;
}

/** 确保当前境界的同境天骄榜已生成（按真实人口规模设卡位，前十全员大圆满），并动态同步宿敌生死状态。 */
export function ensureLadder(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  s.ladder = s.ladder || {};
  const rng = game.rng;
  const scaleMeta = realmBoardScale(r);
  const sectPool = boardSectPool();
  const rivalName = s.flags?.['宿敌名'] || null;
  const rivalAlive = Boolean(rivalName && !s.flags?.['宿敌_了']);

  const existing = s.ladder[r];
  if (existing && existing.boardCapacity === scaleMeta.capacity && Array.isArray(existing.rivals) && existing.rivals.length === scaleMeta.seats.length) {
    // 严谨同步：若宿敌已在剧情里亡故/隐退而仍在榜首未败，立刻换上活着的宗门大圆满天骄补位
    const top = existing.rivals.find((x) => x.rank === 1);
    if (top && top.isNemesis && !rivalAlive && !top.defeated) {
      const used = new Set([c.name, ...existing.rivals.map((x) => x.name)]);
      top.name = pickUniqueName(rng, used, '补位魁首');
      top.sectName = rng.pick(sectPool).name;
      top.isNemesis = false;
      top.boast = `「原榜首既已退隐，这${top.subRealmLabel}第一人的位子便由我来坐！」`;
      existing.replacedNote = `（原榜首「${rivalName}」已退出五域风云，现由${top.sectName}「${top.name}」（${top.subRealmLabel}）接掌榜首。）`;
    }
    return existing;
  }

  // 新建或从旧 5 席存档平滑迁移至百强/金字塔卡位
  const prevCrowned = Boolean(existing?.crowned);
  const prevDefends = existing?.defendWins || 0;
  const sortedSeatsAsc = [...scaleMeta.seats].sort((a, b) => a - b);
  let prevRank = scaleMeta.capacity + 1;
  if (existing?.playerRank && existing.playerRank <= 5) {
    prevRank = existing.playerRank === 2 || sortedSeatsAsc.includes(existing.playerRank)
      ? existing.playerRank
      : (sortedSeatsAsc.find((rk) => rk >= existing.playerRank) || (scaleMeta.capacity + 1));
  }

  const usedNames = new Set([c.name]);
  const rivals = [];
  for (const rank of scaleMeta.seats) {
    const spec = prodigySubRealmSpec(r, rank);
    let name;
    let sectName;
    let isNemesis = false;
    if (rank === 1 && rivalAlive && [1, 2, 3, 6].includes(r)) {
      name = rivalName;
      sectName = '宿敌';
      isNemesis = true;
      usedNames.add(name);
    } else {
      name = pickUniqueName(rng, usedNames, `榜客${rank}`);
      sectName = rng.pick(sectPool).name;
    }
    rivals.push({
      rank,
      name,
      sectName,
      isNemesis,
      subRealmLabel: spec.label,
      pedigree: spec.pedigree,
      layer: spec.layer,
      style: rng.pick(SIGNATURE_STYLES),
      boast: isNemesis
        ? `「我已修至${spec.label}。想登顶此榜？先跨过我这一关再说。」`
        : (rank === 1 ? `「${scaleMeta.popLabel}争此第一，本境大圆满之下皆为陪衬！」` : rng.pick(BOAST_LINES)),
      enemyId: spec.enemyId,
      scaleMult: spec.scaleMult,
      defeated: prevRank === rank ? true : false,
      bypassed: prevRank < rank ? true : false,
    });
  }
  rivals.sort((a, b) => a.rank - b.rank);
  s.ladder[r] = {
    realm: r,
    boardName: boardNameForRealm(r),
    boardCapacity: scaleMeta.capacity,
    population: scaleMeta.population,
    popLabel: scaleMeta.popLabel,
    playerRank: prevRank,
    crowned: prevCrowned,
    defendWins: prevDefends,
    rivals,
  };
  return s.ladder[r];
}

function buildYouthRoster(game, bracket) {
  const s = game.state;
  const c = s.char;
  const rng = game.rng;
  const sectPool = boardSectPool();
  const used = new Set([c.name]);
  const rivals = bracket.slots.map((slot) => {
    const name = pickUniqueName(rng, used, `天骄${slot.rank}`);
    const ageJitter = bracket.maxAge <= 120 ? rng.int(-1, 1) : rng.int(-6, 6);
    const age = Math.max(16, Math.min(bracket.maxAge - 1, slot.age + ageJitter));
    const subRealmLabel = formatSubRealm(slot.realm, slot.layer, slot.realm === 9 && slot.rank === 1);
    return {
      rank: slot.rank,
      name,
      age,
      sectName: rng.pick(sectPool).name,
      realm: slot.realm,
      layer: slot.layer,
      subRealmLabel,
      tag: slot.tag || '',
      style: rng.pick(SIGNATURE_STYLES),
      boast: rng.pick(YOUTH_BOASTS),
      enemyId: slot.enemyId,
      scaleMult: youthScaleMult(slot.realm, slot.layer, slot.rank),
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

  // 若主角骨龄跨入新世代，把上一世代封碑归档
  if (yb.activeBracketId && yb.activeBracketId !== bracket.id) {
    const prev = yb.brackets[yb.activeBracketId];
    const prevSpec = YOUTH_BRACKETS.find((b) => b.id === yb.activeBracketId);
    if (prev && prevSpec && !yb.archive[prev.bracketId]) {
      const cap = prev.boardCapacity || prevSpec.capacity;
      yb.archive[prev.bracketId] = {
        name: prevSpec.name,
        maxAge: prevSpec.maxAge,
        capacity: cap,
        crownTitle: prevSpec.crownTitle,
        bestRank: prev.bestRank || (cap + 1),
        bestAge: prev.bestAge || null,
        crowned: Boolean(prev.crowned),
      };
      if (prev.crowned) {
        game.pushRumor(`【封碑留名】你年过 ${prevSpec.maxAge} 岁告别《${prevSpec.name}》，昔年登顶「${prevSpec.crownTitle}」之名永镌碑首！`);
      } else if ((prev.bestRank || (cap + 1)) <= cap) {
        game.pushRumor(`【超龄跨代】你年过 ${prevSpec.maxAge} 岁告别《${prevSpec.name}》（曾列第 ${prev.bestRank}），踏入更残酷的《${bracket.name}》！`);
      } else {
        game.pushRumor(`【岁月催人】你已过 ${prevSpec.maxAge} 岁，未及挤进《${prevSpec.name}》前 ${cap} 强，新世代《${bracket.name}》强敌环伺！`);
      }
    }
    yb.overtakenAlert = null;
  }

  yb.activeBracketId = bracket.id;
  const existing = yb.brackets[bracket.id];
  if (!existing || existing.boardCapacity !== bracket.capacity) {
    const freshB = buildYouthRoster(game, bracket);
    if (existing?.crowned) {
      freshB.crowned = true;
      freshB.bestRank = 1;
      freshB.bestAge = existing.bestAge;
      freshB.claimedRanks = Array.from(new Set([...(existing.claimedRanks || []), 1]));
    }
    yb.brackets[bracket.id] = freshB;
  }
  return { yb, bracket, cur: yb.brackets[bracket.id], ageYears };
}

/**
 * 岁月流逝时的同代天骄动态成长与高压抢位引擎：
 * 每隔 ≥2 年触发一次（O(7) 零性能负担）：
 * 1. 榜上同代天骄随岁月真实长岁；超龄者出榜，换上更年轻的新锐黑马顶位；
 * 2. 仍在榜的妖孽会自主破境升层（严格不倒挂上席），并在五域风闻播报制造紧迫感；
 * 3. 若玩家摸鱼未及时精进，后排突破反超你的妖孽会直接抢走你的卡位、把你往后挤一档！
 */
export function tickYouthBoard(game) {
  const s = game.state;
  const c = s?.char;
  if (!s || !c || s.flags?.finished) return [];
  const { yb, bracket, cur, ageYears } = ensureYouthBoard(game);
  const elapsedMonths = (c.age || 192) - (yb.lastTickAge || 192);
  if (elapsedMonths < 24) return [];

  const deltaYears = Math.max(1, Math.floor(elapsedMonths / 12));
  yb.lastTickAge = c.age;
  const rng = game.rng;
  const sectPool = boardSectPool();
  const notes = [];
  const usedNames = new Set([c.name, ...cur.rivals.map((x) => x.name)]);
  const cap = bracket.capacity;

  // 1. 榜上妖孽同步长岁 + 超龄新旧更迭 + 自主突破
  for (let idx = 0; idx < cur.rivals.length; idx++) {
    const rv = cur.rivals[idx];
    if (cur.playerRank === rv.rank) continue;
    rv.age = (rv.age || bracket.minAge) + deltaYears;

    // 超龄离榜 -> 换上更年轻的后起之秀继续卷
    if (bracket.maxAge < 999999 && rv.age > bracket.maxAge) {
      const slot = bracket.slots.find((sl) => sl.rank === rv.rank) || bracket.slots[0];
      const oldName = rv.name;
      const freshAge = Math.max(16, Math.min(bracket.maxAge - 2, slot.age - rng.int(0, 2)));
      rv.name = pickUniqueName(rng, usedNames, `新锐${rv.rank}`);
      rv.age = freshAge;
      rv.sectName = rng.pick(sectPool).name;
      rv.realm = slot.realm;
      rv.layer = slot.layer;
      rv.subRealmLabel = formatSubRealm(rv.realm, rv.layer, rv.realm === 9 && rv.rank === 1);
      rv.style = rng.pick(SIGNATURE_STYLES);
      rv.boast = rng.pick(YOUTH_BOASTS);
      rv.scaleMult = youthScaleMult(rv.realm, rv.layer, rv.rank);
      rv.defeated = false;
      rv.bypassed = false;
      if (notes.length === 0 && rv.rank <= 5) {
        notes.push(`【骨龄榜更迭】《${bracket.name}》原第 ${rv.rank}「${oldName}」超龄出榜，${rv.sectName}年仅 ${rv.age} 岁的「${rv.name}」（${rv.subRealmLabel}）强势顶位！`);
      }
      continue;
    }

    // 自主破境（每轮至多升 1 小阶，严格不反超上一卡位导致倒挂）
    const above = idx > 0 ? cur.rivals[idx - 1] : null;
    const maxAllowedScore = above && cur.playerRank !== above.rank
      ? cultScore(above.realm, above.layer)
      : cultScore(bracket.ceilingRealm, bracket.ceilingLayer);
    const curScore = cultScore(rv.realm, rv.layer);
    const maxL = (REALMS[rv.realm]?.layers || 4) - 1;
    let nextRealm = rv.realm;
    let nextLayer = rv.layer;
    if (rv.layer < maxL) nextLayer += 1;
    else if (rv.realm < bracket.ceilingRealm) { nextRealm += 1; nextLayer = 0; }
    const nextScore = cultScore(nextRealm, nextLayer);
    const canAdvance = nextScore > curScore && nextScore <= maxAllowedScore;
    const btChance = Math.min(0.45, deltaYears * 0.06);
    if (canAdvance && rng.chance(btChance)) {
      rv.realm = nextRealm;
      rv.layer = nextLayer;
      rv.subRealmLabel = formatSubRealm(rv.realm, rv.layer, rv.realm === 9 && rv.rank === 1);
      rv.scaleMult = youthScaleMult(rv.realm, rv.layer, rv.rank);
      if (notes.length === 0 && rv.rank <= 10) {
        notes.push(`【骨龄榜急报】年仅 ${rv.age} 岁的${rv.sectName}天骄「${rv.name}」破入【${rv.subRealmLabel}】，稳居《${bracket.name}》第 ${rv.rank}！`);
      }
    }
  }

  // 2. 高压反超机制：玩家若已入榜却摸鱼滞步，每隔 ≥3 年可能被势头更猛的同代妖孽反超挤落一档卡位
  if (cur.playerRank <= cap && (c.age - (yb.lastPressureAt || 0)) >= 36) {
    const pScore = cultScore(c.realm, c.layer);
    const seatIdx = cur.rivals.findIndex((x) => x.rank === cur.playerRank);
    const seatSlot = bracket.slots.find((sl) => sl.rank === cur.playerRank) || bracket.slots[0];
    const seatScore = cultScore(seatSlot.realm, seatSlot.layer);
    const pressureChance = pScore < seatScore ? 0.55 : (pScore <= seatScore + 2 ? 0.35 : 0.12);
    if (seatIdx >= 0 && rng.chance(pressureChance)) {
      yb.lastPressureAt = c.age;
      const oldRank = cur.playerRank;
      const seat = cur.rivals[seatIdx];
      const aboveSeat = seatIdx > 0 ? cur.rivals[seatIdx - 1] : null;
      const nextLower = cur.rivals[seatIdx + 1] || null;
      const newRank = nextLower ? nextLower.rank : (cap + 1);

      const usurperAge = Math.max(16, Math.min(ageYears - rng.int(0, 2), bracket.maxAge - 1));
      const capRealm = aboveSeat ? aboveSeat.realm : bracket.ceilingRealm;
      const capLayer = aboveSeat ? aboveSeat.layer : bracket.ceilingLayer;
      const floorRealm = nextLower ? Math.max(seatSlot.realm, nextLower.realm) : seatSlot.realm;
      const floorLayer = nextLower && nextLower.realm === floorRealm
        ? Math.max(seatSlot.realm === floorRealm ? seatSlot.layer : 0, nextLower.layer)
        : (seatSlot.realm === floorRealm ? seatSlot.layer : 0);
      let uRealm = Math.min(capRealm, Math.max(floorRealm, c.realm));
      const uMaxL = (REALMS[uRealm]?.layers || 4) - 1;
      let uLayer = uRealm > floorRealm ? 0 : Math.min(uMaxL, Math.max(floorLayer, (uRealm === c.realm ? c.layer : 0)));
      if (uRealm === capRealm && uLayer > capLayer) uLayer = capLayer;

      seat.name = pickUniqueName(rng, usedNames, '后起妖孽');
      seat.age = Math.max(16, usurperAge);
      seat.sectName = rng.pick(sectPool).name;
      seat.realm = uRealm;
      seat.layer = uLayer;
      seat.subRealmLabel = formatSubRealm(uRealm, uLayer, uRealm === 9 && oldRank === 1);
      seat.style = rng.pick(SIGNATURE_STYLES);
      seat.boast = `「五域数万同代日夜苦修，你原地踏步这些年，这第 ${oldRank} 的位子该换人来坐了！」`;
      seat.scaleMult = youthScaleMult(uRealm, uLayer, oldRank);
      seat.defeated = false;
      seat.bypassed = false;
      cur.playerRank = newRank;
      const msg = `【榜位被夺！】年仅 ${seat.age} 岁的${seat.sectName}妖孽「${seat.name}」（${seat.subRealmLabel}）强势破境，竟将你从《${bracket.name}》第 ${oldRank} 挤落至${cur.playerRank <= cap ? `第 ${cur.playerRank}` : '榜外'}！`;
      yb.overtakenAlert = msg;
      notes.push(msg);
    }
  }

  for (const n of notes) game.pushRumor(n);
  return notes;
}

/** 确保当前境界的 3 关「逆伐越阶榜」已生成。 */
export function ensureUpsetBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderUpset = s.ladderUpset || {};
  if (r >= REALMS.length - 1) return { realm: r, maxed: true, stages: [], cleared: false };
  if (s.ladderUpset[r] && Array.isArray(s.ladderUpset[r].stages) && s.ladderUpset[r].stages.length === 3) {
    return s.ladderUpset[r];
  }
  const rng = game.rng;
  const sectPool = boardSectPool();
  const nextRealmName = REALMS[r + 1]?.name || '高境';
  const used = new Set([s.char.name]);
  const defs = [
    { tier: 1, label: `新晋${nextRealmName}初期散修`, enemyId: 'cultivator', scaleMult: 0.72, boast: `「刚破${nextRealmName}也是高你一整个大境，岂容下境小辈挑衅！」` },
    { tier: 2, label: `${nextRealmName}中期门户执事`, enemyId: 'sword_rogue', scaleMult: 0.88, boast: `「境界鸿沟如天堑，你真以为靠些奇遇就能跨过来？」` },
    { tier: 3, label: `${nextRealmName}后期成名宿老`, enemyId: 'jindan_elder', scaleMult: 1.04, boast: `「若能以${REALMS[r].name}之身正面胜过老夫，五域从此记你之名！」` },
  ];
  const stages = defs.map((d) => ({
    tier: d.tier,
    name: pickUniqueName(rng, used, `守关${d.tier}`),
    title: d.label,
    sectName: d.tier === 1 ? '散修名宿' : rng.pick(sectPool).name,
    style: rng.pick(SIGNATURE_STYLES),
    boast: d.boast,
    enemyId: d.enemyId,
    targetRealm: r + 1,
    scaleMult: d.scaleMult,
    cleared: false,
  }));
  s.ladderUpset[r] = { realm: r, nextRealmName, stages, crowned: false };
  return s.ladderUpset[r];
}

/** 确保当前境界的「神兵试剑榜」已生成（按真实人口规模设卡位，前十全员大圆满器修）。 */
export function ensureWeaponBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderWeapon = s.ladderWeapon || {};
  const scaleMeta = realmBoardScale(r);
  const existing = s.ladderWeapon[r];
  if (existing && existing.boardCapacity === scaleMeta.capacity && Array.isArray(existing.rivals) && existing.rivals.length === scaleMeta.seats.length) {
    return existing;
  }
  const prevCrowned = Boolean(existing?.crowned);
  const sortedSeatsAsc = [...scaleMeta.seats].sort((a, b) => a - b);
  let prevRank = scaleMeta.capacity + 1;
  if (existing?.playerRank && existing.playerRank <= 5) {
    prevRank = sortedSeatsAsc.includes(existing.playerRank)
      ? existing.playerRank
      : (sortedSeatsAsc.find((rk) => rk >= existing.playerRank) || (scaleMeta.capacity + 1));
  }
  const rng = game.rng;
  const sectPool = boardSectPool();
  const used = new Set([s.char.name]);
  const usedWeapons = new Set();
  const rivals = [];
  for (const rank of scaleMeta.seats) {
    const spec = prodigySubRealmSpec(r, rank);
    let wpn = rng.pick(SIGNATURE_WEAPONS);
    for (let k = 0; k < 12 && usedWeapons.has(wpn); k++) wpn = rng.pick(SIGNATURE_WEAPONS);
    usedWeapons.add(wpn);
    rivals.push({
      rank,
      name: pickUniqueName(rng, used, `器修${rank}`),
      sectName: rng.pick(sectPool).name,
      subRealmLabel: spec.label,
      pedigree: spec.pedigree,
      layer: spec.layer,
      weapon: wpn,
      boast: `「我以${spec.label}修为温养这口「${wpn}」数十载，且看你的法宝经不经得住一磕！」`,
      enemyId: spec.enemyId,
      scaleMult: Number((spec.scaleMult * 1.02).toFixed(2)),
      defeated: prevRank === rank ? true : false,
      bypassed: prevRank < rank ? true : false,
    });
  }
  rivals.sort((a, b) => a.rank - b.rank);
  s.ladderWeapon[r] = {
    realm: r,
    boardCapacity: scaleMeta.capacity,
    popLabel: scaleMeta.popLabel,
    playerRank: prevRank,
    crowned: prevCrowned,
    rivals,
  };
  return s.ladderWeapon[r];
}

/** 确保当前境界的 5 名「五域通缉黑榜」恶修已生成。 */
export function ensureBountyBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderBounty = s.ladderBounty || {};
  if (s.ladderBounty[r] && Array.isArray(s.ladderBounty[r].targets) && s.ladderBounty[r].targets.length === 5) {
    return s.ladderBounty[r];
  }
  const rng = game.rng;
  const used = new Set([s.char.name]);
  const usedEp = new Set();
  const bountyEnemies = ['rogue', 'blade_rogue', 'crimson_sword', 'blood_elder', 'jindan_elder'];
  const bountyMults = r === 0 ? [1.28, 1.44, 1.60, 1.76, 1.94] : [1.08, 1.18, 1.30, 1.42, 1.56];
  const targets = [];
  for (let i = 0; i < 5; i++) {
    let ep = rng.pick(OUTLAW_EPITHETS);
    for (let k = 0; k < 12 && usedEp.has(ep); k++) ep = rng.pick(OUTLAW_EPITHETS);
    usedEp.add(ep);
    const region = rng.pick(REGIONS);
    targets.push({
      idx: i,
      epithet: ep,
      name: pickUniqueName(rng, used, `凶徒${i + 1}`),
      regionName: region?.name || '南泽',
      crime: OUTLAW_CRIMES[i % OUTLAW_CRIMES.length],
      enemyId: bountyEnemies[i],
      scaleMult: bountyMults[i],
      slain: false,
    });
  }
  s.ladderBounty[r] = { realm: r, targets };
  return s.ladderBounty[r];
}

function boardSwitchChoices(currentBoard, youthAlert = false) {
  return BOARD_TABS.filter((t) => t.id !== currentBoard).map((t) => ({
    id: `tab_${t.id}`,
    label: t.id === 'youth' && youthAlert ? `切换 · ${t.name}【榜位告急！】` : `切换 · ${t.name}`,
    hint: t.id === 'bounty'
      ? '高危生死悬赏 · 斩恶修领官府重赏'
      : t.id === 'youth'
        ? '五域同龄数万人争百强 · 实时突破换代与高压抢位！'
        : t.id === 'upset'
          ? '跨大境挑战高一境守关名宿'
          : t.id === 'weapon'
            ? '以本命法宝/佩兵问剑百强兵谱（前十全大圆满）'
            : '查看本境百强/天骄金字塔排位（前十全大圆满）、踢榜或守榜',
    action: 'openTianji',
    params: { board: t.id },
    effect: t.id === 'youth' && youthAlert ? 'primary' : '',
  }));
}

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

  tickYouthBoard(game);
  const youthAlert = Boolean(s.youthBoard?.overtakenAlert);

  if (board === 'prodigy') {
    const lad = ensureLadder(game);
    const scaleMeta = realmBoardScale(r);
    const cap = lad.boardCapacity || scaleMeta.capacity;
    const myLayer = c.layer || 0;

    const rosterLines = [];
    for (const rv of lad.rivals) {
      const rankPad = `第 ${rv.rank} 名`;
      if (lad.playerRank === rv.rank) {
        rosterLines.push(`${rankPad}：【你 · ${c.name}】（${realmLabel(c)} · 当前坐镇）`);
      } else {
        const pedTag = rv.pedigree ? ` · ${rv.pedigree}` : '';
        if (rv.defeated) rosterLines.push(`${rankPad}：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}）— 已被你击败`);
        else if (rv.bypassed) rosterLines.push(`${rankPad}：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}）— 已被你越位甩在身后`);
        else rosterLines.push(`${rankPad}：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}${pedTag} · 擅${rv.style}）`);
      }
      if (rv.rank === 1 && lad.playerRank === 2 && !lad.rivals.some((x) => x.rank === 2)) {
        rosterLines.push(`第 2 名：【你 · ${c.name}】（${realmLabel(c)} · 守榜失手暂居第二，随时可夺回魁首！）`);
      }
    }

    const unbeatenAsc = lad.rivals
      .filter((rv) => !rv.defeated && !rv.bypassed && rv.rank < lad.playerRank)
      .sort((a, b) => b.rank - a.rank);
    const pickTargets = pickHighlightTargets(unbeatenAsc);

    for (const rv of pickTargets) {
      const isJump = rv !== unbeatenAsc[0];
      const layerGap = (rv.layer || 0) - myLayer;
      const tierWeight = Math.max(1, lad.rivals.length - lad.rivals.findIndex((x) => x.rank === rv.rank));
      const prize = Math.round((160 + tierWeight * 85) * Math.pow(pm, 0.5));
      const pressureTag = layerGap > 0
        ? `【越层硬撼】对方${rv.subRealmLabel}（高你 ${layerGap} 小阶）`
        : `${rv.subRealmLabel}${rv.pedigree ? `·${rv.pedigree}` : ''}`;
      choices.push({
        id: `ladder_ch_${rv.rank}`,
        label: `${isJump ? '越位直挑' : '下战书踢榜'} · 第 ${rv.rank} 名「${rv.name}」（${rv.subRealmLabel}）`,
        hint: cdLeft > 0
          ? `刚打完一场，还需 ${cdLeft} 月再下战书`
          : `三月 · ${pressureTag}${isJump ? ' · 胜则空降上位' : ''} · 彩头 ${prize.toLocaleString()} 石`,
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
          ? `应战守榜 · 迎战大圆满踢馆天骄（本境余 ${defendLeft} 次有赏）`
          : `你已稳坐「${lad.boardName}」第一人`,
        hint: defendLeft <= 0
          ? (r >= REALMS.length - 1 ? '万古绝巅再无敌手，可切往骨龄榜、试剑榜或黑榜' : '本境群雄皆已折服，破入下一大境后开启新榜')
          : defendCdLeft > 0
            ? `刚打退踢馆者，还需 ${defendCdLeft} 月才有新挑战者递帖`
            : '三月 · 迎战大圆满极境踢馆妖孽，胜则卫冕拿重赏，败或逃则榜首易主！',
        action: 'ladderDefend',
        disabled: defendLeft <= 0 || defendCdLeft > 0,
        reason: defendLeft <= 0 ? '群雄已折服' : `还需 ${defendCdLeft} 月`,
        effect: defendLeft > 0 && defendCdLeft === 0 ? 'primary' : '',
      });
    }
    const nextTarget = pickTargets[0] || null;
    const headRankText = lad.playerRank <= cap
      ? `当前名次：【${lad.boardName} · 第 ${lad.playerRank} 名 / 录 ${cap} 强】${lad.playerRank === 1 ? '（本境第一人）' : ''}`
      : `当前名次：未入前 ${cap} 强（${scaleMeta.popLabel}中，估位${estimateUnrankedStanding(c, scaleMeta)}）`;
    const taunt = nextTarget
      ? `\n\n【第 ${nextTarget.rank} 名 · ${nextTarget.name}（${nextTarget.subRealmLabel}${nextTarget.pedigree ? `·${nextTarget.pedigree}` : ''}）】${nextTarget.boast}`
      : '\n\n五域茶肆皆传你稳坐本境第一，仍有无数大圆满强手暗中磨剑欲踩你上位。';
    const repNote = lad.replacedNote ? `\n${lad.replacedNote}` : '';
    title = `${lad.boardName}（录 ${cap} 强）`;
    body = `榜单体量：${scaleMeta.popLabel}角逐 ${cap} 席（前十清一色本境大圆满，以灵根、绝学与根基分高低）\n${headRankText}${repNote}\n当前修为：${realmLabel(c)} · 战力：攻 ${game.playerAtk().toLocaleString()} / 术 ${game.playerSpellAtk().toLocaleString()} / 防 ${game.playerDef().toLocaleString()}\n\n【${lad.boardName} · 关键卡位名录】\n${rosterLines.join('\n')}${taunt}\n\n【近期五域风闻】\n${rumorLines.join('\n') || '· 近期风平浪静。'}`;
  } else if (board === 'youth') {
    const { yb, bracket, cur, ageYears } = ensureYouthBoard(game);
    const cap = cur.boardCapacity || bracket.capacity;
    const alertLine = yb.overtakenAlert ? `\n\n${yb.overtakenAlert}` : '';
    yb.overtakenAlert = null;

    const myScore = cultScore(c.realm, c.layer);
    const yearsLeft = bracket.maxAge < 999999 ? Math.max(0, bracket.maxAge - ageYears) : null;
    const topRv = cur.rivals.find((x) => x.rank === 1);
    const topScore = topRv ? cultScore(topRv.realm, topRv.layer) : 0;

    let pressureDiag;
    if (cur.playerRank === 1) {
      const ageAdv = topRv ? Math.max(0, (topRv.age || ageYears) - ageYears) : 0;
      pressureDiag = `【压尽一世天骄】你年仅 ${ageYears} 岁便在${bracket.popLabel}中杀穿百强、登顶《${bracket.name}》第 1！${ageAdv > 0 ? `比原榜首年轻 ${ageAdv} 岁，` : ''}但无数同龄妖孽正拼命冲关，原地踏步就会被挤下神坛！`;
    } else if (cur.playerRank <= cap) {
      pressureDiag = `【惨烈角逐】你 ${ageYears} 岁（${realmLabel(c)}）暂列《${bracket.name}》第 ${cur.playerRank} / ${cap} 名！${yearsLeft != null ? `距超龄封碑余 ${yearsLeft} 年，` : ''}前排皆是绝世妖孽，身后数万人正虎视眈眈！`;
    } else if (topRv && myScore < topScore - 4) {
      pressureDiag = `【窒息压迫 · 警讯】${bracket.popLabel}同台角逐 ${cap} 席！你如今 ${ageYears} 岁（${realmLabel(c)}，估位${estimateYouthUnrankedStanding(c, bracket)}），而榜首「${topRv.name}」仅 ${topRv.age} 岁已【${topRv.subRealmLabel}】！${yearsLeft != null ? `距超龄封碑仅剩 ${yearsLeft} 年，` : ''}再不拼命破境，连前 ${cap} 强的门都摸不到！`;
    } else {
      pressureDiag = `【叩关入榜】你如今 ${ageYears} 岁（${realmLabel(c)}，${estimateYouthUnrankedStanding(c, bracket)}）。${yearsLeft != null ? `距超龄封碑余 ${yearsLeft} 年，` : ''}挑落守门天骄即可跻身《${bracket.name}》！`;
    }

    const rosterLines = cur.rivals.map((rv) => {
      if (cur.playerRank === rv.rank) {
        return `第 ${rv.rank} 名：【你 · ${c.name}】（${ageYears}岁 · ${realmLabel(c)} · 当前坐镇）`;
      }
      const gap = (rv.realm || 0) - r;
      const dangerTag = gap > 0 ? ` · 高你${gap}大境` : ((rv.layer || 0) > (c.layer || 0) ? ` · 高${rv.layer - (c.layer || 0)}小阶` : '');
      const tagStr = rv.tag ? ` · ${rv.tag}` : '';
      const stateTag = rv.defeated ? ' — 曾败于你手' : (rv.bypassed ? ' — 已被你越位甩开' : '');
      return `第 ${rv.rank} 名：${rv.name}（${rv.age}岁 · ${rv.subRealmLabel}${tagStr} · ${rv.sectName}${dangerTag}）${stateTag}`;
    });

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

    const archiveLines = Object.values(yb.archive || {}).map((ar) => (
      ar.crowned
        ? `· ${ar.name}（≤${ar.maxAge}岁）：登顶第 1 · 永镌称号「${ar.crownTitle}」`
        : ar.bestRank <= (ar.capacity || 100)
          ? `· ${ar.name}（≤${ar.maxAge}岁）：最高第 ${ar.bestRank} 名${ar.bestAge ? `（${ar.bestAge}岁）` : ''}`
          : `· ${ar.name}（≤${ar.maxAge}岁）：未曾挤入前 ${ar.capacity || 100} 强`
    ));

    const nextRival = pickTargets[0] || null;
    title = `${bracket.name} · 骨龄榜（${bracket.maxAge < 999999 ? `≤${bracket.maxAge}岁` : '万古共争'} · 录 ${cap} 强）`;
    body = `${bracket.desc}\n\n${pressureDiag}${alertLine}\n\n【${bracket.name} · 关键席位（真实骨龄 · 境界绝不缩水 · 随岁月突破抢位）】\n${rosterLines.join('\n')}${nextRival ? `\n\n【第 ${nextRival.rank} 名 · ${nextRival.name}（${nextRival.age}岁）】${nextRival.boast}` : '\n\n你已压服当代全部绝世妖孽！'}${archiveLines.length ? `\n\n【历代骨龄封碑录】\n${archiveLines.join('\n')}` : ''}`;
  } else if (board === 'upset') {
    const up = ensureUpsetBoard(game);
    title = `五域逆伐越阶榜 · ${REALMS[r].name}境`;
    if (up.maxed) {
      body = `你已证得【真仙】果位，立于五域绝巅，世间再无高你一境的守关之人。\n\n可前往「万古真仙九尊谱」「万古神话榜」「神兵试剑榜」或「五域通缉黑榜」继续试锋。`;
    } else {
      const stageLines = up.stages.map((st) => (
        st.cleared
          ? `第 ${st.tier} 关：${st.name}（${st.title} · ${st.sectName}）— 【已逆伐】`
          : `第 ${st.tier} 关：${st.name}（${st.title} · ${st.sectName} · 擅${st.style}）`
      ));
      for (const st of up.stages) {
        if (st.cleared) continue;
        const prize = Math.round((320 + st.tier * 220) * Math.pow(pm, 0.55));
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
    const rosterLines = wb.rivals.map((rv) => {
      if (wb.playerRank === rv.rank) return `器榜第 ${rv.rank}：【你 · ${c.name}】${ready ? `（${realmLabel(c)} · 持${playerWeaponLabel(c)}）` : '（暂未佩兵）'}`;
      if (rv.defeated) return `器榜第 ${rv.rank}：${rv.name}（${rv.subRealmLabel} · 持「${rv.weapon}」）— 已折锋认负`;
      if (rv.bypassed) return `器榜第 ${rv.rank}：${rv.name}（${rv.subRealmLabel} · 持「${rv.weapon}」）— 已被你越位压下`;
      return `器榜第 ${rv.rank}：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}${rv.pedigree ? `·${rv.pedigree}` : ''} · 持「${rv.weapon}」）`;
    });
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
    title = `五域兵器谱 · 神兵试剑榜（${REALMS[r].name}境 · 录 ${cap} 强）`;
    body = `当前佩兵：${playerWeaponLabel(c)}\n当前器榜排位：${wb.playerRank <= cap ? `第 ${wb.playerRank} / ${cap} 名` : `未入前 ${cap} 强`}\n\n【本境器榜关键席位（前十清一色本境大圆满器修）】\n${rosterLines.join('\n')}\n\n${pickTargets.length ? `【器榜第 ${pickTargets[0].rank} · ${pickTargets[0].name}（${pickTargets[0].subRealmLabel}）】${pickTargets[0].boast}` : '你已压服本境全部神兵名家，锋芒独绝！'}`;
  } else {
    // board === 'bounty'
    const bb = ensureBountyBoard(game);
    const evilPc = SECT_BY_ID[c.sectId]?.align === '邪';
    const targetLines = bb.targets.map((tg, i) => (
      tg.slain
        ? `${i + 1}. 【已伏诛】${tg.epithet}·${tg.name}（原窜扰${tg.regionName}）`
        : `${i + 1}. 【悬赏】${tg.epithet}·${tg.name}（${tg.regionName} · ${tg.crime}）`
    ));
    const alive = bb.targets.filter((t) => !t.slain);
    for (const tg of alive) {
      const rewardStones = Math.round((280 + tg.idx * 130) * Math.pow(pm, 0.55));
      choices.push({
        id: `bounty_ch_${tg.idx}`,
        label: `揭榜追凶 · 斩「${tg.epithet}·${tg.name}」`,
        hint: bountyCdLeft > 0
          ? `刚清剿一名凶徒，还需 ${bountyCdLeft} 月再揭新榜`
          : `二月 · 【生死斗法·慎入】战败危及性命 · 赏银 ${rewardStones.toLocaleString()} 石 + 高额声望${c.sectId ? ' + 贡献' : ''}`,
        action: 'ladderChallenge',
        params: { board: 'bounty', idx: tg.idx },
        disabled: bountyCdLeft > 0,
        reason: `还需 ${bountyCdLeft} 月`,
        effect: tg === alive[0] ? 'primary' : '',
      });
    }
    title = `五域通缉黑榜 · 生死悬赏（${REALMS[r].name}境）`;
    body = `${evilPc ? '州府悬红满街贴着这帮惹祸精的画像——管他正邪，杀完拿赏钱才叫实在。' : '州府与各大门户联名悬赏的本境凶徒，个个心狠手辣。揭榜即是生死搏杀，非擂台点到为止，量力而行！'}\n\n【本境黑榜五凶】\n${targetLines.join('\n')}\n\n${alive.length ? `尚余 ${alive.length}/5 名凶徒在逃。` : '本境通缉黑榜已清剿一空，州府记你大功！'}`;
  }

  choices.push(...boardSwitchChoices(board, youthAlert));
  choices.push({ id: 'back_city', label: '离开榜单', hint: '回市集坊间', action: 'openCity' });

  return {
    id: 'tianji',
    title,
    text: body,
    choices,
    subhub: true,
  };
}

export function startLadderChallenge(game, params = {}) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const board = params.board || 'prodigy';
  const pm = REALMS[r]?.powerMult || 1;

  // ==================== 1. 同境天骄榜（百强/金字塔卡位 · 前十全大圆满） ====================
  if (board === 'prodigy') {
    const rank = Number(params.rank);
    const lad = ensureLadder(game);
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const target = lad.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < lad.playerRank);
    if (!target) return { error: '该榜位已拿下或已越过' };

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const nextAsc = lad.rivals.filter((x) => !x.defeated && !x.bypassed && x.rank < lad.playerRank).sort((a, b) => b.rank - a.rank)[0];
    const isJump = Boolean(nextAsc && target.rank < nextAsc.rank);
    const layerGap = (target.layer || 0) - (c.layer || 0);
    const isSubUpset = r === 0 ? layerGap >= 2 : layerGap >= 1;
    const tierWeight = Math.max(1, lad.rivals.length - lad.rivals.findIndex((x) => x.rank === target.rank));
    const prizeStones = Math.round((160 + tierWeight * 85) * Math.pow(pm, 0.5));
    const prizeRep = 45 + tierWeight * 20 + r * 12 + (isJump ? 45 : 0) + (isSubUpset ? 35 : 0);
    const prizeExp = r >= REALMS.length - 1 ? 0 : Math.round(monthlyExp(s) * (1.4 + tierWeight * 0.2));
    const isCrown = target.rank === 1;
    const firstCrown = isCrown && !lad.crowned;
    const crownTitle = CROWN_TITLES[Math.min(CROWN_TITLES.length - 1, r)];

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: r,
      scaleMult: target.scaleMult,
      realmLabel: target.subRealmLabel,
      isDemon: false,
      nonLethal: true,
      displayName: `${lad.boardName}第${target.rank}·${target.name}`,
      desc: `${target.sectName}出身的【${target.subRealmLabel}${target.pedigree ? `·${target.pedigree}` : ''}】天骄，擅使${target.style}。${target.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'prodigy' },
      win: {
        text: isCrown
          ? (firstCrown
            ? `最后一击尘埃落定！【${target.subRealmLabel}】魁首「${target.name}」踉跄倒退三步，手中兵刃脱手落地。${isSubUpset ? `你竟以${realmLabel(c)}之身硬生生越层掀翻了${target.subRealmLabel}极境榜首！` : (isJump ? '你竟直接越位挑落大圆满榜首，一步登天！' : '')}满场观战修士沉默两息，旋即爆出冲天喝彩——从今日起，【${lad.boardName}】第一人的位置，刻上了「${c.name}」的名字！`
            : `你一鼓作气击退【${target.subRealmLabel}】「${target.name}」，当众夺回【${lad.boardName}】第一宝座！满场喝彩雷动，失而复得的榜首更显威严！`)
          : `你硬生生破开【${target.subRealmLabel}】「${target.name}」的${target.style}，当众将其逼出青石擂台！${isSubUpset ? `以${realmLabel(c)}跨小阶逆伐${target.subRealmLabel}，满座哗然！` : (isJump ? '越位空降高位，满座哗然！' : '')}坊间录事提笔划去旧名，将「${c.name}」写上【${lad.boardName} · 第 ${target.rank} 名】！`,
        ladderWin: { board: 'prodigy', realm: r, rank: target.rank, targetName: target.name, subRealmLabel: target.subRealmLabel, boardName: lad.boardName, isCrown, firstCrown, crownTitle, isJump, isSubUpset },
        effects: {
          stones: prizeStones + (firstCrown ? Math.round(prizeStones * 0.8) : 0),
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

  // ==================== 2. 五域骨龄天骄榜（数万同龄争百强 · 绝不缩水） ====================
  if (board === 'youth') {
    if ((s.youthCdUntil || 0) > c.age) return { error: `刚争锋过一场，还需 ${s.youthCdUntil - c.age} 月` };
    const { bracket, cur, ageYears } = ensureYouthBoard(game);
    const rank = Number(params.rank);
    const target = cur.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < cur.playerRank);
    if (!target) return { error: '该骨龄榜席位已拿下或已越过' };

    const lines = advanceMonths(s, 2, game.rng);
    s.youthCdUntil = c.age + 4;
    const nextAsc = cur.rivals.filter((x) => !x.defeated && !x.bypassed && x.rank < cur.playerRank).sort((a, b) => b.rank - a.rank)[0];
    const isJump = Boolean(nextAsc && target.rank < nextAsc.rank);
    const realmGap = (target.realm || 0) - r;
    const isRealmUpset = realmGap > 0;
    const isYounger = ageYears < target.age;
    const alreadyClaimed = (cur.claimedRanks || []).includes(target.rank);
    const isCrown = target.rank === 1;
    const firstCrown = isCrown && !cur.crowned;
    const tierWeight = Math.max(1, cur.rivals.length - cur.rivals.findIndex((x) => x.rank === target.rank));
    const targetPm = REALMS[target.realm || 0]?.powerMult || pm;
    const baseStones = Math.round((220 + tierWeight * 110) * Math.pow(targetPm, 0.5));
    const prizeStones = alreadyClaimed ? Math.round(baseStones * 0.35) : baseStones + (isRealmUpset ? Math.round(baseStones * 0.45) : 0);
    const prizeRep = (alreadyClaimed ? 40 : 75 + tierWeight * 28) + (isRealmUpset ? 95 : 0) + (isYounger ? 45 : 0);
    const prizeExp = r >= REALMS.length - 1 ? 0 : Math.round(monthlyExp(s) * (alreadyClaimed ? 0.9 : (1.9 + tierWeight * 0.25 + (isRealmUpset ? 1.0 : 0))));

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: target.realm,
      scaleMult: target.scaleMult,
      realmLabel: `${target.age}岁·${target.subRealmLabel}`,
      isDemon: false,
      nonLethal: true,
      displayName: `${bracket.name}第${target.rank}·${target.name}`,
      desc: `${target.sectName}年仅 ${target.age} 岁的【${target.subRealmLabel}${target.tag ? `·${target.tag}` : ''}】绝世妖孽，擅使${target.style}。${target.boast}`,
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
        text: `窒息般的同代压迫！「${target.name}」（${target.age}岁·${target.subRealmLabel}）一招${target.style}直接破开你的防线将你轰飞。对方俯视着你冷笑：「五域数万同龄人里杀出来的位子，你这点修为也敢来碰？等你追上我的背影再说罢！」\n\n这股耻辱如烈火灼心，反倒逼出你几分拼命苦修的狠劲！`,
        effects: {
          hp: Math.max(10, Math.round(c.maxHp * 0.16)),
          ...(r < REALMS.length - 1 ? { exp: Math.round(monthlyExp(s) * 1.15) } : {}),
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

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const prizeStones = Math.round((320 + st.tier * 220) * Math.pow(pm, 0.55));
    const prizeRep = 90 + st.tier * 45 + r * 18;
    const prizeExp = Math.round(monthlyExp(s) * (2.2 + st.tier * 0.45));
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
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.15)), exp: Math.round(monthlyExp(s) * 1.1), injury: 2 },
        returnTo: 'tianji',
        returnMeta: { board: 'upset' },
      },
    }, {
      lines: [...lines, `【逆伐越阶】你以${REALMS[r].name}修为向${up.nextRealmName}境「${st.name}」递出越阶战书，四座皆惊！`],
    });
  }

  // ==================== 4. 神兵试剑榜（五域兵器谱 · 前十全大圆满） ====================
  if (board === 'weapon') {
    if (!hasWeaponReady(c)) return { error: '请先在洞府祭炼本命法宝或备妥攻击法器，再来试剑器榜' };
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const wb = ensureWeaponBoard(game);
    const rank = Number(params.rank);
    const target = wb.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < wb.playerRank);
    if (!target) return { error: '该器榜席位已拿下或已越过' };

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const nextAsc = wb.rivals.filter((x) => !x.defeated && !x.bypassed && x.rank < wb.playerRank).sort((a, b) => b.rank - a.rank)[0];
    const isJump = Boolean(nextAsc && target.rank < nextAsc.rank);
    const isCrown = target.rank === 1;
    const matId = WEAPON_MATS[Math.min(WEAPON_MATS.length - 1, r)];
    const matName = ITEM_BY_ID[matId]?.name || '灵材';
    const tierWeight = Math.max(1, wb.rivals.length - wb.rivals.findIndex((x) => x.rank === target.rank));
    const prizeStones = Math.round((150 + tierWeight * 80) * Math.pow(pm, 0.5));
    const prizeRep = 42 + tierWeight * 18 + r * 12;
    const crownTitle = WEAPON_CROWN_TITLES[Math.min(WEAPON_CROWN_TITLES.length - 1, r)];

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: r,
      scaleMult: target.scaleMult,
      realmLabel: target.subRealmLabel,
      isDemon: false,
      nonLethal: true,
      displayName: `器榜第${target.rank}·${target.name}`,
      desc: `${target.sectName}器修名家（${target.subRealmLabel}${target.pedigree ? `·${target.pedigree}` : ''}），手执「${target.weapon}」。${target.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'weapon' },
      win: {
        text: `锵然金铁交鸣震彻擂台！你的${playerWeaponLabel(c)}硬生生压弯了「${target.name}」（${target.subRealmLabel}）的「${target.weapon}」，对方虎口震裂，抱拳叹服：「好锋芒，这器榜第 ${target.rank} 的位置归阁下了！」临别还依约奉上一块祭炼珍材「${matName}」。`,
        ladderWin: { board: 'weapon', realm: r, rank: target.rank, targetName: target.name, weapon: target.weapon, isCrown, crownTitle, isJump },
        effects: {
          stones: prizeStones,
          items: [matId],
          reputation: prizeRep + (isCrown ? 95 : 0),
          lawExp: 18 + tierWeight * 5,
          lawId: 'sword',
          ...(isCrown ? { title: crownTitle } : {}),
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
    s.bountyCdUntil = c.age + 3;
    const evilPc = SECT_BY_ID[c.sectId]?.align === '邪';
    const rewardStones = Math.round((280 + tg.idx * 130) * Math.pow(pm, 0.55));
    const rewardRep = 55 + tg.idx * 18 + r * 12;
    const rewardContrib = c.sectId ? 120 + tg.idx * 45 + r * 35 : 0;
    const bonusItem = tg.idx >= 3 ? 'pozhang_dan' : (tg.idx >= 1 ? 'dahuan_dan' : 'juling_dan');

    return game.startCombat({
      enemy: tg.enemyId,
      matchRealm: r,
      scaleMult: tg.scaleMult,
      isDemon: true,
      displayName: `黑榜凶徒·${tg.epithet}${tg.name}`,
      desc: `窜扰${tg.regionName}的通缉恶修（${tg.crime}），见你揭榜而来，二话不说便下死手！`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'bounty' },
      win: {
        text: evilPc
          ? `生死搏杀尘埃落定，「${tg.epithet}·${tg.name}」伏诛倒地！你顺手搜光对方家当，拎着腰牌去州府换了赏银——管他什么正邪规矩，黑吃黑领官府的钱照样痛快！`
          : `一番恶战，作恶多端的「${tg.epithet}·${tg.name}」终被你当场格杀！你持信物赴州府销榜领赏，满街百姓拍手称快，官府与门户皆记你一笔实打实的功绩。`,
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
      lines: [...lines, `【生死悬赏】你在${tg.regionName}荒道截住黑榜恶修「${tg.epithet}·${tg.name}」——此战不留活口！`],
    });
  }

  return { error: '未知榜单类型' };
}

/** 登顶天骄榜后「应战守榜」：每 36 月迎战本境大圆满踢馆者（每境领赏封顶 3 次；战败/逃跑则榜首易主）。 */
export function startLadderDefend(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  const lad = ensureLadder(game);
  if (lad.playerRank !== 1) return { error: '尚未登顶本境第一，无需守榜' };
  if ((lad.defendWins || 0) >= 3) return { error: '本境同辈皆已折服，无人再敢踢馆' };
  if ((s.ladderDefendCdUntil || 0) > c.age) return { error: `刚打退踢馆者，还需 ${s.ladderDefendCdUntil - c.age} 月` };

  const rng = game.rng;
  const sectPool = boardSectPool();
  const used = new Set([c.name, ...lad.rivals.map((x) => x.name)]);
  const peakSpec = prodigySubRealmSpec(r, 1);
  const challenger = {
    name: pickUniqueName(rng, used, '踢馆新秀'),
    sectName: rng.pick(sectPool).name,
    style: rng.pick(SIGNATURE_STYLES),
    subRealmLabel: peakSpec.label,
    pedigree: peakSpec.pedigree,
  };

  const lines = advanceMonths(s, 3, rng);
  s.ladderDefendCdUntil = c.age + 36;
  const pm = REALMS[r]?.powerMult || 1;
  const prizeStones = Math.round((360 + (lad.defendWins || 0) * 130) * Math.pow(pm, 0.5));
  const prizeRep = 90 + r * 18;

  return game.startCombat({
    enemy: 'jindan_elder',
    matchRealm: r,
    scaleMult: Number((peakSpec.scaleMult + (lad.defendWins || 0) * 0.06).toFixed(2)),
    realmLabel: peakSpec.label,
    isDemon: false,
    nonLethal: true,
    displayName: `踢馆天骄·${challenger.name}`,
    desc: `${challenger.sectName}新崛起的【${peakSpec.label}·${peakSpec.pedigree}】妖孽，专程携战帖上门挑战你的「${lad.boardName}」第一宝座，擅使${challenger.style}。`,
    returnToOnFlee: 'tianji',
    returnMetaOnFlee: { board: 'prodigy' },
    onFleeLoseDefend: { realm: r, challenger },
    win: {
      text: `你稳立擂台中央，硬接【${peakSpec.label}】「${challenger.name}」的杀招后反手一击将其震出圈外！满城观战者齐声喝彩——你第 ${(lad.defendWins || 0) + 1} 次卫冕成功，「${lad.boardName}」第一人之威愈发无可撼动！`,
      ladderWin: { board: 'defend', realm: r, targetName: challenger.name, boardName: lad.boardName },
      effects: {
        stones: prizeStones,
        reputation: prizeRep,
        ...(r < REALMS.length - 1 ? { exp: Math.round(monthlyExp(s) * 1.8) } : {}),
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
      effects: { hp: Math.max(10, Math.round(c.maxHp * 0.25)), injury: 1 },
      returnTo: 'tianji',
      returnMeta: { board: 'prodigy' },
    },
  }, {
    lines: [...lines, `【卫冕守榜】${challenger.sectName}【${peakSpec.label}】天骄「${challenger.name}」登门递帖，欲夺你「${lad.boardName}」榜首之位！`],
  });
}
