/**
 * TapTap H5 激励视频广告适配器与商业化策略（v9.1）：
 *
 * 1. TapTap 小游戏/H5 正式环境：使用官方 `tap.createRewardedVideoAd({ adUnitId, multiton: true })`，
 *    严格仅在 `onClose(res)` 且 `res?.isEnded === true` 时返回 `{ rewarded: true }`；
 *    带 15s 加载超时、180s 关闭超时、AbortSignal 保护与 `offClose/offError/destroy` 资源清理。
 * 2. 预留原生 Capacitor 插件桥接（`Capacitor.Plugins.WendaoRewardedAds`）。
 * 3. 本地开发/演示环境（127.0.0.1 / localhost 或 ?adsim=1，且未设置 disable-sim meta）：
 *    走可交互模拟播放器，便于本地体验与自动化测试验证「看完发奖 / 提前退出不发奖」双路径；
 *    TapTap 正式打包脚本会自动注入 `wendao-taptap-disable-sim="true"`，线上绝不出现模拟弹窗。
 * 4. 所有激励视频均为 100% 自愿、零强制，不看不影响免费完整游玩。
 */
import { spentTotalKarma } from './meta.js';

export const AD_REVIVE_MAX_PER_RUN = 1;
export const AD_REROLL_MAX_PER_CREATE = 2;
export const AD_DOUBLE_MAX_PER_RUN = 1;
export const AD_DAILY_KARMA_LIMIT = 3;
export const AD_DAILY_KARMA_AMOUNT = 5;
export const AD_LIFESPAN_MAX_PER_RUN = 1;
export const AD_BREAK_BLESS_MAX_PER_RUN = 2;
export const AD_TRIB_SHIELD_MAX_PER_RUN = 1;

export const AD_PLACEMENTS = {
  revive: {
    id: 'revive',
    title: '逆天改命 · 原地复活',
    rewardDesc: '满血满蓝复原、清伤压魔、至少续命五载；渡劫陨落更退还仙丹并赐「劫后余生」护道',
  },
  trial_origin: {
    id: 'trial_origin',
    title: '临时试用 · 锁定出身',
    rewardDesc: '本世免费体验该高阶出身流派与专属开局',
  },
  trial_gf: {
    id: 'trial_gf',
    title: '临时试用 · 锁定金手指',
    rewardDesc: '本世免费携带该随身机缘踏入仙途',
  },
  reroll_root: {
    id: 'reroll_root',
    title: '天机吉测 · 必定除凡',
    rewardDesc: '剔除全部凡品灵根（伪/五/四灵根），地/天/仙品权重额外 +50% 并叠加灵脉祈福！',
  },
  double_karma: {
    id: 'double_karma',
    title: '轮回翻倍 · 此世积分 ×2',
    rewardDesc: '将本世终局结算轮回点再领一份',
  },
  daily_karma: {
    id: 'daily_karma',
    title: '轮回赐福 · 免费领积分',
    rewardDesc: `立即获得 +${AD_DAILY_KARMA_AMOUNT} 轮回点（每日限 ${AD_DAILY_KARMA_LIMIT} 次）`,
  },
  lifespan_extend: {
    id: 'lifespan_extend',
    title: '向天借寿 · 燃魂续命',
    rewardDesc: '大限告急之际强夺一线生机，永久续命（至少 +25 年、高境最高 +300 年）并满血愈伤（每世限 1 次）',
  },
  breakthrough_bless: {
    id: 'breakthrough_bless',
    title: '天机护道 · 稳固叩关',
    rewardDesc: '本次大境冲关成算 +15%、品阶底蕴 +10 分、首两重天劫雷威 -15%（每世限 2 次，不绕过硬门槛）',
  },
  tribulation_shield: {
    id: 'tribulation_shield',
    title: '紫霄护道 · 临劫庇佑',
    rewardDesc: '劫中立复 45% 气血与 35% 灵力，下重雷劫稳住把握 +25%、雷威 -30%（每世限 1 次）',
  },
};

export function todayKey(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dailyAdBonusUsed(meta, date = todayKey()) {
  const rec = meta?.adDailyBonus;
  if (!rec || rec.date !== date) return 0;
  return Math.max(0, Math.min(AD_DAILY_KARMA_LIMIT, Number(rec.count) || 0));
}

export function dailyAdBonusRemaining(meta, date = todayKey()) {
  return Math.max(0, AD_DAILY_KARMA_LIMIT - dailyAdBonusUsed(meta, date));
}

export function claimDailyAdKarma(meta, date = todayKey()) {
  if (!meta) return { ok: false, reason: '存档未就绪' };
  const used = dailyAdBonusUsed(meta, date);
  if (used >= AD_DAILY_KARMA_LIMIT) {
    return { ok: false, reason: `今日已领满 ${AD_DAILY_KARMA_LIMIT} 次，明日再来` };
  }
  if (meta.karmaEarned == null) {
    meta.karmaEarned = (meta.karmaPoints || 0) + spentTotalKarma(meta);
  }
  meta.karmaPoints = (meta.karmaPoints || 0) + AD_DAILY_KARMA_AMOUNT;
  meta.karmaEarned += AD_DAILY_KARMA_AMOUNT;
  meta.adDailyBonus = { date, count: used + 1 };
  return {
    ok: true,
    amount: AD_DAILY_KARMA_AMOUNT,
    used: used + 1,
    remaining: AD_DAILY_KARMA_LIMIT - (used + 1),
  };
}

/** TapTap H5 官方激励视频播放封装：严格仅在 isEnded === true 时发奖；分离 load(12s) / show(8s) / close(150s) 三段超时。 */
const AD_LOAD_TIMEOUT_MS = 12000;
const AD_SHOW_TIMEOUT_MS = 8000;
const AD_CLOSE_TIMEOUT_MS = 150000;

export function playTapTapRewardedAd(tap, adUnitId, signal, orientation = 'portrait') {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      resolve({ rewarded: false });
      return;
    }

    const ad = tap.createRewardedVideoAd({ adUnitId, orientation, multiton: true });
    let showing = false;
    let settled = false;
    let timeout;

    function settle(error, rewarded = false) {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      signal?.removeEventListener('abort', onAbort);
      if (error) reject(error);
      else resolve({ rewarded });

      try {
        ad.offClose?.(onClose);
        ad.offError?.(onError);
        ad.destroy?.();
      } catch (cleanupError) {
        console.warn(
          'TapTap rewarded video cleanup failed',
          cleanupError?.errCode || cleanupError?.code || 'AD_CLEANUP_FAILED',
        );
      }
    }

    function onClose(result) {
      if (showing) settle(null, result?.isEnded === true);
    }
    function onError(error) {
      settle(error || new Error('TapTap rewarded video failed'));
    }
    function onAbort() {
      settle(null, false);
    }

    try {
      ad.onClose(onClose);
      ad.onError(onError);
      signal?.addEventListener('abort', onAbort, { once: true });
      timeout = setTimeout(() => onError(new Error('TapTap rewarded video load timed out')), AD_LOAD_TIMEOUT_MS);
      Promise.resolve(ad.load())
        .then(() => {
          if (settled) return undefined;
          clearTimeout(timeout);
          showing = true;
          timeout = setTimeout(() => onError(new Error('TapTap rewarded video show timed out')), AD_SHOW_TIMEOUT_MS);
          return Promise.resolve(ad.show()).then(() => {
            if (settled) return;
            clearTimeout(timeout);
            timeout = setTimeout(() => onError(new Error('TapTap rewarded video close timed out')), AD_CLOSE_TIMEOUT_MS);
          });
        })
        .catch(onError);
    } catch (error) {
      onError(error);
    }
  });
}

function readMetaTag(name) {
  if (typeof document === 'undefined') return '';
  return document.querySelector(`meta[name="${name}"]`)?.getAttribute('content')?.trim() || '';
}

export function configuredAdUnitId() {
  if (globalThis.__WENDAO_AD_UNIT_ID) return String(globalThis.__WENDAO_AD_UNIT_ID).trim();
  return readMetaTag('wendao-taptap-rewarded-ad-unit');
}

export function configuredLandscapeAdUnitId() {
  if (globalThis.__WENDAO_AD_UNIT_ID_LANDSCAPE) return String(globalThis.__WENDAO_AD_UNIT_ID_LANDSCAPE).trim();
  return readMetaTag('wendao-taptap-rewarded-ad-unit-landscape');
}

function resolveTapAdPlacement(tap = globalThis.tap || globalThis.TapTapH5) {
  const portraitId = configuredAdUnitId();
  const landscapeId = configuredLandscapeAdUnitId();
  if (!portraitId && !landscapeId) return null;
  let info = null;
  try { info = tap?.getSystemInfoSync?.() || null; } catch { info = null; }
  const devOrient = typeof info?.deviceOrientation === 'string' ? info.deviceOrientation.trim().toLowerCase() : '';
  let isLandscape;
  if (devOrient === 'landscape' || devOrient.startsWith('landscape')) {
    isLandscape = true;
  } else if (devOrient === 'portrait' || devOrient.startsWith('portrait')) {
    isLandscape = false;
  } else {
    let width = typeof globalThis.innerWidth === 'number' ? globalThis.innerWidth : 0;
    let height = typeof globalThis.innerHeight === 'number' ? globalThis.innerHeight : 0;
    if (!(width > 0 && height > 0) && info) {
      width = info.windowWidth > 0 ? info.windowWidth : (info.screenWidth || 0);
      height = info.windowHeight > 0 ? info.windowHeight : (info.screenHeight || 0);
    }
    isLandscape = width > 0 && height > 0 && width > height;
  }
  if (isLandscape && landscapeId) return { adUnitId: landscapeId, orientation: 'landscape' };
  if (!isLandscape && portraitId) return { adUnitId: portraitId, orientation: 'portrait' };
  if (portraitId) return { adUnitId: portraitId, orientation: 'portrait' };
  return { adUnitId: landscapeId, orientation: 'landscape' };
}

function isSimAllowed() {
  if (readMetaTag('wendao-taptap-disable-sim') === 'true') return false;
  if (typeof location === 'undefined') return false;
  try {
    const q = new URLSearchParams(location.search).get('adsim');
    if (q === '0') return false;
    if (q === '1') return true;
  } catch { /* ignore */ }
  const host = location.hostname || '';
  return host === '127.0.0.1' || host === 'localhost';
}

let simHandler = null;
export function registerAdSimulator(fn) {
  simHandler = typeof fn === 'function' ? fn : null;
}

export function resolveAdProvider() {
  // 1. 原生壳（Capacitor 插件）
  const native = globalThis.Capacitor;
  if (native?.isPluginAvailable?.('WendaoRewardedAds')) {
    return {
      kind: 'native',
      show: (signal) => new Promise((resolve, reject) => {
        if (signal?.aborted) { resolve({ rewarded: false }); return; }
        let done = false;
        const onAbort = () => {
          if (done) return;
          done = true;
          resolve({ rewarded: false });
        };
        signal?.addEventListener('abort', onAbort, { once: true });
        Promise.resolve(native.Plugins.WendaoRewardedAds.show()).then(
          (res) => {
            if (done) return;
            done = true;
            signal?.removeEventListener('abort', onAbort);
            resolve(res);
          },
          (err) => {
            if (done) return;
            done = true;
            signal?.removeEventListener('abort', onAbort);
            reject(err);
          },
        );
      }),
    };
  }
  // 2. TapTap H5 正式容器（按设备方向优先匹配竖屏/横屏激励位，须同时存在 adUnitId 与官方 createRewardedVideoAd）
  const tap = globalThis.tap || globalThis.TapTapH5;
  const tapPlacement = resolveTapAdPlacement(tap);
  if (tapPlacement && typeof tap?.createRewardedVideoAd === 'function') {
    return {
      kind: 'taptap_h5',
      adUnitId: tapPlacement.adUnitId,
      orientation: tapPlacement.orientation,
      show: (signal) => playTapTapRewardedAd(tap, tapPlacement.adUnitId, signal, tapPlacement.orientation),
    };
  }
  // 3. 本地开发/演示模拟（线上打包自动关闭）
  if (isSimAllowed() && simHandler) {
    return {
      kind: 'sim',
      show: (signal, placement) => simHandler(placement, signal),
    };
  }
  return null;
}

export function isAdAvailable() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return Boolean(resolveAdProvider());
}

/** 统一的激励视频播放入口：自动静音回调、异常兜底，返回 { rewarded, aborted, providerKind, error }。 */
export async function watchRewardedAd(placementId, { onSuspendAudio, onResumeAudio, signal } = {}) {
  const provider = resolveAdProvider();
  if (!provider) return { rewarded: false, aborted: false, providerKind: null, error: '当前环境暂未接入激励视频' };
  const placement = AD_PLACEMENTS[placementId] || { id: placementId, title: '激励视频', rewardDesc: '' };
  const controller = signal ? null : new AbortController();
  const useSignal = signal || controller.signal;
  try {
    onSuspendAudio?.();
    const res = await provider.show(useSignal, placement);
    return { rewarded: res?.rewarded === true, aborted: Boolean(useSignal.aborted), providerKind: provider.kind };
  } catch (err) {
    if (useSignal.aborted) {
      return { rewarded: false, aborted: true, providerKind: provider.kind };
    }
    console.warn('激励视频暂不可用', err?.errCode || err?.code || err?.message || 'AD_UNAVAILABLE');
    return { rewarded: false, aborted: false, providerKind: provider.kind, error: '广告暂不可用，请稍后重试' };
  } finally {
    onResumeAudio?.();
  }
}
