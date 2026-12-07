import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const m = new Map();
globalThis.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
const { Game } = await import('../src/engine/game.js');
function fresh(gf) {
  const g = new Game();
  g.newRun({ seed: 12345, name: '阿禾', gender: '女', originId: 'farmer', rootId: 'shuangling', goldenFingerId: gf });
  return g;
}
const ids = (g) => g.choices().map((c) => c.id);

test('v10.0.12 初始地探索满 100%：新出现的「采灵脉」排在「远行他乡」后面，不把远行挤出屏幕', () => {
  const g = fresh(undefined);
  g.state.scene = { id: 'regionHub', result: null };
  g.state.char.regionProgress = { [g.state.char.regionId]: 100 };
  const l = ids(g);
  assert.ok(l.includes('region_vein'));
  assert.ok(l.indexOf('open_map') < l.indexOf('region_vein'));
  assert.equal(l.at(-1), 'back_hub');
});

test('v10.0.12 洞府有了灵兽：「喂养」排在「面板加点」后面，不把面板加点挤出屏幕', () => {
  const g = fresh('gf_panel');
  g.state.scene = { id: 'cave', result: null };
  g.state.char.petId = 'pet_turtle';
  g.state.char.petLevel = 1;
  const l = ids(g);
  assert.ok(l.includes('feed_pet') && l.includes('panel_convert'));
  assert.ok(l.indexOf('panel_convert') < l.indexOf('feed_pet'));
});

test('v10.0.12 按钮区放不下时有「下面还有」提示，且提示不占高度', () => {
  const js = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
  assert.match(js, /function updateDockMore\(\)/);
  assert.match(js, /wireDockMore\(\);/);
  // 提示高度和负外边距必须相等，才不占高度（v10.0.17 起 3.1rem）
  const m = css.match(/\.story-dock\.has-more::after \{[^}]*height: ([\d.]+)rem;[^}]*margin: -([\d.]+)rem/s);
  assert.ok(m && m[1] === m[2], '提示高度与负外边距不一致');
  // v10.0.17 提示写明还剩几项
  assert.match(css, /content: "▼  " attr\(data-more\) "  ▼"/);
  assert.match(js, /往下滑还有 \$\{hidden\} 项/);
});

test('v10.0.13 手机存储写满、容器存储又没准备好：下载服务器存档不报错，照常进游戏（先放内存里），并按存不了东西的手机加快上传', async () => {
  const { SaveStore, createMirroredStorage } = await import('../src/engine/save.js');
  const full = new Map();
  const primary = {
    getItem: (k) => (full.has(k) ? full.get(k) : null),
    setItem: (k, v) => { if (String(v).length > 50) { const e = new Error("Failed to execute 'setItem' on 'Storage': exceeded the quota."); e.name = 'QuotaExceededError'; throw e; } full.set(k, v); },
    removeItem: (k) => full.delete(k),
  };
  const st = createMirroredStorage(primary, () => null);
  const store = new SaveStore(st);
  assert.equal(store.ephemeral, false);
  const meta = { runs: 7, karmaEarned: 284, handbook: { a: 'x'.repeat(1000) } };
  store.replaceWithBundle({ kind: 'wendao-cloud', meta, slots: {} });
  assert.equal(store.meta().runs, 7);
  assert.equal(store.ephemeral, true);
  // 平时的写入照旧会报写满（让存档那边去裁剪日志重试），不受影响
  assert.throws(() => st.setItem('wendao.v3.x', 'y'.repeat(100)));
});
