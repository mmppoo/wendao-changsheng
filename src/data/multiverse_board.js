/**
 * 诸天万界天骄总榜（v9.5 · 理论数值上限级怪物排名）：
 *
 * 收录来自诸天万界、亿万载纪元间站在各境「理论数值极限」的 12 尊绝世妖孽：
 * - 第 12～10 席：真仙极境（按真仙满品阶×高阶仙宝×满槽仙功×多法圆满理论极限标定）
 * - 第 9～6 席：金仙极境（按金仙理论上限标定）
 * - 第 5～3 席：太乙极境（按太乙理论上限标定）
 * - 第 2～1 席：大罗极境（第 1 席「太初无量道祖」直逼大罗十法圆满+十阶仙兵+全十二境绝巅道果之理论绝对上限！）
 *
 * 严守宁朝五域与诸天原创专名，零旧世界禁用词。
 */
import { REALMS, REALM_QUALITIES } from './realms.js';
import { toStandard } from './powerCurve.js';

/**
 * 依据本游戏真实战斗公式计算某一大境的「理论极限玩家面板」：
 * - 满品阶道果（1..realm 全境最高档乘积，上限 ×12）
 * - 满阶本命法宝（真仙 7 / 金仙 8 / 太乙 9 / 大罗 10）
 * - 满槽仙品功法 + 圆满法则 + 顶配灵兽/宗门/称号
 * 返回锚定后的 Boss 实战数值（hp / atk / def）与展示用理论战力估分。
 */
export function computeTheoreticalCeiling(realm, layer = 3, ratio = 1.0) {
  const r = Math.max(9, Math.min(REALMS.length - 1, realm | 0));
  const maxL = Math.max(0, (REALMS[r]?.layers || 1) - 1);
  const l = Math.max(0, Math.min(maxL, layer | 0));
  const pm = REALMS[r]?.powerMult || 1;
  const layerMult = 1 + l * 0.1;

  // 1..r 全境最高品阶连乘（严格对齐 state.js qualityMultiplier 上限 12）
  let qRaw = 1;
  for (let i = 1; i <= r; i++) {
    const list = REALM_QUALITIES[i];
    if (list && list.length) {
      qRaw *= list[list.length - 1].mult || 1;
    }
  }
  const qMult = Math.min(12, qRaw);

  const artLvl = r >= 12 ? 10 : r === 11 ? 9 : r === 10 ? 8 : 7;
  const artifactMult = 1 + artLvl * 0.08 * 1.1;

  // 理论极境玩家的攻击/防御/气血原始值（对齐 game.js playerAtk / playerDef / recomputeDerived）
  const atkMultSum = r >= 12 ? 5.6 : r === 11 ? 5.0 : r === 10 ? 4.5 : 4.0;
  const defMultSum = r >= 12 ? 3.8 : r === 11 ? 3.4 : r === 10 ? 3.0 : 2.7;
  const hpMultSum = r >= 12 ? 3.6 : r === 11 ? 3.2 : r === 10 ? 2.9 : 2.6;

  const rawAtk = (14 + 160 * 0.65 + 220 * 0.35) * pm * layerMult * qMult * artifactMult * atkMultSum;
  const rawDef = (4 + 160 * 0.32 + 120 * 0.4) * pm * layerMult * qMult * artifactMult * defMultSum;
  const rawHp = (220 + 160 * 14) * pm * layerMult * qMult * hpMultSum;

  const theoPlayerAtk = toStandard(rawAtk, r, l, 'atk');
  const theoPlayerDef = toStandard(rawDef, r, l, 'def');
  const theoPlayerHp = toStandard(rawHp, r, l, 'hp');

  // 换算为 Boss 数值（经 v9.8 BUILD_WEIGHT=0.66 下 20 轮真实引擎实测标定）：
  // - 寻常大罗（配 5 丹 + 3 仙符）0/20 完败；满配大罗无脑普攻 0/20 完败；
  // - 满配大罗配合领域 + 守势防反 + 1~2 张仙符可展开 7~12 回合惊险死斗并最终取胜（胜率 ≥ 85%）！
  const hp = Math.max(1000, Math.round(theoPlayerAtk * 12.0 * ratio));
  const atk = Math.max(500, Math.round((theoPlayerDef * 0.75 + theoPlayerHp * 0.265) * ratio));
  const def = Math.max(200, Math.round(theoPlayerDef * 1.02 * ratio));

  return {
    hp,
    atk,
    def,
    theoPlayerAtk,
    theoPlayerDef,
    theoPlayerHp,
    powerIndex: Math.round((atk + def * 1.2 + hp * 0.14) / 1000),
  };
}

export const MULTIVERSE_PRODIGIES = [
  {
    rank: 12,
    id: 'mv_12_xie',
    name: '谢无尘',
    world: '凌霄剑域',
    realm: 9,
    layer: 3,
    realmTitle: '真仙大圆满·极境',
    ceilingRatio: 0.86,
    enemyId: 'primordial_sword_immortal',
    weapon: '八阶·无尘断岳剑',
    style: '先天无垢剑域',
    buildSummary: '先天剑胎 · 天道筑基 · 九纹结丹 · 无垢真仙 · 三法圆满',
    boast: '「五域虽偏远，能以真仙之躯接我三剑不碎者，方有资格仰望诸天万界！」',
    titleReward: '叩门诸天',
    rewardMerit: 220,
    rewardLawExp: 220,
    rewardItems: ['yuwaixinghe'],
  },
  {
    rank: 11,
    id: 'mv_11_ji',
    name: '姬昭明',
    world: '紫微星庭',
    realm: 9,
    layer: 3,
    realmTitle: '真仙大圆满·极境',
    ceilingRatio: 0.94,
    enemyId: 'celestial_warden',
    weapon: '八阶·紫微周天塔',
    style: '星辰镇界神光',
    buildSummary: '先天星灵根 · 全九境绝巅道果 · 四法圆满 · 仙功满槽',
    boast: '「我于紫微星庭压修八百载，将真仙一境打磨至分毫不漏——你拿什么与我争锋？」',
    titleReward: '星庭试锋客',
    rewardMerit: 260,
    rewardLawExp: 260,
    rewardItems: ['yuwaixinghe', 'faze_canpian'],
  },
  {
    rank: 10,
    id: 'mv_10_lei',
    name: '雷天绝',
    world: '太初雷泽',
    realm: 9,
    layer: 3,
    realmTitle: '真仙极限·压修第一',
    ceilingRatio: 1.02,
    enemyId: 'outer_demon_general',
    trait: '天威',
    weapon: '八阶·太初灭世雷戟',
    style: '万劫天雷裁决',
    buildSummary: '太初雷灵根 · 真仙理论数值极限 · 四法圆满 · 逆伐金仙战绩',
    boast: '「同为真仙，寻常散仙在我手中走不过一息！跨过我，才算真正踏入诸天妖孽之列！」',
    titleReward: '真仙绝巅压诸天',
    rewardMerit: 320,
    rewardLawExp: 320,
    rewardItems: ['yuwaixinghe', 'dujie_shengdan'],
  },
  {
    rank: 9,
    id: 'mv_09_ao',
    name: '敖玄沧',
    world: '沧溟水府',
    realm: 10,
    layer: 3,
    realmTitle: '金仙大圆满·极境',
    ceilingRatio: 0.85,
    enemyId: 'void_mofa_warden',
    trait: '护甲',
    weapon: '八阶·沧溟祖龙珠',
    style: '覆海翻天龙渊印',
    buildSummary: '太古真龙道体 · 混元金仙 · 四法圆满 · 肉身横推星海',
    boast: '「一念倾覆沧溟百万里，若无混元金仙底蕴，还是莫来送死！」',
    titleReward: '降龙诸天客',
    rewardMerit: 380,
    rewardLawExp: 360,
    rewardItems: ['yuwaixinghe', 'changsheng_guo'],
  },
  {
    rank: 8,
    id: 'mv_08_zhu',
    name: '祝融炎',
    world: '焚天火域',
    realm: 10,
    layer: 3,
    realmTitle: '金仙大圆满·极境',
    ceilingRatio: 0.92,
    enemyId: 'ancient_jinxian_elder',
    weapon: '九阶·大日焚世钟',
    style: '真火焚天九重域',
    buildSummary: '先天太阳真火体 · 混元金仙 · 五法圆满 · 九阶先天至宝',
    boast: '「此钟一响，金仙以下尽化飞灰！且看你的道果经不经得起我三记焚世钟！」',
    titleReward: '踏火金仙',
    rewardMerit: 440,
    rewardLawExp: 400,
    rewardItems: ['yuwaixinghe', 'taiyi_hudaofu'],
  },
  {
    rank: 7,
    id: 'mv_07_jiaye',
    name: '迦叶明',
    world: '无相禅域',
    realm: 10,
    layer: 3,
    realmTitle: '金仙大圆满·极境',
    ceilingRatio: 0.97,
    enemyId: 'ancient_jinxian_elder',
    weapon: '九阶·琉璃净世莲',
    style: '无相因果大禅印',
    buildSummary: '先天无垢禅心 · 混元金仙 · 五法圆满 · 心魔不侵',
    boast: '「因果未明、道心未固者，连我身前百丈净土都踏不进来。」',
    titleReward: '破相问禅',
    rewardMerit: 500,
    rewardLawExp: 440,
    rewardItems: ['yuwaixinghe', 'taiyi_hudaofu'],
  },
  {
    rank: 6,
    id: 'mv_06_baidi',
    name: '白帝剑子',
    world: '太初剑域',
    realm: 10,
    layer: 3,
    realmTitle: '金仙极限·诸天第一剑',
    ceilingRatio: 1.03,
    enemyId: 'primordial_sword_immortal',
    weapon: '九阶·白帝太古仙剑',
    style: '太初一剑斩纪元',
    buildSummary: '混沌剑灵根 · 全十境至高道果 · 六法圆满 · 金仙理论天花板',
    boast: '「诸天亿万金仙，敢在我面前拔剑者寥寥无几——你若能接我白帝极剑，便赐你踏入前五之阶！」',
    titleReward: '压剑白帝',
    rewardMerit: 580,
    rewardLawExp: 480,
    rewardItems: ['taiyi_hunyuan_guo'],
  },
  {
    rank: 5,
    id: 'mv_05_xuanyuan',
    name: '轩辕苍',
    world: '玄黄古域',
    realm: 11,
    layer: 3,
    realmTitle: '太乙大圆满·极境',
    ceilingRatio: 0.87,
    enemyId: 'epoch_tribulation_lord',
    weapon: '九阶·玄黄山河鼎',
    style: '玄黄母气镇乾坤',
    buildSummary: '先天玄黄圣体 · 太乙道尊 · 六法圆满 · 镇压三纪元不败',
    boast: '「山河易位、纪元更迭，唯玄黄不朽！五域来客，可敢硬撼我山河一鼎？」',
    titleReward: '撼鼎诸天',
    rewardMerit: 680,
    rewardLawExp: 520,
    rewardItems: ['yuwaixinghe', 'hundun_lingye'],
  },
  {
    rank: 4,
    id: 'mv_04_ning',
    name: '宁清玄',
    world: '造化道庭',
    realm: 11,
    layer: 3,
    realmTitle: '太乙大圆满·极境',
    ceilingRatio: 0.94,
    enemyId: 'epoch_tribulation_lord',
    weapon: '九阶·造化玉牒残片',
    style: '造化万道生灭印',
    buildSummary: '先天造化道体 · 太乙道尊 · 七法圆满 · 因果光阴双极',
    boast: '「一念生万道、一念灭诸法。世间罕有修士能将养成走至这般绝境。」',
    titleReward: '造化比肩',
    rewardMerit: 780,
    rewardLawExp: 580,
    rewardItems: ['hundun_lingye', 'taiyi_hudaofu'],
  },
  {
    rank: 3,
    id: 'mv_03_luo',
    name: '洛星河',
    world: '星河古域',
    realm: 11,
    layer: 3,
    realmTitle: '太乙极限·半步大罗',
    ceilingRatio: 1.02,
    enemyId: 'epoch_tribulation_lord',
    weapon: '十阶·星河万道图',
    style: '周天星河倒灌绝阵',
    buildSummary: '混沌星河体 · 太乙理论绝对极限 · 八法圆满 · 十阶太初仙兵',
    boast: '「我曾以太乙之躯与大罗论道三百合！非绝顶太乙或大罗道祖，莫来叩我星河之门！」',
    titleReward: '诸天前三尊',
    rewardMerit: 920,
    rewardLawExp: 650,
    rewardItems: ['hongmeng_ziqi'],
  },
  {
    rank: 2,
    id: 'mv_02_minggu',
    name: '溟古道尊',
    world: '混沌渊海',
    realm: 12,
    layer: 0,
    realmTitle: '大罗极境·混沌无极',
    ceilingRatio: 0.93,
    enemyId: 'daluo_echo',
    trait: '天威',
    weapon: '十阶·混沌灭世戟',
    style: '混沌寂灭破万道',
    buildSummary: '先天混沌灵根 · 全十二境至高道果 · 九法圆满 · 十阶问道仙兵',
    boast: '「大罗者一证永证，然大罗之间亦有云泥之别！你既敢登诸天榜，先破我混沌渊海九道圆满法则！」',
    titleReward: '诸天次尊',
    rewardMerit: 1200,
    rewardLawExp: 800,
    rewardItems: ['hundun_lingye', 'taiyi_hudaofu'],
  },
  {
    rank: 1,
    id: 'mv_01_taichu',
    name: '太初无量道祖',
    world: '鸿蒙初域',
    realm: 12,
    layer: 0,
    realmTitle: '诸天第一尊 · 理论绝对上限',
    ceilingRatio: 1.04,
    enemyId: 'daluo_echo',
    weapon: '十阶·太初问道仙兵',
    style: '十道圆满·鸿蒙一击',
    buildSummary: '先天鸿蒙道体 · 全十二境绝对绝巅道果 · 十道法则全圆满 · 十阶仙兵 · 理论数值上限之巅',
    boast: '「诸天万界、亿万纪元，此座唯容理论极致者登临！非全境无瑕、十法圆满、善用领域防反与仙符者，万难撼动分毫！」',
    titleReward: '诸天第一尊',
    rewardMerit: 2000,
    rewardLawExp: 1200,
    rewardItems: ['hongmeng_ziqi', 'taiyi_hudaofu'],
  },
];

export const MULTIVERSE_BY_RANK = Object.fromEntries(MULTIVERSE_PRODIGIES.map((p) => [p.rank, p]));

/** 诊断玩家与目标诸天妖孽的养成差距，明确指出可继续补强的理论上限维度。 */
export function diagnoseMultiverseGap(char, target) {
  const gaps = [];
  if ((char.realm || 0) < target.realm) {
    gaps.push(`境界低 ${target.realm - (char.realm || 0)} 大境（实吃仙境境界压制）`);
  }
  const wantArt = target.realm >= 12 ? 10 : target.realm === 11 ? 9 : target.realm === 10 ? 8 : 7;
  if ((char.artifactLevel || 0) < wantArt) {
    gaps.push(`本命仙兵 ${char.artifactLevel || 0}/${wantArt} 阶`);
  }
  const fullLaws = Object.values(char.laws || {}).filter((v) => v >= 5).length;
  const wantLaws = target.rank === 1 ? 10 : target.rank <= 3 ? 8 : target.rank <= 6 ? 5 : 3;
  if (fullLaws < wantLaws) {
    gaps.push(`圆满法则 ${fullLaws}/${wantLaws} 道`);
  }
  return gaps;
}
