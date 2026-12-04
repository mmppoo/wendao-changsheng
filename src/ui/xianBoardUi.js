/**
 * 仙界「天榜」页：榜单（本机 / 全服）和仙史。
 */
import * as X from '../engine/xian.js';
import { LAWS } from '../data/realms.js';
import { card } from './xianKit.js';

function onlineBoardHtml(x, meta, b, ctx) {
  const esc = ctx.escapeHtml;
  const myNo = ctx.myNo(x);
  const rows = (b.realm.list || []).map((r) => `<li class="${r.no === myNo ? 'is-me' : ''}"><span>${r.pos}</span><b>${esc(r.name)}<small>${r.no} · ${esc(r.post)}</small></b><em>${esc(r.realmText)}</em></li>`).join('');
  const mine = b.realm.mine && b.realm.mine.pos > (b.realm.list || []).length ? `<li class="is-me"><span>${b.realm.mine.pos}</span><b>${esc(x.name)}</b><em>${esc(X.realmName(x))}</em></li>` : '';
  const court = (b.court.court || []).filter((g) => g.rank <= 5 || g.players > 0).map((g) => `<div class="xian-court-row"><span>${esc(g.name)}${g.players ? `<small>真人 ${g.players}</small>` : ''}</span><b>${g.list.slice(0, 8).map((p) => `<i class="${p.kind === 'player' ? (p.no === myNo ? 'is-me' : 'is-real') : ''}">${esc(p.name)}</i>`).join('')}</b></div>`).join('');
  const laws = (b.law.list || []).map((r) => `<li class="${r.no === myNo ? 'is-me' : ''}"><span>${r.pos}</span><b>${esc(r.name)}</b><em>法则 ${r.lawPts} 重</em></li>`).join('');
  const best = meta.bestLifeScore?.total;
  return card('全服境界榜', `${b.realm.total || 0} 位仙身${b.realm.mine ? ` · 你第 ${b.realm.mine.pos}` : ''}`, `<ol class="xian-board">${rows || '<li><span>·</span><b>还没有人上榜</b><em></em></li>'}${mine}</ol>`)
    + card('神庭榜', '全服共享官位', `<div class="xian-court">${court}</div><p>绿色是真人道友；其余位置由仙界众仙坐镇，等着你们去夺。</p>`)
    + card('全服法则榜', '十道法则总进境', `<ol class="xian-board">${laws || '<li><span>·</span><b>还没有人上榜</b><em></em></li>'}</ol>`)
    + card('一世榜', '轮回篇最高评定', `<p>${best ? `历世最高一世评定 <b class="xian-hl">${best}</b> 分。` : '还没有走完的一世。'}</p>`);
}

function boardHtml(x, meta, ctx) {
  const esc = ctx.escapeHtml;
  const S = ctx.state('board');
  if (ctx.isOnline(x) && S.boards) return onlineBoardHtml(x, meta, S.boards, ctx);
  const rb = X.realmBoard(x, 10);
  const realmRows = rb.rows.map((r, i) => `<li class="${r.me ? 'is-me' : ''}"><span>${i + 1}</span><b>${esc(r.name)}</b><em>${esc(r.realmText)}</em></li>`).join('');
  const court = X.courtBoard(x).slice(0, 4).map((g) => `<div class="xian-court-row"><span>${esc(g.name)}</span><b>${g.list.map((p) => `<i class="${p.me ? 'is-me' : ''}">${esc(p.name)}</i>`).join('')}</b></div>`).join('');
  const laws = LAWS.map((l) => ({ l, lv: x.laws[l.id] || 0, exp: x.lawExp[l.id] || 0 })).sort((a, b) => b.lv - a.lv || b.exp - a.exp).slice(0, 5)
    .map((o) => `<li><span>${esc(o.l.element)}</span><b>${esc(o.l.name)}</b><em>${X.XIAN_LAW_STAGES[o.lv]}</em></li>`).join('');
  const best = meta.bestLifeScore?.total;
  const online = ctx.online.enabled();
  return card('境界榜', `你排第 ${rb.myPos}`, `<ol class="xian-board">${realmRows}${rb.myPos > 10 ? `<li class="is-me"><span>${rb.myPos}</span><b>${esc(x.name)}</b><em>${esc(X.realmName(x))}</em></li>` : ''}</ol>`)
    + card('神庭榜', '现任官位', `<div class="xian-court">${court}</div>`)
    + card('法则榜', '你的前五道', `<ol class="xian-board">${laws}</ol>`)
    + card('一世榜', '轮回篇最高评定', `<p>${best ? `历世最高一世评定 <b class="xian-hl">${best}</b> 分。` : '还没有走完的一世。'}</p>`)
    + `<p class="xian-foot-note">${online ? (ctx.ui.net.error ? `连不上神庭：${esc(ctx.ui.net.error)}，先看本机的榜` : '正在取全服榜单…') : '眼下神庭由仙界众仙坐镇；联网之后，这些位置和榜单换成全服真人。'}</p>`;
}

/** 仙史：全服编年史（谁第一个破某境、谁夺了高位）。 */
function histHtml(x, ctx) {
  const esc = ctx.escapeHtml;
  const S = ctx.state('board');
  const online = ctx.isOnline(x);
  const annals = online && S.history
    ? (S.history.length ? S.history.map((h) => `<li class="${h.kind === 'first' ? 'is-first' : ''}"><span>第 ${h.year} 年</span>${esc(h.text)}</li>`).join('') : '<li><span>·</span>仙史尚是空白，第一个破境、第一个坐上高位的道友会被写进这里。</li>')
    : `<li><span>·</span>${ctx.online.enabled() ? (ctx.ui.net.error ? `连不上神庭：${esc(ctx.ui.net.error)}` : '正在取仙史……') : '联网之后，全服第一个破境、高品官位易主都会写进仙史。'}</li>`;
  return card('仙史', X.tianliText(ctx.now()), `<ol class="xian-annals">${annals}</ol>`);
}

export default {
  tab: 'board',
  subs: () => [['board', '全服榜单'], ['hist', '仙史']],
  view(sub, x, meta, ctx) { return sub === 'hist' ? histHtml(x, ctx) : boardHtml(x, meta, ctx); },
  async load(sub, ctx) {
    const S = ctx.state('board');
    if (sub === 'hist') {
      const history = await ctx.online.apiPublic('/v1/xian/history?limit=30');
      S.history = history.list || [];
    } else {
      const [realm, law, court] = await Promise.all([ctx.online.apiPublic('/v1/xian/board?type=realm&limit=20'), ctx.online.apiPublic('/v1/xian/board?type=law&limit=10'), ctx.online.apiPublic('/v1/xian/court')]);
      S.boards = { realm, law, court };
    }
  },
};
