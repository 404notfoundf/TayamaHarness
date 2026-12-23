#!/usr/bin/env node
// Install the rendered harness skill pack into the global skill roots used by
// DSH, Codex and Claude Code, so every skill shows up in all three catalogs.
//
// Why flattening is required: these hosts scan only direct children of a skill
// root — <root>/<name>/SKILL.md or <root>/<name>.md. Nested **/SKILL.md files
// are deliberately not discovered. The rendered pack is grouped by language
// (common/, java/, python/, …), so this script copies each rendered skill
// bundle to <target>/<frontmatter-name>/ and keeps its resource files next to
// SKILL.md.
//
// One command does everything:
//
//   npm run install:dsh-skills        # build assets if stale, then install all
//   npm run uninstall:dsh-skills      # remove what this script installed
//
// Default targets (both are installed/cleaned together):
//   DSH / Codex  ~/.agents/skills       ($DSH_AGENTS_HOME)
//   Claude Code  ~/.claude/skills       ($CLAUDE_CONFIG_DIR)
//
// Codex's user skill root is ~/.agents/skills, shared with DSH; its
// ~/.codex/skills directory only contains the bundled .system skills.
//
// Re-running is idempotent: only skills recorded in each target's manifest are
// replaced or removed. `--target` / `--project` still allow a one-off target.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const botRoot = join(repoRoot, 'apps', 'harness-bot')
const repoSkills = join(repoRoot, 'skills')
const defaultSource = join(botRoot, 'assets', 'skills-rendered')
const buildScript = join(botRoot, 'scripts', 'build-assets.mjs')
const checkAssetsScript = join(botRoot, 'scripts', 'check-assets.mjs')
const MANIFEST_NAME = '.harness-dsh-skills.json'
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Codex discovers user skills from ~/.agents/skills (its r0 skill root); its
// ~/.codex/skills directory only holds the bundled .system skills. DSH uses the
// same ~/.agents/skills root, so the two hosts share one physical target.
const DEFAULT_TARGETS = [
  {
    label: 'DSH / Codex',
    dir: join(process.env.DSH_AGENTS_HOME ?? join(homedir(), '.agents'), 'skills'),
  },
  {
    label: 'Claude Code',
    dir: join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'skills'),
  },
]

const opts = {
  source: defaultSource,
  targets: [],
  project: undefined,
  langs: undefined,
  check: false,
  remove: false,
  force: false,
  build: false,
  noBuild: false,
  help: false,
}

const argv = process.argv.slice(2)
for (let i = 0; i < argv.length; i++) {
  const arg = argv[i]
  switch (arg) {
    case '--source':
      opts.source = resolve(argv[++i] ?? '')
      break
    case '--target':
      opts.targets.push(resolve(argv[++i] ?? ''))
      break
    case '--project':
      opts.project = resolve(argv[++i] ?? '')
      break
    case '--lang':
      opts.langs = new Set(
        String(argv[++i] ?? '')
          .split(',')
          .map((lang) => lang.trim())
          .filter(Boolean),
      )
      opts.langs.add('common')
      break
    case '--check':
      opts.check = true
      break
    case '--remove':
      opts.remove = true
      break
    case '--force':
      opts.force = true
      break
    case '--build':
      opts.build = true
      break
    case '--no-build':
      opts.noBuild = true
      break
    case '-h':
    case '--help':
      opts.help = true
      break
    default:
      fail(`未知参数：${arg}`)
  }
}

const HELP = `把 harness 技能包一键安装到 DSH / Codex / Claude Code 的全局技能目录

默认一次安装/清理两个物理目录（Codex 与 DSH 共用第一个）：
  DSH / Codex  $DSH_AGENTS_HOME/skills         或 ~/.agents/skills
  Claude Code  $CLAUDE_CONFIG_DIR/skills       或 ~/.claude/skills

Codex 的用户技能根是 ~/.agents/skills；~/.codex/skills 只放内置的 .system，
本脚本不会改动它。

这些宿主只发现技能根的「直接子目录」（<root>/<name>/SKILL.md），不递归嵌套目录。
本脚本把已渲染的技能包（apps/harness-bot/assets/skills-rendered）拍平后安装。

用法:
  npm run install:dsh-skills              # 一键：资产过期时自动构建，然后安装两处
  npm run uninstall:dsh-skills            # 一键：按清单清理两处，并清理本仓库旧安装

  node scripts/install-dsh-skills.mjs [选项]

选项:
  --lang <list>        只装 common + 指定语言，逗号分隔：python,java,go,rust,frontend
  --project <dir>      只装到 <dir>/.dsh/skills（项目级，替代默认两处）
  --target <dir>       只装到指定技能根，可重复；替代默认两处
  --source <dir>       技能源目录（默认 apps/harness-bot/assets/skills-rendered）
  --check              只对比，不写入；有缺失/过期时退出码 1
  --remove             删除清单里的技能，并清理无清单的本仓库旧安装
  --force              覆盖同名但不在清单中的目录（默认跳过非本仓库技能）
  --build              强制重建技能资产
  --no-build           跳过自动构建，直接用现有 skills-rendered
  -h, --help           显示本帮助

说明:
  - 技能资产的源是 skills/，默认在安装前运行 check:assets，过期才执行 build:assets。
  - 每个目标目录各写一份 .harness-dsh-skills.json 清单，互不覆盖。
  - 安装/卸载会清理「无清单但确认属于本仓库」的旧技能目录（如 harness-core、
    apply-harness、install-skill、harness-python 及其嵌套技能），保留 find-skills、
    Codex 的 .system 和你自己装的其它技能。
  - 带 disable-model-invocation: true 的技能不会进入模型 catalog，但仍保留在磁盘。
`

if (opts.help) {
  console.log(HELP)
  process.exit(0)
}

if (opts.build && opts.noBuild) {
  fail('--build 与 --no-build 不能同时使用')
}

function fail(message) {
  console.error(`[FAIL] ${message}`)
  process.exit(1)
}

function resolveTargets() {
  if (opts.targets.length > 0) {
    return dedupeTargets(opts.targets.map((dir) => ({ label: '自定义', dir })))
  }
  if (opts.project) {
    return [{ label: '项目', dir: join(opts.project, '.dsh', 'skills') }]
  }
  return dedupeTargets(DEFAULT_TARGETS)
}

function dedupeTargets(targets) {
  const seen = new Set()
  const out = []
  for (const target of targets) {
    const key = resolve(target.dir)
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ label: target.label, dir: key })
  }
  return out
}

const targets = resolveTargets()
const managedRoots = targets.map((target) => target.dir)

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return undefined
  const fields = {}
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!pair) continue
    fields[pair[1]] = pair[2].trim().replace(/^(['"])(.*)\1$/, '$2')
  }
  if (!fields.name) return undefined
  return fields
}

function hashTree(root) {
  const hash = createHash('sha256')
  const walk = (dir) => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )
    for (const entry of entries) {
      const full = join(dir, entry.name)
      hash.update(relative(root, full).split(sep).join('/'))
      hash.update('\0')
      if (entry.isDirectory()) {
        walk(full)
      } else if (entry.isFile()) {
        hash.update(readFileSync(full))
        hash.update('\0')
      }
    }
  }
  walk(root)
  return hash.digest('hex')
}

// Every skill name this repository owns. Used to recognise old installs that
// were copied without a manifest — notably ~/.agents/skills/harness-core, whose
// nested skills/ tree made Codex list 80+ skills.
function collectKnownSkillNames() {
  const names = new Set()
  const readName = (dir) => {
    const skillFile = join(dir, 'SKILL.md')
    if (!existsSync(skillFile)) return
    try {
      const fields = parseFrontmatter(readFileSync(skillFile, 'utf8'))
      if (fields?.name) names.add(fields.name)
    } catch {
      // ignore unreadable skill files
    }
  }

  if (existsSync(repoSkills)) {
    for (const entry of readdirSync(repoSkills, { withFileTypes: true })) {
      if (entry.isDirectory()) readName(join(repoSkills, entry.name))
    }
  }
  if (existsSync(defaultSource)) {
    for (const lang of readdirSync(defaultSource, { withFileTypes: true })) {
      if (!lang.isDirectory()) continue
      const langDir = join(defaultSource, lang.name)
      for (const entry of readdirSync(langDir, { withFileTypes: true })) {
        if (entry.isDirectory() && !entry.name.startsWith('_')) readName(join(langDir, entry.name))
      }
    }
  }
  return names
}

function isLegacyInstall(full, name, knownNames, isLink) {
  if (!knownNames.has(name)) return false
  // A symlink's name is enough: it points at an old copy of this repo's skill.
  if (isLink) return true
  const skillFile = join(full, 'SKILL.md')
  if (!existsSync(skillFile)) return false
  try {
    return parseFrontmatter(readFileSync(skillFile, 'utf8'))?.name === name
  } catch {
    return false
  }
}

// Remove top-level skill directories that belong to this repo but are not in
// the manifest. Nested skills disappear with their parent directory; unrelated
// skills (find-skills, user-installed ones) are left alone.
function cleanLegacy(target, knownNames, installed) {
  if (!existsSync(target.dir)) return 0
  let removed = 0
  for (const entry of readdirSync(target.dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || installed[entry.name]) continue
    const full = join(target.dir, entry.name)
    let isLink = false
    try {
      isLink = lstatSync(full).isSymbolicLink()
    } catch {
      continue
    }
    if (!entry.isDirectory() && !isLink) continue
    if (!isLegacyInstall(full, entry.name, knownNames, isLink)) continue
    removePath(full)
    removed++
    console.log(`[REMOVED] ${target.label}: ${entry.name}（旧安装，无清单）`)
  }
  return removed
}

function runBuild() {
  console.log(`\n正在构建技能资产：node ${relative(repoRoot, buildScript).split(sep).join('/')}`)
  const result = spawnSync(process.execPath, [buildScript], { cwd: botRoot, stdio: 'inherit' })
  if (result.error) fail(`无法启动构建：${result.error.message}`)
  if (result.status !== 0) fail('build:assets 失败，已中止安装。')
}

function ensureAssets() {
  if (opts.noBuild) {
    console.log('已跳过自动构建（--no-build）。')
    return
  }
  if (!opts.build) {
    const probe = spawnSync(process.execPath, [checkAssetsScript], {
      cwd: botRoot,
      encoding: 'utf8',
    })
    if (probe.status === 0) {
      console.log('技能资产已是最新，跳过构建。')
      return
    }
  }
  runBuild()
}

function collectSkills() {
  if (!existsSync(opts.source)) {
    fail(
      `技能源目录不存在：${opts.source}\n` +
        '运行 npm run install:dsh-skills（会自动构建），或先手动运行 npm --prefix apps/harness-bot run build:assets',
    )
  }
  const languages = readdirSync(opts.source, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
  const selected = languages.filter((lang) => !opts.langs || opts.langs.has(lang))
  const unknown = [...(opts.langs ?? [])].filter((lang) => !languages.includes(lang))
  if (unknown.length > 0) {
    fail(`未知语言：${unknown.join(', ')}；可选：${languages.join(', ')}`)
  }

  const seen = new Map()
  const skills = []
  for (const lang of selected) {
    const langDir = join(opts.source, lang)
    const dirs = readdirSync(langDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_'))
      .map((entry) => entry.name)
      .sort()
    for (const dirName of dirs) {
      const bundle = join(langDir, dirName)
      const skillFile = join(bundle, 'SKILL.md')
      if (!existsSync(skillFile)) continue
      const fields = parseFrontmatter(readFileSync(skillFile, 'utf8'))
      if (!fields) {
        console.warn(`[WARN] 跳过无有效 frontmatter 的技能：${skillFile}`)
        continue
      }
      if (!SKILL_NAME.test(fields.name)) {
        fail(`技能名不是 kebab-case：${fields.name}（${skillFile}）`)
      }
      if (!fields.description) {
        fail(`技能缺少 description：${skillFile}`)
      }
      if (seen.has(fields.name)) {
        fail(`技能名重复：${fields.name}\n  ${seen.get(fields.name)}\n  ${bundle}`)
      }
      seen.set(fields.name, bundle)
      skills.push({
        name: fields.name,
        lang,
        bundle,
        hash: hashTree(bundle),
        description: fields.description,
      })
    }
  }
  return skills
}

function manifestPath(dir) {
  return join(dir, MANIFEST_NAME)
}

function readManifest(dir) {
  const path = manifestPath(dir)
  if (!existsSync(path)) return { version: 1, skills: {} }
  try {
    const manifest = JSON.parse(readFileSync(path, 'utf8'))
    if (!manifest || typeof manifest !== 'object' || typeof manifest.skills !== 'object') {
      throw new Error('shape')
    }
    return manifest
  } catch {
    console.warn(`[WARN] 清单无法解析，按空清单处理：${path}`)
    return { version: 1, skills: {} }
  }
}

function writeManifest(dir, manifest) {
  mkdirSync(dir, { recursive: true })
  const file = manifestPath(dir)
  const temporary = `${file}.${process.pid}.tmp`
  writeFileSync(
    temporary,
    `${JSON.stringify({ ...manifest, updatedAt: new Date().toISOString() }, null, 2)}\n`,
  )
  renameSync(temporary, file)
}

function removePath(path) {
  let info
  try {
    info = lstatSync(path)
  } catch {
    return
  }
  if (info.isSymbolicLink()) unlinkSync(path)
  else rmSync(path, { recursive: true, force: true })
}

// A symlink into one of the roots this script manages is an older install of
// ours (e.g. ~/.claude/skills/apply-harness -> ~/.agents/skills/apply-harness),
// so it is safe to replace with a real copy.
function isManagedSymlink(dest) {
  try {
    if (!lstatSync(dest).isSymbolicLink()) return false
    const real = realpathSync(dest)
    return managedRoots.some((root) => {
      const rel = relative(root, real)
      return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))
    })
  } catch {
    return false
  }
}

function isSameSkill(dest, name) {
  const skillFile = join(dest, 'SKILL.md')
  if (!existsSync(skillFile)) return false
  try {
    return parseFrontmatter(readFileSync(skillFile, 'utf8'))?.name === name
  } catch {
    return false
  }
}

function installInto(target, skills, knownNames) {
  mkdirSync(target.dir, { recursive: true })
  const manifest = readManifest(target.dir)
  const installed = manifest.skills
  const legacyRemoved = cleanLegacy(target, knownNames, installed)
  let added = 0
  let updated = 0
  let skipped = 0
  const conflicts = []

  for (const skill of skills) {
    const dest = join(target.dir, skill.name)
    const recorded = installed[skill.name]
    const present = existsSync(dest)

    if (present && !recorded && !opts.force) {
      const managedLink = isManagedSymlink(dest)
      const sameSkill = isSameSkill(dest, skill.name)
      if (!managedLink && !sameSkill) {
        skipped++
        conflicts.push(skill.name)
        continue
      }
      if (managedLink) console.log(`[LINK] 替换旧符号链接：${dest}`)
    }

    if (present) {
      removePath(dest)
      updated++
    } else {
      added++
    }
    cpSync(skill.bundle, dest, { recursive: true })
    installed[skill.name] = {
      lang: skill.lang,
      hash: skill.hash,
      source: relative(repoRoot, skill.bundle).split(sep).join('/'),
    }
  }

  // Remove skills this script installed earlier but that no longer exist in the
  // source — only on a full install, so --lang does not wipe other languages.
  if (!opts.langs) {
    const presentNames = new Set(skills.map((skill) => skill.name))
    for (const name of Object.keys(installed)) {
      if (presentNames.has(name)) continue
      const dest = join(target.dir, name)
      if (existsSync(dest)) removePath(dest)
      delete installed[name]
      console.log(`[REMOVED] ${target.label}: ${name}（源中已不存在）`)
    }
  }

  manifest.skills = installed
  writeManifest(target.dir, manifest)

  console.log(`\n[${target.label}] ${target.dir}`)
  console.log(`  新装 ${added}，更新 ${updated}，跳过 ${skipped}，共 ${skills.length}`)
  if (legacyRemoved > 0) {
    console.log(`  清理旧安装 ${legacyRemoved} 个（无清单，属于本仓库）`)
  }
  if (conflicts.length > 0) {
    console.log(
      `  同名但不在清单、也无法确认是本仓库技能：${conflicts.join(', ')}（用 --force 覆盖）`,
    )
  }
  console.log(`  清单：${manifestPath(target.dir)}`)
  return { added, updated, skipped }
}

function checkTarget(target, skills) {
  const manifest = readManifest(target.dir)
  const installed = manifest.skills
  const missing = []
  const outdated = []
  const unchanged = []
  for (const skill of skills) {
    const recorded = installed[skill.name]
    const dest = join(target.dir, skill.name)
    if (!recorded || !existsSync(dest)) {
      missing.push(skill.name)
    } else if (recorded.hash !== skill.hash || hashTree(dest) !== skill.hash) {
      outdated.push(skill.name)
    } else {
      unchanged.push(skill.name)
    }
  }
  const extra = Object.keys(installed).filter(
    (name) => !skills.some((skill) => skill.name === name),
  )

  console.log(`\n[${target.label}] ${target.dir}`)
  console.log(`  已一致 ${unchanged.length}  待安装 ${missing.length}  待更新 ${outdated.length}`)
  if (extra.length > 0) {
    console.log(
      `  清单中额外记录 ${extra.length}：${extra.slice(0, 5).join(', ')}${extra.length > 5 ? ' …' : ''}`,
    )
  }
  return { missing, outdated }
}

function removeFrom(target, knownNames) {
  const file = manifestPath(target.dir)
  const hadManifest = existsSync(file)
  const manifest = hadManifest ? readManifest(target.dir) : { version: 1, skills: {} }
  let removed = 0
  for (const name of Object.keys(manifest.skills)) {
    if (!SKILL_NAME.test(name)) continue
    const dest = join(target.dir, name)
    if (existsSync(dest)) {
      removePath(dest)
      removed++
    }
  }
  const legacyRemoved = cleanLegacy(target, knownNames, manifest.skills)
  if (hadManifest) rmSync(file, { force: true })

  console.log(`\n[${target.label}] ${target.dir}`)
  if (hadManifest) {
    console.log(`  清单内移除 ${removed} 个，清单已删除：${file}`)
  } else {
    console.log('  没有安装清单')
  }
  if (legacyRemoved > 0) console.log(`  旧安装移除 ${legacyRemoved} 个（无清单，属于本仓库）`)
  return removed + legacyRemoved
}

if (opts.remove) {
  console.log('Harness 技能清理（清单位技能 + 本仓库旧安装）')
  for (const target of targets) {
    console.log(`  目标：${target.label} → ${target.dir}`)
  }
  const knownSkillNames = collectKnownSkillNames()
  let total = 0
  for (const target of targets) total += removeFrom(target, knownSkillNames)
  console.log(`\n完成：共移除 ${total} 个技能/目录。Codex 的 .system、find-skills 和你自己装的技能均保留。`)
  process.exit(0)
}

if (opts.check) {
  const skills = collectSkills()
  console.log('Harness 技能检查')
  console.log(`  源：${opts.source}`)
  let problems = 0
  for (const target of targets) {
    const result = checkTarget(target, skills)
    problems += result.missing.length + result.outdated.length
  }
  if (problems === 0) {
    console.log('\n[OK] 所有目标都已是最新')
    process.exit(0)
  }
  console.log(`\n[NOT READY] ${problems} 个技能待安装/更新，运行 npm run install:dsh-skills`)
  process.exit(1)
}

ensureAssets()
const skills = collectSkills()
const knownSkillNames = collectKnownSkillNames()

console.log('\nHarness 技能安装')
console.log(`  源：  ${opts.source}`)
for (const target of targets) {
  console.log(`  目标：${target.label} → ${target.dir}`)
}

for (const target of targets) installInto(target, skills, knownSkillNames)

console.log('\n完成。DSH 会 watch 技能目录；Codex / Claude Code 重新打开会话后生效。')
console.log('提示：技能越多，模型的技能目录越大。只做单一语言项目时可用 --lang python 等裁剪。')
