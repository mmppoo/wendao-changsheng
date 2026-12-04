/**
 * 仙界「天下」页（xianWorldUi.js）自测：不开浏览器，直接调 view / acts / asyncActs / after。
 * - 单机：四个种子 + 两个开劫日，每个小页签画一遍，页面上每个按钮都真调一次（界面动作再往下点一层）。
 * - 联网：假的 ctx.online.api，用和服务器同一套规则（engine/xianWorld.js）拼出服务器形状的数据，再点一遍。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import page, { thTargets } from '../src/ui/xianWorldUi.js';
import * as X from '../src/engine/xian.js';
import * as W from '../src/engine/xianWorld.js';
import * as WL from '../src/engine/xianWorldLocal.js';
import { LAWS } from '../src/data/realms.js';
import { FORTS, WORLD_MIN_REALM, wonderBonus } from '../src/data/xianCraft.js';
import { xianSeed } from './fixtures/xianSeeds.mjs';

const SUBS = ['throne', 'arena', 'jie', 'proj', 'war', 'mentor'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 假外壳：和 xianPanel 一样，readMeta 每次给一份新的，withXian 读档→规整→改→存档。 */
function makeCtx(holder, now, { online = false, api = null, state = {} } = {}) {
  const log = { toasts: [], fights: [], commits: 0 };
  const ctx = {
    ui: { busy: false, net: { loading: false, error: '' } },
    escapeHtml: esc,
    toast: (s) => log.toasts.push(String(s)),
    sfx: { play() {} },
    now: () => now,
    isOnline: () => online,
    online: { api: api || (async () => { throw new Error('没联网'); }), apiPublic: async () => ({}) },
    myNo: () => (online ? 7 : null),
    state: (tab) => (state[tab] ||= {}),
    openFight: (f) => log.fights.push(f),
    withXian: (fn) => { const x = structuredClone(holder.x); X.normalizeXian(x); const r = fn(x); holder.x = x; log.commits += 1; return r; },
    readMeta: () => ({ xian: structuredClone(holder.x) }),
    render() {}, sync() {}, refreshEntry() {}, goto() {},
  };
  return { ctx, log, state };
}

function checkText(html, where) {
  assert.equal(typeof html, 'string', `${where}：view 没返回字符串`);
  const text = html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
  for (const bad of ['undefined', 'NaN', '[object', 'null', 'Infinity']) assert.ok(!text.includes(bad), `${where}：出现了 ${bad}\n${text.slice(Math.max(0, text.indexOf(bad) - 80), text.indexOf(bad) + 40)}`);
  const en = text.match(/[A-Za-z]{2,}/);
  assert.ok(!en, `${where}：出现英文「${en?.[0]}」\n${text.slice(Math.max(0, text.indexOf(en?.[0]) - 60), text.indexOf(en?.[0]) + 30)}`);
}
function checkMsgs(log, where) {
  for (const s of [...log.toasts, ...log.fights.map((f) => `${f.title} ${f.me} ${f.foe} ${f.result}`)]) {
    for (const bad of ['undefined', 'NaN', '[object']) assert.ok(!s.includes(bad), `${where}：提示里出现 ${bad}：${s}`);
  }
  for (const f of log.fights) assert.ok(Array.isArray(f.log) || Array.isArray(f.play), `${where}：斗法回放缺 log/play`);
}
function buttons(html) {
  const out = [];
  for (const m of html.matchAll(/<button\b[^>]*>/g)) {
    const tag = m[0];
    const act = tag.match(/data-act="([^"]*)"/)?.[1];
    if (!act) continue;
    const arg = tag.match(/data-arg="([^"]*)"/)?.[1]?.replace(/&quot;/g, '"');
    out.push({ act, arg: arg ?? undefined, disabled: /\sdisabled\b/.test(tag) });
  }
  return out;
}
const isUi = (act) => page.uiActs.includes(act);

/** 单机：点一个按钮（在拷贝上），界面动作再往下点一层。 */
function clickLocal(x0, now, state0, sub, b, depth, where) {
  const holder = { x: structuredClone(x0) };
  const { ctx, log, state } = makeCtx(holder, now, { state: structuredClone(state0) });
  const t = now;
  if (isUi(b.act)) {
    const r = page.acts[b.act](null, b.arg, t, ctx);
    assert.ok(r == null || typeof r === 'object', `${where} ${b.act}`);
  } else if (page.acts[b.act]) {
    const res = page.acts[b.act](holder.x, b.arg, t, ctx);
    assert.ok(res && typeof res === 'object', `${where} ${b.act}(${b.arg}) 返回不是对象`);
    if (res.ok !== false) page.after(b.act, res, holder.x, ctx, b.arg);
    else assert.ok(typeof res.reason === 'string' && res.reason.length > 0, `${where} ${b.act} 失败没有理由`);
  } else {
    assert.ok(page.asyncActs[b.act], `${where}：按钮 ${b.act} 没有对应动作`);
    return;
  }
  checkMsgs(log, `${where} ${b.act}`);
  const html = page.view(sub, holder.x, null, ctx);
  checkText(html, `${where} 点了 ${b.act}(${b.arg ?? ''}) 之后`);
  if (depth > 0 && isUi(b.act)) {
    for (const b2 of buttons(html)) if (b2.act !== b.act) clickLocal(holder.x, now, state, sub, b2, depth - 1, `${where} > ${b.act}`);
  }
}

/** plus = 'jie'：往后挪到下一届天劫开劫的第一天（天劫、工程投票、换季都在这天）。 */
const CASES = [[2, 0], [40, 0], [150, 0], [390, 0], [150, 'jie'], [390, 'jie']];
function at(days, plus) {
  const { x, now: n0 } = xianSeed(days);
  const add = plus === 'jie' ? (28 - W.eraOf(n0).day) % 28 : plus;
  return { x, now: n0 + add * X.DAY };
}

for (const [days, plus] of CASES) {
  test(`天下页 单机 第 ${days} 天${plus ? '（下一届开劫日）' : ''}`, () => {
    const { x, now } = at(days, plus);
    const holder = { x };
    const { ctx } = makeCtx(holder, now);
    const subs = page.subs(holder.x, ctx);
    assert.deepEqual(subs.map((s) => s[0]), SUBS);
    assert.equal(typeof page.dot(holder.x, now, ctx), 'boolean');
    // 圣位能挑的席位：界面推出来的要和引擎一致
    const c = structuredClone(holder.x);
    const ths = WL.throneStatus(c, now);
    for (const l of LAWS) assert.deepEqual(thTargets(ths, l.id), WL.throneTargets(c, l.id), `${l.id} 可挑席位不一致`);
    // 进页结算（守位、奇观）最多存一次档，再画就不该再存
    page.view('throne', holder.x, null, ctx);
    const { ctx: ctxB, log: logB } = makeCtx(holder, now, { state: structuredClone(ctx.state && { world: ctx.state('world') }) });
    for (const sub of SUBS) page.view(sub, holder.x, null, ctxB);
    assert.equal(logB.commits, 0, '画第二遍不该再存档');
    for (const sub of SUBS) {
      const html = page.view(sub, holder.x, null, ctx);
      checkText(html, `第${days}天 ${sub}`);
      const bs = buttons(html);
      assert.ok(bs.length > 0 || /境开放/.test(html), `${sub} 一个按钮都没有，也不是没开放`);
      for (const b of bs) clickLocal(holder.x, now, ctx.state('world') && { world: structuredClone(ctx.state('world')) }, sub, b, 2, `第${days}天 ${sub}`);
    }
  });
}

test('天下页 单机：3v3 排阵、逐场回放、换三套道谱', () => {
  const { x, now } = xianSeed(150);
  const holder = { x };
  const { ctx, log } = makeCtx(holder, now);
  const st = WL.arenaStatus(structuredClone(x), now);
  assert.ok(st.tier.team, '第 150 天应在凌霄段以上');
  const foes = WL.arenaFoes(structuredClone(x), now);
  page.acts['world.arPick'](null, foes[0].id, now, ctx);
  page.acts['world.arSwap'](null, '0', now, ctx);
  page.acts['world.arSwap'](null, '2', now, ctx);
  assert.deepEqual(ctx.state('world').arOrder, [2, 1, 0]);
  let html = page.view('arena', holder.x, null, ctx);
  assert.ok(html.includes('排出场顺序'));
  const res = page.acts['world.arFight'](holder.x, foes[0].id, now, ctx);
  assert.equal(res.ok, true);
  assert.ok(res.bouts.length >= 2);
  page.after('world.arFight', res, holder.x, ctx, foes[0].id);
  assert.equal(log.fights.length, 1);
  html = page.view('arena', holder.x, null, ctx);
  assert.ok(html.includes('看第二场'));
  assert.equal(html.includes('看第三场'), res.bouts.length === 3);
  page.acts['world.arBout'](null, '1', now, ctx);
  assert.equal(log.fights.length, 2);
  // 换三套道谱
  page.acts['world.luEdit'](null, '', now, ctx);
  for (const l of [...ctx.state('world').luDraft]) page.acts['world.luPick'](null, l, now, ctx);
  for (const l of ['star', 'karma', 'time']) page.acts['world.luPick'](null, l, now, ctx);
  const r2 = page.acts['world.lineup'](holder.x, ctx.state('world').luDraft.join(','), now, ctx);
  assert.equal(r2.ok, true);
  X.normalizeXian(holder.x);
  assert.deepEqual(WL.lineupLaws(holder.x), ['star', 'karma', 'time'], '三套道谱规整后还在');
  checkMsgs(log, '3v3');
});

// ---------------- 联网 ----------------
/** 假服务器：和 server/xianWorld.mjs 一样的调用顺序，返回同样形状的数据。 */
function fakeServer(holder, clock, { teamPts = 0 } = {}) {
  const w = W.emptyWorld();
  const me = () => WL.meOf(holder.x, '7');
  if (teamPts) { w.arena = { season: W.eraOf(clock.t).era, p: { 7: { pts: teamPts, w: 0, l: 0, yu: 40 } } }; }
  let n = 0;
  const seed = () => String(++n * 7919);
  const calls = [];
  async function api(method, path, body) {
    calls.push(`${method} ${path} ${body ? `${body.feature}.${body.action}` : ''}`);
    const t = clock.t;
    const m = me();
    const ref = m.level;
    if (method === 'GET' && path === '/v1/xian/world') {
      const def = W.throneDefend(w, m.id, t, seed(), ref);
      return JSON.parse(JSON.stringify({
        thrones: W.throneStatus(w, m, t, ref), throneDefense: def,
        arena: W.arenaStatus(w, m, t), arenaFoes: W.arenaFoes(w, m, t),
        jie: W.jieStatus(w, m, t, 3), proj: W.projStatus(w, m, t, 3), war: W.warStatus(w, m, t, ref), mentor: W.mentorStatus(w, m, t),
        catchRef: { realm: Math.min(9, num(holder.x.realm) + 3), at: t }, active: 3, serverTime: t,
      }));
    }
    if (method === 'POST' && path === '/v1/xian/world') {
      const a = body.args || {};
      let r;
      switch (`${body.feature}.${body.action}`) {
        case 'throne.challenge': r = W.throneChallenge(w, m, String(a.law), Number(a.i), t, seed(), ref); break;
        case 'throne.lecture': r = W.throneLecture(w, m, t); break;
        case 'arena.fight': r = W.arenaFight(w, m, String(a.foe), t, seed(), Array.isArray(a.order) ? a.order : undefined); break;
        case 'arena.buy': r = W.arenaBuy(w, m, String(a.item), t); break;
        case 'arena.season': r = W.arenaSeasonClaim(w, m, t); break;
        case 'jie.attack': r = W.jieAttack(w, m, t, seed(), 3, wonderBonus(w.proj?.levels).jie); break;
        case 'jie.claim': r = W.jieClaim(w, m, t, 3); break;
        case 'proj.vote': r = W.projVote(w, m, String(a.id), t, 3); break;
        case 'proj.donate': r = W.projDonate(w, m, a.res || {}, t, 3); break;
        case 'war.join': r = W.warJoin(w, m, String(a.fac), t); break;
        case 'war.garrison': r = W.warGarrison(w, m, String(a.fort), t); break;
        case 'war.attack': r = W.warAttack(w, m, String(a.fort), t, seed(), ref); break;
        case 'war.daily': r = W.warDaily(w, m, t); break;
        case 'mentor.ask': r = W.mentorAsk(w, m, 3, [{ id: '9', name: '前辈' }], t); break;
        case 'mentor.claim': r = W.mentorClaim(w, m); break;
        default: { const e = new Error('没有这个动作'); e.status = 400; throw e; }
      }
      return JSON.parse(JSON.stringify(r));
    }
    throw new Error(`没有这个接口 ${path}`);
  }
  return { api, w, calls };
}
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

for (const [days, plus, teamPts] of [[2, 0, 0], [150, 0, 700], [150, 'jie', 0], [390, 'jie', 1600]]) {
  test(`天下页 联网 第 ${days} 天${plus ? '（下一届开劫日）' : ''}`, async () => {
    const { x, now } = at(days, plus);
    const holder = { x };
    const clock = { t: now };
    const srv = fakeServer(holder, clock, { teamPts });
    const { ctx, log } = makeCtx(holder, now, { online: true, api: srv.api });
    // 还没取到：显示连接中，不白屏
    checkText(page.view('throne', holder.x, null, ctx), '联网未取到');
    await page.load('throne', ctx);
    assert.ok(ctx.state('world').net, '取到了全服数据');
    assert.deepEqual(holder.x.catchRef?.realm, Math.min(9, x.realm + 3), '新人追赶参照写回了仙身');
    const xn = structuredClone(holder.x); X.normalizeXian(xn);
    assert.deepEqual(xn.catchRef, holder.x.catchRef, '参照境界规整后还在');
    assert.deepEqual(xn.wonders, ctx.state('world').net.proj.levels, '奇观等级写回了仙身');
    // 重连、回全服两个按钮也走一遍
    assert.equal((await page.asyncActs['world.reload']('', ctx)).ok, true);
    page.acts['world.local'](null, '', now, ctx);
    assert.ok(page.view('throne', holder.x, null, ctx).includes('回全服'));
    assert.equal((await page.asyncActs['world.goNet']('', ctx)).ok, true);
    assert.equal(ctx.state('world').local, false);
    // 每个页签点两轮（第二轮会遇到「已经做过」）
    for (let round = 0; round < 2; round++) {
      for (const sub of SUBS) {
        let html = page.view(sub, holder.x, null, ctx);
        checkText(html, `联网 ${days} ${sub}`);
        assert.ok(html.includes('全服'));
        for (const b of buttons(html)) {
          const tag = `联网 ${days} ${sub} ${b.act}(${b.arg ?? ''})`;
          if (isUi(b.act)) {
            if (b.act === 'world.local') continue;
            page.acts[b.act](null, b.arg, now, ctx);
            // 界面动作之后冒出来的联网按钮（排阵后的开打、选中要塞后的攻城）
            for (const b2 of buttons(page.view(sub, holder.x, null, ctx))) {
              if (!page.asyncActs[b2.act] || b2.disabled) continue;
              const r2 = await page.asyncActs[b2.act](b2.arg, ctx);
              assert.ok(r2 && typeof r2 === 'object', `${tag} > ${b2.act}`);
              if (r2.ok !== false) page.after(b2.act, r2, holder.x, ctx, b2.arg);
            }
          } else if (page.asyncActs[b.act]) {
            const r = await page.asyncActs[b.act](b.arg, ctx);
            assert.ok(r && typeof r === 'object', `${tag} 返回不是对象`);
            if (r.ok !== false) page.after(b.act, r, holder.x, ctx, b.arg);
            else assert.ok(r.reason, `${tag} 失败没有理由`);
          } else if (b.act === 'world.lineup') {
            // 换三套道谱存在本机，再整体同步到服务器
            const r = page.acts[b.act](holder.x, b.arg, now, ctx);
            assert.ok(r && typeof r === 'object', tag);
          } else {
            assert.fail(`${tag}：联网页上出现了单机动作`);
          }
          html = page.view(sub, holder.x, null, ctx);
          checkText(html, `${tag} 之后`);
        }
      }
    }
    checkMsgs(log, `联网 ${days}`);
    assert.ok(srv.calls.some((c) => c.startsWith('POST')), '真发了动作');
    assert.equal(typeof page.dot(holder.x, now, ctx), 'boolean');
  });
}

test('天下页 联网：入账（劫奖、捐材料扣料、讲道领悟、引路加成）', async () => {
  const { x, now } = at(150, 'jie');
  const holder = { x };
  const clock = { t: now };
  const srv = fakeServer(holder, clock);
  const { ctx } = makeCtx(holder, now, { online: true, api: srv.api });
  await page.load('jie', ctx);
  const dy0 = holder.x.craft.res.daoyun;
  const r = await page.asyncActs['world.jieHitNet']('', ctx);
  assert.equal(r.ok, true);
  assert.equal(holder.x.craft.res.daoyun, dy0 + r.got.daoyun, '天劫的道韵精粹入了账');
  const lw = X.daoOf(holder.x).main;
  const exp0 = num(holder.x.lawExp[lw]) + num(holder.x.laws[lw]) * 1e6;
  const lr = await page.asyncActs['world.thLectureNet']('', ctx);
  assert.equal(lr.ok, true);
  assert.ok(num(holder.x.lawExp[lw]) + num(holder.x.laws[lw]) * 1e6 >= exp0, '讲道领悟入了账');
  assert.match(page.view('throne', holder.x, null, ctx), /今天听过了/);
  const ma = await page.asyncActs['world.mAskNet']('', ctx);
  assert.equal(ma.ok, true);
  assert.equal(holder.x.craft.buff.mentor.n, 3);
  // 工程：跳到捐材料的日子
  clock.t = now + 4 * X.DAY;
  const { ctx: ctx2 } = makeCtx(holder, clock.t, { online: true, api: srv.api });
  await page.load('proj', ctx2);
  const st = ctx2.state('world').net.proj;
  if (!st.voting && st.chosen) {
    const before = structuredClone(holder.x.craft.res);
    const g = await page.asyncActs['world.pjGiveNet']('', ctx2);
    if (g.ok) {
      for (const [k, v] of Object.entries(g.paid)) assert.equal(holder.x.craft.res[k], before[k] - v + (k === 'daoyun' ? num(g.got.daoyun) : 0), `${k} 扣对了`);
      assert.deepEqual(holder.x.wonders, ctx2.state('world').net.proj.levels);
    }
  }
});

test('天下页 联网：连接中不给单机入口；动作出错后页头提示并可退回单机', async () => {
  const { x, now } = xianSeed(150);
  const holder = { x };
  const clock = { t: now };
  const srv = fakeServer(holder, clock);
  let broken = false;
  const api = async (m, p, b) => { if (broken) throw new Error('连不上神庭'); return srv.api(m, p, b); };
  const { ctx } = makeCtx(holder, now, { online: true, api });
  assert.ok(!page.view('throne', holder.x, null, ctx).includes('先看单机'), '连接中不该给单机入口');
  await page.load('throne', ctx);
  broken = true;
  await assert.rejects(page.asyncActs['world.thLectureNet']('', ctx));
  const html = page.view('throne', holder.x, null, ctx);
  checkText(html, '动作出错后');
  assert.ok(html.includes('刚才没连上') && html.includes('先看单机'));
  broken = false;
  await page.asyncActs['world.reload']('', ctx);
  assert.ok(!page.view('throne', holder.x, null, ctx).includes('刚才没连上'), '重连成功后提示消失');
});

test('天下页 联网出错：不白屏，能退回单机', async () => {
  const { x, now } = xianSeed(40);
  const holder = { x };
  const { ctx } = makeCtx(holder, now, { online: true, api: async () => { throw new Error('连不上神庭'); } });
  await assert.rejects(page.load('throne', ctx));
  ctx.ui.net.error = '连不上神庭';
  const html = page.view('throne', holder.x, null, ctx);
  checkText(html, '出错页');
  assert.ok(html.includes('先看单机') && html.includes('连不上神庭'));
  page.acts['world.local'](null, '', now, ctx);
  for (const sub of SUBS) {
    const h = page.view(sub, holder.x, null, ctx);
    checkText(h, `退回单机 ${sub}`);
    assert.ok(h.includes('单机'));
    assert.ok(h.includes('回全服'));
  }
});

test('天下页：没到开放境界整页只放说明，没有能点的按钮', () => {
  const { x, now } = xianSeed(2);
  assert.equal(x.realm, 0);
  const holder = { x };
  const { ctx } = makeCtx(holder, now);
  for (const [sub, key] of [['throne', 'throne'], ['arena', 'arena'], ['jie', 'jie'], ['proj', 'proj'], ['war', 'war']]) {
    const html = page.view(sub, holder.x, null, ctx);
    assert.ok(x.realm < WORLD_MIN_REALM[key]);
    assert.match(html, /境开放/, `${sub} 要写开放境界`);
    assert.equal(buttons(html).length, 0, `${sub} 没开放不该有按钮`);
  }
  const subs = Object.fromEntries(page.subs(holder.x, ctx).map(([k, , dot]) => [k, dot]));
  for (const k of ['throne', 'arena', 'jie', 'proj', 'war']) assert.equal(subs[k], false, `${k} 没开放不该亮红点`);
});

test('天下页 单机：守位战报列表、最新一条看回放；今天做过的按钮变灰', () => {
  const { x, now: n0 } = xianSeed(150);
  // 挪到守位到点之后（下一次 8 小时），进页会结算一场守位战
  const now = n0 + 9 * X.HOUR;
  const holder = { x };
  const { ctx, log } = makeCtx(holder, now);
  assert.ok(WL.throneStatus(structuredClone(x), n0).mine, '第 150 天坐着圣位');
  const html = page.view('throne', holder.x, null, ctx);
  checkText(html, '守位战报');
  assert.ok(Array.isArray(holder.x.throneReports) && holder.x.throneReports.length > 0, '战报记进了存档');
  assert.match(html, /守位战报/);
  assert.ok(html.includes('data-act="world.thReplay"'));
  page.acts['world.thReplay'](null, '', now, ctx);
  assert.equal(log.fights.length, 1);
  assert.ok(log.fights[0].play && Array.isArray(log.fights[0].play.frames), '回放带逐手');
  // 讲道、要塞俸、请引路人做过后按钮变灰
  const r = page.acts['world.thLecture'](holder.x, '', now, ctx);
  assert.equal(r.ok, true);
  assert.match(page.view('throne', holder.x, null, ctx), /今天听过了/);
  const ws = WL.warStatus(structuredClone(holder.x), now);
  if (ws.faction) {
    assert.equal(page.acts['world.wDaily'](holder.x, '', now, ctx).ok, true);
    assert.match(page.view('war', holder.x, null, ctx), /今天领过了/);
  }
});
