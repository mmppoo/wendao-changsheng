import { REALMS } from './realms.js';

/**
 * 每个大境界「标准修士」初期的数值：属性中等，功法、法宝、法则都是这个境界该有的水平。
 * 主角和敌人都以这张表为准：
 *  - 主角：自身养成（属性、功法、法宝、法则、宗门……）算出的原始值，按 0.45 : 0.55 与本境界标准值取几何平均。
 *    养得好的比标准强一截，养得差的弱一截，但同一境界里强弱差距不会拉到十倍以上。
 *  - 敌人：模板数值原本只按境界倍率（powerMult）给，这里再按本表补上境界之间实际的成长。
 * 每高一层（小境界）再乘 1 + 0.1 × 层数（炼气九层，其余四层）。
 *
 * 设计目标（以各境界中等养成的主角为准）：
 *  - 同境普通对手：三到五合拿下，掉一到三成血；同境里也有更弱、更强的对手。
 *  - 越一个大境界：前期（炼气、筑基）只有养得好的到了圆满才有机会，且多半惨胜；
 *    中后期养得好的到后期即可一战，仍要掉大半血；养得一般的打不过。
 *  - 越两个大境界：打不过。
 */
export const REALM_STANDARD = [
  //            攻      术      防     气血
  { realm: 0, atk: 22, spell: 26, def: 8.5, hp: 320 }, //   炼气
  { realm: 1, atk: 34, spell: 38, def: 14, hp: 445 }, //    筑基
  { realm: 2, atk: 51, spell: 56, def: 21, hp: 640 }, //    结丹
  { realm: 3, atk: 74, spell: 76, def: 30, hp: 820 }, //    元婴
  { realm: 4, atk: 128, spell: 122, def: 56, hp: 1150 }, // 化神
  { realm: 5, atk: 178, spell: 168, def: 78, hp: 1430 }, // 炼虚
  { realm: 6, atk: 208, spell: 196, def: 92, hp: 1610 }, // 合体
  { realm: 7, atk: 240, spell: 226, def: 105, hp: 1790 }, // 大乘
  { realm: 8, atk: 258, spell: 245, def: 113, hp: 1920 }, // 渡劫
  { realm: 9, atk: 272, spell: 258, def: 120, hp: 2030 }, // 真仙
  { realm: 10, atk: 295, spell: 282, def: 132, hp: 2220 }, // 金仙
  { realm: 11, atk: 325, spell: 312, def: 148, hp: 2480 }, // 太乙
  { realm: 12, atk: 365, spell: 350, def: 168, hp: 2800 }, // 大罗
].map((row) => {
  // 表里写的是「每单位境界倍率」的值，这里乘回 powerMult 得到实际数值
  const pm = REALMS[row.realm]?.powerMult || 1;
  return { ...row, atk: row.atk * pm, spell: row.spell * pm, def: row.def * pm, hp: row.hp * pm };
});

/** 自身养成所占的分量。1 = 完全看养成（旧算法），0 = 人人一样。 */
export const BUILD_WEIGHT = 0.66;

export function standardOf(realm) {
  return REALM_STANDARD[Math.max(0, Math.min(REALM_STANDARD.length - 1, realm | 0))];
}

/** 把原始值收拢到本境界标准附近：标准^(1-w) × 原始^w（w=0.54）；原始值已含层数加成，标准值这里也乘上。 */
export function toStandard(raw, realm, layer, key) {
  const std = standardOf(realm)[key] * (1 + (layer || 0) * 0.1);
  if (!(raw > 0)) return Math.max(1, Math.round(std * 0.5));
  return Math.max(1, Math.round(std ** (1 - BUILD_WEIGHT) * raw ** BUILD_WEIGHT));
}

/**
 * 将炼气基准血蓝值（或 0~1 标准比例）动态折算为当前境界标准消耗/变动量。
 * 兼容：
 * - val > 1（如 40）：视作炼气期基准点，按 standardOf(realm).hp / standardOf(0).hp 或 powerMult 折算
 * - 0 < |val| <= 1（如 0.15）：视作当境标准比例，按 standardOf(realm) 折算
 */
export function fromStandard(val, realm, kind = 'hp') {
  const v = Number(val) || 0;
  if (v === 0) return 0;
  const sign = v < 0 ? -1 : 1;
  const abs = Math.abs(v);
  const r = Math.max(0, Math.min(REALM_STANDARD.length - 1, realm | 0));
  if (kind === 'mp') {
    const pm = REALMS[r]?.powerMult || 1;
    const scaled = abs <= 1 ? abs * 120 * pm : abs * pm;
    return sign * Math.max(1, Math.round(scaled));
  }
  const stdHp = standardOf(r).hp;
  const baseHp = Math.max(1, standardOf(0).hp);
  const scaled = abs <= 1 ? abs * stdHp : abs * (stdHp / baseHp);
  return sign * Math.max(1, Math.round(scaled));
}

/**
 * 敌人补齐境界成长：模板气血、防御按「标准攻击」的成长放大（要打几下不随境界变），
 * 攻击按「标准气血」的成长放大（每下掉几成血不随境界变）。炼气为 1。
 */
const BASE = REALM_STANDARD[0];
export function enemyGrowth(realm) {
  const s = standardOf(realm);
  const pm = REALMS[s.realm]?.powerMult || 1;
  return {
    hp: s.atk / pm / BASE.atk,
    def: s.def / pm / BASE.def,
    atk: s.hp / pm / BASE.hp,
  };
}

/**
 * 境界压制：随境界单调递增的天堑曲线（彻底消除元婴 0.0 塌陷洞），
 * 并随大境界差距 gap 呈非线性指数加深压制（越 1 境尚可凭天骄底蕴搏杀，越 2 境以上如隔天堑）。
 */
// v9.8.1：结丹以后越境压制明显加深（玩家反馈「高一个大境界也随便打」）
// v9.13：化神以后再加深一截（满配顶层角色仍能越境打赢）
export const SUPPRESS = [0.20, 0.30, 0.36, 0.44, 0.56, 0.66, 0.78, 0.92, 1.04, 1.12, 1.20, 1.28, 1.36];
export function realmSuppression(playerRealm, enemyRealm) {
  const gap = (enemyRealm | 0) - (playerRealm | 0);
  if (gap <= 0) return { dealt: 1, taken: 1 };
  const per = SUPPRESS[Math.max(0, Math.min(SUPPRESS.length - 1, playerRealm | 0))];
  const factor = per * Math.pow(gap, 1.45);
  return { dealt: 1 / (1 + factor), taken: 1 + factor };
}
