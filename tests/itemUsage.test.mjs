import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../src/data/items.js';
import { itemUsageText, itemUsageShort, itemUsageParts } from '../src/engine/itemUsage.js';
import { createRun, addItem } from '../src/engine/state.js';

test('v10.0.1 道具用途：每件道具都有一句用途，刚拿到的提示不超过 40 字', () => {
  for (const d of ITEMS) {
    const t = itemUsageText(d);
    assert.ok(t.length >= 6, `${d.name} 没有用途`);
    assert.ok(itemUsageShort(d).length > 0 && itemUsageShort(d).length <= 40, `${d.name} 短提示：${itemUsageShort(d)}`);
  }
  const byId = Object.fromEntries(ITEMS.map((d) => [d.id, d]));
  assert.match(itemUsageText(byId.zhuji_dan), /炼气圆满冲击筑基/);
  assert.match(itemUsageText(byId.lingcao), /炼丹材料/);
  assert.match(itemUsageText(byId.xuantie), /炼器材料/);
  assert.match(itemUsageText(byId.qingfeng_jian), /自动佩戴/);
});

test('v10.0.1 道具用途：装备会说正在佩戴还是现在戴的是哪件', () => {
  const byId = Object.fromEntries(ITEMS.map((d) => [d.id, d]));
  const char = { inventory: [{ id: 'qingfeng_jian', qty: 1 }, { id: 'canjian', qty: 1 }] };
  assert.match(itemUsageParts(byId.canjian, char).join(), /正在佩戴/);
  assert.match(itemUsageParts(byId.qingfeng_jian, char).join(), /现在戴的是「残剑」/);
});

test('v10.0.1 道具用途：这一世第一次拿到才提示，老存档已有的不提示', () => {
  const s = createRun({ seed: 7, name: '测', gender: '男', originId: 'farmer', rootId: 'shuangling' });
  s.newItemHints = [];
  delete s.char.itemsSeen;
  const had = s.char.inventory[0]?.id;
  if (had) { addItem(s, had, 1); assert.equal(s.newItemHints.length, 0, '已有的不算新'); }
  addItem(s, 'xuantie', 1);
  addItem(s, 'xuantie', 2);
  assert.deepEqual(s.newItemHints, ['xuantie']);
});

// v10.0.10 玩家反馈：真仙了法宝还是 0 阶，祭炼要玄铁，可所有坊市都不卖，只能回新手地区碰运气
test('v10.0.10 每个坊市都买得到祭炼一到三阶要的玄铁，高阶地区也买得到雷木、古蛟血晶', async () => {
  const { REGIONS } = await import('../src/data/regions.js');
  for (const r of REGIONS) assert.ok(r.marketItems.includes('xuantie'), `${r.name} 坊市没有玄铁`);
  for (const r of REGIONS.slice(4)) assert.ok(r.marketItems.includes('leimu'), `${r.name} 坊市没有雷木`);
  for (const r of REGIONS.slice(4)) assert.ok(r.marketItems.includes('longxue_jing'), `${r.name} 坊市没有古蛟血晶`);
});
