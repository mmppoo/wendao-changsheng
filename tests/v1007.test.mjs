// v10.0.7 有的手机游戏内浏览器存不了东西：登录凭证不能丢，照样登录、建号、存档上传
import test from 'node:test';
import assert from 'node:assert/strict';

// 手机浏览器存储整个不能用：一碰就报错
Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError: access denied'); } });
const { createServerSync, authToken } = await import('../src/engine/serverSave.js');
const { SaveStore } = await import('../src/engine/save.js');

function fakeServer() {
  const db = new Map();
  let nextId = 1;
  const seen = [];
  const fetchFn = async (url, opt) => {
    const path = url.replace('https://srv', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    const err = (status, error) => ({ ok: false, status, json: async () => ({ error }) });
    seen.push(`${opt.method} ${path} ${opt.headers.Authorization ? '带凭证' : '无凭证'}`);
    if (path === '/v1/login') return ok({ token: 'tok100054', player: { no: 100054 } });
    const no = Number(String(opt.headers.Authorization || '').replace('Bearer tok', ''));
    if (!no) return err(401, '没有登录');
    const list = db.get(no) || [];
    const latest = list[list.length - 1];
    if (path === '/v1/me') return ok({ player: { no }, save: latest ? { id: latest.id } : null });
    if (path === '/v1/save' && opt.method === 'GET') return ok({ save: latest ? { id: latest.id, bundle: latest.bundle } : null });
    if (path === '/v1/save' && opt.method === 'PUT') { const id = nextId++; list.push({ id, bundle: body.bundle }); db.set(no, list); return ok({ id, savedAt: 1 }); }
    return err(404, 'x');
  };
  return { db, fetchFn, seen };
}
const tap = { login: ({ success }) => success({ code: 'c' }) };
const timers = { setTimer: () => 0, clearTimer: () => {} };

test('存储整个不能用（一碰就报错）：新玩家照样登录成功、进得去，后续请求都带凭证', async () => {
  const sv = fakeServer();
  const store = new SaveStore(); // 存不了时存档自动用内存
  const sync = createServerSync({ store, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...timers });
  const s = await sync.connect();
  assert.equal(s.phase, 'ready', `应能进游戏，实际 ${s.phase}：${s.error}`);
  assert.equal(s.player.no, 100054);
  assert.equal(authToken(), 'tok100054');
  assert.ok(sv.seen.filter((x) => !x.includes('/v1/login')).every((x) => x.endsWith('带凭证')), sv.seen.join(' | '));
  assert.equal(sv.seen.filter((x) => x.includes('/v1/login')).length, 1, '只登录一次，不来回重试');
});

test('存储能读不能写（写进去就丢）：一样能登录，进度能传上服务器', async () => {
  const sv = fakeServer();
  const broken = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  const store = new SaveStore(broken);
  const sync = createServerSync({ store, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...timers });
  const s = await sync.connect();
  assert.equal(s.phase, 'ready', s.error);
  assert.ok(sv.db.get(100054)?.length >= 1, '首次进来把（空）进度传上去了');
});

test('网页存储不能用、TapTap 容器存储能用：凭证存进容器，下次打开还在', async () => {
  const kv = new Map();
  globalThis.tap = { setStorageSync: (k, v) => kv.set(k, v), getStorageSync: (k) => kv.get(k) || '', removeStorageSync: (k) => kv.delete(k), login: ({ success }) => success({ code: 'c' }) };
  try {
    const sv = fakeServer();
    const store = new SaveStore();
    assert.equal(store.ephemeral, false, '存档走 TapTap 容器存储');
    const sync = createServerSync({ store, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => globalThis.tap, ...timers });
    assert.equal((await sync.connect()).phase, 'ready');
    store.storage.flush?.();
    assert.equal(kv.get('wendao.v3.token'), 'tok100054', '凭证写进了容器存储');
    // 模拟下次打开：重建一次（内存清空），凭证从容器存储读回来
    const store2 = new SaveStore();
    createServerSync({ store: store2, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => globalThis.tap, ...timers });
    assert.equal(authToken(), 'tok100054');
  } finally {
    delete globalThis.tap;
  }
});
