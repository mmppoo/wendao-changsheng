// v10.0.8 独立审查查出的问题：每一条写成「正确行为」的测试，以后任何版本都不准再犯
import test from 'node:test';
import assert from 'node:assert/strict';

const { createServerSync } = await import('../src/engine/serverSave.js');
const { SaveStore, createMirroredStorage, TOMBSTONE } = await import('../src/engine/save.js');
const { createCloudSync } = await import('../src/engine/cloud.js');

const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
const metaOf = (karma) => JSON.stringify({ karmaEarned: karma, karmaPoints: karma, runs: 1, cycle: 1 });
const life = (name, savedAt = 1) => ({ version: 8, savedAt, state: { version: 8, char: { name, attrs: {}, inventory: [], realm: 1, layer: 0, hp: 10, age: 240, location: '青石镇', rootId: 'jin' }, scene: { id: 'hub' }, seed: name.length, flags: {} } });

/** 多账号假服务器：当前 TapTap 账号 codeNo；凭证 tokN；存档带 summary（含上传编号 pid）。hook 可以改任何一次请求的结果。 */
function srv({ hook = null } = {}) {
  const db = new Map();
  let id = 100;
  const seen = [];
  let codeNo = 7;
  const fetchFn = async (url, opt) => {
    const path = url.replace('https://srv', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    const err = (s, e) => ({ ok: false, status: s, json: async () => ({ error: e }) });
    if (path === '/v1/events') return ok({});
    seen.push(`${opt.method} ${path} ${opt.headers.Authorization || ''}`);
    if (hook) { const h = await hook(path, opt, body, db); if (h) return h; }
    const meta = (z) => (z ? { id: z.id, summary: z.summary } : null);
    if (path === '/v1/login') { const z = (db.get(codeNo) || []).at(-1); return ok({ token: `tok${codeNo}`, player: { no: codeNo }, save: meta(z) }); }
    const no = Number(String(opt.headers.Authorization || '').replace('Bearer tok', ''));
    if (!no) return err(401, '没有登录');
    const list = db.get(no) || [];
    const latest = list.at(-1);
    if (path === '/v1/me') return ok({ player: { no }, save: meta(latest) });
    if (path === '/v1/save' && opt.method === 'GET') return ok({ save: latest ? { id: latest.id, bundle: latest.bundle } : null });
    if (path === '/v1/save' && opt.method === 'PUT') {
      if (latest && body.baseId != null && Number(body.baseId) !== latest.id) return err(409, '云端有更新的存档，请先合并');
      const nid = id++;
      list.push({ id: nid, bundle: body.bundle, summary: body.summary });
      db.set(no, list);
      return ok({ id: nid });
    }
    return err(404, 'x');
  };
  return { db, seen, fetchFn, setCode: (n) => { codeNo = n; } };
}
const tap = { login: ({ success }) => success({ code: 'c' }) };
const mk = (sv, st, more = {}) => createServerSync({ store: more.store || new SaveStore(st), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick, ...more });
const fastenTimers = () => { const real = globalThis.setTimeout; globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, ms >= 2000 ? 1 : ms, ...a); h.unref = () => h; return h; }; return () => { globalThis.setTimeout = real; }; };

/** 先让玩家 7 在这台手机上有一份已同步的进度（本机 + 服务器）。 */
async function seedA(sv, st, karma = 50) {
  st.setItem('wendao.v3.meta', metaOf(karma));
  st.setItem('wendao.v3.slot.0', JSON.stringify(life('甲', 5)));
  const a = mk(sv, st);
  await a.connect();
  await a.whenIdle();
  return a;
}

test('【审查1】换 TapTap 账号：上一个账号的跨世进度、角色都不会留在本机，也不会传进新账号', async () => {
  const sv = srv();
  const st = mem();
  await seedA(sv, st, 50);
  sv.setCode(8); // 手机上换成了 8 号（服务器上没有存档）
  let switched = null;
  const b = mk(sv, st, { onAccountSwitched: (p) => { switched = p; } });
  await b.connect();
  await b.whenIdle();
  assert.equal(switched?.no, 8);
  assert.equal(st.getItem('wendao.v3.meta'), null, '本机没有甲的跨世进度');
  assert.equal(st.getItem('wendao.v3.slot.0'), null, '本机没有甲的角色');
  const up8 = sv.db.get(8)?.at(-1)?.bundle;
  assert.ok(!up8 || (!up8.meta && Object.keys(up8.slots || {}).length === 0), '8 号服务器上没有甲的东西');
  assert.equal(JSON.parse(sv.db.get(7).at(-1).bundle.meta ? JSON.stringify(sv.db.get(7).at(-1).bundle.meta) : '{}').karmaEarned, 50, '甲的服务器进度不受影响');
});

test('【审查1】换到一个服务器上有存档、但跨世进度为空的账号：本机跨世进度也清空', async () => {
  const sv = srv();
  sv.db.set(8, [{ id: 1, bundle: { kind: 'wendao-cloud', v: 2, meta: null, slots: {} }, summary: {} }]);
  const st = mem();
  await seedA(sv, st, 50);
  sv.setCode(8);
  const b = mk(sv, st);
  await b.connect();
  await b.whenIdle();
  assert.equal(b.status().player.no, 8);
  assert.equal(st.getItem('wendao.v3.meta'), null);
});

test('【审查2】TapTap 容器晚注入：注入前删掉的东西，注入后不会从容器那份「复活」', () => {
  const web = mem();
  const kvMap = new Map([['wendao.v3.slot.0', JSON.stringify(life('甲'))]]);
  let kvReady = false;
  const kv = { setStorageSync: (k, v) => kvMap.set(k, v), getStorageSync: (k) => kvMap.get(k) || '', removeStorageSync: (k) => kvMap.delete(k) };
  const s = createMirroredStorage(web, () => (kvReady ? kv : null), { flushDelayMs: 0 });
  s.removeItem('wendao.v3.slot.0');
  assert.equal(web.getItem('wendao.v3.slot.0'), TOMBSTONE, '记了删除记号');
  kvReady = true;
  assert.equal(s.getItem('wendao.v3.slot.0'), null, '容器准备好以后也读不到');
  assert.equal(kvMap.has('wendao.v3.slot.0'), false, '容器那份也删了');
  assert.equal(web.getItem('wendao.v3.slot.0'), null, '记号清掉了');
  s.setItem('wendao.v3.slot.0', 'x');
  assert.equal(s.getItem('wendao.v3.slot.0'), 'x', '之后照常能写');
});

test('【审查2】换号后容器晚注入：上一个账号的角色不会复活进新账号', async () => {
  const sv = srv();
  const web = mem();
  const kvMap = new Map();
  let kvReady = true;
  const kv = { setStorageSync: (k, v) => kvMap.set(k, v), getStorageSync: (k) => kvMap.get(k) || '', removeStorageSync: (k) => kvMap.delete(k) };
  const storage = createMirroredStorage(web, () => (kvReady ? kv : null), { flushDelayMs: 0 });
  await seedA(sv, storage, 50);
  assert.ok(kvMap.get('wendao.v3.slot.0'), '容器里有甲的角色');
  kvReady = false; // 这次打开容器晚到
  sv.setCode(8);
  const b = mk(sv, storage, { store: new SaveStore(storage) });
  await b.connect();
  kvReady = true;
  await b.whenIdle();
  assert.equal(storage.getItem('wendao.v3.slot.0'), null, '容器到了以后也读不到甲的角色');
  const up8 = sv.db.get(8)?.at(-1)?.bundle;
  assert.equal(Object.keys(up8?.slots || {}).length, 0, '8 号服务器上没有甲的角色');
});

test('【审查3】登录成功后后台首传失败：仍然算同步成功，能进游戏；过一会儿自动再传', async () => {
  let fail = 1;
  const sv = srv({ hook: (p, o) => (p === '/v1/save' && o.method === 'PUT' && fail-- > 0 ? { ok: false, status: 502, json: async () => ({ error: 'Bad Gateway' }) } : null) });
  const timers = [];
  const a = mk(sv, mem(), { setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });
  const s = await a.connect();
  await a.whenIdle();
  assert.equal(a.status().phase, 'ready', '没有变成出错');
  assert.equal(a.status().synced, true, '登录页照样能进');
  assert.equal(s.synced, true);
  const retry = timers.find((t) => t.ms === 30000);
  assert.ok(retry, '30 秒后自动再传');
  await retry.fn();
  await a.whenIdle();
  assert.equal(sv.db.get(7)?.length, 1, '再传成功了');
});

test('【审查4】老玩家升级：TapTap 老云存档很慢（超过等待时间）——先进游戏，后台找回并合并；TapTap 云端一个字都不写', async () => {
  const restoreTimers = fastenTimers();
  try {
    const sv = srv();
    const st = mem();
    st.setItem('wendao.v3.meta', metaOf(10));
    const store = new SaveStore(st);
    let listCb = null;
    const writes = [];
    const t = {
      env: { USER_DATA_PATH: '/u' },
      login: ({ success }) => success({ code: 'c' }),
      getCloudSaveManager: () => ({
        getArchiveList: ({ success }) => { listCb = () => success({ saves: [{ name: 'wendao_main', uuid: 'u1', fileId: 'f1', modifiedTime: 1, extra: JSON.stringify({ runs: 50, karma: 9000, cycle: 9, n: 1 }) }] }); },
        createArchive: (o) => { writes.push('create'); o.success({ uuid: 'u1' }); }, updateArchive: (o) => { writes.push('update'); o.success({}); }, getArchiveData: (o) => o.success({}),
      }),
      getFileSystemManager: () => ({ writeFile: (o) => { writes.push('file'); o.success({}); }, readFile: (o) => o.success({ data: JSON.stringify({ kind: 'wendao-cloud', meta: { karmaEarned: 9000, karmaPoints: 9000, runs: 50, cycle: 9 }, slots: {} }) }) }),
    };
    const cloud = createCloudSync({ store, getTap: () => t, readOnly: true });
    const migrate = async () => {
      const c = await cloud.init();
      if (c.phase === 'off' || c.phase === 'error') throw new Error('读不到');
      if (c.phase === 'ahead') await cloud.restore(async (slot, l, r) => ((Number(r?.savedAt) || 0) > (Number(l?.savedAt) || 0) ? 'cloud' : 'local'));
      store.migrateLegacySlots();
    };
    const a = createServerSync({ store, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => t, setTimer: () => 0, clearTimer: () => {}, sleep: async () => {}, onMigrate: migrate });
    const s = await a.connect();
    assert.equal(s.phase, 'ready', '先进游戏');
    assert.equal(s.legacy, 'pending');
    assert.equal(st.getItem('wendao.v3.legacyPending'), '1', '记下没并完（万一关掉，下次再试）');
    listCb(); // TapTap 这时才回来
    await a.whenIdle();
    assert.equal(JSON.parse(st.getItem('wendao.v3.meta')).karmaEarned, 9000, '老进度并进来了');
    assert.equal(st.getItem('wendao.v3.legacyPending'), null, '并完了，记号清掉');
    assert.deepEqual(writes, [], 'TapTap 云端一个字都没写');
  } finally { restoreTimers(); }
});

test('【审查4】老云存档这次读失败：记下没并完，服务器上也带着记号；下次打开（哪怕本机记号丢了）自动再试并合并', async () => {
  const sv = srv();
  const st = mem();
  let ok = false;
  let merged = 0;
  const onMigrate = async () => { if (!ok) throw new Error('TapTap 云存档暂时读不到'); merged++; };
  const a = mk(sv, st, { onMigrate });
  await a.connect();
  await a.whenIdle();
  assert.equal(st.getItem('wendao.v3.legacyPending'), '1');
  assert.equal(sv.db.get(7).at(-1).summary.lp, 1, '服务器那份带着「没并完」');
  st.removeItem('wendao.v3.legacyPending'); // 本机记号丢了也不怕
  ok = true;
  const b = mk(sv, st, { onMigrate });
  await b.connect();
  await b.whenIdle();
  assert.equal(merged, 1, '下次打开自动再试成功');
  assert.equal(b.status().legacy, '');
});

test('【审查5】上传回 200 但回包读不出：不当成功，「有没传的改动」还在，存档号不乱写', async () => {
  let broken = false;
  const sv = srv({ hook: (p, o) => (broken && p === '/v1/save' && o.method === 'PUT' ? { ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected end of JSON input'); } } : null) });
  const st = mem();
  const a = await seedA(sv, st);
  const base0 = st.getItem('wendao.v3.baseId');
  broken = true;
  a.markDirty(true);
  const r = await a.upload(0);
  assert.equal(r.ok, false);
  assert.equal(st.getItem('wendao.v3.dirty'), '1');
  assert.equal(st.getItem('wendao.v3.baseId'), base0);
});

test('【审查5】快速进入时取进度回包读不出：不会当成「服务器没存档」去盖掉服务器', async () => {
  let broken = 1;
  const sv = srv({ hook: (p) => (p === '/v1/me' && broken-- > 0 ? { ok: true, status: 200, json: async () => { throw new SyntaxError('bad'); } } : null) });
  const st = mem();
  await seedA(sv, st, 50);
  const n0 = sv.db.get(7).length;
  const b = mk(sv, st);
  const s = await b.connect();
  await b.whenIdle();
  assert.equal(s.phase, 'ready');
  assert.notEqual(s.launch, 'migrate');
  assert.equal(sv.db.get(7).length, n0, '没有不带存档号的覆盖上传');
});

test('【审查6、7】换号时：上一个账号没传的进度先用他自己的凭证传完；正在路上的上传回来也不会把本机记成新账号的', async () => {
  let hold = null;
  const sv = srv({ hook: async (p, o) => { if (p === '/v1/save' && o.method === 'PUT' && hold) { const h = hold; hold = null; await h; } return null; } });
  const st = mem();
  await seedA(sv, st, 50);
  // 甲这次打开后又玩了一段（还没传）
  st.setItem('wendao.v3.meta', metaOf(77));
  st.setItem('wendao.v3.dirty', '1');
  sv.setCode(8);
  const b = mk(sv, st);
  await b.connect();
  await b.whenIdle();
  assert.equal(sv.db.get(7).at(-1).bundle.meta.karmaEarned, 77, '甲没传的进度传给了甲自己');
  const up8 = sv.db.get(8)?.at(-1)?.bundle;
  assert.ok(!up8?.meta, '8 号没拿到甲的进度');
  assert.equal(st.getItem('wendao.v3.owner'), '8');
});

test('【审查8】网页存储快满：大存档写不进网页存储时，读回的是新值（不回档）', () => {
  const web = mem();
  const realSet = web.setItem;
  web.setItem = (k, v) => { if (String(v).length > 20) throw new DOMException('QuotaExceededError', 'QuotaExceededError'); realSet(k, v); };
  const kvMap = new Map();
  const kv = { setStorageSync: (k, v) => kvMap.set(k, v), getStorageSync: (k) => kvMap.get(k) || '', removeStorageSync: (k) => kvMap.delete(k) };
  const s = createMirroredStorage(web, () => kv, { flushDelayMs: 0 });
  s.setItem('k', 'old');
  const big = 'new-'.padEnd(200, 'x');
  s.setItem('k', big);
  assert.equal(s.getItem('k'), big);
});

test('【审查9】上传断网：不会停在出错不动，过 30 秒自动再传，切后台也会传', async () => {
  let down = false;
  const sv = srv({ hook: (p, o) => (down && p === '/v1/save' && o.method === 'PUT' ? Promise.reject(new TypeError('Failed to fetch')) : null) });
  const st = mem();
  const timers = [];
  const a = mk(sv, st, { setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });
  await a.connect();
  await a.whenIdle();
  const n0 = sv.db.get(7).length;
  down = true;
  a.markDirty(true);
  await a.upload(0);
  assert.equal(a.status().phase, 'ready');
  down = false;
  const retry = timers.filter((t) => t.ms === 30000).at(-1);
  assert.ok(retry);
  await retry.fn();
  assert.equal(sv.db.get(7).length, n0 + 1);
});

test('【审查10】上传其实存进去了但回包丢了：下次打开认得出是自己传的，接着补传，不会下载回旧的', async () => {
  let lose = false;
  const sv = srv({
    hook: async (p, o, body, db) => {
      if (lose && p === '/v1/save' && o.method === 'PUT') {
        lose = false;
        const list = db.get(7);
        list.push({ id: 999, bundle: body.bundle, summary: body.summary }); // 服务器存进去了
        throw new TypeError('network'); // 回包丢了
      }
      return null;
    },
  });
  const st = mem();
  const a = await seedA(sv, st, 50);
  st.setItem('wendao.v3.meta', metaOf(60));
  lose = true;
  a.markDirty(true);
  await a.upload(0);
  // 之后又玩了一段（本机更新，没传）
  st.setItem('wendao.v3.meta', metaOf(70));
  st.setItem('wendao.v3.dirty', '1');
  const b = mk(sv, st);
  const s = await b.connect();
  await b.whenIdle();
  assert.equal(s.launch, 'upload', '认出服务器那份是自己传的，接着补传');
  assert.equal(sv.db.get(7).at(-1).bundle.meta.karmaEarned, 70, '最新进度传上去了');
});

test('【审查10】同一次打开里回包丢了再传遇到 409：认出是自己传的，接着传，不下载', async () => {
  let lose = false;
  let replaced = 0;
  const sv = srv({ hook: async (p, o, body, db) => { if (lose && p === '/v1/save' && o.method === 'PUT') { lose = false; db.get(7).push({ id: 555, bundle: body.bundle, summary: body.summary }); throw new TypeError('network'); } return null; } });
  const st = mem();
  const timers = [];
  const a = mk(sv, st, { setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, onReplaced: () => { replaced++; } });
  await a.connect();
  await a.whenIdle();
  st.setItem('wendao.v3.meta', metaOf(60));
  lose = true;
  a.markDirty(true);
  await a.upload(0);
  st.setItem('wendao.v3.meta', metaOf(61));
  a.markDirty(true);
  const r = await a.upload(0); // 带旧存档号 → 409 → 认领 → 1 秒后再传
  assert.equal(r.ok, false);
  assert.equal(replaced, 0, '没有下载覆盖本机');
  const again = timers.filter((t) => t.ms === 1000).at(-1);
  assert.ok(again);
  await again.fn();
  assert.equal(sv.db.get(7).at(-1).bundle.meta.karmaEarned, 61);
});

test('【审查11】换号不刷新页面，不会来回刷；短时间连续切换两次以上，这台手机先停用快速进入', async () => {
  const sv = srv();
  const st = mem();
  await seedA(sv, st);
  let reloads = 0;
  for (const code of [8, 7, 8]) {
    sv.setCode(code);
    const x = mk(sv, st, { onAccountSwitched: () => { reloads++; } });
    await x.connect();
    await x.whenIdle();
    assert.equal(x.status().player.no, code);
  }
  assert.ok(JSON.parse(st.getItem('wendao.v3.switches')).n >= 2);
  const y = mk(sv, st);
  const s = await y.connect();
  assert.equal(s.verified, true, '停用快速进入：直接用 TapTap 登录确认身份');
});

test('【审查13】快速进入但服务器上还没有这个账号的存档：先用 TapTap 确认是谁，不在没确认的账号上建档', async () => {
  const sv = srv();
  const st = mem();
  st.setItem('wendao.v3.token', 'tok7');
  st.setItem('wendao.v3.player', JSON.stringify({ no: 7 }));
  st.setItem('wendao.v3.owner', '7');
  sv.setCode(8); // 手机上其实是 8 号
  const a = mk(sv, st);
  const s = await a.connect();
  await a.whenIdle();
  assert.equal(s.player.no, 8);
  assert.equal(sv.db.get(7), undefined, '没给 7 号建档');
});

test('【审查12】下载存档给够时间（v10.0.14 起 25 秒：慢网下得完，又不至于卡一分钟）', async () => {
  const waits = [];
  const sv = srv();
  const st = mem();
  st.setItem('wendao.v3.meta', metaOf(5));
  await seedA(sv, st);
  const b = mk(sv, new Map() && mem(), { setTimer: (fn, ms) => { waits.push(ms); return 0; } });
  await b.connect();
  assert.ok(waits.includes(25000), JSON.stringify(waits));
});

test('开始一世前等账号核对：核对中发现换了人，不接着开局', async () => {
  const sv = srv();
  const st = mem();
  await seedA(sv, st);
  sv.setCode(8);
  let release = null;
  const slowTap = { login: ({ success }) => { release = () => success({ code: 'c' }); } };
  const b = mk(sv, st, { getTap: () => slowTap });
  const s = await b.connect();
  assert.equal(s.verified, false, '快速进入，还没核对完');
  const gate = b.whenVerified(5000);
  release();
  assert.equal(await gate, true, '核对中切了账号：返回 true，调用方别开局');
  await b.whenIdle();
  assert.equal(b.status().player.no, 8);
});

test('凭证过期时上传：不会在上传里拿当前 TapTap 账号重登、把上一个账号的进度传给别人', async () => {
  const sv = srv({ hook: (p, o) => (p === '/v1/save' && o.method === 'PUT' && o.headers.Authorization === 'Bearer tok7' ? { ok: false, status: 401, json: async () => ({ error: '登录已过期' }) } : null) });
  const st = mem();
  st.setItem('wendao.v3.meta', metaOf(33));
  st.setItem('wendao.v3.token', 'tok7');
  st.setItem('wendao.v3.player', JSON.stringify({ no: 7 }));
  st.setItem('wendao.v3.owner', '7');
  st.setItem('wendao.v3.baseId', '100');
  st.setItem('wendao.v3.dirty', '1');
  sv.db.set(7, [{ id: 100, bundle: { kind: 'wendao-cloud', v: 2, meta: { karmaEarned: 30 }, slots: {} }, summary: {} }]);
  sv.setCode(8);
  const a = mk(sv, st);
  await a.connect();
  await a.whenIdle();
  const up8 = sv.db.get(8)?.at(-1)?.bundle;
  assert.ok(!up8 || up8.meta?.karmaEarned !== 33, '7 号的进度没有传进 8 号');
});
