import { SAVE_VERSION } from './state.js';
import { realmLabel } from '../data/realms.js';
import { spentTotalKarma, migrateMeta, META_VERSION } from './meta.js';

/** 存档：localStorage 四个手动槽 + 自动槽；支持导入导出 JSON。 */
const PREFIX = 'wendao.v3.';
const META_KEY = `${PREFIX}meta`;
const SLOT_KEY = (n) => `${PREFIX}slot.${n}`;

export function mergeMeta(primary = {}, secondary = {}) {
  const a = primary ? { ...primary } : {};
  const b = secondary ? { ...secondary } : {};
  if ((a.metaVersion || 0) < META_VERSION && (a.runs || 0) >= 1) migrateMeta(a);
  if ((b.metaVersion || 0) < META_VERSION && (b.runs || 0) >= 1) migrateMeta(b);
  const achievements = { ...(b.achievements || {}), ...(a.achievements || {}) };
  for (const [k, v] of Object.entries(b.achievements || {})) {
    if (achievements[k] && v) achievements[k] = Math.min(Number(achievements[k]) || v, Number(v) || achievements[k]);
  }
  // v9：先整体保留两边的字段（新加的跨世字段不会在合并时丢失），再按规则合并已知字段
  const talentLevels = { ...(b.talentLevels || {}) };
  for (const [k, v] of Object.entries(a.talentLevels || {})) talentLevels[k] = Math.max(talentLevels[k] || 0, v || 0);
  const talents = Array.from(new Set([...(b.talents || []), ...(a.talents || [])]));
  for (const id of talents) if (!talentLevels[id]) talentLevels[id] = 1;

  const metaUpgrades = { ...(b.metaUpgrades || {}) };
  for (const [k, v] of Object.entries(a.metaUpgrades || {})) metaUpgrades[k] = Math.max(metaUpgrades[k] || 0, Number(v) || 0);
  const purchasedOrigins = Array.from(new Set([...(b.purchasedOrigins || []), ...(a.purchasedOrigins || [])]));
  const purchasedGF = Array.from(new Set([...(b.purchasedGF || []), ...(a.purchasedGF || [])]));

  // 严谨守恒：按「历世累计获得轮回点 - 当前全部已消费轮回点（天赋+购买出身+购买机缘+特权）」结算余点，彻底杜绝读旧档复制轮回点
  const earnedA = Math.max(a.karmaEarned || 0, (a.karmaPoints || 0) + spentTotalKarma(a));
  const earnedB = Math.max(b.karmaEarned || 0, (b.karmaPoints || 0) + spentTotalKarma(b));
  const karmaEarned = Math.max(earnedA, earnedB);
  const mergedSpent = spentTotalKarma({ talentLevels, talents, purchasedOrigins, purchasedGF, metaUpgrades });
  const karmaPoints = Math.max(0, karmaEarned - mergedSpent);
  // 深度合并轮回手札（保留亲历、已改写、最高改写次数与历世并集，绝不被旧档覆盖退回风闻）
  const handbook = {};
  const hbKeys = new Set([...Object.keys(b.handbook || {}), ...Object.keys(a.handbook || {})]);
  for (const k of hbKeys) {
    const e1 = b.handbook?.[k];
    const e2 = a.handbook?.[k];
    if (!e1 || !e2) { handbook[k] = e2 || e1; continue; }
    handbook[k] = {
      ...e1,
      ...e2,
      source: (e1.source === '亲历' || e2.source === '亲历') ? '亲历' : (e2.source || e1.source),
      lastOutcome: (e1.lastOutcome === 'changed' || e2.lastOutcome === 'changed') ? 'changed' : (e2.lastOutcome || e1.lastOutcome),
      rewriteNote: e2.rewriteNote || e1.rewriteNote || '',
      rewrites: Math.max(Number(e1.rewrites) || 0, Number(e2.rewrites) || 0),
      lives: Array.from(new Set([...(e1.lives || []), ...(e2.lives || [])])).sort((x, y) => x - y),
    };
  }
  const jcA = a.jieshuCleared;
  const jcB = b.jieshuCleared;
  const jieshuCleared = (jcA == null && jcB == null) ? null : Math.max(jcA ?? -1, jcB ?? -1);
  const bestLifeScore = (!a.bestLifeScore && !b.bestLifeScore)
    ? null
    : ((a.bestLifeScore?.total || 0) >= (b.bestLifeScore?.total || 0) ? a.bestLifeScore : b.bestLifeScore);
  const pendingLegacy = Array.isArray(a.pendingLegacy)
    ? a.pendingLegacy
    : (Array.isArray(b.pendingLegacy) ? b.pendingLegacy : []);
  const settledRuns = Array.from(new Set([...(b.settledRuns || []), ...(a.settledRuns || [])])).slice(-64);
  const doubledRuns = Array.from(new Set([...(b.doubledRuns || []), ...(a.doubledRuns || [])])).slice(-64);
  // 每日激励视频赐福次数合并：取最新日期；同一天取较大已领次数，防读档重置每日上限
  const dbA = a.adDailyBonus;
  const dbB = b.adDailyBonus;
  let adDailyBonus = null;
  if (dbA?.date && dbB?.date) {
    if (dbA.date > dbB.date) adDailyBonus = { date: dbA.date, count: Number(dbA.count) || 0 };
    else if (dbB.date > dbA.date) adDailyBonus = { date: dbB.date, count: Number(dbB.count) || 0 };
    else adDailyBonus = { date: dbA.date, count: Math.max(Number(dbA.count) || 0, Number(dbB.count) || 0) };
  } else {
    adDailyBonus = dbA?.date ? { date: dbA.date, count: Number(dbA.count) || 0 } : (dbB?.date ? { date: dbB.date, count: Number(dbB.count) || 0 } : null);
  }
  return {
    ...b,
    ...a,
    metaVersion: Math.max(a.metaVersion || 0, b.metaVersion || 0),
    talentLevels,
    metaUpgrades,
    purchasedOrigins,
    purchasedGF,
    settledRuns,
    doubledRuns,
    adDailyBonus,
    handbook,
    jieshuCleared,
    bestLifeScore,
    pendingLegacy,
    unlockedOrigins: Array.from(new Set([...(b.unlockedOrigins || []), ...(a.unlockedOrigins || []), ...purchasedOrigins])),
    unlockedGF: Array.from(new Set([...(b.unlockedGF || []), ...(a.unlockedGF || []), ...purchasedGF])),
    era1Endings: Array.from(new Set([...(b.era1Endings || []), ...(a.era1Endings || [])])),
    maxRealm: Math.max(a.maxRealm || 0, b.maxRealm || 0),
    maxAge: Math.max(a.maxAge || 0, b.maxAge || 0),
    maxYear: Math.max(a.maxYear || 0, b.maxYear || 0),
    totalKills: Math.max(a.totalKills || 0, b.totalKills || 0),
    maxRegions: Math.max(a.maxRegions || 0, b.maxRegions || 0),
    cycle: Math.max(a.cycle || 1, b.cycle || 1),
    karmaEarned,
    karmaPoints,
    talents,
    unlockedEndings: Array.from(new Set([...(b.unlockedEndings || []), ...(a.unlockedEndings || [])])),
    achievements,
    rootsSeen: Array.from(new Set([...(b.rootsSeen || []), ...(a.rootsSeen || [])])),
    sectsJoined: Array.from(new Set([...(b.sectsJoined || []), ...(a.sectsJoined || [])])),
    techniquesSeen: Array.from(new Set([...(b.techniquesSeen || []), ...(a.techniquesSeen || [])])),
    runs: Math.max(a.runs || 0, b.runs || 0),
    totalDeaths: Math.max(a.totalDeaths || 0, b.totalDeaths || 0),
    achKarmaGranted: Math.max(a.achKarmaGranted || 0, b.achKarmaGranted || 0),
  };
}

function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__wendao_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

export class SaveStore {
  constructor(storage = safeStorage()) {
    this.storage = storage;
    this.slots = [0, 1, 2, 3, 4];
  }

  available() { return Boolean(this.storage); }

  key(slot) { return SLOT_KEY(slot); }

  save(slot, game) {
    if (!this.storage) return false;
    try {
      const mergedMeta = mergeMeta(game.state.meta, this.meta());
      game.state.meta = mergedMeta;
      game.meta = mergedMeta;
      const payload = {
        version: SAVE_VERSION,
        savedAt: Date.now(),
        state: game.serialize(),
        meta: mergedMeta,
      };
      this.storage.setItem(this.key(slot), JSON.stringify(payload));
      this.storage.setItem(META_KEY, JSON.stringify(mergedMeta));
      return true;
    } catch {
      return false;
    }
  }

  load(slot) {
    if (!this.storage) return null;
    const raw = this.storage.getItem(this.key(slot));
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (!data?.state?.char) return null;
      // v8：旧世界（九州）的进行中存档不能载入新世界；跨世进度（meta）另存，不受影响
      if ((data.version || data.state.version || 0) < SAVE_VERSION) return null;
      return data;
    } catch {
      return null;
    }
  }

  remove(slot) {
    if (!this.storage) return;
    try { this.storage.removeItem(this.key(slot)); } catch { /* ignore */ }
  }

  list() {
    return this.slots.map((slot) => {
      const data = this.load(slot);
      return {
        slot,
        empty: !data,
        savedAt: data?.savedAt || 0,
        info: data ? describe(data.state) : null,
      };
    });
  }

  meta() {
    if (!this.storage) return null;
    try { return JSON.parse(this.storage.getItem(META_KEY) || 'null'); } catch { return null; }
  }

  saveMeta(meta) {
    if (!this.storage) return false;
    try {
      this.storage.setItem(META_KEY, JSON.stringify(meta));
      return true;
    } catch {
      return false;
    }
  }

  exportToFile(game) {
    const payload = { version: SAVE_VERSION, savedAt: Date.now(), state: game.serialize(), meta: game.state.meta };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wendao-${game.state.char.name}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  importFromText(text) {
    const data = JSON.parse(text);
    if (!data?.state?.char) throw new Error('存档格式不对');
    if ((data.version || data.state.version || 0) < SAVE_VERSION) throw new Error('旧世界存档无法载入当前版本');
    return data;
  }
}

function describe(state) {
  const c = state.char || {};
  return {
    name: c.name || '无名',
    realm: realmLabel({ realm: c.realm || 0, layer: c.layer || 0 }),
    age: Math.floor((c.age || 192) / 12),
    turn: state.turn || 0,
    location: c.location || '人间',
    sectId: c.sectId || null,
    playerSectName: c.playerSectName || null,
    rootId: c.rootId || null,
    cycle: state.meta?.cycle || 1,
  };
}
