import { mergeXian } from './xian.js';
import { SAVE_VERSION } from './state.js';
import { realmLabel } from '../data/realms.js';
import { spentTotalKarma, migrateMeta, META_VERSION } from './meta.js';

/**
 * 存档：v10.0.6 起照网游做法——一个账号最多 ROLE_MAX 个角色，每个角色一条命自动保存（没有手动存读档）。
 * 角色 0 用老的自动存档位（slot.0），其余角色用 slot.r1 / slot.r2 / slot.r3；每个角色各自的「收起的一世」用 slot.park / slot.park.rN。
 * 老版本的四个手动玉简（slot.1~4）原样留着不删（不再显示），升级时把其中不同的人物复制成角色。
 * 跨世进度（meta）是账号的，所有角色共用。
 */
export const ROLE_MAX = 4;
/** 角色 r 的存档位原名（打包、上传都用原名，不随「当前角色」变）。 */
export const roleSlot = (r) => (r === 0 ? '0' : `r${r}`);
export const roleParkSlot = (r) => (r === 0 ? 'park' : `park.r${r}`);
const LEGACY_SLOTS = ['1', '2', '3', '4'];
const ROLE_KEY = 'wendao.v3.role';
const PREFIX = 'wendao.v3.';
const META_KEY = `${PREFIX}meta`;
const CREATE_DRAFT_KEY = `${PREFIX}create_draft`;
const SLOT_KEY = (n) => `${PREFIX}slot.${n}`;

function isPlainObject(v) {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
}

function isValidCharState(state) {
  if (!isPlainObject(state) || !isPlainObject(state.char)) return false;
  const c = state.char;
  if (typeof c.name !== 'string') return false;
  if (!isPlainObject(c.attrs)) return false;
  if (!Array.isArray(c.inventory)) return false;
  if (!isPlainObject(state.scene) || typeof state.scene.id !== 'string') return false;
  if (!Number.isFinite(Number(c.realm)) || !Number.isFinite(Number(c.hp))) return false;
  return true;
}

function createMemoryStorage() {
  const mem = new Map();
  return {
    __ephemeral: true,
    getItem(k) { return mem.has(String(k)) ? mem.get(String(k)) : null; },
    setItem(k, v) { mem.set(String(k), String(v)); },
    removeItem(k) { mem.delete(String(k)); },
  };
}

/** 字段按名字排序后再转文字：只比内容、不比字段顺序。 */
function stableJson(v) {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stableJson(v[k])}`).join(',')}}`;
  return JSON.stringify(v ?? null);
}

export function mergeMeta(primary = {}, secondary = {}) {
  const a = (primary && typeof primary === 'object' && !Array.isArray(primary)) ? { ...primary } : {};
  const b = (secondary && typeof secondary === 'object' && !Array.isArray(secondary)) ? { ...secondary } : {};
  migrateMeta(a);
  migrateMeta(b);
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
  const daoGuoMerged = Math.max(Number(a.daoGuo) || 0, Number(b.daoGuo) || 0);
  const rootDesignSpent = Math.max(Number(a.rootDesignSpent) || 0, Number(b.rootDesignSpent) || 0);
  const mergedSpent = spentTotalKarma({ talentLevels, talents, purchasedOrigins, purchasedGF, metaUpgrades, daoGuo: daoGuoMerged, rootDesignSpent });
  const rootMastery = Array.from(new Set([...(b.rootMastery || []), ...(a.rootMastery || [])]));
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
  const settledRuns = Array.from(new Set([...(b.settledRuns || []), ...(a.settledRuns || [])])).slice(-512);
  const settledRunKarma = {};
  if (b.settledRunKarma && typeof b.settledRunKarma === 'object' && !Array.isArray(b.settledRunKarma)) {
    for (const [k, v] of Object.entries(b.settledRunKarma)) settledRunKarma[k] = Math.max(settledRunKarma[k] || 0, Number(v) || 0);
  }
  if (a.settledRunKarma && typeof a.settledRunKarma === 'object' && !Array.isArray(a.settledRunKarma)) {
    for (const [k, v] of Object.entries(a.settledRunKarma)) settledRunKarma[k] = Math.max(settledRunKarma[k] || 0, Number(v) || 0);
  }
  const doubledRuns = Array.from(new Set([...(b.doubledRuns || []), ...(a.doubledRuns || [])])).slice(-512);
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
  // v9.13 签到：取最后签到日期更晚的那份（同一天取连签更长的），加领日期取更晚的，防读旧档重复领
  const ckA = a.checkin || null;
  const ckB = b.checkin || null;
  let checkin = ckA || ckB || null;
  if (ckA && ckB) {
    const la = ckA.last || '';
    const lb = ckB.last || '';
    const base = la > lb ? ckA : lb > la ? ckB : ((ckA.streak || 0) >= (ckB.streak || 0) ? ckA : ckB);
    checkin = { ...base, total: Math.max(ckA.total || 0, ckB.total || 0), adDate: (ckA.adDate || '') > (ckB.adDate || '') ? ckA.adDate : ckB.adDate };
  }
  // v9.13 今日一世：按日期合并，同一天取最高分，留最近十四天
  const dlMap = new Map();
  for (const x of [...(b.dailyLife?.history || []), ...(a.dailyLife?.history || [])]) {
    if (!x?.date) continue;
    dlMap.set(x.date, { date: x.date, best: Math.max(dlMap.get(x.date)?.best || 0, Number(x.best) || 0) });
  }
  const dailyLife = dlMap.size ? { history: [...dlMap.values()].sort((x, y) => (x.date < y.date ? -1 : 1)).slice(-14) } : (a.dailyLife || b.dailyLife || undefined);
  return {
    ...b,
    ...a,
    ...(checkin ? { checkin } : {}),
    ...(dailyLife ? { dailyLife } : {}),
    rootMastery,
    ...(rootDesignSpent ? { rootDesignSpent } : {}),
    ...((a.lowRootSurvived || b.lowRootSurvived) ? { lowRootSurvived: true } : {}),
    ...((a.hardTribWins || b.hardTribWins) ? { hardTribWins: Math.max(Number(a.hardTribWins) || 0, Number(b.hardTribWins) || 0) } : {}),
    ...((a.priceUplift || b.priceUplift) ? { priceUplift: Math.max(Number(a.priceUplift) || 0, Number(b.priceUplift) || 0) } : {}),
    ...((a.bestLifeKarma || b.bestLifeKarma) ? { bestLifeKarma: Math.max(Number(a.bestLifeKarma) || 0, Number(b.bestLifeKarma) || 0) } : {}),
    ...((a.dailyLifeLast || b.dailyLifeLast) ? { dailyLifeLast: (a.dailyLifeLast || '') > (b.dailyLifeLast || '') ? a.dailyLifeLast : b.dailyLifeLast } : {}),
    metaVersion: Math.max(a.metaVersion || 0, b.metaVersion || 0),
    talentLevels,
    metaUpgrades,
    purchasedOrigins,
    purchasedGF,
    settledRuns,
    settledRunKarma,
    doubledRuns,
    adDailyBonus,
    handbook,
    jieshuCleared,
    bestLifeScore,
    pendingLegacy,
    unlockedOrigins: Array.from(new Set([...(b.unlockedOrigins || []), ...(a.unlockedOrigins || []), ...purchasedOrigins])),
    unlockedGF: Array.from(new Set([...(b.unlockedGF || []), ...(a.unlockedGF || []), ...purchasedGF])),
    era1Endings: Array.from(new Set([...(b.era1Endings || []), ...(a.era1Endings || [])])),
    maxEra: Math.max(Number(a.maxEra) || 1, Number(b.maxEra) || 1),
    daoGuo: daoGuoMerged,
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
    // v10 仙身：不能整份拿主存档的（读旧档会倒退），两边按规则合并
    ...((a.xian || b.xian) ? { xian: mergeXian(a.xian, b.xian) } : {}),
  };
}

/** TapTap 容器自带的持久化存储（tap.setStorageSync），容器可能稍晚注入，所以每次调用时再取。 */
function tapKv() {
  const tap = globalThis.tap || globalThis.TapTapH5 || null;
  if (tap && typeof tap.setStorageSync === 'function' && typeof tap.getStorageSync === 'function') return tap;
  return null;
}

/**
 * 双写存储：网页 localStorage 为主，同时镜像一份到 TapTap 容器存储。
 * 若游戏更新后网页存储被清空（容器按版本换了存储空间），读档时自动从容器存储找回并回填，保证老存档不丢。
 */
/** v10.0.8 删除记号：TapTap 容器还没准备好时删掉的东西，先在网页存储里记一笔，免得之后从容器那份「复活」。 */
export const TOMBSTONE = '\u0000wendao-deleted';
const MISSED_KEY = '__wendao_kv_missed';
export function createMirroredStorage(primary, getKv = tapKv, { flushDelayMs = 600 } = {}) {
  // 镜像写入合并延后执行：每步自动存档时不阻塞点击；网页存储仍是同步写入，进度不会因此变慢或丢失
  const pending = new Map();
  let timer = null;
  // v10.0.9 容器还没准备好时写下的键：容器好了以后补写进去（不然之后网页存储被清，会读到容器里的旧东西）
  const missed = new Set();
  try { for (const k of JSON.parse(primary?.getItem(MISSED_KEY) || '[]')) missed.add(String(k)); } catch { /* ignore */ }
  const saveMissed = () => { try { if (missed.size) primary?.setItem(MISSED_KEY, JSON.stringify([...missed].slice(0, 200))); else primary?.removeItem(MISSED_KEY); } catch { /* ignore */ } };
  const tried = new Set(); // 这次打开已经补写失败过的键：不再反复试（免得每次读写都卡一下）
  const backfill = (kv) => {
    if (!missed.size || !kv) return;
    let changed = false;
    for (const k of [...missed]) {
      if (tried.has(k)) continue;
      let v = null;
      try { v = primary?.getItem(k) ?? null; } catch { v = null; }
      try {
        // 只有明确的删除记号才去删容器那份；网页存储里没有（比如当时写不进去）就别动容器，那里可能是唯一一份好进度
        if (v === TOMBSTONE) { if (typeof kv.removeStorageSync === 'function') kv.removeStorageSync(k); else kv.setStorageSync(k, ''); }
        else if (v != null) kv.setStorageSync(k, v);
        missed.delete(k);
        changed = true;
      } catch { tried.add(k); }
    }
    if (changed) saveMissed();
  };
  const flush = () => {
    timer = null;
    const kv = getKv();
    if (!kv) { pending.clear(); return; }
    for (const [k, v] of pending) {
      try {
        kv.setStorageSync(k, v);
      } catch { /* 容器存储写失败不影响网页存档 */ }
    }
    pending.clear();
  };
  const schedule = () => {
    if (timer) return;
    if (flushDelayMs <= 0) { flush(); return; }
    timer = setTimeout(flush, flushDelayMs);
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    // 切后台/关闭前立刻把镜像写完
    window.addEventListener('pagehide', () => { if (pending.size) flush(); });
    document?.addEventListener?.('visibilitychange', () => { if (document.hidden && pending.size) flush(); });
  }
  // v10.0.13 网页存储写满、容器存储又还没准备好时，下载下来的存档先放内存里（照常进游戏，服务器那份为准，切后台马上传）
  const overlay = new Map();
  return {
    get __ephemeral() { return (Boolean(primary?.__ephemeral) && !getKv()) || overlay.size > 0; },
    /** 写不进手机也不报错：先放内存里。只用于「用服务器存档替换本机」这类服务器上本来就有一份的写入。 */
    setItemSoft(k, v) {
      try { this.setItem(k, v); overlay.delete(String(k)); } catch { overlay.set(String(k), String(v)); }
    },
    getItem(k) {
      if (overlay.has(String(k))) return overlay.get(String(k));
      const kv0 = getKv();
      if (kv0 && missed.size) backfill(kv0);
      let v = null;
      try { v = primary ? primary.getItem(k) : null; } catch { v = null; }
      const key = String(k);
      if (v === TOMBSTONE) {
        // 删过：容器准备好了就把容器那份也删掉，然后去掉记号
        const kv = getKv();
        if (kv) {
          try { if (typeof kv.removeStorageSync === 'function') kv.removeStorageSync(key); else kv.setStorageSync(key, ''); } catch { /* ignore */ }
          try { primary?.removeItem(k); } catch { /* ignore */ }
        }
        return null;
      }
      if (v != null) return v;
      if (pending.has(key)) return pending.get(key) || null;
      try {
        const kv = getKv();
        const mv = kv ? kv.getStorageSync(key) : null;
        if (typeof mv === 'string' && mv) {
          try { primary?.setItem(k, mv); } catch { /* ignore */ }
          return mv;
        }
      } catch { /* ignore */ }
      return null;
    },
    setItem(k, v) {
      let primaryErr = null;
      try { primary?.setItem(k, v); } catch (e) { primaryErr = e; }
      if (!primaryErr) overlay.delete(String(k));
      const kv = getKv();
      if (kv && missed.size) backfill(kv);
      if (!kv && String(k) !== MISSED_KEY && !missed.has(String(k))) { missed.add(String(k)); saveMissed(); }
      if (kv) {
        // v10.0.8 网页存储写不进（比如快满了）：把网页存储里的旧值删掉，读的时候才会读到容器里的新值，不会回档
        if (primaryErr) { try { primary?.removeItem(k); } catch { /* ignore */ } }
        pending.set(String(k), String(v));
        // 网页存储写不进去时，镜像立即写，保证至少有一份
        if (primaryErr) flush(); else schedule();
      } else if (primaryErr) {
        throw primaryErr;
      }
    },
    removeItem(k) {
      overlay.delete(String(k));
      try { primary?.removeItem(k); } catch { /* ignore */ }
      // 删除立即写穿（不延后），避免删掉的档在下次启动时又从镜像里「复活」
      const key = String(k);
      pending.delete(key);
      const kv = getKv();
      if (!kv) {
        // 容器还没准备好：记个删除记号，等容器好了再删容器那份（不然换号后上个账号的东西会复活）
        try { primary?.setItem(k, TOMBSTONE); } catch { /* ignore */ }
        if (!missed.has(key)) { missed.add(key); saveMissed(); }
        return;
      }
      try {
        if (typeof kv.removeStorageSync === 'function') kv.removeStorageSync(key);
        else kv.setStorageSync(key, '');
      } catch {
        try { kv.setStorageSync(key, ''); } catch { /* ignore */ }
      }
    },
    flush,
  };
}

function safeStorage() {
  let ls = null;
  try {
    if (typeof localStorage !== 'undefined') {
      const probe = '__wendao_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      ls = localStorage;
    }
  } catch {
    ls = null;
  }
  // v10.0.9 网页存储不能用、TapTap 容器又晚到：先存内存，容器一到就写进容器（以前会一直只存内存，杀进程就丢）
  if (!ls) return createMirroredStorage(createMemoryStorage());
  return createMirroredStorage(ls);
}

export class SaveStore {
  constructor(storage = safeStorage()) {
    if (storage) {
      this.storage = storage;
      // ephemeral 现查（容器晚到时会从「只在内存」变成能存）
    } else {
      this.storage = createMemoryStorage();
      // 只在内存
    }
    this.slots = [0, 1, 2, 3, 4];
    /** v9.14 云存档：本机存档有变动时通知（云端按节奏上传）。 */
    this.onChange = null;
    /** v10.0.6 当前角色（0 ~ ROLE_MAX-1）：save(0) / load(0) / park 都指向它。 */
    this.role = 0;
    try { const r = Number(this.storage.getItem(ROLE_KEY)); if (Number.isInteger(r) && r >= 0 && r < ROLE_MAX) this.role = r; } catch { /* ignore */ }
  }

  /** 切换当前角色。 */
  setRole(r) {
    const n = Math.max(0, Math.min(ROLE_MAX - 1, Math.floor(Number(r) || 0)));
    this.role = n;
    try { this.storage.setItem(ROLE_KEY, String(n)); } catch { /* ignore */ }
    return n;
  }

  /** 按原名读写（不经过「当前角色」换算）。 */
  rawGet(name) { try { return this.storage.getItem(SLOT_KEY(name)); } catch { return null; } }
  rawLoad(name) {
    const raw = this.rawGet(name);
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (!isPlainObject(data) || !isValidCharState(data.state)) return null;
      if ((data.version || data.state.version || 0) < SAVE_VERSION) return null;
      return data;
    } catch { return null; }
  }

  /** 所有角色（给角色列表用）。 */
  roles() {
    return Array.from({ length: ROLE_MAX }, (_, r) => {
      const data = this.rawLoad(roleSlot(r));
      return { role: r, data, info: data ? describe(data.state) : null, savedAt: data?.savedAt || 0, finished: Boolean(data?.state?.flags?.finished), parked: Boolean(this.rawLoad(roleParkSlot(r))) };
    });
  }
  firstEmptyRole() { return this.roles().find((x) => !x.data && !x.parked)?.role ?? -1; }

  /** 删除一个角色（连同它收起的那一世）。 */
  removeRole(r) {
    try { this.storage.removeItem(SLOT_KEY(roleSlot(r))); this.storage.removeItem(SLOT_KEY(roleParkSlot(r))); } catch { /* ignore */ }
    this.changed('remove');
  }

  /**
   * 老版本升级：把手动玉简里「不是同一个人」的存档复制成角色（原玉简不动）。
   * 同一个人看名字 + 出生回合指纹；只填空着的角色位。返回复制了几个。
   */
  /** 老玉简各位置现在的原文（找回老云存档前后对比，看哪些是新并进来的）。 */
  legacyPrints() { const o = {}; for (const k of LEGACY_SLOTS) o[k] = this.rawGet(k); return o; }
  legacyChangedSince(before) { return LEGACY_SLOTS.filter((k) => this.rawGet(k) && this.rawGet(k) !== before?.[k]); }

  /**
   * 老玉简里不同的人物变成角色。only：只转这几个位置（v10.0.8 以后补并 TapTap 老云存档时只转新并进来的，
   * 免得把玩家自己删掉的角色从老玉简里又变回来）。
   */
  migrateLegacySlots(only = null) {
    const finger = (d) => `${d?.state?.char?.name || ''}|${d?.state?.char?.rootId || ''}|${d?.state?.seed ?? d?.state?.char?.seed ?? ''}`;
    const have = new Set(this.roles().filter((x) => x.data).map((x) => finger(x.data)));
    const legacy = LEGACY_SLOTS.filter((k) => !only || only.includes(k)).map((k) => this.rawLoad(k)).filter(Boolean).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    let n = 0;
    for (const d of legacy) {
      const f = finger(d);
      if (have.has(f)) continue;
      const r = this.firstEmptyRole();
      if (r < 0) break;
      try { this.storage.setItem(SLOT_KEY(roleSlot(r)), JSON.stringify(d)); have.add(f); n++; } catch { break; }
    }
    if (n) this.changed('merge');
    return n;
  }

  /** 账号下所有存档位的原名（打包上传用）：角色、角色收起的一世、老玉简。 */
  allSlotNames() {
    const out = [];
    for (let r = 0; r < ROLE_MAX; r++) out.push(roleSlot(r), roleParkSlot(r));
    return [...out, ...LEGACY_SLOTS];
  }

  /** 用服务器上的整份存档替换本机（服务器为准）。 */
  replaceWithBundle(bundle) {
    if (!this.storage || !isPlainObject(bundle) || bundle.kind !== 'wendao-cloud') throw new Error('存档格式不对');
    for (const k of this.allSlotNames()) { try { this.storage.removeItem(SLOT_KEY(k)); } catch { /* ignore */ } }
    // v10.0.8 服务器那份没有跨世进度（新账号）：本机的也要删掉，不能把上一个账号的轮回点、天赋带过去
    // v10.0.13 手机存储写满时不能让登录失败（服务器上本来就有这份）：写不进就先放内存里
    const put = (k, v) => (typeof this.storage.setItemSoft === 'function' ? this.storage.setItemSoft(k, v) : this.storage.setItem(k, v));
    if (isPlainObject(bundle.meta)) put(META_KEY, JSON.stringify(bundle.meta));
    else { try { this.storage.removeItem(META_KEY); } catch { /* ignore */ } }
    try { this.storage.removeItem(CREATE_DRAFT_KEY); } catch { /* ignore */ }
    for (const [k, v] of Object.entries(bundle.slots || {})) {
      if (!this.allSlotNames().includes(String(k)) || !isPlainObject(v)) continue;
      put(SLOT_KEY(k), JSON.stringify(v));
    }
    // 当前选的角色在新存档里没有了（换号、角色被别的手机删了）：回到第一个
    if (!isPlainObject(bundle.slots?.[roleSlot(this.role)])) { this.role = 0; try { this.storage.removeItem(ROLE_KEY); } catch { /* ignore */ } }
  }

  /**
   * v10.0.14 换号存底并回（本机是存底的前身：服务器没变、下载后没动过）：角色位整份换成存底的，跨世进度两边取大。
   */
  adoptOrphan(bundle) {
    if (!isPlainObject(bundle)) return { changed: false, n: 0, left: 0 };
    // 存底是新的、本机是它的前身：以存底为主（遗泽这类不取大的字段用存底的），能取大的两边取大
    const meta = isPlainObject(bundle.meta) ? mergeMeta(bundle.meta, this.meta() || {}) : (this.meta() || null);
    this.replaceWithBundle({ ...bundle, kind: 'wendao-cloud', meta });
    return { changed: true, n: Object.keys(bundle.slots || {}).length, left: 0 };
  }

  /**
   * v10.0.14 换号存底并回（两边都可能有新进度）：一段都不丢。
   * 跨世进度取大；存底里每个位置：本机已有一模一样的跳过，本机那个位置空着就原样放回，
   * 本机那个位置是别的内容就放进空角色位（宁可多一个同名角色让玩家自己删，也不丢进度）；没空位的记 left，留着存底以后再放。
   */
  absorbKeepBoth(bundle) {
    if (!isPlainObject(bundle)) return { changed: false, n: 0, left: 0, leftKeys: [] };
    let changed = false;
    const leftKeys = [];
    if (isPlainObject(bundle.meta)) {
      const cur = this.meta() || {};
      const merged = mergeMeta(cur, bundle.meta);
      // 按内容比（字段顺序不同不算变），没变就不写、不打扰玩家
      if (stableJson(merged) !== stableJson(mergeMeta(cur, {}))) { this.storage.setItem(META_KEY, JSON.stringify(merged)); changed = true; }
    }
    const names = this.allSlotNames();
    const have = new Set(names.map((k) => this.rawGet(k)).filter(Boolean));
    let n = 0;
    let left = 0;
    for (const k of names) {
      const d = bundle.slots?.[k];
      if (!isPlainObject(d)) continue;
      const raw = JSON.stringify(d);
      if (have.has(raw)) continue;
      try {
        // 收着的一世（park / park.rN）只有同一角色位本机也空着才原样放回，否则会挂到本机别的人物名下
        const park = k === 'park' || k.startsWith('park.');
        const owner = park ? (k === 'park' ? '0' : k.slice(5)) : null;
        if (!this.rawGet(k) && (!park || !this.rawGet(owner))) { this.storage.setItem(SLOT_KEY(k), raw); have.add(raw); n++; continue; }
        // 老玉简（早已转成角色、界面不显示）、临时的「今日一世」不另占角色位
        if (LEGACY_SLOTS.includes(k) || !isValidCharState(d.state) || d.state.flags?.dailyLife) continue;
        const r = this.firstEmptyRole();
        if (r < 0) { left++; leftKeys.push(k); continue; }
        this.storage.setItem(SLOT_KEY(roleSlot(r)), raw); have.add(raw); n++;
      } catch { left++; leftKeys.push(k); }
    }
    if (n) changed = true;
    if (changed) this.changed('merge');
    return { changed, n, left, leftKeys };
  }

  changed(kind) {
    try { this.onChange?.(kind); } catch { /* 通知失败不影响存档 */ }
  }

  get ephemeral() { return Boolean(this.storage?.__ephemeral); }
  available() { return Boolean(this.storage) && !this.ephemeral; }

  /**
   * v10.0.9 这台手机从没跟服务器同步过（老版本升上来），服务器上已经有别的手机传的进度：下载之后把本机老进度并进来。
   * 跨世进度两边取大；本机的人物（自动存档、老玉简）不在服务器角色里的，放进空着的角色位。只添不覆盖。
   */
  absorbLocal(local) {
    if (!isPlainObject(local)) return 0;
    if (isPlainObject(local.meta)) this.storage.setItem(META_KEY, JSON.stringify(mergeMeta(this.meta() || {}, local.meta)));
    const finger = (d) => `${d?.state?.char?.name || ''}|${d?.state?.char?.rootId || ''}|${d?.state?.seed ?? d?.state?.char?.seed ?? ''}`;
    const have = new Set(this.roles().filter((x) => x.data).map((x) => finger(x.data)));
    // 自动存档、收起的那一世、老玉简；正在玩的「今日一世」是临时的，不变成角色
    // v10.0.14 复审：四个角色位（slot.0 / r1~r3）和各自收起的一世都要看，以前只看第一个角色，其余角色会丢
    const persons = this.allSlotNames().map((k) => local.slots?.[k]).filter((d) => isPlainObject(d) && isValidCharState(d.state) && !d.state.flags?.dailyLife).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    let n = 0;
    let left = 0; // 角色位满了放不下的人数（调用方据此决定要不要留着原件）
    for (const d of persons) {
      const f = finger(d);
      if (have.has(f)) continue;
      const r = this.firstEmptyRole();
      if (r < 0) { left++; continue; }
      try { this.storage.setItem(SLOT_KEY(roleSlot(r)), JSON.stringify(d)); have.add(f); n++; } catch { left++; }
    }
    this.absorbLeft = left;
    this.changed('merge');
    return n;
  }

  /** 0 = 当前角色这一世；'park' = 当前角色收起的那一世；其他按原名。 */
  key(slot) {
    if (slot === 0) return SLOT_KEY(roleSlot(this.role));
    if (slot === 'park') return SLOT_KEY(roleParkSlot(this.role));
    return SLOT_KEY(slot);
  }

  save(slot, game) {
    if (!this.storage || !game?.state) return false;
    try {
      const mergedMeta = mergeMeta(game.state.meta, this.meta());
      game.state.meta = mergedMeta;
      game.meta = mergedMeta;
      // 先落盘小体积跨世进度，确保配额吃紧时绝不丢失轮回积分与手札
      this.storage.setItem(META_KEY, JSON.stringify(mergedMeta));
      const payload = {
        version: SAVE_VERSION,
        savedAt: Date.now(),
        state: game.serialize(),
        meta: mergedMeta,
      };
      try {
        this.storage.setItem(this.key(slot), JSON.stringify(payload));
      } catch (slotErr) {
        const isQuota = slotErr?.name === 'QuotaExceededError'
          || slotErr?.name === 'NS_ERROR_DOM_QUOTA_REACHED'
          || slotErr?.code === 22
          || slotErr?.code === 1014
          || /quota/i.test(String(slotErr?.message || ''));
        if (isQuota && Array.isArray(payload.state?.log)) {
          payload.state.log = payload.state.log.slice(-80);
          if (Array.isArray(game.state?.log) && game.state.log.length > 80) {
            game.state.log = game.state.log.slice(-80);
          }
          this.storage.setItem(this.key(slot), JSON.stringify(payload));
        } else {
          throw slotErr;
        }
      }
      this.changed(slot === 0 ? 'auto' : 'manual');
      return true;
    } catch {
      return false;
    }
  }

  load(slot) {
    if (!this.storage) return null;
    let raw = null;
    try { raw = this.storage.getItem(this.key(slot)); } catch { return null; }
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (!isPlainObject(data) || !isValidCharState(data.state)) return null;
      // v8：旧世界（九州）的进行中存档不能载入新世界；跨世进度（meta）另存，不受影响
      if ((data.version || data.state.version || 0) < SAVE_VERSION) return null;
      return data;
    } catch {
      return null;
    }
  }

  /** v9.13 今日一世：把自动存档里没走完的那一世先收起来（只收一份），走完今日一世再接回。 */
  park() {
    if (!this.storage) return false;
    try {
      const raw = this.storage.getItem(this.key(0));
      if (!raw) return false;
      this.storage.setItem(this.key('park'), raw);
      this.storage.removeItem(this.key(0));
      this.changed('park');
      return true;
    } catch { return false; }
  }

  parked() { return this.load('park'); }

  /** 把收起来的那一世放回自动存档（覆盖自动存档），并把「最后在线」记到现在，免得把玩今日一世的时间算成离线。 */
  unpark(now = Date.now()) {
    if (!this.storage) return false;
    try {
      const data = this.load('park');
      if (!data) { this.storage.removeItem(this.key('park')); return false; }
      if (data.state) data.state.lastSeenAt = now;
      this.storage.setItem(this.key(0), JSON.stringify(data));
      this.storage.removeItem(this.key('park'));
      this.changed('park');
      return true;
    } catch { return false; }
  }

  remove(slot) {
    if (!this.storage) return;
    try { this.storage.removeItem(this.key(slot)); } catch { /* ignore */ }
    this.changed('remove');
  }

  /** v9.14 读不出来的存档先挪到隔离位（不删），以后修好了还能找回。 */
  quarantine(slot) {
    if (!this.storage) return false;
    try {
      const raw = this.storage.getItem(this.key(slot));
      if (raw) this.storage.setItem(this.key(`broken.${slot}`), raw);
      this.storage.removeItem(this.key(slot));
      return true;
    } catch { return false; }
  }

  /** v9.14 云存档：本机全部进度打成一个包（跨世进度 + 自动存档 + 四个手动玉简 + 收着的那一世）。 */
  exportBundle(now = Date.now()) {
    const slots = {};
    for (const name of this.allSlotNames()) {
      const data = this.rawLoad(name);
      if (data) slots[name] = data;
    }
    return { kind: 'wendao-cloud', v: 2, savedAt: now, meta: this.meta() || null, slots };
  }

  /** 进度摘要：用来比较本机和云端谁的进度多（不用下载整份存档）。 */
  summary(bundle = null) {
    const meta = bundle ? bundle.meta : this.meta();
    const slots = bundle ? Object.keys(bundle.slots || {}).filter((k) => !String(k).startsWith('park')) : this.allSlotNames().filter((k) => !k.startsWith('park') && this.rawLoad(k));
    const m = isPlainObject(meta) ? meta : {};
    const karma = Math.max(Number(m.karmaEarned) || 0, (Number(m.karmaPoints) || 0) + spentTotalKarma(m));
    // 每个位置的存档时间（秒）：云端有本机没有的位置、或云端那份更新时，算「云端进度更多」
    const s = {};
    for (const k of slots) {
      const d = bundle ? bundle.slots[k] : this.rawLoad(k);
      s[String(k)] = Math.floor((Number(d?.savedAt) || 0) / 1000);
    }
    // v10 仙身累计道行：只在仙界修行时也能看出云端进度更多
    const xd = Math.round(Number(m.xian?.dxTotal) || 0);
    return { runs: Number(m.runs) || 0, karma: Math.round(karma), cycle: Number(m.cycle) || (meta ? 1 : 0), n: slots.length, s, ...(xd ? { xd } : {}) };
  }

  /**
   * 把云端的包合并进本机：跨世进度两边取多（mergeMeta），本机空着的位置直接用云端的；
   * 两边都有的位置交给 decide(slot, local, cloud) 决定（返回 'cloud' 才换成云端的），默认留本机。
   */
  async mergeBundle(bundle, decide = null) {
    if (!this.storage || !isPlainObject(bundle) || bundle.kind !== 'wendao-cloud') throw new Error('云端存档格式不对');
    const result = { filled: [], replaced: [], kept: [] };
    const cloudMeta = isPlainObject(bundle.meta) ? bundle.meta : null;
    if (cloudMeta) {
      const merged = mergeMeta(this.meta() || {}, cloudMeta);
      this.storage.setItem(META_KEY, JSON.stringify(merged));
    }
    for (const slot of this.allSlotNames()) {
      const cloud = bundle.slots?.[slot];
      if (!isPlainObject(cloud) || !isValidCharState(cloud.state)) continue;
      if ((cloud.version || cloud.state.version || 0) < SAVE_VERSION) continue;
      const local = this.rawLoad(slot);
      if (!local) {
        this.storage.setItem(SLOT_KEY(slot), JSON.stringify(cloud));
        result.filled.push(slot);
        continue;
      }
      if ((local.savedAt || 0) === (cloud.savedAt || 0)) { result.kept.push(slot); continue; }
      const pick = decide ? await decide(slot, local, cloud) : 'local';
      if (pick === 'cloud') {
        this.storage.setItem(SLOT_KEY(slot), JSON.stringify(cloud));
        result.replaced.push(slot);
      } else {
        result.kept.push(slot);
      }
    }
    this.changed('merge');
    return result;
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
    try {
      const parsed = JSON.parse(this.storage.getItem(META_KEY) || 'null');
      return isPlainObject(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  saveMeta(meta) {
    if (!this.storage || !isPlainObject(meta)) return false;
    try {
      this.storage.setItem(META_KEY, JSON.stringify(meta));
      this.changed('meta');
      return true;
    } catch {
      return false;
    }
  }

  loadCreateDraft() {
    if (!this.storage) return null;
    try {
      const parsed = JSON.parse(this.storage.getItem(CREATE_DRAFT_KEY) || 'null');
      return isPlainObject(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  saveCreateDraft(draft) {
    if (!this.storage || !isPlainObject(draft)) return false;
    try {
      this.storage.setItem(CREATE_DRAFT_KEY, JSON.stringify(draft));
      return true;
    } catch {
      return false;
    }
  }

  clearCreateDraft() {
    if (!this.storage) return;
    try { this.storage.removeItem(CREATE_DRAFT_KEY); } catch { /* ignore */ }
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
    if (!isPlainObject(data) || !isPlainObject(data?.state?.char)) throw new Error('存档格式不对');
    if ((data.version || data.state.version || 0) < SAVE_VERSION) throw new Error('旧世界存档无法载入当前版本');
    if (!isValidCharState(data.state)) throw new Error('存档数据不完整或已损坏');
    return data;
  }
}

/** 存档的一行摘要（名字、境界、年龄等），云存档冲突时给玩家看。 */
export function describeSave(data) { return data?.state ? describe(data.state) : null; }

function describe(state) {
  const c = state.char || {};
  const realmStr = state.tribulation
    ? `${realmLabel({ realm: Math.max(0, (c.realm || 0) - 1), layer: 0 })}·渡劫中`
    : realmLabel({ realm: c.realm || 0, layer: c.layer || 0 });
  return {
    name: c.name || '无名',
    realm: realmStr,
    age: Math.floor((c.age || 192) / 12),
    turn: state.turn || 0,
    location: c.location || '人间',
    sectId: c.sectId || null,
    playerSectName: c.playerSectName || null,
    rootId: c.rootId || null,
    cycle: state.meta?.cycle || 1,
  };
}
