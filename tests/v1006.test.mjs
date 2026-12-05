// v10.0.6 账号存档（照网游做法）：服务器为准、最多 4 个角色、老玩家升级迁移
import test from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
const storage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k), key: (i) => [...mem.keys()][i], get length() { return mem.size; } };
globalThis.localStorage = storage;
const settle = (sync) => { const c = sync.connect; sync.connect = async () => { const r = await c(); await sync.whenIdle(); return sync.status(); }; return sync; };
const { createServerSync, decideLaunch, SERVER_MIN_GAP_MS } = await import('../src/engine/serverSave.js');
const { SaveStore, ROLE_MAX } = await import('../src/engine/save.js');

const life = (name, savedAt = 1, extra = {}) => ({ version: 8, savedAt, state: { version: 8, char: { name, attrs: {}, inventory: [], realm: 1, layer: 0, hp: 10, age: 240, location: '青石镇', rootId: 'jin' }, scene: { id: 'hub' }, seed: name.length, flags: {}, ...extra } });
const put = (k, v) => mem.set(`wendao.v3.slot.${k}`, JSON.stringify(v));
const get = (k) => JSON.parse(mem.get(`wendao.v3.slot.${k}`) || 'null');

/** 假服务器：按玩家号存档，带 baseId 冲突检查。 */
function fakeServer() {
  const db = new Map(); // no -> [{id, bundle}]
  let nextId = 1;
  let who = 100001;
  let down = false;
  const fetchFn = async (url, opt) => {
    if (down) throw new TypeError('network');
    const path = url.replace('https://srv', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    const ok = (j) => ({ ok: true, status: 200, json: async () => j });
    const err = (status, error) => ({ ok: false, status, json: async () => ({ error }) });
    if (path === '/v1/login') { const l = db.get(who) || []; const z = l[l.length - 1]; return ok({ token: `tok${who}`, player: { no: who }, save: z ? { id: z.id } : null }); }
    const no = Number(String(opt.headers.Authorization || '').replace('Bearer tok', ''));
    if (!no) return err(401, '没有登录');
    const list = db.get(no) || [];
    const latest = list[list.length - 1];
    if (path === '/v1/me') return ok({ player: { no }, save: latest ? { id: latest.id } : null });
    if (path === '/v1/save' && opt.method === 'GET') return ok({ save: latest ? { id: latest.id, bundle: latest.bundle } : null });
    if (path === '/v1/save' && opt.method === 'PUT') {
      if (latest && body.baseId != null && body.baseId !== latest.id) return err(409, '云端有更新的存档，请先合并');
      const id = nextId++;
      list.push({ id, bundle: body.bundle });
      db.set(no, list);
      return ok({ id, savedAt: 1 });
    }
    return err(404, 'x');
  };
  return { db, fetchFn, as: (n) => { who = n; }, setDown: (v) => { down = v; }, latest: (n) => { const l = db.get(n) || []; return l[l.length - 1]; } };
}
function clock() {
  let t = 1_800_000_000_000;
  const timers = [];
  return {
    now: () => t,
    setTimer: (fn, ms) => { const h = { fn, at: t + ms }; timers.push(h); return h; },
    clearTimer: (h) => { const i = timers.indexOf(h); if (i >= 0) timers.splice(i, 1); },
    async advance(ms) { t += ms; for (const h of timers.filter((q) => q.at <= t)) { timers.splice(timers.indexOf(h), 1); await h.fn(); } },
  };
}
const tap = { login: ({ success }) => success({ code: 'c' }) };
function boot(sv, { onMigrate } = {}) {
  const store = new SaveStore(storage);
  const sync = settle(createServerSync({ store, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, onMigrate: onMigrate || (async () => { store.migrateLegacySlots(); }), ...clock() }));
  store.onChange = (k) => sync.markDirty(k !== 'auto');
  return { store, sync };
}
function resetPhone() { mem.clear(); }

test('打开游戏以谁为准：规则表', () => {
  assert.equal(decideLaunch({ me: 1, remote: { id: 5 }, owner: null, dirty: false, baseId: null }), 'download', '新手机');
  assert.equal(decideLaunch({ me: 1, remote: { id: 5 }, owner: '1', dirty: true, baseId: '5' }), 'upload', '杀进程没传上');
  assert.equal(decideLaunch({ me: 1, remote: { id: 6 }, owner: '1', dirty: true, baseId: '5' }), 'download', '别的手机后来存过');
  assert.equal(decideLaunch({ me: 1, remote: { id: 5 }, owner: '1', dirty: false, baseId: '5' }), 'same', '本机就是服务器那份：不用再下载');
  assert.equal(decideLaunch({ me: 1, remote: { id: 6 }, owner: '1', dirty: false, baseId: '5' }), 'download', '别的手机存过、本机没改');
  assert.equal(decideLaunch({ me: 2, remote: { id: 6 }, owner: '1', dirty: true, baseId: '6' }), 'download', '换了账号');
  assert.equal(decideLaunch({ me: 1, remote: null, owner: null, dirty: false, baseId: null }), 'migrate', '老玩家首次升级');
  assert.equal(decideLaunch({ me: 2, remote: null, owner: '1', dirty: false, baseId: null }), 'fresh', '换了账号、服务器没有');
});

test('老玩家从 10.0.3 升级：自动存档变角色 1，老玉简里不同的人变角色 2，同一个人不重复；老玉简原样留着；全部传上服务器', async () => {
  resetPhone();
  const sv = fakeServer();
  put(0, life('许松年', 50));
  put(1, life('许松年', 40)); // 同一个人的旧快照
  put(3, life('厉飞雨', 30));
  mem.set('wendao.v3.meta', JSON.stringify({ runs: 3, karmaPoints: 12 }));
  const { store, sync } = boot(sv);
  const st = await sync.connect();
  assert.equal(st.phase, 'ready');
  assert.equal(st.launch, 'migrate');
  const roles = store.roles();
  assert.equal(roles[0].info.name, '许松年');
  assert.equal(roles[1].info.name, '厉飞雨');
  assert.equal(roles.filter((r) => r.data).length, 2);
  assert.ok(get(1) && get(3), '老玉简不删');
  const up = sv.latest(100001).bundle;
  assert.ok(up.slots['0'] && up.slots.r1 && up.slots['3']);
  assert.equal(up.meta.karmaPoints, 12);
});

test('老玩家升级时 TapTap 云存档里有更多进度：并进来再传', async () => {
  resetPhone();
  const sv = fakeServer();
  put(0, life('许松年', 50));
  const { store, sync } = boot(sv, { onMigrate: async () => { put('r2', life('韩立', 60)); mem.set('wendao.v3.meta', JSON.stringify({ runs: 9 })); store.migrateLegacySlots(); } });
  await sync.connect();
  assert.equal(store.roles()[2].info.name, '韩立');
  assert.equal(sv.latest(100001).bundle.meta.runs, 9);
});

test('换新手机：本机空，登录后自动是服务器上的全部角色和进度，不弹任何选择', async () => {
  resetPhone();
  const sv = fakeServer();
  put(0, life('许松年', 50)); put('r1', life('厉飞雨', 51));
  await boot(sv).sync.connect();
  resetPhone(); // 新手机
  const { store, sync } = boot(sv);
  const st = await sync.connect();
  assert.equal(st.launch, 'download');
  assert.deepEqual(store.roles().filter((r) => r.data).map((r) => r.info.name), ['许松年', '厉飞雨']);
});

test('同一台手机换账号：不会拿到上一个账号的角色', async () => {
  resetPhone();
  const sv = fakeServer();
  put(0, life('甲的角色', 50));
  await boot(sv).sync.connect();
  sv.as(100002);
  // v10.0.8 老玩家先用上次的凭证进（快），后台核对 TapTap 账号，发现换了人就切过去（游戏里会重开页面）
  let switched = null;
  const s1 = new SaveStore(storage);
  const sync1 = settle(createServerSync({ store: s1, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, onAccountSwitched: (p) => { switched = p; }, ...clock() }));
  await sync1.connect();
  assert.equal(switched?.no, 100002, '后台核对发现换了账号');
  // v10.0.8 在本页里直接切过去（不刷新）：本机换成新账号的（空的），新账号服务器上也没有上一个人的东西
  assert.equal(sync1.status().phase, 'ready');
  assert.equal(sync1.status().player.no, 100002);
  assert.equal(s1.roles().filter((r) => r.data).length, 0, '本机已经没有上一个账号的角色');
  assert.equal(s1.meta(), null, '本机已经没有上一个账号的跨世进度');
  assert.equal(Object.keys(sv.latest(100002)?.bundle?.slots || {}).length, 0, '没把上一个账号的角色传给新账号');
  // 重开之后：已经是乙的（服务器上乙那份空存档就是本机这份）
  const { store, sync } = boot(sv);
  const st = await sync.connect();
  assert.ok(['same', 'download'].includes(st.launch), st.launch);
  assert.equal(store.roles().filter((r) => r.data).length, 0);
  assert.equal(Object.keys(sv.latest(100002).bundle.slots).length, 0);
  // 换回甲：甲的角色还在服务器上
  sv.as(100001);
  const a2 = boot(sv);
  await a2.sync.connect(); // 先用乙的凭证进，后台核对发现换回了甲 → 本页切回甲
  assert.equal(a2.sync.status().player.no, 100001);
  assert.equal(a2.store.roles()[0].info.name, '甲的角色', '切回来马上就是甲的角色');
  const b = boot(sv);
  await b.sync.connect();
  assert.equal(b.store.roles()[0].info.name, '甲的角色');
});

test('玩到一半被系统杀掉、没来得及上传：下次打开以本机为准补传', async () => {
  resetPhone();
  const sv = fakeServer();
  put(0, life('许松年', 50));
  const a = boot(sv);
  await a.sync.connect();
  put(0, life('许松年', 99)); a.store.changed('auto'); // 本机又玩了一会儿，还没传
  const b = boot(sv);
  const st = await b.sync.connect();
  assert.equal(st.launch, 'upload');
  assert.equal(sv.latest(100001).bundle.slots['0'].savedAt, 99);
});

test('别的手机后来存过：以服务器为准；上传撞车（409）也以服务器为准', async () => {
  resetPhone();
  const sv = fakeServer();
  put(0, life('许松年', 50));
  const a = boot(sv);
  await a.sync.connect();
  // 另一台手机存了一份新的
  const other = sv.latest(100001).bundle;
  await sv.fetchFn('https://srv/v1/save', { method: 'PUT', headers: { Authorization: 'Bearer tok100001' }, body: JSON.stringify({ bundle: { ...other, slots: { 0: life('许松年', 200) } } }) });
  put(0, life('许松年', 80)); a.store.changed('auto');
  const b = boot(sv);
  assert.equal((await b.sync.connect()).launch, 'download');
  assert.equal(get(0).savedAt, 200);
  // 409：本机以为还是旧的那份
  const c = boot(sv);
  await c.sync.connect();
  await sv.fetchFn('https://srv/v1/save', { method: 'PUT', headers: { Authorization: 'Bearer tok100001' }, body: JSON.stringify({ bundle: { ...other, slots: { 0: life('许松年', 300) } } }) });
  put(0, life('许松年', 210));
  const r = await c.sync.upload();
  assert.equal(r.ok, false);
  assert.equal(get(0).savedAt, 300, '撞车后用服务器那份');
});

test('服务器连不上：停在登录（error）；恢复后再连就好', async () => {
  resetPhone();
  const sv = fakeServer();
  sv.setDown(true);
  const { sync } = boot(sv);
  assert.equal((await sync.connect()).phase, 'error');
  sv.setDown(false);
  assert.equal((await sync.connect()).phase, 'ready');
});

test('删掉一个角色再打开：角色不会被补回来', async () => {
  resetPhone();
  const sv = fakeServer();
  put(0, life('许松年', 50)); put('r1', life('厉飞雨', 51));
  const a = boot(sv);
  await a.sync.connect();
  a.store.removeRole(1);
  a.sync.markDirty(true);
  await a.sync.upload().catch(() => {});
  // 间隔没到：强制等过间隔再传
  const c = clock();
  const b = { store: a.store, sync: settle(createServerSync({ store: a.store, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...c })) };
  await b.sync.connect();
  resetPhone();
  const d = boot(sv);
  await d.sync.connect();
  assert.equal(d.store.roles()[1].data, null);
  assert.equal(d.store.roles()[0].info.name, '许松年');
});

test('角色互不干扰：当前角色存档只写自己的位置，跨世进度账号共用', () => {
  resetPhone();
  const store = new SaveStore(storage);
  assert.equal(ROLE_MAX, 4);
  store.setRole(2);
  const st = life('韩立').state;
  const game = { state: { ...st, meta: { karmaPoints: 7 } }, serialize() { return { ...st }; } };
  assert.ok(store.save(0, game));
  assert.equal(get('r2').state.char.name, '韩立');
  assert.equal(get(0), null, '没写到角色 1');
  assert.equal(JSON.parse(mem.get('wendao.v3.meta')).karmaPoints, 7);
  store.setRole(0);
  assert.equal(store.load(0), null);
  assert.equal(new SaveStore(storage).role, 0, '记住当前角色');
});

test('上传间隔：一分钟内不重复传，过了自动补传', async () => {
  resetPhone();
  const sv = fakeServer();
  put(0, life('许松年', 50));
  const c = clock();
  const store = new SaveStore(storage);
  const sync = settle(createServerSync({ store, base: () => 'https://srv', fetchFn: sv.fetchFn, getTap: () => tap, ...c }));
  await sync.connect();
  const n0 = sv.db.get(100001).length;
  sync.markDirty(true);
  assert.equal(sv.db.get(100001).length, n0);
  await c.advance(SERVER_MIN_GAP_MS + 10);
  assert.equal(sv.db.get(100001).length, n0 + 1);
});
