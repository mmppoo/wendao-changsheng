#!/usr/bin/env node
/**
 * 上传 TapTap H5 包（固定竖屏）。
 * 用法：npm run upload:taptap -- dist/taptap-h5/wendao-h5-<版本>.zip [--yes]
 *
 * 为什么要有这个脚本：taptap-cli upload-h5-package 不带 --screen-orientation 时默认按「横屏」登记，
 * 2026-12-01 的 9.6 / 9.7 两次上传都因此被强制横屏，玩家测完灵根就点不动。本游戏只按竖屏设计，
 * 所以上传必须走本脚本（固定 --screen-orientation 1），上传后再核对后台登记的方向。
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const APP_ID = '1111178';
const DEV_ID = '524427';
const args = process.argv.slice(2);
const zip = args.find((a) => a.endsWith('.zip'));
const yes = args.includes('--yes');
if (!zip) {
  console.error('请提供 zip 路径，例如：npm run upload:taptap -- dist/taptap-h5/wendao-h5-9.7.1.zip --yes');
  process.exit(1);
}
const dir = path.dirname(path.resolve(zip));
const file = path.basename(zip);
const run = (cmd, cmdArgs, opts = {}) => execFileSync(cmd, cmdArgs, { encoding: 'utf8', ...opts });

const out = run('taptap-cli', ['upload-h5-package', file, '--app-id', APP_ID, '--dev-id', DEV_ID, '--screen-orientation', '1', yes ? '--yes' : '--dry-run'], { cwd: dir });
console.log(out);
if (!yes) process.exit(0);
const listed = JSON.parse(run('taptap-cli', ['package-management', 'list-h5-packages', '--app-id', APP_ID, '--dev-id', DEV_ID, '--data', '{"page":1,"page_size":1}']));
const latest = listed?.data?.result?.list?.[0];
if (!latest || latest.screen_orientation !== 1) {
  console.error('⚠️ 后台登记的方向不是竖屏，请勿提审！', latest);
  process.exit(2);
}
console.log(`✅ 已上传：包 ${latest.package_id}，后台方向 = 竖屏`);
