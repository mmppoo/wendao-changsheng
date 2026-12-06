import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const m = new Map([['wendao.v3.apiBase', 'https://srv/wendao-api']]);
globalThis.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };

test('v10.0.11 看广告记一笔：没登录好时不带凭证也照样发出去，内容含广告位', async () => {
  const T = await import('../src/engine/telemetry.js');
  const S = await import('../src/engine/serverSave.js');
  assert.equal(S.onlineAuth(), null);
  const sent = [];
  T._setFetch(async (url, opt) => { sent.push({ url, auth: opt.headers.Authorization || '', body: JSON.parse(opt.body) }); return { ok: true, status: 200 }; });
  T._queue().length = 0;
  T.track('ad', 'start', { p: 'revive' });
  T.track('ad', 'complete', { p: 'revive' }, 15000);
  await T.flush();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, 'https://srv/wendao-api/v1/events');
  assert.equal(sent[0].auth, '');
  assert.deepEqual(sent[0].body.events.map((e) => [e.k, e.n, e.d.p]), [['ad', 'start', 'revive'], ['ad', 'complete', 'revive']]);
  assert.equal(T._queue().length, 0);
});

test('v10.0.11 广告入口确实接上了记录（开始、结果、马上发）', () => {
  const src = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(src, /track\('ad', 'start'/);
  assert.match(src, /track\('ad', res\.rewarded \? 'complete'/);
  assert.match(src, /if \(p === 'ready'\) \{ flushEvents\(\);/);
});
