/**
 * 仙界界面测试用的仙身存档：用「上班族」机器人从固定起点跑到第 N 天，结果完全确定，可复现。
 * 用法：const { x, now } = xianSeed(150);   // now = 第 N 天早上 9 点（每日次数已刷新）
 * 常用：2（准圣初期，刚飞升）、40（混元圆满）、150（天尊圆满）、390（太初初期）。
 * 同一进程里有缓存，每次返回深拷贝。
 */
import * as X from '../../src/engine/xian.js';
import { PERSONAS, runPersona } from '../xian-bots.mjs';

export const SEED_T0 = new Date(2026, 11, 6, 0, 0, 0).getTime();
export const SEED_DAYS = [2, 40, 150, 390];
const cache = new Map();

export function xianSeed(days) {
  if (!cache.has(days)) {
    const office = PERSONAS.find((p) => p.id === 'office');
    const r = runPersona(office, { maxDays: days });
    cache.set(days, JSON.stringify(r.x));
  }
  const x = JSON.parse(cache.get(days));
  X.normalizeXian(x);
  return { x, now: SEED_T0 + days * X.DAY + 9 * X.HOUR };
}
