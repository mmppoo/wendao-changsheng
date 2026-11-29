/**
 * 五域五大可挑战榜单体系（v8.8）：
 *
 * 1. 同境天骄榜（prodigy）：十境各有 5 位同境天骄，严格按「小境界阶梯」排位——
 *    第 1 名永远是本大境的「最高阶大圆满」（炼气九层大圆满 / 筑基大圆满 / 结丹大圆满……），
 *    绝不迁就玩家当前小层！初入本境直挑榜首面临实打实的跨小境压迫，支持稳步踢榜或越位直挑；
 *    登顶第一后每 36 月开放「应战守榜」（每境领赏封顶 3 次，失手/逃跑则榜首易主）。
 * 2. 五域骨龄天骄榜（youth · 激烈高压争锋）：按真实骨龄划分五大世代（≤50岁五域潜龙榜 /
 *    51–120岁百岁青云榜 / 121–350岁三百载真君榜 / 351–1200岁千载绝代榜 / 1200岁+万古神话榜）。
 *    对手不按玩家境界缩水，真吃跨大境威压；同代妖孽随游戏年份真实变老、突破、超龄换代，
 *    玩家摸鱼还会被后起妖孽反超挤掉榜位并全五域通报！超龄自动封碑归档，以幼伐长/登顶赐绝世称号。
 * 3. 逆伐越阶榜（upset）：真仙以下开放，3 位高一大境守关名宿，真吃高一境压制硬碰硬验金石，
 *    非致死重伤退场，打通三关得一次性专属越阶称号与厚赏。
 * 4. 神兵试剑榜（weapon）：五域兵器谱，需至少祭炼 1 阶本命法宝或持有攻击法器方可问剑，
 *    5 位按小境界阶梯排位的器修名家（榜首亦为本境大圆满），胜赠本命法宝祭炼珍材与一次性魁首称号。
 * 5. 五域通缉黑榜（bounty）：每境 5 名高危通缉恶修/悍匪，真生死斗法（战败无保护，慎入），
 *    高额赏金+声望+宗门贡献（魔门弟子自动切为「黑吃黑」文案），杀清即止绝不重刷。
 *
 * 严格防刷与逻辑铁律：
 * - 前四榜均标记 nonLethal: true（点到为止不碎护心符、不计击杀、不发斩杀假传闻、不伪造擂台胜场）。
 * - 骨龄榜每世代每席位首次击败奖仅领一次（claimedRanks），被反超后重夺给复仇声望与薄利，杜绝掉榜刷奖。
 * - 100% 宁朝五域专名，零旧世界禁用词。
 */
import { REALMS, realmLabel } from '../data/realms.js';
import { SECTS, SECT_BY_ID } from '../data/sects.js';
import { REGIONS } from '../data/regions.js';
import { ITEM_BY_ID } from '../data/items.js';
import { PROVOKER_SURNAMES, PROVOKER_GIVENS } from '../data/faceSlapScenarios.js';
import { advanceMonths, monthlyExp } from './state.js';

const BOARD_NAMES = [
  '青石新锐榜', '南泽潜龙榜', '五域结丹榜', '玄黄元婴榜',
  '五域化神榜', '苍穹炼虚榜', '山海合体榜', '大乘风云录', '渡劫天骄谱', '万古真仙谱',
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
  '「同境之内，能接我十招者屈指可数。」',
  '「榜单前五的位置，不是随便哪个初入本境的小修能碰瓷的。」',
  '「想踩着我的名字扬名？先修到本境高阶再来递战书罢！」',
  '「听说近来有匹黑马？正好拿你当我的磨刀石。」',
  '「五域同辈，除了榜首那位大圆满，其余皆土鸡瓦狗。」',
];

const YOUTH_BOASTS = [
  '「同龄人里能追上我背影的，五域加起来不过一手之数。」',
  '「修行讲究趁早！等你熬到我这境界，我早就破入下一重天了。」',
  '「骨龄相仿，境界却差着一截——这就是天骄与凡夫的云泥之别！」',
  '「超龄之前拿不下榜首，这辈子便只能仰望我们的名字了。」',
  '「敢来争骨龄榜前席？且看你撑不撑得过我三招！」',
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
 * 五域骨龄天骄榜五大世代：按真实岁数划分，对手境界绝不迁就玩家当前修为，
 * 且随岁月真实增长年龄、突破小阶与换代，营造强烈同代内卷压迫感。
 */
export const YOUTH_BRACKETS = [
  {
    id: 'b50', name: '五域潜龙榜', maxAge: 50, minAge: 16,
    ceilingRealm: 1, ceilingLayer: 3,
    crownTitle: '少年至尊', crownAttrs: { 道心: 3, 悟性: 2, 气运: 2 },
    desc: '五域五十岁以下少年天骄争锋榜！三十余岁筑基、四十余岁筑基大圆满的宗门妖孽高悬榜首，超龄即封碑出榜！',
    slots: [
      { rank: 7, age: 20, realm: 0, layer: 5, enemyId: 'cultivator' },
      { rank: 6, age: 24, realm: 0, layer: 6, enemyId: 'blade_rogue' },
      { rank: 5, age: 28, realm: 0, layer: 7, enemyId: 'blade_rogue' },
      { rank: 4, age: 32, realm: 0, layer: 8, enemyId: 'sword_rogue' },
      { rank: 3, age: 36, realm: 1, layer: 0, enemyId: 'sword_rogue' },
      { rank: 2, age: 41, realm: 1, layer: 2, enemyId: 'crimson_sword' },
      { rank: 1, age: 46, realm: 1, layer: 3, enemyId: 'jindan_elder' },
    ],
  },
  {
    id: 'b120', name: '百岁青云榜', maxAge: 120, minAge: 51,
    ceilingRealm: 2, ceilingLayer: 3,
    crownTitle: '百岁无双', crownAttrs: { 道心: 3, 悟性: 2, 根骨: 2 },
    desc: '百廿载骨龄内的五域黄金一代！筑基大圆满仅列中游，前四席清一色百岁结丹乃至结丹大圆满绝世妖孽！',
    slots: [
      { rank: 7, age: 58, realm: 1, layer: 1, enemyId: 'cultivator' },
      { rank: 6, age: 66, realm: 1, layer: 2, enemyId: 'blade_rogue' },
      { rank: 5, age: 74, realm: 1, layer: 3, enemyId: 'blade_rogue' },
      { rank: 4, age: 82, realm: 2, layer: 0, enemyId: 'sword_rogue' },
      { rank: 3, age: 92, realm: 2, layer: 1, enemyId: 'sword_rogue' },
      { rank: 2, age: 102, realm: 2, layer: 2, enemyId: 'crimson_sword' },
      { rank: 1, age: 112, realm: 2, layer: 3, enemyId: 'jindan_elder' },
    ],
  },
  {
    id: 'b350', name: '三百载真君榜', maxAge: 350, minAge: 121,
    ceilingRealm: 4, ceilingLayer: 2,
    crownTitle: '半千独尊', crownAttrs: { 道心: 4, 悟性: 2, 神识: 2 },
    desc: '三百五十载骨龄内的绝代真君谱！三百年结婴仅够登榜，榜首已是触及化神中期的震世怪胎！',
    slots: [
      { rank: 7, age: 148, realm: 2, layer: 3, enemyId: 'cultivator' },
      { rank: 6, age: 178, realm: 3, layer: 0, enemyId: 'blade_rogue' },
      { rank: 5, age: 210, realm: 3, layer: 1, enemyId: 'blade_rogue' },
      { rank: 4, age: 245, realm: 3, layer: 2, enemyId: 'sword_rogue' },
      { rank: 3, age: 278, realm: 3, layer: 3, enemyId: 'sword_rogue' },
      { rank: 2, age: 308, realm: 4, layer: 0, enemyId: 'crimson_sword' },
      { rank: 1, age: 332, realm: 4, layer: 1, enemyId: 'jindan_elder' },
    ],
  },
  {
    id: 'b1200', name: '千载绝代榜', maxAge: 1200, minAge: 351,
    ceilingRealm: 6, ceilingLayer: 3,
    crownTitle: '千古妖孽', crownAttrs: { 道心: 4, 神识: 3, 气运: 2 },
    desc: '千二百载骨龄内的顶尖大能争锋录！化神大圆满垫底，炼虚、合体妖孽云集，稍慢一步便被甩开百年！',
    slots: [
      { rank: 7, age: 440, realm: 4, layer: 3, enemyId: 'cultivator' },
      { rank: 6, age: 560, realm: 5, layer: 0, enemyId: 'blade_rogue' },
      { rank: 5, age: 690, realm: 5, layer: 2, enemyId: 'blade_rogue' },
      { rank: 4, age: 820, realm: 5, layer: 3, enemyId: 'sword_rogue' },
      { rank: 3, age: 950, realm: 6, layer: 0, enemyId: 'sword_rogue' },
      { rank: 2, age: 1060, realm: 6, layer: 2, enemyId: 'crimson_sword' },
      { rank: 1, age: 1150, realm: 6, layer: 3, enemyId: 'jindan_elder' },
    ],
  },
  {
    id: 'b99999', name: '万古神话榜', maxAge: 999999, minAge: 1201,
    ceilingRealm: 9, ceilingLayer: 0,
    crownTitle: '万古第一骄', crownAttrs: { 道心: 5, 悟性: 3, 根骨: 3 },
    desc: '跨越千载岁月的五域绝巅共争榜！古今活化石与后世绝代妖孽同台较量，非大乘渡劫乃至真仙绝顶者难列其名！',
    slots: [
      { rank: 7, age: 1450, realm: 7, layer: 1, enemyId: 'cultivator' },
      { rank: 6, age: 1750, realm: 7, layer: 3, enemyId: 'blade_rogue' },
      { rank: 5, age: 2150, realm: 8, layer: 0, enemyId: 'blade_rogue' },
      { rank: 4, age: 2650, realm: 8, layer: 2, enemyId: 'sword_rogue' },
      { rank: 3, age: 3200, realm: 8, layer: 3, enemyId: 'sword_rogue' },
      { rank: 2, age: 4200, realm: 9, layer: 0, enemyId: 'crimson_sword' },
      { rank: 1, age: 5800, realm: 9, layer: 0, enemyId: 'jindan_elder' },
    ],
  },
];

export function boardNameForRealm(realm = 0) {
  return BOARD_NAMES[Math.max(0, Math.min(BOARD_NAMES.length - 1, realm | 0))];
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
 * 同境榜（天骄榜 / 兵器谱）五强的小境界阶梯：
 * 绝不按玩家当前小层缩水——第 1 名永远是本大境的最高阶大圆满！
 */
export function prodigySubRealmSpec(realm, rank) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  const rk = Math.max(1, Math.min(5, rank | 0));
  if (r === 0) {
    const table = {
      5: { label: '炼气五层', layer: 4, scaleMult: 1.35, enemyId: 'cultivator' },
      4: { label: '炼气六层', layer: 5, scaleMult: 1.46, enemyId: 'blade_rogue' },
      3: { label: '炼气七层', layer: 6, scaleMult: 1.58, enemyId: 'sword_rogue' },
      2: { label: '炼气八层', layer: 7, scaleMult: 1.72, enemyId: 'crimson_sword' },
      1: { label: '炼气九层大圆满', layer: 8, scaleMult: 1.92, enemyId: 'jindan_elder' },
    };
    return table[rk];
  }
  if (r === 9) {
    const table = {
      5: { label: '真仙初成', layer: 0, scaleMult: 1.14, enemyId: 'cultivator' },
      4: { label: '真仙中阶', layer: 0, scaleMult: 1.24, enemyId: 'blade_rogue' },
      3: { label: '真仙高阶', layer: 0, scaleMult: 1.36, enemyId: 'sword_rogue' },
      2: { label: '真仙巅峰', layer: 0, scaleMult: 1.50, enemyId: 'crimson_sword' },
      1: { label: '真仙大圆满·绝顶', layer: 0, scaleMult: 1.66, enemyId: 'jindan_elder' },
    };
    return table[rk];
  }
  const rn = REALMS[r].name;
  const table = {
    5: { label: `${rn}中期`, layer: 1, scaleMult: 1.12, enemyId: 'cultivator' },
    4: { label: `${rn}中期巅峰`, layer: 1, scaleMult: 1.20, enemyId: 'blade_rogue' },
    3: { label: `${rn}后期`, layer: 2, scaleMult: 1.30, enemyId: 'sword_rogue' },
    2: { label: `${rn}后期巅峰`, layer: 2, scaleMult: 1.42, enemyId: 'crimson_sword' },
    1: { label: `${rn}大圆满`, layer: 3, scaleMult: 1.56, enemyId: 'jindan_elder' },
  };
  return table[rk];
}

/** 骨龄天骄榜敌手的真实小境界倍率（与 powerCurve 的 layer 成长严格对齐，榜首额外带妖孽威压）。 */
export function youthScaleMult(realm, layer = 0, rank = 5) {
  const r = Math.max(0, Math.min(REALMS.length - 1, realm | 0));
  const l = Math.max(0, layer | 0);
  const layerFactor = r === 0 ? (1 + l * 0.1) : (r === 9 ? (rank === 1 ? 1.54 : 1.28) : (1 + l * 0.12));
  const rankBonus = rank === 1 ? 0.14 : rank === 2 ? 0.08 : rank === 3 ? 0.04 : 0;
  return Number((layerFactor + rankBonus).toFixed(2));
}

export function youthBracketForAge(ageYears) {
  const y = Math.max(16, Number(ageYears) || 16);
  return YOUTH_BRACKETS.find((b) => y <= b.maxAge) || YOUTH_BRACKETS[YOUTH_BRACKETS.length - 1];
}

function cultScore(realm, layer) {
  return (realm || 0) * 10 + (layer || 0);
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

/** 确保当前境界的 5 人同境天骄榜已生成，按小境界阶梯标定（榜首必大圆满）并动态同步宿敌生死状态。 */
export function ensureLadder(game) {
  const s = game.state;
  const c = s.char;
  const r = c.realm || 0;
  s.ladder = s.ladder || {};
  const rng = game.rng;
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
  const rivalName = s.flags?.['宿敌名'] || null;
  const rivalAlive = Boolean(rivalName && !s.flags?.['宿敌_了']);

  if (s.ladder[r] && Array.isArray(s.ladder[r].rivals) && s.ladder[r].rivals.length === 5) {
    const lad = s.ladder[r];
    // 兼容旧档回填小境界阶梯与真实大圆满倍率
    for (const rv of lad.rivals) {
      const spec = prodigySubRealmSpec(r, rv.rank);
      if (!rv.subRealmLabel) {
        rv.subRealmLabel = spec.label;
        rv.layer = spec.layer;
        rv.scaleMult = spec.scaleMult;
        rv.enemyId = spec.enemyId;
      }
    }
    // 严谨同步：若宿敌已在剧情里亡故/隐退而仍在榜首未败，立刻换上活着的宗门大圆满天骄补位
    const top = lad.rivals.find((x) => x.rank === 1);
    if (top && top.isNemesis && !rivalAlive && !top.defeated) {
      const used = new Set([c.name, ...lad.rivals.map((x) => x.name)]);
      top.name = pickUniqueName(rng, used, '补位魁首');
      top.sectName = rng.pick(sectPool).name;
      top.isNemesis = false;
      top.boast = `「原榜首既已退隐，这${top.subRealmLabel}第一人的位子便由我来坐！」`;
      lad.replacedNote = `（原榜首「${rivalName}」已退出五域风云，现由${top.sectName}「${top.name}」（${top.subRealmLabel}）接掌榜首。）`;
    }
    return lad;
  }

  const usedNames = new Set([c.name]);
  const rivals = [];
  for (let rank = 5; rank >= 1; rank--) {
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
      layer: spec.layer,
      style: rng.pick(SIGNATURE_STYLES),
      boast: isNemesis
        ? `「我已修至${spec.label}。想登顶此榜？先跨过我这一关再说。」`
        : (rank === 1 ? `「本境大圆满之下，皆为陪衬。敢来碰一碰${spec.label}的锋芒么？」` : rng.pick(BOAST_LINES)),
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
    playerRank: 6,
    crowned: false,
    defendWins: 0,
    rivals,
  };
  return s.ladder[r];
}

function buildYouthRoster(game, bracket) {
  const s = game.state;
  const c = s.char;
  const rng = game.rng;
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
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
    crownTitle: bracket.crownTitle,
    playerRank: 8,
    bestRank: 8,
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
      yb.archive[prev.bracketId] = {
        name: prevSpec.name,
        maxAge: prevSpec.maxAge,
        crownTitle: prevSpec.crownTitle,
        bestRank: prev.bestRank || 8,
        bestAge: prev.bestAge || null,
        crowned: Boolean(prev.crowned),
      };
      if (prev.crowned) {
        game.pushRumor(`【封碑留名】你年过 ${prevSpec.maxAge} 岁告别《${prevSpec.name}》，昔年登顶「${prevSpec.crownTitle}」之名永镌碑首！`);
      } else if ((prev.bestRank || 8) <= 7) {
        game.pushRumor(`【超龄跨代】你年过 ${prevSpec.maxAge} 岁告别《${prevSpec.name}》（曾列第 ${prev.bestRank}），踏入更残酷的《${bracket.name}》！`);
      } else {
        game.pushRumor(`【岁月催人】你已过 ${prevSpec.maxAge} 岁，未及在《${prevSpec.name}》留名，新世代《${bracket.name}》强敌环伺！`);
      }
    }
    yb.overtakenAlert = null;
  }

  yb.activeBracketId = bracket.id;
  if (!yb.brackets[bracket.id]) {
    yb.brackets[bracket.id] = buildYouthRoster(game, bracket);
  }
  return { yb, bracket, cur: yb.brackets[bracket.id], ageYears };
}

/**
 * 岁月流逝时的同代天骄动态成长与高压抢位引擎：
 * 每隔 ≥2 年触发一次（O(7) 零性能负担）：
 * 1. 榜上同代天骄随岁月真实长岁；超龄者出榜，换上更年轻的新锐黑马顶位；
 * 2. 仍在榜的妖孽会自主破境升层，并在五域风闻播报制造紧迫感；
 * 3. 若玩家摸鱼未及时精进，后排突破反超你的妖孽会直接抢走你的榜位、将你挤下名次！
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
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
  const notes = [];
  const usedNames = new Set([c.name, ...cur.rivals.map((x) => x.name)]);

  // 1. 榜上妖孽同步长岁 + 超龄新旧更迭 + 自主突破
  for (const rv of cur.rivals) {
    if (cur.playerRank === rv.rank) continue; // 此席正由玩家坐镇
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
      if (notes.length === 0 && rv.rank <= 3) {
        notes.push(`【骨龄榜更迭】《${bracket.name}》原第 ${rv.rank}「${oldName}」超龄出榜，${rv.sectName}年仅 ${rv.age} 岁的「${rv.name}」（${rv.subRealmLabel}）强势顶位！`);
      }
      continue;
    }

    // 自主破境（每轮至多升 1 小阶，且不突破该世代顶层上限，亦不反超上一席导致倒挂）
    const above = rv.rank > 1 ? cur.rivals.find((x) => x.rank === rv.rank - 1) : null;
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
      if (notes.length === 0 && rv.rank <= 4) {
        notes.push(`【骨龄榜急报】年仅 ${rv.age} 岁的${rv.sectName}天骄「${rv.name}」破入【${rv.subRealmLabel}】，稳居《${bracket.name}》第 ${rv.rank}！`);
      }
    }
  }

  // 2. 高压反超机制：玩家若已上榜却摸鱼未精进，每隔 ≥3 年可能被势头更猛的同代妖孽反超挤下名次
  if (cur.playerRank <= 7 && (c.age - (yb.lastPressureAt || 0)) >= 36) {
    const pScore = cultScore(c.realm, c.layer);
    const seatSlot = bracket.slots.find((sl) => sl.rank === cur.playerRank) || bracket.slots[0];
    const seatScore = cultScore(seatSlot.realm, seatSlot.layer);
    // 只要玩家没有以远超当前席位一个大境的绝对实力镇压全场，同代妖孽就有机会冲击抢位
    const pressureChance = pScore < seatScore ? 0.55 : (pScore <= seatScore + 2 ? 0.35 : 0.12);
    if (rng.chance(pressureChance)) {
      yb.lastPressureAt = c.age;
      const oldRank = cur.playerRank;
      const seat = cur.rivals.find((x) => x.rank === oldRank);
      if (seat) {
        const usurperAge = Math.max(16, Math.min(ageYears - rng.int(0, 2), bracket.maxAge - 1));
        const aboveSeat = oldRank > 1 ? cur.rivals.find((x) => x.rank === oldRank - 1) : null;
        const capRealm = aboveSeat ? aboveSeat.realm : bracket.ceilingRealm;
        const capLayer = aboveSeat ? aboveSeat.layer : bracket.ceilingLayer;
        let uRealm = Math.min(capRealm, Math.max(seatSlot.realm, c.realm));
        const uMaxL = (REALMS[uRealm]?.layers || 4) - 1;
        let uLayer = uRealm > seatSlot.realm ? 0 : Math.min(uMaxL, Math.max(seatSlot.layer, (uRealm === c.realm ? c.layer : 0)));
        if (uRealm === capRealm && uLayer > capLayer) uLayer = capLayer;
        seat.name = pickUniqueName(rng, usedNames, '后起妖孽');
        seat.age = Math.max(16, usurperAge);
        seat.sectName = rng.pick(sectPool).name;
        seat.realm = uRealm;
        seat.layer = uLayer;
        seat.subRealmLabel = formatSubRealm(uRealm, uLayer, uRealm === 9 && oldRank === 1);
        seat.style = rng.pick(SIGNATURE_STYLES);
        seat.boast = `「你原地踏步这些年，这《${bracket.name}》第 ${oldRank} 的位子，该换更年轻的人来坐了！」`;
        seat.scaleMult = youthScaleMult(uRealm, uLayer, oldRank);
        seat.defeated = false;
        seat.bypassed = false;
        cur.playerRank = Math.min(8, oldRank + 1);
        const msg = `【榜位被夺！】年仅 ${seat.age} 岁的${seat.sectName}妖孽「${seat.name}」（${seat.subRealmLabel}）强势破境，竟将你从《${bracket.name}》第 ${oldRank} 挤落至${cur.playerRank <= 7 ? `第 ${cur.playerRank}` : '榜外'}！`;
        yb.overtakenAlert = msg;
        notes.push(msg);
      }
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
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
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

/** 确保当前境界的 5 人「神兵试剑榜」已生成（同样严格按小境界阶梯排位，榜首大圆满）。 */
export function ensureWeaponBoard(game) {
  const s = game.state;
  const r = s.char.realm || 0;
  s.ladderWeapon = s.ladderWeapon || {};
  if (s.ladderWeapon[r] && Array.isArray(s.ladderWeapon[r].rivals) && s.ladderWeapon[r].rivals.length === 5) {
    const wb = s.ladderWeapon[r];
    for (const rv of wb.rivals) {
      const spec = prodigySubRealmSpec(r, rv.rank);
      if (!rv.subRealmLabel) {
        rv.subRealmLabel = spec.label;
        rv.layer = spec.layer;
        rv.scaleMult = Number((spec.scaleMult * 1.02).toFixed(2));
        rv.enemyId = spec.enemyId;
      }
    }
    return wb;
  }
  const rng = game.rng;
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
  const used = new Set([s.char.name]);
  const usedWeapons = new Set();
  const rivals = [];
  for (let rank = 5; rank >= 1; rank--) {
    const spec = prodigySubRealmSpec(r, rank);
    let wpn = rng.pick(SIGNATURE_WEAPONS);
    for (let k = 0; k < 12 && usedWeapons.has(wpn); k++) wpn = rng.pick(SIGNATURE_WEAPONS);
    usedWeapons.add(wpn);
    rivals.push({
      rank,
      name: pickUniqueName(rng, used, `器修${rank}`),
      sectName: rng.pick(sectPool).name,
      subRealmLabel: spec.label,
      layer: spec.layer,
      weapon: wpn,
      boast: `「我以${spec.label}修为温养这口「${wpn}」数十载，且看你的法宝经不经得住一磕！」`,
      enemyId: spec.enemyId,
      scaleMult: Number((spec.scaleMult * 1.02).toFixed(2)),
      defeated: false,
      bypassed: false,
    });
  }
  rivals.sort((a, b) => a.rank - b.rank);
  s.ladderWeapon[r] = { realm: r, playerRank: 6, crowned: false, rivals };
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
  const bountyMults = r === 0 ? [1.18, 1.32, 1.48, 1.64, 1.82] : [1.04, 1.14, 1.24, 1.36, 1.50];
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
        ? '按真实骨龄残酷角逐 · 同龄妖孽实时突破抢位，压迫感拉满！'
        : t.id === 'upset'
          ? '跨大境挑战高一境守关名宿'
          : t.id === 'weapon'
            ? '以本命法宝/佩兵问剑器榜名家（榜首大圆满）'
            : '查看本境五强排位（榜首大圆满）、踢榜或守榜',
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

  // 先确保骨龄榜同步岁月
  tickYouthBoard(game);
  const youthAlert = Boolean(s.youthBoard?.overtakenAlert);

  if (board === 'prodigy') {
    const lad = ensureLadder(game);
    const myLayer = c.layer || 0;
    const rosterLines = lad.rivals.map((rv) => {
      if (lad.playerRank === rv.rank) return `第 ${rv.rank} 名：【你 · ${c.name}】（${realmLabel(c)} · 当前榜位）`;
      if (rv.defeated) return `第 ${rv.rank} 名：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}）— 已被你击败`;
      if (rv.bypassed) return `第 ${rv.rank} 名：${rv.name}（${rv.sectName} · ${rv.subRealmLabel}）— 已被你越位甩在身后`;
      return `第 ${rv.rank} 名：${rv.name}（${rv.sectName} · ${rv.subRealmLabel} · 擅${rv.style}）`;
    });
    const unbeaten = lad.rivals.filter((rv) => !rv.defeated && !rv.bypassed && rv.rank < lad.playerRank);
    const ordered = [...unbeaten].sort((a, b) => b.rank - a.rank);
    for (const rv of ordered) {
      const isJump = rv.rank < lad.playerRank - 1;
      const layerGap = (rv.layer || 0) - myLayer;
      const prize = Math.round((180 + (6 - rv.rank) * 95) * Math.pow(pm, 0.5));
      const pressureTag = layerGap > 0
        ? `【越层硬撼】对方为${rv.subRealmLabel}（高你 ${layerGap} 小阶）`
        : `对方为${rv.subRealmLabel}`;
      choices.push({
        id: `ladder_ch_${rv.rank}`,
        label: `${isJump ? '越位直挑' : '下战书踢榜'} · 第 ${rv.rank} 名「${rv.name}」（${rv.subRealmLabel}）`,
        hint: cdLeft > 0
          ? `刚打完一场，还需 ${cdLeft} 月再下战书`
          : `三月 · ${pressureTag}${isJump ? ' · 胜则一步登天' : ''} · 彩头 ${prize.toLocaleString()} 石`,
        action: 'ladderChallenge',
        params: { board: 'prodigy', rank: rv.rank },
        disabled: cdLeft > 0,
        reason: `还需 ${cdLeft} 月`,
        effect: rv.rank === lad.playerRank - 1 ? 'primary' : '',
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
          ? (r >= REALMS.length - 1 ? '万古绝巅再无敌手，可切往骨龄榜、试剑榜或黑榜' : '本境同辈皆已折服，破入下一大境后开启新榜')
          : defendCdLeft > 0
            ? `刚打退踢馆者，还需 ${defendCdLeft} 月才有新挑战者递帖`
            : '三月 · 迎战本境大圆满踢馆新秀，胜则卫冕拿重赏，败或逃则榜首易主！',
        action: 'ladderDefend',
        disabled: defendLeft <= 0 || defendCdLeft > 0,
        reason: defendLeft <= 0 ? '同辈已折服' : `还需 ${defendCdLeft} 月`,
        effect: defendLeft > 0 && defendCdLeft === 0 ? 'primary' : '',
      });
    }
    const nextTarget = ordered[0] || null;
    const topTarget = lad.rivals.find((x) => x.rank === 1);
    const headRankText = lad.playerRank <= 5
      ? `当前榜位：【${lad.boardName} · 第 ${lad.playerRank} 名】${lad.playerRank === 1 ? '（本境魁首）' : ''}`
      : `当前榜位：未入前五（榜首为${topTarget?.subRealmLabel || '本境大圆满'}，初入本境须量力而行！）`;
    const taunt = nextTarget
      ? `\n\n【第 ${nextTarget.rank} 名 · ${nextTarget.name}（${nextTarget.subRealmLabel}）】${nextTarget.boast}`
      : '\n\n满城茶肆皆传你稳坐本境魁首，仍有大圆满境的新锐暗中磨剑欲夺你头名。';
    const repNote = lad.replacedNote ? `\n${lad.replacedNote}` : '';
    title = `${lad.boardName} · 同境天骄榜`;
    body = `${headRankText}${repNote}\n当前境界：${realmLabel(c)} · 战力：攻 ${game.playerAtk().toLocaleString()} / 术 ${game.playerSpellAtk().toLocaleString()} / 防 ${game.playerDef().toLocaleString()}\n\n【${lad.boardName}前五（严格按小阶排位 · 榜首大圆满）】\n${rosterLines.join('\n')}${taunt}\n\n【近期五域风闻】\n${rumorLines.join('\n') || '· 近期风平浪静。'}`;
  } else if (board === 'youth') {
    const { yb, bracket, cur, ageYears } = ensureYouthBoard(game);
    // 玩家打开骨龄榜时清空抢位红点提醒
    const alertLine = yb.overtakenAlert ? `\n\n${yb.overtakenAlert}` : '';
    yb.overtakenAlert = null;

    const myScore = cultScore(c.realm, c.layer);
    const yearsLeft = bracket.maxAge < 999999 ? Math.max(0, bracket.maxAge - ageYears) : null;
    const topRv = cur.rivals.find((x) => x.rank === 1);
    const topScore = topRv ? cultScore(topRv.realm, topRv.layer) : 0;

    // 残酷的同代天骄压迫诊断
    let pressureDiag;
    if (cur.playerRank === 1) {
      const ageAdv = topRv ? Math.max(0, (topRv.age || ageYears) - ageYears) : 0;
      pressureDiag = `【压尽一世天骄】你年仅 ${ageYears} 岁便稳居《${bracket.name}》榜首！${ageAdv > 0 ? `比原榜首年轻 ${ageAdv} 岁，` : ''}全五域同龄人皆望你项背——但后起妖孽仍在拼命突破，切莫懈怠被反超！`;
    } else if (topRv && myScore < topScore - 4) {
      pressureDiag = `【窒息压迫 · 警讯】你如今 ${ageYears} 岁（${realmLabel(c)}），而同代榜首「${topRv.name}」仅 ${topRv.age} 岁便已【${topRv.subRealmLabel}】！${yearsLeft != null ? `距离超龄封碑仅剩 ${yearsLeft} 年，` : ''}再不拼命破境，这代天骄榜便与你无缘！`;
    } else if (cur.playerRank <= 7) {
      pressureDiag = `【惨烈角逐】你 ${ageYears} 岁（${realmLabel(c)}）暂列《${bracket.name}》第 ${cur.playerRank} 名！${yearsLeft != null ? `距超龄封碑余 ${yearsLeft} 年，` : ''}前方妖孽如云，后排新锐正步步紧逼！`;
    } else {
      pressureDiag = `【同代争锋】你如今 ${ageYears} 岁（${realmLabel(c)}），尚在七强之外。${yearsLeft != null ? `距超龄封碑还有 ${yearsLeft} 年，` : ''}挑落榜上妖孽即可抢占席位！`;
    }

    const rosterLines = cur.rivals.map((rv) => {
      if (cur.playerRank === rv.rank) {
        return `第 ${rv.rank} 名：【你 · ${c.name}】（${ageYears}岁 · ${realmLabel(c)} · 当前坐镇）`;
      }
      const gap = (rv.realm || 0) - r;
      const dangerTag = gap > 0 ? ` · 高你${gap}大境` : ((rv.layer || 0) > (c.layer || 0) ? ` · 高${rv.layer - (c.layer || 0)}小阶` : '');
      const stateTag = rv.defeated ? ' — 曾败于你手' : (rv.bypassed ? ' — 已被你越位甩开' : '');
      return `第 ${rv.rank} 名：${rv.name}（${rv.age}岁 · ${rv.subRealmLabel} · ${rv.sectName}${dangerTag}）${stateTag}`;
    });

    // 挑选最具张力的 3 个挑战目标（避免按钮过多）：紧邻高位 + 中坚跃升位 + 直指榜首至尊
    const above = cur.rivals.filter((rv) => rv.rank < cur.playerRank && !rv.defeated && !rv.bypassed).sort((a, b) => b.rank - a.rank);
    const pickTargets = [];
    if (above.length) {
      pickTargets.push(above[0]); // 紧邻高位（主推）
      const mid = above.find((rv) => rv.rank === 4 || rv.rank === 3);
      if (mid && !pickTargets.includes(mid)) pickTargets.push(mid);
      const crown = above.find((rv) => rv.rank === 1);
      if (crown && !pickTargets.includes(crown)) pickTargets.push(crown);
    }

    for (const rv of pickTargets) {
      const isJump = rv.rank < cur.playerRank - 1;
      const gap = (rv.realm || 0) - r;
      const ageYounger = ageYears < rv.age;
      const warn = gap > 0
        ? `【越 ${gap} 大境硬撼！极险】对方实打实为${rv.subRealmLabel}`
        : ((rv.layer || 0) > (c.layer || 0) ? `【越层硬撼】对方为${rv.subRealmLabel}` : `对方 ${rv.age} 岁 · ${rv.subRealmLabel}`);
      const bonusTag = ageYounger ? ` · 以幼伐长额外重赏` : '';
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

    // 历代骨龄封碑记录
    const archiveLines = Object.values(yb.archive || {}).map((ar) => (
      ar.crowned
        ? `· ${ar.name}（≤${ar.maxAge}岁）：登顶第 1 · 永镌称号「${ar.crownTitle}」`
        : ar.bestRank <= 7
          ? `· ${ar.name}（≤${ar.maxAge}岁）：最高第 ${ar.bestRank} 名${ar.bestAge ? `（${ar.bestAge}岁）` : ''}`
          : `· ${ar.name}（≤${ar.maxAge}岁）：未曾留名`
    ));

    const nextRival = pickTargets[0] || null;
    title = `${bracket.name} · 骨龄天骄榜（${bracket.maxAge < 999999 ? `≤${bracket.maxAge}岁` : '万古共争'}）`;
    body = `${bracket.desc}\n\n${pressureDiag}${alertLine}\n\n【${bracket.name}七强（真实骨龄 · 境界不缩水 · 随岁月突破抢位）】\n${rosterLines.join('\n')}${nextRival ? `\n\n【第 ${nextRival.rank} 名 · ${nextRival.name}（${nextRival.age}岁）】${nextRival.boast}` : '\n\n你已压服当代全部绝世妖孽！'}${archiveLines.length ? `\n\n【历代骨龄封碑录】\n${archiveLines.join('\n')}` : ''}`;
  } else if (board === 'upset') {
    const up = ensureUpsetBoard(game);
    title = `五域逆伐越阶榜 · ${REALMS[r].name}境`;
    if (up.maxed) {
      body = `你已证得【真仙】果位，立于五域绝巅，世间再无高你一境的守关之人。\n\n可前往「万古真仙谱」「万古神话榜」「神兵试剑榜」或「五域通缉黑榜」继续试锋。`;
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
    const ready = hasWeaponReady(c);
    const matId = WEAPON_MATS[Math.min(WEAPON_MATS.length - 1, r)];
    const matName = ITEM_BY_ID[matId]?.name || '灵材';
    const rosterLines = wb.rivals.map((rv) => {
      if (wb.playerRank === rv.rank) return `器榜第 ${rv.rank}：【你 · ${c.name}】${ready ? `（${realmLabel(c)} · 持${playerWeaponLabel(c)}）` : '（暂未佩兵）'}`;
      if (rv.defeated) return `器榜第 ${rv.rank}：${rv.name}（${rv.subRealmLabel} · 持「${rv.weapon}」）— 已折锋认负`;
      if (rv.bypassed) return `器榜第 ${rv.rank}：${rv.name}（${rv.subRealmLabel} · 持「${rv.weapon}」）— 已被你越位压下`;
      return `器榜第 ${rv.rank}：${rv.name}（${rv.sectName} · ${rv.subRealmLabel} · 持「${rv.weapon}」）`;
    });
    const unbeaten = wb.rivals.filter((rv) => !rv.defeated && !rv.bypassed && rv.rank < wb.playerRank).sort((a, b) => b.rank - a.rank);
    for (const rv of unbeaten) {
      const isJump = rv.rank < wb.playerRank - 1;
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
        effect: ready && rv.rank === wb.playerRank - 1 ? 'primary' : '',
      });
    }
    title = `五域兵器谱 · 神兵试剑榜（${REALMS[r].name}境）`;
    body = `当前佩兵：${playerWeaponLabel(c)}\n当前器榜排位：${wb.playerRank <= 5 ? `第 ${wb.playerRank} 名` : '未入前五'}\n\n【本境器榜五强（榜首大圆满）】\n${rosterLines.join('\n')}\n\n${unbeaten.length ? `【器榜第 ${unbeaten[0].rank} · ${unbeaten[0].name}（${unbeaten[0].subRealmLabel}）】${unbeaten[0].boast}` : '你已压服本境全部神兵名家，锋芒独绝！'}`;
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

  // ==================== 1. 同境天骄榜（小境界阶梯 · 榜首必大圆满） ====================
  if (board === 'prodigy') {
    const rank = Number(params.rank);
    const lad = ensureLadder(game);
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const target = lad.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < lad.playerRank);
    if (!target) return { error: '该榜位已拿下或已越过' };

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const isJump = target.rank < lad.playerRank - 1;
    const layerGap = (target.layer || 0) - (c.layer || 0);
    const isSubUpset = r === 0 ? layerGap >= 2 : layerGap >= 1;
    const prizeStones = Math.round((180 + (6 - target.rank) * 95) * Math.pow(pm, 0.5));
    const prizeRep = 48 + (6 - target.rank) * 22 + r * 12 + (isJump ? 40 : 0) + (isSubUpset ? 35 : 0);
    const prizeExp = r >= REALMS.length - 1 ? 0 : Math.round(monthlyExp(s) * (1.5 + (6 - target.rank) * 0.22));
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
      desc: `${target.sectName}出身的【${target.subRealmLabel}】天骄，擅使${target.style}。${target.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'prodigy' },
      win: {
        text: isCrown
          ? (firstCrown
            ? `最后一击尘埃落定！【${target.subRealmLabel}】魁首「${target.name}」踉跄倒退三步，手中兵刃脱手落地。${isSubUpset ? `你竟以${realmLabel(c)}之身硬生生越层掀翻了${target.subRealmLabel}榜首！` : (isJump ? '你竟直接越位挑落大圆满榜首，一步登天！' : '')}满场观战修士沉默两息，旋即爆出冲天喝彩——从今日起，【${lad.boardName}】第一人的位置，刻上了「${c.name}」的名字！`
            : `你一鼓作气击退【${target.subRealmLabel}】「${target.name}」，当众夺回【${lad.boardName}】第一宝座！满场喝彩雷动，失而复得的榜首更显威严！`)
          : `你硬生生破开【${target.subRealmLabel}】「${target.name}」的${target.style}，当众将其逼出青石擂台！${isSubUpset ? `以${realmLabel(c)}跨小阶逆伐${target.subRealmLabel}，满座哗然！` : (isJump ? '连跨数席越位夺名，满座哗然！' : '')}坊间录事提笔划去旧名，将「${c.name}」写上【${lad.boardName} · 第 ${target.rank} 名】！`,
        ladderWin: { board: 'prodigy', realm: r, rank: target.rank, targetName: target.name, subRealmLabel: target.subRealmLabel, boardName: lad.boardName, isCrown, firstCrown, crownTitle, isJump, isSubUpset },
        effects: {
          stones: prizeStones + (firstCrown ? Math.round(prizeStones * 0.8) : 0),
          reputation: prizeRep + (firstCrown ? 110 : 0),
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
        text: `「${target.name}」不愧【${target.subRealmLabel}】强手，厚重真元配一招${target.style}直接将你震下擂台。对方收招冷笑：「你才${realmLabel(c)}，就敢来碰${target.subRealmLabel}的霉头？回去把境界磨扎实再来罢！」`,
        effects: { hp: Math.max(10, Math.round(c.maxHp * 0.22)), ...(r < REALMS.length - 1 ? { exp: Math.round(monthlyExp(s) * 0.85) } : {}), injury: 1 },
        returnTo: 'tianji',
        returnMeta: { board: 'prodigy' },
      },
    }, {
      lines: [...lines, `【${isJump ? '越位直挑' : '公开踢榜'}】你以${realmLabel(c)}向${lad.boardName}第 ${target.rank}「${target.name}」（${target.subRealmLabel}）递出战书！`],
    });
  }

  // ==================== 2. 五域骨龄天骄榜（同龄高压争锋 · 绝不缩水） ====================
  if (board === 'youth') {
    if ((s.youthCdUntil || 0) > c.age) return { error: `刚争锋过一场，还需 ${s.youthCdUntil - c.age} 月` };
    const { bracket, cur, ageYears } = ensureYouthBoard(game);
    const rank = Number(params.rank);
    const target = cur.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < cur.playerRank);
    if (!target) return { error: '该骨龄榜席位已拿下或已越过' };

    const lines = advanceMonths(s, 2, game.rng);
    s.youthCdUntil = c.age + 4;
    const isJump = target.rank < cur.playerRank - 1;
    const realmGap = (target.realm || 0) - r;
    const isRealmUpset = realmGap > 0;
    const isYounger = ageYears < target.age;
    const alreadyClaimed = (cur.claimedRanks || []).includes(target.rank);
    const isCrown = target.rank === 1;
    const firstCrown = isCrown && !cur.crowned;
    const targetPm = REALMS[target.realm || 0]?.powerMult || pm;
    const baseStones = Math.round((240 + (8 - target.rank) * 110) * Math.pow(targetPm, 0.5));
    const prizeStones = alreadyClaimed ? Math.round(baseStones * 0.35) : baseStones + (isRealmUpset ? Math.round(baseStones * 0.45) : 0);
    const prizeRep = (alreadyClaimed ? 40 : 80 + (8 - target.rank) * 26) + (isRealmUpset ? 90 : 0) + (isYounger ? 45 : 0);
    const prizeExp = r >= REALMS.length - 1 ? 0 : Math.round(monthlyExp(s) * (alreadyClaimed ? 0.9 : (2.0 + (8 - target.rank) * 0.25 + (isRealmUpset ? 1.0 : 0))));

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: target.realm,
      scaleMult: target.scaleMult,
      realmLabel: `${target.age}岁·${target.subRealmLabel}`,
      isDemon: false,
      nonLethal: true,
      displayName: `${bracket.name}第${target.rank}·${target.name}`,
      desc: `${target.sectName}年仅 ${target.age} 岁的【${target.subRealmLabel}】绝世妖孽，擅使${target.style}。${target.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'youth' },
      win: {
        text: isCrown
          ? (firstCrown
            ? `震彻五域！你以 ${ageYears} 岁（${realmLabel(c)}）之身，正面将 ${target.age} 岁的【${target.subRealmLabel}】妖孽「${target.name}」挑落马下！${isRealmUpset ? '跨越整个大境斩落当代至尊，' : ''}${isYounger ? `更比对方年轻 ${target.age - ageYears} 岁，` : ''}满场老辈大能齐齐失色——《${bracket.name}》榜首易主，五域从此尊称你为【${bracket.crownTitle}】！`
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
          reputation: prizeRep + (firstCrown ? 160 : 0),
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
        text: `窒息般的同代压迫！「${target.name}」（${target.age}岁·${target.subRealmLabel}）一招${target.style}直接破开你的防线将你轰飞。对方俯视着你冷笑：「同龄人里差着这般鸿沟，也敢来争《${bracket.name}》？等你追上我的背影再说罢！」\n\n这股耻辱如烈火灼心，反倒逼出你几分拼命苦修的狠劲！`,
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

  // ==================== 4. 神兵试剑榜（五域兵器谱 · 榜首大圆满） ====================
  if (board === 'weapon') {
    if (!hasWeaponReady(c)) return { error: '请先在洞府祭炼本命法宝或备妥攻击法器，再来试剑器榜' };
    if ((s.ladderCdUntil || 0) > c.age) return { error: `刚比过一场，还需 ${s.ladderCdUntil - c.age} 月` };
    const wb = ensureWeaponBoard(game);
    const rank = Number(params.rank);
    const target = wb.rivals.find((x) => x.rank === rank && !x.defeated && !x.bypassed && x.rank < wb.playerRank);
    if (!target) return { error: '该器榜席位已拿下或已越过' };

    const lines = advanceMonths(s, 3, game.rng);
    s.ladderCdUntil = c.age + 6;
    const isJump = target.rank < wb.playerRank - 1;
    const isCrown = target.rank === 1;
    const matId = WEAPON_MATS[Math.min(WEAPON_MATS.length - 1, r)];
    const matName = ITEM_BY_ID[matId]?.name || '灵材';
    const prizeStones = Math.round((160 + (6 - target.rank) * 85) * Math.pow(pm, 0.5));
    const prizeRep = 42 + (6 - target.rank) * 20 + r * 12;
    const crownTitle = WEAPON_CROWN_TITLES[Math.min(WEAPON_CROWN_TITLES.length - 1, r)];

    return game.startCombat({
      enemy: target.enemyId,
      matchRealm: r,
      scaleMult: target.scaleMult,
      realmLabel: target.subRealmLabel,
      isDemon: false,
      nonLethal: true,
      displayName: `器榜第${target.rank}·${target.name}`,
      desc: `${target.sectName}器修名家（${target.subRealmLabel}），手执「${target.weapon}」。${target.boast}`,
      returnToOnFlee: 'tianji',
      returnMetaOnFlee: { board: 'weapon' },
      win: {
        text: `锵然金铁交鸣震彻擂台！你的${playerWeaponLabel(c)}硬生生压弯了「${target.name}」（${target.subRealmLabel}）的「${target.weapon}」，对方虎口震裂，抱拳叹服：「好锋芒，这器榜第 ${target.rank} 的位置归阁下了！」临别还依约奉上一块祭炼珍材「${matName}」。`,
        ladderWin: { board: 'weapon', realm: r, rank: target.rank, targetName: target.name, weapon: target.weapon, isCrown, crownTitle, isJump },
        effects: {
          stones: prizeStones,
          items: [matId],
          reputation: prizeRep + (isCrown ? 95 : 0),
          lawExp: 18 + (6 - target.rank) * 5,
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
      // 注意：通缉黑榜为真生死斗法（不设 nonLethal 与 lose 保命，败则危及性命！）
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
  const sectPool = SECTS.filter((x) => x.id !== 'sanxiu');
  const used = new Set([c.name, ...lad.rivals.map((x) => x.name)]);
  const peakSpec = prodigySubRealmSpec(r, 1);
  const challenger = {
    name: pickUniqueName(rng, used, '踢馆新秀'),
    sectName: rng.pick(sectPool).name,
    style: rng.pick(SIGNATURE_STYLES),
    subRealmLabel: peakSpec.label,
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
    desc: `${challenger.sectName}新崛起的【${peakSpec.label}】天骄，专程携战帖上门挑战你的「${lad.boardName}」第一宝座，擅使${challenger.style}。`,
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
      text: `长江后浪推前浪！【${peakSpec.label}】「${challenger.name}」一招${challenger.style}势如破竹，竟硬生生将你逼下榜首宝座！坊间录事改写头名，你退至第二——待养精蓄锐，大可亲手夺回来！`,
      ladderLoseDefend: { realm: r, challenger },
      effects: { hp: Math.max(10, Math.round(c.maxHp * 0.25)), injury: 1 },
      returnTo: 'tianji',
      returnMeta: { board: 'prodigy' },
    },
  }, {
    lines: [...lines, `【卫冕守榜】${challenger.sectName}【${peakSpec.label}】天骄「${challenger.name}」登门递帖，欲夺你「${lad.boardName}」榜首之位！`],
  });
}
