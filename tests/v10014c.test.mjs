// v10.0.14 第三轮复审复现（存底后本机接着玩、同一人物两段进度）：修好后必须一直通过
import test from 'node:test';
import assert from 'node:assert/strict';

const R = new URL("../src/engine/", import.meta.url).href;
const { createServerSync, _resetMem } = await import(R + 'serverSave.js');
const { SaveStore } = await import(R + 'save.js');

const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
// 同一个人物（名字、灵根、种子都相同），只是进度（savedAt、境界）不同
const life = (name, savedAt = 1, realm = 1) => ({ version: 8, savedAt, state: { version: 8, char: { name, attrs: {}, inventory: [], realm, layer: 0, hp: 10, age: 240, location: '青石镇', rootId: 'jin' }, scene: { id: 'hub' }, seed: name.length, flags: {} } });

function srv({ hook = null, cfg = undefined } = {}) {
  const db = new Map(); let id = 100; let codeNo = 7;
  const fetchFn = async (url, opt) => {
    const path = url.replace('https://srv', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    const err = (s, e) => ({ ok: false, status: s, json: async () => ({ error: e }) });
    if (path === '/v1/events') return ok({});
    if (hook) { const h = await hook(path, opt, body, db); if (h) return h; }
    const meta = (z) => (z ? { id: z.id, summary: z.summary } : null);
    if (path === '/v1/login') { const z = (db.get(codeNo) || []).at(-1); return ok({ token: `tok${codeNo}`, player: { no: codeNo }, save: meta(z), cfg }); }
    const no = Number(String(opt.headers.Authorization || '').replace('Bearer tok', ''));
    if (!no) return err(401, '没有登录');
    const list = db.get(no) || []; const latest = list.at(-1);
    if (path === '/v1/me') return ok({ player: { no }, save: meta(latest), cfg });
    if (path === '/v1/save' && opt.method === 'GET') return ok({ save: latest ? { id: latest.id, bundle: latest.bundle } : null });
    if (path === '/v1/save' && opt.method === 'PUT') {
      if (body.baseId != null && (!latest || Number(body.baseId) !== latest.id)) return err(409, 'conflict');
      const nid = id++; list.push({ id: nid, bundle: body.bundle, summary: body.summary }); db.set(no, list);
      return ok({ id: nid });
    }
    return err(404, 'x');
  };
  return { db, fetchFn, setCode: (n) => { codeNo = n; } };
}
const tap = { login: ({ success }) => success({ code: 'c' }) };
const mk = (sv, st, more = {}) => createServerSync({ store: more.store || new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick, ...more });


test('复审3-B2：存底后本机接着玩（甲进度更新、取出了收起的一世），主人回来时本机新进度和跨世进度都不能退回', async () => {
  _resetMem();
  let dlFail = false;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => {
    if (o.headers.Authorization === 'Bearer tok7' && o.method === 'PUT' && dlFail) return { ok: false, status: 502, json: async () => ({ error: 'x' }) };
    if (dlFail && p === '/v1/save' && o.method === 'GET') return { ok: false, status: 502, json: async () => ({ error: 'x' }) };
    return null;
  } });
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 50, karmaPoints: 50, runs: 1, cycle: 1 }));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5, 1)));
  st.setItem('wendao.v3.slot.park', JSON.stringify(life('丙丙', 4, 1)));
  const a = mk(sv, st); await a.connect(); await a.whenIdle();
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 50, 3)));
  st.setItem('wendao.v3.dirty', '1');
  sv.db.set(8, [{ id: 60, bundle: { kind: 'wendao-cloud', v: 2, meta: {}, slots: { 0: life('乙', 10) } }, summary: {} }]);
  sv.setCode(8); dlFail = true;
  await mk(sv, st).connect();
  assert.ok(([...st.m.keys()].some((k) => k.startsWith('wendao.v3.orphan.7.')) || null));
  // 本机还是 7 号的：接着玩，甲到境界 7；把收起的一世取出来（park 位空了）
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 70, 7)));
  st.removeItem('wendao.v3.slot.park');
  st.setItem('wendao.v3.meta', JSON.stringify({ karmaEarned: 500, karmaPoints: 500, runs: 9, cycle: 1 }));
  dlFail = false; sv.setCode(7);
  const c = mk(sv, st); await c.connect(); await c.whenIdle();
  await c.upload(0); // 之后定时上传照常发生
  const loc = JSON.parse(st.getItem('wendao.v3.slot.0')).state.char.realm;
  const srvRealm = sv.db.get(7).at(-1).bundle.slots['0'].state.char.realm;
  const karma = JSON.parse(st.getItem('wendao.v3.meta')).karmaEarned;
  console.log('  本机甲境界', loc, ' 服务器最新甲境界', srvRealm, ' 本机轮回点累计', karma);
  assert.equal(srvRealm, 7, '服务器最新一份的甲退回了旧进度');
});

test('复审3-A2：同一人物别处那份更晚但境界更低：两段进度都要留下', async () => {
  _resetMem();
  let dead7 = false;
  const sv = srv({ cfg: { fast: false }, hook: async (p, o) => (dead7 && o.headers.Authorization === 'Bearer tok7' && o.method === 'PUT' ? { ok: false, status: 502, json: async () => ({ error: 'x' }) } : null) });
  const st = mem();
  st.setItem('wendao.v3.meta', JSON.stringify({ runs: 1 }));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5, 1)));
  const a = mk(sv, st); await a.connect(); await a.whenIdle();
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 9000, 9)));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8); dead7 = true;
  const b = mk(sv, st); await b.connect(); await b.whenIdle();
  sv.db.get(7).push({ id: 998, bundle: { kind: 'wendao-cloud', v: 2, meta: {}, slots: { 0: life('甲', 9500, 2) } }, summary: {} });
  dead7 = false; sv.setCode(7);
  const c = mk(sv, st); await c.connect(); await c.whenIdle();
  const all = [...st.m.values()].join('\n') + JSON.stringify(sv.db.get(7));
  console.log('  境界 9 还在吗:', all.includes('"realm":9'));
  assert.ok(all.includes('"realm":9'));
});
