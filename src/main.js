import { track, flush as flushEvents } from './engine/telemetry.js';
import { Game } from './engine/game.js';
import { SaveStore, mergeMeta, describeSave, ROLE_MAX } from './engine/save.js';
import { createCloudSync } from './engine/cloud.js';
import { createServerSync, diagnose, gameVersion } from './engine/serverSave.js';
import { switchRoute } from './engine/apiRoute.js';
import { breadcrumb, sendFeedback, installErrorReporting } from './engine/report.js';
import { createXianPanel } from './ui/xianPanel.js';
import {
  recomputeDerived, maxTechSlots, activeTechniques,
  techAlignmentConflict, lifespanAlert, titleBonuses, monthlyExp,
  currentWorldEra, activeDaoGoal, lingqiWord, perceivedRealmLabel,
  CAVE_LINGQI_BONUS, qualityMultiplier, gfStatusText, gfCurrentPerk, equippedGearBonuses,
} from './engine/state.js';
import { eraName, eraNoOfYear, eraYearOf } from './engine/eras.js';
import { getAllFriendDefs, liveNpcSnapshot } from './engine/friends.js';
import { AURA_STANCES } from './engine/faceSlap.js';
import { ROOTS, ROOT_BY_ID, GRADE_ORDER, ROOT_WEIGHT_TOTAL } from './data/roots.js';
import { ORIGINS } from './data/origins.js';
import {
  REALMS, realmLabel, LAW_BY_ID, LAW_STAGES, DAO_BASE_QUALITIES, GOLDEN_CORE_QUALITIES,
  REALM_QUALITY_LABELS, getRealmQualityDef,
} from './data/realms.js';
import { SECTS, SECT_BY_ID, SECT_RANKS, sectRankName } from './data/sects.js';
import { REGIONS, REGION_BY_ID } from './data/regions.js';
import { ALL_TECHNIQUES } from './data/techniques.js';
import { NPCS } from './data/npcs.js';
import { ACHIEVEMENTS } from './data/achievements.js';
import { ENDINGS } from './data/endings.js';
import { ITEM_BY_ID } from './data/items.js';
import { itemUsageText, itemUsageShort, gearSlotOf } from './engine/itemUsage.js';
import { TALENTS } from './data/talents.js';
import {
  migrateMeta, originUnlocked, goldenFingerUnlocked, ORIGIN_UNLOCKS, GF_UNLOCKS, maxSelectableJieshu, jieshuMods, JIESHU_DESC,
  buyDaoGuo, daoGuoLevel, daoGuoCost, daoGuoEffective, DAOGUO_MAX, JIESHU_CLEAR_REALM,
  talentLevel, talentCost, talentScale, talentTotalCost, buyTalentLevel, TALENT_MAX_LEVEL,
  META_UPGRADES, META_UPGRADE_BY_ID, metaUpgradeLevel, metaUpgradeCost, buyMetaUpgrade,
  metaUpgradeNeed, rootMasteryCount, rootMastered, ROOT_ALTAR_NEED, canDesignateRoot, payRootDesignation, rootTier, ROOT_TIERS,
  ROOT_DESIGNATE_COST, ROOT_DESIGNATE_PENALTY, ROOT_MASTERY_REALM,
  buyOriginUnlock, buyGFUnlock, freeAttrPointsOf, FREE_ATTR_SINGLE_CAP,
  rerollChargesOf, rootLuckMultOf, availableOrigins, availableGoldenFingers, adKarmaBonus,
} from './engine/meta.js';
import { GOLDEN_FINGERS, GOLDEN_FINGER_BY_ID, PET_BY_ID } from './data/golden_fingers.js';
import { SpiritCanvas, SoundFX, triggerScreenFx } from './ui/fx.js';
import { handbookEntries, worldYear, DOMAIN_NAMES } from './engine/history.js';
import { PixelStage, sceneThemeFor, renderPixelPortrait, PIXEL_ICONS } from './ui/pixelScene.js';
import { initTapTapHost } from './ui/taptapHost.js';
import { artOffset, LOBBY_BIAS, drawHallArt, drawRoleNiche } from './ui/keyArt.js';
import {
  isAdAvailable, watchRewardedAd, registerAdSimulator, preloadRewardedAd,
  AD_REROLL_MAX_PER_CREATE, AD_DAILY_KARMA_LIMIT, AD_DAILY_KARMA_AMOUNT,
  dailyAdBonusRemaining, claimDailyAdKarma, todayKey,
} from './engine/ads.js';
import { checkinStatus, claimCheckin, claimCheckinAdBonus, CHECKIN_REWARDS, dailyLifeSpec, dailyLifeBest, dailyUnit } from './engine/daily.js';

function trimNumZero(str) {
  return str.replace(/(\.\d*?[1-9])0+$/, '$1').replace(/\.0+$/, '');
}

function formatNum(n) {
  if (!Number.isFinite(n)) return '∞';
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${trimNumZero((n / 1e12).toFixed(abs >= 1e14 ? 1 : 2))}万亿`;
  if (abs >= 1e8) return `${trimNumZero((n / 1e8).toFixed(abs >= 1e10 ? 1 : 2))}亿`;
  if (abs >= 1e4) return `${trimNumZero((n / 1e4).toFixed(abs >= 1e6 ? 0 : 1))}万`;
  return String(Math.round(n));
}

function formatHudNum(n) {
  if (!Number.isFinite(n)) return '∞';
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${trimNumZero((n / 1e12).toFixed(abs >= 1e13 ? 0 : 1))}万亿`;
  if (abs >= 1e8) return `${trimNumZero((n / 1e8).toFixed(abs >= 1e10 ? 0 : 1))}亿`;
  if (abs >= 1e4) return `${trimNumZero((n / 1e4).toFixed(abs >= 1e5 ? 0 : 1))}万`;
  return String(Math.round(n));
}

const $ = (id) => document.getElementById(id);
const store = new SaveStore();
// TapTap 云存档：v10.0.8 起只读（只用来找回 10.0.3 以前的老进度），新版本从不往里写，老存档永远不会被盖掉
const cloud = createCloudSync({ store, readOnly: true });
// v10.0.6 账号存档（照网游做法）：必须登录 TapTap 账号、联网才能玩；进度以自家服务器为准；TapTap 云存档只在后台多备一份
let lastPhase = null;
// v10.0.19 登录页「上传问题」用到的状态（放在最前面：登录状态一变就会用到）
const PENDING_REPORT_KEY = 'wendao.v3.pendingReport';
let loginErrSeen = false;
let reportBusy = false;
const server = createServerSync({ store, onReportQueue: (k, n, d, t) => track(k, n, d, null, t), onStatus: () => { updateAccountUi(); const p = server.status().phase; if (p !== lastPhase) { lastPhase = p; if (p === 'ready') { flushEvents(); flushPendingReport(); setTimeout(askReplaced, 0); if (!lobby.entered && server.status().synced) { seedTitleMeta(); xianPanel.ensure(); } } } }, onMigrate: (kind) => migrateOldProgress(kind), onReplaced: () => onSaveReplaced(), onAccountSwitched: () => onAccountSwitched(), onAccountSwitchFailed: () => onAccountSwitchFailed() });
store.onChange = (kind) => { server.markDirty(kind !== 'auto'); };
const game = new Game({ meta: store.meta() || {} });
// v10 仙界篇
const xianPanel = createXianPanel({
  $: (id) => document.getElementById(id),
  readMeta: () => readCurrentMeta(),
  commitMeta: (m) => commitMeta(m),
  toast: (t, k) => toast(t, k),
  sfx: { play: (n) => sfx.play(n) },
  escapeHtml: (v) => escapeHtml(v),
  getRunState: () => game.state,
  getAutoChar: () => store.load(0)?.state?.char || null,
});
const fxCanvas = new SpiritCanvas($('fx-canvas'));
const sfx = new SoundFX();
const pixelStage = new PixelStage($('title-pixel-canvas'), $('scene-pixel-canvas'));

const ALLOC_ATTR_KEYS = ['悟性', '根骨', '神识', '道心', '气运', '魅力'];
const BASE_ATTRS = { 悟性: 10, 根骨: 10, 神识: 10, 道心: 10, 气运: 5, 魅力: 5 };

function readPreferredGender() {
  try {
    const g = localStorage.getItem('wendao_pref_gender');
    if (g === '男' || g === '女') return g;
  } catch { /* ignore */ }
  return '男';
}

function savePreferredGender(g) {
  if (g !== '男' && g !== '女') return;
  try { localStorage.setItem('wendao_pref_gender', g); } catch { /* ignore */ }
}

const GENDER_TRAIT_TEXT = {
  男: '男修：阳刚雷火金系吐纳+10%、重击破罡+8%',
  女: '女修：太阴水冰木系吐纳+10%、抗心魔与丹星感悟+12%',
};

function syncGenderUi() {
  document.querySelectorAll('.seg').forEach((s) => {
    s.classList.toggle('is-active', s.dataset.gender === ui.gender);
  });
  let hintEl = $('gender-trait-hint');
  if (!hintEl) {
    const row = document.querySelector('#create-screen .field-row');
    if (row && row.parentNode) {
      hintEl = document.createElement('p');
      hintEl.id = 'gender-trait-hint';
      hintEl.className = 'hint gender-trait-hint';
      hintEl.style.margin = '4px 0 10px';
      hintEl.style.fontSize = '12px';
      row.insertAdjacentElement('afterend', hintEl);
    }
  }
  if (hintEl) {
    hintEl.textContent = GENDER_TRAIT_TEXT[ui.gender] || GENDER_TRAIT_TEXT['男'];
  }
}

const ui = {
  originId: null,
  goldenFingerId: 'gf_sword_elder',
  gender: readPreferredGender(),
  rolledRoot: null,
  rerollsSpent: 0,
  adRerollsUsed: 0,
  trialOrigins: new Set(),
  trialGF: new Set(),
  adBusy: false,
  allocAttrs: {},
  shopTab: 'unlocks',
  codexTab: 'handbook',
  saveMode: 'save',
  mobileTab: 'story',
  logExpand: false,
  rollTimer: null,
  seenAchIds: null,
  lastSnapshot: null,
  lastStoryKey: '',
  jieshu: 0,
};

function displayCharForHud(state) {
  const c = state?.char;
  if (!c) return c;
  if ((state.flags?.['渡劫失败'] || state.tribulation) && (c.realm || 0) > 0) {
    const prev = c.realm - 1;
    const prevRealm = REALMS[prev];
    const prevLayers = prevRealm?.layers || 1;
    const prevLayer = prevLayers - 1;
    const prevExp = prevRealm && Number.isFinite(prevRealm.exp)
      ? Math.round(prevRealm.exp * Math.pow(prevRealm.growth, prevLayer))
      : c.exp;
    return { ...c, realm: prev, layer: prevLayer, exp: prevExp };
  }
  return c;
}

function readCurrentMeta() {
  const saved = store.meta();
  const base = game.state?.meta
    ? mergeMeta(game.state.meta, saved || {})
    : (saved ? { ...saved } : { ...(game.meta || {}) });
  migrateMeta(base);
  return base;
}

function commitMeta(meta) {
  migrateMeta(meta);
  store.saveMeta(meta);
  game.meta = meta;
  if (game.state) game.state.meta = meta;
  seedTitleMeta();
  renderTalents();
  renderCreateChoices();
  if (!$('shop-overlay').hidden) renderShop();
  if (game.state && !$('game-screen').hidden) renderAll();
}

/* ---------------------------------- 启动 ---------------------------------- */

function boot() {
  initTapTapHost();
  initAdSimulator();
  game.adAvailable = () => isAdAvailable();
  // 按官方做法进游戏就预加载激励视频（容器可能稍晚注入 tap，再补两次）
  if (!preloadRewardedAd()) {
    setTimeout(preloadRewardedAd, 1500);
    setTimeout(preloadRewardedAd, 5000);
  }
  seedTitleMeta();
  initCreate();
  wireTopbar();
  wireMobileNav();
  wireOverlays();
  wireLadderBoard();
  wireDaily();
  xianPanel.wire();
  xianPanel.ensure();
  wireCloudBox();
  wireFeedback();
  wireKeyboard();
  wireDockMore();
  exposeDebug();
  syncPreferenceButtons();

  track('app', 'open', { w: innerWidth, h: innerHeight });
  addEventListener('online', () => server.resume()); // v10.0.14 网络恢复：马上重连
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushEvents();
      sfx.suspend('bg');
      if (game.state) { game.markSeen(Date.now()); store.save(0, game); }
      server.flushSoon();
    } else {
      sfx.resume('bg');
      server.resume(); // v10.0.14 切回前台：还没连上（或掉线了）就马上重连，不用玩家点
      if (!$('title-screen').hidden) seedTitleMeta(); // 跨天回来，首页的每日机缘按钮跟着刷新
      // v9.13 洞府积蓄：从后台回来，按离开的时间记账，回主界领
      if (game.state && !$('game-screen').hidden && !ui.adBusy) {
        const h = game.accrueOffline(Date.now());
        if (h) {
          store.save(0, game);
          const atHub = game.state.scene?.id === 'hub' && !game.state.scene.result;
          if (atHub) renderAll();
          toast(atHub ? '洞府积蓄攒下了，主界第一个按钮就能领' : '洞府积蓄攒下了，回主界就能领', 'gold');
        }
      }
    }
  });
  // 在玩的时候每分钟记一次「最后在线」，被系统直接杀掉也不会多算离线时间
  let titleDay = todayKey();
  setInterval(() => {
    if (game.state && !document.hidden && !$('game-screen').hidden && !ui.adBusy) { game.markSeen(Date.now()); store.save(0, game); }
    // 停在首页跨过零点：每日机缘按钮改成「可领」
    if (todayKey() !== titleDay) { titleDay = todayKey(); if (!$('title-screen').hidden) seedTitleMeta(); }
  }, 60000);
  window.addEventListener('pagehide', () => {
    sfx.suspend('bg');
    if (game.state) { game.markSeen(Date.now()); store.save(0, game); }
    server.flushSoon();
  });
  window.addEventListener('blur', () => {
    sfx.suspend('blur');
  });
  window.addEventListener('pageshow', () => {
    if (!document.hidden) {
      sfx.resume('bg');
      sfx.resume('blur');
    }
  });
  window.addEventListener('focus', () => {
    sfx.resume('blur');
    if (!document.hidden) sfx.resume('bg');
  });
  document.addEventListener('pointerdown', () => {
    if (!document.hidden) sfx.resume('blur');
    // 背景音乐：浏览器要先点一下才放得出声，第一次点屏幕时开始
    if (!document.hidden) sfx.startMusic();
  }, { passive: true });
  window.addEventListener('beforeunload', () => {
    if (game.state) store.save(0, game);
  });
  if (store.ephemeral) {
    toast('当前处于无痕或受限存储模式，刷新后进度不保留，建议及时导出存档备份');
  }
  startCloud();
}

/**
 * v10.0.6 登录（照王者荣耀、原神、明日方舟的做法）：
 * 打开游戏 → TapTap 账号登录、从服务器同步 → 「进入游戏」→ 大厅 → 选择角色。连不上就停在登录页，提示重试。
 * 本地预览（没配服务器地址）跳过登录。
 */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lobby = { entered: false, userBtn: null };
function tapUser() { try { return JSON.parse(localStorage.getItem('wendao.v3.tapUser') || 'null'); } catch { return null; } }
function setTapUser(u) {
  if (!u) return;
  try { localStorage.setItem('wendao.v3.tapUser', JSON.stringify({ nickName: String(u.nickName || '').slice(0, 24), avatarUrl: String(u.avatarUrl || '') })); } catch { /* ignore */ }
  updateAccountUi();
}

function setLobbyMode(entered) {
  lobby.entered = entered;
  const login = !entered && server.enabled();
  $('login-box').hidden = !login;
  $('title-actions').hidden = true;
  if ($('lobby')) $('lobby').hidden = login;
  $('title-screen').classList.toggle('is-login', login);
  $('title-screen').classList.toggle('is-lobby', !login);
  $('title-tools')?.classList.remove('is-open');
  if ($('title-version')) $('title-version').textContent = `版本 ${document.querySelector('meta[name="wendao-version"]')?.content || ''}`;
  updateAccountUi();
}

async function startCloud() {
  if (!server.enabled()) { setLobbyMode(true); return; }
  setLobbyMode(false);
  await doLogin();
}

/** v10.0.19 连不上服务器时给玩家看的话：按自检结果说清楚是手机没网，还是连不上游戏服务器。 */
function netHint(s) {
  const d = s.diag;
  const bad = (v) => v === -1;
  if (d && bad(d.t) && bad(d.a) && (d.b == null || bad(d.b))) return '手机好像没联网，请检查网络后点重试';
  if (d && d.t != null && !bad(d.t)) return s.autoRetry ? '网络正常，但连不上服务器，正在换线路重试' : '网络正常，但连不上服务器，请稍后点重试';
  return `网络连接失败，${s.autoRetry ? '正在自动重连，也可以点重试' : '请检查网络后点重试'}`;
}

/** v10.0.19 登录页「上传问题」：带上自检结果上传；两条线路都传不上去就存在手机里，下次连上自动补传。 */
async function uploadLoginReport() {
  if (reportBusy) return;
  reportBusy = true;
  try {
    const s = server.status();
    let diag = s.diag;
    if (!diag) { toast('正在检查网络……'); try { diag = await diagnose(); } catch { diag = null; } }
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const ctx = { code, phase: s.phase, error: s.error, via: s.via, diag, version: gameVersion(), at: new Date().toISOString() };
    const text = `登录问题报告 ${code}：${s.error || '未连接'}`;
    let r = await sendFeedback(text, { getContext: () => ctx });
    // 只有「连不上」（不是服务器回了错误，比如发得太频繁）才换另一条线路再试
    if (!r.ok && r.reason === '连不上服务器，稍后再试' && switchRoute()) r = await sendFeedback(text, { getContext: () => ctx });
    if (r.ok) { toast(`问题已上传，编号 ${code}`, 'gold'); return; }
    try { localStorage.setItem(PENDING_REPORT_KEY, JSON.stringify({ text, ctx })); } catch { /* 存不了就算了 */ }
    toast(`暂时传不上去，已存在手机里，连上后会自动补传。编号 ${code}，也可以截图发给我们`);
  } finally { reportBusy = false; }
}
/** 上次没传上去的问题报告：连上后补传。 */
function flushPendingReport() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PENDING_REPORT_KEY) || 'null'); } catch { p = null; }
  if (!p?.text) return;
  sendFeedback(p.text, { getContext: () => ({ ...(p.ctx || {}), late: 1 }) }).then((r) => { if (r.ok) { try { localStorage.removeItem(PENDING_REPORT_KEY); } catch { /* ignore */ } } }).catch(() => {});
}

async function doLogin() {
  $('btn-enter').disabled = true;
  $('btn-login-retry').hidden = true;
  if ($('btn-login-fix')) $('btn-login-fix').hidden = true;
  // 万一卡住（12 秒还没好）：露出「修复登录」，玩家不会无路可走
  const stuck = setTimeout(() => { if (server.status().phase !== 'ready' && $('btn-login-fix')) $('btn-login-fix').hidden = false; }, 12000);
  let s = await server.connect();
  // 容器可能稍晚注入 tap：没拿到就等一会儿再试一次
  if (s.phase === 'notap' && !(globalThis.tap || globalThis.TapTapH5)) { await wait(1500); s = await server.connect(); }
  if (s.phase === 'ready') {
    seedTitleMeta();
    xianPanel.ensure();
    $('btn-enter').disabled = false;
    // 头像昵称：要先在 TapTap 后台开通小游戏隐私接口权限，开通前 TapTap 返回 1027，这里先不取
  } else {
    $('btn-login-retry').hidden = false;
    if ($('btn-login-fix')) $('btn-login-fix').hidden = false;
  }
  clearTimeout(stuck);
  if (s.phase === 'ready' && $('btn-login-fix')) $('btn-login-fix').hidden = true;
  updateAccountUi();
}

/**
 * 老玩家第一次升级：TapTap 云存档里的老进度并进来，再把老玉简里不同的人物变成角色。
 * v10.0.8：读不到 / 读失败就抛错（serverSave 会记成「没并完」，以后每次打开再试，直到成功）；TapTap 云端只读不写，老存档不会被盖掉。
 */
async function migrateOldProgress(kind) {
  const first = kind !== 'retry';
  let err = null;
  let changed = [];
  // 第一次升级：本机老玉简先马上变成角色（大厅立刻能看到），TapTap 云端那部分读到了再补
  if (first) { store.migrateLegacySlots(); if (!game.state) game.meta = store.meta() || game.meta || {}; seedTitleMeta(); }
  try {
    let c = await cloud.init();
    if (c.phase === 'off') { await wait(500); c = await cloud.init(); }
    if (c.phase === 'off' || c.phase === 'error') throw new Error('TapTap 云存档暂时读不到');
    if (c.phase === 'ahead') {
      const before = store.legacyPrints();
      await cloud.restore(async (slot, local, remote) => ((Number(remote?.savedAt) || 0) > (Number(local?.savedAt) || 0) ? 'cloud' : 'local'));
      changed = store.legacyChangedSince(before);
    }
  } catch (e) { err = e; }
  // 本机老玉简开头已经转过了；这里只转新从云端并进来的（不把玩家这几秒里删掉的角色变回来）
  if (changed.length) store.migrateLegacySlots(changed);
  if (!game.state) game.meta = store.meta() || game.meta || {};
  seedTitleMeta();
  if (err) throw err;
}

/** 本机进度被服务器那份替换了（别的手机存过、换了账号）：内存里的旧进度全部作废，回到大厅重新显示。 */
function onSaveReplaced() {
  const inLife = Boolean(game.state) && !$('game-screen').hidden;
  game.state = null;
  game.meta = store.meta() || {};
  lobby.pick = null;
  if ($('roles-overlay')) $('roles-overlay').hidden = true;
  if ($('xian-overlay')) $('xian-overlay').hidden = true; // 仙界面板里显示的是旧进度：关掉
  // 开着的确认框（删除角色、今日一世……）是针对旧进度的：按「取消」关掉
  try { document.getElementById('confirm-overlay')?.__done?.(false); } catch { /* ignore */ }
  if (inLife || !$('create-screen').hidden) { showScreen('title'); toast('存档已按服务器上最新的同步，回到大厅', 'gold'); }
  seedTitleMeta();
  setTimeout(askReplaced, 0);
}

/** v10.0.20 一份存档的简短描述：最近玩的那个角色的名字、境界、年龄，和最后游玩时间。 */
function describeBundle(bundle) {
  const slots = Object.values(bundle?.slots || {}).filter((d) => d && d.state);
  const d = slots.sort((x, y) => (Number(y.savedAt) || 0) - (Number(x.savedAt) || 0))[0];
  const c = d?.state?.char;
  const at = Number(d?.savedAt) || Number(bundle?.savedAt) || 0;
  const when = new Date(at || Date.now());
  const t = `${when.getMonth() + 1}月${when.getDate()}日 ${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}`;
  const runs = Number(bundle?.meta?.runs) || 0;
  const head = runs ? `已轮回 ${runs} 世` : '';
  if (!c) return `${head ? `${head}，` : ''}最后游玩 ${t}`;
  let realm = '';
  try { realm = realmLabel(c); } catch { realm = ''; }
  return `${c.name || '无名'}${realm ? `，${realm}` : ''}${Number.isFinite(Number(c.age)) ? `，${Math.floor(Number(c.age))} 岁` : ''}${head ? `，${head}` : ''}（最后游玩 ${t}）`;
}
let askingReplaced = false;
/**
 * v10.0.20 本机还没传上去、并且确实比服务器多的进度，被服务器那份替换了（别的手机存过、回包丢了）：已经存底，问玩家要不要换回。
 * 只在已连上、不在一世中途时问；两边都写清楚；醒目的按钮是「用服务器上的」，选换回还要再确认一次。
 * 框被自动关掉、点了框外，都不算回答，下次连上再问；玩家明确选了才不再问。
 */
async function askReplaced() {
  if (askingReplaced || server.status().phase !== 'ready') return;
  if (game.state && !$('game-screen').hidden) return; // 正在玩一世：不打断，下次连上再问
  if (!$('create-screen').hidden) return; // 正在创建角色：不打断
  // 有别的弹层开着（确认框、看广告、抽签等）：不叠上去，下次连上再问
  if ([...document.querySelectorAll('.overlay')].some((el) => !el.hidden && el.offsetParent !== null)) return;
  const rec = server.pendingReplaced?.();
  if (!rec) return;
  askingReplaced = true;
  try {
    let cur = null;
    try { cur = store.exportBundle(Date.now()); } catch { cur = null; }
    const v = await confirmInGame(`这台手机上有一段还没上传的进度，和服务器上的不一样（可能你在别的手机上也玩过）。现在用的是服务器上的。\n\n服务器上的（现在用的）：${describeBundle(cur)}\n\n手机上的（已备份）：${describeBundle(rec.bundle)}\n\n要换回手机上的吗？`, '换回手机上的', '用服务器上的', { tri: true, primaryCancel: true });
    if (v === null) return; // 自动关掉或点了框外：不算回答
    if (v === 'cancel') { server.answerReplaced?.(rec.id); toast('已用服务器上的进度，手机上那份已备份', 'gold'); return; }
    const sure = await confirmInGame('确定换回手机上的进度吗？服务器上现在这份会被替换（也会留备份）。', '确定换回', '再想想', { tri: true, primaryCancel: true });
    if (sure !== 'ok') return;
    const r = await server.restoreReplaced(rec.id);
    if (r.ok) toast(r.uploaded ? '已换回手机上的进度，并上传到服务器' : '已换回手机上的进度，会自动上传到服务器', 'gold');
    else if (r.again) { toast(`暂时没换回：${r.reason}，稍后会再问你`, 'warn'); setTimeout(askReplaced, 1500); }
    else toast(`没换回：${r.reason || '请稍后再试'}`, 'warn');
  } finally { askingReplaced = false; }
}
/** 后台核对发现手机上换了 TapTap 账号：已经在本页切到新账号的进度。 */
function onAccountSwitched() {
  try { localStorage.removeItem('wendao.v3.tapUser'); } catch { /* ignore */ }
  onSaveReplaced();
  toast('TapTap 账号已切换，已换成这个账号的进度', 'gold');
  updateAccountUi();
}
/** 后台核对发现换了账号，但新账号的进度没取下来：回登录页，让玩家重新连接（这时本机进度已经不能当上一个账号的用了）。 */
function onAccountSwitchFailed() {
  onSaveReplaced();
  try { localStorage.removeItem('wendao.v3.tapUser'); } catch { /* ignore */ }
  setLobbyMode(false);
  showScreen('title');
  toast('TapTap 账号已切换，但新账号的进度没取下来，请点「重新连接」', 'warn');
  updateAccountUi();
}
/** 开始一世之前：快速进入的老玩家等账号核对完（通常早就完了；最多等 5 秒）。核对中切了账号、正在切换或切换失败都不接着开局。 */
async function accountReady() {
  if (!server.enabled()) return true;
  const s = server.status();
  if (s.verified && s.phase === 'ready') return true;
  if (!s.verified) toast('正在核对 TapTap 账号…');
  const blocked = await server.whenVerified(5000);
  const p = server.status().phase;
  if (blocked && (p === 'connecting' || p === 'error')) toast('正在重新连接服务器，请稍候再试');
  return !blocked;
}

/** 「进入游戏」做成 TapTap 的授权按钮：第一次点会弹 TapTap 授权（头像、昵称），同意或拒绝都进游戏。 */
async function prepareUserInfoButton() {
  const tap = globalThis.tap || globalThis.TapTapH5;
  if (!tap || typeof tap.getSetting !== 'function') return;
  const auth = await new Promise((r) => { try { tap.getSetting({ success: (x) => r(x?.authSetting || {}), fail: () => r({}) }); } catch { r({}); } setTimeout(() => r({}), 3000); });
  if (auth['scope.userInfo']) {
    try { tap.getUserInfo({ success: (x) => setTapUser(x?.userInfo) }); } catch { /* ignore */ }
    return;
  }
  if (typeof tap.createUserInfoButton !== 'function' || lobby.userBtn || lobby.entered) return;
  const el = $('btn-enter');
  const b = el.getBoundingClientRect();
  // TapTap 的授权按钮不支持透明：照游戏里这个按钮当前的配色画一个一样的
  const cs = getComputedStyle(el);
  const hex = (c, fb) => { const m = String(c).match(/\d+(\.\d+)?/g); if (!m || m.length < 3) return fb; return `#${m.slice(0, 3).map((v) => Math.round(Number(v)).toString(16).padStart(2, '0')).join('')}`; };
  try {
    lobby.userBtn = tap.createUserInfoButton({
      type: 'text', text: el.textContent.trim() || '进入游戏',
      style: {
        left: b.left, top: b.top, width: b.width, height: b.height, lineHeight: b.height,
        backgroundColor: hex(cs.backgroundColor, '#3b2d12'), borderColor: hex(cs.borderTopColor, '#e6b95c'),
        borderWidth: Math.max(1, Math.round(parseFloat(cs.borderTopWidth) || 3)), borderRadius: 0,
        color: hex(cs.color, '#f5d27a'), fontSize: Math.round(parseFloat(cs.fontSize) || 18), textAlign: 'center',
      },
    });
    lobby.userBtn.onTap((res) => { if (res?.userInfo) setTapUser(res.userInfo); enterLobby(); });
  } catch { lobby.userBtn = null; }
}

function enterLobby() {
  if (lobby.entered) return;
  try { lobby.userBtn?.destroy?.(); } catch { /* ignore */ }
  lobby.userBtn = null;
  sfx.play('chime');
  setLobbyMode(true);
  seedTitleMeta();
}

/** 账号显示：登录页的头像昵称和状态；大厅底下一行。 */
function updateAccountUi() {
  const s = server.status();
  const u = tapUser();
  const no = s.player?.no ? `玩家号 ${s.player.no}` : '';
  const name = u?.nickName || 'TapTap 账号';
  const av = $('login-avatar');
  if (av) { av.hidden = !u?.avatarUrl; if (u?.avatarUrl && av.src !== u.avatarUrl) av.src = u.avatarUrl; }
  // v10.0.8 这次打开同步成功过（synced）就一直能进：后台上传出错、正在找回老存档都不挡人
  const canEnter = s.synced && s.phase !== 'switching';
  if ($('login-name')) $('login-name').textContent = s.synced && s.player?.no ? `TapTap · ${s.player.no}` : 'TapTap';
  const busy = !s.synced && (s.phase === 'connecting' || s.phase === 'idle');
  const err = !s.synced && (s.phase === 'error' || s.phase === 'notap');
  if ($('login-status')) $('login-status').textContent = s.phase === 'switching' ? '切换账号中…' : s.synced ? '已同步' : busy ? '登录中…' : '未连接';
  const acc = $('login-account');
  if (acc) { acc.classList.toggle('is-busy', busy || s.phase === 'switching'); acc.classList.toggle('is-err', err); acc.classList.toggle('is-ok', canEnter); }
  $('login-box')?.classList.toggle('is-busy', busy || s.phase === 'switching');
  const hint = $('login-hint');
  const notice = $('login-notice');
  if (notice) { notice.textContent = s.notice || ''; notice.hidden = !s.notice; }
  // 自动重连还在排着才说「正在自动重连」；次数用完（或 TapTap 明确拒绝）就只请玩家点重试
  const tail = s.autoRetry ? '正在自动重试，也可以点重试' : '请点重试';
  if (hint) { hint.hidden = !err; hint.textContent = s.phase === 'notap' ? '请先在 TapTap 里登录账号，再点重试'
    : s.error === 'TapTap 登录没有回应' ? `TapTap 登录还没回应，${tail}`
      : !s.error || s.error === '网络连接失败' ? netHint(s) : `登录没成功（${s.error}），${tail}`; }
  // 进不去时一定有路：重新连接 + 修复登录
  if (err) { if ($('btn-login-retry')) $('btn-login-retry').hidden = false; if ($('btn-login-fix')) $('btn-login-fix').hidden = false; }
  else if (canEnter) { if ($('btn-login-retry')) $('btn-login-retry').hidden = true; if ($('btn-login-fix')) $('btn-login-fix').hidden = true; }
  // v10.0.19 连不上时多一个「上传问题」：把自检结果传给我们（传不上去就存在手机里，连上自动补传）。
  // 这次打开出过错以后一直显示到连上为止（自动重连时不闪，免得玩家点到挪过来的「修复登录」）
  if (err && s.phase === 'error') loginErrSeen = true;
  if (s.synced) loginErrSeen = false;
  if ($('btn-login-report')) $('btn-login-report').hidden = !(loginErrSeen && s.phase !== 'switching');
  $('login-box')?.classList.toggle('has-report', Boolean($('btn-login-report') && !$('btn-login-report').hidden));
  const enter = $('btn-enter');
  if (enter) {
    enter.hidden = err;
    enter.disabled = !canEnter;
    enter.textContent = canEnter ? '点击进入游戏' : s.phase === 'switching' ? '正在切换账号…' : s.legacy === 'wait' ? '正在找回老存档…' : s.launch || s.player ? '正在同步云端存档…' : '正在验证 TapTap 账号…';
  }
  const line = $('title-account');
  if (line) {
    if (!server.enabled() || !lobby.entered) { line.hidden = true; return; }
    const ok = s.phase === 'ready' && !s.busy && !s.dirty;
    const sync = s.phase === 'ready' ? (s.busy ? '同步中' : s.dirty ? '稍后同步' : '已同步') : s.phase === 'connecting' ? '重连中' : '离线';
    line.hidden = false;
    line.classList.toggle('is-warn', !ok);
    line.innerHTML = `${u?.avatarUrl ? `<img class="title-avatar" src="${escapeHtml(u.avatarUrl)}" alt="" />` : ''}<span>TapTap${no ? ` · ${escapeHtml(String(s.player.no))}` : ''} · ${escapeHtml(sync)}</span>`;
  }
}

/* ---------------- v10.0.6 角色列表《宗门命牌》（最多 ROLE_MAX 个）：先选中命牌，再点底部按钮 ---------------- */
const NUM_CN = ['壹', '贰', '叁', '肆'];
const rolesUi = { sel: 0, raf: 0 };
function realmTier(realm) { const r = Number(realm) || 0; return r <= 1 ? 1 : r <= 3 ? 2 : r <= 6 ? 3 : 4; }
function openRoles() {
  if (ui.adBusy) return;
  const list = store.roles();
  const pick = lobbyPickRole();
  rolesUi.sel = pick >= 0 ? pick : Math.max(0, store.firstEmptyRole());
  if (!list[rolesUi.sel]) rolesUi.sel = 0;
  $('roles-overlay').hidden = false;
  renderRoles();
  startRolesLoop();
}
function renderRoles() {
  const list = store.roles();
  const used = list.filter((r) => r.data).length;
  const meta = store.meta() || {};
  $('roles-sub').textContent = `已立命牌 ${used}/${ROLE_MAX}${meta.cycle ? ` · 第 ${meta.cycle} 世` : ''}`;
  $('roles-karma').textContent = `轮回点 ${meta.karmaPoints || 0}`;
  const playing = game.state ? store.role : lobby.pick;
  $('roles-list').innerHTML = list.map((r) => {
    const n = r.role;
    const sel = n === rolesUi.sel;
    if (!r.data) {
      return `<button class="role-tab is-empty${sel ? ' is-sel' : ''}" type="button" data-role-tab="${n}" aria-label="空位 ${n + 1}，创建角色">`
        + '<i class="role-corner tl"></i><i class="role-corner tr"></i><i class="role-corner bl"></i><i class="role-corner br"></i>'
        + `<i class="role-no">${NUM_CN[n]}</i><canvas class="role-niche" width="52" height="39" data-niche="${n}"></canvas><i class="role-line"></i>`
        + '<b class="role-name">无字命碑</b><span class="role-meta">轻触开启新一世</span><i class="role-mark"></i></button>';
    }
    const d = r.info;
    const cur = n === playing;
    const c = r.data.state?.char || {};
    return `<button class="role-tab${cur ? ' is-cur' : ''}${r.finished ? ' is-end' : ''}${sel ? ' is-sel' : ''}" type="button" data-role-tab="${n}" aria-label="${escapeHtml(d.name)}，${escapeHtml(d.realm)}">`
      + '<i class="role-corner tl"></i><i class="role-corner tr"></i><i class="role-corner bl"></i><i class="role-corner br"></i>'
      + (cur ? '<i class="role-no is-cur">当前</i>' : `<i class="role-no">${NUM_CN[n]}</i>`)
      + (r.finished ? '<i class="role-endmark">此世已终</i>' : '')
      + `<canvas class="role-niche" width="52" height="39" data-niche="${n}"></canvas><i class="role-line"></i>`
      + `<b class="role-name">${escapeHtml(d.name)}</b><i class="role-seal t${realmTier(c.realm)}">${escapeHtml(d.realm)}</i>`
      + `<span class="role-meta">${d.age} 岁 · ${escapeHtml(d.location)}</span><i class="role-mark">${r.finished ? '尘缘已了' : ''}</i></button>`;
  }).join('');
  const cur = list[rolesUi.sel];
  const go = $('roles-go');
  $('roles-del').hidden = !cur?.data;
  go.classList.toggle('is-new', !cur?.data);
  if (!cur?.data) {
    $('roles-go-label').textContent = '开启新世';
    $('roles-go-sub').textContent = `在第 ${rolesUi.sel + 1} 位创建新角色`;
  } else {
    const d = cur.info;
    const isCur = rolesUi.sel === playing && !cur.finished;
    $('roles-go-label').textContent = isCur ? '继续今生' : '进入此世';
    $('roles-go-sub').textContent = `${d.name} · ${cur.finished ? '此世已终' : d.realm}${isCur ? ' · 当前' : ''}`;
  }
  drawRolesArt(performance.now() / 1000, true);
}
/** 殿内背景 + 四块命牌小景（选中的那块会动） */
function drawRolesArt(t, all = false) {
  const ov = $('roles-overlay');
  const cv = $('roles-canvas');
  if (!ov || ov.hidden || !cv) return;
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (w && h) {
    const H = Math.max(300, Math.min(560, Math.round((180 * h) / w)));
    if (cv.width !== 180) cv.width = 180;
    if (cv.height !== H) cv.height = H;
    const tabs = [...document.querySelectorAll('#roles-list .role-tab')];
    const rows = tabs.length >= 3 ? [tabs[0], tabs[2]].map((el) => (el.getBoundingClientRect().top / h) * H - 2) : null;
    drawHallArt(cv, t, rows);
  }
  const list = store.roles();
  const playing = game.state ? store.role : lobby.pick;
  document.querySelectorAll('#roles-list canvas[data-niche]').forEach((c) => {
    const n = Number(c.dataset.niche);
    const r = list[n];
    const sel = n === rolesUi.sel;
    if (!all && !sel) return;
    const ch = r?.data?.state?.char;
    const state = !r?.data ? (sel ? 'sel' : 'empty') : r.finished ? 'end' : sel ? 'sel' : n === playing ? 'cur' : 'idle';
    drawRoleNiche(c, t, ch ? { realm: Number(ch.realm) || 0, rootId: ch.rootId, sectId: ch.sectId } : null, !r?.data ? (sel ? 'empty-sel' : 'empty') : state);
  });
}
function startRolesLoop() {
  cancelAnimationFrame(rolesUi.raf);
  let last = 0;
  const tick = (now) => {
    if ($('roles-overlay').hidden) return;
    if (now - last >= 60) { last = now; rolesUi.frame = (rolesUi.frame || 0) + 1; drawRolesArt(now / 1000, rolesUi.frame % 20 === 1); }
    rolesUi.raf = requestAnimationFrame(tick);
  };
  rolesUi.raf = requestAnimationFrame(tick);
}
function rolesAct() {
  const r = rolesUi.sel;
  const d = store.roles()[r];
  sfx.play('click');
  if (d?.data) enterRole(r); else startNewRole(r);
}
async function rolesDelete() {
  const r = rolesUi.sel;
  const d = store.roles()[r];
  if (!d?.data || ui.adBusy) return;
  const ok = await confirmInGame(`删除角色「${d.info?.name || ''}」？\n这个角色的这一世会永久消失，删除后找不回来。轮回点、解锁的出身和机缘、仙身这些账号进度不受影响。`, '删除角色', '取消');
  if (!ok) return;
  if (r === store.role && game.state) game.state = null;
  store.removeRole(r);
  if (lobby.pick === r) lobby.pick = null;
  renderRoles();
  seedTitleMeta();
  toast('角色已删除');
}
/** 离开当前这一世（切角色、回大厅前）先存好。 */
function leaveCurrentLife() {
  if (game.state && !$('game-screen').hidden) { game.markSeen(Date.now()); store.save(0, game); }
}
async function enterRole(r) {
  if (!(await accountReady())) return;
  leaveCurrentLife();
  store.setRole(r);
  lobby.pick = r;
  game.state = null;
  $('roles-overlay').hidden = true;
  continueGame();
}
async function startNewRole(r) {
  if (!(await accountReady())) return;
  leaveCurrentLife();
  store.setRole(r);
  lobby.pick = r;
  game.state = null;
  $('roles-overlay').hidden = true;
  restoreCreateDraft();
  renderTalents();
  renderCreateChoices();
  showScreen('create');
}

/* ---------------- 大厅：观星台上的当前角色、主按钮、入口提示 ---------------- */
function lobbyPickRole() {
  const has = store.roles().filter((r) => r.data);
  if (!has.length) return -1;
  if (lobby.pick != null && has.some((r) => r.role === lobby.pick)) return lobby.pick;
  if (has.some((r) => r.role === store.role)) return store.role;
  return [...has].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0))[0].role;
}
/** 角色铭牌贴在画里人物脚下：按画布缩放算出屏幕位置 */
function placeLobbyHero() {
  const c = $('title-pixel-canvas');
  const lb = $('lobby');
  if (!c || !lb) return;
  const w = c.clientWidth;
  const h = c.clientHeight;
  if (!w || !h) return;
  const H = Math.max(300, Math.min(520, Math.round((180 * h) / w)));
  lb.style.setProperty('--hero-y', `${Math.round((289 + artOffset(H, LOBBY_BIAS)) * (h / H))}px`);
}
function renderLobby(meta) {
  if (!$('lobby')) return;
  const list = store.roles();
  const has = list.filter((r) => r.data);
  const pick = lobbyPickRole();
  lobby.pick = pick < 0 ? null : pick;
  const cur = pick >= 0 ? list[pick] : null;
  $('title-screen').classList.toggle('is-empty', !has.length);
  $('lobby-roles-count').textContent = `${has.length}/${ROLE_MAX}`;
  $('lobby-dots').innerHTML = list.map((r) => `<em class="${r.data ? 'has' : ''}${r.role === pick ? ' cur' : ''}"></em>`).join('');
  $('btn-roles').hidden = !has.length;
  $('lobby-prev').hidden = has.length < 2;
  $('lobby-next').hidden = has.length < 2;
  if (cur?.data) {
    const d = cur.info;
    const c = cur.data.state?.char || {};
    $('lobby-hero-name').textContent = d.name;
    $('lobby-hero-realm').textContent = cur.finished ? '此世已终' : d.realm;
    $('lobby-hero-line').textContent = `${d.age} 岁 · ${d.location}`;
    $('lobby-play-label').textContent = cur.finished ? '进入' : '继续今生';
    $('lobby-play-sub').textContent = `${d.name} · ${d.realm}`;
    pixelStage.lobbyHero = { realm: Number(c.realm) || 0, rootId: c.rootId, sectId: c.sectId };
  } else {
    $('lobby-hero-name').textContent = '尚未踏入仙途';
    $('lobby-hero-realm').textContent = '';
    $('lobby-hero-line').textContent = '执剑问道，开启第一世修行';
    $('lobby-play-label').textContent = '踏入仙途';
    $('lobby-play-sub').textContent = `创建角色 · ${has.length}/${ROLE_MAX}`;
    pixelStage.lobbyHero = null;
  }
  $('lobby-karma').textContent = String(meta?.karmaPoints || 0);
  const st = checkinStatus(meta || {});
  $('btn-daily').classList.toggle('is-hot', !st.claimed);
  const dot = $('btn-daily').querySelector('.lobby-dot');
  if (dot) dot.hidden = st.claimed;
  placeLobbyHero();
}
function stepLobbyRole(dir) {
  const has = store.roles().filter((r) => r.data).map((r) => r.role);
  if (has.length < 2) return;
  const i = Math.max(0, has.indexOf(lobbyPickRole()));
  lobby.pick = has[(i + dir + has.length) % has.length];
  sfx.play('click');
  seedTitleMeta();
}

function wireRoles() {
  $('btn-play')?.addEventListener('click', () => {
    if (ui.adBusy) return;
    sfx.play('click');
    const pick = lobbyPickRole();
    if (pick < 0) { const r = store.firstEmptyRole(); startNewRole(r < 0 ? 0 : r); return; }
    enterRole(pick);
  });
  $('lobby-prev')?.addEventListener('click', () => stepLobbyRole(-1));
  $('lobby-next')?.addEventListener('click', () => stepLobbyRole(1));
  $('btn-karma')?.addEventListener('click', () => { if (ui.adBusy) return; sfx.play('click'); openShop('unlocks'); });
  $('btn-music-quick')?.addEventListener('click', () => $('btn-music-title')?.click());
  $('btn-settings')?.addEventListener('click', (e) => { e.stopPropagation(); sfx.play('click'); $('title-tools')?.classList.toggle('is-open'); });
  document.addEventListener('click', (e) => { if (!e.target.closest('#title-tools, #btn-settings')) $('title-tools')?.classList.remove('is-open'); });
  // 登录页：就绪后点屏幕任意空白处进入
  $('title-screen')?.addEventListener('click', (e) => {
    if (!$('title-screen').classList.contains('is-login')) return;
    const enter = $('btn-enter');
    if (!enter || enter.disabled || enter.hidden || e.target.closest('button, a, #title-tools, #login-account')) return;
    enterLobby();
  });
  window.addEventListener('resize', placeLobbyHero);
  $('btn-roles')?.addEventListener('click', () => { sfx.play('click'); openRoles(); });
  $('btn-enter')?.addEventListener('click', () => { if (!$('btn-enter').disabled) enterLobby(); });
  $('btn-login-retry')?.addEventListener('click', () => { sfx.play('click'); doLogin(); });
  $('btn-login-fix')?.addEventListener('click', () => {
    sfx.play('click');
    // 不弹确认框（有的容器不支持）：修复只清登录信息，不动进度，点错了也没损失
    server.repair();
    try { location.reload(); } catch { doLogin(); }
  });
  $('btn-login-report')?.addEventListener('click', () => { sfx.play('click'); uploadLoginReport(); });
  $('roles-list')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-role-tab]');
    if (!b || ui.adBusy) return;
    const r = Number(b.dataset.roleTab);
    if (r === rolesUi.sel) { rolesAct(); return; }
    rolesUi.sel = r;
    sfx.play('click');
    renderRoles();
  });
  $('roles-go')?.addEventListener('click', () => { if (!ui.adBusy) rolesAct(); });
  $('roles-del')?.addEventListener('click', () => rolesDelete());
}

function renderCloudBox() { /* v10.0.6：没有存档面板了 */ }
function wireCloudBox() { wireRoles(); }

function initAdSimulator() {
  registerAdSimulator((placement, signal) => new Promise((resolve) => {
    const ov = $('ad-sim-overlay');
    const titleEl = $('ad-sim-title');
    const rewardEl = $('ad-sim-reward');
    const timerEl = $('ad-sim-timer');
    const barEl = $('ad-sim-bar');
    const claimBtn = $('ad-sim-claim');
    const abortBtn = $('ad-sim-abort');
    if (!ov || !claimBtn || !abortBtn) { resolve({ rewarded: false }); return; }

    let done = false;
    let tick = 0;
    const totalTicks = 20; // 2 秒倒计时（本地测试流畅不拖沓）
    titleEl.textContent = `${placement?.title || '激励视频'}（本地模拟）`;
    rewardEl.textContent = `观看完毕将获得：${placement?.rewardDesc || '对应奖励'}`;
    timerEl.textContent = '还需观看 2 秒';
    barEl.style.width = '0%';
    claimBtn.disabled = true;
    claimBtn.textContent = '观看中…';
    if ($('ad-loading-overlay')) $('ad-loading-overlay').hidden = true;
    ov.hidden = false;

    const finish = (rewarded) => {
      if (done) return;
      done = true;
      clearInterval(iv);
      signal?.removeEventListener('abort', onAbort);
      claimBtn.onclick = null;
      abortBtn.onclick = null;
      ov.hidden = true;
      resolve({ rewarded });
    };
    const onAbort = () => finish(false);
    signal?.addEventListener('abort', onAbort, { once: true });

    const iv = setInterval(() => {
      tick++;
      const pct = Math.min(100, Math.round((tick / totalTicks) * 100));
      barEl.style.width = `${pct}%`;
      const remain = Math.max(0, Math.ceil(((totalTicks - tick) * 100) / 1000));
      if (tick >= totalTicks) {
        clearInterval(iv);
        timerEl.textContent = '观看完成 · 可领取奖励';
        claimBtn.disabled = false;
        claimBtn.textContent = '领取奖励并返回';
      } else {
        timerEl.textContent = `还需观看 ${remain} 秒`;
      }
    }, 100);

    claimBtn.onclick = () => { if (!claimBtn.disabled) finish(true); };
    abortBtn.onclick = () => finish(false);
  }));
}

async function runRewardedAd(placementId, onRewarded, failMsg = '视频未看完或暂不可用，未发放奖励，可重试', ctxGuard = null) {
  if (ui.adBusy) return false;
  ui.adBusy = true;
  document.body.classList.add('is-ad-loading');
  const adAbort = new AbortController();
  const loadOv = $('ad-loading-overlay');
  const loadTxt = $('ad-loading-text');
  const cancelBtn = $('btn-ad-cancel');
  if (loadTxt) loadTxt.textContent = '正在拉起激励视频…';
  if (cancelBtn) {
    cancelBtn.hidden = true;
    cancelBtn.onclick = () => adAbort.abort();
  }
  if (loadOv) loadOv.hidden = false;
  const cancelTimer = setTimeout(() => {
    if (ui.adBusy && cancelBtn) {
      if (loadOv && $('ad-sim-overlay')?.hidden !== false) loadOv.hidden = false;
      cancelBtn.hidden = false;
    }
  }, 5000);
  // v10.0.11 每次看广告记一笔（报给自家服务器，按玩家统计看了几次、在哪看的）
  const adT0 = Date.now();
  track('ad', 'start', { p: placementId });
  try {
    const res = await watchRewardedAd(placementId, {
      signal: adAbort.signal,
      onSuspendAudio: () => sfx.suspend('ad'),
      onResumeAudio: () => sfx.resume('ad'),
    });
    track('ad', res.rewarded ? 'complete' : res.aborted ? 'cancel' : res.error ? 'fail' : 'quit', { p: placementId, ...(res.error ? { err: String(res.error).slice(0, 60) } : {}) }, Date.now() - adT0);
    flushEvents(); // 广告结果马上报
    if (res.rewarded) {
      if (ctxGuard?.expectRunId != null && game.state?.runId !== ctxGuard.expectRunId) return false;
      if (ctxGuard?.expectSceneId != null && game.state?.scene?.id !== ctxGuard.expectSceneId) return false;
      if (ctxGuard?.expectScreen && $(`${ctxGuard.expectScreen}-screen`)?.hidden) return false;
      if (ctxGuard?.expectOverlay && $(ctxGuard.expectOverlay)?.hidden) return false;
      onRewarded?.();
      return true;
    }
    if (res.aborted) {
      toast('已取消等待激励视频');
      return false;
    }
    toast(res.error || failMsg);
    return false;
  } finally {
    clearTimeout(cancelTimer);
    if (cancelBtn) {
      cancelBtn.hidden = true;
      cancelBtn.onclick = null;
    }
    if (loadOv) loadOv.hidden = true;
    ui.adBusy = false;
    document.body.classList.remove('is-ad-loading');
  }
}

function openPrivacy() {
  const extUrl = document.querySelector('meta[name="wendao-privacy-url"]')?.getAttribute('content')?.trim();
  if (extUrl && /^https?:\/\//i.test(extUrl) && typeof globalThis.tap?.openUrl === 'function') {
    try { globalThis.tap.openUrl({ url: extUrl }); return; } catch { /* fallback to modal */ }
  }
  $('privacy-overlay').hidden = false;
}

function syncPreferenceButtons() {
  const btnSound = $('btn-sound');
  if (btnSound) {
    btnSound.textContent = sfx.enabled ? '声' : '静';
    btnSound.title = sfx.enabled ? '音效：已开启（点此静音）' : '音效：已静音（点此开启）';
    btnSound.classList.toggle('is-on', sfx.enabled);
  }
  const musicLabel = `背景音乐：${sfx.music ? '开' : '关'}`;
  if ($('menu-music')) $('menu-music').textContent = musicLabel;
  if ($('btn-music-title')) $('btn-music-title').textContent = musicLabel;
  $('btn-music-title')?.classList.toggle('is-off', !sfx.music);
  $('btn-music-quick')?.classList.toggle('is-off', !sfx.music);
}

function seedTitleMeta() {
  try {
    const rawMeta = store.meta();
    const meta = rawMeta ? migrateMeta({ ...rawMeta }) : null;
    // v10.0.6：大厅只有「选择角色」，继续 / 新建都在角色列表里
    $('btn-continue').hidden = true;
    $('btn-new').hidden = true;
    renderLobby(meta);
    const openO = availableOrigins(meta || {}).length;
    const openG = availableGoldenFingers(meta || {}).length;
    const counts = meta
      ? `第 ${meta.cycle || 1} 世 · 轮回点 ${meta.karmaPoints || 0} · 出身 ${openO}/${ORIGINS.length} · 机缘 ${openG}/${GOLDEN_FINGERS.length} · 结局 ${(meta.unlockedEndings || []).length}/${ENDINGS.length}`
      : `初入此世：初始开放 ${openO} 出身与 ${openG} 机缘；每终一世皆获轮回积分，可于轮回宝阁解锁更多流派与先天加点。`;
    $('title-meta').textContent = counts;
    xianPanel.refreshEntry(meta || {});
  } catch (err) {
    console.warn('读取卷首存档摘要异常', err);
    $('btn-continue').hidden = true;
    $('title-meta').textContent = '存档读取异常，请重新进入游戏。';
  }
}

function showScreen(which) {
  $('title-screen').hidden = which !== 'title';
  $('create-screen').hidden = which !== 'create';
  $('game-screen').hidden = which !== 'game';
  if (which === 'title') fxCanvas.setMood('gold');
  window.scrollTo(0, 0);
}

/* ---------------------------------- 建角 ---------------------------------- */

/** v9：出身、机缘支持「轮回点解锁 / 里程碑免费解锁」双路径；未解锁项可预览并一键消耗积分购买。 */
function renderCreateChoices() {
  const meta = readCurrentMeta();
  const pts = meta.karmaPoints || 0;
  const shopBtn = $('btn-create-shop');
  if (shopBtn) shopBtn.textContent = `轮回宝阁 · ${pts} 点`;

  const grid = $('origin-grid');
  grid.innerHTML = '';
  // 默认选中第一个能选的出身：不让人以为选中了其实没选上
  const canPickOrigin = (id) => originUnlocked(meta, id) || ui.trialOrigins.has(id);
  if (!ui.originId || !canPickOrigin(ui.originId)) ui.originId = ORIGINS.find((o) => canPickOrigin(o.id))?.id || null;
  ORIGINS.forEach((o) => {
    const permOpen = originUnlocked(meta, o.id);
    const isTrial = !permOpen && ui.trialOrigins.has(o.id);
    const open = permOpen || isTrial;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'origin-card pick-chip' + (open ? '' : ' is-locked') + (isTrial ? ' is-trial' : '') + (ui.originId === o.id ? ' is-active' : '');
    btn.dataset.origin = o.id;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(ui.originId === o.id));
    btn.textContent = o.name;
    btn.addEventListener('click', () => {
      sfx.play('click');
      if (open) selectOrigin(o.id);
      else showLockedOriginDetail(o, readCurrentMeta());
    });
    grid.appendChild(btn);
  });
  const curO = ORIGINS.find((o) => o.id === ui.originId);
  if (curO) showPickDetail('origin-detail', `${curO.name}${!originUnlocked(meta, curO.id) && ui.trialOrigins.has(curO.id) ? '（本世试用）' : ''}`, curO.desc, originStart(curO));
  $('btn-roll').disabled = !ui.originId;

  const canPickGF = (id) => goldenFingerUnlocked(meta, id) || ui.trialGF.has(id);
  if (!canPickGF(ui.goldenFingerId)) ui.goldenFingerId = GOLDEN_FINGERS.find((g) => canPickGF(g.id))?.id || 'gf_sword_elder';
  const gfGrid = $('gf-grid');
  gfGrid.innerHTML = '';
  GOLDEN_FINGERS.forEach((gf) => {
    const permOpen = goldenFingerUnlocked(meta, gf.id);
    const isTrial = !permOpen && ui.trialGF.has(gf.id);
    const open = permOpen || isTrial;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gf-card pick-chip' + (gf.id === ui.goldenFingerId ? ' is-active' : '') + (open ? '' : ' is-locked') + (isTrial ? ' is-trial' : '');
    btn.dataset.gf = gf.id;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(gf.id === ui.goldenFingerId));
    btn.textContent = gf.name;
    btn.addEventListener('click', () => {
      sfx.play('click');
      if (open) selectGoldenFinger(gf.id);
      else showLockedGFDetail(gf, readCurrentMeta());
    });
    gfGrid.appendChild(btn);
  });
  const curG = GOLDEN_FINGER_BY_ID[ui.goldenFingerId];
  if (curG) {
    const tierTxt = curG.tierLabel ? `【${curG.tierLabel}·${curG.lawLabel || curG.tag}】` : curG.tag;
    showPickDetail('gf-detail', `${curG.name} ${tierTxt}${!goldenFingerUnlocked(meta, curG.id) && ui.trialGF.has(curG.id) ? '（本世试用）' : ''}`, `${curG.desc}${curG.jinxianHint ? `（${curG.jinxianHint}）` : ''}`, curG.perk);
  }
  renderAllocBlock(meta);
  updateCreateHint();

  // 劫数：活过第一千年后开放
  const maxJ = maxSelectableJieshu(meta);
  $('jieshu-block').hidden = maxJ <= 0;
  const range = $('jieshu-range');
  range.max = String(maxJ);
  ui.jieshu = Math.min(ui.jieshu || 0, maxJ);
  range.value = String(ui.jieshu);
  const showJ = () => {
    const j = Number(range.value) || 0;
    ui.jieshu = j;
    const m = jieshuMods(j);
    $('jieshu-label').textContent = j === 0 ? '常世' : `${j} 重劫 · 轮回点多得 ${Math.round((m.karmaMult - 1) * 100)}%`;
    const dg = daoGuoEffective(daoGuoLevel(meta), j);
    $('jieshu-desc').textContent = `${JIESHU_DESC[j] || ''}${j > 0 ? ` 修到${REALMS[JIESHU_CLEAR_REALM[j]]?.name}才算过关${j > (Number(meta.jieshuCleared) || 0) ? `，第一次过关轮回点 +${15 * j}` : '（这一重已经过了）'}。${dg ? `道果显化 ${dg} 级，攻防气血 +${dg * 2}%。` : ''}` : ''}`;
  };
  range.oninput = showJ;
  showJ();
}

function showLockedOriginDetail(o, meta) {
  const el = $('origin-detail');
  if (!el) return;
  const rule = ORIGIN_UNLOCKS[o.id];
  const pts = meta.karmaPoints || 0;
  const cost = rule?.cost || 0;
  const canBuy = cost > 0 && pts >= cost;
  const trialBtn = isAdAvailable()
    ? `<button type="button" class="btn btn-primary btn-sm" data-trial-origin="${o.id}">看视频 · 本世免费试用</button>`
    : '';
  el.classList.add('is-locked');
  el.innerHTML = `
    <div class="pick-lock-top">
      <div>
        <b>${escapeHtml(o.name)} · 未解锁</b>
        <p>${escapeHtml(o.desc || '')}</p>
        <span>${escapeHtml(originStart(o))}</span>
      </div>
      <div class="pick-lock-act">
        <div class="pick-lock-btns">
          ${trialBtn}
          <button type="button" class="btn btn-primary-outline btn-sm" data-unlock-origin="${o.id}" ${canBuy ? '' : 'disabled'}>
            ${canBuy ? `耗 ${cost} 点永久解锁` : `需 ${cost} 轮回点`}
          </button>
        </div>
        <small>或达成：${escapeHtml(rule?.hint || '')}</small>
      </div>
    </div>`;
}

function showLockedGFDetail(gf, meta) {
  const el = $('gf-detail');
  if (!el) return;
  const rule = GF_UNLOCKS[gf.id];
  const pts = meta.karmaPoints || 0;
  const cost = rule?.cost || 0;
  const canBuy = cost > 0 && pts >= cost && (!rule?.paidOnly || rule.test(meta));
  const trialBtn = isAdAvailable() && !rule?.paidOnly
    ? `<button type="button" class="btn btn-primary btn-sm" data-trial-gf="${gf.id}">看视频 · 本世免费试用</button>`
    : '';
  el.classList.add('is-locked');
  el.innerHTML = `
    <div class="pick-lock-top">
      <div>
        <b>${escapeHtml(gf.name)} · ${escapeHtml(gf.tierLabel || gf.tag)}（未解锁）</b>
        <p>${escapeHtml(gf.desc || '')}${gf.jinxianHint ? `（${escapeHtml(gf.jinxianHint)}）` : ''}</p>
        <span>${escapeHtml(gf.perk || '')}</span>
      </div>
      <div class="pick-lock-act">
        <div class="pick-lock-btns">
          ${trialBtn}
          <button type="button" class="btn btn-primary-outline btn-sm" data-unlock-gf="${gf.id}" ${canBuy ? '' : 'disabled'}>
            ${canBuy ? `耗 ${cost} 点永久解锁` : `需 ${cost} 轮回点`}
          </button>
        </div>
        <small>${rule?.paidOnly ? '须先达成' : '或达成'}：${escapeHtml(rule?.hint || '')}</small>
      </div>
    </div>`;
}

function clampAllocAttrs(pool) {
  let used = 0;
  const next = {};
  for (const k of ALLOC_ATTR_KEYS) {
    const v = Math.max(0, Math.min(FREE_ATTR_SINGLE_CAP, Math.floor(Number(ui.allocAttrs[k]) || 0), pool - used));
    next[k] = v;
    used += v;
  }
  ui.allocAttrs = next;
  return { used, rem: Math.max(0, pool - used) };
}

function renderAllocBlock(meta = readCurrentMeta()) {
  const box = $('alloc-block');
  if (!box) return;
  const pool = freeAttrPointsOf(meta);
  if (pool <= 0) {
    ui.allocAttrs = {};
    const nextCost = metaUpgradeCost('u_free_points', 1);
    box.innerHTML = `
      <div class="alloc-locked">
        <div>
          <div class="section-label">先天自由加点</div>
          <p class="alloc-locked-tip">尚未开启：完成一世赚取轮回积分，可在轮回宝阁解锁开局自由属性点（首级需 ${nextCost} 点，最高 +20 点）。</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-open-shop="upgrades">前往解锁</button>
      </div>`;
    return;
  }
  const { used, rem } = clampAllocAttrs(pool);
  const origin = ORIGINS.find((o) => o.id === ui.originId);
  const gf = GOLDEN_FINGER_BY_ID[ui.goldenFingerId];
  const cells = ALLOC_ATTR_KEYS.map((k) => {
    const add = ui.allocAttrs[k] || 0;
    const baseVal = (BASE_ATTRS[k] || 10) + (origin?.attrs?.[k] || 0) + (gf?.apply?.attrs?.[k] || 0);
    const total = baseVal + add;
    return `
      <div class="alloc-cell ${add > 0 ? 'is-boosted' : ''}">
        <span class="alloc-name">${k}</span>
        <b class="alloc-val">${total}${add > 0 ? `<small>+${add}</small>` : ''}</b>
        <div class="alloc-step">
          <button type="button" class="alloc-btn" data-alloc-attr="${k}" data-alloc-delta="-1" ${add <= 0 ? 'disabled' : ''} aria-label="${k}减1">−</button>
          <button type="button" class="alloc-btn" data-alloc-attr="${k}" data-alloc-delta="1" ${rem <= 0 || add >= FREE_ATTR_SINGLE_CAP ? 'disabled' : ''} aria-label="${k}加1">+</button>
        </div>
      </div>`;
  }).join('');
  box.innerHTML = `
    <div class="alloc-head">
      <div class="section-label">先天自由加点 <span class="alloc-pool">剩余 <b>${rem}</b> / ${pool} 点</span></div>
      <div class="alloc-head-btns">
        <button type="button" class="mini" data-alloc-reset="1" ${used <= 0 ? 'disabled' : ''}>重置</button>
        <button type="button" class="mini" data-open-shop="upgrades">扩充点数</button>
      </div>
    </div>
    <div class="alloc-grid">${cells}</div>`;
}

const RAND_SURNAMES = ['陆', '林', '沈', '顾', '苏', '叶', '韩', '秦', '许', '江', '萧', '宁', '温', '谢', '方', '白', '楚', '孟', '柳', '程'];
const RAND_GIVENS = {
  女: ['清漪', '若雪', '素衣', '青禾', '知微', '映雪', '念初', '疏影', '云舒', '语嫣', '听澜', '明月', '书瑶', '微凉', '景澄', '枕霜'],
  男: ['长青', '景行', '怀瑾', '知远', '临川', '慕白', '承舟', '清晏', '子渊', '惊鸿', '明诚', '归尘', '松年', '止戈', '彦舟', '闻溪'],
};
const RESERVED_NAMES = new Set(['宋宜', '顾淮', '徐娘', '沈砚', '韩彪', '阿衡', '石泉', '秦铸', '陆清', '林照', '清虚']);

function rollDaoName(gender, current = '') {
  const givs = RAND_GIVENS[gender] || RAND_GIVENS['男'];
  for (let i = 0; i < 16; i++) {
    const sur = RAND_SURNAMES[Math.floor(Math.random() * RAND_SURNAMES.length)];
    const giv = givs[Math.floor(Math.random() * givs.length)];
    const full = sur + giv;
    if (full !== current && !RESERVED_NAMES.has(full)) return full;
  }
  return RAND_SURNAMES[0] + givs[0];
}

function persistCreateDraft() {
  store.saveCreateDraft({
    rolledRootId: ui.rolledRoot?.id || null,
    rootDesignated: ui.rootDesignated || null,
    rerollsSpent: ui.rerollsSpent || 0,
    adRerollsUsed: ui.adRerollsUsed || 0,
    trialOrigins: [...ui.trialOrigins],
    trialGF: [...ui.trialGF],
    originId: ui.originId || null,
    goldenFingerId: ui.goldenFingerId || null,
    gender: ui.gender || '男',
  });
}

function restoreCreateDraft() {
  const d = store.loadCreateDraft();
  if (!d) {
    ui.gender = readPreferredGender();
    syncGenderUi();
    return;
  }
  if (d.rolledRootId && ROOT_BY_ID[d.rolledRootId]) {
    ui.rolledRoot = ROOT_BY_ID[d.rolledRootId];
    ui.rootDesignated = d.rootDesignated && Number(d.rootDesignated.penalty) > 0 ? d.rootDesignated : null;
  }
  ui.rerollsSpent = Math.max(0, Math.floor(Number(d.rerollsSpent) || 0));
  ui.adRerollsUsed = Math.max(0, Math.floor(Number(d.adRerollsUsed) || 0));
  if (Array.isArray(d.trialOrigins)) {
    ui.trialOrigins = new Set(d.trialOrigins.filter((id) => ORIGINS.some((o) => o.id === id)));
  }
  if (Array.isArray(d.trialGF)) {
    ui.trialGF = new Set(d.trialGF.filter((id) => Boolean(GOLDEN_FINGER_BY_ID[id])));
  }
  if (d.originId && ORIGINS.some((o) => o.id === d.originId)) ui.originId = d.originId;
  if (d.goldenFingerId && GOLDEN_FINGER_BY_ID[d.goldenFingerId]) ui.goldenFingerId = d.goldenFingerId;
  if (d.gender === '男' || d.gender === '女') ui.gender = d.gender;
  else ui.gender = readPreferredGender();
  syncGenderUi();
}

function initCreate() {
  restoreCreateDraft();
  syncGenderUi();
  renderCreateChoices();

  const diceBtn = $('btn-rand-name');
  if (diceBtn) {
    diceBtn.innerHTML = PIXEL_ICONS.dice;
    diceBtn.addEventListener('click', () => {
      if (ui.adBusy) return;
      const inp = $('input-name');
      if (!inp) return;
      inp.value = rollDaoName(ui.gender, inp.value.trim());
      sfx.play('click');
      diceBtn.classList.remove('is-rolling');
      void diceBtn.offsetWidth;
      diceBtn.classList.add('is-rolling');
    });
  }

  document.querySelectorAll('.seg').forEach((seg) => {
    seg.addEventListener('click', () => {
      if (ui.adBusy) return;
      sfx.play('click');
      ui.gender = seg.dataset.gender === '女' ? '女' : '男';
      savePreferredGender(ui.gender);
      syncGenderUi();
      persistCreateDraft();
    });
  });

  $('btn-roll').addEventListener('click', openRoll);
  renderTalents();
  $('talent-grid').addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const btn = e.target.closest('button[data-talent]');
    if (!btn) return;
    buyTalent(btn.dataset.talent);
  });
  $('origin-detail')?.addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const trialBtn = e.target.closest('button[data-trial-origin]');
    if (trialBtn) {
      const id = trialBtn.dataset.trialOrigin;
      const o = ORIGINS.find((x) => x.id === id);
      runRewardedAd('trial_origin', () => {
        ui.trialOrigins.add(id);
        ui.originId = id;
        persistCreateDraft();
        renderCreateChoices();
        sfx.play('chime');
        toast(`已解锁本世免费试用：出身「${o?.name || id}」`, 'gold');
      }, undefined, { expectScreen: 'create' });
      return;
    }
    const btn = e.target.closest('button[data-unlock-origin]');
    if (!btn) return;
    unlockOriginByKarma(btn.dataset.unlockOrigin, true);
  });
  $('gf-detail')?.addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const trialBtn = e.target.closest('button[data-trial-gf]');
    if (trialBtn) {
      const id = trialBtn.dataset.trialGf;
      const g = GOLDEN_FINGER_BY_ID[id];
      if (GF_UNLOCKS[id]?.paidOnly) { toast('这件机缘要先达成条件再花点买，不能试用'); return; }
      runRewardedAd('trial_gf', () => {
        ui.trialGF.add(id);
        ui.goldenFingerId = id;
        persistCreateDraft();
        renderCreateChoices();
        sfx.play('chime');
        toast(`已解锁本世免费试用：机缘「${g?.name || id}」`, 'gold');
      }, undefined, { expectScreen: 'create' });
      return;
    }
    const btn = e.target.closest('button[data-unlock-gf]');
    if (!btn) return;
    unlockGFByKarma(btn.dataset.unlockGf, true);
  });
  $('alloc-block')?.addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const openBtn = e.target.closest('[data-open-shop]');
    if (openBtn) { sfx.play('click'); openShop(openBtn.dataset.openShop || 'upgrades'); return; }
    const resetBtn = e.target.closest('[data-alloc-reset]');
    if (resetBtn) { sfx.play('click'); ui.allocAttrs = {}; renderAllocBlock(); updateCreateHint(); return; }
    const stepBtn = e.target.closest('button[data-alloc-attr]');
    if (!stepBtn) return;
    const key = stepBtn.dataset.allocAttr;
    const delta = Number(stepBtn.dataset.allocDelta) || 0;
    const meta = readCurrentMeta();
    const pool = freeAttrPointsOf(meta);
    const { rem } = clampAllocAttrs(pool);
    const cur = ui.allocAttrs[key] || 0;
    if (delta > 0 && (rem <= 0 || cur >= FREE_ATTR_SINGLE_CAP)) return;
    if (delta < 0 && cur <= 0) return;
    ui.allocAttrs[key] = cur + delta;
    sfx.play('click');
    renderAllocBlock(meta);
    updateCreateHint();
  });
  $('life-review')?.addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const dblBtn = e.target.closest('button[data-ad-double]');
    if (dblBtn && game.state?.flags?.finished && game.canDoubleEndingKarma()) {
      const snapRunId = game.state.runId;
      runRewardedAd('double_karma', () => {
        const r = game.doubleEndingKarmaAfterAd();
        if (!r.ok) { toast(r.reason); return; }
        commitMeta(mergeMeta(game.state.meta, store.meta()));
        if (game.state) store.save(0, game);
        sfx.play('breakthrough');
        triggerScreenFx('breakthrough');
        toast(`加领成功，额外获得 +${r.bonus} 轮回点`, 'gold');
      }, undefined, { expectRunId: snapRunId, expectSceneId: 'ending' });
      return;
    }
    const btn = e.target.closest('[data-open-shop]');
    if (!btn) return;
    sfx.play('click');
    openShop(btn.dataset.openShop || 'unlocks');
  });
  $('btn-back-title').addEventListener('click', () => { if (ui.adBusy) return; seedTitleMeta(); showScreen('title'); });
  $('btn-new').addEventListener('click', () => { if (ui.adBusy) return; sfx.play('click'); restoreCreateDraft(); renderTalents(); renderCreateChoices(); showScreen('create'); });
  $('btn-continue').addEventListener('click', () => { if (ui.adBusy) return; sfx.play('chime'); continueGame(); });
  $('btn-gallery').addEventListener('click', () => { if (ui.adBusy) return; sfx.play('click'); openCodex(); });
  $('btn-shop')?.addEventListener('click', () => { if (ui.adBusy) return; sfx.play('click'); openShop('unlocks'); });
  $('btn-create-shop')?.addEventListener('click', () => { if (ui.adBusy) return; sfx.play('click'); openShop('unlocks'); });
  $('btn-privacy-title')?.addEventListener('click', () => { if (ui.adBusy) return; sfx.play('click'); openPrivacy(); });

  $('roll-actions').addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.act === 'accept') acceptRoot();
    if (btn.dataset.act === 'reroll') rerollRoot();
    if (btn.dataset.act === 'adReroll') adRerollRoot();
    if (btn.dataset.act === 'designate') showDesignateList();
    if (btn.dataset.act === 'designateBack') showRolledRoot(ui.rolledRoot, false);
    if (btn.dataset.act === 'designatePick') designateRoot(btn.dataset.root);
  });
}

/* ---------------- v9.13 定根玉台：测灵时直接指定已铭道的灵根 ---------------- */
function designatableRoots(meta) {
  return ROOTS.filter((r) => canDesignateRoot(meta, r.id));
}

function showDesignateList() {
  const meta = readCurrentMeta();
  const list = designatableRoots(meta);
  const pts = meta.karmaPoints || 0;
  const btns = list.map((r) => {
    const t = rootTier(r.id);
    const cost = ROOT_DESIGNATE_COST[t];
    const off = Math.round(ROOT_DESIGNATE_PENALTY[t] * 100);
    return `<button class="designate-pick" data-act="designatePick" data-root="${r.id}" ${pts >= cost ? '' : 'disabled'}><b style="color:${gradeColor(r.grade)}">${escapeHtml(r.name)}</b><span>${cost} 点 · 结算 -${off}%</span></button>`;
  }).join('');
  $('roll-desc').innerHTML = `定根玉台 · 轮回点 ${pts}<br><span style="color:var(--paper-faint)">指定后不能再重测，这一世结算打折，也不算第一次铭道。</span>`;
  $('roll-actions').innerHTML = `${btns ? `<div class="designate-grid">${btns}</div>` : '<p class="daily-note">还没有能指定的灵根。</p>'}<button class="btn btn-ghost" data-act="designateBack">返回测灵结果</button>`;
  const box = document.querySelector('#roll-overlay .roll-box');
  if (box) box.scrollTop = 0;
}

function designateRoot(rootId) {
  if (ui.adBusy) return;
  const meta = readCurrentMeta();
  const r = payRootDesignation(meta, rootId);
  if (!r.ok) { toast(r.reason); return; }
  commitMeta(meta);
  ui.rolledRoot = ROOT_BY_ID[rootId];
  ui.rootDesignated = { tier: r.tier, penalty: r.penalty };
  persistCreateDraft();
  showRolledRoot(ui.rolledRoot, true);
  toast(`定根玉台：指定「${ui.rolledRoot.name}」开局（耗 ${r.cost} 点）`, 'gold');
}

function unlockOriginByKarma(id, autoSelect = false) {
  if (ui.adBusy) return;
  const meta = readCurrentMeta();
  const r = buyOriginUnlock(meta, id);
  if (!r.ok) { toast(r.reason); return; }
  if (autoSelect) {
    ui.originId = id;
    persistCreateDraft();
  }
  commitMeta(meta);
  sfx.play('chime');
  toast(`已解锁出身「${r.name}」（消耗 ${r.cost} 轮回点）`, 'gold');
}

function unlockGFByKarma(id, autoSelect = false) {
  if (ui.adBusy) return;
  const meta = readCurrentMeta();
  const r = buyGFUnlock(meta, id);
  if (!r.ok) { toast(r.reason); return; }
  if (autoSelect) {
    ui.goldenFingerId = id;
    persistCreateDraft();
  }
  commitMeta(meta);
  sfx.play('chime');
  toast(`已解锁随身机缘「${r.name}」（消耗 ${r.cost} 轮回点）`, 'gold');
}

function buyDaoGuoByKarma() {
  if (ui.adBusy) return;
  const meta = readCurrentMeta();
  const r = buyDaoGuo(meta);
  if (!r.ok) { toast(r.reason); return; }
  commitMeta(meta);
  sfx.play('chime');
  toast(`道果升至第 ${r.level} 级（消耗 ${r.cost} 点）`, 'gold');
}

function buyUpgradeByKarma(id) {
  if (ui.adBusy) return;
  const meta = readCurrentMeta();
  const def = META_UPGRADE_BY_ID[id];
  const r = buyMetaUpgrade(meta, id);
  if (!r.ok) { toast(r.reason); return; }
  commitMeta(meta);
  sfx.play('chime');
  toast(`轮回特权「${def?.name || id}」升至第 ${r.level} 级（消耗 ${r.cost} 点）`, 'gold');
}

/** 建角页：选中项的介绍（一块，不再每张卡都铺满文字）。 */
function showPickDetail(elId, name, desc, hook, locked = false) {
  const el = $(elId);
  if (!el) return;
  el.classList.toggle('is-locked', locked);
  el.innerHTML = `<b>${escapeHtml(name)}</b><p>${escapeHtml(desc || '')}</p>${hook ? `<span>${escapeHtml(hook)}</span>` : ''}`;
}

function selectGoldenFinger(id) {
  ui.goldenFingerId = id;
  persistCreateDraft();
  const meta = readCurrentMeta();
  const g = GOLDEN_FINGER_BY_ID[id];
  if (g) {
    const tierTxt = g.tierLabel ? `【${g.tierLabel}·${g.lawLabel || g.tag}】` : g.tag;
    showPickDetail('gf-detail', `${g.name} ${tierTxt}${!goldenFingerUnlocked(meta, g.id) && ui.trialGF.has(g.id) ? '（本世试用）' : ''}`, `${g.desc}${g.jinxianHint ? `（${g.jinxianHint}）` : ''}`, g.perk);
  }
  document.querySelectorAll('.gf-card').forEach((c) => {
    const on = c.dataset.gf === id;
    c.classList.toggle('is-active', on);
    c.setAttribute('aria-checked', String(on));
  });
  renderAllocBlock();
  updateCreateHint();
}

function updateCreateHint() {
  const o = ORIGINS.find((x) => x.id === ui.originId);
  const gf = GOLDEN_FINGER_BY_ID[ui.goldenFingerId];
  const allocUsed = Object.values(ui.allocAttrs || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  if (!o) {
    $('create-hint').textContent = `已选随身机缘「${gf?.name || ''}」，请再选一个出身。`;
    return;
  }
  $('create-hint').textContent = `${o.name} · ${gf?.name || ''}${allocUsed > 0 ? ` · 先天加点 +${allocUsed}` : ''}`;
}

function renderTalents() {
  const meta = readCurrentMeta();
  const points = meta.karmaPoints || 0;
  const spent = TALENTS.reduce((a, t) => {
    let x = 0;
    for (let l = 1; l <= talentLevel(meta, t.id); l++) x += talentCost(t, l);
    return a + x;
  }, 0);
  $('karma-points').textContent = `轮回点 ${points} · 已投入 ${spent}/${talentTotalCost()}`;
  $('talent-grid').innerHTML = TALENTS.map((t) => {
    const lv = talentLevel(meta, t.id);
    const maxed = lv >= TALENT_MAX_LEVEL;
    const cost = talentCost(t, lv + 1);
    const afford = points >= cost;
    return `<button type="button" class="talent ${lv ? 'is-on' : ''}" data-talent="${t.id}"
      ${maxed || !afford ? 'disabled' : ''}>
      <b data-cost="${maxed ? '五重圆满' : `${cost} 点升第${lv + 1}重`}">${t.name}${lv ? ` · ${lv}重` : ''}</b>
      <span>${t.desc}${lv ? `（效果已提升 ${Math.round((talentScale(lv) - 1) * 100)}%）` : ''}</span>
    </button>`;
  }).join('');
}

function buyTalent(id) {
  if (ui.adBusy) return;
  const t = TALENTS.find((x) => x.id === id);
  const meta = readCurrentMeta();
  if (!t) return;
  const r = buyTalentLevel(meta, id);
  if (!r.ok) { toast(r.reason); return; }
  commitMeta(meta);
  sfx.play('chime');
  toast(`轮回天赋「${t.name}」升至第${r.level}重`, 'gold');
}

function selectOrigin(id) {
  ui.originId = id;
  persistCreateDraft();
  const meta = readCurrentMeta();
  const o = ORIGINS.find((x) => x.id === id);
  if (o) showPickDetail('origin-detail', `${o.name}${!originUnlocked(meta, o.id) && ui.trialOrigins.has(o.id) ? '（本世试用）' : ''}`, o.desc, originStart(o));
  document.querySelectorAll('.origin-card').forEach((c) => {
    const on = c.dataset.origin === id;
    c.classList.toggle('is-active', on);
    c.setAttribute('aria-checked', String(on));
  });
  $('btn-roll').disabled = false;
  renderAllocBlock();
  updateCreateHint();
}

function openRoll() {
  if (ui.adBusy || !ui.originId) return;
  $('roll-overlay').hidden = false;
  // 防关窗与刷新白嫖重测：本次建角若已测过灵根，重新打开直接展示当前已测结果与剩余重测次数
  if (ui.rolledRoot) {
    showRolledRoot(ui.rolledRoot, false);
    sfx.play('click');
    return;
  }
  $('roll-result').textContent = '……';
  $('roll-result').classList.add('spinning');
  $('roll-result').classList.remove('revealed');
  $('roll-grade').textContent = '测灵中';
  $('roll-stats').innerHTML = '';
  $('roll-desc').textContent = '八卦运转，五行聚气……';
  $('roll-actions').innerHTML = '';
  $('bagua-stage').classList.add('is-spinning');
  sfx.play('click');
  spinRoll();
}

function spinRoll(opts = {}) {
  if (ui.rollTimer) clearInterval(ui.rollTimer);
  const meta = readCurrentMeta();
  const luckMult = rootLuckMultOf(meta);
  const targetRoot = weightedRoot(luckMult, { adBlessed: Boolean(opts.adBlessed) });
  // 开转即锁定并落盘本次测灵结果，杜绝转盘动画中途强刷页面白嫖重抽
  ui.rolledRoot = targetRoot;
  persistCreateDraft();
  const resultEl = $('roll-result');
  let ticks = 0;
  ui.rollTimer = setInterval(() => {
    const spinPool = ROOTS.filter((x) => x.weight > 0);
    const r = spinPool[Math.floor(Math.random() * spinPool.length)];
    resultEl.textContent = r.name;
    ticks++;
    if (ticks > 14) {
      clearInterval(ui.rollTimer);
      ui.rollTimer = null;
      settleRoll(opts, targetRoot);
    }
  }, 65);
}

function showRolledRoot(root, withFx = true) {
  const meta = readCurrentMeta();
  const luckMult = rootLuckMultOf(meta);
  const rerollsLeft = Math.max(0, rerollChargesOf(meta) - (ui.rerollsSpent || 0));
  const el = $('roll-result');
  const col = gradeColor(root.grade);
  $('bagua-stage').classList.remove('is-spinning');
  el.classList.remove('spinning');
  el.classList.add('revealed');
  el.textContent = root.name;
  el.style.color = col;
  $('roll-grade').textContent = `${root.grade}品灵根`;
  $('roll-grade').style.color = col;
  $('roll-grade').style.borderColor = col;

  const luckBadge = luckMult > 1 ? `<span class="roll-stat">灵脉祈福 +${Math.round((luckMult - 1) * 100)}%</span>` : '';
  $('roll-stats').innerHTML = `
    <span class="roll-stat">修炼 ${root.speed >= 1 ? '+' : ''}${Math.round((root.speed - 1) * 100)}%</span>
    <span class="roll-stat">突破 ${root.breakBonus >= 0 ? '+' : ''}${root.breakBonus}%</span>
    <span class="roll-stat">寿元 ${root.lifespan >= 0 ? '+' : ''}${root.lifespan}年</span>
    ${luckBadge}
  `;
  $('roll-desc').innerHTML = `${root.desc}<br><span style="color:var(--gold)">${root.quirk}</span>`;

  if (withFx) {
    fxCanvas.burst('root_reveal', col);
    if (GRADE_ORDER[root.grade] >= 3) {
      triggerScreenFx('root_reveal');
      sfx.play('root_reveal');
    } else {
      sfx.play('chime');
    }
  }

  const canReroll = rerollsLeft > 0;
  const adRem = Math.max(0, AD_REROLL_MAX_PER_CREATE - (ui.adRerollsUsed || 0));
  const lowRoll = root.grade === '凡' || root.grade === '黄';
  const showAdBlessBtn = isAdAvailable() && adRem > 0 && (!canReroll || lowRoll);
  const normalRerollHtml = canReroll
    ? `<button class="btn btn-ghost" data-act="reroll">重测一次（余 ${rerollsLeft} 次）</button>`
    : (!showAdBlessBtn ? '<button class="btn btn-ghost" data-act="reroll" disabled>重测已用尽</button>' : '');
  const adRerollHtml = showAdBlessBtn
    ? `<button class="btn btn-primary-outline" data-act="adReroll">看视频 · 天机吉测（必除凡品 · 余 ${adRem} 次）</button>`
    : '';
  const designed = Boolean(ui.rootDesignated);
  const canDesignate = !designed && designatableRoots(meta).length > 0;
  $('roll-actions').innerHTML = `
    <button class="btn btn-primary" data-act="accept">就此入世</button>
    ${designed ? `<p class="daily-note">定根玉台指定 · 这一世结算轮回点 -${Math.round(ui.rootDesignated.penalty * 100)}%</p>` : `${normalRerollHtml}
    ${adRerollHtml}`}
    ${canDesignate ? '<button class="btn btn-ghost" data-act="designate">定根玉台 · 指定灵根</button>' : ''}
  `;
}

function settleRoll(opts = {}, preRolled = null) {
  const meta = readCurrentMeta();
  const luckMult = rootLuckMultOf(meta);
  const root = preRolled || weightedRoot(luckMult, { adBlessed: Boolean(opts.adBlessed) });
  ui.rolledRoot = root;
  persistCreateDraft();
  showRolledRoot(root, true);
}

function rerollRoot() {
  if (ui.adBusy) return;
  const rerollsLeft = Math.max(0, rerollChargesOf(readCurrentMeta()) - (ui.rerollsSpent || 0));
  if (rerollsLeft <= 0) return;
  ui.rerollsSpent = (ui.rerollsSpent || 0) + 1;
  ui.rolledRoot = null;
  persistCreateDraft();
  $('roll-actions').innerHTML = '';
  $('roll-result').classList.add('spinning');
  $('roll-result').classList.remove('revealed');
  $('roll-grade').textContent = '重测中';
  $('roll-stats').innerHTML = '';
  $('bagua-stage').classList.add('is-spinning');
  sfx.play('click');
  spinRoll();
}

function adRerollRoot() {
  if (ui.adBusy || (ui.adRerollsUsed || 0) >= AD_REROLL_MAX_PER_CREATE) return;
  runRewardedAd('reroll_root', () => {
    ui.adRerollsUsed = (ui.adRerollsUsed || 0) + 1;
    ui.rolledRoot = null;
    persistCreateDraft();
    $('roll-actions').innerHTML = '';
    $('roll-result').classList.add('spinning');
    $('roll-result').classList.remove('revealed');
    $('roll-grade').textContent = '天机吉测中';
    $('roll-stats').innerHTML = '';
    $('bagua-stage').classList.add('is-spinning');
    sfx.play('click');
    spinRoll({ adBlessed: true });
  }, undefined, { expectOverlay: 'roll-overlay' });
}

function weightedRoot(luckMult = 1, { adBlessed = false } = {}) {
  const mult = Math.max(1, Number(luckMult) || 1);
  const pool = adBlessed ? ROOTS.filter((r) => r.grade !== '凡') : ROOTS;
  const weightOf = (r) => {
    let w = GRADE_ORDER[r.grade] >= 2 ? r.weight * mult : r.weight;
    if (adBlessed && GRADE_ORDER[r.grade] >= 3) w *= 1.5;
    return w;
  };
  const total = pool.reduce((a, r) => a + weightOf(r), 0);
  let roll = Math.random() * total;
  for (const r of pool) {
    roll -= weightOf(r);
    if (roll <= 0) return r;
  }
  return pool[0] || ROOTS[0];
}

function gradeColor(grade) {
  return {
    凡: 'var(--grade-fan, #a6acb8)',
    黄: 'var(--grade-huang, #d9c698)',
    玄: 'var(--grade-xuan, #58b98a)',
    地: 'var(--grade-di, #6cb4db)',
    天: 'var(--grade-tian, #e6b95c)',
    仙: 'var(--grade-xian, #f0715b)',
  }[grade] || 'var(--grade-tian, #e6b95c)';
}

function acceptRoot() {
  if (ui.adBusy || !ui.rolledRoot) return;
  $('roll-overlay').hidden = true;
  const name = $('input-name').value.trim() || '无名';
  startRun({
    name,
    gender: ui.gender,
    originId: ui.originId,
    rootId: ui.rolledRoot.id,
    goldenFingerId: ui.goldenFingerId,
    allocAttrs: { ...ui.allocAttrs },
    rootDesignated: ui.rootDesignated || null,
  });
}

function startRun(opts) {
  if (ui.adBusy) return;
  const seed = Number.isFinite(opts.seed) ? (opts.seed >>> 0) : ((Math.random() * 0xffffffff) >>> 0);
  store.remove(0);
  // 今日一世不清建角草稿：建角页里已花点指定的灵根、试用的机缘回来还在
  if (!opts.dailyDate) {
    store.clearCreateDraft();
    ui.rolledRoot = null;
    ui.rootDesignated = null;
    ui.rerollsSpent = 0;
    ui.adRerollsUsed = 0;
    ui.trialOrigins.clear();
    ui.trialGF.clear();
  }
  ui.lastStoryKey = '';
  game.newRun({ ...opts, seed, meta: readCurrentMeta(), jieshu: opts.dailyDate ? 0 : (ui.jieshu || 0), allocAttrs: opts.allocAttrs || null, dailyDate: opts.dailyDate || null });
  game.markSeen(Date.now());
  // 轮回遗泽已带入，清掉存档里的待领记录（置为空数组确保 mergeMeta 明确清零）；今日一世不带遗泽，也不清
  const m = store.meta();
  if (!opts.dailyDate && m?.pendingLegacy?.length) { m.pendingLegacy = []; store.saveMeta(m); }
  for (const n of game.state.legacyNotes || []) game.pushRumor(`【轮回遗泽】${n}`);
  ui.lastSnapshot = snapshotChar();
  ui.seenAchIds = new Set(Object.keys(game.state.meta.achievements || {}));
  setMobileTab('story');
  showScreen('game');
  renderAll();
  const gf = GOLDEN_FINGER_BY_ID[opts.goldenFingerId];
  toast(`觉醒：${ROOT_BY_ID[opts.rootId].name}${gf ? ` · ${gf.name}` : ''}`, 'gold');
  store.save(0, game);
}

function continueGame() {
  if (ui.adBusy) return;
  try {
    const data = store.load(0);
    if (!data) {
      $('btn-continue').hidden = true;
      toast('这个角色的存档读不出来，可以删除后重新创建');
      return;
    }
    data.state.meta = mergeMeta(store.meta(), data.state.meta);
    game.setState(data.state);
    game.accrueOffline(Date.now());
    store.save(0, game);
    ui.lastSnapshot = snapshotChar();
    ui.lastStoryKey = '';
    ui.seenAchIds = new Set(Object.keys(game.state.meta.achievements || {}));
    setMobileTab('story');
    showScreen('game');
    renderAll();
    if (game.state.scene.id === 'hub') toast('旧梦重续，接回前番时辰。');
  } catch (err) {
    console.warn('继续今生读档异常', err);
    // v9.14 不再直接删掉：挪到隔离位留着，修好后还能找回
    store.quarantine(0);
    $('btn-continue').hidden = true;
    toast('自动存档读取出错，已另行收好，请读取手动玉简或重开一世');
  }
}

function snapshotChar() {
  const c = game.state?.char;
  if (!c) return null;
  return {
    exp: Math.floor(c.exp),
    hp: Math.round(c.hp),
    mp: Math.round(c.mp),
    stones: c.stones,
    demon: Math.round(c.demon),
    realm: c.realm,
    layer: c.layer,
    reputation: c.reputation,
    lifespan: Math.floor(c.lifespan / 12),
  };
}

function fmtSignedDelta(d) {
  return `${d > 0 ? '+' : '-'}${formatNum(Math.abs(d))}`;
}

function computeDeltas(prev, curr) {
  if (!prev || !curr) return [];
  const out = [];
  if (curr.realm > prev.realm || curr.layer > prev.layer) out.push({ text: '境界突破', kind: '' });
  const dexp = curr.exp - prev.exp;
  if (dexp > 0) out.push({ text: `修为 +${formatNum(dexp)}`, kind: '' });
  const dstones = curr.stones - prev.stones;
  if (dstones !== 0) out.push({ text: `灵石 ${fmtSignedDelta(dstones)}`, kind: dstones > 0 ? '' : 'neg' });
  const dhp = curr.hp - prev.hp;
  if (Math.abs(dhp) >= 5 && curr.realm === prev.realm) out.push({ text: `气血 ${fmtSignedDelta(dhp)}`, kind: dhp > 0 ? 'jade' : 'neg' });
  const ddemon = curr.demon - prev.demon;
  if (ddemon !== 0) out.push({ text: `心魔 ${fmtSignedDelta(ddemon)}`, kind: ddemon > 0 ? 'neg' : 'jade' });
  const drep = curr.reputation - prev.reputation;
  if (drep !== 0) out.push({ text: `声望 ${fmtSignedDelta(drep)}`, kind: drep > 0 ? 'jade' : 'neg' });
  const dlife = curr.lifespan - prev.lifespan;
  if (dlife !== 0 && curr.realm === prev.realm) out.push({ text: `寿元 ${fmtSignedDelta(dlife)}年`, kind: dlife > 0 ? 'jade' : 'neg' });
  return out.slice(0, 4);
}

/* ---------------------------------- 渲染 ---------------------------------- */

function renderAll(deltas = []) {
  if (!game.state) return;
  showNewItemHints();
  // v10 本世修成大罗：生成仙身，弹出证道飞升
  if ((game.state.char?.realm || 0) >= 12 && !game.state.meta?.xian) xianPanel.ensure();
  renderMobileHud();
  renderCharPanel();
  renderSceneBanner();
  renderRumorBar();
  renderSubhubBar();
  renderStory(deltas);
  renderRightPanel();
  const c = game.state.char;
  // v8 年历：第几年、哪一章、灵气走势常驻顶栏
  const yr = worldYear(game.state);
  const era = currentWorldEra(game.state);
  const yearEl = $('top-year');
  if (yearEl.dataset.year && yearEl.dataset.year !== String(yr)) {
    yearEl.classList.remove('is-turning');
    void yearEl.offsetWidth;
    yearEl.classList.add('is-turning');
  }
  yearEl.dataset.year = String(yr);
  yearEl.textContent = `第 ${eraYearOf(yr).toLocaleString()} 年`;
  const eraEl = document.querySelector('.year-era');
  if (eraEl) eraEl.textContent = eraName(eraNoOfYear(yr));
  const season = ['春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬', '冬', '冬'][(c.age % 12 + 12) % 12];
  $('top-chapter').textContent = `${season} · 天地灵气${lingqiWord(era.lingqi)}`;
  $('top-chapter').title = '灵气越足，修行越快；灵气不够时，高境界冲不上去。';
  const dc = displayCharForHud(game.state);
  $('brand-mark').textContent = REALMS[dc.realm]?.name?.[0] || '道';
  $('turn-line').textContent = `第 ${game.state.turn} 回合 · ${Math.floor(c.age / 12)}岁`;
}

function renderSubhubBar() {
  const bar = $('subhub-bar');
  if (!bar) return;
  const s = game.state;
  const id = s?.scene?.id;
  const c = s?.char;
  const dv = s?.delve;
  const meta = {
    cave: { icon: 'cave', title: `洞府静室 · ${c.caveLevel || 1}阶`, badge: c.realm >= REALMS.length - 1 ? '大罗极境' : `月修 ${formatNum(monthlyExp(s))}`, cls: '', back: 'hub', backLabel: '← 主界' },
    lawFocus: { icon: 'book', title: '参悟大道 · 法则切换', badge: `已圆满 ${Object.values(c.laws || {}).filter((v) => Number(v) >= LAW_STAGES.length - 1).length} 道`, cls: 'jade', back: 'cave', backLabel: '← 洞府' },
    immortalTrials: { icon: 'breakthrough', title: '仙道试炼 · 问道台', badge: realmLabel(c), cls: '', back: 'cave', backLabel: '← 洞府' },
    techEquip: { icon: 'book', title: '功法', badge: `在用 ${activeTechniques(c).length}/${maxTechSlots(c.realm)}`, cls: '', back: 'cave', backLabel: '← 洞府' },
    alchemy: { icon: 'pill', title: '丹房开炉', badge: `成丹 ${s.counters?.alchemy || 0}`, cls: 'jade', back: 'cave', backLabel: '← 洞府' },
    calamityPrep: { icon: 'breakthrough', title: '大劫筹备', badge: game.state.calamity?.at ? `约 ${Math.max(0, Math.ceil((game.state.calamity.at - c.age) / 12))} 年后` : '', cls: '', back: 'cave', backLabel: '← 洞府' },
    veinCare: { icon: 'vein', title: '养脉注灵', badge: `灵脉 ${Math.round(game.state.veins?.[c.regionId] ?? 100)}%`, cls: 'jade', back: 'cave', backLabel: '← 洞府' },
    garden: { icon: 'pill', title: '药园', badge: `${(s.garden || []).filter(Boolean).length} 块在长`, cls: 'jade', back: 'cave', backLabel: '← 洞府' },
    forge: { icon: 'sword', title: '炼器房', badge: `法宝 ${c.artifactLevel || 0} 阶`, cls: '', back: 'cave', backLabel: '← 洞府' },
    alchemyBrew: { icon: 'pill', title: '开炉看火', badge: `丹毒 ${Math.round(s.char?.danDu || 0)}`, cls: 'jade', back: 'alchemy', backLabel: '← 弃炉' },
    regionHub: { icon: 'region', title: c.location, badge: `探索 ${Math.min(100, Math.round(c.regionProgress?.[c.regionId] || 0))}%`, cls: 'jade', back: 'hub', backLabel: '← 主界' },
    regionMap: { icon: 'region', title: '远行他乡', badge: `已到过 ${(c.visitedLocations || []).length}/8 处`, cls: 'jade', back: 'regionHub', backLabel: '← 五域' },
    expedition: {
      icon: 'sword',
      title: s.scene?.expView === 'shop' ? '域外军需阁' : '域外征战 · 星海边关',
      badge: `军功 ${(s.expedition?.merit || 0).toLocaleString()}`,
      cls: '',
      back: (s.scene?.expView === 'zone' || s.scene?.expView === 'shop')
        ? 'expeditionZones'
        : (s.expedition?.entryFrom === 'cave' ? 'cave' : 'regionHub'),
      backLabel: (s.scene?.expView === 'zone' || s.scene?.expView === 'shop')
        ? '← 战区'
        : (s.expedition?.entryFrom === 'cave' ? '← 洞府' : '← 五域'),
    },
    delve: { icon: 'region', title: dv?.name || '秘境探幽', badge: `第 ${dv?.floor || 1}/${dv?.maxFloor || 5} 层`, cls: 'jade', back: 'extract', backLabel: '← 撤离' },
    sectHall: { icon: 'sect', title: game.currentSectName(), badge: `${c.sectId === 'player_sect' ? '积蓄' : '贡献'} ${formatNum(c.contribution)}`, cls: '', back: 'hub', backLabel: '← 主界' },
    sectMissions: { icon: 'mission', title: '差事榜', badge: `${c.sectId === 'player_sect' ? '积蓄' : '贡献'} ${formatNum(c.contribution)}`, cls: '', back: 'sectHall', backLabel: '← 大殿' },
    sectLibrary: { icon: 'book', title: '藏经阁', badge: `${c.sectId === 'player_sect' ? '积蓄' : '贡献'} ${formatNum(c.contribution)}`, cls: '', back: 'sectHall', backLabel: '← 大殿' },
    sectTreasury: { icon: 'treasury', title: '宝库', badge: `${c.sectId === 'player_sect' ? '积蓄' : '贡献'} ${formatNum(c.contribution)}`, cls: '', back: 'sectHall', backLabel: '← 大殿' },
    sectPromote: { icon: 'promote', title: '晋升考核台', badge: `${sectRankName(c.sectId, c.sectRank || 0, c.gender)}`, cls: '', back: 'sectHall', backLabel: '← 大殿' },
    cityHub: { icon: 'city', title: '市集坊间', badge: `灵石 ${formatNum(c.stones)}`, cls: '', back: 'hub', backLabel: '← 主界' },
    market: { icon: 'city', title: `${c.location}商行`, badge: `灵石 ${formatNum(c.stones)}`, cls: '', back: 'cityHub', backLabel: '← 市集' },
    sell: { icon: 'city', title: '出售灵材', badge: `灵石 ${formatNum(c.stones)}`, cls: '', back: 'market', backLabel: '← 商行' },
    techShop: { icon: 'book', title: '书肆', badge: `灵石 ${formatNum(c.stones)}`, cls: '', back: 'cityHub', backLabel: '← 市集' },
    auction: { icon: 'treasury', title: '商会拍卖', badge: `灵石 ${formatNum(c.stones)}`, cls: '', back: 'cityHub', backLabel: '← 市集' },
    arena: { icon: 'sword', title: '问道擂台', badge: `${s.counters?.arena_win || 0} 胜`, cls: '', back: 'cityHub', backLabel: '← 市集' },
    fairHub: { icon: 'city', title: '坊间盛会', badge: `灵石 ${formatNum(c.stones)}`, cls: '', back: 'cityHub', backLabel: '← 市集' },
    grudgeBook: { icon: 'fate', title: '恩怨簿', badge: `待报 ${(s.grudges || []).filter((g) => g.status === 'owe').length} 笔`, cls: 'jade', back: 'cityHub', backLabel: '← 市集' },
    tianji: {
      icon: 'fate',
      title: { prodigy: '同境天骄榜', youth: '骨龄天骄榜', upset: '逆伐越阶榜', weapon: '神兵试剑榜', bounty: '五域通缉黑榜', multiverse: '诸天万界天骄榜' }[s.scene?.board] || '五域风云榜',
      badge: `声望 ${c.reputation}`,
      cls: 'jade',
      back: 'cityHub',
      backLabel: '← 市集',
    },
    npcHub: { icon: 'npc', title: '人脉交游', badge: `已识 ${Object.keys(s.metNpcs || {}).length} 人`, cls: 'jade', back: 'hub', backLabel: '← 主界' },
    npcDetail: { icon: 'npc', title: '人脉交游', badge: `灵石 ${formatNum(c.stones)}`, cls: 'jade', back: 'npcHub', backLabel: '← 人脉' },
  }[id];
  if (!meta || s.scene.result) {
    bar.innerHTML = '';
    return;
  }
  bar.innerHTML = `
    <button type="button" class="subhub-back" data-subhub-back="${meta.back}">${escapeHtml(meta.backLabel)}</button>
    <span class="subhub-title">${PIXEL_ICONS[meta.icon] || ''}${escapeHtml(meta.title)}</span>
    <span class="subhub-badges"><span class="subhub-badge ${meta.cls}">${escapeHtml(meta.badge)}</span></span>
  `;
}

function renderRumorBar() {
  const rumors = game.state.rumors || [];
  const bar = $('rumor-bar');
  // 三年内的新消息才挂在这里；太久没有新消息就收起，免得一条旧话一直挂着
  const at = game.state.rumorAt ?? null;
  const fresh = rumors.length && at != null && game.state.char.age - at <= 36;
  bar.textContent = fresh ? rumors[0] : '';
  bar.hidden = !fresh;
}

function renderMobileHud() {
  const c = game.state.char;
  const dc = displayCharForHud(game.state);
  const realm = REALMS[dc.realm];
  const expNeed = Number.isFinite(realm.exp) ? Math.max(1, Math.round(realm.exp * Math.pow(realm.growth, dc.layer))) : Infinity;
  const expPct = expNeed === Infinity ? 100 : Math.min(100, Math.floor((dc.exp / expNeed) * 100));
  const hpPct = Math.max(0, Math.min(100, Math.round((c.hp / Math.max(1, c.maxHp)) * 100)));
  const mpPct = Math.max(0, Math.min(100, Math.round((c.mp / Math.max(1, c.maxMp)) * 100)));
  const remain = Math.max(0, Math.floor((c.lifespan - c.age) / 12));
  const remainTxt = !Number.isFinite(c.lifespan) ? '无量' : `${formatHudNum(remain)}年`;
  const life = lifespanAlert(c);
  const lifeCls = life.level === 'critical' ? 'c-critical' : life.level === 'warn' ? 'c-warn' : '';
  $('mobile-hud').innerHTML = `
    <div class="mhud-bars">
      <div class="mhud-bar-item c-hp">
        <div class="mhud-bar-head"><span>血</span><b>${formatHudNum(c.hp)}/${formatHudNum(c.maxHp)}</b></div>
        <div class="bar hp"><i style="width:${hpPct}%"></i></div>
      </div>
      <div class="mhud-bar-item c-mp">
        <div class="mhud-bar-head"><span>灵</span><b>${formatHudNum(c.mp)}/${formatHudNum(c.maxMp)}</b></div>
        <div class="bar mp"><i style="width:${mpPct}%"></i></div>
      </div>
      <div class="mhud-bar-item c-exp">
        <div class="mhud-bar-head"><span>修</span><b>${expPct}%</b></div>
        <div class="bar exp"><i style="width:${expPct}%"></i></div>
      </div>
    </div>
    <div class="mhud-meta">
      <span class="c-gold">石 <b>${formatHudNum(c.stones)}</b></span>
      <span class="c-jade">攻 <b>${formatHudNum(game.playerAtk())}</b></span>
      <span class="${lifeCls}">寿 <b>${remainTxt}</b></span>
      <span class="c-realm">${escapeHtml(realmLabel(dc))}</span>
      ${c.demon > 0 ? `<span class="c-demon">心魔 <b>${Math.round(c.demon)}</b></span>` : ''}
    </div>
  `;
}

function renderSceneBanner() {
  const node = game.currentNode();
  const theme = sceneThemeFor(node, game.state);
  const c = game.state.char;
  pixelStage.setScene({
    theme,
    realm: c.realm,
    rootId: c.rootId,
    sectId: c.sectId,
    petId: c.petId,
    enemyId: game.state.combat?.enemy?.id || null,
    tribStage: game.state.tribulation?.stage || 1,
  });
  const moodMap = {
    combat: 'crimson', tribulation: 'violet', wild: 'jade', delve: 'jade',
    market: 'amber', auction: 'amber', breakthrough: 'inner', ascend: 'ascend', fall: 'fall',
  };
  fxCanvas.setMood(moodMap[theme.kind] || 'gold');
  $('scene-kicker').textContent = kickerFor(node);
  // 地区实景的说明里已带地名，不再重复拼一次
  $('scene-banner-loc').textContent = theme.kind === c.regionId ? theme.caption : `${c.location} · ${theme.caption}`;

  const hud = $('scene-combat-hud');
  const banner = $('scene-banner');
  if (game.state.scene.id === 'combat' && game.state.combat) {
    const cb = game.state.combat;
    const pct = Math.max(0, Math.min(100, Math.round((cb.hp / cb.maxHp) * 100)));
    const intent = cb.intent || { kind: 'strike', label: '常规攻伐' };
    const extraTag = cb.counterReady ? '蓄势待发' : cb.domainTurns > 0 ? `领域（余 ${cb.domainTurns} 合）` : '';
    hud.hidden = false;
    banner.classList.add('has-hud');
    hud.innerHTML = `
      <div class="combat-hud-row">
        <b>敌手 · ${escapeHtml(cb.enemy.name)}</b>
        <span>气血 ${formatNum(Math.max(0, cb.hp))} / ${formatNum(cb.maxHp)} · 第 ${cb.turn} 合</span>
      </div>
      <div class="bar hp"><i style="width:${pct}%"></i></div>
      <div class="combat-intent ${intent.kind === 'heavy' && !intent.hidden ? 'is-heavy' : ''}">
        <span>意图：${escapeHtml(intent.label)}</span>
        ${extraTag ? `<b>${escapeHtml(extraTag)}</b>` : ''}
      </div>
    `;
  } else if (game.state.scene.id === 'tribulation' && game.state.tribulation) {
    const t = game.state.tribulation;
    hud.hidden = false;
    banner.classList.add('has-hud');
    const totalOrbs = t.total || 3;
    const compactOrb = totalOrbs > 5;
    hud.innerHTML = `
      <div class="combat-hud-row">
        <b>天劫雷阵 · ${c.realm >= 12 ? '大罗无量劫' : c.realm === 11 ? '天人五衰劫' : c.realm === 10 ? '不朽金仙劫' : `${REALMS[c.realm]?.name || ''}之劫`}</b>
        <span>第 ${t.stage} / ${totalOrbs} 重天雷</span>
      </div>
      <div class="trib-steps${compactOrb ? ' is-compact' : ''}">
        ${Array.from({ length: totalOrbs }, (_, i) => i + 1).map((n) => {
          const orbLabel = compactOrb
            ? (totalOrbs >= 9 ? (n === t.stage ? `${n}雷` : `${n}`) : (n < t.stage ? `${n}渡` : n === t.stage ? `${n}雷` : `${n}重`))
            : (n < t.stage ? `第${n}重 · 已渡` : n === t.stage ? `第${n}重 · 聚雷` : `第${n}重`);
          return `<div class="trib-orb ${n < t.stage ? 'is-done' : n === t.stage ? 'is-now' : ''}">${orbLabel}</div>`;
        }).join('')}
      </div>
    `;
  } else {
    hud.hidden = true;
    banner.classList.remove('has-hud');
    hud.innerHTML = '';
  }
}

function kickerFor(node) {
  if (!node) return '五域';
  const id = node.id;
  if (id === 'hub') return game.state.char.location;
  if (id === 'cave' || id === 'techEquip' || id === 'alchemy' || id === 'alchemyBrew' || id === 'forge' || id === 'garden' || id === 'veinCare' || id === 'calamityPrep' || id === 'lawFocus' || id === 'immortalTrials') return '洞府修行';
  if (id === 'regionHub' || id === 'regionMap') return '五域行走';
  if (id === 'expedition') return '域外征战';
  if (id === 'delve') return '秘境探幽';
  if (id === 'faceSlap') return game.state.faceSlap?.stage === 'elder' ? '护短风波' : '遇事交锋';
  if (id === 'sectHall' || id === 'sectMissions' || id === 'sectLibrary' || id === 'sectTreasury' || id === 'sectPromote') return game.currentSectName();
  if (id === 'cityHub' || id === 'tianji' || id === 'techShop' || id === 'arena') return '市集坊间';
  if (id === 'fairHub') return '坊间盛会';
  if (id === 'grudgeBook') return '恩怨簿';
  if (id === 'npcHub' || id === 'npcDetail') return '人脉交游';
  if (id === 'combat') return '斗法';
  if (id === 'tribulation') return '天劫';
  if (id === 'breakthrough') return '叩关破境';
  if (id === 'auction') return '商会拍卖';
  if (id === 'market' || id === 'sell') return '灵材商行';
  if (id === 'recruit') return '投身门户';
  if (id === 'reviveOffer') return '一线生机';
  if (id === 'ending') return '此生终章';
    if (node.history) return node.history.domain ? `${DOMAIN_NAMES[node.history.domain]}大事` : '天下大事';
  return node.pool === 'sect' ? '门户' : node.pool === 'inner' ? '静修' : node.pool === 'story' ? '因缘' : '见闻';
}

/** v10.0.1 第一次拿到的道具：顶上提示一句用途，详细的在储物袋里。 */
function showNewItemHints() {
  const q = game.state?.newItemHints;
  if (!Array.isArray(q) || !q.length) return;
  game.state.newItemHints = [];
  const c = game.state.char;
  const defs = q.map((id) => ITEM_BY_ID[id]).filter(Boolean);
  if (!defs.length) return;
  if (defs.length === 1) toast(`新得「${defs[0].name}」：${itemUsageShort(defs[0], c)}`, 'gold');
  else toast(`新得 ${defs.map((d) => `「${d.name}」`).join('')}，用途在储物袋里看`, 'gold');
}

/** v10.0.4 问题反馈：报错时带上的现场信息。 */
function reportContext() {
  const s = game.state;
  const c = s?.char;
  const meta = store.meta() || {};
  return {
    screen: ['title', 'create', 'game'].find((k) => !$(`${k}-screen`)?.hidden) || '',
    char: c ? { name: c.name, realm: realmLabel(c), age: Math.floor((c.age || 0) / 12), scene: s.scene?.id || '' } : null,
    runs: meta.runs || 0,
    xian: meta.xian ? { realm: meta.xian.realm, layer: meta.xian.layer } : null,
  };
}

function wireFeedback() {
  installErrorReporting({ getContext: reportContext });
  const on = server.status().phase !== 'off' || Boolean(document.querySelector('meta[name="wendao-api-base"]')?.getAttribute('content'));
  if ($('menu-feedback')) $('menu-feedback').hidden = !on;
  if ($('btn-feedback-title')) $('btn-feedback-title').hidden = !on;
  const openFb = () => { $('feedback-status').textContent = ''; $('feedback-overlay').hidden = false; breadcrumb('打开问题反馈'); };
  $('menu-feedback')?.addEventListener('click', () => { $('menu-overlay').hidden = true; openFb(); });
  $('btn-feedback-title')?.addEventListener('click', openFb);
  $('feedback-send')?.addEventListener('click', async () => {
    const text = $('feedback-text').value.trim();
    if (text.length < 2) { $('feedback-status').textContent = '先写一两句遇到了什么'; return; }
    const btn = $('feedback-send');
    btn.disabled = true;
    $('feedback-status').textContent = '正在发送……';
    const r = await sendFeedback(text, { getContext: reportContext, getSave: $('feedback-save').checked ? () => store.exportBundle() : null });
    btn.disabled = false;
    if (r.ok) {
      $('feedback-text').value = '';
      $('feedback-status').textContent = `已收到，编号 ${r.id}。谢谢你！`;
      toast(`反馈已送到，编号 ${r.id}`, 'gold');
    } else {
      $('feedback-status').textContent = r.reason;
    }
  });
}

function renderBagMarkup() {
  const c = game.state.char;
  if (!c.inventory.length) {
    return '<p class="empty-tip">储物袋是空的。可到市集坊间购买丹药，或在外出历练时搜寻。</p>';
  }
  return `<div class="bag-list">${c.inventory.map((it) => {
    const def = ITEM_BY_ID[it.id];
    // v10.0.14 装备可以自己换：没戴的显示「换上」，戴着的是自己选的显示「改回自动」，自动戴着的显示「佩戴中」
    const slot = def?.equip ? gearSlotOf(def) : null;
    const worn = slot ? equippedGearBonuses(c).slots?.[slot] : null;
    const gearBtn = slot ? (worn?.id !== it.id ? '换上' : worn.picked ? '改回自动' : '') : '';
    const usable = Boolean(def?.use || def?.technique || gearBtn);
    const btnText = gearBtn || (def?.technique ? '参悟' : def?.type === '符箓' ? '激活' : '服用');
    return `
      <div class="bag-item">
        <div class="bag-item-meta">
          <b>${escapeHtml(def?.name || it.id)}${it.qty > 1 ? ` ×${it.qty}` : ''}</b>
          <span>${escapeHtml(def?.desc || '')}${def ? `<br><em class="bag-effect">用途：${escapeHtml(itemUsageText(def, c))}</em>` : ''}</span>
        </div>
        ${usable
          ? `<button type="button" class="bag-use-btn" data-use-item="${it.id}">${btnText}</button>`
          : `<span class="bag-badge">${slot && worn?.id === it.id ? '佩戴中' : escapeHtml(def?.type || '物品')}</span>`}
      </div>`;
  }).join('')}</div>`;
}

function renderCharPanel() {
  const c = game.state.char;
  const dc = displayCharForHud(game.state);
  const root = ROOT_BY_ID[c.rootId];
  const realm = REALMS[dc.realm];
  const sect = c.sectId ? SECT_BY_ID[c.sectId] : null;
  const rankName = sect ? (sectRankName(c.sectId, c.sectRank || 0, c.gender)) : '散修';
  const region = REGION_BY_ID[c.regionId] || REGION_BY_ID.qingniu;
  const regionProg = Math.min(100, Math.round(c.regionProgress?.[region.id] || 0));
  const gf = c.goldenFingerId ? GOLDEN_FINGER_BY_ID[c.goldenFingerId] : null;
  const pet = c.petId ? PET_BY_ID[c.petId] : null;
  const expNeed = Number.isFinite(realm.exp) ? Math.max(1, Math.round(realm.exp * Math.pow(realm.growth, dc.layer))) : Infinity;
  const expPct = expNeed === Infinity ? 100 : Math.min(100, Math.floor((dc.exp / expNeed) * 100));
  const lifePct = Math.min(100, Math.floor((c.age / Math.max(1, c.lifespan)) * 100));

  const attrs = Object.entries(c.attrs)
    .map(([k, v]) => `<div class="attr"><span>${k}</span><b>${Math.round(v)}</b></div>`)
    .join('');

  const realmQualityLines = [];
  for (let r = 1; r < REALMS.length; r++) {
    const qid = r === 1 ? (c.daoBaseQuality || c.realmQualities?.[1]) : r === 2 ? (c.goldenCoreQuality || c.realmQualities?.[2]) : c.realmQualities?.[r];
    const qDef = getRealmQualityDef(r, qid);
    if (qDef) {
      const qCls = qDef.tier >= 4 ? 'q-tier-high' : qDef.tier >= 3 ? 'q-tier-mid' : 'q-tier-low';
      realmQualityLines.push(`<div class="stat-line"><span>${REALM_QUALITY_LABELS[r]}</span><b class="${qCls}">${escapeHtml(qDef.name)}（×${qDef.mult.toFixed(2)}）</b></div>`);
    }
  }
  const qMultTotal = qualityMultiplier(c);
  const lawTags = Object.entries(c.laws || {})
    .filter(([, lvl]) => lvl > 0)
    .map(([id, lvl]) => `<span class="tag gold">${escapeHtml(LAW_BY_ID[id]?.name || id)} · ${LAW_STAGES[lvl]}</span>`)
    .join('');

  const activeSet = new Set(activeTechniques(c).map((t) => t.id));
  const conflict = techAlignmentConflict(c);
  const life = lifespanAlert(c);
  const lifeBarCls = life.level === 'critical' ? 'is-critical' : life.level === 'warn' ? 'is-warn' : '';
  const tBonus = titleBonuses(c);
  const titles = (c.titles || []).slice(-6).map((t) => `<span class="tag gold">${escapeHtml(t)}</span>`).join('');
  const techs = (c.techniques || []).map((t) => {
    const on = activeSet.has(t.id);
    return `<span class="tag ${on ? 'gold' : 'jade'}" title="${on ? '在用' : '未用'}">${on ? '★' : ''}${escapeHtml(t.name)}</span>`;
  }).join('');
  const buffs = [];
  if (game.state.buffs?.majorEpiphany) buffs.push(`<span class="tag gold">重大顿悟·${escapeHtml(game.state.buffs.majorEpiphany.title || '明心')}（破灵气+12%）</span>`);
  if (game.state.buffs?.adBreakBless) buffs.push('<span class="tag gold">天机护道（冲关+15% · 底蕴+10）</span>');
  if (game.state.buffs?.postReviveBless) buffs.push('<span class="tag gold">劫后余生（冲关+15% · 雷威-12%）</span>');
  if (game.state.buffs?.permBreakBonus) buffs.push(`<span class="tag gold">逆命破境 +${Math.round(game.state.buffs.permBreakBonus)}%</span>`);
  if (game.state.buffs?.breakBonus) buffs.push(`<span class="tag gold">破境 +${Math.round(game.state.buffs.breakBonus)}%</span>`);
  if (game.state.buffs?.shield) buffs.push(`<span class="tag jade">护心金光 ×${game.state.buffs.shield}</span>`);
  if (game.state.buffs?.escape) buffs.push(`<span class="tag jade">神行遁符 ×${game.state.buffs.escape}</span>`);
  const goal = activeDaoGoal(game.state);
  const era = currentWorldEra(game.state);

  const friendByRelKey = new Map();
  // 原典人物优先占用 relationKey，防止榜单好友偶发覆盖原典称谓
  for (const def of NPCS) {
    if (def?.relationKey) friendByRelKey.set(def.relationKey, def);
  }
  for (const def of getAllFriendDefs(game.state)) {
    if (def?.relationKey && !friendByRelKey.has(def.relationKey)) friendByRelKey.set(def.relationKey, def);
  }
  const spouseDef = c.spouseNpcId ? NPCS.find((n) => n.id === c.spouseNpcId) : null;
  const spouseHasOwnRel = Boolean(spouseDef && (c.relations?.[spouseDef.relationKey] || 0) !== 0);
  const rels = Object.entries(c.relations || {})
    .filter(([k, v]) => v !== 0 && !(k === '道侣' && spouseHasOwnRel))
    .map(([k, v]) => {
      const fDef = (k === '道侣' && spouseDef) ? spouseDef : friendByRelKey.get(k);
      const snap = fDef ? liveNpcSnapshot(game.state, fDef.id, { persist: false }) : null;
      const spouseTag = snap?.isSpouse ? ' · 道侣' : '';
      const label = snap
        ? `${snap.name}${spouseTag}（${snap.deceased ? '已故' : `${snap.age}岁·${snap.realmStr}`}）`
        : k;
      return `<div class="stat-line"><span>${escapeHtml(label)}</span><b>${v > 0 ? `+${v}` : v}</b></div>`;
    })
    .join('');

  $('char-panel').innerHTML = `
    <div class="rail-head"><h3>人物</h3><span class="rail-sub">${c.gender} · ${c.originId ? originName(c.originId) : ''} · 第${game.state.meta.cycle || 1}世</span></div>
    <div class="char-header">
      <canvas id="char-portrait" class="char-portrait" width="44" height="44" aria-label="像素角色像"></canvas>
      <div>
        <h2 class="char-name">${escapeHtml(c.name)}</h2>
        <div class="char-sub">${realmLabel(dc)}<span class="dot">·</span><span style="color:${gradeColor(root?.grade)}">${root?.name || '凡体'}</span><span class="dot">·</span>${c.sectId ? `${escapeHtml(game.currentSectName())}·${c.sectId === 'player_sect' ? '开山祖师' : rankName}` : '散修'}</div>
      </div>
    </div>

    <div class="meter">
      <div class="meter-top"><span>修为</span><b>${Number.isFinite(expNeed) ? `${formatNum(dc.exp)} / ${formatNum(expNeed)}` : '已到极境'}</b></div>
      <div class="bar exp"><i style="width:${expPct}%"></i></div>
    </div>
    <div class="meter">
      <div class="meter-top"><span>气血</span><b>${formatNum(c.hp)} / ${formatNum(c.maxHp)}</b></div>
      <div class="bar hp"><i style="width:${Math.max(0, Math.min(100, (c.hp / Math.max(1, c.maxHp)) * 100))}%"></i></div>
    </div>
    <div class="meter">
      <div class="meter-top"><span>灵力</span><b>${formatNum(c.mp)} / ${formatNum(c.maxMp)}</b></div>
      <div class="bar mp"><i style="width:${Math.max(0, Math.min(100, (c.mp / Math.max(1, c.maxMp)) * 100))}%"></i></div>
    </div>
    ${c.demon > 0 ? `
    <div class="meter">
      <div class="meter-top"><span>心魔</span><b>${Math.round(c.demon)} / 100</b></div>
      <div class="bar demon"><i style="width:${c.demon}%"></i></div>
    </div>` : ''}
    <div class="meter">
      <div class="meter-top"><span>寿元${life.level !== 'ok' ? `（${life.level === 'critical' ? '大限将至' : '寿元不多'}）` : ''}</span><b class="${life.level === 'critical' ? 'c-critical' : life.level === 'warn' ? 'c-warn' : ''}">${formatNum(Math.floor(c.age / 12))} / ${formatNum(Math.floor(c.lifespan / 12))} 岁</b></div>
      <div class="bar life ${lifeBarCls}"><i style="width:${lifePct}%"></i></div>
    </div>

    <div class="panel-block">
      <h4>战力与根基</h4>
      <div class="stat-line"><span>攻 / 术 / 防</span><b style="color:var(--gold)">${formatNum(game.playerAtk())} / ${formatNum(game.playerSpellAtk())} / ${formatNum(game.playerDef())}</b></div>
            <div class="stat-line"><span>在用功法</span><b style="${conflict.conflict ? 'color:var(--cinnabar)' : ''}">${activeSet.size} / ${maxTechSlots(c.realm)} 部${conflict.conflict ? '（正邪相冲）' : ''}</b></div>
      <div class="stat-line"><span>洞府聚灵阵</span><b>${c.caveLevel || 1} 阶（修炼 +${Math.round(((c.caveLevel || 1) - 1) * 18)}%${CAVE_LINGQI_BONUS[c.caveLevel || 1] ? ` · 聚灵 +${CAVE_LINGQI_BONUS[c.caveLevel || 1]}` : ''}）</b></div>
      <div class="stat-line" title="${escapeHtml(AURA_STANCES[c.auraStance || 'normal']?.desc || '')}"><span>修为外露</span><b style="display:flex;align-items:center;gap:0.35rem">${escapeHtml(AURA_STANCES[c.auraStance || 'normal']?.name || '如实显露')}${c.auraStance === 'hide' ? `（显${escapeHtml(perceivedRealmLabel(c))}）` : ''}<button type="button" class="bag-use-btn" data-cycle-stance="1" style="padding:0.12rem 0.48rem;font-size:0.72rem">切换</button></b></div>
      <div class="stat-note">${escapeHtml(AURA_STANCES[c.auraStance || 'normal']?.desc || '')}</div>
      ${realmQualityLines.join('')}
      ${realmQualityLines.length >= 2 ? `<div class="stat-line"><span>各境根基总成</span><b style="color:var(--gold)">×${qMultTotal.toFixed(2)}</b></div>` : ''}
      <div class="stat-line"><span>所在地</span><b>${escapeHtml(region.name)}（${regionProg}%）</b></div>
    </div>

    ${!game.state.flags?.finished ? `<div class="panel-block">
      <h4>眼下</h4>
      <div class="goal-card ${goal.priority === 'critical' ? 'is-critical' : goal.priority === 'warn' ? 'is-warn' : ''}">
        <b>${escapeHtml(goal.label)}</b>
        <span>${escapeHtml(goal.detail)}</span>
      </div>
    </div>` : ''}

    ${gf ? `<div class="panel-block"><h4>随身机缘</h4><div class="gf-pill-card"><b>${escapeHtml(gf.name)}（${escapeHtml(gfStatusText(game.state) || gf.tag)}）</b><span>${escapeHtml(gfCurrentPerk(game.state) || gf.perk)}</span></div></div>` : ''}

    <div class="panel-block">
      <h4>六项资质</h4>
      <div class="attr-grid">${attrs}</div>
    </div>

    <div class="panel-block">
      <h4>身家法宝</h4>
      <div class="stat-line"><span>本命法宝</span><b style="color:var(--gold)">${escapeHtml(c.artifactName || '无名青锋')} (+${c.artifactLevel || 0})</b></div>
      ${pet ? `<div class="stat-line"><span>伴生灵兽</span><b style="color:var(--jade)">${escapeHtml(pet.name)}（${c.petLevel || 1}阶）</b></div>` : ''}
      <div class="stat-line"><span>灵石</span><b>${formatNum(c.stones)}</b></div>
      <div class="stat-line"><span>声望</span><b>${formatNum(c.reputation)}</b></div>
      <div class="stat-line"><span>业力</span><b>${formatNum(c.karma)}</b></div>
      ${c.sectId ? `<div class="stat-line"><span>${c.sectId === 'player_sect' ? '门户积蓄' : '门户贡献'}</span><b>${formatNum(c.contribution)}</b></div>` : ''}
      ${c.injuries ? `<div class="stat-line"><span>伤势</span><b style="color:var(--cinnabar)">${c.injuries}</b></div>` : ''}
    </div>

    ${lawTags ? `<div class="panel-block"><h4>天地法则</h4><div class="tag-row">${lawTags}</div></div>` : ''}
    ${buffs.length ? `<div class="panel-block"><h4>护持</h4><div class="tag-row">${buffs.join('')}</div></div>` : ''}
    ${techs ? `<div class="panel-block"><h4>功法传承</h4><div class="tag-row">${techs}</div></div>` : ''}
    ${rels ? `<div class="panel-block"><h4>红尘羁绊</h4>${rels}</div>` : ''}
    ${titles ? `<div class="panel-block"><h4>名号${tBonus.atk || tBonus.speed || tBonus.lifespan ? `（攻+${Math.round(tBonus.atk * 100)}% 速+${Math.round(tBonus.speed * 100)}%）` : ''}</h4><div class="tag-row">${titles}</div></div>` : ''}
  `;

  renderPixelPortrait($('char-portrait'), c);
}

function renderRightPanel() {
  const c = game.state.char;
  const bagWrap = $('right-bag-wrap');
  bagWrap.innerHTML = `
    <div class="rail-head" style="margin-bottom:0.55rem">
      <h3>储物袋</h3>
      <span class="rail-sub">${c.inventory.length} 种</span>
    </div>
    ${renderBagMarkup()}
  `;

  const list = $('log-list');
  const toolsWrap = $('log-tools-wrap');
  const allEntries = (game.state.log || []).slice().reverse();
  const shown = ui.logExpand ? allEntries : allEntries.slice(0, 24);
  if (toolsWrap) {
    toolsWrap.innerHTML = allEntries.length > 0
      ? `<button type="button" class="mini" data-log-act="toggle">${ui.logExpand ? '仅看近期(24)' : `展开全部(${allEntries.length})`}</button>
         <button type="button" class="mini" data-log-act="export">导出传记</button>`
      : '';
  }
  if (!shown.length) {
    list.innerHTML = `<li><b>踏入仙途 · 初抵${escapeHtml(c.location)}</b><time>${ageLabel(c.age)}</time></li>`;
  } else {
    list.innerHTML = shown
      .map((l) => `<li><b>${escapeHtml(l.t)}</b><time>${ageLabel(l.at)}</time></li>`)
      .join('');
  }
  $('log-sub').textContent = `${Math.floor(c.age / 12)}岁 · ${allEntries.length}条`;
}

function originStart(o) {
  const parts = [];
  const attrs = Object.entries(o.attrs || {}).map(([k, v]) => `${k}${v > 0 ? '+' : ''}${v}`);
  if (attrs.length) parts.push(attrs.join(' '));
  if (o.stones) parts.push(`灵石 ${o.stones}`);
  const items = {};
  for (const id of o.items || []) items[id] = (items[id] || 0) + 1;
  for (const [id, n] of Object.entries(items)) parts.push(`${ITEM_BY_ID[id]?.name || id}${n > 1 ? `×${n}` : ''}`);
  return `起始：${parts.join(' · ')}`;
}

function originName(id) {
  return ORIGINS.find((o) => o.id === id)?.name || '';
}

function renderStory(deltas = []) {
  const text = game.currentBodyText();
  const node = game.currentNode();
  const s = game.state;
  const storyKey = `${s?.scene?.id || ''}:${s?.scene?.board || ''}:${s?.scene?.expView || ''}:${s?.scene?.zoneId || ''}:${Boolean(s?.scene?.result)}:${s?.turn || 0}`;
  const storyChanged = ui.lastStoryKey !== storyKey;
  if (storyChanged) ui.lastStoryKey = storyKey;

  $('scene-title').textContent = node?.title || '';
  $('delta-strip').innerHTML = deltas
    .map((d) => `<span class="delta-pill ${d.kind}">${escapeHtml(d.text)}</span>`)
    .join('');

  $('scene-lines').innerHTML = (game.state.scene.result?.lines || [])
    .filter(Boolean)
    .map((l) => `<span>${escapeHtml(l)}</span>`)
    .join('');

  renderLifeReview(node);
  const hasLadder = renderLadderBoard(node);
  const el = $('scene-text');
  el.hidden = hasLadder;
  // 按段落排：段与段之间留半行，不再用整行空白隔开
  const rawText = String(text || '');
  el.innerHTML = hasLadder
    ? ''
    : rawText.split(/\n{2,}/).filter((para) => para.trim()).map((para) => `<p>${escapeHtml(para)}</p>`).join('');
  // 子菜单没有正文时不留空框（标题已在上方导航条里）
  const empty = !hasLadder && !rawText.trim() && !(game.state.scene.result?.lines || []).length && !deltas.length;
  $('story-scroll').classList.toggle('is-empty', empty);
  const isCombat = Boolean(node?.id === 'combat' && !game.state.scene.result);
  const isEnding = Boolean(node?.id === 'ending' && !game.state.scene.result);
  // 剧情/事件/结果阅读态：压缩上方横幅并限制选项区高度，把充足视野留给正文阅读（斗法拆出独立 .is-combat）
  const isReading = !empty && !hasLadder && !isCombat && !isEnding && (
    Boolean(game.state.scene.result)
    || (!node?.hub && !node?.subhub && (rawText.length >= 80 || node?.id === 'faceSlap'))
    || (node?.id === 'cave' && rawText.length >= 140)
  );
  const storyEl = document.querySelector('.story');
  storyEl?.classList.toggle('is-reading', isReading);
  storyEl?.classList.toggle('is-combat', isCombat);
  storyEl?.classList.toggle('is-ending', isEnding);
  storyEl?.classList.toggle('is-ladder', hasLadder);
  if (!hasLadder) {
    el.classList.remove('is-reveal');
    void el.offsetWidth;
    el.classList.add('is-reveal');
  }
  renderChoices({ empty, hasLadder, isReading, isCombat, isEnding, rawLen: rawText.length });
  if (storyChanged) {
    const sc = $('story-scroll');
    if (sc) sc.scrollTop = 0;
    const dock = $('story-dock');
    if (dock) dock.scrollTop = 0;
  }
}

function safeParseJsonAttr(raw) {
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}

/** v9.4 榜单一体化界面事件委托（顶部 Tab 切榜 + 行内挑战/守榜/结交/拜访）。 */
function wireLadderBoard() {
  const box = $('ladder-board');
  if (!box) return;
  box.addEventListener('click', (e) => {
    if (ui.adBusy || !game.state || game.state.flags?.finished || game.state.scene?.id !== 'tianji' || game.state.scene?.result) return;
    const tabBtn = e.target.closest('[data-lb-tab]');
    if (tabBtn) {
      const prev = snapshotChar();
      const res = game.act_openTianji({ params: { board: tabBtn.dataset.lbTab } });
      handleResult(res, prev);
      return;
    }
    const defBtn = e.target.closest('[data-lb-defend]');
    if (defBtn && !defBtn.disabled) {
      const prev = snapshotChar();
      const res = game.act_ladderDefend();
      handleResult(res, prev);
      return;
    }
    const chBtn = e.target.closest('[data-lb-challenge]');
    if (chBtn && !chBtn.disabled) {
      const prev = snapshotChar();
      const params = safeParseJsonAttr(chBtn.dataset.lbChallenge);
      const res = game.act_ladderChallenge({ params });
      handleResult(res, prev);
      return;
    }
    const bfBtn = e.target.closest('[data-lb-befriend]');
    if (bfBtn && !bfBtn.disabled) {
      const prev = snapshotChar();
      const params = safeParseJsonAttr(bfBtn.dataset.lbBefriend);
      const res = game.act_befriendRival({ params });
      handleResult(res, prev);
      return;
    }
    const visBtn = e.target.closest('[data-lb-visit]');
    if (visBtn) {
      const prev = snapshotChar();
      const res = game.act_openNpc({ params: { npcId: visBtn.dataset.lbVisit } });
      handleResult(res, prev);
    }
  });
}

/** 渲染五域榜单一体化界面：顶部 Tab 切换 + 排名卡片 + 每行独立挑战/结交/拜访与人物实时成长。 */
function renderLadderBoard(node) {
  const box = $('ladder-board');
  if (!box) return false;
  const lv = node?.id === 'tianji' && !game.state.scene.result ? node.ladderView : null;
  if (!lv) {
    box.hidden = true;
    box.innerHTML = '';
    return false;
  }
  box.hidden = false;

  const tabsHtml = lv.tabs.map((t) => `
    <button type="button" class="lb-tab${t.active ? ' is-active' : ''}" data-lb-tab="${escapeHtml(t.id)}" role="tab" aria-selected="${t.active ? 'true' : 'false'}">
      <span>${escapeHtml(t.label)}</span>
      ${t.badge ? `<em class="lb-tab-badge${t.badgeDanger ? ' is-danger' : ''}">${escapeHtml(t.badge)}</em>` : ''}
    </button>
  `).join('');

  const defendHtml = lv.summary.defendAction
    ? `<button type="button" class="lb-btn is-gold" data-lb-defend="1" ${lv.summary.defendAction.disabled ? 'disabled' : ''} title="${escapeHtml(lv.summary.defendAction.hint)}">${escapeHtml(lv.summary.defendAction.label)}</button>`
    : '';

  const rowsHtml = lv.rows.length
    ? lv.rows.map((row) => {
      const rankCls = row.isPlayer
        ? 'is-player'
        : row.isBounty
          ? 'is-bounty'
          : row.rankNum === 1
            ? 'is-gold'
            : row.rankNum <= 3
              ? 'is-silver'
              : '';
      const rowCls = [
        'lb-row',
        row.isPlayer ? 'is-player' : '',
        row.isFriend ? 'is-friend' : '',
        row.isLegacy ? 'is-legacy' : '',
      ].filter(Boolean).join(' ');

      const pills = [];
      if (row.ageText) pills.push(`<span class="lb-pill">${escapeHtml(row.ageText)}</span>`);
      if (row.realmStr) pills.push(`<span class="lb-pill is-realm">${escapeHtml(row.realmStr)}</span>`);
      if (row.tag) {
        const tagCls = row.isLegacy ? 'is-legacy' : row.tag.includes('破境') ? 'is-grow' : '';
        pills.push(`<span class="lb-pill ${tagCls}">${escapeHtml(row.tag)}</span>`);
      }
      if (row.statusBadge && !row.isPlayer) {
        const stCls = row.isFriend ? 'is-friend' : (row.statusBadge.includes('已') ? 'is-done' : 'is-warn');
        pills.push(`<span class="lb-pill ${stCls}">${escapeHtml(row.statusBadge)}</span>`);
      }

      const expBar = row.isFriend && row.friendExpPct != null
        ? `<div class="lb-fexp" title="好友当前小境进境 ${row.friendExpPct}%"><span class="lb-fexp-lbl">成长 ${row.friendExpPct}%</span><span class="lb-fexp-bar"><i style="width:${Math.min(100, Math.max(4, row.friendExpPct))}%"></i></span></div>`
        : '';

      const actions = [];
      if (!row.isPlayer) {
        if (row.canChallenge) {
          actions.push(`<button type="button" class="lb-btn${row.challengeDanger ? ' is-danger' : ' is-gold'}" data-lb-challenge="${escapeHtml(JSON.stringify(row.challengeParams))}" ${row.challengeDisabled ? 'disabled' : ''} title="${escapeHtml(row.challengeHint || '')}">${escapeHtml(row.challengeLabel)}</button>`);
        }
        if (row.isFriend && row.friendId) {
          if (row.friendDeceased) {
            actions.push(`<button type="button" class="lb-btn is-ghost-jade" data-lb-visit="${escapeHtml(row.friendId)}" title="前往墓前祭奠故人、启阅绝笔遗物">祭奠</button>`);
          } else {
            actions.push(`<button type="button" class="lb-btn is-jade" data-lb-visit="${escapeHtml(row.friendId)}" title="前往故人页面拜访、论道、助破或并肩探秘">拜访</button>`);
          }
        } else if (row.canBefriend) {
          actions.push(`<button type="button" class="lb-btn is-ghost-jade" data-lb-befriend="${escapeHtml(JSON.stringify(row.befriendParams))}" ${row.befriendDisabled ? 'disabled' : ''} title="${escapeHtml(row.befriendHint || '一月 · 互留玉简收入「故人」，持续演算年岁与修为成长')}">${escapeHtml(row.befriendDisabled ? '已满8人' : '结交')}</button>`);
        }
      }

      return `
        <div class="${rowCls}">
          <div class="lb-rank ${rankCls}">${escapeHtml(row.rankLabel)}</div>
          <div class="lb-info">
            <div class="lb-name-line">
              <strong class="lb-name">${escapeHtml(row.name)}</strong>
              <span class="lb-sect">${escapeHtml(row.sectName || '')}</span>
            </div>
            <div class="lb-pills">${pills.join('')}</div>
            ${row.extraLine ? `<div class="lb-extra">${escapeHtml(row.extraLine)}</div>` : ''}
            ${expBar}
          </div>
          ${actions.length ? `<div class="lb-acts">${actions.join('')}</div>` : ''}
        </div>
      `;
    }).join('')
    : '<p class="lb-empty">此榜眼下暂无可挑战席位。</p>';

  const archiveHtml = lv.archive?.length
    ? `<div class="lb-sub-card"><div class="lb-sub-title">历代骨龄封碑录</div><ul>${lv.archive.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul></div>`
    : '';
  const rumorsHtml = lv.rumors?.length
    ? `<div class="lb-sub-card"><div class="lb-sub-title">近期五域风闻</div><ul>${lv.rumors.map((rm) => `<li>${escapeHtml(rm.replace(/^·\s*/, ''))}</li>`).join('')}</ul></div>`
    : '';

  box.innerHTML = `
    <div class="lb-tabs" role="tablist" aria-label="五域榜单分类">${tabsHtml}</div>
    <div class="lb-head">
      <div class="lb-head-main">
        <div class="lb-rank-now"><b>${escapeHtml(lv.summary.myRankText)}</b><span>${escapeHtml(lv.summary.subtitle)}</span></div>
        <div class="lb-power">${escapeHtml(lv.summary.powerText)}${lv.summary.friendSlotText ? ` · ${escapeHtml(lv.summary.friendSlotText)}` : ''}</div>
      </div>
      ${defendHtml ? `<div class="lb-head-act">${defendHtml}</div>` : ''}
    </div>
    ${lv.summary.scopeNote ? `<div class="lb-notice is-legacy">${escapeHtml(lv.summary.scopeNote)}</div>` : ''}
    ${lv.summary.alertText ? `<div class="lb-notice is-alert">${escapeHtml(lv.summary.alertText)}</div>` : ''}
    <div class="lb-list">${rowsHtml}</div>
    ${lv.quote ? `<div class="lb-quote">${escapeHtml(lv.quote)}</div>` : ''}
    ${archiveHtml}
    ${rumorsHtml}
  `;
  return true;
}

/** 结局画面上方的一世评定：评等、总分、七项分、死因、生平、总评。数据在 finishEnding 时就已算好。 */
function renderLifeReview(node) {
  const box = $('life-review');
  const rv = node?.id === 'ending' ? node.review : null;
  if (!rv) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  const best = rv.prevBest;
  const bestNote = best
    ? (rv.total > best.total ? `历世新高（此前最高 ${best.total} 分）` : `历世最高 ${best.total} 分（第 ${best.cycle} 世）`)
    : '';
  const rows = rv.lines.map((l) => {
    const pct = Math.max(0, Math.min(100, (l.score / l.max) * 100));
    return `<li class="lr-row">
      <span class="lr-name">${escapeHtml(l.name)}</span>
      <span class="lr-bar" aria-hidden="true"><i style="width:${pct.toFixed(1)}%"></i></span>
      <span class="lr-val">${Math.round(l.score)}<small>/${l.max}</small></span>
      <span class="lr-fact">${escapeHtml(l.fact)}</span>
    </li>`;
  }).join('');
  const timeline = (rv.timeline || []).map((n) => `<li><span class="lr-year">第 ${n.year} 年</span><span>${escapeHtml(n.text)}</span></li>`).join('');
  const last = rv.lastScene
    ? `<div class="lr-last"><div class="lr-sub">临终${rv.lastScene.title ? ` · ${escapeHtml(rv.lastScene.title)}` : ''}</div>${String(rv.lastScene.text).split(/\n{2,}/).filter((p) => p.trim()).map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>`
    : '';
  const kr = node.karmaReport || null;
  const runAchKarma = node.runAchKarma || 0;
  const doubledBonus = node.doubledBonus || 0;
  const curPts = game.state?.meta?.karmaPoints ?? (store.meta()?.karmaPoints || 0);
  const unlocks = node.unlocks || [];
  let karmaHtml = '';
  if (kr) {
    const chips = (kr.items || []).map((it) => `<span class="lr-kchip">${escapeHtml(it.label)} <b>+${it.pts}</b></span>`);
    if (doubledBonus > 0) chips.push(`<span class="lr-kchip is-mult">视频加领 <b>+${doubledBonus}</b></span>`);
    if (runAchKarma > 0) chips.push(`<span class="lr-kchip is-mult">此生成就另获 <b>+${runAchKarma}</b></span>`);
    if (kr.total > 0 && (kr.jieshuMult || 1) > 1) chips.push(`<span class="lr-kchip is-mult">劫数倍率 <b>×${kr.jieshuMult.toFixed(2)}</b></span>`);
    if (kr.total > 0 && (kr.rateMult || 1) > 1) chips.push(`<span class="lr-kchip is-mult">轮回印记 <b>×${kr.rateMult.toFixed(2)}</b></span>`);
    const note = kr.repeatRun
      ? '此世已结算过基础积分（读档重走仅计新收录结局奖励）'
      : kr.earlyBingjie
        ? '入世不足 5 载且未筑基即主动重来，此世不计轮回点'
        : '';
    let nearGoalHint = '';
    const adBonus = adKarmaBonus(kr.total);
    if (node.canDoubleKarma && isAdAvailable() && kr.total > 0) {
      const mNow = readCurrentMeta();
      const candidates = [];
      for (const g of GOLDEN_FINGERS) {
        if (!goldenFingerUnlocked(mNow, g.id) && GF_UNLOCKS[g.id]?.cost) {
          candidates.push({ name: `金手指「${g.name}」`, cost: GF_UNLOCKS[g.id].cost });
        }
      }
      for (const o of ORIGINS) {
        if (!originUnlocked(mNow, o.id) && ORIGIN_UNLOCKS[o.id]?.cost) {
          candidates.push({ name: `出身「${o.name}」`, cost: ORIGIN_UNLOCKS[o.id].cost });
        }
      }
      for (const u of META_UPGRADES) {
        const lv = metaUpgradeLevel(mNow, u.id);
        if (lv < u.maxLevel) {
          const cNext = metaUpgradeCost(u.id, lv + 1);
          if (cNext > 0) candidates.push({ name: `特权「${u.name}」第${lv + 1}级`, cost: cNext });
        }
      }
      const reachable = candidates
        .filter((x) => curPts < x.cost && curPts + adBonus >= x.cost)
        .sort((a, b) => b.cost - a.cost)[0];
      if (reachable) {
        nearGoalHint = `看视频再领 +${adBonus} 点，即可直接永久解锁${reachable.name}（需 ${reachable.cost} 点）！`;
      }
    }
    const doubleBtn = node.canDoubleKarma && isAdAvailable()
      ? `<button type="button" class="btn btn-primary btn-sm" data-ad-double="1">看视频 · 再领一半（+${adBonus}）</button>`
      : (doubledBonus > 0 ? '<span class="shop-done">✓ 已加领</span>' : '');
    karmaHtml = `
      <div class="lr-karma-card">
        <div class="lr-karma-head">
          <div>
            <div class="lr-karma-kicker">此生轮回积分结算</div>
            <div class="lr-karma-total">+${kr.total + doubledBonus} <small>轮回点</small></div>
          </div>
          <div class="lr-karma-wallet">
            <span>现有可用 <b>${curPts}</b> 点</span>
            ${doubleBtn}
            <button type="button" class="btn btn-primary-outline btn-sm" data-open-shop="unlocks">前往轮回宝阁</button>
          </div>
        </div>
        ${chips.length ? `<div class="lr-karma-items">${chips.join('')}</div>` : ''}
        ${nearGoalHint ? `<div class="lr-karma-unlocks">${escapeHtml(nearGoalHint)}</div>` : ''}
        ${note ? `<div class="lr-karma-note">${escapeHtml(note)}</div>` : ''}
        ${unlocks.length ? `<div class="lr-karma-unlocks">里程碑免费解锁：${escapeHtml(unlocks.join('、'))}</div>` : ''}
      </div>`;
  }
  // v9.12：轮回点结算（含「看视频 · 再领一半」）放到最上面，小屏手机不用往下滑就能看到
  box.innerHTML = `
    ${karmaHtml}
    <div class="lr-head">
      <div class="lr-seal" aria-hidden="true">${escapeHtml(rv.grade.mark)}</div>
      <div class="lr-head-main">
        <div class="lr-kicker">一世评定</div>
        <div class="lr-score"><b>${rv.total}</b><span>/ 100</span></div>
        <div class="lr-title">${escapeHtml(rv.grade.name)} · ${escapeHtml(rv.epithet)}</div>
      </div>
    </div>
    <p class="lr-cause"><b>${escapeHtml(rv.causeLabel)}</b> · 第 ${rv.year} 年 · 享年 ${rv.age} 岁 · ${escapeHtml(rv.realm)}${bestNote ? `<span class="lr-best">${escapeHtml(bestNote)}</span>` : ''}</p>
    <div class="lr-sub">总评</div>
    <p class="lr-summary">${escapeHtml(rv.summary)}</p>
    <div class="lr-sub">各项得分</div>
    <ul class="lr-lines">${rows}</ul>
    ${timeline ? `<div class="lr-sub">生平</div><ol class="lr-timeline">${timeline}</ol>` : ''}
    ${last}
    <div class="lr-sub lr-ending-head">结局 · ${escapeHtml(node.title || '')}</div>`;
}

function choiceIconFor(ch) {
  const map = {
    breakthrough: 'breakthrough', revisitGate: 'breakthrough',
    openCave: 'cave', cultivate: 'cave', seclusion: 'cave', smartCultivate: 'cave', longSeclusion: 'cave', comprehend: 'book', openLawFocus: 'book', setMainLaw: 'book', openImmortalTrials: 'breakthrough', openXian: 'breakthrough', startImmortalTrial: 'sword', settle: 'pill', openAlchemy: 'pill', brewRecipe: 'pill', brewStep: 'pill', brewRepeat: 'pill', alchemy: 'pill', refine: 'sword', openForge: 'sword', openGarden: 'pill', gardenPlant: 'pill', gardenHarvest: 'pill', openVeinCare: 'vein', veinInfuse: 'vein', openCalamityPrep: 'breakthrough', calamityPrep: 'breakthrough', upgradeCave: 'vein', feedPet: 'npc', preach: 'fate', recruitDisciple: 'sect', openTechEquip: 'book', toggleTechEquip: 'book', autoEquipTech: 'book', bottleRipen: 'pill', bloodCultivate: 'art', foundSect: 'sect', bingjie: 'fate', leaveEvent: 'flee',
    openRegion: 'region', regionExplore: 'region', regionHunt: 'sword', regionVein: 'vein', secretRealm: 'region', openRegionMap: 'region', gotoRegion: 'region', openExpedition: 'sword', expeditionAction: 'sword', expeditionReset: 'fate', expeditionBuy: 'treasury', startDelve: 'region', delveStep: 'sword', delveExtract: 'flee',
    openSectHall: 'sect', sectRecruit: 'sect', joinSect: 'sect', upgradePlayerSect: 'vein', collectTribute: 'treasury',
    openSectMissions: 'mission', runSectMission: 'mission', sectTask: 'mission',
    openSectLibrary: 'book', buySectManual: 'book',
    openSectTreasury: 'treasury', buySectTreasury: 'treasury',
    sectVein: 'vein', openSectPromote: 'promote', sectPromote: 'promote',
    openCity: 'city', market: 'city', buyItem: 'city', sellMenu: 'city', sellItem: 'city', sellBulkLow: 'treasury', openTechShop: 'book', buyWorldTech: 'book', auction: 'treasury', bidItem: 'treasury', auctionBait: 'fate', auctionSalvage: 'treasury', openArena: 'sword', arenaFight: 'sword', openTianji: 'fate', ladderChallenge: 'sword', ladderDefend: 'sword',
    cityEncounter: 'city', openFair: 'treasury', fairPlay: 'treasury', openGrudgeBook: 'fate', grudgeRevenge: 'sword', cycleAuraStance: 'guard', faceSlapResolve: 'sword',
    openNpcHub: 'npc', meetNpc: 'npc', openNpc: 'npc', npcChat: 'npc', npcGift: 'treasury', npcSpar: 'sword', npcTeach: 'book', npcBond: 'npc',
    befriendRival: 'npc', npcSwearFriend: 'npc', npcHelpBreak: 'breakthrough', npcCoopExplore: 'region', npcMourn: 'fate',
    fate: 'fate',
    adRevive: 'breakthrough', declineRevive: 'fate',
    adLifespanExtend: 'breakthrough', adBreakBless: 'breakthrough', adTribShield: 'guard', claimOffline: 'treasury',
    combatAttack: 'sword', combatSpell: 'spell', combatArt: 'art', combatGuard: 'guard', combatTalisman: 'spell', combatDomain: 'breakthrough', combatPill: 'pill', combatFlee: 'flee',
  };
  const key = map[ch.action];
  return key ? PIXEL_ICONS[key] : null;
}

function stripOuterParens(str) {
  let s = String(str || '').trim();
  while (s.length >= 2) {
    const first = s[0];
    const last = s[s.length - 1];
    const isFull = first === '（' && last === '）';
    const isHalf = first === '(' && last === ')';
    if (!isFull && !isHalf) break;
    const openCh = first;
    const closeCh = last;
    let depth = 0;
    let wrapsAll = true;
    for (let i = 0; i < s.length - 1; i++) {
      if (s[i] === openCh) depth += 1;
      else if (s[i] === closeCh) depth -= 1;
      if (depth === 0) { wrapsAll = false; break; }
    }
    if (!wrapsAll) break;
    s = s.slice(1, -1).trim();
  }
  return s;
}

function formatChoiceReason(rawReason, hint = '') {
  if (!rawReason) return '';
  let clean = stripOuterParens(rawReason);
  if (!clean || (clean === '暂不可用' && hint)) return '';
  if (hint && hint.includes(clean)) return '';
  // 将内部嵌套括号拍平为间隔号，杜绝「（灵石不足（需 15,000））」双层括号
  clean = clean.replace(/\s*[（(]([^）)]+)[）)]/g, ' · $1');
  return `${hint ? ' ' : ''}<span class="reason">（${escapeHtml(clean)}）</span>`;
}

function renderChoices(layoutCtx = {}) {
  const wrap = $('choices');
  wrap.innerHTML = '';
  let list = game.choices();
  const curNode = game.currentNode();
  const isLadderUi = Boolean(curNode?.id === 'tianji' && curNode?.ladderView && !game.state.scene.result);
  if (isLadderUi) {
    // 一体化榜单界面已在正文区承载全部切榜/挑战/结交操作，底栏只保留简洁返回键
    list = list.filter((ch) => ch.action === 'openCity');
  }
  const gridScenes = new Set(['hub', 'cave', 'regionHub', 'sectHall', 'cityHub', 'npcHub', 'recruit', 'combat']);
  // 上方导航条已有「← 主界」时，列表里重复的「回主界 / 出洞府」不再显示
  const backOnBar = !game.state.scene.result && $('subhub-bar')?.querySelector('[data-subhub-back="hub"]');
  if (backOnBar) list = list.filter((ch) => ch.action !== 'backHub');
  const isHubGrid = gridScenes.has(game.state.scene.id) && !game.state.scene.result && list.length > 3;
  const { empty = false, hasLadder = false, isReading = false, isCombat = false, isEnding = false, rawLen = 0 } = layoutCtx;
  const isSubCrowded = !empty && !hasLadder && !isReading && !isCombat && !isEnding && (
    (!isHubGrid && list.length >= 4)
    || (Boolean(curNode?.subhub) && (rawLen >= 70 || list.length >= 6))
  );
  document.querySelector('.story')?.classList.toggle('is-sub-crowded', isSubCrowded);

  wrap.classList.toggle('is-hub-grid', isHubGrid);
  wrap.classList.toggle('is-dense', isHubGrid && list.length > 8);
  wrap.classList.toggle('is-many', !isHubGrid && list.length >= 5);
  wrap.classList.toggle('is-ending-grid', game.state.scene.id === 'ending' && !game.state.scene.result);
  list.forEach((ch, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice' + (ch.effect === 'primary' || ch.effect === 'highlight' ? ' is-primary' : '') + (ch.effect === 'quick' ? ' is-quick' : '') + (ch.urgent ? ' is-urgent' : '');
    btn.disabled = Boolean(ch.disabled);
    btn.dataset.index = String(ch.index);
    const reason = ch.disabled ? formatChoiceReason(ch.reason, ch.hint) : '';
    const iconSvg = choiceIconFor(ch);
    btn.innerHTML = `
      ${iconSvg ? `<span class="choice-icon" aria-hidden="true">${iconSvg}</span>` : `<span class="num">${i + 1}</span>`}
      <span class="choice-main">
        <span class="label">${escapeHtml(ch.label)}</span>
        ${ch.hint ? `<span class="hint">${escapeHtml(ch.hint)}${reason}</span>` : reason ? `<span class="hint">${reason}</span>` : ''}
      </span>
      <span class="arrow" aria-hidden="true">▶</span>`;
    btn.addEventListener('click', () => pick(ch.index));
    wrap.appendChild(btn);
  });
}

function ageLabel(months) {
  return `${Math.floor(months / 12)}岁 · ${(months % 12) + 1}月`;
}

// 这些操作之后，像素画面里的人物从左边走进画面
const WALK_ACTIONS = new Set(['regionExplore', 'explore', 'travel', 'travelTo', 'cityEncounter', 'openCity', 'openRegion']);
async function pick(index) {
  if (ui.adBusy) return;
  const prev = snapshotChar();
  const ch = game.choices().find((c) => c.index === index);
  if (ch) breadcrumb(`选「${ch.label}」`);
  if (ch?.action === 'openXian') { sfx.play('click'); xianPanel.open(); return; }
  // v10.0.18 兵解会立刻结束这一世，先确认（玩家反馈误触）
  if (ch?.action === 'bingjie') {
    const ok = await confirmInGame(`${ch.label}？\n这一世会立刻结束并结算，结束后不能回到这一世。`, ch.label, '再想想');
    if (!ok) return;
    if (ui.adBusy || !game.choices().some((c) => c.index === index && c.action === 'bingjie')) return;
  }
  const res = game.choose(index);
  if (ch && WALK_ACTIONS.has(ch.action)) pixelStage.triggerAction('walk');
  handleResult(res, prev);
}

function handleResult(res, prev = null) {
  if (res?.error) { toast(res.error); return; }
  if (res?.reincarnate) { startReincarnation(res.meta); return; }
  if (res?.needAd === 'revive') { triggerAdRevive(prev); return; }
  if (res?.needAd === 'lifespan_extend') { triggerAdLifespanExtend(prev); return; }
  if (res?.needAd === 'breakthrough_bless') { triggerAdBreakBless(); return; }
  if (res?.needAd === 'tribulation_shield') { triggerAdTribShield(); return; }
  if (res?.needAd === 'offline_double') { triggerAdOfflineDouble(); return; }

  const curr = snapshotChar();
  const deltas = computeDeltas(prev || ui.lastSnapshot, curr);
  ui.lastSnapshot = curr;

  const fx = game.state.scene.result?.fx || game.state.scene.fx || null;
  if (game.state.scene.fx) delete game.state.scene.fx;
  if (fx) {
    triggerScreenFx(fx);
    fxCanvas.burst(fx);
    pixelStage.triggerFx(fx);
    sfx.play(fx);
  } else if (curr && prev && (curr.realm > prev.realm || curr.layer > prev.layer)) {
    triggerScreenFx('breakthrough');
    fxCanvas.burst('breakthrough');
    pixelStage.triggerFx('breakthrough');
    sfx.play('breakthrough');
  } else {
    sfx.play('click');
  }

  if (game.state.flags.finished) {
    const merged = mergeMeta(game.state.meta, store.meta());
    game.state.meta = merged;
    game.meta = merged;
    store.saveMeta(merged);
  }
  // 终局页保留 0 号自动槽（直至点击转世或开启下一世再清除），防止手机端看加领广告被系统回收重载丢整世遗泽
  store.save(0, game);
  const wasEndingPick = prev && game.state.scene?.id === 'ending' && !game.state.scene?.result;
  renderAll(deltas);
  announceNewAchievements();
  if (!wasEndingPick) scrollStory();
}

function scrollStory() {
  const sc = $('story-scroll');
  if (sc) sc.scrollTop = 0;
  const dock = $('story-dock');
  if (dock) dock.scrollTop = 0;
  updateDockMore();
}

/*
 * v10.0.12 按钮区放不下时，底部显示「下面还有」：手机上不显示滚动条，玩家看不出能往下滑，
 * 以为按钮没了（论坛反馈：远行他乡、面板加点「被顶掉找不到」）。滑到底就收起。
 */
function updateDockMore() {
  const dock = $('story-dock');
  if (!dock) return;
  const more = dock.scrollHeight - dock.clientHeight - dock.scrollTop > 6;
  dock.classList.toggle('has-more', more);
  // v10.0.17 提示写明下面还有几项（玩家把露半截的按钮当成「被挡住」）
  if (more) {
    const edge = dock.getBoundingClientRect().bottom - 4;
    const hidden = [...dock.querySelectorAll('button')].filter((b) => b.offsetParent && b.getBoundingClientRect().bottom > edge).length;
    const text = hidden > 0 ? `往下滑还有 ${hidden} 项` : '往下滑还有';
    if (dock.dataset.more !== text) dock.dataset.more = text;
  }
}
function wireDockMore() {
  const dock = $('story-dock');
  if (!dock) return;
  dock.addEventListener('scroll', () => updateDockMore(), { passive: true });
  try { new ResizeObserver(() => updateDockMore()).observe(dock); } catch { /* 老手机没有就只靠滚动和换页时更新 */ }
  try { new MutationObserver(() => requestAnimationFrame(updateDockMore)).observe(dock, { childList: true, subtree: true }); } catch { /* 同上 */ }
  addEventListener('resize', () => updateDockMore());
}

function announceNewAchievements() {
  const meta = game.state.meta.achievements || {};
  const ids = Object.keys(meta);
  if (!ui.seenAchIds) { ui.seenAchIds = new Set(ids); return; }
  const newly = ids.filter((id) => !ui.seenAchIds.has(id));
  if (newly.length) {
    newly.sort((a, b) => (Number(meta[b]) || 0) - (Number(meta[a]) || 0));
    const latest = ACHIEVEMENTS.find((a) => a.id === newly[0]);
    if (latest) {
      toast(`道途留名 · ${latest.name}${newly.length > 1 ? ` 等 ${newly.length} 项` : ''}`, 'gold');
      sfx.play('chime');
    }
    for (const id of newly) ui.seenAchIds.add(id);
  }
}

function triggerAdRevive(prev = null) {
  const snapRunId = game.state?.runId;
  runRewardedAd('revive', () => {
    const r = game.applyAdRevive();
    if (r?.error) { toast(r.error); return; }
    ui.lastSnapshot = snapshotChar();
    triggerScreenFx('breakthrough');
    fxCanvas.burst('breakthrough');
    pixelStage.triggerFx('breakthrough');
    sfx.play('breakthrough');
    store.save(0, game);
    renderAll();
    scrollStory();
    toast('逆天改命成功！满血满蓝复原，保住本世修为与宝物', 'gold');
  }, '视频未看完，未能触发逆天改命——可重试或选择顺应天命', { expectRunId: snapRunId, expectSceneId: 'reviveOffer' });
}

function triggerAdLifespanExtend(prev = null) {
  const snapRunId = game.state?.runId;
  const snapScene = game.state?.scene?.id;
  runRewardedAd('lifespan_extend', () => {
    const r = game.applyAdLifespanExtend();
    if (r?.error) { toast(r.error); return; }
    const curr = snapshotChar();
    const deltas = computeDeltas(prev || ui.lastSnapshot, curr);
    ui.lastSnapshot = curr;
    triggerScreenFx('breakthrough');
    fxCanvas.burst('breakthrough');
    pixelStage.triggerFx('breakthrough');
    sfx.play('breakthrough');
    store.save(0, game);
    renderAll(deltas);
    scrollStory();
    toast(`向天借寿成功！续命 +${r.extendYears} 年并回满状态`, 'gold');
  }, '视频未看完，未能借寿——大限告急时仍可重试', { expectRunId: snapRunId, expectSceneId: snapScene });
}

function triggerAdBreakBless() {
  const snapRunId = game.state?.runId;
  runRewardedAd('breakthrough_bless', () => {
    const r = game.applyAdBreakBless();
    if (r?.error) { toast(r.error); return; }
    triggerScreenFx('breakthrough');
    fxCanvas.burst('breakthrough');
    sfx.play('chime');
    store.save(0, game);
    renderAll();
    toast('天机护道已启：本次叩关成算 +15% · 底蕴 +10 · 首两重劫雷 -15%', 'gold');
  }, '视频未看完，未开启天机护道——仍可直接冲关或重试', { expectRunId: snapRunId, expectSceneId: 'breakthrough' });
}

function triggerAdTribShield() {
  const snapRunId = game.state?.runId;
  runRewardedAd('tribulation_shield', () => {
    const r = game.applyAdTribShield();
    if (r?.error) { toast(r.error); return; }
    triggerScreenFx('heal');
    fxCanvas.burst('heal');
    sfx.play('heal');
    store.save(0, game);
    renderAll();
    toast('紫霄护道已启：回血 45% + 回蓝 35%，本重雷威 -30%', 'gold');
  }, '视频未看完，未开启紫霄护道——可重试或继续渡劫', { expectRunId: snapRunId, expectSceneId: 'tribulation' });
}

function triggerAdOfflineDouble() {
  const snapRunId = game.state?.runId;
  runRewardedAd('offline_double', () => {
    const r = game.act_claimOffline({ params: { rewarded: true } });
    if (r?.error) { toast(r.error); return; }
    sfx.play('chime');
    store.save(0, game);
    renderAll();
    toast('洞府积蓄领了双份', 'gold');
  }, '视频未看完，没有加领——可以重试，或点「领取」先领一份', { expectRunId: snapRunId, expectSceneId: 'hub' });
}

/* ---------------- v9.13 每日机缘：签到与今日一世 ---------------- */
function dailySpecToday() {
  return dailyLifeSpec(todayKey(), { roots: ROOTS, origins: ORIGINS, goldenFingers: GOLDEN_FINGERS });
}

function renderDaily() {
  const box = $('daily-body');
  if (!box) return;
  const meta = readCurrentMeta();
  const st = checkinStatus(meta);
  const unit = dailyUnit(meta);
  const cells = CHECKIN_REWARDS.map((n, i) => {
    const d = i + 1;
    const done = st.claimed ? d <= st.day : d < st.day;
    const today = d === st.day;
    return `<div class="daily-cell${done ? ' is-done' : ''}${today ? ' is-today' : ''}${d === 7 ? ' is-big' : ''}"><span>${d === 7 ? '七日' : `第${d}天`}</span><b>+${n * unit}</b><i>${done ? '已领' : today ? '今日' : ''}</i></div>`;
  }).join('');
  const adBtn = st.claimed && !st.adDone && isAdAvailable()
    ? `<button type="button" class="btn btn-primary-outline btn-sm" data-daily-ad="1">看视频 · 再领一份 +${st.reward}</button>` : '';
  const spec = dailySpecToday();
  const parked = store.parked();
  const best = dailyLifeBest(meta);
  const hist = (meta.dailyLife?.history || []).slice(-7);
  const histCells = hist.length
    ? `<div class="daily-cap">近七日成绩</div><div class="daily-hist">${hist.map((x) => `<div class="daily-hist-cell${x.date === todayKey() ? ' is-today' : ''}"><span>${escapeHtml(x.date.slice(5).replace('-', '/'))}</span><b>${x.best}</b></div>`).join('')}</div>`
    : '';
  const rootDef = ROOT_BY_ID[spec.rootId];
  const origin = ORIGINS.find((o) => o.id === spec.originId)?.name || spec.originId;
  const gf = GOLDEN_FINGER_BY_ID[spec.goldenFingerId]?.name || spec.goldenFingerId;
  const parkedHtml = parked ? `<div class="daily-park"><span>收着的一世</span><b>${escapeHtml(parked.state.char?.name || '无名')} · ${escapeHtml(realmLabel(parked.state.char))}</b><button type="button" class="btn btn-ghost btn-sm" data-daily-unpark="1">回到那一世</button></div>` : '';
  box.innerHTML = `
    <div class="shop-card daily-card${st.claimed ? ' is-open' : ''}">
      <div class="shop-card-top"><b>每日签到</b><span class="shop-tag">${st.claimed ? `今日已领 · 连签 ${st.streak} 天` : `连签第 ${st.streak} 天`}</span></div>
      <p>七天一轮，越往后越多，断一天从头来。每份按你一世最多拿过的轮回点折算。</p>
      <div class="daily-cells">${cells}</div>
      <div class="shop-foot">
        <button type="button" class="btn btn-primary btn-sm" data-daily-claim="1" ${st.claimed ? 'disabled' : ''}>${st.claimed ? '今天已领' : `领取 +${st.reward} 轮回点`}</button>
        ${adBtn}
      </div>
    </div>
    <div class="shop-card daily-card">
      <div class="shop-card-top"><b>今日一世</b><span class="shop-tag">今日最佳 ${best == null ? '—' : `${best} 分`}</span></div>
      <p>人人同一手牌，看你能走多远。不带天赋、遗泽、劫数；今天第一次走完，另得 2～5 份签到奖励（分数越高越多）。</p>
      <div class="daily-spec">
        <span class="roll-stat">${escapeHtml(spec.name)} · ${spec.gender}</span>
        <span class="roll-stat" style="color:${gradeColor(rootDef?.grade)}">${escapeHtml(rootDef?.name || spec.rootId)}</span>
        <span class="roll-stat">${escapeHtml(origin)}</span>
        <span class="roll-stat">${escapeHtml(gf)}</span>
      </div>
      ${histCells}
      ${parkedHtml}
      <div class="shop-foot">
        <span class="shop-mile">正在玩的那一世会先收好，走完自动接回</span>
        <button type="button" class="btn btn-primary btn-sm" data-daily-life="1">开始今日一世</button>
      </div>
    </div>`;
}

function openDaily() {
  renderDaily();
  $('daily-overlay').hidden = false;
}

async function startDailyLife() {
  if (!(await accountReady())) return;
  const auto = store.load(0);
  const parked = store.parked();
  if (auto && !auto.state?.flags?.finished) {
    const name = auto.state.char?.name || '无名';
    if (auto.state.flags?.dailyLife) {
      const ok = await confirmInGame(`今日一世（${name}）还没走完，重新开始会放弃这一局。要重来吗？`, '重新开始');
      if (!ok) return;
    } else if (!parked) {
      const ok = await confirmInGame(`当前这一世（${name}）会先替你收好，今日一世走完就接着玩，什么都不会少。`, '开始今日一世');
      if (!ok) return;
      store.park();
    } else {
      const ok = await confirmInGame(`已经收着一世（${parked.state.char?.name || '无名'}），只能收一份。开始今日一世会覆盖当前这一世（${name}）。要继续吗？可以先到游戏里存一份手动玉简。`, '开始今日一世');
      if (!ok) return;
    }
  }
  const spec = dailySpecToday();
  $('daily-overlay').hidden = true;
  startRun({ seed: spec.seed, name: spec.name, gender: spec.gender, originId: spec.originId, rootId: spec.rootId, goldenFingerId: spec.goldenFingerId, dailyDate: todayKey() });
  toast(`今日一世：${spec.name}，人人同一个开局`, 'gold');
}

function wireDaily() {
  $('btn-daily')?.addEventListener('click', () => { if (ui.adBusy) return; sfx.play('click'); openDaily(); });
  $('daily-body')?.addEventListener('click', (e) => {
    if (ui.adBusy) return;
    if (e.target.closest('button[data-daily-claim]')) {
      const m = readCurrentMeta();
      const r = claimCheckin(m);
      if (!r.ok) { toast(r.reason); return; }
      commitMeta(m);
      sfx.play('chime');
      toast(`每日机缘：轮回点 +${r.amount}（连签 ${r.streak} 天）${r.xianDx ? `，仙身道行 +${r.xianDx}` : ''}`, 'gold');
      renderDaily();
      return;
    }
    if (e.target.closest('button[data-daily-ad]')) {
      runRewardedAd('daily_checkin', () => {
        const m = readCurrentMeta();
        const r = claimCheckinAdBonus(m);
        if (!r.ok) { toast(r.reason); return; }
        commitMeta(m);
        sfx.play('chime');
        toast(`每日机缘加领：轮回点 +${r.amount}`, 'gold');
        renderDaily();
      });
      return;
    }
    if (e.target.closest('button[data-daily-life]')) { startDailyLife(); }
    if (e.target.closest('button[data-daily-unpark]')) { resumeParkedLife(); }
  });
}

/** 回到今日一世之前收起来的那一世（今日一世没走完就放弃这一局）。 */
async function resumeParkedLife() {
  const parked = store.parked();
  if (!parked) { renderDaily(); return; }
  const auto = store.load(0);
  if (auto && !auto.state?.flags?.finished) {
    const what = auto.state.flags?.dailyLife ? '今日一世这一局' : `当前这一世（${auto.state.char?.name || '无名'}）`;
    const ok = await confirmInGame(`回到「${parked.state.char?.name || '无名'}」会放弃${what}。要回去吗？`, '回到那一世');
    if (!ok) return;
  }
  if (!store.unpark()) { toast('收着的那一世读不出来'); renderDaily(); return; }
  $('daily-overlay').hidden = true;
  continueGame();
}

function startReincarnation(meta) {
  const merged = mergeMeta(meta, store.meta());
  store.saveMeta(merged);
  // v9.13 今日一世走完：把收起来的那一世接回来，直接接着玩
  const wasDaily = Boolean(store.load(0)?.state?.flags?.dailyLife);
  if (wasDaily && store.parked()) {
    store.remove(0);
    if (store.unpark()) {
      game.state = null;
      game.meta = merged;
      continueGame();
      const back = store.load(0);
      toast(`今日一世走完了，接着玩「${back?.state?.char?.name || '原来那一世'}」`, 'gold');
      return;
    }
  }
  store.remove(0);
  const keepDraft = wasDaily; // 今日一世之前建角页里的草稿（含已花点指定的灵根）留着
  if (!keepDraft) store.clearCreateDraft();
  game.meta = merged;
  game.state = null;
  ui.rolledRoot = null;
  ui.rootDesignated = null;
  ui.originId = null;
  ui.rerollsSpent = 0;
  ui.adRerollsUsed = 0;
  ui.trialOrigins.clear();
  ui.trialGF.clear();
  ui.allocAttrs = {};
  ui.lastSnapshot = null;
  ui.lastStoryKey = '';
  $('btn-roll').disabled = true;
  document.querySelectorAll('.origin-card').forEach((c) => {
    c.classList.remove('is-active');
    c.setAttribute('aria-checked', 'false');
  });
  if (keepDraft) restoreCreateDraft();
  $('create-hint').textContent = `第 ${merged.cycle || 1} 世 · 轮回点 ${merged.karmaPoints || 0}。重选出身与随身机缘，再入一世。`;
  renderTalents();
  seedTitleMeta();
  showScreen('create');
  sfx.play('breakthrough');
  renderCreateChoices();
  toast('魂识重归第一年青石渡口，轮回手札仍在。', 'gold');
}

/* ---------------------------------- 移动端导航 / 储物使用 ---------------------------------- */

function setMobileTab(tab) {
  if (tab === 'codex') { openCodex(); return; }
  ui.mobileTab = tab;
  $('game-screen').dataset.mobileTab = tab;
  document.querySelectorAll('#mobile-nav .mnav-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.mtab === tab);
  });
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function wireMobileNav() {
  const navIconMap = { story: 'cave', char: 'char', bag: 'bag', log: 'log', codex: 'codex' };
  document.querySelectorAll('#mobile-nav .mnav-btn').forEach((btn) => {
    const glyph = btn.querySelector('.mnav-glyph');
    const icon = PIXEL_ICONS[navIconMap[btn.dataset.mtab]];
    if (glyph && icon) glyph.innerHTML = icon;
  });

  $('mobile-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('.mnav-btn');
    if (!btn) return;
    sfx.play('click');
    setMobileTab(btn.dataset.mtab);
  });

  $('subhub-bar')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-subhub-back]');
    if (!btn || !game.state || ui.adBusy) return;
    const prev = snapshotChar();
    const dest = btn.dataset.subhubBack;
    if (dest === 'extract') {
      const res = game.act_delveExtract();
      handleResult(res, prev);
      return;
    }
    const routes = {
      hub: () => game.act_backHub(),
      cave: () => game.act_openCave(),
      regionHub: () => game.act_openRegion(),
      expeditionZones: () => game.act_openExpedition({ params: { expView: 'zones' } }),
      sectHall: () => game.act_openSectHall(),
      cityHub: () => game.act_openCity(),
      market: () => game.act_marketBack(),
      npcHub: () => game.act_openNpcHub(),
      alchemy: () => { if (game.state) game.state.brew = null; return game.act_openAlchemy(); },
    };
    const res = (routes[dest] || routes.hub)();
    handleResult(res, prev);
  });

  $('log-tools-wrap')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-log-act]');
    if (!btn || !game.state) return;
    if (btn.dataset.logAct === 'toggle') {
      ui.logExpand = !ui.logExpand;
      renderRightPanel();
    } else if (btn.dataset.logAct === 'export') {
      const c = game.state.char;
      const header = `《这仙我修定了》修仙传记 · ${c.name}（${realmLabel(c)} · ${Math.floor(c.age / 12)}岁）\n========================================\n`;
      const body = (game.state.log || []).map((l) => `[${ageLabel(l.at)}] ${l.t}`).join('\n');
      const blob = new Blob([header + body], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wendao-biography-${c.name}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast('修仙传记已导出', 'gold');
    }
  });

  $('char-panel')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cycle-stance]');
    if (!btn || !game.state || game.state.flags.finished || ui.adBusy) return;
    if (['faceSlap', 'combat', 'tribulation', 'ending', 'reviveOffer'].includes(game.state.scene?.id)) {
      toast('此刻交锋或渡劫正紧，暂不可切换修为外露');
      return;
    }
    sfx.play('click');
    const info = game.act_cycleAuraStance({ params: { silent: true } });
    renderAll();
    if (info && !info.error) toast(`修为外露：${info.name}`, 'gold');
    store.save(0, game);
  });

  $('right-bag-wrap').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-use-item]');
    if (!btn || !game.state || game.state.flags.finished || ui.adBusy) return;
    const prev = snapshotChar();
    const res = game.useInventoryItem(btn.dataset.useItem);
    if (res?.error) { toast(res.error); return; }
    const curr = snapshotChar();
    const deltas = computeDeltas(prev, curr);
    ui.lastSnapshot = curr;
    if (res.fx) {
      triggerScreenFx(res.fx);
      fxCanvas.burst(res.fx);
      sfx.play(res.fx);
    }
    store.save(0, game);
    renderAll(deltas);
    announceNewAchievements();
    toast(res.lines?.join(' · ') || '已使用', 'gold');
  });
}

/* ---------------------------------- 顶栏 / 弹层 ---------------------------------- */

function wireTopbar() {
  $('btn-sound').addEventListener('click', () => {
    const on = sfx.toggle();
    syncPreferenceButtons();
    toast(on ? '音效已开' : '音效已关');
  });
  $('btn-save').addEventListener('click', () => {});
  // 手机顶栏只留年份和菜单；存读档、音效收进菜单
  $('menu-load').addEventListener('click', () => { $('menu-overlay').hidden = true; leaveCurrentLife(); seedTitleMeta(); showScreen('title'); openRoles(); });
  $('menu-sound').addEventListener('click', () => $('btn-sound').click());
  const toggleMusic = () => {
    const on = sfx.toggleMusic();
    syncPreferenceButtons();
    toast(on ? '背景音乐已开' : '背景音乐已关');
  };
  $('menu-music')?.addEventListener('click', toggleMusic);
  $('btn-music-title')?.addEventListener('click', toggleMusic);
  // 界面风格：玄金 / 宣纸 / 青铜，当场切换并记住
  $('menu-ui').addEventListener('click', () => cycleUiStyle());
  $('btn-ui-title')?.addEventListener('click', () => cycleUiStyle());
  syncUiStyleLabels();
  $('btn-load').addEventListener('click', () => { if (ui.adBusy) return; leaveCurrentLife(); seedTitleMeta(); showScreen('title'); openRoles(); });
  $('btn-codex').addEventListener('click', () => openCodex());
  $('btn-menu').addEventListener('click', () => {
    if (ui.adBusy) return;
    $('menu-body').innerHTML = '';
    $('menu-overlay').hidden = false;
    const modal = $('menu-overlay')?.querySelector('.modal');
    if (modal) modal.scrollTop = 0;
  });
}

const UI_STYLES = [
  { id: 'a', name: '玄金' },
  { id: 'b', name: '宣纸' },
  { id: 'c', name: '青铜' },
];
function currentUiStyle() {
  return document.documentElement.dataset.ui || '0';
}
function syncUiStyleLabels() {
  const cur = UI_STYLES.find((x) => x.id === currentUiStyle());
  const label = `界面风格：${cur ? cur.name : '旧版'}`;
  if ($('menu-ui')) $('menu-ui').textContent = label;
  if ($('btn-ui-title')) $('btn-ui-title').textContent = label;
}
function cycleUiStyle() {
  const idx = UI_STYLES.findIndex((x) => x.id === currentUiStyle());
  const next = UI_STYLES[(idx + 1) % UI_STYLES.length];
  document.documentElement.dataset.ui = next.id;
  try { localStorage.setItem('wd-ui', next.id); } catch { /* 存不了就只本次生效 */ }
  syncUiStyleLabels();
  sfx.play('click');
  toast(`界面风格：${next.name}`, 'gold');
}

function wireOverlays() {
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (ui.adBusy) return;
      $(btn.dataset.close).hidden = true;
    });
  });
  document.querySelectorAll('.overlay').forEach((ov) => {
    ov.addEventListener('click', (e) => {
      if (ui.adBusy) return;
      if (e.target !== ov) return;
      if (ov.id === 'ad-sim-overlay') return;
      if (ov.id === 'roll-overlay' && ui.rollTimer) return;
      ov.hidden = true;
    });
  });

  $('slot-list').addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const btn = e.target.closest('button[data-slot]');
    if (!btn) return;
    const slot = Number(btn.dataset.slot);
    if (btn.dataset.act === 'save') {
      const ok = store.save(slot, game);
      renderSlots();
      if (!ok) { toast('存储空间不足，存档失败'); return; }
      sfx.play('chime');
      toast(`已存入${slot === 0 ? '自动' : `第 ${slot} 号`}存档`, 'gold');
    } else if (btn.dataset.act === 'load') {
      try {
        const data = store.load(slot);
        if (!data) {
          renderSlots();
          toast('该玉简为空或已损坏，无法读取');
          return;
        }
        data.state.meta = mergeMeta(store.meta(), data.state.meta);
        game.setState(data.state);
        $('save-overlay').hidden = true;
        showScreen('game');
        setMobileTab('story');
        ui.seenAchIds = new Set(Object.keys(game.state.meta.achievements || {}));
        ui.lastSnapshot = snapshotChar();
        ui.lastStoryKey = '';
        renderAll();
        sfx.play('chime');
        toast('光阴倒转，回到彼时。', 'gold');
      } catch (err) {
        console.warn('读取存档槽异常', slot, err);
        toast('该玉简数据损坏，已安全拦截加载');
      }
    } else if (btn.dataset.act === 'del') {
      store.remove(slot);
      renderSlots();
      toast('存档已抹去');
    }
  });

  $('btn-export').addEventListener('click', () => {
    if (ui.adBusy) return;
    if (game.state) store.exportToFile(game);
  });
  $('import-file').addEventListener('change', async (e) => {
    if (ui.adBusy) { e.target.value = ''; return; }
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = store.importFromText(await file.text());
      data.state.meta = mergeMeta(store.meta(), data.state.meta);
      game.setState(data.state);
      $('save-overlay').hidden = true;
      showScreen('game');
      setMobileTab('story');
      ui.seenAchIds = new Set(Object.keys(game.state.meta.achievements || {}));
      ui.lastSnapshot = snapshotChar();
      ui.lastStoryKey = '';
      renderAll();
      sfx.play('chime');
      toast('存档已载入。', 'gold');
    } catch {
      toast('无法读取此文件，请选择本游戏导出的存档。');
    }
    e.target.value = '';
  });

  $('codex-tabs').addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const tab = e.target.closest('.tab');
    if (!tab) return;
    sfx.play('click');
    document.querySelectorAll('#codex-tabs .tab').forEach((t) => t.classList.remove('is-active'));
    tab.classList.add('is-active');
    ui.codexTab = tab.dataset.tab;
    renderCodex();
  });

  $('shop-tabs')?.addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const tab = e.target.closest('.tab');
    if (!tab) return;
    sfx.play('click');
    ui.shopTab = tab.dataset.stab || 'unlocks';
    document.querySelectorAll('#shop-tabs .tab').forEach((t) => t.classList.toggle('is-active', t.dataset.stab === ui.shopTab));
    renderShop();
  });

  $('shop-body')?.addEventListener('click', (e) => {
    if (ui.adBusy) return;
    const dailyBtn = e.target.closest('button[data-shop-daily-ad]');
    if (dailyBtn) {
      const m0 = readCurrentMeta();
      if (dailyAdBonusRemaining(m0) <= 0) { toast('今日轮回赐福已领满'); return; }
      runRewardedAd('daily_karma', () => {
        const m = readCurrentMeta();
        const r = claimDailyAdKarma(m);
        if (!r.ok) { toast(r.reason); return; }
        commitMeta(m);
        sfx.play('chime');
        toast(`轮回赐福：获得 +${r.amount} 轮回点（今日余 ${r.remaining}/${AD_DAILY_KARMA_LIMIT} 次）`, 'gold');
      });
      return;
    }
    const oBtn = e.target.closest('button[data-shop-origin]');
    if (oBtn) { unlockOriginByKarma(oBtn.dataset.shopOrigin, false); return; }
    const gBtn = e.target.closest('button[data-shop-gf]');
    if (gBtn) { unlockGFByKarma(gBtn.dataset.shopGf, false); return; }
    if (e.target.closest('button[data-shop-daoguo]')) { buyDaoGuoByKarma(); return; }
    const uBtn = e.target.closest('button[data-shop-upgrade]');
    if (uBtn) { buyUpgradeByKarma(uBtn.dataset.shopUpgrade); return; }
    const tBtn = e.target.closest('button[data-shop-talent]');
    if (tBtn) { buyTalent(tBtn.dataset.shopTalent); return; }
  });

  $('menu-privacy')?.addEventListener('click', () => {
    if (ui.adBusy) return;
    $('menu-overlay').hidden = true;
    openPrivacy();
  });

  $('menu-restart').addEventListener('click', async () => {
    if (ui.adBusy) return;
    $('menu-overlay').hidden = true;
    if (game.state?.flags?.finished) {
      handleResult(game.act_reincarnate());
      return;
    }
    // 不用浏览器原生 confirm：TapTap 容器里原生弹窗可能不显示，导致按钮点了没反应
    if (await confirmInGame('重开一世？这个角色当前这一世会被放弃，重新投胎（轮回点、解锁等账号进度保留）。', '重开一世')) {
      if (game.state && !game.state.flags.finished) store.save(0, game);
      store.clearCreateDraft();
      game.state = null;
      ui.seenAchIds = null;
      ui.lastSnapshot = null;
      ui.lastStoryKey = '';
      ui.originId = null;
      ui.rolledRoot = null;
      ui.rootDesignated = null;
      ui.rerollsSpent = 0;
      ui.adRerollsUsed = 0;
      ui.trialOrigins.clear();
      ui.trialGF.clear();
      ui.allocAttrs = {};
      $('btn-roll').disabled = true;
      document.querySelectorAll('.origin-card').forEach((c) => {
        c.classList.remove('is-active');
        c.setAttribute('aria-checked', 'false');
      });
      renderTalents();
      renderCreateChoices();
      showScreen('create');
    }
  });
  $('menu-title').addEventListener('click', () => {
    if (ui.adBusy) return;
    $('menu-overlay').hidden = true;
    if (game.state) store.save(0, game);
    seedTitleMeta();
    showScreen('title');
  });
  const revealMenuBody = () => {
    requestAnimationFrame(() => {
      $('menu-body')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };
  $('menu-help').addEventListener('click', () => {
    $('menu-body').innerHTML = `
      <h4>修行指引</h4>
      <p><b>世事变迁</b>：五域大事按年份发生。你在当地、而且身份够得上，才会卷进去；否则只会听到传闻。<br>
      <b>轮回手札</b>：这一世结束后，你会带着记忆回到第一年重新来过。这一世亲历或听说的大事都记在手札里，下一轮碰上同一件事，会多出「先知」选项，可以改变它的结局。<br>
      <b>灵气与境界</b>：天地灵气随年代起落，顶栏能看到现在的多少。灵气不足时可借高阶聚灵阵、洞府参悟重大顿悟或高阶法则逆天破局。此世不离五域，真仙之上更有金仙、太乙、大罗三仙境，须过仙道试炼、多道法则圆满与仙品道引方可证道。<br>
      <b>门户与故人</b>：加入一个门户（宗门、军伍、商会等），可以领差事、学功法、换资源；也可以结交各地人物，交情深了能请教、切磋、学独门功法。<br>
      <b>修炼</b>：「修炼半年」攒修为并回两成气血灵力；「闭关到修为满」一直修到满，遇到大事、心魔过重或寿元不多会自动出关。<br><b>重来</b>：洞府里随时可以结束这一世，带着轮回手札回到第一年。</p>
      <h4>仙界篇</h4>
      <p>第一次修成大罗，就会证道飞升，得到一个永久的仙身，跟着账号走、不再轮回（以前修成过大罗的，更新后直接补上）。仙界跟现实时间走：现实一天是仙界一年、凡界一千年。仙界没有闭关，靠这几样一天天修：<br><b>天时</b>：每小时攒一个时辰，最多攒一天，上线来领。<br><b>神庭</b>：八品官位名额固定，挑战高你一品的在任者，赢了换位；官越大，天时越快、俸禄越多。选一个司当差，每天三趟差事。<br><b>试炼</b>：每天三场；有的大境界破境前还要过一场破境试炼。<br><b>法则</b>：圆满之上还有「入道」「合道」。<br>凡界照样可以轮回，每天走完的前两世会给仙身一点道行。</p>
      <h4>斗法要诀</h4>
      <p>对手每回合会露出下一招要做什么：看到他蓄力重击，就选「防守」挡下，下一回合可以反击；战符能破甲、打断蓄力；法则领域三回合内攻守大增。打赢比自己高一个大境界的对手很难，前期几乎不可能，中后期根基扎实才有机会；高两个大境界打不过。</p>
      <h4>键位与触控</h4>
      <p>桌面端：1–9 选定、空格继续、S/L 存读档、C 开图鉴。手机上：底栏五个按钮切换行动、人物、储物、经历与图鉴。</p>
    `;
    revealMenuBody();
  });
  $('menu-about').addEventListener('click', () => {
    $('menu-body').innerHTML = `
      <h4>关于《这仙我修定了》</h4>
      <p>像素画面随地域、境界与年代变化。</p>
    `;
    revealMenuBody();
  });
}

function openSave(mode) {
  if (ui.adBusy) return;
  if (!game.state && mode === 'save') return;
  if (mode === 'save' && game.state?.flags?.finished) {
    toast('此世已终，轮回积分与手札已自动保存，无需另存玉简');
    return;
  }
  ui.saveMode = mode;
  $('save-title').textContent = mode === 'save' ? '玉简存档' : '光阴读档';
  $('save-overlay').hidden = false;
  renderCloudBox();
  renderSlots();
}

function renderSlots() {
  const list = store.list();
  $('slot-list').innerHTML = list
    .map((s) => {
      const name = s.slot === 0 ? '自动存档' : `第 ${s.slot} 号玉简`;
      const rootName = s.info?.rootId ? (ROOT_BY_ID[s.info.rootId]?.name || '') : '';
      const sectName = s.info?.sectId === 'player_sect'
        ? (s.info.playerSectName || '自立门户')
        : (s.info?.sectId ? (SECT_BY_ID[s.info.sectId]?.name || '散修') : '散修');
      const info = s.info
        ? `${escapeHtml(s.info.name)} · ${s.info.realm}${rootName ? ` · ${rootName}` : ''} · ${sectName} · ${s.info.age}岁 · 第${s.info.turn}回合`
        : '空玉简';
      const date = s.savedAt ? new Date(s.savedAt).toLocaleString('zh-CN') : '';
      const loadBtn = !s.empty ? `<button class="mini" data-act="load" data-slot="${s.slot}">读取</button>` : '';
      const saveBtn = ui.saveMode === 'save' ? `<button class="mini" data-act="save" data-slot="${s.slot}">存入</button>` : '';
      const delBtn = !s.empty ? `<button class="mini" data-act="del" data-slot="${s.slot}">抹除</button>` : '';
      return `
        <div class="slot">
          <div class="slot-info"><b>${name}</b><span>${info}${date ? ` · ${date}` : ''}</span></div>
          <div class="slot-actions">${saveBtn}${loadBtn}${delBtn}</div>
        </div>`;
    })
    .join('');
}

function openCodex() {
  if (ui.adBusy) return;
  $('codex-overlay').hidden = false;
  renderCodex();
}

function openShop(tab = 'unlocks') {
  if (ui.adBusy) return;
  ui.shopTab = tab;
  document.querySelectorAll('#shop-tabs .tab').forEach((t) => t.classList.toggle('is-active', t.dataset.stab === tab));
  $('shop-overlay').hidden = false;
  renderShop();
}

function renderShop() {
  const meta = readCurrentMeta();
  const pts = meta.karmaPoints || 0;
  const pill = $('shop-karma-pill');
  if (pill) pill.textContent = `可用轮回点 ${pts}`;
  const sum = $('shop-summary');
  const body = $('shop-body');
  if (!sum || !body) return;
  const dailyRem = dailyAdBonusRemaining(meta);
  const dailyAdBar = isAdAvailable()
    ? `<div class="shop-ad-bar">
        <div>
          <b>轮回赐福 · 看视频免费领 +${AD_DAILY_KARMA_AMOUNT} 轮回点</b>
          <small>不看不影响游玩 · 今日剩余 ${dailyRem} / ${AD_DAILY_KARMA_LIMIT} 次</small>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-shop-daily-ad="1" ${dailyRem <= 0 ? 'disabled' : ''}>
          ${dailyRem > 0 ? `看视频领 +${AD_DAILY_KARMA_AMOUNT} 点` : '今日已领满'}
        </button>
      </div>`
    : '';

  if (ui.shopTab === 'unlocks') {
    const openO = availableOrigins(meta).length;
    const openG = availableGoldenFingers(meta).length;
    sum.textContent = `出身已解锁 ${openO}/${ORIGINS.length} · 随身机缘已解锁 ${openG}/${GOLDEN_FINGERS.length}（可耗轮回点立即解锁，或达成里程碑免费解锁；青史孤笔、劫雷敕箓要先达成条件再花点买）`;
    const gfCards = GOLDEN_FINGERS.map((g) => {
      const open = goldenFingerUnlocked(meta, g.id);
      const rule = GF_UNLOCKS[g.id];
      const cost = rule?.cost || 0;
      const milestoneOk = !rule?.paidOnly || rule.test(meta);
      const canBuy = !open && cost > 0 && pts >= cost && milestoneOk;
      return `<div class="shop-card ${open ? 'is-open' : 'is-locked'}">
        <div class="shop-card-top">
          <b>${escapeHtml(g.name)}</b>
          <span class="shop-tag">${escapeHtml(g.tierLabel || g.tag)} · ${escapeHtml(g.lawLabel || g.tag)}</span>
        </div>
        <p>${escapeHtml(g.desc)}</p>
        <div class="shop-perk">${escapeHtml(g.perk)}</div>
        ${g.jinxianHint ? `<div class="shop-perk" style="color:var(--gold)">金仙归宿：${escapeHtml(g.jinxianHint)}</div>` : ''}
        <div class="shop-foot">
          ${open
            ? `<span class="shop-done">${rule ? '已解锁' : '初始开放'}</span>`
            : `<small class="shop-mile">${rule?.paidOnly ? `须先达成（${milestoneOk ? '已达成' : '未达成'}）` : '里程碑'}：${escapeHtml(rule?.hint || '')}</small>
               <button type="button" class="btn btn-primary-outline btn-sm" data-shop-gf="${g.id}" ${canBuy ? '' : 'disabled'}>
                 ${!milestoneOk ? '未达成' : canBuy ? `耗 ${cost} 点解锁` : `需 ${cost} 点`}
               </button>`}
        </div>
      </div>`;
    }).join('');
    const originCards = ORIGINS.map((o) => {
      const open = originUnlocked(meta, o.id);
      const rule = ORIGIN_UNLOCKS[o.id];
      const cost = rule?.cost || 0;
      const canBuy = !open && cost > 0 && pts >= cost;
      return `<div class="shop-card ${open ? 'is-open' : 'is-locked'}">
        <div class="shop-card-top">
          <b>${escapeHtml(o.name)}</b>
          <span class="shop-tag">${open ? (rule ? '已解锁' : '初始') : `${cost} 点`}</span>
        </div>
        <p>${escapeHtml(o.desc)}</p>
        <div class="shop-perk">${escapeHtml(originStart(o))}</div>
        <div class="shop-foot">
          ${open
            ? `<span class="shop-done">${rule ? '已解锁' : '初始开放'}</span>`
            : `<small class="shop-mile">里程碑：${escapeHtml(rule?.hint || '')}</small>
               <button type="button" class="btn btn-primary-outline btn-sm" data-shop-origin="${o.id}" ${canBuy ? '' : 'disabled'}>
                 ${canBuy ? `耗 ${cost} 点解锁` : `需 ${cost} 点`}
               </button>`}
        </div>
      </div>`;
    }).join('');
    body.innerHTML = `${dailyAdBar}
      <div class="shop-sec-title">随身机缘（金手指 · ${openG}/${GOLDEN_FINGERS.length}）</div>
      <div class="shop-grid">${gfCards}</div>
      <div class="shop-sec-title">出身流派（${openO}/${ORIGINS.length}）</div>
      <div class="shop-grid">${originCards}</div>`;
  } else if (ui.shopTab === 'upgrades') {
    const totalLv = META_UPGRADES.reduce((a, u) => a + metaUpgradeLevel(meta, u.id), 0);
    const maxLv = META_UPGRADES.reduce((a, u) => a + u.maxLevel, 0);
    sum.textContent = `常驻轮回特权 · 总进度 ${totalLv}/${maxLv} 级（解锁后历世永久生效，可在建角页直接分配先天属性点）`;
    body.innerHTML = `${dailyAdBar}<div class="shop-grid">${META_UPGRADES.map((u) => {
      const lv = metaUpgradeLevel(meta, u.id);
      const maxed = lv >= u.maxLevel;
      const cost = metaUpgradeCost(u.id, lv + 1);
      const need = maxed ? null : metaUpgradeNeed(meta, u.id);
      const canBuy = !maxed && !need && pts >= cost;
      const pips = Array.from({ length: u.maxLevel }, (_, i) => `<i class="shop-pip ${i < lv ? 'is-on' : ''}"></i>`).join('');
      const codexLine = u.id === 'u_root_altar' ? `<div class="shop-perk">玄灵谱已铭道 ${rootMasteryCount(meta)} 种灵根（一阶 ${ROOT_ALTAR_NEED[0]} 种、二阶 ${ROOT_ALTAR_NEED[1]} 种、三阶 ${ROOT_ALTAR_NEED[2]} 种）。多灵根与五行单灵根修到元婴、雷冰风暗血修到化神、更稀有的修到合体即可铭道；定根指定的那一世不算。</div>` : '';
      return `<div class="shop-card ${lv > 0 ? 'is-open' : ''}">
        <div class="shop-card-top">
          <b>${escapeHtml(u.name)}</b>
          <span class="shop-tag">${escapeHtml(u.tag)} · ${lv}/${u.maxLevel}</span>
        </div>
        <div class="shop-pips" aria-hidden="true">${pips}</div>
        <p>${escapeHtml(u.desc)}</p>
        <div class="shop-perk">当前：${escapeHtml(u.effectText(lv))}${!maxed ? ` → 下级：${escapeHtml(u.effectText(lv + 1))}` : ''}</div>
        ${codexLine}
        <div class="shop-foot">
          ${maxed
            ? '<span class="shop-done">已臻圆满</span>'
            : `<span class="shop-mile">第 ${lv + 1} 级</span>
               <button type="button" class="btn btn-primary-outline btn-sm" data-shop-upgrade="${u.id}" ${canBuy ? '' : 'disabled'}>
                 ${need ? `需${escapeHtml(need)}` : canBuy ? `耗 ${cost} 点升级` : `需 ${cost} 点`}
               </button>`}
        </div>
      </div>`;
    }).join('')}</div>${(() => {
      const lv = daoGuoLevel(meta);
      const maxed = lv >= DAOGUO_MAX;
      const cost = daoGuoCost(lv + 1);
      const canBuy = !maxed && pts >= cost;
      return `<div class="shop-sec-title">道果（${lv}/${DAOGUO_MAX} 级）</div>
      <div class="shop-card ${lv > 0 ? 'is-open' : ''}">
        <div class="shop-card-top"><b>道果</b><span class="shop-tag">劫中显化 · ${lv}/${DAOGUO_MAX}</span></div>
        <p>多出来的轮回点可以种进道果（宝阁买完以后尤其有用）。每级让攻、防、气血 +2%，但只在劫中显化：每重劫最多显化 5 级，十二重劫才能把六十级全用上；常世不加。越往后越贵。开局时定下，种下的道果从下一世起生效。</p>
        <div class="shop-perk">一重劫显化 ${daoGuoEffective(lv, 1)} 级 · 六重劫 ${daoGuoEffective(lv, 6)} 级 · 十二重劫 ${daoGuoEffective(lv, 12)} 级</div>
        <div class="shop-foot">${maxed ? '<span class="shop-done">已满六十级</span>' : `<span class="shop-mile">第 ${lv + 1} 级</span>
          <button type="button" class="btn btn-primary-outline btn-sm" data-shop-daoguo="1" ${canBuy ? '' : 'disabled'}>${canBuy ? `耗 ${cost} 点种下` : `需 ${cost} 点`}</button>`}</div>
      </div>`;
    })()}`;
  } else {
    const spent = TALENTS.reduce((a, t) => {
      let x = 0;
      for (let l = 1; l <= talentLevel(meta, t.id); l++) x += talentCost(t, l);
      return a + x;
    }, 0);
    sum.textContent = `十二轮回天赋 · 每重均放大常驻属性与收益 · 已投入 ${spent}/${talentTotalCost()} 轮回点`;
    body.innerHTML = `${dailyAdBar}<div class="shop-grid">${TALENTS.map((t) => {
      const lv = talentLevel(meta, t.id);
      const maxed = lv >= TALENT_MAX_LEVEL;
      const cost = talentCost(t, lv + 1);
      const canBuy = !maxed && pts >= cost;
      const pips = Array.from({ length: TALENT_MAX_LEVEL }, (_, i) => `<i class="shop-pip ${i < lv ? 'is-on' : ''}"></i>`).join('');
      return `<div class="shop-card ${lv > 0 ? 'is-open' : ''}">
        <div class="shop-card-top">
          <b>${escapeHtml(t.name)}</b>
          <span class="shop-tag">${lv}/${TALENT_MAX_LEVEL}重</span>
        </div>
        <div class="shop-pips" aria-hidden="true">${pips}</div>
        <p>${escapeHtml(t.desc)}</p>
        <div class="shop-perk">${lv > 0 ? `当前效果已提升 ${Math.round((talentScale(lv) - 1) * 100)}%` : '尚未点亮（一重起生效）'}</div>
        <div class="shop-foot">
          ${maxed
            ? '<span class="shop-done">五重圆满</span>'
            : `<span class="shop-mile">升至第 ${lv + 1} 重</span>
               <button type="button" class="btn btn-primary-outline btn-sm" data-shop-talent="${t.id}" ${canBuy ? '' : 'disabled'}>
                 ${canBuy ? `耗 ${cost} 点升级` : `需 ${cost} 点`}
               </button>`}
        </div>
      </div>`;
    }).join('')}</div>`;
  }
}

function renderCodex() {
  const body = $('codex-body');
  const sum = $('codex-summary');
  const meta = game.state?.meta || store.meta() || { achievements: {}, unlockedEndings: [], rootsSeen: [], sectsJoined: [] };

  if (ui.codexTab === 'handbook') {
    const entries = handbookEntries(meta);
    const cur = game.state ? worldYear(game.state) : 0;
    sum.textContent = entries.length
      ? `轮回手札 · 已记 ${entries.length} 件大事（只记亲历或确知之事）${cur ? ` · 今为第 ${cur} 年` : ''}`
      : '轮回手札尚无一字。活过一世，亲历或听闻的大事都会记在这里，下一世可凭此先知。';
    body.innerHTML = `<ol class="handbook-list">${entries.map((e) => {
      const yr = e.window ? (e.window[0] === e.window[1] ? `第${e.window[0]}年` : `第${e.window[0]}—${e.window[1]}年`) : '';
      const dom = e.domain ? DOMAIN_NAMES[e.domain] : '天下';
      const past = cur && e.window && cur > e.window[1];
      const outcome = e.lastOutcome === 'changed' ? `曾改写：${escapeHtml(e.rewriteNote || '')}` : (e.source === '风闻' ? '只闻风声' : '亲历');
      return `<li class="${past ? 'is-past' : ''}"><span class="hb-year">${yr}</span><span class="hb-dom">${dom}</span><b>${escapeHtml(e.title || e.key)}</b><p>${escapeHtml(e.baseline || '')}</p><small>${outcome} · 记于第 ${(e.lives || []).join('、')} 世</small></li>`;
    }).join('')}</ol>`;
  } else if (ui.codexTab === 'achievements') {
    const unlockedCount = ACHIEVEMENTS.filter((a) => meta.achievements?.[a.id]).length;
    const hiddenTotal = ACHIEVEMENTS.filter((a) => a.hidden).length;
    sum.textContent = `已印证 ${unlockedCount} / ${ACHIEVEMENTS.length}（含 ${hiddenTotal} 项隐藏成就）`;
    body.innerHTML = `<div class="ach-grid">${ACHIEVEMENTS.map((a) => {
      const got = Boolean(meta.achievements?.[a.id]);
      const hidden = a.hidden && !got;
      return `<div class="ach ${got ? 'done' : 'locked'}">
        <b>${hidden ? '？？？' : escapeHtml(a.name)}</b>
        <p>${hidden ? '隐藏成就，待机缘印证。' : escapeHtml(a.desc)}</p>
      </div>`;
    }).join('')}</div>`;
  } else if (ui.codexTab === 'endings') {
    const unlocked = meta.unlockedEndings || [];
    sum.textContent = `已抵达 ${unlocked.length} / ${ENDINGS.length} 重结局`;
    body.innerHTML = `<div class="ach-grid">${ENDINGS.map((e) => {
      const got = unlocked.includes(e.id);
      const hidden = e.hidden && !got;
      return `<div class="ach ${got ? 'done' : 'locked'}">
        <b>${hidden ? '？？？' : escapeHtml(e.name)}${!hidden && e.tier ? ` · ${e.tier}` : ''}</b>
        <p>${hidden ? '尚未抵达的隐藏终章。' : escapeHtml(e.summary)}</p>
      </div>`;
    }).join('')}</div>`;
  } else if (ui.codexTab === 'roots') {
    const seen = new Set(meta.rootsSeen || []);
    sum.textContent = `历世已觉醒 ${seen.size} / ${ROOTS.length} 种灵根 · 玄灵谱铭道 ${rootMasteryCount(meta)} 种`;
    const realmName = (i) => ['炼气', '筑基', '结丹', '元婴', '化神', '炼虚', '合体'][i] || '';
    body.innerHTML = `<div class="ach-grid">${ROOTS.map((r) => {
      const got = seen.has(r.id);
      const mastered = rootMastered(meta, r.id);
      const pct = r.weight > 0 ? `概率 ${((r.weight / ROOT_WEIGHT_TOTAL) * 100).toFixed(r.weight < 1 ? 2 : 1)}%` : `由${escapeHtml(ROOT_BY_ID[r.from]?.name || '')}在洗髓灵台蜕变`;
      const mLine = mastered ? '【已铭道】' : `修到${realmName(ROOT_MASTERY_REALM[rootTier(r.id)])}即可铭道`;
      return `<div class="ach ${got ? 'done' : 'locked'}">
        <b style="color:${gradeColor(r.grade)}">${escapeHtml(r.name)} · ${r.grade}品</b>
        <p>${escapeHtml(r.desc)}</p>
        <small>修炼 ${r.speed >= 1 ? '+' : ''}${Math.round((r.speed - 1) * 100)}% · 突破 ${r.breakBonus >= 0 ? '+' : ''}${r.breakBonus}% · ${pct}</small>
        <small>玄灵谱：${mLine}</small>
      </div>`;
    }).join('')}</div>`;
  } else if (ui.codexTab === 'sects') {
    const joined = new Set(meta.sectsJoined || []);
    sum.textContent = `历世投身过 ${joined.size} / ${SECTS.length} 处门户`;
    body.innerHTML = `<div class="ach-grid">${SECTS.map((s) => {
      const got = joined.has(s.id);
      return `<div class="ach ${got ? 'done' : 'locked'}">
        <b>${escapeHtml(s.name)}（${s.align}）</b>
        <p>${escapeHtml(s.desc)}</p>
        <small>条件：${escapeHtml(s.requirement)} · 传承：${escapeHtml(s.technique)}</small>
      </div>`;
    }).join('')}</div>`;
  } else if (ui.codexTab === 'techniques') {
    const owned = new Set([
      ...(meta.techniquesSeen || []),
      ...(game.state?.char?.techniques || []).map((t) => t.id),
    ]);
    const catalogOwned = ALL_TECHNIQUES.filter((t) => owned.has(t.id)).length;
    sum.textContent = `历世已学 ${catalogOwned} / ${ALL_TECHNIQUES.length} 部功法`;
    body.innerHTML = `<div class="ach-grid">${ALL_TECHNIQUES.map((t) => {
      const got = owned.has(t.id);
      return `<div class="ach ${got ? 'done' : 'locked'}">
        <b style="color:${gradeColor(t.grade)}">${escapeHtml(t.name)} · ${t.grade}品</b>
        <p>${escapeHtml(t.desc)}</p>
        <small>来源：${escapeHtml(t.source || '五域秘传')} · 绝招「${escapeHtml(t.artName || '无')}」</small>
      </div>`;
    }).join('')}</div>`;
  } else {
    const progMap = game.state?.char?.regionProgress || {};
    const visited = new Set(game.state?.char?.visitedLocations || []);
    sum.textContent = `已到过 ${visited.size} / ${REGIONS.length} 处地方`;
    body.innerHTML = `<div class="ach-grid">${REGIONS.map((r) => {
      const pct = Math.min(100, Math.round(progMap[r.id] || 0));
      const got = visited.has(r.name) || pct > 0;
      return `<div class="ach ${got ? 'done' : 'locked'}">
        <b>${escapeHtml(r.name)}（探索 ${pct}%）</b>
        <p>${escapeHtml(r.desc)}</p>
        <small>门槛：${REALMS[r.minRealm]?.name || '炼气'}境 · 危险：${'★'.repeat(r.danger)} · ${escapeHtml(r.specialty)}</small>
      </div>`;
    }).join('')}</div>`;
  }
}

/* ---------------------------------- 键盘 / 调试 ---------------------------------- */

function wireKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (ui.adBusy) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (
      e.target instanceof HTMLInputElement
      || e.target instanceof HTMLTextAreaElement
      || e.target instanceof HTMLSelectElement
    ) return;
    const isLadderOpen = Boolean(document.querySelector('.story.is-ladder'));
    if (e.key === 'Escape') {
      const openOvs = [...document.querySelectorAll('.overlay:not([hidden])')];
      if (openOvs.length) {
        openOvs.forEach((ov) => {
          if (ov.id === 'ad-sim-overlay') return;
          if (ov.id === 'roll-overlay' && ui.rollTimer) return;
          ov.hidden = true;
        });
        return;
      }
      if (!$('game-screen').hidden && isLadderOpen) {
        const leaveBtn = document.querySelector('#choices .choice:not(:disabled)');
        if (leaveBtn) { e.preventDefault(); leaveBtn.click(); }
      }
      return;
    }
    if ($('game-screen').hidden) return;
    if (document.querySelector('.overlay:not([hidden])')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'c' || e.key === 'C') { e.preventDefault(); openCodex(); return; }
    if (e.key >= '1' && e.key <= '9') {
      const idx = Number(e.key) - 1;
      if (isLadderOpen) {
        const tabBtns = [...document.querySelectorAll('#ladder-board [data-lb-tab]')];
        const tabBtn = tabBtns[idx];
        if (tabBtn) { e.preventDefault(); tabBtn.click(); }
        return;
      }
      const btns = [...document.querySelectorAll('#choices .choice')];
      const btn = btns[idx];
      if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (e.target instanceof HTMLButtonElement || e.target?.closest?.('[role="tab"], button, a')) return;
      if (isLadderOpen) return;
      const btns = [...document.querySelectorAll('#choices .choice:not(:disabled)')];
      if (btns.length === 1) { e.preventDefault(); btns[0].click(); }
    }
  });
}

/**
 * 游戏内确认框（替代浏览器原生 confirm），返回 Promise<boolean>。
 * v10.0.20 opts.tri：返回 'ok' / 'cancel' / null（框被自动关掉、点了框外，不算回答）；opts.primaryCancel：醒目并默认的是取消那个按钮。
 */
function confirmInGame(text, okText = '确定', cancelText = '取消', { tri = false, primaryCancel = false } = {}) {
  return new Promise((resolve) => {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.id = 'confirm-overlay';
    ov.innerHTML = `<div class="modal modal-narrow px-frame" role="dialog" aria-modal="true">
      <div class="menu-body"><p></p></div>
      <div class="roll-actions"><button type="button" class="btn btn-ghost" data-v="${primaryCancel ? '1' : '0'}"></button><button type="button" class="btn btn-primary" data-v="${primaryCancel ? '0' : '1'}"></button></div>
    </div>`;
    ov.querySelector('p').textContent = text;
    ov.querySelector('[data-v="0"]').textContent = cancelText;
    ov.querySelector('[data-v="1"]').textContent = okText;
    let closed = false;
    const done = (v) => { if (closed) return; closed = true; ov.remove(); resolve(v); };
    const pick = (yes) => done(tri ? (yes ? 'ok' : 'cancel') : yes);
    ov.__done = (v) => done(tri ? null : v); // 进度被替换时自动按「取消」关掉（三选一时不算回答）
    ov.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]');
      if (b) pick(b.dataset.v === '1');
      else if (e.target === ov) done(tri ? null : false);
    });
    document.body.appendChild(ov);
    ov.querySelector('.btn-primary')?.focus?.();
  });
}

function toast(text, kind = '') {
  const stack = $('toast-stack');
  if (!stack) return;
  while (stack.children.length >= 2) {
    stack.firstElementChild.remove();
  }
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = text;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function exposeDebug() {
  window.__game = game;
  window.advanceTime = () => {};
  window.render_game_to_text = () => JSON.stringify({
    screen: $('game-screen').hidden ? ($('create-screen').hidden ? 'title' : 'create') : 'game',
    scene: game.state?.scene?.id || null,
    title: game.currentNode()?.title || null,
    text: (game.state ? game.currentText() : '').slice(0, 600),
    choices: game.state ? game.choices().map((c) => ({ label: c.label, disabled: c.disabled, reason: c.reason })) : [],
    char: game.state ? {
      name: game.state.char.name,
      realm: game.state.char.realm,
      layer: game.state.char.layer,
      age: Math.floor(game.state.char.age / 12),
      root: game.state.char.rootId,
      sect: game.state.char.sectId,
      sectRank: game.state.char.sectRank || 0,
      regionId: game.state.char.regionId || 'qingniu',
      atk: game.playerAtk(),
      def: game.playerDef(),
      laws: game.state.char.laws || {},
      goldenFinger: game.state.char.goldenFingerId,
      pet: game.state.char.petId,
      artifactLevel: game.state.char.artifactLevel || 0,
      hp: Math.round(game.state.char.hp),
      exp: Math.round(game.state.char.exp),
      stones: game.state.char.stones,
      demon: game.state.char.demon,
    } : null,
    achievements: game.state ? Object.keys(game.state.meta.achievements || {}).length : 0,
    karmaPoints: readCurrentMeta().karmaPoints || 0,
    result: game.state?.scene?.result?.text || null,
    mobileTab: ui.mobileTab,
    debug: true,
  });
  window.__openShop = (tab = 'unlocks') => { openShop(tab); return true; };
  window.__debugStart = (opts = {}) => {
    startRun({
      name: opts.name || '测试', gender: '女',
      originId: opts.originId || 'farmer',
      rootId: opts.rootId || 'shuangling',
      goldenFingerId: opts.goldenFingerId || 'gf_bottle',
    });
    return window.render_game_to_text();
  };
  window.__render = () => { renderAll(); return true; };
  window.__debugRealm = (realm, layer = 0) => {
    const c = game.state.char;
    c.realm = realm;
    c.layer = layer;
    c.exp = 0;
    c.lifespan = Math.max(c.lifespan, Math.round(REALMS[realm].lifespan * 12));
    recomputeDerived(c);
    c.hp = c.maxHp;
    c.mp = c.maxMp;
    renderAll();
    return realmLabel(c);
  };
}

boot();
