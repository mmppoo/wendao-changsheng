/**
 * 仙界「神庭」「仙身」「法则」三页界面自测（不开浏览器）：
 * - 四个种子存档，每个小页签都画一遍：不能有 undefined / NaN / [object / 英文；
 * - 页面上每个按钮（data-act）都在存档副本上真调一次，返回对象（只改界面的动作返回 null）；成功的再调 after()；
 * - 跳页按钮（data-goto）指向的页和小页签都存在；
 * - 专门造出瓶颈、悬赏、虚职、司务赏、新人追赶这些状态，走一遍完整流程。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as X from '../src/engine/xian.js';
import * as K from '../src/engine/xianCraft.js';
import * as D from '../src/engine/xianDuty.js';
import { xianSeed, SEED_DAYS } from './fixtures/xianSeeds.mjs';
import court from '../src/ui/xianCourtUi.js';
import body from '../src/ui/xianBodyUi.js';
import law from '../src/ui/xianLawUi.js';

const PAGES = { court, body, law };
const SUBS = {
  body: [''], craft: ['dan', 'gear', 'daopu'], trial: ['trial', 'mj', 'tower', 'branch', 'exam'], court: ['office', 'duty', 'bounty'],
  world: ['throne', 'arena', 'jie', 'proj', 'war', 'mentor'], law: [''], board: [''],
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function makeCtx(now) {
  const m = {};
  const ctx = {
    now: () => now,
    escapeHtml: esc,
    toasts: [],
    fights: [],
    toast: (s) => { ctx.toasts.push(String(s)); },
    sfx: { play() {} },
    isOnline: () => false,
    ui: { busy: false, net: { error: '', loading: false } },
    online: { api: async () => ({}), apiPublic: async () => ({}) },
    myNo: () => null,
    state: (tab) => (m[tab] ||= {}),
    openFight: (f) => { ctx.fights.push(f); },
    goto() {},
    withXian() {},
    render() {},
  };
  return ctx;
}

/** 页面字检查：先去掉标签和转义，再查坏字和英文。 */
function checkHtml(html, where) {
  assert.equal(typeof html, 'string', `${where} 不是字符串`);
  for (const bad of ['undefined', 'NaN', '[object', 'Infinity']) assert.ok(!html.includes(bad), `${where} 出现 ${bad}`);
  const text = html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
  const en = text.match(/[A-Za-z]{2,}/);
  assert.ok(!en, `${where} 出现英文「${en?.[0]}」：…${en ? text.slice(Math.max(0, en.index - 30), en.index + 30).replace(/\s+/g, ' ') : ''}…`);
}

function buttons(html) {
  const out = [];
  for (const m of html.matchAll(/<button\b[^>]*>/g)) {
    const tag = m[0];
    const act = tag.match(/data-act="([^"]+)"/)?.[1];
    if (!act) continue;
    const arg = tag.match(/data-arg="([^"]*)"/)?.[1]?.replace(/&quot;/g, '"');
    out.push({ act, arg: arg ?? undefined, disabled: /\sdisabled\b/.test(tag) });
  }
  return out;
}
function gotos(html) { return [...html.matchAll(/data-goto="([^"]+)"/g)].map((m) => m[1]); }

function findAct(kind) {
  for (const p of Object.values(PAGES)) if (p.acts?.[kind]) return p;
  return null;
}
/** 像外壳一样跑一个按钮：只改界面的传 null；否则在副本上跑，成功就调 after。 */
function runBtn(x, b, now, ctx, where) {
  const page = findAct(b.act);
  assert.ok(page, `${where} 按钮 ${b.act} 没有对应的动作`);
  if (page.uiActs?.includes(b.act)) {
    page.acts[b.act](null, b.arg, now, ctx);
    return { ui: true };
  }
  const c = structuredClone(x);
  const res = page.acts[b.act](c, b.arg, now, ctx);
  assert.ok(res && typeof res === 'object', `${where} 按钮 ${b.act}(${b.arg}) 返回的不是对象`);
  if (res.ok !== false) {
    assert.doesNotThrow(() => page.after?.(b.act, res, c, ctx, b.arg), `${where} after(${b.act}) 出错`);
  } else {
    assert.ok(typeof res.reason === 'string' && res.reason, `${where} ${b.act} 失败但没说原因`);
  }
  return { res, x: c };
}

function view(page, sub, x, ctx) { return page.view(sub || null, x, { xian: x }, ctx); }

/** 一页全走：每个小页签画一遍、每个按钮都跑一遍、跳页都有效。 */
function crawl(name, x, now, ctx = makeCtx(now)) {
  const page = PAGES[name];
  assert.equal(typeof page.dot(structuredClone(x), now, ctx), 'boolean', `${name} 红点不是真假值`);
  const subs = page.subs ? page.subs(structuredClone(x), ctx).map((s) => s[0]) : [null];
  if (page.subs) for (const s of page.subs(structuredClone(x), ctx)) assert.equal(typeof s[2], 'boolean');
  for (const sub of subs) {
    const where = `${name}/${sub || '-'}`;
    const html = view(page, sub, structuredClone(x), ctx);
    checkHtml(html, where);
    for (const g of gotos(html)) {
      const [tab, s] = g.split(':');
      assert.ok(SUBS[tab], `${where} 跳到不存在的页 ${tab}`);
      if (s) assert.ok(SUBS[tab].includes(s), `${where} 跳到不存在的小页签 ${g}`);
    }
    for (const b of buttons(html)) runBtn(x, b, now, ctx, where);
  }
  for (const f of ctx.fights) {
    assert.ok(f.play && Array.isArray(f.play.frames) && f.play.frames.length > 0, `${name} 斗法「${f.title}」没有回放`);
    assert.ok(typeof f.result === 'string' && !/undefined|NaN/.test(f.result + f.title), `${name} 斗法文字有坏字`);
  }
  for (const s of ctx.toasts) assert.ok(!/undefined|NaN|\[object/.test(s), `${name} 提示有坏字：${s}`);
  return ctx;
}

// ---------- 四个种子全走 ----------
for (const days of SEED_DAYS) {
  for (const name of Object.keys(PAGES)) {
    test(`第 ${days} 天种子 · ${name} 页全走`, () => {
      const { x, now } = xianSeed(days);
      crawl(name, x, now);
    });
  }
}

// ---------- 法则：瓶颈秘考 ----------
function stuckSeed() {
  const { x, now } = xianSeed(150);
  const lid = 'space';
  x.laws[lid] = X.LAW_FULL;
  x.lawGate[lid] = X.LAW_FULL;
  x.lawExp[lid] = X.lawNeed(X.LAW_FULL);
  const e = x.craft.exam;
  for (const k of ['wen', 'wu', 'cdWen', 'cdWu']) delete e[k][lid];
  return { x, now, lid };
}

test('法则：卡在瓶颈醒目标出、红点亮、文考答对过关', () => {
  const { x, now, lid } = stuckSeed();
  const ctx = makeCtx(now);
  assert.equal(X.lawBlocked(x, lid), true);
  assert.equal(law.dot(x, now, ctx), true, '卡在瓶颈又能考，法则页要有红点');
  let html = view(law, null, x, ctx);
  assert.match(html, /卡在瓶颈：要过文考和武考/);
  assert.match(html, /正在考/, '一进来自动展开卡住的那一道');
  checkHtml(html, '法则展开');
  assert.equal(html.match(/class="xian-law [^"]*" data-act="law.open" data-arg="([^"]+)"/)[1], lid, '卡住的那一道排在最前');
  assert.match(html, /交卷/);
  assert.ok(buttons(html).find((b) => b.act === 'law.wen').disabled, '没选完不能交卷');
  assert.match(html, /还有 3 题没选/);
  // 照标准答案选
  const key = K.gateKey(x, lid);
  key.forEach((a, i) => law.acts['law.pick'](null, `${lid}:${i}:${a}`, now, ctx));
  html = view(law, null, x, ctx);
  const sub = buttons(html).find((b) => b.act === 'law.wen');
  assert.equal(sub.disabled, false);
  const res = law.acts['law.wen'](x, sub.arg, now, ctx);
  assert.equal(res.ok, true);
  assert.equal(res.pass, true);
  assert.equal(res.right, 3);
  law.after('law.wen', res, x, ctx, sub.arg);
  assert.match(ctx.toasts.at(-1), /文考过了/);
  html = view(law, null, x, ctx);
  checkHtml(html, '法则文考过后');
  assert.match(html, /上次交卷：答对 3\/3/);
  assert.match(html, /卡在瓶颈：要过武考/);
  // 武考三种考法都摆出来，各带过关把握
  const rules = buttons(html).filter((b) => b.act === 'law.rule');
  assert.equal(rules.length, 3);
  assert.ok(buttons(html).some((b) => b.act === 'law.wu'));
  for (const r of rules) {
    law.acts['law.rule'](null, r.arg, now, ctx);
    const h = view(law, null, x, ctx);
    const go = buttons(h).find((b) => b.act === 'law.wu');
    assert.equal(go.arg, r.arg, '选了哪种考法，开打就用哪种');
    const c = structuredClone(x);
    const wu = law.acts['law.wu'](c, go.arg, now, ctx);
    assert.equal(wu.ok, true);
    assert.ok(wu.play?.frames?.length, '武考要有回放');
    // 回放和真打是同一场
    assert.deepEqual(wu.play.stats.A, wu.stats, '回放和真打对不上');
    assert.equal(wu.play.stats.A.hp > 0 && wu.win, wu.win);
    law.after('law.wu', wu, c, ctx, go.arg);
    const f = ctx.fights.at(-1);
    assert.ok(f.play.frames.length > 0 && f.result);
    if (wu.pass) {
      assert.equal(wu.opened, true, '文武都过要解开瓶颈');
      assert.equal(c.laws[lid], X.LAW_RU, '领悟攒满的，过了秘考立刻入道');
      checkHtml(view(law, null, c, ctx), '法则过关后');
    } else {
      assert.ok(K.gateStatusOf(c, lid, now).wuCd > 0, '武考没过要冷却');
      const h2 = view(law, null, c, ctx);
      checkHtml(h2, '法则武考冷却');
      assert.match(h2, /武考<\/b><span>没过，还要歇/);
    }
  }
});

test('法则：文考答错，显示对错和冷却，红点熄灭', () => {
  const { x, now, lid } = stuckSeed();
  const ctx = makeCtx(now);
  law.acts['law.open'](null, lid, now, ctx);
  const key = K.gateKey(x, lid);
  const wrong = key.map((a) => (a + 1) % 4);
  const res = law.acts['law.wen'](x, `${lid}:${wrong.join('.')}`, now, ctx);
  assert.equal(res.ok, true);
  assert.equal(res.pass, false);
  law.after('law.wen', res, x, ctx);
  assert.match(ctx.toasts.at(-1), /文考没过/);
  // 武考没考，仍能考：红点还亮；武考也进冷却后才灭
  assert.equal(law.dot(x, now, ctx), true);
  x.craft.exam.cdWu[lid] = now + 3600000;
  assert.equal(law.dot(x, now, ctx), false, '两场都在冷却，红点该灭');
  const html = view(law, null, x, ctx);
  checkHtml(html, '法则文考冷却');
  assert.match(html, /应选「/);
  assert.match(html, /还要歇/);
  assert.match(html, /冷却中/);
  crawl('law', x, now, ctx);
});

test('法则：下一重要考但领悟没满，不算卡住；十道圆满进度', () => {
  const { x, now } = xianSeed(2);
  const ctx = makeCtx(now);
  // 造一道「下一重要考、领悟还没攒满」的法则
  const lid = Object.keys(x.laws).find((l) => x.laws[l] < X.LAW_FULL) || 'karma';
  x.laws[lid] = X.LAW_FULL - 1;
  x.lawGate[lid] = X.LAW_FULL - 1;
  x.lawExp[lid] = 10;
  assert.equal(X.lawBlocked(x, lid), true, '下一重要考');
  assert.equal(X.lawStuck(x, lid), false, '领悟没满，不算卡住');
  const html = view(law, null, x, ctx);
  checkHtml(html, '法则下一重要考');
  assert.match(html, /下一重要考/);
  assert.ok(!/卡在瓶颈/.test(html), '没卡住就不能标卡在瓶颈');
  assert.equal(law.dot(x, now, ctx), false, '没卡住不亮红点');
  // 攒满了才算卡住
  x.lawExp[lid] = X.lawNeed(X.LAW_FULL - 1);
  assert.equal(X.lawStuck(x, lid), true);
  assert.match(view(law, null, x, ctx), /卡在瓶颈：要过文考和武考/);
  assert.match(html, /万法圆满/);
  assert.match(html, new RegExp(`${X.fullLawCount(x)}/10 道圆满`));
  const { x: x390 } = xianSeed(390);
  assert.match(view(law, null, x390, ctx), /已成 · 全属性 \+8%/);
});

// ---------- 神庭：悬赏 ----------
test('神庭悬赏：挑加码接缉拿、接急征和寻踪、交令、作废', () => {
  const { x, now } = xianSeed(150);
  const ctx = makeCtx(now);
  const bs = D.bountyStatus(x, now);
  assert.equal(bs.open, true);
  assert.equal(court.subs(x, ctx).find((s) => s[0] === 'bounty')[2], true, '还能接悬赏，小页签有红点');
  const hunt = bs.list.find((q) => q.type === 'hunt');
  const dl = bs.list.find((q) => q.type === 'deliver');
  const tr = bs.list.find((q) => q.type === 'trail');
  assert.ok(hunt && dl && tr, '这一天的悬赏要三种都有');
  // 缉拿：先展开挑加码
  court.acts['court.btSel'](null, String(hunt.i), now, ctx);
  court.acts['court.btRaise'](null, `${hunt.i}:nopill`, now, ctx);
  court.acts['court.btRaise'](null, `${hunt.i}:strong`, now, ctx);
  let html = view(court, 'bounty', x, ctx);
  checkHtml(html, '悬赏挑加码');
  assert.match(html, /×1\.40/);
  const take = buttons(html).find((b) => b.act === 'court.btTake' && b.arg.startsWith(`${hunt.i}:`));
  assert.equal(take.arg, `${hunt.i}:nopill,strong`);
  let r = court.acts['court.btTake'](x, take.arg, now, ctx);
  assert.equal(r.ok, true);
  assert.equal(r.mul, 1.4);
  court.after('court.btTake', r, x, ctx, take.arg);
  for (const q of [dl, tr]) assert.equal(court.acts['court.btTake'](x, String(q.i), now, ctx).ok, true);
  html = view(court, 'bounty', x, ctx);
  checkHtml(html, '悬赏接满');
  assert.match(html, /已接满/);
  assert.ok(buttons(html).filter((b) => b.act === 'court.btTake' || b.act === 'court.btSel').every((b) => b.disabled), '接满后别的不能再接');
  assert.ok(buttons(html).find((b) => b.act === 'court.btDeliver').disabled === (D.bountyStatus(x, now).list.find((q) => q.i === dl.i).have < dl.n));
  // 缉拿打一场（带回放）
  const c = structuredClone(x);
  const hr = court.acts['court.btHunt'](c, String(hunt.i), now, ctx);
  assert.equal(hr.ok, true);
  court.after('court.btHunt', hr, c, ctx, String(hunt.i));
  assert.ok(ctx.fights.at(-1).play.frames.length > 0);
  // 寻踪、急征做到：可一键交令
  x.craft.bounty.prog[tr.k] = (x.craft.bounty.prog[tr.k] || 0) + tr.n;
  x.craft.bag[`${dl.pill}:${dl.q}`] = (x.craft.bag[`${dl.pill}:${dl.q}`] || 0) + dl.n;
  html = view(court, 'bounty', x, ctx);
  assert.match(html, /一键交令/);
  assert.equal(buttons(html).find((b) => b.act === 'court.btClaim').disabled, false);
  assert.equal(buttons(html).find((b) => b.act === 'court.btDeliver').disabled, false);
  const rep0 = D.bountyStatus(x, now).rep;
  crawl('court', x, now, ctx);
  const st = court.acts['court.btSettle'](x, '', now, ctx);
  assert.equal(st.ok, true);
  assert.equal(st.n, 2);
  court.after('court.btSettle', st, x, ctx);
  assert.equal(D.bountyStatus(x, now).rep, rep0 + 20);
  // 缉拿追两次都没抓到：作废
  x.craft.bounty.taken[hunt.i].tries = 2;
  html = view(court, 'bounty', x, ctx);
  checkHtml(html, '悬赏作废');
  assert.match(html, /这张作废/);
});

test('神庭悬赏：混元境以前不开', () => {
  const { x, now } = xianSeed(2);
  const ctx = makeCtx(now);
  const html = view(court, 'bounty', x, ctx);
  assert.match(html, /境才能接悬赏/);
  assert.equal(court.subs(x, ctx).find((s) => s[0] === 'bounty')[2], false);
});

// ---------- 神庭：司务 ----------
test('神庭司务：虚职警示、怎么解、司务赏可领', () => {
  const { x, now } = xianSeed(390);
  const ctx = makeCtx(now);
  assert.ok(X.rankOf(x) <= 3);
  X.dutyStatus(x, now);
  const s = x.craft.duty;
  Object.assign(s, { since: s.wk - 3, prev: 2, pts: 1, claimed: null });
  assert.equal(X.dutyIdle(x), true);
  let html = view(court, 'duty', x, ctx);
  checkHtml(html, '司务虚职');
  assert.match(html, /你现在是虚职/);
  assert.match(html, /本周再做 2 点就能恢复实职/);
  const office = view(court, 'office', x, ctx);
  checkHtml(office, '官位虚职');
  assert.match(office, /虚职/);
  assert.ok(gotos(html).length >= 2, '两件差事都要有去哪做');
  // 上周满 10 点：可领
  Object.assign(s, { prev: 12, pts: 0 });
  assert.equal(court.subs(x, ctx).find((v) => v[0] === 'duty')[2], true);
  html = view(court, 'duty', x, ctx);
  const b = buttons(html).find((v) => v.act === 'court.dutyClaim');
  assert.equal(b.disabled, false);
  // 页面上预览的司务赏，和真领到的一样
  const r = court.acts['court.dutyClaim'](x, '', now, ctx);
  assert.equal(r.ok, true);
  const shown = [...html.split('司务赏</b>')[1].matchAll(/title="([^"]+)"[^>]*>[\s\S]*?<\/svg>([\d,]+)</g)].map((mm) => Number(mm[2].replace(/,/g, '')));
  assert.deepEqual(shown, Object.values(r.got));
  court.after('court.dutyClaim', r, x, ctx);
  html = view(court, 'duty', x, ctx);
  assert.match(html, /这周已经领过了/);
  crawl('court', x, now, ctx);
  // 没任职
  const { x: x2 } = xianSeed(40);
  x2.office = null;
  const h2 = view(court, 'duty', x2, ctx);
  checkHtml(h2, '司务没任职');
  assert.match(h2, /去选司/);
});

// ---------- 仙身：去哪做、新人追赶、今日 ----------
test('仙身：破境门槛带去哪做、新人追赶加成、今日格子', () => {
  const { x, now } = xianSeed(40);
  const ctx = makeCtx(now);
  let html = view(body, null, x, ctx);
  assert.match(html, /新人追赶/);
  assert.match(html, /没有加成/);
  for (const k of ['司绩', '悬赏', '秘境', '爬塔']) assert.match(html, new RegExp(`<span>${k}</span>`));
  const g = X.gateStatus(x);
  if (g.items.some((it) => !it.ok && /镇魔塔/.test(it.text))) assert.ok(gotos(html).includes('trial:tower'));
  x.catchRef = { realm: x.realm + 3, at: now };
  html = view(body, null, x, ctx);
  checkHtml(html, '仙身追赶');
  assert.match(html, /道行 \+65%/);
  assert.ok(gotos(html).includes('world:mentor'));
  // 按钮上的道行数和真领到的一样（含追赶加成）
  const tsBtn = html.match(/领取 · 道行 \+([\d,]+)/);
  assert.ok(tsBtn, '要有领天时按钮');
  const ts = body.acts['body.tianshi'](structuredClone(x), '', now, ctx);
  assert.equal(Number(tsBtn[1].replace(/,/g, '')), ts.dx);
  x.pills = 2;
  const pillBtn = view(body, null, x, ctx).match(/服一枚 · 道行 \+([\d,]+)/);
  assert.equal(Number(pillBtn[1].replace(/,/g, '')), body.acts['body.pill'](structuredClone(x), '', now, ctx).dx);
  const salBtn = view(court, 'office', x, ctx).match(/领俸禄 \+([\d,]+)/);
  assert.equal(Number(salBtn[1].replace(/,/g, '')), court.acts['court.salary'](structuredClone(x), '', now, ctx).dx);
  crawl('body', x, now, ctx);
  // 法则门槛：指到法则页
  const { x: x2, now: n2 } = xianSeed(2);
  const h2 = view(body, null, x2, makeCtx(n2));
  assert.ok(gotos(h2).includes('law'), '缺法则圆满要指到法则页');
});

// ---------- 没在种子里跑到的分支：after 文字、联网官位 ----------
test('武考、缉拿的各种结果文字都不出坏字', () => {
  const { x, now } = xianSeed(150);
  const ctx = makeCtx(now);
  const play = { frames: [{}], sides: {}, stats: {} };
  const base = { ok: true, log: [], play, rule: '12 回合内取胜', lawName: '空间', stage: '入道', ups: [] };
  for (const r of [{ pass: true, win: true, opened: true, ups: ['空间迈入「入道」'] }, { pass: true, win: true, opened: false }, { pass: false, win: true }, { pass: false, win: false }]) {
    law.after('law.wu', { ...base, ...r }, x, ctx, 'space:fast');
  }
  for (const r of [{ pass: true, opened: true, right: 3, total: 3, ups: [] }, { pass: true, opened: false, right: 2, total: 3 }, { pass: false, right: 1, total: 3 }]) law.after('law.wen', { ok: true, ...r }, x, ctx);
  const hi = D.bountyBoard(x, now).find((q) => q.type === 'hunt').i;
  court.after('court.btHunt', { ok: true, win: false, left: 1, log: [], play }, x, ctx, String(hi));
  court.after('court.btHunt', { ok: true, win: false, left: 0, log: [], play }, x, ctx, String(hi));
  court.after('court.btHunt', { ok: true, win: true, got: { xianjing: 100 }, log: [], play }, x, ctx, String(hi));
  assert.ok(ctx.fights.some((f) => /赢是赢了/.test(f.result)));
  assert.ok(ctx.fights.some((f) => /没打过古碑灵/.test(f.result)));
  assert.ok(ctx.fights.some((f) => /作废/.test(f.result)));
  for (const f of ctx.fights) assert.ok(!/undefined|NaN|\[object/.test(f.title + f.result + f.foe), f.result);
  for (const s of ctx.toasts) assert.ok(!/undefined|NaN|\[object/.test(s), s);
});

test('联网时官位页用服务器给的名单', () => {
  const { x, now } = xianSeed(150);
  const ctx = makeCtx(now);
  ctx.isOnline = () => true;
  x.court.online = true;
  x.court.serverToday = { used: 1, max: 3 };
  ctx.state('court').targets = { rank: 5, reason: '', list: [{ seat: '5:3', seatNo: 4, chance: 0.6, protected: false, kind: 'player', no: 1024, name: '青霄', realmText: '天尊圆满', power: 9000 }] };
  const html = view(court, 'office', x, ctx);
  checkHtml(html, '联网官位');
  assert.match(html, /玩家号 1024/);
  assert.ok(buttons(html).some((b) => b.act === 'court.challengeNet' && b.arg === '5:3'));
  ctx.state('court').targets = null;
  ctx.ui.net.error = '连不上神庭';
  assert.match(view(court, 'office', x, ctx), /连不上神庭/);
});

// ---------- 参悟方向（领悟进哪一道） ----------
test('参悟方向：改叫法、合道后自动换道有提示', () => {
  const { x, now } = xianSeed(150);
  const ctx = makeCtx(now);
  const lid = Object.keys(x.laws).find((l) => x.laws[l] < X.LAW_HE && l !== x.mainLaw);
  law.acts['law.open'](null, lid, now, ctx);
  const html = view(law, null, x, ctx);
  assert.match(html, /设为参悟方向/);
  assert.ok(!/设为主修/.test(html));
  const b = buttons(html).find((v) => v.act === 'law.main');
  const r = law.acts['law.main'](x, b.arg, now, ctx);
  assert.equal(r.ok, true);
  law.after('law.main', r, x, ctx, b.arg);
  assert.match(ctx.toasts.at(-1), /参悟方向改为/);
  // 自动换道的提示（不管规则用哪个字段报，界面按前后参悟方向比较）
  const other = Object.keys(x.laws).find((l) => x.laws[l] < X.LAW_HE && l !== lid);
  const moved = { ok: true, mainMoved: { from: lid, to: other }, hours: 3, dx: 30 };
  body.after('body.tianshi', moved, x, ctx);
  assert.match(ctx.toasts.at(-1), /已合道，参悟方向自动换到/);
  law.after('law.wen', { ok: true, pass: true, opened: true, right: 3, total: 3, ups: [], ...moved }, x, ctx);
  assert.match(ctx.toasts.at(-1), /自动换到/);
  for (const s of ctx.toasts) assert.ok(!/undefined|NaN/.test(s), s);
});

// ---------- 虚职：先翻周再判，司务页和天时、俸禄一致 ----------
test('虚职：离开几周再回来，司务页说虚职，天时和俸禄也真打对折', () => {
  const { x, now } = xianSeed(390);
  const ctx = makeCtx(now);
  X.dutyStatus(x, now);
  const s = x.craft.duty;
  Object.assign(s, { wk: s.wk - 3, since: s.wk - 10, pts: 9, prev: 9 });
  // 先不翻周，直接问天时：应已按虚职算
  const ts = X.claimTianshi(structuredClone(x), now);
  const full = X.COURT_RANKS[X.rankOf(x)].speed;
  assert.ok(ts.speed < full, `离开几周回来应是虚职（天时 ×${ts.speed}，全额 ×${full}）`);
  const duty = view(court, 'duty', structuredClone(x), ctx);
  assert.match(duty, /你现在是虚职/);
  const office = view(court, 'office', structuredClone(x), ctx);
  assert.match(office, /虚职/);
  const sal = office.match(/领俸禄 \+([\d,]+)/);
  if (sal) assert.equal(Number(sal[1].replace(/,/g, '')), X.claimSalary(structuredClone(x), now).dx);
  const tsBtn = view(body, null, structuredClone(x), ctx).match(/领取 · 道行 \+([\d,]+)/);
  if (tsBtn) assert.equal(Number(tsBtn[1].replace(/,/g, '')), ts.dx);
});
