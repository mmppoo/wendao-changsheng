// 登录底层回归一键跑（每个版本提审前必须全过，见 docs/登录底层规范.md）：
//   打 TapTap 包 → 解压 → 起本机测试服务器（临时数据库、测试登录码）→ 依次跑三套浏览器测试 → 任何一项失败退出码非 0。
// 用法：npm run test:login-e2e    （需要本机装有 Chrome；playwright-core 路径可用 PLAYWRIGHT_CORE 指定）
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repo = path.resolve(new URL('..', import.meta.url).pathname);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wendao-e2e-'));
const pkg = JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8'));
console.log(`打包 ${pkg.version}…`);
execFileSync('node', ['scripts/build-taptap-h5.mjs', '--api-base', 'https://sydnb.shop/wendao-api'], { cwd: repo, stdio: 'ignore' });
const zip = path.join(repo, 'dist/taptap-h5', `wendao-h5-${pkg.version}.zip`);
execFileSync('unzip', ['-qo', zip, '-d', tmp]);
const root = path.join(tmp, 'wendao-h5');
const port = 8600 + Math.floor(Math.random() * 300);
const api = `http://localhost:${port}/wendao-api`;
// 服务器代码：v10.0.14 起默认测线上正在跑的那套（在隔壁仙界分支 ../wendao-xian/server，独立审查指出以前默认测的是本仓库的旧服务器）；
// 没有隔壁目录时才退回本仓库的；E2E_SERVER_DIR 可以指定别的
const liveServer = path.join(repo, '..', 'wendao-xian');
const serverDir = process.env.E2E_SERVER_DIR || (fs.existsSync(path.join(liveServer, 'server', 'wendao-api.mjs')) ? liveServer : repo);
console.log(`服务器代码：${serverDir}`);
const srv = spawn('node', ['server/wendao-api.mjs'], { cwd: serverDir, env: { ...process.env, WENDAO_PORT: String(port), WENDAO_DB: path.join(tmp, 'e2e.db'), WENDAO_DEV: '1', WENDAO_ADMIN_KEY: 'e2e' }, stdio: 'ignore' });
let up = false;
// 机器忙（同时跑别的测试）时服务器起得慢：最多等 30 秒
for (let i = 0; i < 150 && !up; i++) { await new Promise((r) => setTimeout(r, 200)); up = await fetch(`${api}/v1/health`).then((r) => r.ok).catch(() => false); }
if (!up) { console.log('本机测试服务器起不来'); srv.kill(); process.exit(1); }
const env = { ...process.env, E2E_API: api };
let failed = 0;
for (const [name, args] of [['异常情况', ['login-chaos.mjs', root, '异常']], ['存不了东西的手机', ['login-broken-storage.mjs', root, '坏存储']], ['正常手机存档流程', ['login-save-flow.mjs', root]]]) {
  console.log(`\n== ${name}`);
  try { execFileSync('node', [path.join(repo, 'tests-e2e', args[0]), ...args.slice(1)], { env, stdio: 'inherit', timeout: 600000 }); }
  catch { failed++; console.log(`!! ${name} 有失败`); }
}
srv.kill();
console.log(failed ? `\n登录回归：${failed} 套有失败，不能提审` : '\n登录回归：全部通过');
process.exit(failed ? 1 : 0);
