/**
 * 仙界联网：全服共享的神庭官位、真人挑战、共享排行榜（v10.1，先内测不提审）。
 *
 * 规矩：
 * - 仙身快照由游戏上传，服务器按「从第一次上传起过了多少天」卡住最高境界和法则（改手机时间、改存档都刷不上去）。
 * - 战力由服务器按同一套规则算（engine/xian.js），胜负由服务器掷，游戏只负责显示。
 * - 官位名额全服共享：没人坐的位置由仙界众仙（NPC，和单机同一套强度）补满；真人坐上去就把 NPC 挤到他原来的位置。
 * - 挑战高你一品的在任者，赢了换位，输了冷却半个时辰；刚上任 6 小时保护；每天 3 次（斗部 4 次），按北京时间算日子。
 * - 守位：真人来挑战随时可能；坐着 NPC 的下一品也会每 8 小时来人（一次最多结算两场）。
 */
import crypto from 'node:crypto';
import {
  COURT_RANKS, XIAN_REALMS, XIAN_LAYERS, LAW_HE, OFFICE_BY_ID,
  npcOf, powerOf, playerPower, winChance, fightLog, lawPoints, playerSpec, duel, duelChance,
  tianliYear, XIAN_LAW_STAGES, LAW_RU,
} from '../src/engine/xian.js';
import { LAWS } from '../src/data/realms.js';
import { BONUS_CAP } from '../src/data/xianCraft.js';
import { installWorld } from './xianWorld.mjs';

export const COURT_SEED = Number(process.env.WENDAO_COURT_SEED || 20261204);
/** 仙界篇上线时间：单机先玩的仙身，联网时按它自己的生成时间算，但最早只认到这一天。 */
export const XIAN_RELEASE = Number(process.env.WENDAO_XIAN_RELEASE || Date.UTC(2026, 11, 3, 16, 0, 0));
const DAY = 86400000;
const HOUR = 3600000;
const PROTECT_MS = 6 * HOUR;
const COOLDOWN_MS = 30 * 60000;
const DEFENSE_WINDOW_MS = 8 * HOUR;

function cnDate(t) {
  return new Date(t + 8 * HOUR).toISOString().slice(0, 10);
}
/**
 * 神庭众仙。v10.2 起众仙也按同境界普通玩家的装备一起变强：从仙界内容第一期在全服开放（WENDAO_CRAFT_EPOCH）起 45 天涨满；
 * 没配这个时间就不变强（正式开放前不会把老玩家打下来）。lastSeen 每次取服务器当前时间。
 */
export const CRAFT_EPOCH = Number(process.env.WENDAO_CRAFT_EPOCH) || Infinity;
const npcWorld = { seed: COURT_SEED, court: { mine: null, seats: {} }, craft: { since: CRAFT_EPOCH }, lastSeen: 0 };
const seatKey = (rk, i) => `${rk}:${i}`;
const parseSeat = (k) => { const [a, b] = String(k).split(':').map(Number); return { rank: a, idx: b }; };
function validSeat(k) {
  const { rank, idx } = parseSeat(k);
  return COURT_RANKS[rank] && rank <= 7 && Number.isInteger(idx) && idx >= 0 && idx < COURT_RANKS[rank].seats;
}

export function migrateXian(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS xian (
      player_no INTEGER PRIMARY KEY,
      name TEXT,
      realm INTEGER NOT NULL DEFAULT 0,
      layer INTEGER NOT NULL DEFAULT 0,
      law_pts INTEGER NOT NULL DEFAULT 0,
      laws TEXT NOT NULL DEFAULT '{}',
      office TEXT,
      power INTEGER NOT NULL DEFAULT 0,
      best_rank INTEGER NOT NULL DEFAULT 8,
      first_seen INTEGER NOT NULL,
      realm_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      clamped INTEGER NOT NULL DEFAULT 0,
      defended_at INTEGER NOT NULL DEFAULT 0,
      cooldown_until INTEGER NOT NULL DEFAULT 0,
      last_log INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS xian_realm ON xian(realm DESC, layer DESC, realm_at ASC);
    CREATE INDEX IF NOT EXISTS xian_power ON xian(power DESC);
    CREATE INDEX IF NOT EXISTS xian_law ON xian(law_pts DESC);
    CREATE TABLE IF NOT EXISTS court_seats (
      seat TEXT PRIMARY KEY,
      player_no INTEGER UNIQUE NOT NULL,
      since INTEGER NOT NULL,
      protect_until INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS court_npc (
      seat TEXT PRIMARY KEY,
      npc_id TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS court_daily (
      player_no INTEGER NOT NULL,
      date TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (player_no, date)
    );
    CREATE TABLE IF NOT EXISTS court_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at INTEGER NOT NULL,
      seat TEXT NOT NULL,
      attacker_no INTEGER,
      attacker_name TEXT,
      defender_no INTEGER,
      defender_name TEXT,
      win INTEGER NOT NULL,
      text TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS court_log_def ON court_log(defender_no, id);
    CREATE TABLE IF NOT EXISTS xian_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at INTEGER NOT NULL,
      year INTEGER NOT NULL,
      kind TEXT NOT NULL,
      player_no INTEGER,
      text TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS xian_firsts (
      key TEXT PRIMARY KEY,
      player_no INTEGER NOT NULL,
      at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS xian_horn (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at INTEGER NOT NULL,
      kind TEXT NOT NULL,
      player_no INTEGER,
      name TEXT,
      verb TEXT NOT NULL,
      what TEXT NOT NULL
    );
  `);
  // v10.2 仙器、永久仙丹的加成（游戏上传，按境界封顶）
  try { db.exec('ALTER TABLE xian ADD COLUMN perm_bonus REAL NOT NULL DEFAULT 0'); } catch { /* 已经有了 */ }
  // v10.3 斗法：道谱（主修、辅修）和法宝属性
  try { db.exec("ALTER TABLE xian ADD COLUMN dao TEXT NOT NULL DEFAULT '{}'"); } catch { /* 已经有了 */ }
  try { db.exec("ALTER TABLE xian ADD COLUMN gear TEXT NOT NULL DEFAULT '{}'"); } catch { /* 已经有了 */ }
}

/**
 * 最快的玩家第几天进到每一境（tests/xian-sim.mjs 八个司、多个种子里最快的，最后一项是无极圆满）。
 * 服务器的上限按这张表再快三成、外加一层余量，认真玩的人永远碰不到。
 */
export const FASTEST_ENTRY_DAYS = [0, 16, 41, 87, 160, 258, 376, 499, 628, 762, 901];
function fastestDayOfLayer(L) {
  const r = Math.floor(L / 4);
  const f = (L % 4) / 4;
  const a = FASTEST_ENTRY_DAYS[r];
  const b = FASTEST_ENTRY_DAYS[Math.min(r + 1, FASTEST_ENTRY_DAYS.length - 1)];
  return a + (b - a) * f;
}
/** 从第一次上传起，最多能修到第几层。 */
export function maxLayerIndex(firstSeen, t) {
  const days = Math.max(0, (t - firstSeen) / DAY);
  const top = XIAN_REALMS.length * 4 - 1;
  let L = 0;
  while (L < top && fastestDayOfLayer(L + 1) * 0.7 <= days) L++;
  return Math.min(top, L + 1);
}
export function maxLawPts(firstSeen, t) {
  const days = Math.max(0, (t - firstSeen) / DAY);
  return Math.min(LAWS.length * LAW_HE, Math.floor(46 + days * 0.25));
}

/** 把游戏传上来的仙身洗成服务器认的样子。 */
export function sanitizeSnapshot(x, firstSeen, t) {
  const src = x && typeof x === 'object' ? x : {};
  let realm = Math.max(0, Math.min(XIAN_REALMS.length - 1, Math.floor(Number(src.realm) || 0)));
  let layer = Math.max(0, Math.min(3, Math.floor(Number(src.layer) || 0)));
  let clamped = false;
  const cap = maxLayerIndex(firstSeen, t);
  if (realm * 4 + layer > cap) { realm = Math.floor(cap / 4); layer = cap % 4; clamped = true; }
  const laws = {};
  for (const l of LAWS) laws[l.id] = Math.max(0, Math.min(LAW_HE, Math.floor(Number(src.laws?.[l.id]) || 0)));
  const capPts = maxLawPts(firstSeen, t);
  let pts = Object.values(laws).reduce((a, b) => a + b, 0);
  if (pts > capPts) {
    clamped = true;
    // 从最高的法则往下削，直到不超
    const ids = Object.keys(laws).sort((a, b) => laws[b] - laws[a]);
    let k = 0;
    while (pts > capPts && k < 500) { const id = ids[k % ids.length]; if (laws[id] > 0) { laws[id]--; pts--; } k++; }
  }
  const office = OFFICE_BY_ID[src.office] ? src.office : null;
  const name = String(src.name ?? '').replace(/[\u0000-\u001f<>&"'`\\]/g, '').trim().slice(0, 12) || null;
  // 仙器 + 永久仙丹：按境界封顶（和游戏里同一张表）
  const permBonus = Math.max(0, Math.min(BONUS_CAP[realm], Number(src.bonus) || 0));
  // 道谱：主修一道、辅修按境界开槽
  const ids = LAWS.map((l) => l.id);
  const d = src.dao && typeof src.dao === 'object' ? src.dao : {};
  const main = ids.includes(d.main) ? d.main : null;
  const slots = realm >= 3 ? 2 : realm >= 1 ? 1 : 0;
  const subs = (Array.isArray(d.subs) ? d.subs : []).filter((q, i, arr) => ids.includes(q) && q !== main && arr.indexOf(q) === i).slice(0, slots);
  const SP = ['poyue', 'xuanjia', 'jingxin', 'gongming', 'taxu'];
  const sp = (Array.isArray(d.sp) ? d.sp : []).filter((q, i, arr) => q && SP.includes(q.id) && arr.findIndex((w) => w?.id === q.id) === i).slice(0, 2).map((q) => ({ id: q.id, lv: Math.max(1, Math.min(5, Math.floor(Number(q.lv) || 1))) }));
  const order = (Array.isArray(d.order) ? d.order : []).filter((q) => typeof q === 'string' && q.length < 24).slice(0, 3);
  const lineup = (Array.isArray(d.lineup) ? d.lineup : []).filter((q, i, arr) => ids.includes(q) && arr.indexOf(q) === i).slice(0, 3);
  const dao = main ? { main, subs, order, sp, lineup } : {};
  // 法宝属性：每项不超过五槽全满的理论值，再按本境加成上限折算
  const G = src.gear && typeof src.gear === 'object' ? src.gear : {};
  const fr = BONUS_CAP[realm] / 0.9;
  const gear = {};
  for (const [k, m] of Object.entries(GEAR_LIM)) gear[k] = Math.max(0, Math.min(m * fr, Number(G[k]) || 0));
  const pills = Math.max(0, Math.min(2, Math.floor(Number(src.pills) || 0)));
  return { realm, layer, laws, office, name, clamped, permBonus, dao, gear, pills };
}

/** 法宝属性每项的上限：五槽全满（含词条）的理论值，再乘本境加成上限折算系数。 */
const GEAR_LIM = { atk: 0.85, hp: 0.75, def: 0.6, spi: 0.95, mp: 650, spd: 50, eva: 0.16, crit: 0.2, res: 0.16, cdmg: 0.4, pen: 0.13, blk: 0.12 };

/** 服务器这边的仙身斗法面板（用上传、洗过的数据）。 */
function rowSpec(row, kind = 'base') {
  const j = (v) => (typeof v === 'string' ? JSON.parse(v || '{}') : (v || {}));
  const g = j(row.gear);
  return playerSpec({ name: row.name || `道友${row.player_no}`, realm: row.realm, layer: row.layer, laws: j(row.laws), office: row.office, permBonus: Number(row.perm_bonus) || 0, gearStats: g, dao: j(row.dao), pills2: Number(g.pills) || 0 }, kind);
}
function snapPower(row, kind = 'base') {
  return playerPower({ realm: row.realm, layer: row.layer, laws: typeof row.laws === 'string' ? JSON.parse(row.laws || '{}') : (row.laws || {}), office: row.office, permBonus: Number(row.perm_bonus) || 0, gearStats: typeof row.gear === 'string' ? JSON.parse(row.gear || '{}') : (row.gear || {}), dao: typeof row.dao === 'string' ? JSON.parse(row.dao || '{}') : (row.dao || {}) }, kind);
}
/**
 * 服务器判一场：胜负由服务器掷（按斗法粗估的胜率），战报从斗法引擎里挑一场结果一致的（同一种子能复算）。
 */
function judge(meSpec, foeSpec, randomFn, seedBase) {
  const chance = duelChance(meSpec, foeSpec);
  const win = randomFn() < chance;
  let pick = null;
  for (let i = 0; i < 24; i++) { const d = duel(meSpec, foeSpec, `${seedBase}|${i}`); if (d.win === win) { pick = d; break; } if (!pick) pick = d; }
  return { win, chance, log: pick.log };
}

export function installXian(db, routes, { auth, now, httpErr, limiter, randomFn = () => crypto.randomInt(0, 1e9) / 1e9 }) {
  migrateXian(db);
  Object.defineProperty(npcWorld, 'lastSeen', { get: () => now(), configurable: true });
  const st = {
    get: db.prepare('SELECT * FROM xian WHERE player_no = ?'),
    insert: db.prepare(`INSERT INTO xian(player_no, name, realm, layer, law_pts, laws, office, power, best_rank, first_seen, realm_at, updated_at, clamped, defended_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 8, ?, ?, ?, ?, ?)`),
    update: db.prepare(`UPDATE xian SET name = ?, realm = ?, layer = ?, law_pts = ?, laws = ?, office = ?, power = ?, realm_at = ?, updated_at = ?, clamped = ? WHERE player_no = ?`),
    setBonus: db.prepare('UPDATE xian SET perm_bonus = ? WHERE player_no = ?'),
    setDaoGear: db.prepare('UPDATE xian SET dao = ?, gear = ?, power = ? WHERE player_no = ?'),
    setBest: db.prepare('UPDATE xian SET best_rank = MIN(best_rank, ?) WHERE player_no = ?'),
    setDefended: db.prepare('UPDATE xian SET defended_at = ? WHERE player_no = ?'),
    setCooldown: db.prepare('UPDATE xian SET cooldown_until = ? WHERE player_no = ?'),
    setLastLog: db.prepare('UPDATE xian SET last_log = ? WHERE player_no = ?'),
    seatOfPlayer: db.prepare('SELECT * FROM court_seats WHERE player_no = ?'),
    seatGet: db.prepare('SELECT * FROM court_seats WHERE seat = ?'),
    seatsInRank: db.prepare("SELECT s.*, x.name, x.realm, x.layer, x.laws, x.office, x.law_pts FROM court_seats s JOIN xian x ON x.player_no = s.player_no WHERE s.seat LIKE ?"),
    seatDel: db.prepare('DELETE FROM court_seats WHERE seat = ?'),
    seatDelPlayer: db.prepare('DELETE FROM court_seats WHERE player_no = ?'),
    seatPut: db.prepare('INSERT INTO court_seats(seat, player_no, since, protect_until) VALUES (?, ?, ?, ?)'),
    npcGet: db.prepare('SELECT npc_id FROM court_npc WHERE seat = ?'),
    npcPut: db.prepare('INSERT INTO court_npc(seat, npc_id) VALUES (?, ?) ON CONFLICT(seat) DO UPDATE SET npc_id = excluded.npc_id'),
    npcDel: db.prepare('DELETE FROM court_npc WHERE seat = ?'),
    dailyGet: db.prepare('SELECT used FROM court_daily WHERE player_no = ? AND date = ?'),
    dailyInc: db.prepare('INSERT INTO court_daily(player_no, date, used) VALUES (?, ?, 1) ON CONFLICT(player_no, date) DO UPDATE SET used = used + 1'),
    logPut: db.prepare('INSERT INTO court_log(at, seat, attacker_no, attacker_name, defender_no, defender_name, win, text) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    logsFor: db.prepare('SELECT * FROM court_log WHERE defender_no = ? AND id > ? ORDER BY id DESC LIMIT 12'),
    logsRecent: db.prepare('SELECT * FROM court_log WHERE defender_no = ? OR attacker_no = ? ORDER BY id DESC LIMIT 8'),
    topRealm: db.prepare(`SELECT x.* FROM xian x JOIN players p ON p.no = x.player_no WHERE p.banned = 0 ORDER BY x.realm DESC, x.layer DESC, x.power DESC, x.realm_at ASC LIMIT ?`),
    topPower: db.prepare(`SELECT x.* FROM xian x JOIN players p ON p.no = x.player_no WHERE p.banned = 0 ORDER BY x.power DESC LIMIT ?`),
    topLaw: db.prepare(`SELECT x.* FROM xian x JOIN players p ON p.no = x.player_no WHERE p.banned = 0 ORDER BY x.law_pts DESC, x.power DESC LIMIT ?`),
    // 我的名次：和榜单同一套排序（境界、小层、战力、先到者在前；不算封禁的号）
    myRealmPos: db.prepare(`SELECT COUNT(*) AS n FROM xian x JOIN players p ON p.no = x.player_no WHERE p.banned = 0 AND x.player_no <> ? AND (x.realm > ? OR (x.realm = ? AND x.layer > ?) OR (x.realm = ? AND x.layer = ? AND x.power > ?) OR (x.realm = ? AND x.layer = ? AND x.power = ? AND x.realm_at < ?))`),
    myLawPos: db.prepare(`SELECT COUNT(*) AS n FROM xian x JOIN players p ON p.no = x.player_no WHERE p.banned = 0 AND x.player_no <> ? AND (x.law_pts > ? OR (x.law_pts = ? AND x.power > ?))`),
    myPowerPos: db.prepare(`SELECT COUNT(*) AS n FROM xian x JOIN players p ON p.no = x.player_no WHERE p.banned = 0 AND x.player_no <> ? AND x.power > ?`),
    count: db.prepare('SELECT COUNT(*) AS n FROM xian'),
    histPut: db.prepare('INSERT INTO xian_history(at, year, kind, player_no, text) VALUES (?, ?, ?, ?, ?)'),
    histList: db.prepare('SELECT * FROM xian_history WHERE id < ? ORDER BY id DESC LIMIT ?'),
    histSince: db.prepare('SELECT * FROM xian_history WHERE at >= ? ORDER BY id DESC LIMIT ?'),
    firstGet: db.prepare('SELECT * FROM xian_firsts WHERE key = ?'),
    firstPut: db.prepare('INSERT OR IGNORE INTO xian_firsts(key, player_no, at) VALUES (?, ?, ?)'),
    hornPut: db.prepare('INSERT INTO xian_horn(at, kind, player_no, name, verb, what) VALUES (?, ?, ?, ?, ?, ?)'),
    hornAfter: db.prepare('SELECT * FROM xian_horn WHERE id > ? AND at >= ? ORDER BY id ASC LIMIT ?'),
    hornLatest: db.prepare('SELECT * FROM xian_horn WHERE at >= ? ORDER BY id DESC LIMIT ?'),
    hornLast: db.prepare('SELECT MAX(id) AS id FROM xian_horn'),
    seatHolders: db.prepare('SELECT COUNT(*) AS n FROM court_seats'),
    activeSince: db.prepare('SELECT COUNT(*) AS n FROM xian WHERE updated_at >= ?'),
  };
  const who = (no, name) => `${name || `道友${no}`}（玩家号 ${no}）`;
  /** 记一条仙史。 */
  function history(kind, playerNo, text, t) {
    st.histPut.run(t, tianliYear(t), kind, playerNo ?? null, text);
  }
  /** 全服小喇叭：有人突破、夺位、拿下全服第一，所有在线的人顶上飘一条。 */
  function horn(kind, playerNo, name, verb, what, t) {
    st.hornPut.run(t, kind, playerNo ?? null, name || (playerNo ? `道友${playerNo}` : null), verb, what);
  }
  /** 全服第一个做到某件事的，记进仙史并上小喇叭（每次上传最多记 3 条，免得老玩家第一次联网刷屏）。返回记下的事。 */
  function firsts(playerNo, name, realm, laws, t, loud = true) {
    const done = new Set();
    let n = 0;
    for (let r = 1; r <= realm && n < 3; r++) {
      if (st.firstGet.get(`realm:${r}`)) continue;
      st.firstPut.run(`realm:${r}`, playerNo, t);
      history('first', playerNo, `${who(playerNo, name)}全服第一个证得${XIAN_REALMS[r].name}之境。`, t);
      if (loud) horn('first', playerNo, name, '全服第一个证得', `${XIAN_REALMS[r].name}境`, t);
      done.add(`realm:${r}`);
      n++;
    }
    for (const l of LAWS) {
      for (const lv of [LAW_RU, LAW_HE]) {
        if (n >= 3 || (laws[l.id] || 0) < lv) continue;
        const key = `law:${l.id}:${lv}`;
        if (st.firstGet.get(key)) continue;
        st.firstPut.run(key, playerNo, t);
        history('first', playerNo, `${who(playerNo, name)}全服第一个把${l.name}修到「${XIAN_LAW_STAGES[lv]}」。`, t);
        if (loud) horn('first', playerNo, name, `全服第一个把${l.name}修到`, `「${XIAN_LAW_STAGES[lv]}」`, t);
        done.add(key);
        n++;
      }
    }
    return done;
  }
  const writeLimit = limiter(30, now);
  const readLimit = limiter(90, now);

  const rankOfSeat = (seat) => (seat ? parseSeat(seat.seat).rank : 8);
  const npcIdAt = (seat) => st.npcGet.get(seat)?.npc_id || seat;
  const npcAt = (seat) => npcOf(npcWorld, npcIdAt(seat));

  /** 某个座位上的对手（真人或 NPC），统一成同一种样子。 */
  function occupant(seat) {
    const s = st.seatGet.get(seat);
    if (s) {
      const x = st.get.get(s.player_no);
      if (x) {
        return {
          kind: 'player', no: s.player_no, name: x.name || `道友${s.player_no}`, realm: x.realm, layer: x.layer,
          realmText: `${XIAN_REALMS[x.realm].name}${XIAN_LAYERS[x.layer]}`, power: snapPower(x, 'defend'), spec: rowSpec(x, 'defend'), protectUntil: s.protect_until, row: x,
        };
      }
    }
    const n = npcAt(seat);
    return { kind: 'npc', id: n.id, name: n.name, realm: n.realm, layer: n.layer, realmText: n.realmText, power: n.power, spec: n.spec, protectUntil: 0 };
  }

  function publicOcc(seat, o, t) {
    const { rank, idx } = parseSeat(seat);
    return { seat, rank, idx, seatNo: idx + 1, kind: o.kind, no: o.no || null, name: o.name, realmText: o.realmText, power: o.power, protected: (o.protectUntil || 0) > t };
  }

  /** 把 player 放到 seat：原坐着的人（真人或 NPC）换到 player 原来的位置；player 原来是天兵就降为天兵。 */
  function swapInto(playerNo, seat, t) {
    const mine = st.seatOfPlayer.get(playerNo);
    const target = st.seatGet.get(seat);
    const npcThere = target ? null : npcIdAt(seat);
    if (mine) st.seatDel.run(mine.seat);
    if (target) st.seatDel.run(seat);
    st.npcDel.run(seat);
    st.seatPut.run(seat, playerNo, t, t + PROTECT_MS);
    if (mine) {
      if (target) st.seatPut.run(mine.seat, target.player_no, t, 0);
      else if (npcThere !== mine.seat) st.npcPut.run(mine.seat, npcThere);
      else st.npcDel.run(mine.seat);
    }
    st.setBest.run(parseSeat(seat).rank, playerNo);
  }

  /** NPC 来挑战我的位置（保护期过后每 8 小时一个窗口，一次最多两场，积下的不补算）。 */
  function npcDefense(playerNo, t) {
    const out = [];
    const x = st.get.get(playerNo);
    const mine = st.seatOfPlayer.get(playerNo);
    if (!x) return out;
    if (!mine) { st.setDefended.run(t, playerNo); return out; }
    const start = Math.max(x.defended_at || 0, mine.protect_until || 0);
    const windows = Math.min(2, Math.floor((t - start) / DEFENSE_WINDOW_MS));
    if (windows < 1) return out;
    for (let w = 0; w < windows; w++) {
      const cur = st.seatOfPlayer.get(playerNo);
      if (!cur) break;
      const rk = parseSeat(cur.seat).rank;
      if (randomFn() >= 0.3 + 0.04 * (8 - rk)) continue;
      const below = rk + 1;
      const seats = Number.isFinite(COURT_RANKS[below].seats) ? COURT_RANKS[below].seats : 400;
      const j = Math.floor(Math.pow(randomFn(), 2) * seats);
      const cseat = seatKey(below, j);
      if (below <= 7 && st.seatGet.get(cseat)) continue; // 下一品那个位置是真人，NPC 不替真人出手
      const npc = below === 8 ? npcOf(npcWorld, cseat) : npcAt(cseat);
      const win = judge(rowSpec(x, 'defend'), npc.spec, randomFn, `${COURT_SEED}|def|${t}|${playerNo}`).win;
      const rankName = COURT_RANKS[rk].name;
      if (win) {
        const text = `${npc.name}（${npc.realmText}）来挑战你的${rankName}之位，被你击退。`;
        st.logPut.run(t, cur.seat, null, npc.name, playerNo, x.name, 0, text);
        out.push({ win: true, text });
      } else {
        st.seatDel.run(cur.seat);
        st.npcPut.run(cur.seat, npc.id);
        if (below <= 7) { st.npcDel.run(cseat); st.seatPut.run(cseat, playerNo, t, t + PROTECT_MS); }
        const text = `${npc.name}（${npc.realmText}）夺走了你的${rankName}之位，你降为${COURT_RANKS[below].name}。境界不受影响。`;
        if (rk <= 5) history('seat', playerNo, `${npc.name}击败${who(playerNo, x.name)}，夺回${rankName}之位。`, t);
        st.logPut.run(t, cur.seat, null, npc.name, playerNo, x.name, 1, text);
        out.push({ win: false, text });
        break;
      }
    }
    st.setDefended.run(t, playerNo);
    return out;
  }

  /**
   * 单机里已经当上的官，第一次联网时照样给一个同品的位置（老玩家东西不丢）。
   * 只认服务器核过的境界够坐的那一品，放到这一品最末一个由 NPC 坐着的位置，伪造也最多拿到境界本来就够的末位。
   */
  function seatFromLocal(playerNo, claimed, realm, t) {
    if (!claimed || st.seatOfPlayer.get(playerNo)) return null;
    let rk = parseSeat(claimed).rank;
    if (!(rk >= 1 && rk <= 7)) return null;
    while (rk <= 7 && realm < COURT_RANKS[rk].minRealm) rk++;
    if (rk > 7) return null;
    for (let i = COURT_RANKS[rk].seats - 1; i >= 0; i--) {
      const seat = seatKey(rk, i);
      if (st.seatGet.get(seat)) continue;
      st.npcDel.run(seat);
      st.seatPut.run(seat, playerNo, t, t + PROTECT_MS);
      st.setBest.run(rk, playerNo);
      return seat;
    }
    return null;
  }

  function dailyMax(x) { return 3 + (x?.office === 'doubu' ? 1 : 0); }

  function stateFor(p, t, extra = {}) {
    const x = st.get.get(p.no);
    const seat = st.seatOfPlayer.get(p.no);
    const used = st.dailyGet.get(p.no, cnDate(t))?.used || 0;
    const logs = x ? st.logsFor.all(p.no, x.last_log || 0) : [];
    if (logs.length) st.setLastLog.run(logs[0].id, p.no);
    return {
      no: p.no,
      name: x?.name || p.name || null,
      realm: x?.realm ?? 0,
      layer: x?.layer ?? 0,
      power: x ? snapPower(x) : 0,
      seat: seat?.seat || null,
      rank: rankOfSeat(seat),
      best: x?.best_rank ?? 8,
      protectUntil: seat?.protect_until || 0,
      cooldownUntil: x?.cooldown_until || 0,
      today: { used, max: dailyMax(x) },
      clamped: Boolean(x?.clamped),
      reports: logs.reverse().map((l) => ({ at: l.at, win: l.win === 0, text: l.text })),
      serverTime: t,
      ...extra,
    };
  }

  routes['PUT /v1/xian'] = async (req, body) => {
    const p = auth(req);
    if (!writeLimit(`x${p.no}`)) throw httpErr(429, '同步太频繁');
    const t = now();
    const old = st.get.get(p.no);
    const claimed = Number(body.xian?.bornAt) || t;
    const firstSeen = old?.first_seen || Math.max(XIAN_RELEASE, Math.min(t, claimed));
    const s = sanitizeSnapshot(body.xian, firstSeen, t);
    const pts = Object.values(s.laws).reduce((a, b) => a + b, 0);
    const power = playerPower({ realm: s.realm, layer: s.layer, laws: s.laws, office: s.office, permBonus: s.permBonus });
    const name = s.name || p.name || null;
    if (!old) {
      st.insert.run(p.no, name, s.realm, s.layer, pts, JSON.stringify(s.laws), s.office, power, firstSeen, t, t, s.clamped ? 1 : 0, t);
      seatFromLocal(p.no, body.xian?.seat, s.realm, t);
    } else {
      // 境界只升不降（换手机读到旧档也不会掉）
      const up = s.realm * 4 + s.layer >= old.realm * 4 + old.layer;
      const realm = up ? s.realm : old.realm;
      const layer = up ? s.layer : old.layer;
      const realmAt = (realm * 4 + layer) > (old.realm * 4 + old.layer) ? t : old.realm_at;
      const laws = {};
      const oldLaws = JSON.parse(old.laws || '{}');
      for (const id of Object.keys(s.laws)) laws[id] = Math.max(s.laws[id], Number(oldLaws[id]) || 0);
      const lp = Object.values(laws).reduce((a, b) => a + b, 0);
      // 加成只升不降（装备不会掉），但不能超过当前境界的上限
      const pb = Math.min(BONUS_CAP[realm], Math.max(s.permBonus, Number(old.perm_bonus) || 0));
      const pw = playerPower({ realm, layer, laws, office: s.office, permBonus: pb });
      st.update.run(name, realm, layer, lp, JSON.stringify(laws), s.office, pw, realmAt, t, s.clamped ? 1 : 0, p.no);
      st.setBonus.run(pb, p.no);
    }
    if (!old) st.setBonus.run(s.permBonus, p.no);
    // 道谱按最新的；法宝属性每项只升不降（不超过本境上限），护命丹按最新
    {
      const row = st.get.get(p.no);
      const oldG = old ? JSON.parse(old.gear || '{}') : {};
      const g = {};
      for (const k of Object.keys(s.gear)) g[k] = Math.max(s.gear[k], Number(oldG[k]) || 0);
      const fr = BONUS_CAP[row.realm] / 0.9;
      // 和洗快照用同一张上限表（以前这里是一张加词条之前的旧表，会把暴击、韧性、遁速、闪避压得比正常玩家还低）
      for (const k of Object.keys(g)) if (GEAR_LIM[k] != null) g[k] = Math.min(g[k], GEAR_LIM[k] * fr);
      g.pills = s.pills;
      const dao = s.dao.main ? s.dao : JSON.parse(old?.dao || '{}');
      const pw = snapPower({ ...row, dao: JSON.stringify(dao), gear: JSON.stringify(g) });
      st.setDaoGear.run(JSON.stringify(dao), JSON.stringify(g), pw, p.no);
    }
    const cur = st.get.get(p.no);
    const curLaws = JSON.parse(cur.laws || '{}');
    const done = firsts(p.no, cur.name, cur.realm, curLaws, t, !s.clamped);
    // 小喇叭：超出上限被卡的那次不喊；一次同步只喊最大的那件事（境界 > 法则 > 小层）
    if (!s.clamped) {
      const realmText = `${XIAN_REALMS[cur.realm].name}${XIAN_LAYERS[cur.layer]}`;
      if (!old) {
        horn('arrive', p.no, cur.name, '飞升仙界，现为', realmText, t);
      } else {
        if (cur.realm > old.realm && !done.has(`realm:${cur.realm}`)) horn('realm', p.no, cur.name, '突破至', `${XIAN_REALMS[cur.realm].name}境`, t);
        else if (cur.realm === old.realm && cur.layer > old.layer) horn('layer', p.no, cur.name, '破境晋入', realmText, t);
        const oldLaws = JSON.parse(old.laws || '{}');
        for (const l of LAWS) {
          for (const lv of [LAW_HE, LAW_RU]) {
            if ((curLaws[l.id] || 0) >= lv && (Number(oldLaws[l.id]) || 0) < lv && !done.has(`law:${l.id}:${lv}`)) {
              horn('law', p.no, cur.name, `把${l.name}修到`, `「${XIAN_LAW_STAGES[lv]}」`, t);
              break;
            }
          }
        }
      }
    }
    const defense = npcDefense(p.no, t);
    const out = stateFor(p, t);
    out.reports = [...out.reports];
    if (defense.length && !out.reports.some((r) => r.text === defense[defense.length - 1].text)) out.reports.push(...defense);
    return out;
  };

  routes['GET /v1/xian/me'] = async (req) => {
    const p = auth(req);
    if (!readLimit(`xr${p.no}`)) throw httpErr(429, '请求太频繁');
    return stateFor(p, now());
  };

  /** 能挑战的位置：高我一品里的所有真人 + 每天换一批的几位 NPC（偏末位）。 */
  routes['GET /v1/xian/targets'] = async (req) => {
    const p = auth(req);
    if (!readLimit(`xr${p.no}`)) throw httpErr(429, '请求太频繁');
    const t = now();
    const x = st.get.get(p.no);
    if (!x) throw httpErr(400, '先同步仙身');
    const myRank = rankOfSeat(st.seatOfPlayer.get(p.no));
    const k = myRank - 1;
    if (k < 1) return { rank: null, list: [], reason: '你已是神庭之主' };
    const info = COURT_RANKS[k];
    if (x.realm < info.minRealm) return { rank: k, list: [], reason: `坐${info.name}要${XIAN_REALMS[info.minRealm].name}境` };
    const picks = new Set();
    for (const s of st.seatsInRank.all(`${k}:%`)) picks.add(parseSeat(s.seat).idx);
    const date = cnDate(t);
    const n = Math.min(info.seats, picks.size + 5);
    for (let i = info.seats - 1; i >= Math.max(0, info.seats - 2) && picks.size < n; i--) picks.add(i);
    let c = 0;
    while (picks.size < n && c < 60) {
      const h = crypto.createHash('sha256').update(`${COURT_SEED}|tg|${date}|${k}|${p.no}|${c++}`).digest().readUInt32BE(0) / 4294967296;
      picks.add(Math.floor(Math.pow(h, 0.7) * info.seats));
    }
    const mine = rowSpec(x, 'challenge');
    const list = [...picks].sort((a, b) => a - b).map((i) => {
      const seat = seatKey(k, i);
      const o = occupant(seat);
      return { ...publicOcc(seat, o, t), chance: duelChance(mine, o.spec) };
    });
    return { rank: k, list, reason: '' };
  };

  routes['POST /v1/xian/challenge'] = async (req, body) => {
    const p = auth(req);
    if (!writeLimit(`x${p.no}`)) throw httpErr(429, '太频繁');
    const t = now();
    const x = st.get.get(p.no);
    if (!x) throw httpErr(400, '先同步仙身');
    const seat = String(body.seat || '');
    if (!validSeat(seat)) throw httpErr(400, '没有这个位置');
    const myRank = rankOfSeat(st.seatOfPlayer.get(p.no));
    const { rank, idx } = parseSeat(seat);
    if (rank !== myRank - 1) throw httpErr(400, '只能挑战高你一品的位置');
    if (x.realm < COURT_RANKS[rank].minRealm) throw httpErr(400, `坐${COURT_RANKS[rank].name}要${XIAN_REALMS[COURT_RANKS[rank].minRealm].name}境`);
    const used = st.dailyGet.get(p.no, cnDate(t))?.used || 0;
    if (used >= dailyMax(x)) throw httpErr(400, '今天的挑战次数用完了');
    if ((x.cooldown_until || 0) > t) throw httpErr(400, `刚输过，${Math.ceil((x.cooldown_until - t) / 60000)} 分钟后再来`);
    const o = occupant(seat);
    if (o.kind === 'player' && o.no === p.no) throw httpErr(400, '这是你自己的位置');
    if ((o.protectUntil || 0) > t) throw httpErr(400, `${o.name}刚上任，还有 ${Math.ceil((o.protectUntil - t) / HOUR)} 小时保护`);
    st.dailyInc.run(p.no, cnDate(t));
    const jd = judge(rowSpec(x, 'challenge'), o.spec, randomFn, `${COURT_SEED}|ch|${t}|${p.no}|${seat}`);
    const { chance, win, log } = jd;
    const rankName = COURT_RANKS[rank].name;
    if (win) {
      swapInto(p.no, seat, t);
      if (rank <= 5) history('seat', p.no, `${who(p.no, x.name)}击败${o.kind === 'player' ? who(o.no, o.name) : o.name}，夺得${rankName}第 ${idx + 1} 席。`, t);
      if (rank === 1 && !st.firstGet.get('rank:1')) {
        st.firstPut.run('rank:1', p.no, t);
        history('first', p.no, `${who(p.no, x.name)}成为全服第一位真人神庭之主。`, t);
        horn('first', p.no, x.name, '成为全服第一位真人', '神庭之主', t);
      } else if (rank <= 5) {
        horn('seat', p.no, x.name, `击败${o.name || '在任者'}，夺得`, `${rankName}第 ${idx + 1} 席`, t);
      }
      if (o.kind === 'player') {
        const nowSeat = st.seatOfPlayer.get(o.no);
        st.logPut.run(t, seat, p.no, x.name, o.no, o.name, 1, `${x.name || `道友${p.no}`}（玩家号 ${p.no}）夺走了你的${rankName}第 ${idx + 1} 席，你${nowSeat ? `换到了${COURT_RANKS[parseSeat(nowSeat.seat).rank].name}第 ${parseSeat(nowSeat.seat).idx + 1} 席` : '降为天兵'}。`);
      }
    } else {
      st.setCooldown.run(t + (x.office === 'tianshu' ? COOLDOWN_MS / 2 : COOLDOWN_MS), p.no);
      if (o.kind === 'player') st.logPut.run(t, seat, p.no, x.name, o.no, o.name, 0, `${x.name || `道友${p.no}`}（玩家号 ${p.no}）来挑战你的${rankName}之位，被你击退。`);
    }
    return { win, chance, log, rank: rankName, seat: idx + 1, foe: { kind: o.kind, name: o.name, no: o.no || null, realmText: o.realmText, power: o.power }, state: stateFor(p, t) };
  };

  /**
   * 全服小喇叭：after=上次收到的最后一条编号，只给之后 6 小时内的新消息；
   * 不带 after（刚打开游戏）给最近 2 小时的最后 3 条，再告诉它当前最新编号。
   */
  routes['GET /v1/xian/horn'] = async (req, body, ip, url) => {
    if (!readLimit(ip)) throw httpErr(429, '请求太频繁');
    const t = now();
    const after = Number(url.searchParams.get('after'));
    const rows = Number.isFinite(after) && url.searchParams.has('after')
      ? st.hornAfter.all(after, t - 6 * HOUR, 20)
      : st.hornLatest.all(t - 2 * HOUR, 3).reverse();
    return {
      list: rows.map((h) => ({ id: h.id, at: h.at, kind: h.kind, no: h.player_no, name: h.name, verb: h.verb, what: h.what })),
      last: st.hornLast.get().id || 0,
      serverTime: t,
    };
  };

  /** 仙史：全服大事，按时间倒序翻页。 */
  routes['GET /v1/xian/history'] = async (req, body, ip, url) => {
    if (!readLimit(ip)) throw httpErr(429, '请求太频繁');
    const before = Number(url.searchParams.get('before')) || 9e15;
    const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit')) || 30));
    return { list: st.histList.all(before, limit).map((h) => ({ id: h.id, at: h.at, year: h.year, kind: h.kind, text: h.text })) };
  };

  /** 神庭官位表：一到三品全列，四到七品列前几席 + 所有真人。 */
  routes['GET /v1/xian/court'] = async (req, body, ip) => {
    if (!readLimit(ip)) throw httpErr(429, '请求太频繁');
    const t = now();
    const out = [];
    for (let k = 1; k <= 7; k++) {
      const info = COURT_RANKS[k];
      const idxs = new Set();
      for (let i = 0; i < Math.min(info.seats, k <= 3 ? info.seats : 4); i++) idxs.add(i);
      const players = st.seatsInRank.all(`${k}:%`);
      for (const s of players) idxs.add(parseSeat(s.seat).idx);
      const list = [...idxs].sort((a, b) => a - b).map((i) => publicOcc(seatKey(k, i), occupant(seatKey(k, i)), t));
      out.push({ rank: k, name: info.name, seats: info.seats, players: players.length, list });
    }
    return { court: out };
  };

  /** 全服榜：境界榜 / 战力榜 / 法则榜（只排真人）。 */
  routes['GET /v1/xian/board'] = async (req, body, ip, url) => {
    if (!readLimit(ip)) throw httpErr(429, '请求太频繁');
    const type = ['realm', 'power', 'law'].includes(url.searchParams.get('type')) ? url.searchParams.get('type') : 'realm';
    const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit')) || 30));
    const rows = (type === 'power' ? st.topPower : type === 'law' ? st.topLaw : st.topRealm).all(limit);
    let mine = null;
    try {
      const p = auth(req);
      const x = st.get.get(p.no);
      if (x) {
        // 在榜上就直接用榜上的位置（保证「你第几」和标出来的那一行一致），不在榜上再按同一排序数
        const at = rows.findIndex((r) => r.player_no === p.no);
        const n = at >= 0 ? at : type === 'law' ? st.myLawPos.get(p.no, x.law_pts, x.law_pts, x.power).n
          : type === 'power' ? st.myPowerPos.get(p.no, x.power).n
            : st.myRealmPos.get(p.no, x.realm, x.realm, x.layer, x.realm, x.layer, x.power, x.realm, x.layer, x.power, x.realm_at).n;
        mine = { no: p.no, pos: n + 1 };
      }
    } catch { /* 不登录也能看 */ }
    return {
      type,
      total: st.count.get().n,
      list: rows.map((x, i) => {
        const seat = st.seatOfPlayer.get(x.player_no);
        return {
          pos: i + 1, no: x.player_no, name: x.name || `道友${x.player_no}`,
          realmText: `${XIAN_REALMS[x.realm].name}${XIAN_LAYERS[x.layer]}`, power: snapPower(x), lawPts: x.law_pts,
          post: seat ? `${COURT_RANKS[parseSeat(seat.seat).rank].name}` : '天兵',
        };
      }),
      mine,
    };
  };

  // v10.6 联网玩法（十道圣位、论道擂台、纪元天劫、八司工程、道统争锋）
  installWorld(db, routes, { auth, now, httpErr, limiter, randomFn, rowOf: (no) => { const r = st.get.get(no); if (r) { const s = st.seatOfPlayer.get(no); r.rank = s ? parseSeat(s.seat).rank : 8; } return r; }, rowSpec, horn });
  return { st, npcAt, occupant };
}

export { lawPoints, powerOf };
