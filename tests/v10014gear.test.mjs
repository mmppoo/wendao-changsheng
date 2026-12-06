// v10.0.14 装备可以玩家自己换（储物袋「换上」/「改回自动」）
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine/game.js';
import { equippedGearBonuses } from '../src/engine/state.js';
import { itemUsageText } from '../src/engine/itemUsage.js';
import { ITEM_BY_ID } from '../src/data/items.js';

function fresh() {
  const g = new Game();
  g.newRun({ seed: 12345, name: '阿禾', gender: '女', originId: 'farmer', rootId: 'shuangling' });
  g.state.scene = { id: 'hub', result: null };
  return g;
}
const XJ = Object.values(ITEM_BY_ID).find((d) => d.name === '太初问道仙剑').id;

test('默认自动戴分最高的（仙剑压过残剑）；点「换上」残剑就戴残剑，攻击跟着变', () => {
  const g = fresh();
  g.state.char.inventory.push({ id: 'canjian', qty: 1 }, { id: XJ, qty: 1 });
  assert.equal(equippedGearBonuses(g.state.char).slots.weapon.id, XJ);
  const r = g.useInventoryItem('canjian');
  assert.ok(r.ok, JSON.stringify(r));
  assert.match(r.lines[0], /换上「残剑」/);
  const w = equippedGearBonuses(g.state.char).slots.weapon;
  assert.equal(w.id, 'canjian');
  assert.equal(w.picked, true);
  assert.equal(g.state.char.inventory.find((x) => x.id === 'canjian').qty, 1, '换上不消耗物品');
  assert.match(itemUsageText(ITEM_BY_ID.canjian, g.state.char), /正在佩戴（你自己选的）/);
  assert.match(itemUsageText(ITEM_BY_ID[XJ], g.state.char), /现在戴的是「残剑」/);
});

test('自己选的那件再点「改回自动」：回到自动戴最好的', () => {
  const g = fresh();
  g.state.char.inventory.push({ id: 'canjian', qty: 1 }, { id: XJ, qty: 1 });
  g.useInventoryItem('canjian');
  const r = g.useInventoryItem('canjian');
  assert.ok(r.ok);
  assert.match(r.lines[0], /改回自动/);
  assert.equal(equippedGearBonuses(g.state.char).slots.weapon.id, XJ);
});

test('自己选的那件卖掉或用掉以后，自动回到最好的；不影响别的部位', () => {
  const g = fresh();
  g.state.char.inventory.push({ id: 'canjian', qty: 1 }, { id: XJ, qty: 1 });
  g.useInventoryItem('canjian');
  g.state.char.inventory = g.state.char.inventory.filter((x) => x.id !== 'canjian');
  assert.equal(equippedGearBonuses(g.state.char).slots.weapon.id, XJ);
});

test('自动戴着的那件再点：提示已经戴着，不改动', () => {
  const g = fresh();
  g.state.char.inventory.push({ id: XJ, qty: 1 });
  const r = g.useInventoryItem(XJ);
  assert.ok(r.error);
  assert.equal(g.state.char.gearPick?.weapon, undefined);
});
