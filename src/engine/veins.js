/**
 * v9.9 灵脉余量：在一个地方闭关会把当地灵脉吸薄，越闭越慢；离开以后慢慢恢复。
 *
 * - 每个地区一个余量 0～100（存档 state.veins，缺省 100）。
 * - 闭关、洞府修炼时按余量给修为倍率：充盈 ×1.2、平稳 ×1、衰减 ×0.65、枯竭 ×0.35。
 *   会打理灵脉的人平均和以前持平；一直闭关不挪窝的人大约减半。
 * - 闭关每年吸 1.1%，聚灵阵越高锁灵越好、吸得越慢（最低三成五）。
 * - 不在那里闭关时，每年回 0.6%，乘天地灵气（末法时最低只回一成五的速度）。
 * - 采灵脉：当地余量要有四成，采一次吸掉三成，得一枚地脉灵晶；回洞府注灵 +25%。也可以花灵石灌脉。
 * - 只对 9.8.1 以后新开的一世生效（flags.__paceV981 === true）；进行中的老存档照旧。
 */
import { veinRecoverMult, prepCostMult } from './tides.js';
export const VEIN_ITEM = 'dimai_lingjing';
export const VEIN_HARVEST_MIN = 40;
export const VEIN_HARVEST_COST = 30;
export const VEIN_CRYSTAL_GAIN = 25;
export const VEIN_STONE_GAIN = 10;
export const VEIN_PAUSE_ARM = 45;
export const VEIN_PAUSE_AT = 30;

export function veinsOn(state) {
  return state?.flags?.__paceV981 === true && !globalThis.__wendaoNoVeins; // 后一个开关只给测试对照用
}

export function regionVein(state, regionId) {
  const v = state?.veins?.[regionId];
  return Number.isFinite(v) ? v : 100;
}

export function setRegionVein(state, regionId, v) {
  if (!state.veins || typeof state.veins !== 'object') state.veins = {};
  state.veins[regionId] = Math.max(0, Math.min(100, Math.round(v * 10) / 10));
}

export function veinEff(p) {
  if (p >= 80) return 1.2;
  if (p >= 40) return 1;
  if (p >= 15) return 0.65;
  return 0.35;
}

export function veinWord(p) {
  if (p >= 80) return '充盈';
  if (p >= 40) return '平稳';
  if (p >= 15) return '衰减';
  return '枯竭';
}

/** 一年吸掉多少（百分点）。 */
export function veinDrainPerYear(char) {
  return 1.1 * Math.max(0.35, 1 - 0.08 * (Number(char?.caveLevel) || 1));
}

/** 时间流逝时各地灵脉恢复；正在被闭关吸的那一处不恢复。 */
export function recoverVeins(state, months, lingqi) {
  if (!veinsOn(state) || !state.veins) return;
  const rate = 0.6 * Math.max(0.15, Math.min(1.5, (Number(lingqi) || 0) / 50)) * veinRecoverMult(state);
  const skip = state._veinDraining || null;
  for (const rid of Object.keys(state.veins)) {
    if (rid === skip) continue;
    const v = state.veins[rid];
    if (v < 100) state.veins[rid] = Math.min(100, Math.round((v + (rate * months) / 12) * 10) / 10);
  }
}

/** 花灵石灌脉一次（+10%）要多少灵石。 */
export function veinStoneCost(char, state = null) {
  return Math.round(300 * Math.pow(2.2, Math.min(12, Number(char?.realm) || 0)) * (state ? prepCostMult(state) : 1));
}

/** 界面上的一句话。 */
export function veinLine(state, regionId) {
  const v = regionVein(state, regionId);
  return `当地灵脉 ${Math.round(v)}%（${veinWord(v)}，闭关修为 ×${veinEff(v)}）`;
}
