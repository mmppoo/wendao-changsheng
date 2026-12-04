import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { openDb, createApp } from '../server/wendao-api.mjs';
import { maxLayerIndex, sanitizeSnapshot } from '../server/xianCourt.mjs';
import { simulate } from './xian-sim.mjs';
import { OFFICES } from '../src/engine/xian.js';

const DAY = 86400000;
async function start({ rnd = () => 0.5 } = {}) {
  const db = openDb(':memory:');
  let t = Date.UTC(2026, 11, 5, 4, 0, 0);
  let r = rnd;
  const app = createApp(db, { exchange: async (code) => ({ openid: `oid_${code}` }), now: () => t, randomFn: () => r() });
  const srv = http.createServer(app);
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${srv.address().port}/wendao-api`;
  const call = async (method, path, body, token) => {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, json: await res.json() };
  };
  const login = async (code, name) => (await call('POST', '/v1/login', { code, name })).json.token;
  return { srv, db, call, login, tick: (ms) => { t += ms; }, setRnd: (f) => { r = f; } };
}
const T0 = Date.UTC(2026, 11, 5, 4, 0, 0);
const allLaws = (v) => Object.fromEntries(['sword', 'pill', 'array', 'thunder', 'space', 'time', 'star', 'karma', 'blood', 'chaos'].map((k) => [k, v]));

test('仙界联网：境界和法则按「第一次上传后过了几天」卡住，改存档刷不上去', async () => {
  const { srv, call, login, tick } = await start();
  const tok = await login('A', '许松年');
  const r1 = await call('PUT', '/v1/xian', { xian: { name: '许松年', realm: 9, layer: 3, laws: allLaws(7) } }, tok);
  assert.equal(r1.status, 200);
  assert.ok(r1.json.realm * 4 + r1.json.layer <= 3, '第一天最多准圣圆满');
  assert.equal(r1.json.clamped, true);
  tick(80 * DAY);
  const r2 = await call('PUT', '/v1/xian', { xian: { name: '许松年', realm: 3, layer: 1, laws: allLaws(5) } }, tok);
  assert.equal(r2.json.realm, 3);
  // 换手机传上来旧档，境界不倒退
  const r3 = await call('PUT', '/v1/xian', { xian: { name: '许松年', realm: 1, layer: 0, laws: allLaws(5) } }, tok);
  assert.equal(r3.json.realm, 3);
  assert.ok(maxLayerIndex(0, 910 * DAY) >= 39, '九百天后不卡正常玩家');
  assert.ok(sanitizeSnapshot({ laws: allLaws(7) }, 0, 0).laws.sword <= 7);
  // 单机先玩了一阵：按自己的生成时间算，但最早只认到仙界篇上线那天
  const tok2 = await login('C', '丙');
  const r4 = await call('PUT', '/v1/xian', { xian: { name: '丙', realm: 2, layer: 0, bornAt: Date.UTC(2020, 0, 1) } }, tok2);
  assert.equal(r4.json.realm, 2, '上线以来的天数够修到圣人');
  srv.close();
});

test('仙界联网：挑战 NPC 赢了坐上全服共享的位置，别人看得到；真人互相挑战换位并收到战报', async () => {
  const { srv, call, login, tick, setRnd } = await start();
  const a = await login('A', '甲');
  const b = await login('B', '乙');
  tick(40 * DAY);
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 2, layer: 3, laws: allLaws(5), bornAt: T0 } }, a);
  await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 2, layer: 3, laws: allLaws(5), bornAt: T0 } }, b);
  const tg = await call('GET', '/v1/xian/targets', null, a);
  assert.equal(tg.json.rank, 7);
  const seat = tg.json.list[tg.json.list.length - 1].seat;
  setRnd(() => 0); // 必胜
  const ch = await call('POST', '/v1/xian/challenge', { seat }, a);
  assert.equal(ch.status, 200);
  assert.equal(ch.json.win, true);
  assert.equal(ch.json.state.seat, seat);
  assert.equal(ch.json.state.best, 7);
  // 官位表里能看到甲
  const court = await call('GET', '/v1/xian/court');
  const row = court.json.court.find((g) => g.rank === 7);
  assert.ok(row.list.some((p) => p.kind === 'player' && p.name === '甲'));
  // 乙去挑甲：保护期内不行
  const tgb = await call('GET', '/v1/xian/targets', null, b);
  assert.ok(tgb.json.list.some((p) => p.seat === seat && p.kind === 'player'));
  assert.equal((await call('POST', '/v1/xian/challenge', { seat }, b)).status, 400);
  tick(7 * 3600000);
  setRnd(() => 0.99); // 乙这次输（掷出的数大于胜率）
  const lose = await call('POST', '/v1/xian/challenge', { seat }, b);
  assert.equal(lose.json.win, false);
  assert.equal((await call('POST', '/v1/xian/challenge', { seat }, b)).status, 400, '输了要冷却');
  tick(31 * 60000);
  setRnd(() => 0);
  const win = await call('POST', '/v1/xian/challenge', { seat }, b);
  assert.equal(win.json.win, true);
  assert.equal(win.json.state.seat, seat);
  const meA = await call('GET', '/v1/xian/me', null, a);
  assert.equal(meA.json.seat, null, '甲原来是天兵上来的，被挤下去降为天兵');
  assert.ok(meA.json.reports.some((r) => r.text.includes('夺走了你的天将')));
  assert.equal(meA.json.best, 7, '当过的官位还算');
  srv.close();
});

test('仙界联网：每天挑战三次，按北京时间换日子；全服榜按境界排', async () => {
  const { srv, call, login, tick, setRnd } = await start();
  const a = await login('A', '甲');
  const b = await login('B', '乙');
  tick(60 * DAY);
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 2, layer: 1, laws: allLaws(5), bornAt: T0 } }, a);
  await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 2, layer: 3, laws: allLaws(5), bornAt: T0 } }, b);
  setRnd(() => 0.999);
  const tg = await call('GET', '/v1/xian/targets', null, a);
  for (let i = 0; i < 3; i++) {
    const r = await call('POST', '/v1/xian/challenge', { seat: tg.json.list[0].seat }, a);
    assert.equal(r.status, 200);
    tick(31 * 60000);
  }
  assert.equal((await call('POST', '/v1/xian/challenge', { seat: tg.json.list[0].seat }, a)).json.error, '今天的挑战次数用完了');
  tick(DAY);
  assert.equal((await call('POST', '/v1/xian/challenge', { seat: tg.json.list[0].seat }, a)).status, 200);
  const board = await call('GET', '/v1/xian/board?type=realm', null, a);
  assert.equal(board.json.list[0].name, '乙');
  assert.equal(board.json.mine.pos, 2);
  srv.close();
});

test('仙界联网：NPC 也会来抢真人的位置，一次最多两场', async () => {
  const { srv, call, login, tick, setRnd } = await start();
  const a = await login('A', '甲');
  tick(40 * DAY);
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 2, layer: 3, laws: allLaws(5), bornAt: T0 } }, a);
  setRnd(() => 0);
  const tg = await call('GET', '/v1/xian/targets', null, a);
  await call('POST', '/v1/xian/challenge', { seat: tg.json.list[0].seat }, a);
  tick(30 * DAY);
  setRnd(() => 0.999); // NPC 来了且甲输
  // 先让「来人」判定成立：0.3+ 的门槛需要掷小数；这里交替返回
  let flip = 0;
  setRnd(() => ([0.01, 0.5, 0.999][flip++ % 3]));
  const r = await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 2, layer: 3, laws: allLaws(5), bornAt: T0 } }, a);
  assert.ok(r.json.reports.length >= 1 && r.json.reports.length <= 2);
  const again = await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 2, layer: 3, laws: allLaws(5), bornAt: T0 } }, a);
  assert.equal(again.json.reports.length, 0, '刚结算过不再补算');
  srv.close();
});

test('仙界联网：防刷上限永远不卡认真玩的人（八个司、多个种子，每一天都在上限以内）', () => {
  for (const o of OFFICES) {
    for (const seed of [1, 42, 31337]) {
      const r = simulate({ every: 1, office: o.id, seed, maxDays: 500 });
      r.trace.forEach((layer, day) => {
        if (layer == null) return;
        assert.ok(maxLayerIndex(0, day * DAY) >= layer, `${o.name} 种子${seed} 第${day}天 修到第${layer}层，上限只有 ${maxLayerIndex(0, day * DAY)}`);
      });
    }
  }
  // 但也不能太松：第 30 天到不了道祖
  assert.ok(maxLayerIndex(0, 30 * DAY) < 16);
});

test('仙界联网：单机里当上的官，第一次联网照样给同品的位置；境界不够只给够得着的那一品', async () => {
  const { srv, call, login, tick } = await start();
  tick(60 * DAY);
  const a = await login('A', '甲');
  // 单机里是天将（境界圣人圆满，上线已 60 天）
  const r = await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 2, layer: 3, laws: allLaws(5), bornAt: T0 - 60 * DAY, seat: '7:12' } }, a);
  assert.equal(r.json.rank, 7);
  assert.equal(r.json.best, 7);
  assert.ok(r.json.seat.startsWith('7:'));
  // 伪造自己是神庭之主，但境界只有圣人：最多给到天将
  const b = await login('B', '乙');
  const r2 = await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 2, layer: 0, laws: allLaws(5), bornAt: T0 - 60 * DAY, seat: '1:0' } }, b);
  assert.equal(r2.json.rank, 7);
  // 第二次上传不再补发
  const r3 = await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 2, layer: 0, laws: allLaws(5), seat: '2:0' } }, b);
  assert.equal(r3.json.rank, 7);
  srv.close();
});

test('仙史纪年 + 全服小喇叭：突破、第一、夺位都上喇叭；被卡上限的不喊', async () => {
  const { srv, call, login, tick } = await start();
  tick(120 * DAY);
  const a = await login('A', '甲');
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 2, layer: 0, laws: allLaws(5), bornAt: T0 } }, a);
  const b = await login('B', '乙');
  await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 2, layer: 1, laws: allLaws(5), bornAt: T0 } }, b);
  const h = await call('GET', '/v1/xian/history');
  const firsts = h.json.list.filter((x) => x.kind === 'first');
  assert.ok(firsts.some((x) => x.text.includes('甲') && x.text.includes('混元')));
  assert.ok(!firsts.some((x) => x.text.includes('乙') && x.text.includes('混元')), '第二个到的不记');
  const h0 = await call('GET', '/v1/xian/horn');
  assert.ok(h0.json.list.length >= 1 && h0.json.list.length <= 3, '刚打开只给最近几条');
  const last = h0.json.last;
  // 乙小层突破、再大境界突破
  await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 2, layer: 2, laws: allLaws(5), bornAt: T0 } }, b);
  let r = await call('GET', `/v1/xian/horn?after=${last}`);
  assert.equal(r.json.list.length, 1);
  assert.equal(r.json.list[0].kind, 'layer');
  assert.equal(r.json.list[0].name, '乙');
  const last2 = r.json.last;
  await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 3, layer: 0, laws: allLaws(5), bornAt: T0 } }, b);
  r = await call('GET', `/v1/xian/horn?after=${last2}`);
  assert.equal(r.json.list.length, 1);
  assert.equal(r.json.list[0].kind, 'first', '全服第一个到天尊：喊「第一」不重复喊突破');
  assert.match(r.json.list[0].what, /天尊/);
  // 甲随后也到圣人：普通突破
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 3, layer: 0, laws: allLaws(5), bornAt: T0 } }, a);
  r = await call('GET', `/v1/xian/horn?after=${r.json.last}`);
  assert.equal(r.json.list[0].kind, 'realm');
  assert.equal(r.json.list[0].verb, '突破至');
  // 超出上限的那次不喊
  const before = r.json.last;
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 9, layer: 3, laws: allLaws(7), bornAt: T0 } }, a);
  r = await call('GET', `/v1/xian/horn?after=${before}`);
  assert.ok(!r.json.list.some((x) => x.name === '甲'), '被卡上限不上喇叭');
  // 6 小时前的不再推
  tick(7 * 3600000);
  r = await call('GET', `/v1/xian/horn?after=0`);
  assert.equal(r.json.list.length, 0);
  assert.equal((await call('GET', '/v1/xian/bulletin')).status, 404, '邸报已撤');
  srv.close();
});

test('v10.2 仙器加成：上传的加成按境界封顶，只升不降，算进战力榜', async () => {
  const { srv, call, login, tick } = await start();
  tick(60 * DAY);
  const a = await login('A', '甲');
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 1, layer: 0, laws: allLaws(5), bornAt: T0, bonus: 5 } }, a);
  const b1 = await call('GET', '/v1/xian/board?type=power&limit=5');
  const row = b1.json.list.find((r) => r.name === '甲');
  const { playerPower } = await import('../src/engine/xian.js');
  const { BONUS_CAP } = await import('../src/data/xianCraft.js');
  assert.equal(row.power, playerPower({ realm: 1, layer: 0, laws: allLaws(5), permBonus: BONUS_CAP[1] }), '超上限的按上限算');
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 1, layer: 0, laws: allLaws(5), bornAt: T0, bonus: 0 } }, a);
  const b2 = await call('GET', '/v1/xian/board?type=power&limit=5');
  assert.equal(b2.json.list.find((r) => r.name === '甲').power, row.power, '旧手机传上来的低加成不会把战力拉低');
  srv.close();
});

test('联网玩法：同一套规则在服务器上跑，全服共享一个世界；圣位、擂台、天劫、工程、道统都能走通', async (tc) => {
  const { srv, call, login, tick } = await start();
  tc.after(() => srv.close());
  tick(200 * DAY);
  const a = await login('WA', '甲');
  const b = await login('WB', '乙');
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 3, layer: 2, laws: allLaws(5), bornAt: T0, dao: { main: 'sword', lineup: ['sword', 'array', 'star'] } } }, a);
  await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 3, layer: 2, laws: allLaws(5), bornAt: T0 } }, b);
  const s = await call('GET', '/v1/xian/world', null, a);
  assert.equal(s.status, 200);
  assert.ok(s.json.thrones.laws.length === 10 && s.json.arenaFoes.length === 3 && s.json.war.forts.length === 12);
  // 圣位
  const th = await call('POST', '/v1/xian/world', { feature: 'throne', action: 'challenge', args: { law: 'sword', i: 9 } }, a);
  assert.equal(th.status, 200);
  assert.ok(th.json.ok);
  if (th.json.win) {
    const sb = await call('GET', '/v1/xian/world', null, b);
    assert.ok(sb.json.thrones.laws.find((l) => l.id === 'sword').seats[9].real, '别人看得到真人坐的圣位');
  }
  // 擂台：两个真人积分接近，能匹配到对方
  const foes = s.json.arenaFoes;
  const f = await call('POST', '/v1/xian/world', { feature: 'arena', action: 'fight', args: { foe: foes[0].id } }, a);
  assert.ok(f.json.ok && typeof f.json.win === 'boolean');
  const sb2 = await call('GET', '/v1/xian/world', null, b);
  assert.ok(sb2.json.arenaFoes.some((q) => q.name === '甲'), '擂台能匹配到真人');
  // 天劫：两个人打同一个劫主血池
  const st0 = (await call('GET', '/v1/xian/world', null, a)).json.jie;
  if (st0.open) {
    const j1 = await call('POST', '/v1/xian/world', { feature: 'jie', action: 'attack' }, a);
    const j2 = await call('POST', '/v1/xian/world', { feature: 'jie', action: 'attack' }, b);
    assert.ok(j1.json.ok && j2.json.ok);
    assert.equal(j2.json.hp, Math.max(0, st0.hp - j1.json.dmg - j2.json.dmg), '共用血池');
  }
  // 道统
  assert.ok((await call('POST', '/v1/xian/world', { feature: 'war', action: 'join', args: { fac: 'xuan' } }, a)).json.ok);
  const atk = await call('POST', '/v1/xian/world', { feature: 'war', action: 'attack', args: { fort: 'xuehai' } }, a);
  assert.ok(atk.json.ok);
  assert.equal((await call('POST', '/v1/xian/world', { feature: 'war', action: 'attack', args: { fort: 'youdu' } }, a)).json.ok, false, '大本营打不破');
  // 工程投票
  const pj = (await call('GET', '/v1/xian/world', null, a)).json.proj;
  if (pj.voting) assert.ok((await call('POST', '/v1/xian/world', { feature: 'proj', action: 'vote', args: { id: pj.options[0].id } }, a)).json.ok);
  assert.equal((await call('POST', '/v1/xian/world', { feature: 'nope', action: 'x' }, a)).status, 400);
  srv.close();
});

// ---------- v10.1 规则漏洞修补 ----------
test('修补：纪元天劫的御劫加成按服务器的奇观等级算，客户端报 bonus 没用', async (tc) => {
  const dmg = [];
  for (const bonus of [0, 0.5]) {
    const { srv, call, login, tick } = await start();
    tc.after(() => srv.close());
    tick(200 * DAY);
    const a = await login('JA', '甲');
    await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 3, layer: 2, laws: allLaws(5), bornAt: T0 } }, a);
    assert.ok((await call('GET', '/v1/xian/world', null, a)).json.jie.open, '这一天天劫开着');
    const r = await call('POST', '/v1/xian/world', { feature: 'jie', action: 'attack', args: { bonus } }, a);
    assert.ok(r.json.ok);
    dmg.push(r.json.dmg);
    srv.close();
  }
  assert.equal(dmg[0], dmg[1]);
});

test('修补：全服世界那行 JSON 坏了，联网玩法照样能用（坏的原样备份）', async (tc) => {
  const { srv, db, call, login, tick } = await start();
  tc.after(() => srv.close());
  tick(200 * DAY);
  const a = await login('JB', '乙');
  await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 3, layer: 2, laws: allLaws(5), bornAt: T0 } }, a);
  assert.equal((await call('GET', '/v1/xian/world', null, a)).status, 200);
  db.prepare("UPDATE xian_world SET json = '{\"thrones\":' WHERE key = 'world'").run();
  const orig = console.error;
  console.error = () => {};
  try {
    const r = await call('GET', '/v1/xian/world', null, a);
    assert.equal(r.status, 200);
    assert.ok((await call('POST', '/v1/xian/world', { feature: 'war', action: 'join', args: { fac: 'xuan' } }, a)).json.ok);
  } finally { console.error = orig; }
  assert.ok(db.prepare("SELECT COUNT(*) AS n FROM xian_world WHERE key LIKE 'world_bad_%'").get().n >= 1, '坏的那份留了备份');
  srv.close();
});

test('修补：仙器词条的会伤、穿透、御守上传后不被存成 null；请求体是 null 不报 500', async (tc) => {
  const { srv, db, call, login, tick } = await start();
  tc.after(() => srv.close());
  tick(200 * DAY);
  const a = await login('JC', '丙');
  const r = await call('PUT', '/v1/xian', { xian: { name: '丙', realm: 3, layer: 0, laws: allLaws(5), bornAt: T0, gear: { atk: 0.1, cdmg: 0.2, pen: 0.05, blk: 0.04 } } }, a);
  assert.equal(r.status, 200);
  const g = JSON.parse(db.prepare('SELECT gear FROM xian').get().gear);
  assert.ok(g.cdmg > 0.1 && g.pen > 0.03 && g.blk > 0.03, JSON.stringify(g));
  for (const [m, p] of [['PUT', '/v1/xian'], ['POST', '/v1/xian/challenge'], ['POST', '/v1/xian/world']]) {
    const res = await fetch(`http://127.0.0.1:${srv.address().port}/wendao-api${p}`, { method: m, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${a}` }, body: 'null' });
    assert.ok(res.status < 500, `${m} ${p} 传 null 回了 ${res.status}`);
  }
  srv.close();
});

test('修补（天下页）：服务器状态带「今天做过没有」和开放境界；捐料回的道韵由服务器算好给 got；没到境界的玩法拦住', async (tc) => {
  const { srv, call, login, tick } = await start();
  tc.after(() => srv.close());
  tick(202 * DAY); // 工程这一轮已过投票、在捐料
  const a = await login('TA', '丁');
  await call('PUT', '/v1/xian', { xian: { name: '丁', realm: 3, layer: 2, laws: allLaws(5), bornAt: T0, dao: { main: 'sword' } } }, a);
  const s = (await call('GET', '/v1/xian/world', null, a)).json;
  assert.equal(s.mentor.askedToday, false);
  assert.equal(s.thrones.lectured, false);
  assert.equal(s.war.claimedToday, false);
  assert.equal(s.thrones.unlocked, true);
  assert.ok((await call('POST', '/v1/xian/world', { feature: 'throne', action: 'lecture' }, a)).json.ok);
  assert.equal((await call('GET', '/v1/xian/world', null, a)).json.thrones.lectured, true);
  assert.ok(!s.proj.voting && s.proj.chosen);
  const d = (await call('POST', '/v1/xian/world', { feature: 'proj', action: 'donate', args: { res: { xingsha: 600 } } }, a)).json;
  assert.ok(d.ok && d.got && d.got.daoyun === 2, JSON.stringify(d));
  const b = await login('TB', '戊');
  await call('PUT', '/v1/xian', { xian: { name: '戊', realm: 1, layer: 0, laws: allLaws(5), bornAt: T0 } }, b);
  const wj = (await call('POST', '/v1/xian/world', { feature: 'war', action: 'join', args: { fac: 'xuan' } }, b)).json;
  assert.equal(wj.ok, false);
  assert.match(wj.reason, /圣人/);
  srv.close();
});

test('修补：同境同层时「你第几」和榜上标出来的那一行一致（境界榜、法则榜）', async () => {
  const { srv, call, login, tick } = await start();
  const a = await login('A', '甲');
  const b = await login('B', '乙');
  tick(30 * DAY);
  await call('PUT', '/v1/xian', { xian: { name: '甲', realm: 1, layer: 1, laws: allLaws(5), bornAt: T0 } }, a);
  tick(60000);
  await call('PUT', '/v1/xian', { xian: { name: '乙', realm: 1, layer: 1, laws: allLaws(5), bornAt: T0 } }, b);
  for (const type of ['realm', 'law', 'power']) {
    for (const [tok, no] of [[a, null], [b, null]]) {
      const bd = (await call('GET', `/v1/xian/board?type=${type}`, null, tok)).json;
      const at = bd.list.findIndex((r) => r.no === bd.mine.no);
      assert.equal(bd.mine.pos, at + 1, `${type} 榜：mine.pos=${bd.mine.pos} 实际第 ${at + 1} 行`);
    }
  }
  srv.close();
});
