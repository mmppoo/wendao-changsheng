/**
 * 仙界「丹器」页界面自测：四个种子 × 两个时刻（刚到 / 三小时后炉子出炉）× 三种存档（原样 / 材料堆满 / 有待选洗练）。
 * 每个小页签从空状态开始，点界面上的「只改界面」按钮往下展开两层（展开丹方、选火候辅药、选仙器、选灵引……），
 * 每一屏都查：没有 undefined / NaN / [object / Infinity / null / 英文；
 * 每个存档按钮都在克隆的仙身上真调一次：不抛错、返回对象；没被禁用的按钮必须真能做成（ok 不是 false）；
 * 做成的再调一次 after()，提示文字也照样查。最后查 acts 里每个动作都有按钮能点到。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../src/engine/xianCraft.js';
import * as X from '../src/engine/xian.js';
import { buildFighter } from '../src/engine/xianFight.js';
import { RECIPES } from '../src/data/xianCraft.js';
import page from '../src/ui/xianCraftUi.js';
import { xianSeed, SEED_DAYS } from './fixtures/xianSeeds.mjs';

const HOUR = 3600 * 1000;
const BAD = /undefined|NaN|\[object|Infinity|\bnull\b/;
const EN = /[A-Za-z]{2,}/;

function textOf(html) {
  return html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ');
}
function checkText(s, where) {
  const m1 = s.match(BAD);
  assert.ok(!m1, `${where}：出现「${m1?.[0]}」…${s.slice(Math.max(0, (m1?.index || 0) - 40), (m1?.index || 0) + 40)}`);
  const m2 = s.match(EN);
  assert.ok(!m2, `${where}：出现英文「${m2?.[0]}」…${s.slice(Math.max(0, (m2?.index || 0) - 40), (m2?.index || 0) + 40)}`);
}
function buttons(html) {
  const out = [];
  const re = /<button\b([^>]*)>/g;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1];
    const act = attrs.match(/data-act="([^"]*)"/)?.[1];
    if (!act) continue;
    const arg = attrs.match(/data-arg="([^"]*)"/)?.[1]?.replace(/&quot;/g, '"') ?? '';
    out.push({ act, arg, disabled: /\sdisabled\b/.test(attrs) });
  }
  return out;
}
function makeCtx(t, store = {}) {
  const toasts = [];
  return {
    toasts,
    store,
    now: () => t,
    state: (tab) => (store[tab] ||= {}),
    escapeHtml: (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
    toast: (s) => toasts.push(String(s)),
    sfx: { play() {} },
    goto() {},
    openFight() {},
    isOnline: () => false,
  };
}

function rich(x) {
  for (const k of Object.keys(x.craft.res)) x.craft.res[k] = 9999;
  return x;
}
/** 炉子全空（丹炉、器炉都收完）、材料堆满：开炉、开锻按钮都能点。 */
function idle(x) {
  rich(x);
  x.craft.jobs = [];
  return x;
}
/** 丹囊里每种丹各一颗（其中一颗带寒髓草记号），丹毒清零：每种丹的服用按钮都要画、都要点。 */
function fullBag(x) {
  idle(x);
  x.craft.bag = Object.fromEntries(RECIPES.map((r, i) => [i === 0 ? `${r.id}:2:c` : `${r.id}:1`, 1]));
  x.craft.tox = 0;
  return x;
}
/** 造一条待选洗练：找一件有词条的仙器先洗一次。 */
function withCand(x, t) {
  rich(x);
  const slot = Object.keys(x.craft.gear).find((s) => x.craft.gear[s]?.af?.length);
  if (slot) K.rerollAffix(x, slot, 0, t);
  return x;
}

const reached = new Set();

/** 爬一个小页签：从空界面状态起，按只改界面的按钮展开两层。 */
function crawl(x0, t, sub, label) {
  const seenHtml = new Set();
  const called = new Set();
  let queue = [{ store: {}, depth: 0 }];
  let screens = 0;
  while (queue.length && screens < 70) {
    const { store, depth } = queue.shift();
    const ctx = makeCtx(t, structuredClone(store));
    const x = structuredClone(x0);
    const html = page.view(sub, x, {}, ctx);
    if (seenHtml.has(html)) continue;
    seenHtml.add(html);
    screens++;
    const where = `${label}/${sub}`;
    checkText(textOf(html), where);
    for (const b of buttons(html)) {
      reached.add(b.act);
      const key = `${b.act}|${b.arg}`;
      if (page.uiActs.includes(b.act)) {
        if (b.disabled || depth >= 2) continue;
        const c2 = makeCtx(t, structuredClone(ctx.store));
        assert.doesNotThrow(() => page.acts[b.act](null, b.arg, t, c2), `${where} 界面按钮 ${key}`);
        queue.push({ store: c2.store, depth: depth + 1 });
        continue;
      }
      if (called.has(key)) continue;
      called.add(key);
      const fn = page.acts[b.act];
      assert.ok(fn, `${where} 按钮 ${b.act} 没有对应动作`);
      const xc = structuredClone(x0);
      const c3 = makeCtx(t, structuredClone(ctx.store));
      let res;
      assert.doesNotThrow(() => { res = fn(xc, b.arg, t, c3); }, `${where} 按钮 ${key} 抛错`);
      assert.ok(res && typeof res === 'object', `${where} 按钮 ${key} 没返回对象`);
      if (!b.disabled) assert.notEqual(res.ok, false, `${where} 按钮 ${key} 没禁用却做不成：${res.reason}`);
      if (res.ok === false) { checkText(String(res.reason || ''), `${where} ${key} 的原因`); continue; }
      assert.doesNotThrow(() => page.after(b.act, res, xc, c3, b.arg), `${where} ${key} 的 after 抛错`);
      for (const s of c3.toasts) checkText(s, `${where} ${key} 的提示`);
      // 做完之后再画一遍，不能画坏
      checkText(textOf(page.view(sub, xc, {}, c3)), `${where} ${key} 做完后`);
    }
  }
  return screens;
}

for (const days of SEED_DAYS) {
  test(`丹器页：第 ${days} 天种子，三个小页签全部能画、能点`, () => {
    const { x, now } = xianSeed(days);
    for (const [tLabel, t] of [['刚到', now], ['三小时后', now + 3 * HOUR]]) {
      const variants = [['原样', x], ['材料堆满', rich(structuredClone(x))], ['待选洗练', withCand(structuredClone(x), t)], ['空炉', idle(structuredClone(x))], ['满丹囊', fullBag(structuredClone(x))]];
      for (const [vLabel, xv] of variants) {
        const ctx = makeCtx(t);
        const subs = page.subs(xv, ctx);
        assert.deepEqual(subs.map((s) => s[0]), ['dan', 'gear', 'daopu']);
        assert.equal(typeof page.dot(xv, t, ctx), 'boolean');
        for (const [sub] of subs) {
          const n = crawl(xv, t, sub, `第${days}天 ${tLabel} ${vLabel}`);
          assert.ok(n >= 1);
        }
      }
    }
  });
}

test('丹器页：acts 里的每个动作都有按钮点得到', () => {
  const missing = Object.keys(page.acts).filter((k) => !reached.has(k));
  assert.deepEqual(missing, []);
});

test('道谱：没配过也能存，存了能切回来；切换不花材料', () => {
  const { x, now } = xianSeed(150);
  const ctx = makeCtx(now);
  const res0 = JSON.stringify(x.craft.res);
  assert.equal(x.dao, undefined);
  const s = page.acts['dao.save'](x, '0', now, ctx);
  assert.equal(s.ok, true);
  const main0 = x.daopu[0].main;
  assert.ok(main0, '存进去的道谱要有主修');
  // 换个主修，再切回第一套
  const other = Object.keys(x.laws).find((k) => k !== main0 && x.laws[k] >= 1);
  assert.equal(page.acts['dao.pick'](x, `main:${other}`, now, ctx).ok, true);
  assert.equal(x.dao.main, other);
  const l = page.acts['dao.load'](x, '0', now, ctx);
  assert.equal(l.ok, true);
  assert.equal(x.dao.main, main0);
  assert.equal(JSON.stringify(x.craft.res), res0);
  page.after('dao.load', l, x, ctx, '0');
  assert.ok(ctx.toasts.length);
  // 存过、但不是当前这套的格子，切换按钮要能点
  page.acts['dao.pick'](x, `main:${other}`, now, ctx);
  const b = buttons(page.view('daopu', x, {}, ctx)).find((q) => q.act === 'dao.load' && q.arg === '0');
  assert.equal(b.disabled, false);
});

test('道谱：辅修升主修时自动对调；神通提前、换上只动顺序', () => {
  const { x, now } = xianSeed(150);
  const ctx = makeCtx(now);
  page.acts['dao.save'](x, '1', now, ctx);
  const { main, subs } = x.dao;
  assert.equal(page.acts['dao.pick'](x, `main:${subs[0]}`, now, ctx).ok, true);
  assert.equal(x.dao.main, subs[0]);
  assert.ok(x.dao.subs.includes(main), '原主修降到辅修');
  const order = buildFighter(X.playerSpec(x)).order;
  assert.ok(order.length >= 2, '天尊境该有两门以上主动神通');
  {
    assert.equal(page.acts['dao.up'](x, order[1], now, ctx).ok, true);
    assert.deepEqual(x.dao.order.slice(0, 2), [order[1], order[0]]);
  }
});

test('丹房：配方台选的火候、辅药真的进了开炉参数', () => {
  const { x, now } = xianSeed(150);
  rich(x);
  for (const j of x.craft.jobs.slice()) if (j.kind === 'pill') x.craft.jobs.splice(x.craft.jobs.indexOf(j), 1);
  const ctx = makeCtx(now);
  page.acts['dan.sel'](null, 'juling', now, ctx);
  page.acts['dan.fire'](null, 'zhen', now, ctx);
  page.acts['dan.aux'](null, 'fu_jiuye', now, ctx);
  const html = page.view('dan', x, {}, ctx);
  const b = buttons(html).find((q) => q.act === 'dan.start');
  assert.equal(b.arg, 'juling|zhen|fu_jiuye');
  const pv = K.pillPreview(x, 'juling', { fire: 'zhen', aux: ['fu_jiuye'] });
  assert.ok(html.includes(`${Math.round(pv.rate * 100)}%`), '页面上的成丹率和引擎一致');
  const r = page.acts['dan.start'](x, b.arg, now, ctx);
  assert.equal(r.ok, true);
  assert.equal(r.job.fire, 'zhen');
});

test('丹房：两味辅药一起放；放满两味后别的辅药点不了', () => {
  const { x, now } = xianSeed(150);
  idle(x);
  const ctx = makeCtx(now);
  page.acts['dan.sel'](null, 'juling', now, ctx);
  page.acts['dan.aux'](null, 'fu_jiuye', now, ctx);
  page.acts['dan.aux'](null, 'fu_hanshui', now, ctx);
  const bs = buttons(page.view('dan', x, {}, ctx));
  assert.equal(bs.find((q) => q.act === 'dan.start').arg, 'juling|wen|fu_jiuye,fu_hanshui');
  assert.equal(bs.find((q) => q.act === 'dan.aux' && q.arg === 'fu_chiyan').disabled, true);
  assert.equal(bs.find((q) => q.act === 'dan.aux' && q.arg === 'fu_jiuye').disabled, false, '放上的还能点掉');
  const r = page.acts['dan.start'](x, 'juling|wen|fu_jiuye,fu_hanshui', now, ctx);
  assert.equal(r.ok, true);
  assert.equal(r.job.flags, 'c');
});

test('器阁：开锻 → 到点红点亮 → 出炉；换上、拆掉、没锻成三种提示都对', () => {
  const seen = new Set();
  for (const days of SEED_DAYS) {
    const { x, now } = xianSeed(days);
    idle(x);
    const maxG = K.maxGrade(x);
    for (const slot of ['bing', 'yi', 'pei', 'bao', 'yin']) {
      for (const g of [0, maxG]) {
        for (const fail of [false, true]) {
          const xc = structuredClone(x);
          const ctx = makeCtx(now);
          const r = page.acts['gear.forge'](xc, `${slot}:${g}:gong`, now, ctx);
          assert.equal(r.ok, true, r.reason);
          if (fail) r.job.ok = false;
          const t2 = now + 30 * HOUR;
          const c2 = makeCtx(t2);
          assert.equal(page.subs(xc, c2).find((q) => q[0] === 'gear')[2], true, '有器出炉，小页签红点要亮');
          assert.equal(page.dot(xc, t2, c2), true);
          const b = buttons(page.view('gear', xc, {}, c2)).find((q) => q.act === 'craft.collect');
          assert.ok(b && !b.disabled, '要有出炉按钮');
          const res = page.acts['craft.collect'](xc, b.arg, t2, c2);
          assert.equal(res.ok, true, res.reason);
          page.after('craft.collect', res, xc, c2, b.arg);
          for (const s of c2.toasts) checkText(s, `第${days}天 出炉提示`);
          seen.add(res.success === false ? '没成' : res.kept ? '换上' : '拆掉');
          const msg = c2.toasts.join('');
          if (res.lingyinWasted) { assert.ok(msg.includes('器图残卷白花了'), msg); seen.add('灵引白放'); }
          if (res.setLost?.length) { assert.ok(/套 \d→\d 件，\d 件效果没了/.test(msg), msg); seen.add('套装掉档'); }
          checkText(textOf(page.view('gear', xc, {}, c2)), '出炉后');
        }
      }
    }
  }
  assert.deepEqual([...seen].sort(), ['套装掉档', '拆掉', '换上', '没成', '灵引白放'].sort());
});

test('红点：丹出炉、可参悟、待选洗练会亮；什么都没有时不亮', () => {
  const { x, now } = xianSeed(150);
  const dotOf = (xx, t, k) => page.subs(xx, makeCtx(t)).find((q) => q[0] === k)[2];
  // 空炉、没残页、没待选：都不亮
  const quiet = idle(structuredClone(x));
  quiet.craft.res.danfang = 0;
  assert.equal(dotOf(quiet, now, 'dan'), false);
  assert.equal(dotOf(quiet, now, 'gear'), false);
  assert.equal(page.dot(quiet, now, makeCtx(now)), false);
  // 有残页能参悟
  const learn = structuredClone(quiet);
  learn.craft.res.danfang = 99;
  assert.equal(dotOf(learn, now, 'dan'), true);
  // 有丹出炉
  const pill = structuredClone(quiet);
  const r = K.startPill(pill, 'juling', now);
  assert.equal(r.ok, true);
  assert.equal(dotOf(pill, now, 'dan'), false, '还在烧不亮');
  assert.equal(dotOf(pill, now + 3 * HOUR, 'dan'), true);
  // 有待选洗练
  const cand = withCand(structuredClone(quiet), now);
  cand.craft.res.danfang = 0;
  assert.equal(dotOf(cand, now, 'gear'), true);
});

test('丹房：永久丹服过的 + 丹囊 + 炉里够一生上限，配方台开炉置灰并写原因，和引擎一致', () => {
  const { x, now } = xianSeed(40);
  idle(x);
  const r = RECIPES.find((q) => q.id === 'guyuan');
  const ctx = makeCtx(now);
  page.acts['dan.sel'](null, 'guyuan', now, ctx);
  for (const [used, bag] of [[r.life, 0], [r.life - 2, 2], [r.life - 1, 0], [0, 0]]) {
    const xc = structuredClone(x);
    xc.craft.used.guyuan = used;
    xc.craft.bag = bag ? { 'guyuan:1': bag } : {};
    const html = page.view('dan', xc, {}, ctx);
    const b = buttons(html).find((q) => q.act === 'dan.start');
    const res = K.startPill(structuredClone(xc), 'guyuan', now);
    assert.equal(b.disabled, res.ok === false, `服过 ${used}、丹囊 ${bag}：按钮置灰要和引擎一致（${res.reason || '能开'}）`);
    if (res.ok === false) assert.ok(html.includes('已够数'), '要写原因');
  }
  // 炉里正在炼的也算：一生只差一颗时开一炉，第二炉就不让开（等有空炉时）
  const xc = structuredClone(x);
  xc.realm = Math.max(xc.realm, 3); // 两口炉
  xc.craft.used.guyuan = r.life - 1;
  assert.equal(K.startPill(xc, 'guyuan', now).ok, true);
  const b2 = buttons(page.view('dan', xc, {}, ctx)).find((q) => q.act === 'dan.start');
  assert.equal(b2.disabled, true);
});
