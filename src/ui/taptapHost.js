/**
 * TapTap H5 容器宿主适配（安全区 + 右上角胶囊避让 + 屏幕尺寸兜底）：
 * 实测在 TapTap iOS/Android 容器中 env(safe-area-inset-*) 可能读出 0，
 * 因此优先通过 tap.getSystemInfoSync() 与 tap.getMenuButtonBoundingClientRect()
 * 精确计算顶栏避让高度与右上角胶囊留白，写入 CSS 变量供样式层消费。
 */
export function initTapTapHost() {
  const doc = typeof document !== 'undefined' ? document.documentElement : null;
  if (!doc) return { inTapTap: false };

  function detectTapHost() {
    const tap = globalThis.tap || globalThis.TapTapH5 || null;
    const inTapTap = Boolean(
      tap && (
        typeof tap.getSystemInfoSync === 'function'
        || typeof tap.createRewardedVideoAd === 'function'
        || typeof tap.getMenuButtonBoundingClientRect === 'function'
      ),
    );
    return { tap, inTapTap };
  }

  function syncViewportVars() {
    // 兼容老手机 WebView（<Chrome 105）不支持 100dvh：写入真实 innerHeight
    const vh = window.innerHeight || doc.clientHeight || 667;
    doc.style.setProperty('--app-vh', `${vh}px`);

    const { tap, inTapTap } = detectTapHost();
    if (!inTapTap) return;
    doc.dataset.taptapH5 = '1';
    try {
      const sys = typeof tap.getSystemInfoSync === 'function' ? (tap.getSystemInfoSync() || {}) : {};
      const rect = typeof tap.getMenuButtonBoundingClientRect === 'function'
        ? (tap.getMenuButtonBoundingClientRect() || null)
        : null;
      const statusBar = Number(sys.statusBarHeight) || 0;
      const safeTop = Math.max(statusBar, Number(sys.safeArea?.top) || 0);
      const winH = Number(sys.windowHeight) || vh;
      const winW = Number(sys.windowWidth) || window.innerWidth || 390;
      const safeBottom = sys.safeArea && Number.isFinite(sys.safeArea.bottom)
        ? Math.max(0, Math.round(winH - sys.safeArea.bottom))
        : 0;
      let capsuleRight = 0;
      let topPad = safeTop;
      if (rect && rect.width > 0) {
        capsuleRight = Math.max(0, Math.round(winW - rect.left + 8));
        topPad = Math.max(topPad, Math.round(rect.top));
      }
      doc.style.setProperty('--tap-safe-top', `${Math.min(64, Math.max(0, topPad))}px`);
      doc.style.setProperty('--tap-safe-bottom', `${Math.min(48, Math.max(0, safeBottom))}px`);
      doc.style.setProperty('--tap-capsule-right', `${Math.min(130, Math.max(0, capsuleRight))}px`);
    } catch { /* ignore */ }
  }

  syncViewportVars();
  if (typeof document !== 'undefined' && document.readyState !== 'complete') {
    window.addEventListener('load', syncViewportVars, { once: true, passive: true });
  }
  setTimeout(syncViewportVars, 300);
  window.addEventListener('resize', syncViewportVars, { passive: true });
  window.addEventListener('orientationchange', () => setTimeout(syncViewportVars, 180), { passive: true });
  return {
    get inTapTap() {
      return detectTapHost().inTapTap;
    },
    sync: syncViewportVars,
  };
}
