/**
 * v10.6 仙界联网玩法（内测，不提审）：十道圣位、论道擂台、纪元天劫、八司工程、道统争锋。
 *
 * - 规则和单机同一套（src/engine/xianWorld.js），服务器手里是全服共享的一个 world（存一行 JSON）。
 * - 玩家的斗法面板只认服务器存的快照（PUT /v1/xian 上传、洗过的），不信客户端临时报的。
 * - 胜负用服务器的随机数当种子掷；奖励由客户端入账（单机游戏的存档本来就在玩家手里）。
 * - 捐材料：服务器只记功勋，材料由客户端在成功后扣。
 */
import * as W from '../src/engine/xianWorld.js';
import { XIAN_REALMS } from '../src/engine/xian.js';
import { LAWS } from '../src/data/realms.js';
import { FORTS, wonderBonus } from '../src/data/xianCraft.js';

const DAY = 86400000;

export function installWorld(db, routes, { auth, now, httpErr, limiter, randomFn, rowOf, rowSpec, horn }) {
  db.exec(`CREATE TABLE IF NOT EXISTS xian_world (key TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at INTEGER NOT NULL)`);
  const st = {
    get: db.prepare('SELECT json FROM xian_world WHERE key = ?'),
    put: db.prepare('INSERT INTO xian_world(key, json, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET json = excluded.json, updated_at = excluded.updated_at'),
    active: db.prepare('SELECT COUNT(*) AS n FROM xian WHERE updated_at > ?'),
    top: db.prepare('SELECT MAX(realm * 4 + layer) AS m FROM xian WHERE updated_at > ?'),
    // 前两成玩家在哪一境（新人追赶用）
    p80: db.prepare('SELECT realm FROM xian WHERE updated_at > ? ORDER BY realm DESC, layer DESC LIMIT 1 OFFSET ?'),
    mentors: db.prepare('SELECT player_no, name FROM xian WHERE updated_at > ? AND realm >= ? ORDER BY player_no LIMIT 200'),
  };
  const readLimit = limiter(90, now);
  const writeLimit = limiter(40, now);
  /** 读全服世界。那一行 JSON 坏了（手改、写一半断电）就先原样备份到 world_bad_时间，再从空世界接着跑，不让所有联网玩法一起报错。 */
  const load = () => {
    const raw = st.get.get('world')?.json || '{}';
    try {
      return W.normalizeWorld(JSON.parse(raw));
    } catch (e) {
      const t = now();
      st.put.run(`world_bad_${t}`, raw, t);
      console.error(new Date(t).toISOString(), '全服世界 JSON 读不出来，已备份并重建', e.message);
      return W.normalizeWorld({});
    }
  };
  const save = (w, t) => st.put.run('world', JSON.stringify(w), t);
  const active = (t) => Math.max(1, st.active.get(t - 7 * DAY).n);
  /** 残影的参照境界：最近七天最高的真人。 */
  const ref = (t) => Math.max(1, (st.top.get(t - 7 * DAY).m || 4) / 4);

  function meFor(p, t) {
    const row = rowOf(p.no);
    if (!row) throw httpErr(400, '先同步仙身');
    const spec = rowSpec(row, 'challenge');
    const dao = typeof row.dao === 'string' ? JSON.parse(row.dao || '{}') : (row.dao || {});
    const laws = typeof row.laws === 'string' ? JSON.parse(row.laws || '{}') : (row.laws || {});
    const ids = LAWS.map((l) => l.id);
    const want = (Array.isArray(dao.lineup) ? dao.lineup : []).filter((q, i, a) => ids.includes(q) && a.indexOf(q) === i);
    const rest = ids.filter((q) => !want.includes(q)).sort((a, b) => (laws[b] || 0) - (laws[a] || 0));
    const lineupLaws = [...want, ...(want.includes(spec.main) ? [] : [spec.main]), ...rest].filter((q, i, a) => a.indexOf(q) === i).slice(0, 3);
    const lineup = lineupLaws.map((law) => ({ ...spec, main: law, subs: (spec.subs || []).filter((q) => q !== law), order: law === spec.main ? spec.order : [] }));
    return { id: String(p.no), name: row.name || `道友${p.no}`, level: row.realm + row.layer / 4, realm: row.realm, laws, main: spec.main, spec, lineup, rank: row.rank || 8 };
  }
  const seed = () => String(Math.floor(randomFn() * 1e9));
  /** 前两成玩家所在境界（人太少时按最高的算）。 */
  const catchRef = (t) => { const n = active(t); const r = st.p80.get(t - 7 * DAY, Math.max(0, Math.floor(n * 0.2) - 1)); return r ? r.realm : 0; }

  routes['GET /v1/xian/world'] = async (req) => {
    const p = auth(req);
    if (!readLimit(`w${p.no}`)) throw httpErr(429, '请求太频繁');
    const t = now();
    const me = meFor(p, t);
    const w = load();
    const n = active(t);
    const def = W.throneDefend(w, me.id, t, seed(), ref(t));
    const out = {
      thrones: W.throneStatus(w, me, t, ref(t)), throneDefense: def,
      arena: W.arenaStatus(w, me, t), arenaFoes: W.arenaFoes(w, me, t),
      jie: W.jieStatus(w, me, t, n), proj: W.projStatus(w, me, t, n), war: W.warStatus(w, me, t, ref(t)), mentor: W.mentorStatus(w, me, t), catchRef: { realm: catchRef(t), at: t }, active: n, serverTime: t,
    };
    save(w, t);
    return out;
  };

  routes['POST /v1/xian/world'] = async (req, body) => {
    const p = auth(req);
    if (!writeLimit(`w${p.no}`)) throw httpErr(429, '太频繁');
    const t = now();
    const me = meFor(p, t);
    const w = load();
    const n = active(t);
    const a = body && typeof body.args === 'object' && body.args ? body.args : {};
    const act = `${body?.feature}.${body?.action}`;
    let r;
    switch (act) {
      case 'throne.challenge': {
        r = W.throneChallenge(w, me, String(a.law), Number(a.i), t, seed(), ref(t));
        if (r.ok && r.win && r.seat === 0) horn('throne', p.no, me.name, `登上${LAWS.find((l) => l.id === r.law)?.name || ''}`, '道尊之位', t);
        break;
      }
      case 'throne.lecture': r = W.throneLecture(w, me, t); break;
      case 'arena.fight': r = W.arenaFight(w, me, String(a.foe), t, seed(), Array.isArray(a.order) ? a.order : undefined); break;
      case 'arena.buy': r = W.arenaBuy(w, me, String(a.item), t); break;
      case 'arena.season': r = W.arenaSeasonClaim(w, me, t); break;
      case 'jie.attack': {
        // 御劫大阵的加成按服务器自己的奇观等级算，不信客户端报的
        r = W.jieAttack(w, me, t, seed(), n, wonderBonus(w.proj?.levels).jie);
        if (r.ok && r.killed) horn('jie', p.no, me.name, '斩下最后一刀，', `${W.eraOf(t).boss.name}伏诛`, t);
        break;
      }
      case 'jie.claim': r = W.jieClaim(w, me, t, n); break;
      case 'proj.vote': r = W.projVote(w, me, String(a.id), t, n); break;
      case 'proj.donate': {
        // 一次最多捐的量（防客户端乱报）
        const res = {};
        for (const [k, v] of Object.entries(a.res || {})) if (/^[a-z_0-9]{2,16}$/.test(k)) res[k] = Math.max(0, Math.min(100000, Math.floor(Number(v) || 0)));
        r = W.projDonate(w, me, res, t, n);
        break;
      }
      case 'war.join': r = W.warJoin(w, me, String(a.fac), t); break;
      case 'war.garrison': r = W.warGarrison(w, me, String(a.fort), t); break;
      case 'war.attack': {
        r = W.warAttack(w, me, String(a.fort), t, seed(), ref(t));
        if (r.ok && r.taken) horn('war', p.no, me.name, '攻破', FORTS.find((f) => f.id === a.fort)?.name || '要塞', t);
        break;
      }
      case 'war.daily': r = W.warDaily(w, me, t); break;
      case 'mentor.ask': {
        const gap = Math.max(0, catchRef(t) - me.realm);
        const list = st.mentors.all(t - 7 * DAY, me.realm + 2).map((q) => ({ id: String(q.player_no), name: q.name || `道友${q.player_no}` }));
        r = W.mentorAsk(w, me, gap, list, t);
        break;
      }
      case 'mentor.claim': r = W.mentorClaim(w, me); break;
      default: throw httpErr(400, '没有这个动作');
    }
    save(w, t);
    return r;
  };
  return { load };
}
export { XIAN_REALMS };
