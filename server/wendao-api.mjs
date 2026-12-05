/**
 * 《这仙我修定了》账号服务：TapTap 登录 → 固定玩家号；存档上传下载；排行榜；仙界神庭联网（xianCourt.mjs）。
 *
 * 运行：node server/wendao-api.mjs
 * 环境变量：
 *   WENDAO_PORT        监听端口（默认 8130，只听 127.0.0.1，由 nginx 转发）
 *   WENDAO_DB          数据库文件（默认 ./wendao.db）
 *   WENDAO_APPID       小游戏 appid（tapmccvceqdfuh51rx）
 *   WENDAO_SECRET      小游戏密钥（只放服务器，不进游戏代码）
 *   WENDAO_TAP_HOST    换身份的接口域名（默认国内 https://cloud-miniapp.tapapis.cn）
 *   WENDAO_DEV=1       测试模式：允许用 "dev:口令:设备号" 当登录码（正式环境不要开）
 *   WENDAO_DEV_KEY     测试登录口令（设了就必须带上）
 *
 * 规矩：
 * - 玩家号从 100001 起按注册顺序发，跟 TapTap 身份绑死，永不变。
 * - 密钥、会话密钥只在服务器，不回给游戏。令牌只存哈希。
 * - 存档每个玩家留最近 10 份，传坏了能往回找。
 * - 排行榜的成绩由服务器从存档里算，不信游戏单独报的数。
 */
import http from 'node:http';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { installXian } from './xianCourt.mjs';
import { installFeedback } from './feedback.mjs';

const PORT = Number(process.env.WENDAO_PORT || 8130);
const DB_PATH = process.env.WENDAO_DB || './wendao.db';
const APPID = process.env.WENDAO_APPID || 'tapmccvceqdfuh51rx';
const SECRET = process.env.WENDAO_SECRET || '';
const TAP_HOST = process.env.WENDAO_TAP_HOST || 'https://cloud-miniapp.tapapis.cn';
const DEV = process.env.WENDAO_DEV === '1';
const DEV_KEY = process.env.WENDAO_DEV_KEY || '';
const MAX_BODY = 4 * 1024 * 1024;
const KEEP_SAVES = 10;
const TOKEN_DAYS = 90;
const NAME_MAX = 12;

export function openDb(path = DB_PATH) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS players (
      no INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT UNIQUE NOT NULL,
      unionid TEXT,
      name TEXT,
      created_at INTEGER NOT NULL,
      last_login INTEGER NOT NULL,
      banned INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS tokens (
      hash TEXT PRIMARY KEY,
      player_no INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS saves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_no INTEGER NOT NULL,
      saved_at INTEGER NOT NULL,
      size INTEGER NOT NULL,
      data TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS saves_player ON saves(player_no, id DESC);
    CREATE TABLE IF NOT EXISTS ranks (
      player_no INTEGER PRIMARY KEY,
      name TEXT,
      best_realm INTEGER NOT NULL DEFAULT 0,
      best_layer INTEGER NOT NULL DEFAULT 0,
      realm_at INTEGER NOT NULL DEFAULT 0,
      best_score INTEGER NOT NULL DEFAULT 0,
      karma INTEGER NOT NULL DEFAULT 0,
      runs INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS ranks_realm ON ranks(best_realm DESC, best_layer DESC, realm_at ASC);
    CREATE INDEX IF NOT EXISTS ranks_score ON ranks(best_score DESC);
  `);
  // 玩家号从 100001 起
  const seq = db.prepare("SELECT seq FROM sqlite_sequence WHERE name = 'players'").get();
  if (!seq) {
    const n = db.prepare('SELECT COUNT(*) AS n FROM players').get().n;
    if (!n) db.exec("INSERT INTO sqlite_sequence(name, seq) VALUES ('players', 100000)");
  }
  return db;
}

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

function cleanName(s) {
  const t = String(s ?? '').replace(/[\u0000-\u001f<>&"'`\\]/g, '').trim().slice(0, NAME_MAX);
  return t || null;
}

function parseJson(t) { try { return t ? JSON.parse(t) : null; } catch { return null; } }
/** 游戏报上来的进度摘要（只留几样数字，防止塞大东西）。 */
function cleanSummary(sm) {
  if (!sm || typeof sm !== 'object') return {};
  const n = (v) => Math.max(0, Math.min(1e12, Math.floor(Number(v) || 0)));
  return { runs: n(sm.runs), karma: n(sm.karma), cycle: n(sm.cycle), n: n(sm.n), ...(sm.xd ? { xd: n(sm.xd) } : {}), ...(sm.s && typeof sm.s === 'object' ? { s: Object.fromEntries(Object.entries(sm.s).slice(0, 8).map(([k, v]) => [String(k).slice(0, 8), n(v)])) } : {}) };
}
/** 服务器自己从存档里摘的进度（管理一览用）：第几世、历代最高境界、仙身、自动存档那一世到哪了。 */
export function briefFromBundle(bundle) {
  const m = bundle && typeof bundle.meta === 'object' && bundle.meta ? bundle.meta : {};
  const n = (v) => Math.max(0, Math.floor(Number(v) || 0));
  // v10.0.6 一个账号最多 4 个角色：0 / r1 / r2 / r3
  const roles = ['0', 'r1', 'r2', 'r3'].map((k) => bundle?.slots?.[k]?.state).filter((st) => st && st.char).map((st) => ({
    name: String(st.char.name || '').slice(0, 20), realm: n(st.char.realm), layer: n(st.char.layer), age: Math.floor(n(st.char.age) / 12),
    turn: n(st.turn), place: String(st.char.location || '').slice(0, 20), done: Boolean(st.flags?.finished),
  }));
  const life = bundle?.slots?.['0']?.state || bundle?.slots?.[0]?.state || null;
  const c = life?.char || null;
  const x = m.xian && typeof m.xian === 'object' ? m.xian : null;
  return {
    maxRealm: n(m.maxRealm), runsDone: n(m.runs), karmaEarned: n(m.karmaEarned), cycle: n(m.cycle) || 1,
    ...(x ? { xian: { realm: n(x.realm), layer: n(x.layer), name: String(x.name || '').slice(0, 20) } } : {}),
    ...(c ? { life: { name: String(c.name || '').slice(0, 20), realm: n(c.realm), layer: n(c.layer), age: Math.floor(n(c.age) / 12), turn: n(life.turn), place: String(c.location || '').slice(0, 20), dead: Boolean(life.dead || c.dead) } } : {}),
    roles,
    v: String(bundle?.ver || '').slice(0, 20),
  };
}

/** 从存档包里算排行用的成绩（服务器自己算，不信游戏单独报的数）。 */
export function rankFromBundle(bundle) {
  const m = bundle && typeof bundle.meta === 'object' && bundle.meta ? bundle.meta : {};
  // 历代最高境界：meta.maxRealm（老字段）+ meta.maxRealmLayer / maxRealmAt（新字段，没有就当 0）
  const best = m.bestRealm && typeof m.bestRealm === 'object' ? m.bestRealm : { realm: m.maxRealm, layer: m.maxRealmLayer, at: m.maxRealmAt };
  const num = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  return {
    best_realm: num(best.realm, 99),
    best_layer: num(best.layer, 99),
    realm_at: num(best.at, 9e15),
    best_score: num(m.bestLifeScore ?? m.bestLifeKarma, 1e9),
    karma: num(m.karmaEarned, 1e12),
    runs: num(m.runs, 1e7),
  };
}

/** TapTap 一次性登录码 → openid。 */
async function exchangeCode(code) {
  if (DEV && typeof code === 'string' && code.startsWith('dev:')) {
    // 设了测试口令就只认带口令的测试码（服务器在公网上，不能谁都能注册）
    if (DEV_KEY && !code.startsWith(`dev:${DEV_KEY}:`)) throw httpErr(401, '测试登录口令不对');
    return { openid: `dev_${sha(code).slice(0, 24)}` };
  }
  if (!SECRET) throw httpErr(503, '服务器还没配置小游戏密钥');
  const q = new URLSearchParams({ appid: APPID, secret: SECRET, js_code: String(code || ''), grant_type: 'authorization_code' });
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(`${TAP_HOST}/auth/v1/jscode2session?${q}`, { signal: ctl.signal });
    const j = await res.json().catch(() => ({}));
    if (!j.openid) throw httpErr(401, `TapTap 登录校验失败${j.errcode ? `（${j.errcode}）` : ''}`);
    return { openid: String(j.openid), unionid: j.unionid ? String(j.unionid) : null };
  } catch (e) {
    if (e.status) throw e;
    throw httpErr(502, '连不上 TapTap 校验服务');
  } finally {
    clearTimeout(t);
  }
}

function httpErr(status, msg) {
  const e = new Error(msg);
  e.status = status;
  return e;
}

/** 简单限流：每个 IP / 玩家每分钟最多 n 次。 */
function limiter(perMin, clock = () => Date.now()) {
  const hits = new Map();
  return (key) => {
    const now = clock();
    const arr = (hits.get(key) || []).filter((t) => now - t < 60000);
    if (arr.length >= perMin) return false;
    arr.push(now);
    hits.set(key, arr);
    if (hits.size > 50000) hits.clear();
    return true;
  };
}

export function createApp(db, { exchange = exchangeCode, now = () => Date.now(), randomFn = undefined, adminKey = undefined } = {}) {
  // v10.0.4：存档带一份进度摘要（列表里不用解开整份存档）
  try { db.exec('ALTER TABLE saves ADD COLUMN summary TEXT'); } catch { /* 已有 */ }
  const st = {
    playerByOpenid: db.prepare('SELECT * FROM players WHERE openid = ?'),
    playerByNo: db.prepare('SELECT * FROM players WHERE no = ?'),
    insertPlayer: db.prepare('INSERT INTO players(openid, unionid, created_at, last_login) VALUES (?, ?, ?, ?)'),
    touchPlayer: db.prepare('UPDATE players SET last_login = ?, unionid = COALESCE(?, unionid) WHERE no = ?'),
    setName: db.prepare('UPDATE players SET name = ? WHERE no = ?'),
    insertToken: db.prepare('INSERT INTO tokens(hash, player_no, expires_at) VALUES (?, ?, ?)'),
    tokenGet: db.prepare('SELECT * FROM tokens WHERE hash = ?'),
    tokenPurge: db.prepare('DELETE FROM tokens WHERE expires_at < ?'),
    insertSave: db.prepare('INSERT INTO saves(player_no, saved_at, size, data, summary) VALUES (?, ?, ?, ?, ?)'),
    latestSave: db.prepare('SELECT id, saved_at, size, data, summary FROM saves WHERE player_no = ? ORDER BY id DESC LIMIT 1'),
    latestSaveMeta: db.prepare('SELECT id, saved_at, size, summary FROM saves WHERE player_no = ? ORDER BY id DESC LIMIT 1'),
    adminPlayers: db.prepare(`SELECT p.no, p.openid, p.name, p.created_at, p.last_login, p.banned,
      (SELECT COUNT(*) FROM saves s WHERE s.player_no = p.no) AS n_saves,
      (SELECT saved_at FROM saves s WHERE s.player_no = p.no ORDER BY id DESC LIMIT 1) AS saved_at,
      (SELECT size FROM saves s WHERE s.player_no = p.no ORDER BY id DESC LIMIT 1) AS size,
      (SELECT summary FROM saves s WHERE s.player_no = p.no ORDER BY id DESC LIMIT 1) AS summary
      FROM players p ORDER BY p.last_login DESC LIMIT ?`),
    adminSave: db.prepare('SELECT id, saved_at, size, data FROM saves WHERE player_no = ? ORDER BY id DESC LIMIT 1'),
    saveList: db.prepare('SELECT id, saved_at, size FROM saves WHERE player_no = ? ORDER BY id DESC LIMIT ?'),
    saveById: db.prepare('SELECT id, saved_at, size, data FROM saves WHERE player_no = ? AND id = ?'),
    trimSaves: db.prepare('DELETE FROM saves WHERE player_no = ? AND id NOT IN (SELECT id FROM saves WHERE player_no = ? ORDER BY id DESC LIMIT ?)'),
    rankGet: db.prepare('SELECT * FROM ranks WHERE player_no = ?'),
    rankUpsert: db.prepare(`INSERT INTO ranks(player_no, name, best_realm, best_layer, realm_at, best_score, karma, runs, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(player_no) DO UPDATE SET name = excluded.name, best_realm = excluded.best_realm, best_layer = excluded.best_layer,
        realm_at = excluded.realm_at, best_score = excluded.best_score, karma = excluded.karma, runs = excluded.runs, updated_at = excluded.updated_at`),
    rankName: db.prepare('UPDATE ranks SET name = ? WHERE player_no = ?'),
    topRealm: db.prepare(`SELECT r.player_no, r.name, r.best_realm, r.best_layer, r.best_score FROM ranks r JOIN players p ON p.no = r.player_no
      WHERE p.banned = 0 ORDER BY r.best_realm DESC, r.best_layer DESC, r.realm_at ASC, r.player_no ASC LIMIT ?`),
    topScore: db.prepare(`SELECT r.player_no, r.name, r.best_realm, r.best_layer, r.best_score FROM ranks r JOIN players p ON p.no = r.player_no
      WHERE p.banned = 0 AND r.best_score > 0 ORDER BY r.best_score DESC, r.updated_at ASC, r.player_no ASC LIMIT ?`),
    myRealmRank: db.prepare(`SELECT COUNT(*) AS n FROM ranks r JOIN players p ON p.no = r.player_no WHERE p.banned = 0 AND (
      r.best_realm > ? OR (r.best_realm = ? AND r.best_layer > ?) OR (r.best_realm = ? AND r.best_layer = ? AND r.realm_at < ?))`),
    myScoreRank: db.prepare('SELECT COUNT(*) AS n FROM ranks r JOIN players p ON p.no = r.player_no WHERE p.banned = 0 AND r.best_score > ?'),
    countRanks: db.prepare('SELECT COUNT(*) AS n FROM ranks'),
  };
  const loginLimit = limiter(20, now);
  const saveLimit = limiter(12, now);
  const readLimit = limiter(60, now);

  function auth(req) {
    const h = String(req.headers.authorization || '');
    const tok = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
    if (!tok) throw httpErr(401, '没有登录');
    const row = st.tokenGet.get(sha(tok));
    if (!row || row.expires_at < now()) throw httpErr(401, '登录已过期，请重新登录');
    const p = st.playerByNo.get(row.player_no);
    if (!p) throw httpErr(401, '账号不存在');
    if (p.banned) throw httpErr(403, '账号已被封禁');
    return p;
  }

  const ADMIN = adminKey !== undefined ? adminKey : (process.env.WENDAO_ADMIN_KEY || '');
  function adminOnly(url) {
    if (!ADMIN || url.searchParams.get('key') !== ADMIN) throw httpErr(403, '没有权限');
  }

  function me(p) {
    return { no: p.no, name: p.name || null, createdAt: p.created_at };
  }

  function rankOf(p) {
    const r = st.rankGet.get(p.no);
    if (!r) return null;
    const realmRank = st.myRealmRank.get(r.best_realm, r.best_realm, r.best_layer, r.best_realm, r.best_layer, r.realm_at).n + 1;
    const scoreRank = r.best_score > 0 ? st.myScoreRank.get(r.best_score).n + 1 : null;
    return { realm: r.best_realm, layer: r.best_layer, score: r.best_score, realmRank, scoreRank };
  }

  const routes = {
    'POST /v1/login': async (req, body, ip) => {
      if (!loginLimit(ip)) throw httpErr(429, '登录太频繁，稍后再试');
      // 一个 TapTap 账号对应一个玩家号（只认 TapTap 登录码；内测包另有带口令的测试码）
      const { openid, unionid = null } = await exchange(body.code);
      const t = now();
      let p = st.playerByOpenid.get(openid);
      let isNew = false;
      if (!p) {
        st.insertPlayer.run(openid, unionid, t, t);
        p = st.playerByOpenid.get(openid);
        isNew = true;
      } else {
        st.touchPlayer.run(t, unionid, p.no);
      }
      if (p.banned) throw httpErr(403, '账号已被封禁');
      const name = cleanName(body.name);
      if (name && !p.name) { st.setName.run(name, p.no); p.name = name; }
      const token = crypto.randomBytes(32).toString('base64url');
      st.insertToken.run(sha(token), p.no, t + TOKEN_DAYS * 86400000);
      if (Math.random() < 0.05) st.tokenPurge.run(t);
      const save = st.latestSave.get(p.no);
      return { token, player: me(p), isNew, save: save ? { id: save.id, savedAt: save.saved_at, size: save.size } : null, rank: rankOf(p) };
    },

    'GET /v1/me': async (req) => {
      const p = auth(req);
      if (!readLimit(`r${p.no}`)) throw httpErr(429, '请求太频繁');
      const save = st.latestSaveMeta.get(p.no);
      return { player: me(p), save: save ? { id: save.id, savedAt: save.saved_at, size: save.size, summary: parseJson(save.summary) } : null, rank: rankOf(p) };
    },

    'POST /v1/name': async (req, body) => {
      const p = auth(req);
      const name = cleanName(body.name);
      if (!name) throw httpErr(400, '道号不能为空');
      st.setName.run(name, p.no);
      st.rankName.run(name, p.no);
      return { player: me({ ...p, name }) };
    },

    'PUT /v1/save': async (req, body) => {
      const p = auth(req);
      if (!saveLimit(`s${p.no}`)) throw httpErr(429, '上传太频繁，稍后自动补传');
      const bundle = body.bundle;
      if (!bundle || typeof bundle !== 'object' || bundle.kind !== 'wendao-cloud') throw httpErr(400, '存档格式不对');
      const data = JSON.stringify(bundle);
      const t = now();
      // 防止旧手机拿旧档盖新档：客户端带上它上次看到的存档号，对不上就拒绝，让它先合并
      const latest = st.latestSave.get(p.no);
      if (latest && body.baseId != null && Number(body.baseId) !== latest.id) {
        throw httpErr(409, '云端有更新的存档，请先合并');
      }
      const summary = JSON.stringify({ ...cleanSummary(body.summary), ...briefFromBundle(bundle) });
      const r = st.insertSave.run(p.no, t, data.length, data, summary);
      st.trimSaves.run(p.no, p.no, KEEP_SAVES);
      if (String(p.openid).startsWith('anon_')) return { id: Number(r.lastInsertRowid), savedAt: t, rank: null };
      const rk = rankFromBundle(bundle);
      const old = st.rankGet.get(p.no);
      // 排行只升不降（取历史最好）
      const better = !old || rk.best_realm > old.best_realm || (rk.best_realm === old.best_realm && rk.best_layer > old.best_layer);
      st.rankUpsert.run(
        p.no, p.name || null,
        better ? rk.best_realm : old.best_realm,
        better ? rk.best_layer : old.best_layer,
        better ? (rk.realm_at || t) : old.realm_at,
        Math.max(rk.best_score, old?.best_score || 0),
        Math.max(rk.karma, old?.karma || 0),
        Math.max(rk.runs, old?.runs || 0),
        t,
      );
      return { id: Number(r.lastInsertRowid), savedAt: t, rank: rankOf(p) };
    },

    'GET /v1/save': async (req, body, ip, url) => {
      const p = auth(req);
      if (!readLimit(`r${p.no}`)) throw httpErr(429, '请求太频繁');
      const id = url.searchParams.get('id');
      const row = id ? st.saveById.get(p.no, Number(id)) : st.latestSave.get(p.no);
      if (!row) return { save: null };
      return { save: { id: row.id, savedAt: row.saved_at, size: row.size, bundle: JSON.parse(row.data) } };
    },

    'GET /v1/saves': async (req) => {
      const p = auth(req);
      return { saves: st.saveList.all(p.no, KEEP_SAVES).map((r) => ({ id: r.id, savedAt: r.saved_at, size: r.size })) };
    },

    'GET /v1/rank': async (req, body, ip, url) => {
      if (!readLimit(ip)) throw httpErr(429, '请求太频繁');
      const board = url.searchParams.get('board') === 'score' ? 'score' : 'realm';
      const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit')) || 50));
      const rows = (board === 'score' ? st.topScore : st.topRealm).all(limit);
      let mine = null;
      try { mine = rankOf(auth(req)); } catch { /* 没登录也能看榜 */ }
      return {
        board,
        total: st.countRanks.get().n,
        list: rows.map((r, i) => ({ rank: i + 1, no: r.player_no, name: r.name || `道友${r.player_no}`, realm: r.best_realm, layer: r.best_layer, score: r.best_score })),
        mine,
      };
    },

    'GET /v1/health': async () => ({ ok: true, secret: Boolean(SECRET), dev: DEV }),

    // 管理：所有玩家的进度一览（口令 WENDAO_ADMIN_KEY，只在服务器上）
    'GET /v1/admin/players': async (req, body, ip, url) => {
      adminOnly(url);
      const limit = Math.max(1, Math.min(2000, Number(url.searchParams.get('limit')) || 500));
      const rows = st.adminPlayers.all(limit).map((r) => ({
        no: r.no, name: r.name, kind: String(r.openid).startsWith('anon_') ? '设备号' : String(r.openid).startsWith('dev_') ? '测试' : 'TapTap',
        createdAt: r.created_at, lastLogin: r.last_login, banned: Boolean(r.banned), saves: r.n_saves, savedAt: r.saved_at, size: r.size, summary: parseJson(r.summary),
      }));
      return { total: rows.length, players: rows };
    },
    'GET /v1/admin/save': async (req, body, ip, url) => {
      adminOnly(url);
      const row = st.adminSave.get(Number(url.searchParams.get('no')) || 0);
      return { save: row ? { id: row.id, savedAt: row.saved_at, size: row.size, bundle: JSON.parse(row.data) } : null };
    },
  };
  // v10.1 仙界联网：神庭官位、真人挑战、共享榜单
  installXian(db, routes, { auth, now, httpErr, limiter, ...(randomFn ? { randomFn } : {}) });
  // 问题反馈与自动报错
  installFeedback(db, routes, { auth, now, httpErr, limiter, ...(adminKey !== undefined ? { adminKey } : {}) });

  return async function handle(req, res) {
    const url = new URL(req.url, 'http://x');
    const path = url.pathname.replace(/^\/wendao-api/, '') || '/';
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Max-Age', '86400');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    const fn = routes[`${req.method} ${path}`];
    const send = (status, obj) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(obj));
    };
    if (!fn) { send(404, { error: '没有这个接口' }); return; }
    try {
      let body = {};
      if (req.method === 'POST' || req.method === 'PUT') {
        const chunks = [];
        let size = 0;
        for await (const c of req) {
          size += c.length;
          if (size > MAX_BODY) throw httpErr(413, '存档太大');
          chunks.push(c);
        }
        const text = Buffer.concat(chunks).toString('utf8');
        try { body = text ? JSON.parse(text) : {}; } catch { throw httpErr(400, '请求格式不对'); }
        // 传上来 null、数字、数组的，一律当空对象（各接口按缺参数回 400，不在读 body.xxx 时崩成 500）
        if (!body || typeof body !== 'object' || Array.isArray(body)) body = {};
      }
      const ip = String(req.headers['cf-connecting-ip'] || req.headers['x-real-ip'] || req.socket.remoteAddress || '');
      send(200, await fn(req, body, ip, url));
    } catch (e) {
      const status = e.status || 500;
      if (status >= 500) console.error(new Date().toISOString(), req.method, path, e);
      send(status, { error: status >= 500 && !e.status ? '服务器出错了' : e.message });
    }
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const db = openDb();
  const handle = createApp(db);
  http.createServer(handle).listen(PORT, '127.0.0.1', () => {
    console.log(`wendao-api 已启动 127.0.0.1:${PORT}${DEV ? '（测试模式）' : ''}${SECRET ? '' : '，还没配置小游戏密钥'}`);
  });
}
