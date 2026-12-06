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
  assert.match(css, /\.story-dock\.has-more::after \{[^}]*height: 2\.4rem;[^}]*margin: -2\.4rem/s);
});
