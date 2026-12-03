/**
 * v9.9 天机简：主界常驻最多三条「快要发生的事」——大劫劫象、千年大势关口、八十年内的天下大事。
 * 永远不打断闭关；只在主界列出来，并给一个「闭关到这件事之前」的按钮，让玩家自己决定赴不赴。
 */
import { tidesOn, TIDE_MIN_REALM } from './tides.js';
import { REGION_BY_ID } from '../data/regions.js';
import { DOMAIN_NAMES, historyIndex, worldYear } from './history.js';
import { GC_TYPES, prepStatus } from './calamity.js';
import { currentEraRec, eraYearOf, ERA_TIDES, ERA_LEN, eraName, nextHappening, eraHappening, fillEraText } from './eras.js';
import { regionVein } from './veins.js';

const LOOKAHEAD = 80;

function whereOf(h) {
  if (h.regions?.length) return REGION_BY_ID[h.regions[0]]?.name || '';
  if (h.domain) return DOMAIN_NAMES[h.domain] || '';
  return '天下';
}

/** 返回按年份排好的条目：{ kind, years, title, where, note, regionId? }，最多 limit 条。 */
export function tianjiEntries(state, registry, limit = 3) {
  const out = [];
  const year = worldYear(state);
  const cal = state.calamity;
  if (cal?.type) {
    const def = GC_TYPES[cal.type];
    const done = prepStatus(state, regionVein(state, state.char.regionId)).filter((p) => p.ok).length;
    out.push({ kind: '劫象', years: Math.max(0, Math.ceil((cal.at - state.char.age) / 12)), title: def.name, where: '洞府', note: `已备 ${done}/3`, urgent: true });
  }
  const rec = currentEraRec(state);
  if (rec && rec.tides < ERA_TIDES && year <= rec.no * ERA_LEN) {
    const nextEy = 600 + rec.tides * 1000;
    const ey = eraYearOf(year);
    if (nextEy >= ey) out.push({ kind: '大势', years: nextEy - ey, title: `${eraName(rec.no)}第 ${rec.tides + 1} 个千年关口`, where: '天下', note: '站队' });
  }
  const nh = nextHappening(state, rec);
  if (nh) {
    const h = eraHappening(rec, nh.idx);
    if (h) out.push({ kind: '纪元', years: nh.years, title: fillEraText(rec, h.title), where: '天下', note: '纪元大事，回主界时找上门' });
  }
  if (!rec && tidesOn(state) && year < 10000 && (state.char.realm || 0) >= TIDE_MIN_REALM && !state.flags?.e1d_end) {
    const k = Math.max(state.counters?.e1_tides || 0, 0);
    const ny = 1600 + k * 1000;
    if (k < 9) out.push({ kind: '大势', years: Math.max(0, ny - year), title: `第一纪元第 ${k + 1} 个千年关口`, where: '天下', note: '站队' });
  }
  if (registry && year <= 10000) {
    const realm = state.char.realm || 0;
    const hist = state.history || {};
    let n = 0;
    for (const ev of historyIndex(registry)) {
      const h = ev.history;
      if (h.window[0] <= year) continue;
      if (h.window[0] > year + LOOKAHEAD) break;
      if (hist[h.key] || !h.major || (h.minRealm || 0) > realm) continue;
      out.push({ kind: '天机', years: h.window[0] - year, title: ev.title, where: whereOf(h), note: h.regions?.length || h.domain ? '到当地可亲历' : '天下大事', regionId: h.regions?.[0] || null });
      if (++n >= 2) break;
    }
  }
  out.sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || a.years - b.years);
  return out.slice(0, limit);
}

export function tianjiLine(e) {
  const when = e.years <= 0 ? '眼下' : `${e.years} 年后`;
  return `【${e.kind}】${when} · ${e.where} · ${e.title}${e.note ? `（${e.note}）` : ''}`;
}

/** 「闭关到某件事之前」的目标：最近一条还有四年以上、且值得赶去的事（劫象和天下大事）。 */
export function seclusionStopTarget(state, registry) {
  const list = tianjiEntries(state, registry, 5).filter((e) => (e.kind === '天机' || e.kind === '劫象') && e.years >= 4);
  if (!list.length) return null;
  const e = list[0];
  return { ...e, untilAge: (state.char.age || 0) + (e.years - 2) * 12 };
}
