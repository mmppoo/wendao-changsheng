import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('v10.0.18 兵解重来点下去先弹确认，取消就不结束这一世', () => {
  const i = main.indexOf('async function pick(index)');
  assert.ok(i > 0, 'pick 改为异步，才能等确认结果');
  const body = main.slice(i, main.indexOf('const res = game.choose(index);', i));
  assert.match(body, /ch\?\.action === 'bingjie'/);
  assert.match(body, /await confirmInGame\(/);
  assert.match(body, /if \(!ok\) return;/);
});
