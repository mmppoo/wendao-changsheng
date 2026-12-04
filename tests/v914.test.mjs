import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine/game.js';
import { SaveStore } from '../src/engine/save.js';
import { createCloudSync, cloudApi, cloudAhead, CLOUD_ARCHIVE_NAME } from '../src/engine/cloud.js';

function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null),
    setItem: (k, v) => { m.set(String(k), String(v)); },
    removeItem: (k) => { m.delete(String(k)); },
    _m: m,
  };
}

/** 模拟 TapTap 云端：一分钟只能传一次、不许并发、按官方错误码报错。 */
function fakeTap(clock, { listFail = null } = {}) {
  const files = new Map();
  const archives = new Map();
  let lastUpload = -Infinity;
  let seq = 0;
  let busy = false;
  const calls = { list: 0, create: 0, update: 0, data: 0 };
  const cb = (args, fn) => {
    Promise.resolve().then(() => {
      try { args.success?.(fn()); } catch (e) { args.fail?.(e); }
    });
  };
  const upload = (args, uuid) => {
    if (busy) throw { errno: 400007, errMsg: 'concurrent' };
    if (clock.t - lastUpload < 60000) throw { errno: 400001, errMsg: 'freq' };
    if (!files.has(args.archiveFilePath)) throw { errno: 400101, errMsg: 'no file' };
    lastUpload = clock.t;
    const fileId = `f${++seq}`;
    archives.set(uuid, { uuid, fileId, name: args.archiveMetaData.name, summary: args.archiveMetaData.summary, extra: args.archiveMetaData.extra, data: files.get(args.archiveFilePath), modifiedTime: Math.floor(clock.t / 1000) });
    return { uuid, fileId };
  };
  const csm = {
    getArchiveList(args) {
      calls.list++;
      cb(args, () => {
        if (listFail) { const e = listFail; listFail = null; throw e; }
        return { saves: [...archives.values()].map(({ data, ...rest }) => rest) };
      });
    },
    createArchive(args) { calls.create++; cb(args, () => upload(args, `u${++seq}`)); },
    updateArchive(args) {
      calls.update++;
      cb(args, () => {
        if (!archives.has(args.archiveUUID)) throw { errno: 400002, errMsg: 'missing' };
        return upload(args, args.archiveUUID);
      });
    },
    getArchiveData(args) {
      calls.data++;
      cb(args, () => {
        const a = archives.get(args.archiveUUID);
        if (!a || a.fileId !== args.archiveFileId) throw { errno: 400002, errMsg: 'missing' };
        files.set(args.targetFilePath, a.data);
        return { filePath: args.targetFilePath };
      });
    },
  };
  const fsm = {
    writeFile(args) { cb(args, () => { files.set(args.filePath, args.data); return {}; }); },
    readFile(args) { cb(args, () => ({ data: files.get(args.filePath) })); },
  };
  return {
    env: { USER_DATA_PATH: 'tapfile://usr' },
    getCloudSaveManager: () => csm,
    getFileSystemManager: () => fsm,
    _archives: archives,
    _calls: calls,
    _setListFail(e) { listFail = e; },
  };
}

function fakeTimers(clock) {
  const q = [];
  return {
    setTimer: (fn, ms) => { const t = { at: clock.t + ms, fn }; q.push(t); return t; },
    clearTimer: (t) => { const i = q.indexOf(t); if (i >= 0) q.splice(i, 1); },
    async advance(ms) {
      clock.t += ms;
      for (;;) {
        q.sort((a, b) => a.at - b.at);
        const t = q[0];
        if (!t || t.at > clock.t) break;
        q.shift();
        t.fn();
        await flush();
      }
      await flush();
    },
    pending: () => q.length,
  };
}

async function flush() { for (let i = 0; i < 20; i++) await Promise.resolve(); await new Promise((r) => setTimeout(r, 0)); }

function playedGame(seed = 7) {
  const g = new Game();
  g.newRun({ seed, name: '韩立', gender: '男', originId: 'scholar', rootId: 'shuangling', goldenFingerId: 'gf_bottle' });
  for (let i = 0; i < 40; i++) {
    const list = g.choices().filter((c) => !c.disabled);
    if (!list.length || g.state.scene?.id === 'ending') break;
    g.choose(list[0].index);
  }
  return g;
}

function setup({ listFail = null } = {}) {
  const clock = { t: 1_800_000_000_000 };
  const tap = fakeTap(clock, { listFail });
  const timers = fakeTimers(clock);
  const store = new SaveStore(memStorage());
  const sync = createCloudSync({ store, getTap: () => tap, now: () => clock.t, setTimer: timers.setTimer, clearTimer: timers.clearTimer });
  store.onChange = (kind) => sync.markDirty(kind !== 'auto');
  return { clock, tap, timers, store, sync };
}

test('v9.14 云存档：拿不到 tap 接口就不启用，存档照旧', async () => {
  assert.equal(cloudApi(null), null);
  assert.equal(cloudApi({ getCloudSaveManager() {}, getFileSystemManager() {} }), null, '缺 env 路径也不启用');
  const store = new SaveStore(memStorage());
  const sync = createCloudSync({ store, getTap: () => null });
  const st = await sync.init();
  assert.equal(st.phase, 'off');
  const g = playedGame();
  assert.equal(store.save(1, g), true);
  assert.ok(store.load(1));
});

test('v9.14 云存档：没查过云端之前不上传，查失败也不上传', async () => {
  const { tap, store, sync, timers, clock } = setup({ listFail: { errno: 400100, errMsg: 'init fail' } });
  const g = playedGame();
  store.save(1, g); // 还没 init：只记脏
  await timers.advance(10 * 60 * 1000);
  assert.equal(tap._calls.create + tap._calls.update, 0, '没查云端就不能上传');
  const st = await sync.init();
  assert.equal(st.phase, 'error');
  assert.match(st.error, /400100/);
  store.save(2, g);
  await timers.advance(30 * 1000);
  assert.equal(tap._calls.create, 0, '查失败也不上传');
  // 过了重试间隔再存：自动重查，成功后补传
  clock.t += 3 * 60 * 1000;
  store.save(2, g);
  await flush();
  assert.equal(sync.status().phase, 'ready');
  await timers.advance(70 * 1000);
  assert.equal(tap._calls.create, 1);
  const arch = [...tap._archives.values()][0];
  assert.equal(arch.name, CLOUD_ARCHIVE_NAME);
  assert.ok(Buffer.byteLength(arch.extra) <= 1000, 'extra 不超过 1000 字节');
});

test('v9.14 云存档：清过缓存的空手机不会把云端金仙档盖掉，找回后合并', async () => {
  // 第一台手机：玩出进度并上传
  const A = setup();
  await A.sync.init();
  const g = playedGame(11);
  g.state.meta.runs = 30; g.state.meta.karmaEarned = 900; g.state.meta.karmaPoints = 400; g.state.meta.cycle = 31;
  A.store.save(0, g);
  A.store.save(2, g);
  await A.timers.advance(70 * 1000);
  assert.equal(A.tap._calls.create, 1);

  // 清缓存：本机全空，但云端还在（同一个 TapTap 账号）
  const clock = A.clock;
  const store = new SaveStore(memStorage());
  const timers = fakeTimers(clock);
  const sync = createCloudSync({ store, getTap: () => A.tap, now: () => clock.t, setTimer: timers.setTimer, clearTimer: timers.clearTimer });
  store.onChange = (kind) => sync.markDirty(kind !== 'auto');
  clock.t += 10 * 60 * 1000;
  const st = await sync.init();
  assert.equal(st.phase, 'ahead', '云端进度更多');
  assert.equal(st.cloud.runs, 30);
  // 玩家先开了新的一世，自动存档不停写
  const fresh = playedGame(99);
  store.save(0, fresh);
  store.save(0, fresh);
  await timers.advance(20 * 60 * 1000);
  assert.equal(A.tap._calls.update, 0, '停住上传，云端金仙档没被覆盖');
  assert.equal(JSON.parse([...A.tap._archives.values()][0].extra).runs, 30);
  // 找回：自动存档两边都有，问玩家；选云端
  const asked = [];
  const res = await sync.restore(async (slot) => { asked.push(String(slot)); return 'cloud'; });
  assert.deepEqual(asked, ['0']);
  assert.deepEqual(res.replaced.map(String), ['0']);
  assert.deepEqual(res.filled.map(String), ['2']);
  assert.equal(store.meta().runs, 30);
  assert.equal(store.meta().karmaEarned >= 900, true);
  assert.equal(store.load(0).state.char.name, '韩立');
  assert.equal(sync.status().phase, 'ready');
  await timers.advance(70 * 1000);
  assert.equal(A.tap._calls.update, 1, '合并后恢复同步');
});

test('v9.14 云存档：两边冲突默认留本机；一分钟内只传一次，晚点自动补传', async () => {
  const { tap, store, sync, timers } = setup();
  await sync.init();
  const g = playedGame();
  store.save(1, g);
  await timers.advance(65 * 1000);
  assert.equal(tap._calls.create, 1);
  store.save(1, g);
  store.save(2, g);
  await timers.advance(30 * 1000);
  assert.equal(tap._calls.update, 0, '一分钟内不再传');
  await timers.advance(40 * 1000);
  assert.equal(tap._calls.update, 1, '时间到了自动补传');
  // 自动存档不急：3 分钟一传
  store.save(0, g);
  await timers.advance(100 * 1000);
  assert.equal(tap._calls.update, 1);
  await timers.advance(90 * 1000);
  assert.equal(tap._calls.update, 2);

  // 冲突不给 decide：留本机
  const bundle = store.exportBundle();
  bundle.slots[1] = { ...bundle.slots[1], savedAt: 1 };
  const r = await store.mergeBundle(bundle);
  assert.deepEqual(r.kept.map(String).includes('1'), true);
  assert.notEqual(store.load(1).savedAt, 1);
});

test('v9.14 云存档：云端那份被删了就改成新建；读档出错的自动存档挪去隔离位不删', async () => {
  const { tap, store, sync, timers } = setup();
  await sync.init();
  const g = playedGame();
  store.save(1, g);
  await timers.advance(65 * 1000);
  tap._archives.clear();
  store.save(1, g);
  await timers.advance(70 * 1000);
  assert.equal(tap._calls.update, 1);
  assert.equal(tap._calls.create, 2, '400002 后改成新建');
  assert.equal(tap._archives.size, 1);

  store.save(0, g);
  const raw = store.storage.getItem('wendao.v3.slot.0');
  assert.equal(store.quarantine(0), true);
  assert.equal(store.load(0), null);
  assert.equal(store.storage.getItem('wendao.v3.slot.broken.0'), raw);
});

test('v9.14 云存档：存档包大小远低于 10MB；进度比较', () => {
  const store = new SaveStore(memStorage());
  const g = playedGame();
  for (let i = 0; i < 400; i++) g.state.log?.push?.({ t: `第${i}条测试日志，记录这一世发生的各种事情。`.repeat(3) });
  for (const s of [0, 1, 2, 3, 4]) store.save(s, g);
  const size = Buffer.byteLength(JSON.stringify(store.exportBundle()));
  assert.ok(size < 10 * 1024 * 1024, `存档包 ${size} 字节`);
  assert.equal(cloudAhead({ runs: 3, karma: 50, n: 1 }, { runs: 3, karma: 50, n: 1 }), false);
  assert.equal(cloudAhead({ runs: 3, karma: 50, n: 1 }, { runs: 0, karma: 0, n: 0 }), true);
  assert.equal(cloudAhead({ runs: 0, karma: 0, n: 2 }, { runs: 0, karma: 0, n: 0 }), true);
  assert.equal(cloudAhead(null, { runs: 0 }), false);
});

test('v9.14 云存档：只丢了手动玉简（自动存档还在）也要停住上传，提示找回', async () => {
  const A = setup();
  await A.sync.init();
  const g = playedGame(5);
  A.store.save(0, g);
  A.store.save(1, g);
  await A.timers.advance(70 * 1000);
  assert.equal(A.tap._calls.create, 1);
  // 同一台手机：第 1 号玉简没了，自动存档和跨世进度还在（退出时又写回了自动存档）
  const clock = A.clock;
  const store = new SaveStore(memStorage());
  store.saveMeta(A.store.meta());
  clock.t += 5 * 60 * 1000;
  store.save(0, g);
  const timers = fakeTimers(clock);
  const sync = createCloudSync({ store, getTap: () => A.tap, now: () => clock.t, setTimer: timers.setTimer, clearTimer: timers.clearTimer });
  store.onChange = (kind) => sync.markDirty(kind !== 'auto');
  const st = await sync.init();
  assert.equal(st.phase, 'ahead', '云端有本机没有的玉简');
  store.save(0, g);
  await timers.advance(10 * 60 * 1000);
  assert.equal(A.tap._calls.update, 0, '没盖掉云端的第 1 号玉简');
  const res = await sync.restore(async () => 'local');
  assert.deepEqual(res.filled.map(String), ['1']);
  assert.ok(store.load(1));
  // 另一台手机存得更新：同一位置云端更新也算
  assert.equal(cloudAhead({ s: { 1: 200 } }, { s: { 1: 100 } }), true);
  assert.equal(cloudAhead({ s: { 1: 100 } }, { s: { 1: 200 } }), false);
  assert.equal(cloudAhead({ runs: 0, karma: 0, n: 1 }, { runs: 0, karma: 0, n: 1 }), false, '老格式没有 s 照旧');
});
