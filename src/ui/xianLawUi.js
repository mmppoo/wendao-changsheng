/**
 * 仙界「法则」页：十道法则进境、改主修。
 * 规则在 engine/xian.js（法则）和 engine/xianCraft.js（瓶颈秘考）。
 */
import * as X from '../engine/xian.js';
import { LAWS, LAW_BY_ID } from '../data/realms.js';
import { fmt, bar, card } from './xianKit.js';

function lawHtml(x, ctx) {
  const rows = LAWS.map((l) => {
    const lv = x.laws[l.id] || 0;
    const need = X.lawNeed(lv);
    const exp = x.lawExp[l.id] || 0;
    const main = x.mainLaw === l.id;
    const cls = lv >= X.LAW_HE ? 'is-he' : lv >= X.LAW_RU ? 'is-ru' : lv >= X.LAW_FULL ? 'is-full' : '';
    return `<button type="button" class="xian-law ${cls}${main ? ' is-main' : ''}" data-act="law.main" data-arg="${l.id}" ${lv >= X.LAW_HE ? 'disabled' : ''}>
      <span class="xl-el">${ctx.escapeHtml(l.element)}</span>
      <span class="xl-main"><b>${ctx.escapeHtml(l.name)}</b><em>${X.XIAN_LAW_STAGES[lv]}${main ? ' · 主修' : ''}</em>${lv < X.LAW_HE ? bar(exp, need) : ''}</span>
      <span class="xl-num">${lv >= X.LAW_HE ? '合道' : `${fmt(exp)}/${fmt(need)}`}</span>
    </button>`;
  }).join('');
  return card('十道法则', `圆满 ${X.fullLawCount(x)} · 入道 ${X.ruLawCount(x)} · 合道 ${X.heLawCount(x)}`, `
    <p>仙界的法则在圆满之上还有「入道」「合道」两段。天时、差事、试炼得的领悟都进主修那一道；点一道法则改主修。每道法则的进境都会加战力。</p>
    <div class="xian-laws">${rows}</div>`);
}

export default {
  tab: 'law',
  view(sub, x, meta, ctx) { return lawHtml(x, ctx); },
  acts: {
    'law.main': (x, arg) => X.setMainLaw(x, arg),
  },
  after(kind, res, x, ctx, arg) {
    if (kind === 'law.main') ctx.toast(`主修改为${LAW_BY_ID[arg]?.name || ''}`);
  },
};
