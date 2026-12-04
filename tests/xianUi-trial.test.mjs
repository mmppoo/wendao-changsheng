/**
 * 仙界「历练」页界面自测：五个小页签（仙道试炼、九重秘境、镇魔天塔、十道分塔、每日秘考）。
 * - 四个种子（2 / 40 / 150 / 390 天）每个小页签都画一遍，查有没有 undefined、NaN、英文；
 * - 页面上每个按钮都在仙身副本上实际点一次，再跑 after()，提示和战报文字也一起查；
 * - 种子到不了的状态在副本上造：日期锁定、塔 4 / 49 / 500 层、带护命丹走完整趟秘境（含首领、下潜、收手）、未开放的分塔和秘考。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { xianSeed } from './fixtures/xianSeeds.mjs';
import * as X from '../src/engine/xian.js';
import * as K from '../src/engine/xianCraft.js';
import page from '../src/ui/xianTrialUi.js';

const SUBS = ['trial', 'mj', 'tower', 'branch', 'exam'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function makeCtx(now, store = {}) {
  const out = { toasts: [], fights: [] };
  const ctx = {
    now: () => now,
    escapeHtml: esc,
    toast: (s) => out.toasts.push(String(s)),
    sfx: { play() {} },
    state: (k) => (store[k] ||= {}),
    openFight: (f) => out.fights.push(f),
    isOnline: () => false,
    goto() {},
    ui: { busy: false, net: { error: '' } },
  };
  return { ctx, out, store };
}

const textOf = (html) => String(html).replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ');
function checkText(s, where) {
  const raw = String(s);
  assert.ok(!/undefined|NaN|\[object/.test(raw), `${where}：出现 undefined / NaN / [object\n${raw.match(/.{0,60}(undefined|NaN|\[object).{0,60}/)?.[0]}`);
  const txt = textOf(raw);
  const eng = txt.match(/[A-Za-z]{2,}/);
  assert.ok(!eng, `${where}：界面上有英文「${eng?.[0]}」\n${txt.slice(Math.max(0, (eng?.index || 0) - 40), (eng?.index || 0) + 40)}`);
}
function checkOut(out, where) {
  for (const s of out.toasts) checkText(s, `${where} 提示`);
  for (const f of out.fights) {
    for (const k of ['title', 'me', 'foe', 'result']) checkText(f[k], `${where} 战报.${k}`);
    assert.equal(typeof f.win, 'boolean', `${where} 战报缺胜负`);
    assert.ok(Array.isArray(f.log), `${where} 战报缺过程`);
    assert.ok(f.play, `${where} 战报缺逐手回放`);
  }
}

/** 解析页面上的按钮：[{act, arg, disabled}]。 */
function buttons(html) {
  const out = [];
  for (const m of String(html).matchAll(/<button\b([^>]*)>/g)) {
    const a = m[1];
    const act = a.match(/data-act="([^"]+)"/)?.[1];
    if (!act) continue;
    const arg = a.match(/data-arg="([^"]*)"/)?.[1];
    out.push({ act, arg, disabled: /\sdisabled(\s|$|=)/.test(a) });
  }
  return out;
}

function view(x, sub, ctx) {
  const html = page.view(sub, x, { xian: x }, ctx);
  assert.equal(typeof html, 'string');
  return html;
}

/** 在副本上把页面里每个按钮都点一次，跑 after()。 */
function clickAll(x, now, sub, where) {
  const { ctx } = makeCtx(now);
  const html = view(x, sub, ctx);
  checkText(html, `${where}/${sub}`);
  const list = buttons(html);
  for (const b of list) {
    const fn = page.acts[b.act];
    assert.ok(fn, `${where}/${sub}：按钮 ${b.act} 没有对应动作`);
    const y = structuredClone(x);
    const c2 = makeCtx(now);
    let res;
    assert.doesNotThrow(() => { res = fn(y, b.arg, now, c2.ctx); }, `${where}/${sub}：${b.act} ${b.arg ?? ''} 抛错`);
    assert.equal(typeof res, 'object', `${where}/${sub}：${b.act} 返回的不是对象`);
    if (res.ok === false) { checkText(res.reason || '', `${where}/${sub} ${b.act} 原因`); continue; }
    assert.doesNotThrow(() => page.after(b.act, res, y, c2.ctx, b.arg), `${where}/${sub}：${b.act} after 抛错`);
    checkOut(c2.out, `${where}/${sub} ${b.act}`);
    // 点完再画一遍（结果留在页内状态里）
    checkText(view(y, sub, c2.ctx), `${where}/${sub} 点完 ${b.act} 重画`);
  }
  for (const m of html.matchAll(/data-goto="([^"]+)"/g)) assert.match(m[1], /^[a-z]+(:[a-z]+)?$/);
  return { html, list };
}

const SEEDS = [2, 40, 150, 390];

test('历练页：小页签、红点', () => {
  for (const n of SEEDS) {
    const { x, now } = xianSeed(n);
    const { ctx } = makeCtx(now);
    const subs = page.subs(x, ctx);
    assert.deepEqual(subs.map((s) => s[0]), SUBS);
    for (const s of subs) { assert.equal(typeof s[2], 'boolean'); checkText(s[1], '小页签名'); }
    assert.equal(typeof page.dot(x, now, ctx), 'boolean');
  }
});

for (const n of SEEDS) {
  test(`历练页：第 ${n} 天种子，五个小页签都能画、每个按钮都能点`, () => {
    const { x, now } = xianSeed(n);
    for (const sub of SUBS) clickAll(x, now, sub, `第${n}天`);
  });
}

test('历练页：日期往回拨（次数锁定）时写清原因', () => {
  const { x, now } = xianSeed(150);
  x.day = { date: '2099-01-01' };
  for (const sub of SUBS) clickAll(x, now, sub, '锁定');
  const { ctx } = makeCtx(now);
  assert.match(textOf(view(x, 'tower', ctx)), /手机日期/);
  assert.equal(page.dot(x, now, ctx), false);
});

test('镇魔天塔：没到破境塔层时有能点的挑战按钮（不会卡死）', () => {
  for (const n of [2, 40, 150]) {
    const { x, now } = xianSeed(n);
    const need = X.XIAN_REALMS[x.realm].gate?.tower || 0;
    x.craft.tower.best = Math.max(0, need - 3);
    const { ctx } = makeCtx(now);
    const html = view(x, 'tower', ctx);
    const fight = buttons(html).find((b) => b.act === 'trial.towerFight');
    assert.ok(fight && !fight.disabled, `第${n}天：塔页没有能点的挑战按钮`);
    assert.match(textOf(html), new RegExp(`还要爬到第 ${need} 层`));
    // 真点一次：返回胜负，赢了层数涨
    const y = structuredClone(x);
    const r = page.acts['trial.towerFight'](y, undefined, now, ctx);
    assert.equal(r.ok, true);
    assert.equal(y.craft.tower.best, r.win ? x.craft.tower.best + 1 : x.craft.tower.best);
  }
});

test('镇魔天塔：机制层、压魔令、登顶', () => {
  const { x, now } = xianSeed(150);
  // 下一层是第 5 层镇守魔将：画出机制和提示
  x.craft.tower.best = 4;
  let r = clickAll(x, now, 'tower', '塔4');
  const foe5 = K.towerFoe(x, 5);
  assert.ok(foe5.mech);
  assert.ok(textOf(r.html).includes(foe5.mech.name) && textOf(r.html).includes(foe5.mech.hint));
  // 下一层是第 50 层大首领：三张压魔令和「不用令」的胜算对比
  x.craft.tower.best = 49;
  r = clickAll(x, now, 'tower', '塔49');
  const yamo = r.list.filter((b) => b.act === 'trial.towerYamo');
  assert.equal(yamo.length, 3);
  const id = yamo[0].arg;
  const { ctx } = makeCtx(now);
  assert.equal(page.acts['trial.towerYamo'](x, id, now, ctx).ok, true);
  r = clickAll(x, now, 'tower', '塔49已选令');
  assert.ok(r.list.some((b) => b.act === 'trial.towerYamo' && b.arg === undefined), '选了令以后要能换回不用令');
  assert.ok(r.list.some((b) => b.act === 'trial.towerYamo' && b.arg === id && b.disabled));
  // 登顶
  x.craft.tower.best = 500;
  r = clickAll(x, now, 'tower', '塔500');
  assert.match(textOf(r.html), /登顶/);
});

test('九重秘境：带护命丹走完整趟（岔口、首领、下潜、收手），每一步都重画', () => {
  let sawAfter = false;
  let sawDive = false;
  let sawBoss = false;
  for (const n of [40, 150, 390, 2]) {
    for (let trip = 0; trip < 2; trip++) {
      const { x, now } = xianSeed(n);
      x.craft.bag['humin:2'] = 2;
      const store = {};
      let { ctx, out } = makeCtx(now, store);
      let r = page.acts['mj.start'](x, '', now, ctx);
      assert.equal(r.ok, true, `第${n}天进不了秘境：${r.reason}`);
      page.after('mj.start', r, x, ctx, '');
      for (let i = 0; i < 40 && K.mijingStatus(x, now).run; i++) {
        const html = view(x, 'mj', ctx);
        checkText(html, `秘境第${n}天第${i}步`);
        const run = K.mijingStatus(x, now).run;
        const step = K.mijingStep(run);
        if (step.after) sawAfter = true;
        if (step.boss) sawBoss = true;
        if (Number(run.depth) > 0) sawDive = true;
        // 岔口每步都有收手按钮
        if (!step.after) assert.ok(buttons(html).some((b) => b.act === 'mj.pick' && b.arg === 'leave' && !b.disabled));
        const live = buttons(html).filter((b) => b.act === 'mj.pick' && !b.disabled).map((b) => b.arg);
        // 第二趟走到第三步就收手；第一趟能下潜就下潜
        const pick = trip === 1 && i >= 2 ? 'leave' : ['dive', 'fight', 'b', 'a', 'leave'].find((a) => live.includes(a));
        ({ ctx, out } = makeCtx(now, store));
        r = page.acts['mj.pick'](x, pick, now, ctx);
        assert.equal(typeof r, 'object');
        assert.notEqual(r.ok, false, `秘境选 ${pick} 失败：${r.reason}`);
        page.after('mj.pick', r, x, ctx, pick);
        checkOut(out, `秘境第${n}天 ${pick}`);
        if (pick === 'fight') assert.equal(out.fights.length, 1, '首领战要弹完整战报');
      }
      assert.equal(K.mijingStatus(x, now).run, null, '一趟应该走完');
      const html = view(x, 'mj', ctx);
      checkText(html, `秘境第${n}天走完`);
      assert.match(textOf(html), /上一趟带回/);
    }
  }
  assert.ok(sawBoss, '至少要走到一次秘境之主');
  assert.ok(sawAfter, '至少要斩一次秘境之主，看到下潜选择');
  assert.ok(sawDive, '至少要下潜一次');
});

test('九重秘境：扫荡', () => {
  const { x, now } = xianSeed(150);
  assert.ok(K.mijingStatus(x, now).canSweep);
  const r = clickAll(x, now, 'mj', '扫荡');
  const b = r.list.find((q) => q.act === 'mj.sweep');
  assert.ok(b && !b.disabled);
  // 有秘境天门、百草园加成时，扫荡卡上写的和真扫到的一样
  x.wonders = { mijing: 3, baicao: 4 };
  const html = view(x, 'mj', makeCtx(now).ctx);
  const card = html.slice(html.indexOf('扫荡得'), html.indexOf('</div>', html.indexOf('扫荡得')));
  const y = structuredClone(x);
  const res = page.acts['mj.sweep'](y, undefined, now, makeCtx(now).ctx);
  assert.equal(res.ok, true);
  const shown = [...card.matchAll(/<\/svg>([\d,]+)<\/span>/g)].map((m) => Number(m[1].replace(/,/g, '')));
  assert.deepEqual(shown, Object.values(res.got).filter((v) => v > 0));
});

test('十道分塔、每日秘考：没开放时说清什么时候开；开放时能选能打', () => {
  const a = xianSeed(150);
  const { ctx } = makeCtx(a.now);
  assert.match(textOf(view(a.x, 'branch', ctx)), /鸿蒙境开放/);
  const b = xianSeed(2);
  assert.match(textOf(view(b.x, 'exam', makeCtx(b.now).ctx)), /圣人境开放/);
  // 分塔：点选一道，详情跟着换
  const c = xianSeed(390);
  const m = makeCtx(c.now);
  page.acts['trial.branchSel'](null, 'blood', c.now, m.ctx);
  const html = view(c.x, 'branch', m.ctx);
  assert.match(textOf(html), /血海分塔/);
  assert.ok(buttons(html).some((q) => q.act === 'trial.branchFight' && q.arg === 'blood' && !q.disabled));
  // 秘考：两道都能考
  const ex = buttons(view(c.x, 'exam', m.ctx)).filter((q) => q.act === 'trial.examTake' && !q.disabled);
  assert.equal(ex.length, 2);
});

test('九重秘境：每一种岔口都画一遍、两个选项都点一遍；祭坛气血不够、商人材料不够时禁用并写清原因', async () => {
  const { MIJING_EVENTS } = await import('../src/data/xianCraft.js');
  const { x, now } = xianSeed(150);
  x.craft.bag['humin:2'] = 2;
  const { ctx } = makeCtx(now);
  assert.equal(page.acts['mj.start'](x, '', now, ctx).ok, true);
  const run = x.craft.mijing.run;
  for (const e of MIJING_EVENTS) {
    run.events = [e.id, ...run.events.slice(1)];
    run.step = 0;
    run.phase = 'walk';
    const { html, list } = clickAll(x, now, 'mj', `岔口 ${e.id}`);
    assert.ok(list.some((b) => b.act === 'mj.pick' && b.arg === 'a'));
    assert.ok(list.some((b) => b.act === 'mj.pick' && b.arg === 'b'));
    assert.ok(textOf(html).includes(e.a.label) && textOf(html).includes(e.b.label));
  }
  // 祭坛：气血只剩一成
  run.events = ['altar', ...run.events.slice(1)];
  run.hp = 0.1;
  let html = view(x, 'mj', ctx);
  assert.ok(buttons(html).filter((b) => b.act === 'mj.pick' && (b.arg === 'a' || b.arg === 'b')).every((b) => b.disabled));
  assert.match(textOf(html), /气血不够献祭/);
  // 商人：材料清空
  run.hp = 1;
  run.events = ['merchant', ...run.events.slice(1)];
  for (const k of Object.keys(x.craft.res)) x.craft.res[k] = 0;
  html = view(x, 'mj', ctx);
  assert.ok(buttons(html).filter((b) => b.act === 'mj.pick' && (b.arg === 'a' || b.arg === 'b')).every((b) => b.disabled));
  assert.match(textOf(html), /手里材料不够/);
});

test('仙道试炼：渡劫能点、战报写清；调息期间禁用并写清还要几小时', () => {
  const { x, now } = xianSeed(390);
  x.layer = 3;
  x.craft.bag['dujie:1'] = 1;
  const r = clickAll(x, now, 'trial', '渡劫');
  const b = r.list.find((q) => q.act === 'trial.realm');
  assert.ok(b && !b.disabled, '渡劫按钮应该能点');
  // 真打一次，查战报
  const y = structuredClone(x);
  const m = makeCtx(now);
  const res = page.acts['trial.realm'](y, undefined, now, m.ctx);
  assert.equal(res.ok, true);
  page.after('trial.realm', res, y, m.ctx);
  assert.equal(m.out.fights.length, 1);
  checkOut(m.out, '渡劫');
  // 调息中
  x.jie = { cd: now + 5 * X.HOUR, stacks: 1 };
  const html = view(x, 'trial', makeCtx(now).ctx);
  assert.ok(buttons(html).find((q) => q.act === 'trial.realm').disabled);
  assert.match(textOf(html), /还要调息 5 小时/);
  // 今天已渡满三次
  x.jie = { cd: 0, stacks: 1 };
  X.dayState(x, now).rtrials = X.REALM_TRIALS_PER_DAY;
  const h2 = view(x, 'trial', makeCtx(now).ctx);
  assert.ok(buttons(h2).find((q) => q.act === 'trial.realm').disabled);
  assert.match(textOf(h2), /今天已经渡了 3 次劫/);
  const r3 = page.acts['trial.realm'](structuredClone(x), undefined, now, makeCtx(now).ctx);
  assert.equal(r3.ok, false);
});
