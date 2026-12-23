#!/usr/bin/env node
// One-click launcher for the harness-bot dev profile.
//
// harness-bot is a DSH plugin, not a service: DSH is the host process, ds-bot
// supplies the Bot/chat surface, and the `dev` profile composes all three. This
// script keeps the local pieces in sync (rendered assets, profile links) and
// then boots `dsh --profile dev`.
//
//   node scripts/start-harness-bot.mjs                 build/install only when needed, then boot
//   node scripts/start-harness-bot.mjs --check         verify only; never build, install or boot
//   node scripts/start-harness-bot.mjs --rebuild       force `build:assets`
//   node scripts/start-harness-bot.mjs --reinstall-profile
//   node scripts/start-harness-bot.mjs --clone-ds-bot  clone DS-Bot when it is missing (default)
//   node scripts/start-harness-bot.mjs --no-clone-ds-bot  fail instead of cloning a missing DS-Bot
//   node scripts/start-harness-bot.mjs --port 8080 --no-open
//
// Environment:
//   DS_BOT_PATH         ds-bot package dir (default <repo>/.dev-deps/DS-Bot/ds-bot)
//   HARNESS_BOT_PATH    harness-bot package dir (default <repo>/apps/harness-bot)
//   DSH_HOME            DSH home (default ~/.dsh)
//   DSH_BIN             dsh executable (default `dsh` on PATH)
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const botDir = resolve(process.env.HARNESS_BOT_PATH ?? join(repoRoot, 'apps', 'harness-bot'))
// Default DS-Bot checkout lives inside the repo (gitignored) so a fresh clone of
// this repository is self-contained on every machine and platform; override with
// DS_BOT_PATH to reuse an existing checkout.
const dsBotPath = resolve(process.env.DS_BOT_PATH ?? join(repoRoot, '.dev-deps', 'DS-Bot', 'ds-bot'))
const dsBotIsManaged = !process.env.DS_BOT_PATH
const dshHome = resolve(process.env.DSH_HOME ?? join(homedir(), '.dsh'))
const profileDir = join(dshHome, 'profiles', 'dev')
const isWindows = process.platform === 'win32'

// Flags this script understands; anything else is forwarded to `dsh web`.
const TAKES_VALUE = new Set([
  '--port', '--host', '--public-url', '--trusted-host', '--tls-cert', '--tls-key',
])
const opts = {
  check: false,
  noBuild: false,
  rebuild: false,
  reinstallProfile: false,
  cloneDsBot: true,
  help: false,
  port: '3080',
  hasPublicUrl: false,
  hasTrustedHost: false,
}
const dshArgsFromCli = []

for (let i = 0; i < process.argv.length - 2; i++) {
  const arg = process.argv[i + 2]
  switch (arg) {
    case '--check': opts.check = true; break
    case '--no-build': opts.noBuild = true; break
    case '--rebuild': opts.rebuild = true; break
    case '--reinstall-profile': opts.reinstallProfile = true; break
    case '--clone-ds-bot': opts.cloneDsBot = true; break
    case '--no-clone-ds-bot': opts.cloneDsBot = false; break
    case '-h':
    case '--help': opts.help = true; break
    case '--': break
    default:
      dshArgsFromCli.push(arg)
      if (arg === '--public-url') opts.hasPublicUrl = true
      if (arg === '--trusted-host') opts.hasTrustedHost = true
      if (TAKES_VALUE.has(arg) && i + 3 < process.argv.length) {
        const value = process.argv[i + 3]
        if (arg === '--port') opts.port = value
        dshArgsFromCli.push(value)
        i++
      }
  }
}

const HELP = `harness-bot 一键启动（DSH / DS Bot）

本仓库的主入口是 MCP：npm run bot:mcp -- --project <项目绝对路径>
这条脚本只负责 DSH 形态：确保技能资产与 DSH profile 就绪，
然后启动 \`dsh --profile dev\`（同时加载 ds-bot 宿主与 harness-bot 插件）。
支持语言：Java / Python / Go / Rust / Frontend。

用法:
  node scripts/start-harness-bot.mjs [选项] [dsh web 参数]

选项:
  --check                只检查环境与 profile，不构建、不安装、不启动
  --rebuild              强制重新渲染 assets
  --no-build             跳过构建（assets 必须已就绪）
  --reinstall-profile    强制重写 DSH dev profile 并 pnpm install
  --clone-ds-bot         默认行为：DS-Bot 缺失时自动 git clone 并构建（兼容保留）
  --no-clone-ds-bot      不自动 clone；DS-Bot 缺失时直接报错退出
  --port <n>             传给 dsh web：监听端口（默认 3080）
  --no-open              传给 dsh web：不自动打开浏览器
  --public-url <url>     传给 dsh web：打印/打开的地址（默认 http://localhost:<port>）
  --trusted-host <auth>  传给 dsh web：额外信任的 authority（默认 localhost:<port>）
  --host <ip>            传给 dsh web：绑定地址（必须是本机具体 IP，默认 127.0.0.1）
  -h, --help             显示本帮助

地址说明:
  脚本默认让 DSH 用 localhost 打印并打开 Web UI（绑定仍是 127.0.0.1）：
    --public-url http://localhost:<port>  --trusted-host localhost:<port>
  显式传 --public-url / --trusted-host 时以你传入的为准；--port 0 时端口由 OS 分配，
  只追加 --trusted-host localhost，打印地址由 DSH 决定。

环境变量:
  DS_BOT_PATH            ds-bot 目录（默认 <仓库>/.dev-deps/DS-Bot/ds-bot）
  HARNESS_BOT_PATH       harness-bot 目录（默认本仓库 apps/harness-bot）
  DSH_HOME               DSH 配置目录（默认 ~/.dsh）
  DSH_BIN                dsh 可执行文件（默认 PATH 中的 dsh）

示例:
  npm run start:bot
  npm run start:bot -- --port 8080 --no-open
  npm run start:bot -- --check
`

if (opts.help) {
  console.log(HELP)
  process.exit(0)
}

function fail(message, hint) {
  console.error(`\n[FAIL] ${message}`)
  if (hint) console.error(hint.split('\n').map((line) => `       ${line}`).join('\n'))
  process.exit(1)
}

function step(number, total, message) {
  console.log(`\n[${number}/${total}] ${message}`)
}

function shellQuote(cmd) {
  return isWindows && /\s/.test(cmd) ? `"${cmd}"` : cmd
}

function run(cmd, args, { cwd, capture = false } = {}) {
  return spawnSync(shellQuote(cmd), args, {
    cwd,
    shell: isWindows,
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  })
}

function samePath(a, b) {
  const left = resolve(a)
  const right = resolve(b)
  return isWindows ? left.toLowerCase() === right.toLowerCase() : left === right
}

function inspectDsBot() {
  if (!existsSync(dsBotPath)) {
    return { ok: false, reason: `DS-Bot 目录不存在：${dsBotPath}` }
  }
  const missing = ['plugin.js', 'client.js', 'link.js'].filter(
    (file) => !existsSync(join(dsBotPath, file)),
  )
  if (missing.length > 0) {
    return {
      ok: false,
      reason: `DS-Bot 缺少构建产物：${missing.join(', ')}`,
      hint: `cd ${dsBotPath} && npm install && npm run build`,
    }
  }
  return { ok: true }
}

function resolveDsh() {
  const candidates = process.env.DSH_BIN ? [process.env.DSH_BIN] : ['dsh']
  for (const cmd of candidates) {
    const result = run(cmd, ['--version'], { capture: true })
    if (result.status === 0) {
      return { cmd, version: (result.stdout || '').trim() }
    }
  }
  return null
}

function checkAssets() {
  const registry = join(botDir, 'assets', 'registry.json')
  if (!existsSync(registry)) {
    return { ok: false, reason: 'assets/registry.json 不存在' }
  }
  const result = run(process.execPath, [join(botDir, 'scripts', 'check-assets.mjs')], {
    cwd: botDir,
    capture: true,
  })
  if (result.status !== 0) {
    const output = `${result.stdout || ''}${result.stderr || ''}`.trim()
    return { ok: false, reason: 'assets 与 skills/ 的 sha256 不一致', output }
  }
  return { ok: true }
}

function buildAssets() {
  const build = run(process.execPath, [join(botDir, 'scripts', 'build-assets.mjs')], { cwd: botDir })
  if (build.status !== 0) return false
  const check = run('npm', ['run', 'check'], { cwd: botDir })
  return check.status === 0
}

function pnpmAvailable() {
  const result = run('pnpm', ['--version'], { cwd: homedir(), capture: true })
  return result.status === 0
}

function installProfile() {
  const result = run(process.execPath, [join(repoRoot, 'scripts', 'install-dev-profile.mjs')], {
    cwd: repoRoot,
  })
  return result.status === 0
}

function inspectProfile() {
  const pkgPath = join(profileDir, 'package.json')
  if (!existsSync(pkgPath)) {
    return { ok: false, reason: `profile 尚未安装：${profileDir}` }
  }
  let pkg
  try {
    pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
  } catch (error) {
    return { ok: false, reason: `无法解析 ${pkgPath}: ${error.message}` }
  }
  const dependencies = pkg.dependencies ?? {}
  const linkOf = (name) => {
    const spec = dependencies[name]
    return typeof spec === 'string' && spec.startsWith('link:')
      ? resolve(spec.slice('link:'.length))
      : null
  }
  const harnessLink = linkOf('harness-bot')
  const dsBotLink = linkOf('ds-bot')
  if (!harnessLink || !samePath(harnessLink, botDir)) {
    return {
      ok: false,
      reason: `profile 的 harness-bot 链接指向 ${harnessLink ?? '缺失'}，期望 ${botDir}`,
    }
  }
  if (!dsBotLink || !samePath(dsBotLink, dsBotPath)) {
    return {
      ok: false,
      reason: `profile 的 ds-bot 链接指向 ${dsBotLink ?? '缺失'}，期望 ${dsBotPath}`,
    }
  }
  for (const name of ['harness-bot', 'ds-bot']) {
    if (!existsSync(join(profileDir, 'node_modules', name, 'plugin.js'))) {
      return { ok: false, reason: `profile 的 node_modules/${name} 链接缺失或不完整` }
    }
  }
  const patchPath = join(profileDir, 'cordis.patch.yml')
  if (!existsSync(patchPath)) {
    return { ok: false, reason: `profile 缺少 ${patchPath}` }
  }
  if (!/defaultPreset:\s*workspace-write/.test(readFileSync(patchPath, 'utf8'))) {
    return { ok: false, reason: 'profile 的权限默认值不是 workspace-write' }
  }
  return { ok: true }
}

function cloneDsBot() {
  const checkoutDir = dirname(dsBotPath)
  if (existsSync(dsBotPath)) return
  if (existsSync(checkoutDir) && readdirSync(checkoutDir).length > 0) {
    fail(
      `无法自动 clone DS-Bot：${checkoutDir} 已存在且非空`,
      `清空该目录后重试，或把 DS_BOT_PATH 指向已有的 ds-bot 目录`,
    )
  }
  // git clone creates checkoutDir itself; its parent must already exist.
  mkdirSync(dirname(checkoutDir), { recursive: true })
  const result = run('git', ['clone', 'https://github.com/Fei2411/DS-Bot.git', checkoutDir], {
    cwd: repoRoot,
  })
  if (result.status !== 0) fail('git clone DS-Bot 失败', '检查网络与 git 凭据后重试')
}

function prepareDsBot() {
  if (!existsSync(join(dsBotPath, 'node_modules'))) {
    console.log('[INFO] 安装 DS-Bot 依赖：npm install')
    const install = run('npm', ['install', '--no-audit', '--no-fund'], { cwd: dsBotPath })
    if (install.status !== 0) fail('安装 DS-Bot 依赖失败', `cd ${dsBotPath} && npm install`)
  }
  const missing = ['plugin.js', 'client.js', 'link.js'].filter(
    (file) => !existsSync(join(dsBotPath, file)),
  )
  if (missing.length > 0) {
    console.log(`[INFO] 构建 DS-Bot（缺少 ${missing.join(', ')}）：npm run build`)
    const build = run('npm', ['run', 'build'], { cwd: dsBotPath })
    if (build.status !== 0) fail('构建 DS-Bot 失败', `cd ${dsBotPath} && npm run build`)
  }
}

const problems = []
const ensure = (ok, reason, hint) => {
  if (ok) return true
  if (opts.check) {
    problems.push({ reason, hint })
    return false
  }
  fail(reason, hint)
}

console.log('harness-bot 一键启动')
console.log(`  仓库:        ${repoRoot}`)
console.log(`  harness-bot: ${botDir}`)
console.log(`  DS-Bot:      ${dsBotPath}`)
console.log(`  DSH profile: ${profileDir}`)

const totalSteps = 4

// ── 1. Node / DS-Bot / DSH ──────────────────────────────────────────────────
step(1, totalSteps, '检查运行环境')
const [nodeMajor, nodeMinor] = process.versions.node.split('.').map(Number)
ensure(
  nodeMajor > 22 || (nodeMajor === 22 && nodeMinor >= 19),
  `Node 版本过低：${process.versions.node}，需要 >= 22.19`,
  '升级 Node 后重试：https://nodejs.org/',
)

let dsBotState = inspectDsBot()
if (!dsBotState.ok && !opts.check) {
  const missingCheckout = !existsSync(dsBotPath)
  if (missingCheckout && opts.cloneDsBot) {
    console.log(`[INFO] DS-Bot 缺失，自动 clone 到 ${dirname(dsBotPath)}`)
    cloneDsBot()
    prepareDsBot()
  } else if (!missingCheckout && dsBotIsManaged) {
    console.log(`[INFO] 修复 DS-Bot：${dsBotState.reason}`)
    prepareDsBot()
  }
  if (!missingCheckout || (missingCheckout && opts.cloneDsBot)) {
    dsBotState = inspectDsBot()
  }
}
const cloneHint = !opts.cloneDsBot
  ? `去掉 --no-clone-ds-bot 让脚本自动 clone 到 ${dirname(dsBotPath)} 并构建，` +
    '或设置 DS_BOT_PATH 指向已有的 ds-bot 目录'
  : `直接运行 npm run start:bot 会在缺失时自动 clone 到 ${dirname(dsBotPath)} 并构建（--check 只检查），` +
    '也可设置 DS_BOT_PATH 指向已有的 ds-bot 目录'
ensure(dsBotState.ok, dsBotState.reason, dsBotState.hint ?? cloneHint)

const dsh = resolveDsh()
ensure(
  Boolean(dsh),
  '未找到 dsh 命令',
  'npm i -g @deepseek-ai/dsh@0.2.2-rc.1\n' +
    '或用 DSH_BIN 指向 dsh 可执行文件（DS-Bot 0.3.8 的基线是 DSH 0.2.2-rc.1）',
)
if (dsh && !/^0\.2\.2/.test(dsh.version)) {
  console.warn(`[WARN] dsh 版本是 ${dsh.version}，DS-Bot 0.3.8 的基线是 0.2.2-rc.1`)
}

// ── 2. 技能资产 ─────────────────────────────────────────────────────────────
step(2, totalSteps, '检查技能资产（assets/）')
let assetsState = checkAssets()
if (opts.rebuild) {
  assetsState = { ok: false, reason: '指定了 --rebuild' }
}
if (!assetsState.ok && opts.noBuild) {
  fail(
    `assets 未就绪，但指定了 --no-build：${assetsState.reason}`,
    '去掉 --no-build，或先运行 npm run build:assets',
  )
}
if (!assetsState.ok && !opts.check) {
  console.log(`[INFO] 构建 assets：${assetsState.reason}`)
  if (!buildAssets()) {
    fail('构建 assets 失败', '查看上面的输出；可单独运行 npm run build:assets 排查')
  }
  assetsState = checkAssets()
}
ensure(
  assetsState.ok,
  assetsState.ok ? '' : `assets 未就绪：${assetsState.reason}`,
  assetsState.output || '运行 npm run build:assets 重新渲染，或检查 skills/ 源技能包',
)

// ── 3. DSH profile ─────────────────────────────────────────────────────────
step(3, totalSteps, '检查 DSH dev profile')
let profileState = inspectProfile()
if (opts.reinstallProfile) {
  profileState = { ok: false, reason: '指定了 --reinstall-profile' }
}
if (!profileState.ok && !opts.check) {
  console.log(`[INFO] 安装/修复 profile：${profileState.reason}`)
  if (!pnpmAvailable()) {
    fail(
      '安装 DSH profile 需要 pnpm，但未找到 pnpm',
      'npm i -g pnpm\n或 corepack enable pnpm',
    )
  }
  if (!installProfile()) {
    fail('安装 DSH profile 失败', '查看上面的 pnpm 输出；也可单独运行 node scripts/install-dev-profile.mjs')
  }
  profileState = inspectProfile()
}
ensure(
  profileState.ok,
  profileState.ok ? '' : `profile 未就绪：${profileState.reason}`,
  '运行 node scripts/install-dev-profile.mjs 重装 profile',
)

// ── 4. 启动 ─────────────────────────────────────────────────────────────────
step(4, totalSteps, opts.check ? '汇总检查结果' : '启动 DSH')

if (opts.check) {
  if (problems.length > 0) {
    console.error('\n[NOT READY] 以下问题需要先解决：')
    for (const problem of problems) {
      console.error(`  - ${problem.reason}`)
      if (problem.hint) {
        console.error(problem.hint.split('\n').map((line) => `      ${line}`).join('\n'))
      }
    }
    process.exit(1)
  }
  console.log('\n[OK] 环境与 profile 均已就绪，可以运行 npm run start:bot 启动')
  process.exit(0)
}

const dshArgs = ['--profile', 'dev', ...dshArgsFromCli]
// Print and open the UI on localhost by default. DSH binds 127.0.0.1, but its
// browser-trust fence compares Origin with Host: a page opened on 127.0.0.1 while
// the user is on localhost (or a proxy that blocks the literal IP) turns every
// /api call into 403. Advertising localhost and admitting it keeps both sides the
// same authority. `--port 0` leaves the port to the OS, so only trust is added.
const ephemeralPort = String(opts.port) === '0'
if (!opts.hasPublicUrl && !ephemeralPort) {
  dshArgs.push('--public-url', `http://localhost:${opts.port}`)
}
if (!opts.hasTrustedHost) {
  dshArgs.push('--trusted-host', ephemeralPort ? 'localhost' : `localhost:${opts.port}`)
}
console.log(`> ${dsh.cmd} ${dshArgs.join(' ')}`)
console.log('\n提示：在 Web UI 里把 Bot 的工作目录设为你的项目根；没有 .harness/ 时让 Bot 调 harness_apply。')
console.log('流水线：harnessing → impact-analysis → tech-design → coding-skill → unit-test-write → expert-reviewer → human-review-guide → unit-test-ci → deploy-verify。')
console.log('支持语言：Java / Python / Go / Rust / Frontend。Kettu / Cursor / Claude Code 请走 MCP：npm run bot:mcp -- --project <项目绝对路径>\n')
const child = run(dsh.cmd, dshArgs, { cwd: repoRoot })
process.exit(child.status ?? 1)
