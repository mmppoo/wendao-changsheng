// v10.0.8 打开游戏「任何情况都要进得去」：临时出错自动再试、TapTap 不回话不卡死、失败原因报给服务器
import test from 'node:test';
import assert from 'node:assert/strict';

const { createServerSync } = await import('../src/engine/serverSave.js');
const { SaveStore } = await import('../src/engine/save.js');
const cloudMod = await import('../src/engine/cloud.js');

/** 假服务器：fail(path) 返回要出的错（{status, error} 或 'net' 断网），不返回就正常。 */
function fakeServer(fail = () => null) {
  const db = new Map();
  let nextId = 1;
  const seen = [];
  const events = [];
  let codes = 0;
  const fetchFn = async (url, opt) => {
    const path = url.replace('https://srv', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    const err = (status, error) => ({ ok: false, status, json: async () => ({ error }) });
    seen.push(`${opt.method} ${path}`);
    if (path === '/v1/events') { events.push(...body.events.map((e) => ({ ...e, ver: body.ver }))); return ok({ ok: true }); }
    const f = fail(path, opt, seen);
    if (f === 'net') throw new TypeError('Failed to fetch');
    if (f) return err(f.status, f.error);
    if (path === '/v1/login') { codes++; return ok({ token: 'tok7', player: { no: 7 } }); }
    const no = Number(String(opt.headers.Authorization || '').replace('Bearer tok', ''));
    if (!no) return err(401, '没有登录');
    const list = db.get(no) || [];
    const latest = list[list.length - 1];
    if (path === '/v1/me') return ok({ player: { no }, save: latest ? { id: latest.id } : null });
    if (path === '/v1/save' && opt.method === 'GET') return ok({ save: latest ? { id: latest.id, bundle: latest.bundle } : null });
    if (path === '/v1/save' && opt.method === 'PUT') { const id = nextId++; list.push({ id, bundle: body.bundle }); db.set(no, list); return ok({ id }); }
    return err(404, 'x');
  };
  return { db, fetchFn, seen, events, codes: () => codes };
}
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
const tap = { login: ({ success }) => success({ code: 'c' }) };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
const boot = (sv, more = {}) => createServerSync({ store: new SaveStore(mem()), base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...quick, ...more });

test('TapTap 一次性码校验没过（今天真出过 5 次）：自动换个码再登，玩家不用点重试', async () => {
  let n = 0;
  const sv = fakeServer((p) => (p === '/v1/login' && n++ === 0 ? { status: 401, error: 'TapTap 登录校验失败（1040029）' } : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'ready', s.error);
  assert.equal(sv.events.at(-1).n, 'ok');
  assert.equal(sv.events.at(-1).d.tries, 2);
});

test('断网两次后恢复：自动再试，第三次进得去', async () => {
  let n = 0;
  const sv = fakeServer((p) => (p === '/v1/me' && n++ < 2 ? 'net' : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'ready', s.error);
});

test('服务器忙（500 / 429）：自动再试', async () => {
  let n = 0;
  const sv = fakeServer((p) => (p === '/v1/login' ? [{ status: 502, error: 'Bad Gateway' }, { status: 429, error: '登录太频繁，稍后再试' }][n++] || null : null));
  assert.equal((await boot(sv).connect()).phase, 'ready');
});

test('一直连不上：试 3 次后停下显示重试，并把卡在哪一步、什么原因报给服务器', async () => {
  const sv = fakeServer((p) => (p === '/v1/me' ? 'net' : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'error');
  assert.equal(s.error, '网络连接失败');
  const f = sv.events.find((e) => e.k === 'login' && e.n === 'fail');
  assert.ok(f, '报了失败');
  assert.equal(f.d.step, 'me');
  assert.equal(f.d.tries, 3);
  assert.equal(sv.seen.filter((x) => x === 'GET /v1/me').length, 3);
});

test('不是临时性的错（比如 400）：不白试，马上停下并显示真实原因', async () => {
  const sv = fakeServer((p) => (p === '/v1/login' ? { status: 400, error: '缺少登录码' } : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'error');
  assert.equal(s.error, '缺少登录码');
  assert.equal(sv.seen.filter((x) => x === 'POST /v1/login').length, 1);
});

test('TapTap 登录一直不回话：15 秒后不再干等，显示「先登录 TapTap」，可重试', async () => {
  const sv = fakeServer();
  const silent = { login: () => {} };
  const real = globalThis.setTimeout;
  // 把 15 秒压成立刻
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, ms >= 15000 ? 0 : ms, ...a); h.unref = () => h; return h; };
  try {
    const s = await boot(sv, { getTap: () => silent }).connect();
    assert.equal(s.phase, 'notap');
    assert.equal(sv.events.at(-1).d.noTap, true);
    assert.equal(sv.events.at(-1).d.tries, 3, '容器在但不回话：也会再试');
  } finally { globalThis.setTimeout = real; }
});

test('读 TapTap 老云存档一直没结果：新玩家照样进游戏（以前会永远卡在「正在同步云端存档」）', async () => {
  const sv = fakeServer();
  const real = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, ms >= 15000 ? 0 : ms, ...a); h.unref = () => h; return h; };
  try {
    const s = await boot(sv, { onMigrate: () => new Promise(() => {}) }).connect();
    assert.equal(s.phase, 'ready', s.error);
    assert.equal(s.launch, 'migrate');
    assert.equal(sv.db.get(7).length, 1, '空进度传上了服务器');
  } finally { globalThis.setTimeout = real; }
});

test('TapTap 云存档接口不回话：15 秒按失败算，不卡住', async () => {
  const real = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms, ...a) => { const h = real(fn, ms >= 15000 ? 0 : ms, ...a); h.unref = () => h; return h; };
  try {
    const t = {
      env: { USER_DATA_PATH: '/u' },
      getCloudSaveManager: () => ({ getArchiveList: () => {}, createArchive() {}, updateArchive() {}, getArchiveData() {} }),
      getFileSystemManager: () => ({ writeFile() {}, readFile() {} }),
    };
    const c = cloudMod.createCloudSync({ store: new SaveStore(mem()), getTap: () => t });
    const s = await c.init();
    assert.equal(s.phase, 'error');
  } finally { globalThis.setTimeout = real; }
});

test('两台手机同时打开、上传撞车（409）：自动再试一次，以服务器为准进得去', async () => {
  let n = 0;
  const sv = fakeServer((p, opt) => (p === '/v1/save' && opt.method === 'PUT' && n++ === 0 ? { status: 409, error: '云端有更新的存档，请先合并' } : null));
  const s = await boot(sv).connect();
  assert.equal(s.phase, 'ready', s.error);
});

test('每个请求都带游戏版本号（服务器按版本查问题）', async () => {
  const heads = [];
  const sv = fakeServer();
  const fetchFn = (u, o) => { heads.push(o.headers['X-Wendao-Ver']); return sv.fetchFn(u, o); };
  await boot(sv, { fetchFn }).connect();
  assert.ok(heads.length >= 3 && heads.filter((h, i) => i < 3).every((h) => typeof h === 'string' && h.length > 0), JSON.stringify(heads));
});

test('TapTap 容器晚几秒才准备好：等它，照样进得去', async () => {
  const sv = fakeServer();
  let ready = false;
  setTimeout(() => { ready = true; }, 1200);
  const s = await boot(sv, { getTap: () => (ready ? tap : null) }).connect();
  assert.equal(s.phase, 'ready', s.error);
});
