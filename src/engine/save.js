import { SAVE_VERSION } from './state.js';
import { realmLabel } from '../data/realms.js';
import { TALENT_BY_ID } from '../data/talents.js';

/** 存档：localStorage 四个手动槽 + 自动槽；支持导入导出 JSON。 */
const PREFIX = 'wendao.v3.';
const META_KEY = `${PREFIX}meta`;
const SLOT_KEY = (n) => `${PREFIX}slot.${n}`;

function spentTalentKarma(levels = {}, talents = []) {
  const map = { ...(levels || {}) };
  for (const id of talents || []) if (!map[id]) map[id] = 1;
  let spent = 0;
  for (const [id, lv] of Object.entries(map)) {
    const t = TALENT_BY_ID[id];
    const n = Math.max(0, Number(lv) || 0);
    if (!t || !n) continue;
    spent += (t.cost * n * (n + 1)) / 2;
  }
  return spent;
}

export function mergeMeta(primary = {}, secondary = {}) {
  const a = primary || {};
  const b = secondary || {};
  const achievements = { ...(b.achievements || {}), ...(a.achievements || {}) };
  for (const [k, v] of Object.entries(b.achievements || {})) {
    if (achievements[k] && v) achievements[k] = Math.min(Number(achievements[k]) || v, Number(v) || achievements[k]);
  }
  // v8：先整体保留两边的字段（新加的跨世字段不会在合并时丢失），再按规则合并已知字段
  const talentLevels = { ...(b.talentLevels || {}) };
  for (const [k, v] of Object.entries(a.talentLevels || {})) talentLevels[k] = Math.max(talentLevels[k] || 0, v || 0);
  const talents = Array.from(new Set([...(b.talents || []), ...(a.talents || [])]));
  for (const id of talents) if (!talentLevels[id]) talentLevels[id] = 1;
  // 严谨守恒：按「历世累计获得轮回点 - 当前已点天赋总花费」结算余点，彻底杜绝读旧档复制轮回点
  const earnedA = Math.max(a.karmaEarned || 0, (a.karmaPoints || 0) + spentTalentKarma(a.talentLevels, a.talents));
  const earnedB = Math.max(b.karmaEarned || 0, (b.karmaPoints || 0) + spentTalentKarma(b.talentLevels, b.talents));
  const karmaEarned = Math.max(earnedA, earnedB);
  const karmaPoints = Math.max(0, karmaEarned - spentTalentKarma(talentLevels, talents));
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
  const pendingLegacy = (b.pendingLegacy?.length ? b.pendingLegacy : a.pendingLegacy) || [];
  return {
    ...b,
    ...a,
    talentLevels,
    handbook,
    jieshuCleared,
    bestLifeScore,
    pendingLegacy,
    unlockedOrigins: Array.from(new Set([...(b.unlockedOrigins || []), ...(a.unlockedOrigins || [])])),
    unlockedGF: Array.from(new Set([...(b.unlockedGF || []), ...(a.unlockedGF || [])])),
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
