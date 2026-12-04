/**
 * 问题反馈与自动报错（v10.1）：玩家在游戏里写的反馈、游戏自己捕到的报错，都存进服务器，方便复现。
 *
 * - POST /v1/feedback   不登录也能发；带上版本号、手机信息、最近几步操作，可选附存档（最多 1MB）。
 * - 自动报错按「报错内容 + 位置」合并：同一个错只存一条，记次数和最后一次时间，不刷爆数据库。
 * - 查看：GET /v1/admin/feedback?key=管理口令（口令放服务器环境变量 WENDAO_ADMIN_KEY，不进游戏）。
 */
import crypto from 'node:crypto';

const MAX_TEXT = 2000;
const MAX_SAVE = 1024 * 1024;
const MAX_CONTEXT = 16 * 1024;

const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n);

export function migrateFeedback(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at INTEGER NOT NULL,
      last_at INTEGER NOT NULL,
      count INTEGER NOT NULL DEFAULT 1,
      kind TEXT NOT NULL,
      player_no INTEGER,
      version TEXT,
      device TEXT,
      text TEXT,
      sig TEXT,
      context TEXT,
      save TEXT,
      status TEXT NOT NULL DEFAULT 'new'
    );
    CREATE INDEX IF NOT EXISTS feedback_sig ON feedback(sig);
    CREATE INDEX IF NOT EXISTS feedback_at ON feedback(id DESC);
  `);
}

export function installFeedback(db, routes, { auth, now, httpErr, limiter, adminKey = process.env.WENDAO_ADMIN_KEY || '' }) {
  migrateFeedback(db);
  const st = {
    insert: db.prepare('INSERT INTO feedback(at, last_at, kind, player_no, version, device, text, sig, context, save) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    bySig: db.prepare("SELECT id, count FROM feedback WHERE sig = ? AND kind = 'error' ORDER BY id DESC LIMIT 1"),
    bump: db.prepare('UPDATE feedback SET count = count + 1, last_at = ?, version = ?, context = ? WHERE id = ?'),
    list: db.prepare('SELECT id, at, last_at, count, kind, player_no, version, device, text, status, length(save) AS save_size FROM feedback WHERE (? = \'\' OR kind = ?) ORDER BY last_at DESC LIMIT ?'),
    get: db.prepare('SELECT * FROM feedback WHERE id = ?'),
    setStatus: db.prepare('UPDATE feedback SET status = ? WHERE id = ?'),
    countNew: db.prepare("SELECT kind, COUNT(*) AS n, SUM(count) AS hits FROM feedback WHERE status = 'new' GROUP BY kind"),
  };
  const sendLimit = limiter(10, now);

  routes['POST /v1/feedback'] = async (req, body, ip) => {
    if (!sendLimit(`f${ip}`)) throw httpErr(429, '发得太频繁，稍后再试');
    let playerNo = null;
    try { playerNo = auth(req).no; } catch { /* 不登录也能发 */ }
    const kind = body.kind === 'error' ? 'error' : 'manual';
    const text = clip(body.text, MAX_TEXT).trim();
    if (kind === 'manual' && text.length < 2) throw httpErr(400, '写一两句遇到了什么问题');
    const version = clip(body.version, 40);
    const device = clip(body.device, 200);
    let context = '';
    try { context = JSON.stringify(body.context ?? {}).slice(0, MAX_CONTEXT); } catch { context = ''; }
    let save = null;
    if (body.save != null) {
      try { save = JSON.stringify(body.save); } catch { save = null; }
      if (save && save.length > MAX_SAVE) save = null;
    }
    const t = now();
    if (kind === 'error') {
      // 同一个错（内容 + 出错位置）只存一条
      const sig = crypto.createHash('sha1').update(`${text.slice(0, 300)}|${clip(body.where, 300)}`).digest('hex');
      const old = st.bySig.get(sig);
      if (old) {
        st.bump.run(t, version, context, old.id);
        return { ok: true, id: old.id, merged: true };
      }
      const r = st.insert.run(t, t, kind, playerNo, version, device, `${text}\n${clip(body.where, 1200)}`, sig, context, save);
      return { ok: true, id: Number(r.lastInsertRowid) };
    }
    const r = st.insert.run(t, t, kind, playerNo, version, device, text, null, context, save);
    return { ok: true, id: Number(r.lastInsertRowid) };
  };

  function admin(url) {
    if (!adminKey || url.searchParams.get('key') !== adminKey) throw httpErr(403, '没有权限');
  }

  routes['GET /v1/admin/feedback'] = async (req, body, ip, url) => {
    admin(url);
    const id = url.searchParams.get('id');
    if (id) {
      const row = st.get.get(Number(id));
      if (!row) throw httpErr(404, '没有这条');
      return { item: { ...row, context: row.context ? JSON.parse(row.context) : null, save: url.searchParams.get('save') === '1' && row.save ? JSON.parse(row.save) : undefined } };
    }
    const kind = ['manual', 'error'].includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : '';
    const limit = Math.max(1, Math.min(200, Number(url.searchParams.get('limit')) || 50));
    return { summary: st.countNew.all(), list: st.list.all(kind, kind, limit) };
  };

  routes['POST /v1/admin/feedback'] = async (req, body, ip, url) => {
    admin(url);
    const status = ['new', 'seen', 'fixed', 'ignored'].includes(body.status) ? body.status : 'seen';
    st.setStatus.run(status, Number(body.id));
    return { ok: true };
  };
}
