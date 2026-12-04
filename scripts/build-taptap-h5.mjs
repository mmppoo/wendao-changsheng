/**
 * TapTap H5 商业包一键打包脚本（零外部 npm 依赖）：
 *
 * 输出符合 TapTap H5 上传规范的离线自包含 ZIP：
 *   wendao-h5-<version>.zip
 *   └── wendao-h5/
 *       ├── index.html   （去除外部 CDN 字体链接，注入 disable-sim 与可选广告位/隐私链接）
 *       ├── styles/
 *       └── src/
 *
 * 用法：
 *   node scripts/build-taptap-h5.mjs
 *   node scripts/build-taptap-h5.mjs --rewarded-ad-unit 1234567
 *   node scripts/build-taptap-h5.mjs --rewarded-ad-unit 1234567 --privacy-url https://example.com/privacy.html
 *   node scripts/build-taptap-h5.mjs --out dist/taptap-h5/custom.zip
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

function parseArgs(argv) {
  const out = {
    rewardedAdUnit: '',
    rewardedAdUnitLandscape: '',
    apiBase: '',
    apiDev: false,
    privacyUrl: '',
    outZip: '',
    folderName: 'wendao-h5',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--api-base' && argv[i + 1]) { out.apiBase = argv[++i].trim().replace(/\/+$/, ''); continue; }
    if (a === '--api-dev') { out.apiDev = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i].trim() : '1'; continue; }
    if (a === '--rewarded-ad-unit' && argv[i + 1]) { out.rewardedAdUnit = argv[++i].trim(); }
    else if (a.startsWith('--rewarded-ad-unit=')) { out.rewardedAdUnit = a.slice('--rewarded-ad-unit='.length).trim(); }
    else if (a === '--rewarded-ad-unit-landscape' && argv[i + 1]) { out.rewardedAdUnitLandscape = argv[++i].trim(); }
    else if (a.startsWith('--rewarded-ad-unit-landscape=')) { out.rewardedAdUnitLandscape = a.slice('--rewarded-ad-unit-landscape='.length).trim(); }
    else if (a === '--privacy-url' && argv[i + 1]) { out.privacyUrl = argv[++i].trim(); }
    else if (a.startsWith('--privacy-url=')) { out.privacyUrl = a.slice('--privacy-url='.length).trim(); }
    else if (a === '--out' && argv[i + 1]) { out.outZip = argv[++i].trim(); }
    else if (a.startsWith('--out=')) { out.outZip = a.slice('--out='.length).trim(); }
    else if (a === '--dir' && argv[i + 1]) { out.folderName = argv[++i].trim(); }
    else if (a.startsWith('--dir=')) { out.folderName = a.slice('--dir='.length).trim(); }
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(out.folderName)) {
    throw new Error(`Invalid --dir folderName: ${out.folderName}`);
  }
  return out;
}

function escapeAttr(v) {
  return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function copyTree(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (ent.name === '.DS_Store' || ent.name.startsWith('._')) continue;
    const s = path.join(srcDir, ent.name);
    const d = path.join(dstDir, ent.name);
    if (ent.isDirectory()) {
      copyTree(s, d);
    } else if (ent.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

const opts = parseArgs(process.argv.slice(2));
const outDir = path.join(root, 'dist', 'taptap-h5');
const zipPath = opts.outZip
  ? path.resolve(root, opts.outZip)
  : path.join(outDir, `wendao-h5-${pkg.version}.zip`);
const stageRoot = path.join(outDir, '.stage');
const gameDir = path.join(stageRoot, opts.folderName);

fs.rmSync(stageRoot, { recursive: true, force: true });
fs.mkdirSync(gameDir, { recursive: true });
fs.mkdirSync(path.dirname(zipPath), { recursive: true });

function stripElementById(srcHtml, id) {
  const openRe = new RegExp(`(?:<!--[^\\n]*-->\\s*)?<div\\b[^>]*\\bid="${id}"[^>]*>`, 'i');
  const m = openRe.exec(srcHtml);
  if (!m) return srcHtml;
  const start = m.index;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = m.index + m[0].length - (m[0].length - m[0].toLowerCase().lastIndexOf('<div'));
  tagRe.lastIndex = srcHtml.indexOf('<div', m.index);
  let depth = 0;
  let end = -1;
  let tm;
  while ((tm = tagRe.exec(srcHtml)) !== null) {
    if (tm[0].startsWith('</')) depth -= 1;
    else depth += 1;
    if (depth === 0) {
      end = tm.index + tm[0].length;
      break;
    }
  }
  if (end < 0) return srcHtml;
  return srcHtml.slice(0, start) + srcHtml.slice(end).replace(/^\s*\n/, '');
}

// 1. 生成离线自包含 index.html：去掉外部 CDN 字体链接与本地模拟播放器节点，注入禁用模拟标记及广告位 / 隐私政策地址
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
html = html.replace(/<noscript>\s*<link[^>]+href="https:\/\/cdn\.jsdelivr\.net\/[^"]*"[^>]*>\s*<\/noscript>\s*/gi, '');
html = html.replace(/<link[^>]+href="https:\/\/cdn\.jsdelivr\.net\/[^"]*"[^>]*>\s*/gi, '');
html = stripElementById(html, 'ad-sim-overlay');
html = html.replace(
  /<meta\s+name="wendao-taptap-rewarded-ad-unit"\s+content="[^"]*"\s*\/?>/i,
  `<meta name="wendao-taptap-rewarded-ad-unit" content="${escapeAttr(opts.rewardedAdUnit)}" />`,
);
html = html.replace(
  /<meta\s+name="wendao-taptap-rewarded-ad-unit-landscape"\s+content="[^"]*"\s*\/?>/i,
  `<meta name="wendao-taptap-rewarded-ad-unit-landscape" content="${escapeAttr(opts.rewardedAdUnitLandscape)}" />`,
);
html = html.replace(
  /<meta\s+name="wendao-privacy-url"\s+content="[^"]*"\s*\/?>/i,
  `<meta name="wendao-privacy-url" content="${escapeAttr(opts.privacyUrl)}" />\n<meta name="wendao-taptap-disable-sim" content="true" />`,
);

// v10.1 仙界联网：账号服务地址（不传就是单机，正式提审前要确认过域名白名单）
html = html.replace(/<meta\s+name="wendao-api-base"\s+content="[^"]*"\s*\/?>/i, `<meta name="wendao-api-base" content="${escapeAttr(opts.apiBase)}" />`);
html = html.replace(/<meta\s+name="wendao-version"\s+content="[^"]*"\s*\/?>/i, `<meta name="wendao-version" content="${escapeAttr(pkg.version)}" />`);
html = html.replace(/<meta\s+name="wendao-api-dev"\s+content="[^"]*"\s*\/?>/i, `<meta name="wendao-api-dev" content="${escapeAttr(opts.apiDev || '')}" />`);

if (/cdn\.jsdelivr\.net|fonts\.googleapis\.com/i.test(html)) {
  throw new Error('Preflight failed: external CDN link still present in TapTap H5 index.html');
}
if (!html.includes('name="wendao-taptap-disable-sim" content="true"')) {
  throw new Error('Preflight failed: wendao-taptap-disable-sim meta missing');
}
if (html.includes('id="ad-sim-overlay"')) {
  throw new Error('Preflight failed: #ad-sim-overlay node was not stripped from TapTap H5 index.html');
}

fs.writeFileSync(path.join(gameDir, 'index.html'), html, 'utf8');

// 2. 复制样式与 ES 模块源码（全 Canvas 像素实时点绘，零大体积外部媒体）
copyTree(path.join(root, 'styles'), path.join(gameDir, 'styles'));
copyTree(path.join(root, 'src'), path.join(gameDir, 'src'));
// v9.13.1 背景音乐
if (fs.existsSync(path.join(root, 'audio'))) copyTree(path.join(root, 'audio'), path.join(gameDir, 'audio'));

// 3. 使用 Python zipfile 产出洁净 POSIX ZIP（零 __MACOSX / .DS_Store，根目录唯一文件夹）
fs.rmSync(zipPath, { force: true });
const pyPack = `
import os, sys, zipfile
stage_root, zip_path, folder = sys.argv[1], sys.argv[2], sys.argv[3]
entries = []
with zipfile.ZipFile(zip_path, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for dirpath, dirnames, filenames in os.walk(stage_root):
        dirnames[:] = sorted(d for d in dirnames if not d.startswith('.') and d != '__MACOSX')
        for fn in sorted(filenames):
            if fn.startswith('.') or fn.startswith('._'):
                continue
            full = os.path.join(dirpath, fn)
            arc = os.path.relpath(full, stage_root).replace(os.sep, '/')
            zf.write(full, arc)
            entries.append(arc)

# Preflight 校验
with zipfile.ZipFile(zip_path, 'r') as zf:
    names = zf.namelist()
    top_levels = sorted({n.split('/', 1)[0] for n in names})
    assert top_levels == [folder], f"Expected single top-level folder [{folder}], got {top_levels}"
    assert f"{folder}/index.html" in names, f"Missing {folder}/index.html"
    assert not any(n.startswith('__MACOSX') or '/.DS_Store' in n or '/._' in n for n in names), "Dirty macOS metadata found"
print(f"{len(names)}")
`;
const countOut = execFileSync('python3', ['-c', pyPack, stageRoot, zipPath, opts.folderName], { encoding: 'utf8' }).trim();

// 清理临时 staging 目录，保持输出目录洁净
fs.rmSync(stageRoot, { recursive: true, force: true });

const sizeKb = (fs.statSync(zipPath).size / 1024).toFixed(1);
const adParts = [
  opts.rewardedAdUnit ? `rewardedAdUnit=${opts.rewardedAdUnit}` : '',
  opts.rewardedAdUnitLandscape ? `landscape=${opts.rewardedAdUnitLandscape}` : '',
].filter(Boolean);
const adMode = adParts.length ? adParts.join(', ') : 'ad-free (no adUnitId)';
console.log(`built ${path.relative(root, zipPath)} (${sizeKb} KB, ${countOut} files, root=${opts.folderName}/, ${adMode}${opts.apiBase ? `, 联网=${opts.apiBase}${opts.apiDev ? "（测试登录）" : ""}` : ", 单机"})`);
