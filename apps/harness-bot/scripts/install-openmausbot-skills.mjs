#!/usr/bin/env node
// Install the rendered harness skill pack into an OpenMausBot project's
// `.agents/skills` folder. This is the OpenMausBot twin of
// `scripts/install-dsh-skills.mjs`: same source, different target and a separate
// manifest, so the two hosts never overwrite each other.
//
// OpenMausBot discovers skills from `<project>/.agents/skills/<name>/SKILL.md`
// (also `.claude/skills` and `agents/skills`). It only scans direct children, so
// the language-grouped rendered pack is flattened to `<target>/<frontmatter-name>/`.
//
//   node apps/harness-bot/scripts/install-openmausbot-skills.mjs --project <dir>
//   ... --project <dir> --lang go            # detected from the project by default
//   ... --project <dir> --full               # every skill for that language, not just stages
//   ... --project <dir> --all                # every language
//   ... --project <dir> --check              # compare without writing
//   ... --project <dir> --remove             # remove what this script installed
//
// The default is the stage core (analyzing → coding → testing → reviewing → ci →
// verifying, plus handoff and harness-status): about nine skills, which fits
// OpenMausBot's skill index. `--full` installs the language's whole pack; the
// model can still reach the rest through harness_skill.
import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

import { detectProject } from '../src/plugin/harness.js'

const BOT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const MANIFEST_NAME = '.harness-openmausbot-skills.json'
const CORE_STAGES = new Set(['analyzing', 'impact', 'design', 'coding', 'testing', 'reviewing', 'human-review', 'ci', 'verifying', 'handoff', 'status'])
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const opts = {
  project: process.env.HARNESS_PROJECT ?? process.cwd(),
  source: join(BOT_ROOT, 'assets', 'skills-rendered'),
  target: '',
  langs: [],
  all: false,
  coreOnly: true,
  check: false,
  remove: false,
  force: false,
  help: false,
}

const argv = process.argv.slice(2)
for (let i = 0; i < argv.length; i++) {
  const arg = argv[i]
  switch (arg) {
    case '--project':
      opts.project = resolve(argv[++i] ?? '')
      break
    case '--source':
      opts.source = resolve(argv[++i] ?? '')
      break
    case '--target':
      opts.target = resolve(argv[++i] ?? '')
      break
    case '--lang':
    case '--language':
      opts.langs.push(...String(argv[++i] ?? '').split(',').map((value) => value.trim()).filter(Boolean))
      break
    case '--all':
      opts.all = true
      break
    case '--core-only':
      opts.coreOnly = true
      break
    case '--full':
      opts.coreOnly = false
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
    case '-h':
    case '--help':
      opts.help = true
      break
    default:
      fail(`未知参数：${arg}（用 --help 查看用法）`)
  }
}

const HELP = `OpenMausBot 技能安装器（harness-bot）

把 apps/harness-bot/assets/skills-rendered 里已渲染的技能拍平安装到
<project>/.agents/skills/<name>/SKILL.md，OpenMausBot 会自动发现这些项目技能。
清单写到 <target>/.harness-openmausbot-skills.json，与 DSH 的
.harness-dsh-skills.json 分开，两套互不覆盖。

用法:
  node apps/harness-bot/scripts/install-openmausbot-skills.mjs --project <dir> [选项]

选项:
  --project <dir>   项目根（默认 HARNESS_PROJECT 或当前目录）
  --lang <list>     语言，逗号分隔（java|python|go|rust|frontend）；默认从项目检测
  --all             安装所有语言目录（默认只装检测到的语言 + common）
  --full            安装所选语言的全部技能（默认只装阶段核心，约 9 个）
  --core-only       只装阶段核心（默认）
  --target <dir>    技能根（默认 <project>/.agents/skills）
  --source <dir>    渲染后的技能源（默认 apps/harness-bot/assets/skills-rendered）
  --check           只比较清单与源，不写入；有差异时退出码 1
  --remove          删除清单里记录的技能和清单文件
  --force           覆盖目标里同名但不在清单中的目录（默认保留并报告冲突）
  -h, --help        显示本帮助

示例:
  node apps/harness-bot/scripts/install-openmausbot-skills.mjs --project C:/code/my-app --lang go
  node apps/harness-bot/scripts/install-openmausbot-skills.mjs --project C:/code/my-app --full
  node apps/harness-bot/scripts/install-openmausbot-skills.mjs --project C:/code/my-app --check
`

if (opts.help) {
  console.log(HELP)
  process.exit(0)
}

function fail(message) {
  console.error(`\n[FAIL] ${message}`)
  process.exit(1)
}

function info(message) {
  console.log(message)
}

function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

function readFrontmatterName(file) {
  let text
  try {
    text = readFileSync(file, 'utf8')
  } catch {
    return undefined
  }
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  if (!match) return undefined
  const line = match[1].split(/\r?\n/).find((entry) => /^name\s*:/.test(entry.trim()))
  if (!line) return undefined
  const name = line.replace(/^name\s*:\s*/, '').replace(/^["']|["']$/g, '').trim()
  return SKILL_NAME.test(name) ? name : undefined
}

function filesIn(root) {
  const out = []
  const walk = (dir, prefix) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name === '.DS_Store') continue
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full, rel)
      else if (entry.isFile()) out.push(rel)
    }
  }
  walk(root, '')
  return out
}

function registryStages() {
  try {
    const registry = JSON.parse(readFileSync(join(BOT_ROOT, 'assets', 'registry.json'), 'utf8'))
    const stages = new Map()
    for (const entry of registry.skills ?? []) {
      if (entry.kind === 'skill' && typeof entry.name === 'string' && typeof entry.stage === 'string') {
        stages.set(entry.name, entry.stage)
      }
    }
    return stages
  } catch {
    return new Map()
  }
}

function languageDirs() {
  try {
    return readdirSync(opts.source, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_') && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort()
  } catch {
    fail(`找不到技能源目录：${opts.source}`)
  }
}

function chosenLanguages() {
  const all = languageDirs()
  if (opts.all) return all
  if (opts.langs.length) {
    const unknown = opts.langs.filter((lang) => !all.includes(lang))
    if (unknown.length) fail(`未知语言：${unknown.join(', ')}。可选：${all.join(', ')}`)
    return [...new Set([...opts.langs, 'common'])].filter((lang) => all.includes(lang))
  }
  const detected = detectProject(opts.project)
  if (!detected?.language) {
    fail(`无法从 ${opts.project} 检测语言。用 --lang java|python|go|rust|frontend 指定，或 --all。`)
  }
  return [...new Set([detected.language, 'common'])].filter((lang) => all.includes(lang))
}

function targetDir() {
  if (opts.target) return opts.target
  return join(opts.project, '.agents', 'skills')
}

function manifestPath(target) {
  return join(target, MANIFEST_NAME)
}

function readManifest(target) {
  const file = manifestPath(target)
  if (!existsSync(file)) return undefined
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    if (!parsed || typeof parsed !== 'object' || typeof parsed.skills !== 'object' || parsed.skills === null) return undefined
    return parsed
  } catch {
    return undefined
  }
}

function writeManifest(target, manifest) {
  mkdirSync(target, { recursive: true })
  const file = manifestPath(target)
  const temporary = `${file}.${process.pid}.tmp`
  writeFileSync(temporary, `${JSON.stringify(manifest, null, 2)}\n`)
  renameSync(temporary, file)
}

function collect() {
  const stages = registryStages()
  const languages = chosenLanguages()
  const selected = []
  const seen = new Set()
  const skippedCore = []
  const skippedOther = []

  for (const language of languages) {
    const dir = join(opts.source, language)
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory() || entry.name.startsWith('_') || entry.name.startsWith('.')) continue
      const source = join(dir, entry.name)
      const skillFile = join(source, 'SKILL.md')
      if (!existsSync(skillFile)) continue
      const name = readFrontmatterName(skillFile)
      if (!name) {
        skippedOther.push(`${language}/${entry.name}: no valid frontmatter name`)
        continue
      }
      if (seen.has(name)) continue
      const stage = stages.get(name)
      if (opts.coreOnly && !CORE_STAGES.has(stage)) {
        skippedCore.push(`${name} (${stage ?? 'unknown'})`)
        continue
      }
      seen.add(name)
      selected.push({ name, language, source, skillFile, stage })
    }
  }

  return { languages, selected, skippedCore, skippedOther }
}

function install() {
  const target = targetDir()
  const previous = readManifest(target)
  const previousSkills = previous?.skills ?? {}
  const { languages, selected, skippedCore, skippedOther } = collect()
  if (!selected.length) fail('没有可安装的技能；检查 --lang/--core-only 或 --source。')

  mkdirSync(target, { recursive: true })
  const manifest = {
    version: 1,
    target,
    source: relative(BOT_ROOT, opts.source).split(sep).join('/'),
    languages,
    coreOnly: opts.coreOnly,
    installedAt: new Date().toISOString(),
    skills: {},
  }

  let written = 0
  let kept = 0
  const conflicts = []

  for (const skill of selected) {
    const destination = join(target, skill.name)
    const owned = Boolean(previousSkills[skill.name])
    if (existsSync(destination) && !owned && !opts.force) {
      conflicts.push(skill.name)
      continue
    }
    if (existsSync(destination) && opts.force) rmSync(destination, { recursive: true, force: true })
    else if (existsSync(destination)) rmSync(destination, { recursive: true, force: true })
    cpSync(skill.source, destination, { recursive: true })
    const text = readFileSync(skill.skillFile, 'utf8')
    manifest.skills[skill.name] = {
      source: relative(BOT_ROOT, skill.source).split(sep).join('/'),
      language: skill.language,
      stage: skill.stage ?? '',
      sha256: sha256(text),
      files: filesIn(destination),
    }
    written += 1
  }

  if (written) writeManifest(target, manifest)

  info(`OpenMausBot 技能目标：${target}`)
  info(`语言：${languages.join(', ')}`)
  info(`模式：${opts.coreOnly ? '阶段核心' : '完整技能包'}`)
  info(`已安装：${written} 个${conflicts.length ? `，冲突保留：${conflicts.length} 个` : ''}`)
  if (conflicts.length) info(`  冲突（不在清单中，未覆盖）：${conflicts.join(', ')}（用 --force 覆盖）`)
  if (skippedCore.length) info(`  未装（非阶段核心，可用 harness_skill 读取）：${skippedCore.length} 个`)
  if (skippedOther.length) info(`  跳过：${skippedOther.join('; ')}`)
  info(`清单：${manifestPath(target)}`)
  if (written) {
    info('下一步：让 Bot 的 working folder 指向该项目；OpenMausBot 会在下一回合索引 .agents/skills。')
  }
}

function check() {
  const target = targetDir()
  const manifest = readManifest(target)
  if (!manifest) fail(`没有安装清单：${manifestPath(target)}。先运行安装，或检查 --target。`)
  let problems = 0
  for (const [name, entry] of Object.entries(manifest.skills ?? {})) {
    const destination = join(target, name)
    const skillFile = join(destination, 'SKILL.md')
    if (!existsSync(skillFile)) {
      info(`[missing] ${name}：目标目录或 SKILL.md 不存在`)
      problems += 1
      continue
    }
    const source = join(BOT_ROOT, String(entry.source ?? ''))
    const sourceFile = join(source, 'SKILL.md')
    if (!existsSync(sourceFile)) {
      info(`[missing-source] ${name}：源 ${entry.source} 不存在`)
      problems += 1
      continue
    }
    const current = sha256(readFileSync(skillFile, 'utf8'))
    const installed = sha256(readFileSync(sourceFile, 'utf8'))
    if (current !== installed || current !== entry.sha256) {
      info(`[stale] ${name}：源或目标内容与清单不一致`)
      problems += 1
      continue
    }
    info(`[ok] ${name}`)
  }
  info(problems ? `\n检查失败：${problems} 个技能需要重新安装。` : `\n检查通过：${Object.keys(manifest.skills ?? {}).length} 个技能一致。`)
  if (problems) process.exit(1)
}

function remove() {
  const target = targetDir()
  const manifest = readManifest(target)
  if (!manifest) {
    info(`没有安装清单：${manifestPath(target)}（无需移除）`)
    return
  }
  let removed = 0
  for (const name of Object.keys(manifest.skills ?? {})) {
    if (!SKILL_NAME.test(name)) continue
    const destination = join(target, name)
    if (existsSync(destination)) {
      rmSync(destination, { recursive: true, force: true })
      removed += 1
    }
  }
  rmSync(manifestPath(target), { force: true })
  info(`已移除 ${removed} 个技能，并删除清单：${manifestPath(target)}`)
}

if (opts.remove) remove()
else if (opts.check) check()
else install()
