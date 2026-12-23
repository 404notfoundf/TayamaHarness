#!/usr/bin/env node
// One-click launcher for the OpenMausBot form of harness-bot.
//
// Unlike the DSH plugin, OpenMausBot is an application: it starts a server and a
// web UI, and the harness tools come from an MCP server the app spawns. This
// script prepares the shared pieces (assets, project skills, MCP config) and then
// boots OpenMausBot's server + Vite UI.
//
//   node scripts/start-openmausbot-harness-bot.mjs
//   node scripts/start-openmausbot-harness-bot.mjs --project C:/code/my-app --lang go
//   node scripts/start-openmausbot-harness-bot.mjs --quickstart --project C:/code/my-app --app C:/path/OpenMausBot.exe
//   node scripts/start-openmausbot-harness-bot.mjs --check
//   node scripts/start-openmausbot-harness-bot.mjs --prepare-only
//
// Environment:
//   OPENMAUSBOT_PATH   OpenMausBot checkout (default <repo>/.dev-deps/OpenMausBot)
//   HARNESS_BOT_PATH   harness-bot package dir (default <repo>/apps/harness-bot)
//   HARNESS_PROJECT    project root (same as --project)
//   OMB_DATA_DIR       OpenMausBot data folder (default ~/.openmausbot)
//   OMB_PORT           OpenMausBot server port (default 8799)
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn, spawnSync } from 'node:child_process'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const botDir = resolve(process.env.HARNESS_BOT_PATH ?? join(repoRoot, 'apps', 'harness-bot'))
let openMausBotPath = resolve(
  process.env.OPENMAUSBOT_PATH ?? join(repoRoot, '.dev-deps', 'OpenMausBot'),
)
const dataDir = resolve(process.env.OMB_DATA_DIR ?? join(homedir(), '.openmausbot'))
const configFile = join(dataDir, 'config.json')
const demoProject = join(homedir(), 'openmausbot-harness-demo')

const opts = {
  check: false,
  quickstart: false,
  botName: '',
  prepareOnly: false,
  noBuild: false,
  rebuild: false,
  noSkills: false,
  noConfig: false,
  autoInstall: true,
  serverOnly: false,
  desktop: false,
  noOpen: false,
  project: process.env.HARNESS_PROJECT ? resolve(process.env.HARNESS_PROJECT) : '',
  configureBot: '',
  force: false,
  demo: false,
  demoDir: '',
  app: '',
  lang: '',
  full: false,
  port: process.env.OMB_PORT ?? '8799',
  help: false,
}

const argv = process.argv.slice(2)
for (let i = 0; i < argv.length; i++) {
  const arg = argv[i]
  switch (arg) {
    case '--project':
      opts.project = resolve(argv[++i] ?? '')
      break
    case '--demo': {
      opts.demo = true
      const next = argv[i + 1]
      if (next && !next.startsWith('-')) {
        opts.demoDir = resolve(next)
        i++
      }
      break
    }
    case '--app':
      opts.app = resolve(argv[++i] ?? '')
      break
    case '--lang':
    case '--language':
      opts.lang = String(argv[++i] ?? '')
      break
    case '--full':
      opts.full = true
      break
    case '--check':
      opts.check = true
      break
    case '--prepare-only':
      opts.prepareOnly = true
      break
    case '--no-build':
      opts.noBuild = true
      break
    case '--rebuild':
      opts.rebuild = true
      break
    case '--no-skills':
      opts.noSkills = true
      break
    case '--no-config':
      opts.noConfig = true
      break
    case '--install':
      opts.autoInstall = true
      break
    case '--no-install':
      opts.autoInstall = false
      break
    case '--server-only':
      opts.serverOnly = true
      break
    case '--desktop':
      opts.desktop = true
      break
    case '--no-open':
      opts.noOpen = true
      break
    case '--quickstart':
    case '--one-click':
      opts.quickstart = true
      break
    case '--bot':
      opts.botName = String(argv[++i] ?? '').trim()
      break
    case '--configure-bot':
      opts.configureBot = String(argv[++i] ?? '')
      break
    case '--force':
      opts.force = true
      break
    case '--port':
      opts.port = String(argv[++i] ?? opts.port)
      break
    case '--openmausbot': {
      const value = resolve(argv[++i] ?? '')
      process.env.OPENMAUSBOT_PATH = value
      openMausBotPath = value
      break
    }
    case '--project-dir':
      opts.project = resolve(argv[++i] ?? '')
      break
    case '-h':
    case '--help':
      opts.help = true
      break
    default:
      fail(`未知参数：${arg}（用 --help 查看用法）`)
  }
}

const HELP = `OpenMausBot 版 harness-bot 一键启动

准备顺序：构建共享 assets → 安装项目技能到 .agents/skills → 合并
~/.openmausbot/config.json 的 mcpServers.harness → 启动 OpenMausBot。

启动方式二选一：
  * 源码 checkout（默认）：运行 pnpm dev:server + pnpm dev，需要 --openmausbot 目录
  * 已安装应用：--app <OpenMausBot.exe>，不要求本地源码 checkout
已运行时会自动复用，不会重复启动；配置写入后重启 OpenMausBot 生效。

一键（推荐给新用户）：--quickstart [--app <exe>]
  写 MCP 配置 + New bot 默认值（Standing instructions、harness access），
  再启动桌面端。项目目录、Bot 名字、工作位置都在 MausBot 的 GUI 里选。

桌面版的 UI 在 http://127.0.0.1:8799（应用窗口自带信任）；
源码方式的浏览器 UI 在 http://localhost:5199。

用法:
  node scripts/start-openmausbot-harness-bot.mjs [选项]

选项:
  --project <dir>     可选：把项目技能装到这个目录，并安装它的语言技能；
                      不影响 Bot 的 working folder（那个在 GUI 里选）
  --demo [dir]        仅测试用：创建 demo 并安装技能到它（默认
                      ~/openmausbot-harness-demo）
  --app <exe>         启动已安装的 OpenMausBot 应用，不要求本地源码
  --lang <lang>       技能语言（java|python|go|rust|frontend）；默认检测项目
  --full              安装所选语言的全部技能（默认只装阶段核心）
  --check             只检查环境，不构建、不安装、不写配置、不启动
  --prepare-only      完成构建/技能/配置后退出，不启动 OpenMausBot；不需要源码
  --no-build          跳过 assets 构建
  --rebuild           强制重建 assets
  --no-skills         跳过项目技能安装
  --no-config         不写 OpenMausBot 的 mcpServers.harness
  --install           依赖缺失时运行 pnpm install（默认开启）
  --no-install        依赖缺失时直接失败
  --server-only       只启动 pnpm dev:server（不启动 Vite UI）
  --desktop           额外启动 pnpm dev:desktop（需要显示环境）
  --no-open           启动成功后不自动打开浏览器
  --quickstart        一键：写 MCP 配置 + New bot 默认值（Standing
                      instructions、harness access），再启动桌面端
  --bot <name>        可选：配合 --quickstart 顺带更新这个已有 Bot
                      （需要先完全退出 MausBot）
  --configure-bot <name> 给已有 Bot 写入 SOUL + harness MCP（不改 working folder）
  --force             配合 --configure-bot，覆盖已有 Standing instructions
  --port <n>          OpenMausBot server 端口（默认 8799）
  --openmausbot <dir> OpenMausBot 源码目录（默认 OPENMAUSBOT_PATH 或
                      <仓库>/.dev-deps/OpenMausBot）；只在源码启动方式使用
  -h, --help          显示本帮助

环境变量:
  OPENMAUSBOT_PATH    OpenMausBot 目录
  HARNESS_BOT_PATH    harness-bot 目录（默认 <repo>/apps/harness-bot）
  HARNESS_PROJECT     项目根（等同 --project）
  OMB_DATA_DIR        OpenMausBot 数据目录（默认 ~/.openmausbot）
  OMB_PORT            OpenMausBot server 端口（默认 8799）

示例:
  npm run start:bot:openmaus
  npm run start:bot:openmaus -- --project C:/code/my-app --lang java   # 只安装项目技能
  npm run start:bot:openmaus -- --demo
  npm run start:bot:openmaus -- --configure-bot Vega
  npm run start:bot:openmaus -- --app "C:/path/OpenMausBot.exe"
  npm run start:bot:openmaus -- --quickstart --app "%LOCALAPPDATA%/Programs/OpenMausBot/OpenMausBot.exe"
  npm run start:bot:openmaus -- --check
  npm run start:bot:openmaus -- --prepare-only
`

if (opts.help) {
  console.log(HELP)
  process.exit(0)
}

function info(message) {
  console.log(message)
}

function ok(message) {
  console.log(`[OK]   ${message}`)
}

function warn(message) {
  console.warn(`[WARN] ${message}`)
}

function fail(message, hint) {
  console.error(`\n[FAIL] ${message}`)
  if (hint) console.error(`       ${hint}`)
  process.exit(1)
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? repoRoot,
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    encoding: 'utf8',
    env: { ...process.env, ...(options.env ?? {}) },
    // A .cmd needs the shell on Windows; an absolute node.exe path may contain
    // spaces, so it must not go through the shell. Callers say which they need.
    shell: options.shell === true,
  })
  return result
}

const PNPM = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'

// A .cmd cannot be started directly on Windows; run it through cmd.exe instead of
// `shell: true`, which Node 24 warns about (arguments are not escaped there).
function pnpmInvocation(args) {
  return process.platform === 'win32'
    ? { command: 'cmd.exe', args: ['/d', '/s', '/c', PNPM, ...args] }
    : { command: PNPM, args }
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

function commandExists(command) {
  const probe = process.platform === 'win32' ? 'where' : 'which'
  return spawnSync(probe, [command], { stdio: 'ignore' }).status === 0
}

// A healthy /api/health says this is OpenMausBot and not some other process on
// the port. curl ships with Windows 10+ and every macOS/Linux; a failure here
// only means "not provably running", so the launcher falls back to starting it.
function probeOpenMausBot() {
  const result = spawnSync('curl', ['-sS', '-m', '2', `http://127.0.0.1:${opts.port}/api/health`], { encoding: 'utf8' })
  if (result.status !== 0) return undefined
  try {
    const body = JSON.parse(result.stdout)
    return body?.app === 'openmausbot' ? body : undefined
  } catch {
    return undefined
  }
}

function probeUrl(url) {
  const result = spawnSync('curl', ['-sS', '-m', '2', '-o', process.platform === 'win32' ? 'NUL' : '/dev/null', url], { stdio: 'ignore' })
  return result.status === 0
}

function waitForHealth(seconds = 30) {
  for (let i = 0; i < seconds; i++) {
    if (probeOpenMausBot()) return true
    sleepSync(1000)
  }
  return false
}

function waitForUrl(url, seconds = 20) {
  for (let i = 0; i < seconds; i++) {
    if (probeUrl(url)) return true
    sleepSync(1000)
  }
  return false
}

function openBrowser(url) {
  if (opts.noOpen) return
  try {
    const child = process.platform === 'win32'
      ? spawn('cmd.exe', ['/d', '/s', '/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true })
      : spawn(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], { detached: true, stdio: 'ignore' })
    child.on('error', () => {
      info(`无法自动打开浏览器；请手动打开 ${url}`)
    })
    child.unref()
    info(`已在浏览器打开：${url}`)
  } catch (error) {
    info(`无法自动打开浏览器：${error.message}；请手动打开 ${url}`)
  }
}

// OpenMausBot and Vite print the bind address (127.0.0.1) in their own logs.
// Keep those logs, but show the address people open (localhost) so the two never
// look like different servers. The processes still bind 127.0.0.1.
function relay(stream, out) {
  if (!stream) return
  let pending = ''
  stream.setEncoding('utf8')
  stream.on('data', (chunk) => {
    pending += chunk
    const cut = pending.lastIndexOf('\n')
    if (cut === -1) return
    out.write(pending.slice(0, cut + 1).replaceAll('127.0.0.1', 'localhost'))
    pending = pending.slice(cut + 1)
  })
  stream.on('end', () => {
    if (pending) out.write(pending.replaceAll('127.0.0.1', 'localhost'))
  })
}

function nodeMajor() {
  return Number(process.versions.node.split('.')[0])
}

function createDemo(dir) {
  mkdirSync(join(dir, 'src'), { recursive: true })
  mkdirSync(join(dir, 'test'), { recursive: true })
  writeFileSync(join(dir, 'package.json'), `${JSON.stringify({
    name: 'openmausbot-harness-demo',
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: { test: 'node --test' },
  }, null, 2)}\n`)
  writeFileSync(join(dir, 'src', 'index.js'), 'export function add(a, b) {\n  return a + b\n}\n')
  writeFileSync(join(dir, 'test', 'index.test.js'), [
    "import assert from 'node:assert/strict'",
    "import { test } from 'node:test'",
    '',
    "import { add } from '../src/index.js'",
    '',
    "test('add adds', () => {",
    '  assert.equal(add(2, 3), 5)',
    '})',
    '',
  ].join('\n'))
  info(`已创建 demo 项目：${dir}`)
}

// Skills are installed into a project's .agents/skills, but the Bot's working
// folder is chosen in OpenMausBot when the Bot is created. --project is only the
// optional skill target; the launcher never picks a folder for the Bot.
function resolveSkillsProject({ forCheck = false } = {}) {
  if (opts.project) {
    if (!existsSync(opts.project)) {
      fail(`项目目录不存在：${opts.project}`, '用 --project 指向一个已存在的项目根，或用 --demo 创建 demo。')
    }
    return opts.project
  }
  if (opts.demo) {
    opts.project = opts.demoDir || demoProject
    if (!forCheck && !existsSync(opts.project)) createDemo(opts.project)
    return opts.project
  }
  if (forCheck) info('未指定 --project；跳过项目技能检查（Bot 的 working folder 在创建时选择）。')
  return ''
}

function checkEnvironment() {
  let failures = 0
  const check = (condition, label, hint) => {
    if (condition) ok(label)
    else {
      console.error(`[FAIL] ${label}${hint ? ` — ${hint}` : ''}`)
      failures += 1
    }
  }

  check(nodeMajor() >= 24, `Node ${process.versions.node} (OpenMausBot 要求 >=24)`, '升级 Node 后重试')

  const running = probeOpenMausBot()
  if (running) {
    ok(`OpenMausBot 已在运行：http://localhost:${opts.port}`)
    info('MCP 配置修改后需要重启 OpenMausBot 才会读取。')
  } else if (opts.prepareOnly) {
    info('准备模式：不检查 OpenMausBot 源码/依赖；准备完成后用你已有的 OpenMausBot 打开。')
  } else if (opts.app) {
    check(existsSync(opts.app), `OpenMausBot 应用：${opts.app}`, '用 --app <OpenMausBot.exe> 指定已安装应用')
  } else {
    check(existsSync(openMausBotPath), `OpenMausBot 源码目录：${openMausBotPath}`, '用 --openmausbot 或 OPENMAUSBOT_PATH 指定，或用 --app 启动已安装应用')
    check(existsSync(join(openMausBotPath, 'package.json')), 'OpenMausBot package.json', '确认路径指向仓库根，而不是 apps/')
    check(commandExists('pnpm'), 'pnpm 在 PATH 中', '安装 pnpm 10（corepack enable 或 npm i -g pnpm）')
    check(existsSync(join(openMausBotPath, 'node_modules')), 'OpenMausBot 依赖已安装', '去掉 --check 后脚本会运行 pnpm install（或加 --install）')
  }

  check(existsSync(join(botDir, 'mcp', 'server.mjs')), 'MCP server 文件存在', '运行 npm run build:assets 不会创建它；检查仓库是否完整')
  check(existsSync(join(botDir, 'assets', 'registry.json')), '共享 assets 已构建', '运行 --rebuild 或 npm run build:assets')
  check(existsSync(join(botDir, 'templates', 'openmausbot', 'soul.md')), 'OpenMausBot SOUL 模板存在', '运行 node apps/harness-bot/scripts/build-openmausbot-template.mjs')

  if (opts.project) {
    if (existsSync(opts.project)) ok(`项目技能目录：${opts.project}`)
    else if (opts.demo) info(`项目技能目录将在 --demo 时创建：${opts.project}`)
    else check(false, `项目技能目录：${opts.project}`, '用 --project 指定已存在的目录')
  } else {
    info('未指定 --project；跳过项目技能安装（Bot 的 working folder 在创建时选择）。')
  }
  check(!existsSync(configFile) || canParseJson(configFile), `OpenMausBot 配置可读：${configFile}`, '修复 config.json 的 JSON 语法，或备份后删除')

  const bots = readBots()
  const unconfigured = bots.filter((bot) => !String(bot?.soul ?? '').trim() || !Array.isArray(bot?.mcpServers) || !bot.mcpServers.includes('harness'))
  if (bots.length && unconfigured.length) {
    info(`未配置 harness 的 Bot：${unconfigured.map((bot) => bot.name).join(', ')}；用 --configure-bot <名字> 自动写入 SOUL + harness MCP。`)
  }

  if (failures) {
    console.error(`\n检查未通过：${failures} 项。修复后重试。`)
    process.exit(1)
  }
  ok('环境检查通过')
}

function canParseJson(file) {
  try {
    JSON.parse(readFileSync(file, 'utf8'))
    return true
  } catch {
    return false
  }
}

function buildAssets() {
  if (opts.noBuild) {
    info('跳过 assets 构建（--no-build）')
    return
  }
  const checkScript = join(botDir, 'scripts', 'check-assets.mjs')
  const buildScript = join(botDir, 'scripts', 'build-assets.mjs')
  const fresh = !opts.rebuild && spawnSync(process.execPath, [checkScript], { cwd: botDir, stdio: 'ignore' }).status === 0
  if (fresh) {
    ok('assets 已是最新')
    return
  }
  info('构建共享 assets…')
  const built = run(process.execPath, [buildScript], { cwd: botDir })
  if (built.status !== 0) fail('assets 构建失败', '在 apps/harness-bot 下运行 npm run build:assets 查看完整错误。')
  ok('assets 构建完成')
}

function installSkills(project) {
  if (opts.noSkills) {
    info('跳过项目技能安装（--no-skills）')
    return
  }
  if (!project) {
    info('未指定 --project：跳过项目技能安装。创建 Bot 时选 Working folder；之后可运行 install:openmausbot-skills --project <该目录>。')
    return
  }
  const installer = join(botDir, 'scripts', 'install-openmausbot-skills.mjs')
  const args = [installer, '--project', project]
  if (opts.lang) args.push('--lang', opts.lang)
  if (opts.full) args.push('--full')
  info(`安装技能到 ${join(project, '.agents', 'skills')}…`)
  const result = run(process.execPath, args)
  if (result.status !== 0) fail('技能安装失败', '检查 --lang 是否是该项目的语言，或先运行安装器查看输出。')
  ok('项目技能已安装')
}

function soulTemplate() {
  const file = join(botDir, 'templates', 'openmausbot', 'soul.md')
  if (!existsSync(file)) fail(`缺少 ${file}`, '先运行 node apps/harness-bot/scripts/build-openmausbot-template.mjs')
  return readFileSync(file, 'utf8')
}

// A Bot the person creates in the app has no name yet when the defaults are
// written, so the shared template starts without one; --quickstart with an
// existing Bot passes its name.
function harnessSoul(name) {
  const identity = name
    ? `You are ${name}, the development collaboration Bot for this project. When asked who you are, introduce yourself as ${name} and say you run the six-stage pipeline analyzing → coding → testing → reviewing → ci → verifying → done.\n\n`
    : 'You are the development collaboration Bot for this project. When asked who you are, say you run the six-stage pipeline analyzing → coding → testing → reviewing → ci → verifying → done.\n\n'
  return identity + soulTemplate()
}

function defaultAppPath() {
  if (process.platform !== 'win32') return ''
  const local = process.env.LOCALAPPDATA
  return local ? join(local, 'Programs', 'OpenMausBot', 'OpenMausBot.exe') : ''
}

function writeConfig() {
  if (opts.noConfig) {
    info('跳过 OpenMausBot 配置（--no-config）')
    return
  }
  mkdirSync(dataDir, { recursive: true })
  let config = {}
  if (existsSync(configFile)) {
    try {
      config = JSON.parse(readFileSync(configFile, 'utf8'))
    } catch (error) {
      fail(`无法解析 ${configFile}：${error.message}`, '先修复或备份后删除该文件，再重试。')
    }
    if (!config || typeof config !== 'object' || Array.isArray(config)) fail(`${configFile} 的顶层不是对象`)
  }
  const before = JSON.stringify(config)
  const mcpServers = config.mcpServers && typeof config.mcpServers === 'object' && !Array.isArray(config.mcpServers)
    ? config.mcpServers
    : {}
  config.mcpServers = {
    ...mcpServers,
    harness: {
      command: process.execPath,
      args: [join(botDir, 'mcp', 'server.mjs')],
      // No HARNESS_PROJECT: every Bot passes its own working folder as `project`.
    },
  }
  const mcp = config.mcp && typeof config.mcp === 'object' && !Array.isArray(config.mcp) ? config.mcp : {}
  if (mcp.callTimeoutMinutes === undefined) mcp.callTimeoutMinutes = 20
  config.mcp = mcp

  if (opts.quickstart) {
    // The desktop app refuses Bot mutations from outside its own window (a
    // private token only its renderer holds), so the one-click path seeds the
    // app's New bot defaults instead: the next Bot carries the instructions and
    // the harness access by itself. The working folder stays a GUI choice.
    const saved = config.newBotDefaults && typeof config.newBotDefaults === 'object' && !Array.isArray(config.newBotDefaults)
      ? config.newBotDefaults
      : {}
    const profile = saved.profile && typeof saved.profile === 'object' && !Array.isArray(saved.profile) ? saved.profile : {}
    config.newBotDefaults = {
      ...saved,
      profile: {
        ...profile,
        soul: harnessSoul(''),
        mcpServers: [...new Set([...(Array.isArray(profile.mcpServers) ? profile.mcpServers : []), 'harness'])],
      },
    }
  }

  if (JSON.stringify(config) === before) {
    ok(`OpenMausBot 配置已包含 harness（${configFile}）`)
    return
  }
  if (existsSync(configFile)) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-')
    const backup = `${configFile}.harness-backup-${stamp}`
    copyFileSync(configFile, backup)
    info(`已备份原配置：${backup}`)
  }
  writeFileSync(configFile, `${JSON.stringify(config, null, 2)}\n`)
  ok(`已写入 mcpServers.harness（${configFile}）`)
  info('harness MCP 会自动使用 Bot 的 working folder；有多个候选目录时才需要传 project。')
}

function readBots() {
  try {
    const parsed = JSON.parse(readFileSync(join(dataDir, 'bots.json'), 'utf8'))
    return Array.isArray(parsed) ? parsed : Array.isArray(parsed?.bots) ? parsed.bots : []
  } catch {
    return []
  }
}

// OpenMausBot's first greeting is fixed ("Hi, I'm <name>..."), and a Bot has no
// harness identity until its standing instructions say so. This writes the shared
// SOUL plus the harness MCP selection to one existing Bot; it never changes the
// Bot's name or working folder, both of which the person chose.
function configureBot() {
  const name = opts.configureBot.trim()
  if (!name) fail('--configure-bot 需要一个 Bot 名字')
  const bots = readBots()
  if (!bots.length) fail(`找不到 Bot 列表：${join(dataDir, 'bots.json')}`, '先启动 OpenMausBot 并创建一个 Bot。')
  const bot = bots.find((item) => String(item?.name ?? '').toLowerCase() === name.toLowerCase())
  if (!bot) fail(`没有名为 ${name} 的 Bot`, `可用：${bots.map((item) => item.name).join(', ')}`)
  if (typeof bot.soul === 'string' && bot.soul.trim() && !opts.force) {
    fail(`${bot.name} 已有 Standing instructions；加 --force 覆盖。`)
  }
  const soulFile = join(botDir, 'templates', 'openmausbot', 'soul.md')
  if (!existsSync(soulFile)) fail(`缺少 ${soulFile}`, '先运行 node apps/harness-bot/scripts/build-openmausbot-template.mjs')
  const identity = `You are ${bot.name}, the development collaboration Bot for this project. When asked who you are, introduce yourself as ${bot.name} and say you run the six-stage pipeline analyzing → coding → testing → reviewing → ci → verifying → done.\n\n`
  const soul = identity + readFileSync(soulFile, 'utf8')
  const mcpServers = [...new Set([...(Array.isArray(bot.mcpServers) ? bot.mcpServers : []), 'harness'])]
  const bodyFile = join(dataDir, `.harness-configure-${process.pid}.json`)
  writeFileSync(bodyFile, JSON.stringify({ soul, mcpServers }))
  let response
  try {
    response = spawnSync('curl', [
      '-sS', '-X', 'PATCH', `http://127.0.0.1:${opts.port}/api/bots/${encodeURIComponent(bot.id)}`,
      '-H', 'Content-Type: application/json', '--data-binary', `@${bodyFile}`,
    ], { encoding: 'utf8' })
  } finally {
    rmSync(bodyFile, { force: true })
  }
  if (response.status !== 0) fail(`写入 ${bot.name} 失败：${(response.stderr || response.stdout || '').trim()}`)
  let parsed
  try {
    parsed = JSON.parse(response.stdout)
  } catch {
    parsed = null
  }
  if (parsed?.error) fail(`写入 ${bot.name} 失败：${parsed.error}`)
  ok(`已配置 ${bot.name}：SOUL ${Buffer.byteLength(soul, 'utf8')} bytes + harness MCP`)
  if (!bot.cwd) info('该 Bot 还没有 working folder；在 Bot 设置里手动选择项目根。')
  info('如果 OpenMausBot 是在写入 mcpServers.harness 之前启动的，重启一次；然后在聊天里问“你是谁”。')
  if (bot.name !== 'tayama-harness') {
    info('OpenMausBot 的首条问候固定使用 Bot 名字；要让身份显示为 tayama-harness，可把 Bot 改名为它后重跑 --configure-bot tayama-harness --force。')
  }
}

// The desktop server answers bot mutations only for its own window (a private
// token its renderer holds), so an existing Bot is updated while the app is not
// running: bots.json and its SOUL.md mirror are what the app loads next.
function updateBotFile(project, name) {
  const file = join(dataDir, 'bots.json')
  if (!existsSync(file)) return false
  let parsed
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    fail(`无法解析 ${file}`, '先修复或备份后删除该文件，再重试。')
  }
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.bots) ? parsed.bots : null
  if (!list) return false
  const bot = list.find((item) => String(item?.name ?? '').toLowerCase() === name.toLowerCase())
  if (!bot) return false
  const soul = harnessSoul(bot.name)
  bot.soul = soul
  bot.soulHash = createHash('sha256').update(soul, 'utf8').digest('hex')
  bot.mcpServers = [...new Set([...(Array.isArray(bot.mcpServers) ? bot.mcpServers : []), 'harness'])]
  if (project) bot.cwd = project
  bot.computer = 'local'
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  copyFileSync(file, `${file}.harness-backup-${stamp}`)
  writeFileSync(file, `${JSON.stringify(parsed, null, 2)}\n`)
  // SOUL.md mirrors the record; leaving the old one behind reads as drift.
  const folder = join(dataDir, 'bots', bot.id)
  mkdirSync(folder, { recursive: true })
  writeFileSync(join(folder, 'SOUL.md'), soul)
  return true
}

function ensureQuickstartServer() {
  const running = probeOpenMausBot()
  if (running) return { started: false, desktop: running.static === true }
  const appPath = opts.app && existsSync(opts.app) ? opts.app : defaultAppPath()
  if (!appPath || !existsSync(appPath)) {
    fail('找不到 OpenMausBot 桌面应用', '先安装桌面版，或用 --app <OpenMausBot.exe> 指定路径')
  }
  info(`启动 OpenMausBot 应用：${appPath}`)
  const child = spawn(appPath, [], { detached: true, stdio: 'ignore' })
  child.unref()
  if (!waitForHealth(45)) fail('OpenMausBot 启动后 45 秒内没有响应', '手动打开 MausBot 后再重跑本命令')
  const health = probeOpenMausBot()
  return { started: true, desktop: health?.static === true }
}

function printGuiSteps(updated, name) {
  console.log('')
  ok('一键接入完成')
  console.log('下一步（在 MausBot 窗口）：')
  if (updated) {
    console.log(`  1. 打开已有的「${name}」，确认 Working folder 和「这台 PC」。`)
  } else {
    console.log('  1. 新建 Bot，名字自定。')
    console.log('  2. Working folder 选项目根（例如 C:/code/python/my-app）。')
    console.log('  3. 工作位置选「这台 PC」。')
  }
  console.log('  4. 发送「看下这个项目的 harness 状态」。')
  console.log('  （Standing instructions 和 harness access 已由 New bot 默认值带上）')
  console.log(`  验证：curl http://127.0.0.1:${opts.port}/api/computers/bots`)
}

function runQuickstart(project) {
  const name = opts.botName
  const running = probeOpenMausBot()
  if (running) {
    ok(`OpenMausBot 已在运行：http://localhost:${opts.port}`)
    if (running.static !== true) warn('当前 server 不是桌面应用托管的，“这台 PC”可能不可用。')
    warn('配置已写入，但运行中的 OpenMausBot 不会重新读取；需要重启一次。')
    info('托盘 Quit 退出 MausBot，再重新打开，然后在 GUI 新建 Bot。')
    if (name) info(`要顺带更新已有 Bot「${name}」：退出后重跑本命令（不要先打开应用）。`)
    printGuiSteps(false, '')
    return
  }
  const updated = name ? updateBotFile(project, name) : false
  if (name && updated) ok(`已更新 Bot「${name}」：Standing instructions + harness access`)
  else if (name) info(`没有名为「${name}」的 Bot；在 GUI 新建即可。`)
  const server = ensureQuickstartServer()
  if (server.desktop) ok('桌面端已就绪（这台 PC 可用）')
  else warn('server 不是桌面端托管的，“这台 PC”可能不可用。')
  printGuiSteps(updated, name)
}

function startOpenMausBot() {
  const running = probeOpenMausBot()
  if (running) {
    ok(`OpenMausBot 已在运行：http://localhost:${opts.port}`)
    info('MCP 配置已写入；如果刚刚写入，请重启 OpenMausBot 后再使用。')
    if (!opts.serverOnly) {
      if (probeUrl('http://127.0.0.1:5199')) {
        ok('OpenMausBot Web UI：http://localhost:5199')
        openBrowser('http://localhost:5199')
      } else info('Web UI 未检测到；在 OpenMausBot 目录运行 pnpm dev。')
    }
    return
  }
  if (opts.app) {
    info(`启动 OpenMausBot 应用：${opts.app}`)
    const child = spawn(opts.app, [], { detached: true, stdio: 'ignore' })
    child.unref()
    ok(`已启动 OpenMausBot：${opts.app}`)
    console.log('如果窗口没有出现，手动打开它；MCP 配置在应用下次启动时读取。')
    return
  }
  if (!existsSync(join(openMausBotPath, 'package.json'))) {
    fail(`未找到 OpenMausBot 源码：${openMausBotPath}`, '用 --openmausbot <dir> 指向 checkout，或用 --app <exe> 启动已安装应用。')
  }
  if (!existsSync(join(openMausBotPath, 'node_modules'))) {
    if (!opts.autoInstall) {
      fail('OpenMausBot 依赖未安装', '先运行 pnpm install，或去掉 --no-install。')
    }
    info('安装 OpenMausBot 依赖（首次可能较久）…')
    const install = pnpmInvocation(['install'])
    const installed = run(install.command, install.args, { cwd: openMausBotPath })
    if (installed.status !== 0) fail('pnpm install 失败', `在 ${openMausBotPath} 下运行 pnpm install 查看完整错误。`)
    ok('OpenMausBot 依赖已安装')
  }

  const children = []
  let stopping = false
  const stop = (code = 0) => {
    if (stopping) return
    stopping = true
    for (const child of children) {
      try {
        if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' })
        else child.kill('SIGTERM')
      } catch {}
    }
    process.exit(code)
  }
  process.on('SIGINT', () => stop(0))
  process.on('SIGTERM', () => stop(0))

  const start = (script, label) => {
    info(`启动 ${label}：pnpm ${script}`)
    const invocation = pnpmInvocation(['--reporter=append-only', script])
    const child = spawn(invocation.command, invocation.args, {
      cwd: openMausBotPath,
      stdio: ['inherit', 'pipe', 'pipe'],
      env: { ...process.env, OMB_PORT: opts.port, NO_COLOR: '1' },
      windowsHide: true,
    })
    relay(child.stdout, process.stdout)
    relay(child.stderr, process.stderr)
    children.push(child)
    child.once('error', (error) => {
      console.error(`[FAIL] ${label} 启动失败：${error.message}`)
      stop(1)
    })
    child.once('exit', (code, signal) => {
      if (!stopping && code !== null && code !== 0) {
        console.error(`[FAIL] ${label} 退出：${code}${signal ? ` (${signal})` : ''}`)
        stop(code)
      }
    })
    return child
  }

  start('dev:server', 'OpenMausBot server')
  if (!opts.serverOnly) start('dev', 'OpenMausBot Web UI')
  if (opts.desktop) start('dev:desktop', 'OpenMausBot desktop shell')

  const serverReady = waitForHealth(30)
  const uiReady = opts.serverOnly ? false : waitForUrl('http://127.0.0.1:5199', 20)

  console.log('')
  if (serverReady) ok(`OpenMausBot server 已就绪：http://localhost:${opts.port}`)
  else info(`OpenMausBot server 仍在启动，请查看上面的 pnpm 输出（http://localhost:${opts.port}）。`)
  if (!opts.serverOnly) {
    if (uiReady) {
      ok('OpenMausBot Web UI 已就绪：http://localhost:5199')
      openBrowser('http://localhost:5199')
    } else info('OpenMausBot Web UI 仍在启动，请查看上面的 pnpm 输出（http://localhost:5199）。')
  }
  console.log('')
  console.log('下一步（首次）：')
  console.log('  1. 打开 Web UI，新建 Bot，名字如 Harness Bot。')
  console.log(opts.project
    ? `  2. 在 Bot 设置里选 Working folder（已装技能的项目：${opts.project}）`
    : '  2. 在 Bot 设置里手动选择 Working folder（项目根）。')
  console.log('  3. Standing instructions 粘贴：')
  console.log(`     node ${join(botDir, 'scripts', 'build-openmausbot-template.mjs')} --stdout`)
  console.log('  4. Bot access 勾选 harness MCP server；approval 选 Ask 或 Approve for me。')
  console.log('  5. 在聊天里说「看下这个项目的 harness 状态」。')
  console.log('  6. 已有 Bot 自动配置：npm run start:bot:openmaus -- --configure-bot <名字>')
  console.log('')
  console.log('按 Ctrl+C 停止。')
}

// --- main --------------------------------------------------------------------
info('OpenMausBot 版 harness-bot 一键启动')
info(`仓库：${repoRoot}`)
info(`harness-bot：${botDir}`)
info(`OpenMausBot：${opts.app || openMausBotPath}`)
info(`数据目录：${dataDir}`)

if (opts.check) {
  resolveSkillsProject({ forCheck: true })
  checkEnvironment()
  process.exit(0)
}

if (opts.quickstart) {
  const project = resolveSkillsProject()
  if (project) opts.project = project
  if (!existsSync(join(botDir, 'mcp', 'server.mjs'))) fail('缺少 mcp/server.mjs', '仓库不完整，先恢复该文件。')
  buildAssets()
  installSkills(project)
  writeConfig()
  runQuickstart(project)
  process.exit(0)
}

if (opts.configureBot) {
  writeConfig()
  configureBot()
  process.exit(0)
}

const skillsProject = resolveSkillsProject()
if (!existsSync(join(botDir, 'mcp', 'server.mjs'))) fail('缺少 mcp/server.mjs', '仓库不完整，先恢复该文件。')
buildAssets()
installSkills(skillsProject)
writeConfig()

if (opts.prepareOnly) {
  console.log('')
  ok('准备完成（--prepare-only）')
  console.log(`  项目技能：${skillsProject || '未安装（创建 Bot 后可选）'}`)
  console.log(`  MCP 配置：${configFile}`)
  console.log('  重启 OpenMausBot 后让 mcpServers.harness 生效。')
  console.log(`  SOUL：node ${join(botDir, 'scripts', 'build-openmausbot-template.mjs')} --stdout`)
  process.exit(0)
}

startOpenMausBot()
