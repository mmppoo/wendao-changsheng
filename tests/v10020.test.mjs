// v10.0.20 ①同一账号、本机还没传上去的进度要被服务器那份替换时，先存底（本机留一份 + 传服务器另存），能换回；
// ②取进度第二个请求发到另一条线路，另一条先回就改走它；③探主地址要连续两次两秒内通才换回。
// 用真服务器代码跑（../../wendao-xian 或 ~/wendao-xian）。「另一台手机」直接请求服务器（两个同步实例会共用内存缓存）。
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const R = new URL('../src/engine/', import.meta.url).href;
const { createServerSync, REPLACED_MAX } = await import(R + 'serverSave.js');
const route = await import(R + 'apiRoute.js');
const { SaveStore } = await import(R + 'save.js');

const rel = new URL('../../wendao-xian/server/wendao-api.mjs', import.meta.url);
const home = path.join(process.env.HOME || '', 'wendao-xian/server/wendao-api.mjs');
const liveFile = fs.existsSync(rel) ? rel.pathname : (fs.existsSync(home) ? home : '');
const hasStash = liveFile && fs.existsSync(path.join(path.dirname(liveFile), 'stash.mjs'));

const mem = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const quick = { setTimer: () => 0, clearTimer: () => {}, sleep: async () => {} };
const tap = { login: ({ success }) => success({ code: 'sameAccount' }) };
const life = (name, age, savedAt) => ({ version: 8, savedAt, state: { version: 8, char: { name, attrs: {}, inventory: [], realm: 1, layer: 0, hp: 10, age, location: '青石镇', rootId: 'jin' }, scene: { id: 'hub' }, seed: name.length, flags: {} } });

function page() {
  const metas = { 'wendao-api-base': 'https://main.test/wendao-api', 'wendao-api-base-2': 'https://side.test/wendao-api' };
  globalThis.document = { querySelector: (sel) => { const k = /name="([^"]+)"/.exec(sel)?.[1]; return k in metas ? { getAttribute: () => metas[k] } : null; } };
  globalThis.localStorage = mem();
  route._resetRoute({ now: () => Date.now() });
}
async function liveServer() {
  const { openDb, createApp } = await import(liveFile);
  const db = openDb(':memory:');
  const app = createApp(db, { adminKey: 'adm', exchange: async (code) => ({ openid: `oid_${code}` }) });
  const srv = http.createServer(app);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { srv, local: `http://127.0.0.1:${srv.address().port}/wendao-api` };
}
function net(sv) {
  const n = { mainHang: false, calls: [] };
  n.fetchFn = async (url, opt = {}) => {
    const u = new URL(url);
    n.calls.push(`${u.host} ${opt.method || 'GET'} ${u.pathname.replace('/wendao-api', '')}`);
    if (u.host === 'img2-tc.tapimg.com' || u.host === 'www.taptap.cn') return { ok: true, status: 0 };
    if (u.host === 'main.test' && n.mainHang && !u.pathname.endsWith('/health')) return new Promise(() => {}); // 挂住不回
    return fetch(url.replace(/^https:\/\/(main|side)\.test\/wendao-api/, sv.local), opt);
  };
  return n;
}
const mk = (n, st) => createServerSync({ store: new SaveStore(st), fetchFn: n.fetchFn, getTap: () => tap, ...quick });
/** 「另一台手机」：用同一账号的凭证直接往服务器传一份更新的存档。 */
async function otherPhoneSaves(sv, token, name, age) {
  const me = await (await fetch(`${sv.local}/v1/me`, { headers: { Authorization: `Bearer ${token}` } })).json();
  const bundle = { kind: 'wendao-cloud', v: 2, savedAt: Date.now(), meta: { runs: 1 }, slots: { 0: life(name, age, Date.now()) } };
  const r = await fetch(`${sv.local}/v1/save`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ bundle, summary: { pid: `other${Math.random().toString(36).slice(2, 8)}`, w: `phone${Math.random().toString(36).slice(2, 8)}`, q: 1 }, baseId: me.save?.id }) });
  assert.equal(r.status, 200, await r.text());
}
const stashCount = async (sv, no) => (await (await fetch(`${sv.local}/v1/admin/stash?key=adm&player=${no}`)).json()).list?.length ?? 0;
const until = async (fn, ms = 2000) => { for (let t = 0; t < ms; t += 20) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 20)); } return false; };

// 先跑：后面几条测试关掉服务器后还有后台请求在跑，会改共用的线路状态
test('取进度时主地址挂住不回：第二个请求走备用先回，之后改走备用', { skip: !liveFile }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    const st = mem();
    const a = mk(n, st);
    assert.equal((await a.connect()).phase, 'ready');
    await a.whenIdle();
    n.mainHang = true;
    n.calls.length = 0;
    // 重开游戏：老玩家快速进入走取进度（带并行再发），主地址挂住
    const a2 = createServerSync({ store: new SaveStore(st), fetchFn: n.fetchFn, getTap: () => tap, sleep: async () => {} });
    const s = await a2.connect();
    assert.equal(s.phase, 'ready', s.error);
    assert.ok(n.calls.includes('side.test GET /v1/me'), n.calls.join('\n'));
    assert.equal(route.routeName(), 'b', `线路 ${route.routeName()}；请求：\n${n.calls.join('\n')}`);
  } finally { sv.srv.close(); }
});

test('重开游戏时以服务器为准：本机没传上去的进度先存底（本机 + 服务器各一份），能换回并传上服务器', { skip: !hasStash }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    const st = mem();
    const a = mk(n, st);
    assert.equal((await a.connect()).phase, 'ready');
    await a.whenIdle();
    const token = st.getItem('wendao.v3.token');
    const no = JSON.parse(st.getItem('wendao.v3.player')).no;
    // 这台手机玩了一段，还没传上去（模拟被杀进程）
    st.setItem('wendao.v3.slot.0', JSON.stringify(life('手机甲', 200, Date.now())));
    st.setItem('wendao.v3.dirty', '1');
    // 另一台手机传了更新的一份
    await otherPhoneSaves(sv, token, '手机乙', 150);
    // 重开游戏
    const a2 = mk(n, st);
    const s = await a2.connect();
    assert.equal(s.phase, 'ready', s.error);
    assert.equal(s.launch, 'download');
    assert.equal(JSON.parse(st.getItem('wendao.v3.slot.0')).state.char.name, '手机乙', '本机换成了服务器那份');
    const list = a2.replacedList();
    assert.equal(list.length, 1, '本机留了一份存底');
    assert.equal(list[0].bundle.slots['0'].state.char.name, '手机甲');
    assert.ok(await until(async () => (await stashCount(sv, no)) === 1), '服务器也另存了一份');
    const notice = a2.takeReplacedNotice();
    assert.equal(notice.id, list[0].id);
    assert.equal(a2.takeReplacedNotice(), null, '只提示一次');
    // 换回手机上的那份：现在这份（手机乙）也先存底，然后上传成功
    const r = await a2.restoreReplaced(list[0].id);
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.equal(JSON.parse(st.getItem('wendao.v3.slot.0')).state.char.name, '手机甲');
    const latest = await (await fetch(`${sv.local}/v1/save`, { headers: { Authorization: `Bearer ${token}` } })).json();
    assert.equal(latest.save.bundle.slots['0'].state.char.name, '手机甲', '服务器最新那份换成了手机上的');
    assert.ok(a2.replacedList().some((x) => x.bundle.slots['0'].state.char.name === '手机乙'), '被换下的那份也留着');
  } finally { sv.srv.close(); }
});

test('进游戏后上传撞冲突（别的手机存过）：下载覆盖前先存底', { skip: !hasStash }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    const st = mem();
    const a = mk(n, st);
    assert.equal((await a.connect()).phase, 'ready');
    await a.whenIdle();
    const token = st.getItem('wendao.v3.token');
    await otherPhoneSaves(sv, token, '手机乙', 150);
    st.setItem('wendao.v3.slot.0', JSON.stringify(life('手机甲', 300, Date.now())));
    a.markDirty(true); // 游戏里存档时就是这样记「有没传的改动」（同步模块读自己的内存缓存）
    await a.upload(0);
    await a.whenIdle();
    assert.equal(JSON.parse(st.getItem('wendao.v3.slot.0')).state.char.name, '手机乙');
    const list = a.replacedList();
    assert.equal(list.length, 1);
    assert.equal(list[0].reason, 'conflict');
    assert.equal(list[0].bundle.slots['0'].state.char.name, '手机甲');
  } finally { sv.srv.close(); }
});

test('本机没有没传的进度：以服务器为准时不存底（不打扰玩家）', { skip: !hasStash }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    const st = mem();
    const a = mk(n, st);
    assert.equal((await a.connect()).phase, 'ready');
    await a.whenIdle();
    await otherPhoneSaves(sv, st.getItem('wendao.v3.token'), '手机乙', 150);
    const a2 = mk(n, st);
    assert.equal((await a2.connect()).phase, 'ready');
    assert.equal(a2.replacedList().length, 0);
    assert.equal(a2.takeReplacedNotice(), null);
  } finally { sv.srv.close(); }
});

test('存底最多留 2 份，挤掉最旧的', { skip: !hasStash }, async () => {
  page();
  const sv = await liveServer();
  try {
    const n = net(sv);
    const st = mem();
    let a = mk(n, st);
    assert.equal((await a.connect()).phase, 'ready');
    await a.whenIdle();
    const token = st.getItem('wendao.v3.token');
    for (let i = 0; i < 3; i++) {
      st.setItem('wendao.v3.slot.0', JSON.stringify(life(`本机${i}`, 100 + i, Date.now())));
      st.setItem('wendao.v3.dirty', '1');
      await otherPhoneSaves(sv, token, `别处${i}`, 50 + i);
      a = mk(n, st);
      assert.equal((await a.connect()).phase, 'ready');
    }
    const names = a.replacedList().map((x) => x.bundle.slots['0'].state.char.name);
    assert.equal(names.length, REPLACED_MAX);
    assert.deepEqual(names, ['本机2', '本机1'], '最新的在前，最旧的被挤掉');
  } finally { sv.srv.close(); }
});

