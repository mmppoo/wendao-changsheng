import test from 'node:test';
import assert from 'node:assert/strict';
import { createMirroredStorage, SaveStore } from '../src/engine/save.js';
import { playTapTapRewardedAd, describeAdError } from '../src/engine/ads.js';
import { Game } from '../src/engine/game.js';

function memStore() {
  const m = new Map();
  return {
    m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}
function memKv() {
  const m = new Map();
  return {
    m,
    getStorageSync: (k) => (m.has(k) ? m.get(k) : ''),
    setStorageSync: (k, v) => m.set(k, v),
    removeStorageSync: (k) => m.delete(k),
  };
}

test('存档双写：网页存储被清空后能从 TapTap 容器存储找回并继续游戏', () => {
  const ls = memStore();
  const kv = memKv();
  const store = new SaveStore(createMirroredStorage(ls, () => kv, { flushDelayMs: 0 }));
  const g = new Game();
  g.newRun({ seed: 9, name: '留档', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  assert.ok(store.save(0, g));
  assert.ok(kv.m.size >= 2, '容器存储里应有存档和跨世进度');
  // 模拟更新后网页存储被清空
  ls.m.clear();
  const store2 = new SaveStore(createMirroredStorage(ls, () => kv));
  const data = store2.load(0);
  assert.ok(data, '应能从容器存储读回存档');
  assert.equal(data.state.char.name, '留档');
  assert.ok(ls.m.size >= 1, '读回后应回填到网页存储');
  const g2 = new Game();
  g2.setState(data.state);
  assert.ok(g2.choices().length > 0);
  // 删除存档两边都删
  store2.storage.removeItem(store2.key(0));
  assert.equal(store2.load(0), null);
});

test('存档双写：镜像延后合并写入，不阻塞；切后台前可立即写完', async () => {
  const ls = memStore();
  const kv = memKv();
  const mirror = createMirroredStorage(ls, () => kv, { flushDelayMs: 30 });
  mirror.setItem('a', '1');
  mirror.setItem('a', '2');
  assert.equal(ls.getItem('a'), '2', '网页存储同步写入');
  assert.equal(kv.m.size, 0, '镜像尚未写入');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(kv.m.get('a'), '2', '镜像合并后写入最新值');
  mirror.removeItem('a');
  mirror.flush();
  assert.equal(kv.m.has('a'), false);
  // 网页存储写失败时镜像立刻写，保证有一份
  const bad = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem() {} };
  const m2 = createMirroredStorage(bad, () => kv, { flushDelayMs: 1000 });
  m2.setItem('b', 'x');
  assert.equal(kv.m.get('b'), 'x');
});

test('存档双写：没有容器存储时和原来一样只用网页存储', () => {
  const ls = memStore();
  const store = new SaveStore(createMirroredStorage(ls, () => null));
  const g = new Game();
  g.newRun({ seed: 3, name: '单写', gender: '女', originId: 'farmer', rootId: 'shuangling' });
  assert.ok(store.save(1, g));
  assert.ok(store.load(1));
});

function mockTap(plan) {
  const created = [];
  return {
    created,
    createRewardedVideoAd(opts) {
      const L = { close: [], error: [], load: [] };
      let loads = 0;
      let shows = 0;
      const fire = (k, v) => L[k].forEach((f) => f(v));
      const ad = {
        opts,
        onClose: (f) => L.close.push(f),
        onError: (f) => L.error.push(f),
        onLoad: (f) => L.load.push(f),
        load: () => {
          loads += 1;
          const r = plan.load?.(loads) ?? 'ok';
          return new Promise((res, rej) => setTimeout(() => {
            if (r === 'ok') { fire('load'); res(); } else { const e = { errCode: r, errMsg: 'no ad' }; fire('error', e); rej(e); }
          }, 5));
        },
        show: () => {
          shows += 1;
          const r = plan.show?.(shows) ?? 'ok';
          return new Promise((res, rej) => setTimeout(() => {
            if (r === 'ok') { res(); setTimeout(() => fire('close', { isEnded: plan.ended ?? true }), 5); } else rej({ errCode: r });
          }, 5));
        },
      };
      created.push(ad);
      return ad;
    },
  };
}

test('激励视频：同一个广告位只创建一次实例，看完发奖', async () => {
  const tap = mockTap({});
  const r1 = await playTapTapRewardedAd(tap, 'u1', null, 'portrait');
  const r2 = await playTapTapRewardedAd(tap, 'u1', null, 'portrait');
  assert.equal(r1.rewarded, true);
  assert.equal(r2.rewarded, true);
  assert.equal(tap.created.length, 1);
});

test('激励视频：中途关闭不发奖', async () => {
  const tap = mockTap({ ended: false });
  const r = await playTapTapRewardedAd(tap, 'u2', null, 'portrait');
  assert.equal(r.rewarded, false);
});

test('激励视频：第一次 show 失败会自动重新加载再播一次', async () => {
  const tap = mockTap({ show: (n) => (n === 1 ? 'SHOW_FAIL' : 'ok') });
  const r = await playTapTapRewardedAd(tap, 'u3', null, 'portrait');
  assert.equal(r.rewarded, true);
});

test('激励视频：没有广告时给出看得懂的提示，不会卡住', async () => {
  const tap = mockTap({ load: () => 1004 });
  await assert.rejects(playTapTapRewardedAd(tap, 'u4', null, 'portrait'), (err) => {
    assert.match(describeAdError(err), /暂时没有可播放的广告/);
    return true;
  });
});

test('激励视频：玩家取消等待立刻返回', async () => {
  const tap = {
    createRewardedVideoAd: () => ({ onClose() {}, onError() {}, onLoad() {}, load: () => new Promise(() => {}), show: () => Promise.resolve() }),
  };
  const ac = new AbortController();
  const p = playTapTapRewardedAd(tap, 'u5', ac.signal, 'portrait');
  setTimeout(() => ac.abort(), 20);
  const r = await p;
  assert.equal(r.rewarded, false);
});

test('激励视频：加载时平台只报 onError、load 不返回，也要立刻结束等待', async () => {
  let errCb = null;
  const tap = {
    createRewardedVideoAd: () => ({
      onClose() {}, onLoad() {}, onError(f) { errCb = f; },
      load: () => { setTimeout(() => errCb?.({ errCode: 1004 }), 20); return new Promise(() => {}); },
      show: () => Promise.resolve(),
    }),
  };
  const t0 = Date.now();
  await assert.rejects(playTapTapRewardedAd(tap, 'u6', null, 'portrait'), (err) => err.errCode === 1004);
  assert.ok(Date.now() - t0 < 2000, '不应等满 15 秒');
});

test('存档双写：删除立即写穿；容器没有删除接口时写空值，删掉的档不会复活', () => {
  const ls = memStore();
  const m = new Map();
  const kvNoRemove = { getStorageSync: (k) => (m.has(k) ? m.get(k) : ''), setStorageSync: (k, v) => m.set(k, v) };
  const mirror = createMirroredStorage(ls, () => kvNoRemove, { flushDelayMs: 0 });
  mirror.setItem('slot', 'data');
  assert.equal(m.get('slot'), 'data');
  mirror.removeItem('slot');
  assert.equal(m.get('slot'), '');
  ls.m.clear();
  assert.equal(mirror.getItem('slot'), null, '删掉的档不能从镜像里复活');
});
