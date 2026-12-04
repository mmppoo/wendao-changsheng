/**
 * v9.13 留存三件（规则全在本机计算；v9.14 起进度会随 TapTap 云存档备份）：
 * 1. 每日机缘签到：每天领一次轮回点，七天一轮越领越多（1/1/2/2/2/3/4），断签从第一天重来；看视频可再领一份。
 * 2. 洞府积蓄（离线收益）：离开游戏半小时以上，回来可领一份不耗寿元的修为、法则感悟与灵石，最多攒 12 小时。
 * 3. 今日一世：每天一局，所有人同一个开局（同一颗种子、同样的灵根、出身、机缘，不带天赋、遗泽、劫数），按一世评定计分；
 *    当天第一次走完给轮回点，记下当天最高分和最近十四天的成绩。
 * 日期都用本机日期（todayKey）；手机日期往回拨时按「已领」算，防止来回切日期重复领。
 */
import { todayKey } from './ads.js';
import { spentTotalKarma } from './meta.js';
import { checkinBonus } from './xian.js';

export const CHECKIN_REWARDS = [1, 1, 2, 2, 2, 3, 4];
export const OFFLINE_MIN_HOURS = 0.5;
export const OFFLINE_MAX_HOURS = 12;

export function prevDayKey(date) {
  const [y, m, d] = String(date).split('-').map(Number);
  const t = new Date(y, (m || 1) - 1, d || 1);
  t.setDate(t.getDate() - 1);
  return todayKey(t);
}

/**
 * 每日机缘的「一份」有多大：按这个号一世最多拿到过的轮回点折算（3.5%），修得越好每天领得越多，
 * 新号也至少 1 点。这个数只升不降（合并存档取大），没法靠故意早死压低或刷高。
 * 老存档还没记过时，用「累计获得 ÷ 世数」先估一个。
 */
export const DAILY_UNIT_RATE = 0.035;
export const DAILY_UNIT_MAX = 30;
export function dailyUnit(meta) {
  let best = Number(meta?.bestLifeKarma) || 0;
  if (!best) {
    const runs = Number(meta?.runs) || 0;
    const earned = Number(meta?.karmaEarned) || 0;
    // 换算新价时补给老存档的那笔不算「一世挣的」
    const uplift = Number(meta?.priceUplift) || 0;
    if (runs > 0 && earned - uplift > 0) best = (earned - uplift) / runs;
  }
  return Math.max(1, Math.min(DAILY_UNIT_MAX, Math.round(best * DAILY_UNIT_RATE)));
}

function addKarma(meta, n) {
  if (meta.karmaEarned == null) meta.karmaEarned = (meta.karmaPoints || 0) + spentTotalKarma(meta);
  meta.karmaPoints = (meta.karmaPoints || 0) + n;
  meta.karmaEarned += n;
}

/** 签到状态：今天领没领、连签第几天、今天该给多少。 */
export function checkinStatus(meta, date = todayKey()) {
  const c = meta?.checkin || {};
  const rolledBack = typeof c.last === 'string' && c.last > date;
  const claimed = c.last === date || rolledBack;
  const streak = claimed ? Math.max(1, c.streak || 1) : (c.last === prevDayKey(date) ? (c.streak || 0) + 1 : 1);
  const idx = (streak - 1) % CHECKIN_REWARDS.length;
  return {
    claimed,
    streak,
    day: idx + 1,
    reward: CHECKIN_REWARDS[idx] * dailyUnit(meta),
    total: c.total || 0,
    adDone: c.adDate === date || rolledBack,
  };
}

export function claimCheckin(meta, date = todayKey(), now = Date.now()) {
  if (!meta) return { ok: false, reason: '存档未就绪' };
  const st = checkinStatus(meta, date);
  if (st.claimed) return { ok: false, reason: '今天的机缘已经领过了，明天再来' };
  addKarma(meta, st.reward);
  meta.checkin = { ...(meta.checkin || {}), last: date, streak: st.streak, total: (meta.checkin?.total || 0) + 1 };
  // v10 仙身也领一份道行
  const xianDx = meta.xian && date === todayKey(new Date(now)) ? checkinBonus(meta.xian, now) : 0;
  return { ok: true, amount: st.reward, streak: st.streak, day: st.day, xianDx };
}

/** 签到后看视频再领一份（每天一次）。 */
export function claimCheckinAdBonus(meta, date = todayKey()) {
  if (!meta) return { ok: false, reason: '存档未就绪' };
  const st = checkinStatus(meta, date);
  if (!st.claimed) return { ok: false, reason: '先领今天的机缘' };
  if (st.adDone) return { ok: false, reason: '今天已经加领过了' };
  addKarma(meta, st.reward);
  meta.checkin = { ...(meta.checkin || {}), adDate: date };
  return { ok: true, amount: st.reward };
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

const DAILY_NAMES = ['沈青', '林晚', '陆衡', '苏砚', '顾舟', '许宁', '周澄', '姜禾', '韩霁', '温言', '裴照', '宋知'];

/** 某一天的「今日一世」开局（人人相同）。roots 需带 weight。 */
export function dailyLifeSpec(date, { roots, origins, goldenFingers }) {
  const h = (k) => hash(`wendao-daily|${date}|${k}`);
  const total = roots.reduce((a, r) => a + (r.weight || 0), 0);
  let x = (h('root') % 100000) / 100000 * total;
  let rootId = roots[0].id;
  for (const r of roots) { x -= r.weight || 0; if (x < 0) { rootId = r.id; break; } }
  const gender = h('gender') % 2 ? '女' : '男';
  return {
    seed: h('seed'),
    rootId,
    originId: origins[h('origin') % origins.length].id,
    goldenFingerId: goldenFingers[h('gf') % goldenFingers.length].id,
    gender,
    name: DAILY_NAMES[h('name') % DAILY_NAMES.length],
  };
}

export function dailyLifeReward(score) {
  return Math.max(2, Math.min(5, Math.round((Number(score) || 0) / 20)));
}

/**
 * 记下一局今日一世的成绩；当天第一次走完给轮回点。返回 { best, first, reward, late, history }。
 * 只给「今天或昨天开的那一局」发奖（跨零点玩完也算），并且记下已发到哪一天（dailyLifeLast），
 * 改日期、读老存档、玩很久以前开的局都不会重复发。
 */
export function recordDailyLife(meta, date, score, today = date) {
  if (!meta || !date) return null;
  const d = meta.dailyLife && typeof meta.dailyLife === 'object' ? meta.dailyLife : { history: [] };
  const hist = Array.isArray(d.history) ? d.history.filter((x) => x && x.date) : [];
  const cur = hist.find((x) => x.date === date);
  const first = !cur;
  const inWindow = date === today || date === prevDayKey(today);
  const fresh = !(typeof meta.dailyLifeLast === 'string' && meta.dailyLifeLast >= date);
  const reward = first && inWindow && fresh ? dailyLifeReward(score) * dailyUnit(meta) : 0;
  if (cur) cur.best = Math.max(cur.best || 0, score);
  else hist.push({ date, best: score });
  hist.sort((a, b) => (a.date < b.date ? -1 : 1));
  meta.dailyLife = { history: hist.slice(-14) };
  if (reward) { addKarma(meta, reward); meta.dailyLifeLast = date; }
  return { best: (cur?.best ?? score), first, reward, late: first && !reward, history: meta.dailyLife.history };
}

export function dailyLifeBest(meta, date = todayKey()) {
  return (meta?.dailyLife?.history || []).find((x) => x.date === date)?.best ?? null;
}
