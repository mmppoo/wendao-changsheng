/**
 * v9.14 TapTap 云存档（跟着玩家的 TapTap 账号走，不经过我们自己的服务器）。
 *
 * 规矩（防止云存档反过来把好存档盖掉）：
 * 1. 这次打开游戏后，没先成功查过云端列表之前，一律不上传；查失败也不上传，隔一会儿再查。
 * 2. 云端进度比本机多（清过缓存、换了手机）时停住上传，等玩家选「找回」（合并，不丢东西）
 *    或明确选「以本机为准」之后才恢复。
 * 3. 只用一个云存档，名字固定；整份进度打成一个包。上传排队、一次一个，两次至少隔 65 秒（官方限一分钟一次）。
 * 4. 拿不到 tap 的云存档接口（网页里、老版本 TapTap）就整个不启用，游戏照旧只存本机。
 */

export const CLOUD_ARCHIVE_NAME = 'wendao_main';
export const CLOUD_FILE = 'wendao_cloud.json';
export const CLOUD_MIN_GAP_MS = 65 * 1000;
export const CLOUD_IDLE_GAP_MS = 3 * 60 * 1000;
export const CLOUD_RETRY_MS = 2 * 60 * 1000;

const ERR_TEXT = {
  400000: '存档太大',
  400001: '上传太频繁',
  400002: '云端存档不存在',
  400003: '云端存档数量满了',
  400007: '上一个请求还没完成',
  400009: '存档名无效',
  400100: '云存档初始化失败（可能没登录 TapTap）',
  400101: '本地文件不存在',
  400200: '文件路径无效',
};

export function cloudErrorText(err) {
  if (!err) return '';
  const no = Number(err.errno ?? err.code);
  const msg = ERR_TEXT[no] || String(err.errMsg || err.message || err || '未知错误');
  return Number.isFinite(no) && no ? `${msg}（错误码 ${no}）` : msg;
}

/** 取 TapTap 云存档接口；缺任何一样就返回 null（不启用）。 */
export function cloudApi(tap = globalThis.tap || globalThis.TapTapH5 || null) {
  try {
    if (!tap || typeof tap.getCloudSaveManager !== 'function' || typeof tap.getFileSystemManager !== 'function') return null;
    const dir = tap.env?.USER_DATA_PATH;
    if (typeof dir !== 'string' || !dir) return null;
    const csm = tap.getCloudSaveManager();
    const fsm = tap.getFileSystemManager();
    if (!csm || !fsm) return null;
    for (const fn of ['getArchiveList', 'createArchive', 'updateArchive', 'getArchiveData']) if (typeof csm[fn] !== 'function') return null;
    if (typeof fsm.writeFile !== 'function' || typeof fsm.readFile !== 'function') return null;
    return { csm, fsm, dir };
  } catch {
    return null;
  }
}

/** 官方接口既能回调又能返回 Promise；两种都接住，谁先到用谁。 */
export const CLOUD_CALL_TIMEOUT_MS = 15000;
function call(obj, fn, args = {}) {
  return new Promise((resolve, reject) => {
    let done = false;
    const ok = (v) => { if (!done) { done = true; resolve(v); } };
    const bad = (e) => { if (!done) { done = true; reject(e || { errMsg: '失败' }); } };
    // v10.0.8 TapTap 有时不回话：15 秒没结果按失败算，不能让打开游戏一直卡在「正在同步云端存档」
    const tm = setTimeout(() => bad({ errMsg: `${fn} 超时` }), CLOUD_CALL_TIMEOUT_MS);
    tm?.unref?.();
    try {
      const r = obj[fn]({ ...args, success: ok, fail: bad });
      if (r && typeof r.then === 'function') r.then(ok, bad);
    } catch (e) {
      bad(e);
    }
  });
}

function parseExtra(s) {
  try {
    const o = JSON.parse(s || 'null');
    return o && typeof o === 'object' ? o : null;
  } catch { return null; }
}

/** 云端摘要里有没有本机没有的东西（世数、轮回点更多，或者本机一个存档都没有而云端有）。 */
export function cloudAhead(cloud, local) {
  if (!cloud) return false;
  const c = { runs: Number(cloud.runs) || 0, karma: Number(cloud.karma) || 0, n: Number(cloud.n) || 0, cycle: Number(cloud.cycle) || 0 };
  const l = { runs: Number(local?.runs) || 0, karma: Number(local?.karma) || 0, n: Number(local?.n) || 0, cycle: Number(local?.cycle) || 0 };
  if (c.karma > l.karma || c.runs > l.runs || c.cycle > l.cycle) return true;
  if (c.n > 0 && l.n === 0) return true;
  if ((Number(cloud.xd) || 0) > (Number(local?.xd) || 0)) return true;
  // 按位置比：云端有本机没有的存档（只丢了手动玉简），或云端那份比本机新（另一台手机存过）
  if (cloud.s && typeof cloud.s === 'object') {
    const ls = local?.s && typeof local.s === 'object' ? local.s : {};
    for (const [k, t] of Object.entries(cloud.s)) {
      if (!(k in ls)) return true;
      if ((Number(t) || 0) > (Number(ls[k]) || 0) + 5) return true;
    }
  }
  return false;
}

/**
 * 云存档同步器。store 是 SaveStore；getTap 每次调用时再取（tap 可能稍晚注入）。
 * 状态 phase：off 不支持 / checking 查云端中 / ready 正常同步 / ahead 云端进度更多（停住上传）/ error 出错（稍后重试）
 */
export function createCloudSync({ store, getTap = () => globalThis.tap || globalThis.TapTapH5 || null, now = () => Date.now(), setTimer = setTimeout, clearTimer = clearTimeout, onStatus = null, readOnly = false } = {}) {
  const st = {
    phase: 'off',
    listed: false,
    archive: null, // { uuid, fileId, extra, modifiedTime }
    lastUploadAt: 0,
    lastSyncAt: 0,
    lastCheckAt: 0,
    lastError: null,
    dirty: false,
    busy: false,
  };
  let timer = null;
  let initPromise = null;
  const emit = () => { try { onStatus?.(status()); } catch { /* ignore */ } };
  const status = () => ({
    phase: st.phase,
    cloud: st.archive ? { ...(st.archive.extra || {}), modifiedTime: st.archive.modifiedTime || 0 } : null,
    lastSyncAt: st.lastSyncAt,
    error: st.lastError ? cloudErrorText(st.lastError) : '',
    errno: st.lastError ? Number(st.lastError.errno ?? st.lastError.code) || 0 : 0,
    dirty: st.dirty,
    busy: st.busy,
  });

  function fail(err) {
    st.lastError = err || { errMsg: '未知错误' };
  }

  async function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      const api = cloudApi(getTap());
      if (!api) { st.phase = 'off'; emit(); return status(); }
      st.phase = 'checking';
      st.lastCheckAt = now();
      emit();
      try {
        const res = await call(api.csm, 'getArchiveList');
        const saves = Array.isArray(res?.saves) ? res.saves : [];
        const mine = saves
          .filter((x) => x && x.name === CLOUD_ARCHIVE_NAME)
          .sort((a, b) => (Number(b.modifiedTime) || 0) - (Number(a.modifiedTime) || 0))[0];
        st.archive = mine ? { uuid: mine.uuid, fileId: mine.fileId, extra: parseExtra(mine.extra), modifiedTime: Number(mine.modifiedTime) || 0 } : null;
        st.listed = true;
        st.lastError = null;
        st.phase = cloudAhead(st.archive?.extra, store.summary()) ? 'ahead' : 'ready';
      } catch (err) {
        fail(err);
        st.listed = false;
        st.phase = 'error';
      }
      emit();
      if (st.phase === 'ready' && st.dirty) schedule(CLOUD_MIN_GAP_MS);
      return status();
    })();
    try { return await initPromise; } finally { initPromise = null; }
  }

  function schedule(gap) {
    if (st.phase !== 'ready' || !st.listed) return;
    if (timer) clearTimer(timer);
    const wait = Math.max(0, st.lastUploadAt + gap - now());
    timer = setTimer(() => { timer = null; upload().catch(() => {}); }, wait);
  }

  async function upload({ force = false } = {}) {
    // v10.0.8 只读：进度以自家服务器为准，TapTap 云端只用来找回老存档，绝不写（免得盖掉唯一一份老存档）
    if (readOnly) return { ok: false, reason: '只读' };
    const api = cloudApi(getTap());
    if (!api || !st.listed) return { ok: false, reason: '云端还没连上' };
    if (st.phase !== 'ready' && !force) return { ok: false, reason: st.phase === 'ahead' ? '云端进度更多，先找回' : '云端暂不可用' };
    if (st.busy) { st.dirty = true; return { ok: false, reason: '正在上传' }; }
    if (now() - st.lastUploadAt < CLOUD_MIN_GAP_MS) { st.dirty = true; schedule(CLOUD_MIN_GAP_MS); return { ok: false, reason: '上传太频繁，稍后自动补传' }; }
    st.busy = true;
    st.dirty = false;
    emit();
    try {
      const bundle = store.exportBundle(now());
      const sum = store.summary(bundle);
      const extra = JSON.stringify({ v: 1, t: bundle.savedAt, ...sum });
      const filePath = `${api.dir}/${CLOUD_FILE}`;
      await call(api.fsm, 'writeFile', { filePath, data: JSON.stringify(bundle), encoding: 'utf8' });
      const archiveMetaData = { name: CLOUD_ARCHIVE_NAME, summary: `cycle ${sum.cycle} runs ${sum.runs} karma ${sum.karma} slots ${sum.n}`, extra };
      let res = null;
      st.lastUploadAt = now();
      if (st.archive?.uuid) {
        try {
          res = await call(api.csm, 'updateArchive', { archiveUUID: st.archive.uuid, archiveMetaData, archiveFilePath: filePath });
        } catch (err) {
          if (Number(err?.errno) !== 400002) throw err;
          res = null; // 云端那份被删了：下面改成新建
        }
      }
      if (!res) res = await call(api.csm, 'createArchive', { archiveMetaData, archiveFilePath: filePath });
      st.archive = { uuid: res?.uuid || st.archive?.uuid, fileId: res?.fileId || st.archive?.fileId, extra: parseExtra(extra), modifiedTime: Math.floor(now() / 1000) };
      st.lastSyncAt = now();
      st.lastError = null;
      st.phase = 'ready';
      return { ok: true };
    } catch (err) {
      fail(err);
      st.dirty = true;
      if (Number(err?.errno) === 400001 || Number(err?.errno) === 400007) schedule(CLOUD_MIN_GAP_MS);
      return { ok: false, reason: cloudErrorText(err) };
    } finally {
      st.busy = false;
      emit();
      if (st.dirty && st.phase === 'ready' && !timer) schedule(CLOUD_IDLE_GAP_MS);
    }
  }

  /** 本机存档变了。urgent：手动存档、一世结束、突破这类，尽快传（仍守一分钟一次）。 */
  function markDirty(urgent = false) {
    st.dirty = true;
    if (st.phase === 'error' && now() - st.lastCheckAt > CLOUD_RETRY_MS) { init().catch(() => {}); return; }
    if (st.phase !== 'ready') return;
    if (urgent) schedule(CLOUD_MIN_GAP_MS);
    else if (!timer) schedule(CLOUD_IDLE_GAP_MS);
  }

  /** 切后台：能传就马上传（不保证传完，关键节点已经传过）。 */
  function flushSoon() {
    if (st.phase === 'ready' && st.dirty && !st.busy && now() - st.lastUploadAt >= CLOUD_MIN_GAP_MS) upload().catch(() => {});
  }

  async function download() {
    const api = cloudApi(getTap());
    if (!api) throw { errMsg: '当前环境不支持云存档' };
    if (!st.archive?.uuid) throw { errMsg: '云端没有存档' };
    const res = await call(api.csm, 'getArchiveData', {
      archiveUUID: st.archive.uuid,
      archiveFileId: st.archive.fileId,
      targetFilePath: `${api.dir}/wendao_cloud_down.json`,
    });
    const filePath = res?.filePath || `${api.dir}/wendao_cloud_down.json`;
    const got = await call(api.fsm, 'readFile', { filePath, encoding: 'utf8' });
    const text = typeof got?.data === 'string' ? got.data : '';
    const bundle = JSON.parse(text);
    if (!bundle || bundle.kind !== 'wendao-cloud') throw { errMsg: '云端存档格式不对' };
    return bundle;
  }

  /** 从云端找回：合并进本机（decide 处理两边都有的玉简），然后恢复正常同步并把合并结果传上去。 */
  async function restore(decide) {
    const bundle = await download();
    const result = await store.mergeBundle(bundle, decide);
    st.phase = 'ready';
    st.lastError = null;
    st.dirty = true;
    emit();
    schedule(CLOUD_MIN_GAP_MS);
    return result;
  }

  /** 玩家明确选「以本机为准」：恢复同步，下次上传覆盖云端。 */
  function useLocal() {
    if (!st.listed) return false;
    st.phase = 'ready';
    st.dirty = true;
    emit();
    schedule(CLOUD_MIN_GAP_MS);
    return true;
  }

  return { init, upload, markDirty, flushSoon, download, restore, useLocal, status, _state: st };
}
