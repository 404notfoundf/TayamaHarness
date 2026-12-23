// Pure harness logic: no DSH dependency, so it runs under `node --test` outside a
// DSH profile. Each `render*` returns the text a tool hands back to the model; the
// tool definitions in tools.js are thin `defineTool` wrappers over these.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// The plugin's own folder, so logic can read `assets/registry.json` however DSH runs
// the process (cwd is the profile folder, not the plugin).
export const PLUGIN_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')

// --- registry ----------------------------------------------------------------
// `assets/registry.json` is built by `npm run build:assets` from the source skill
// pack. Read lazily so a rebuild mid-session is picked up.
export function loadRegistry(assetsDir = join(PLUGIN_ROOT, 'assets')) {
  const file = join(assetsDir, 'registry.json')
  if (!existsSync(file)) return null
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

export function skillsOf(registry) {
  return (registry?.skills ?? []).filter(entry => entry.kind === 'skill')
}

export function rulesOf(registry, language) {
  return (registry?.skills ?? []).filter(entry =>
    entry.kind === 'rule' && (entry.language === language || entry.language === 'common'))
}

// --- change state ------------------------------------------------------------
// The six-stage state machine lives in `.harness/changes/<id>/change.md`, whose
// frontmatter `status:` field is the single source of truth. Reading it directly
// keeps the plugin free of any store: the project repo is the database.
const CHANGE_STATUSES = ['draft', 'analyzing', 'coding', 'testing', 'reviewing', 'ci', 'verifying', 'done']

export function normalizeStatus(value) {
  // Frontmatter often carries an inline note after the status (`status: done # ...`).
  // YAML would treat the `#` as a comment; take the first whitespace-delimited
  // token and drop surrounding quotes so a note never turns a real status into
  // `draft`.
  const token = String(value ?? '').trim().toLowerCase().split(/\s+/)[0] ?? ''
  const status = token.replace(/^["']|["']$/g, '')
  return CHANGE_STATUSES.includes(status) ? status : undefined
}

export function parseFrontmatter(raw) {
  const text = String(raw ?? '')
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text)
  if (!match) return { data: {}, body: text }
  const [, front, body] = match
  const data = {}
  for (const line of front.split(/\r?\n/)) {
    const entry = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line.trim())
    if (entry) data[entry[1]] = entry[2].replace(/^["']|["']$/g, '').trim()
  }
  return { data, body: body ?? '' }
}

// The working directory of the Session a tool call runs in. DSH records the Bot's
// working folder on the Session header (and the workingDirectory service follows a
// later change); the dsh process cwd is unrelated — it is wherever the host was
// launched, so using it makes every tool miss a project that lives elsewhere.
export function sessionCwdOf(exec, service, fallback = process.cwd()) {
  const session = exec?.agent?.session
  if (session !== undefined && typeof service?.get === 'function') {
    try {
      const dir = service.get(session)
      if (typeof dir === 'string' && dir !== '') return dir
    } catch {
      // Fall through to the Session header when the service cannot resolve it.
    }
  }
  return session?.header?.cwd ?? fallback
}

// Find the project's `.harness/` root: the folder itself, or a parent up to the
// filesystem root. Pass the Session's working directory (see `sessionCwdOf`), not
// the process cwd, so a Bot finds the project the user actually opened.
export function findHarnessRoot(startDir = process.cwd()) {
  let dir = resolve(startDir)
  for (;;) {
    if (existsSync(join(dir, '.harness'))) return dir
    const parent = resolve(dir, '..')
    if (parent === dir) return undefined
    dir = parent
  }
}

export function listChanges(harnessRoot) {
  const dir = join(harnessRoot, '.harness', 'changes')
  if (!existsSync(dir)) return []
  const out = []
  for (const name of readdirSync(dir)) {
    if (name.startsWith('_') || name.startsWith('.')) continue
    const file = join(dir, name, 'change.md')
    if (!existsSync(file)) continue
    const { data, body } = parseFrontmatter(readFileSync(file, 'utf8'))
    out.push({
      id: String(data.id ?? name),
      title: String(data.title ?? body.split(/\r?\n/).find(l => /^#\s+/.test(l))?.replace(/^#\s+/, '') ?? name),
      status: normalizeStatus(data.status) ?? 'draft',
      path: file,
    })
  }
  return out.sort((a, b) => a.id.localeCompare(b.id))
}

export function readChange(harnessRoot, changeId) {
  const file = join(harnessRoot, '.harness', 'changes', changeId, 'change.md')
  if (!existsSync(file)) return undefined
  const { data, body } = parseFrontmatter(readFileSync(file, 'utf8'))
  return {
    id: String(data.id ?? changeId),
    title: String(data.title ?? changeId),
    status: normalizeStatus(data.status) ?? 'draft',
    approvedBy: String(data.approved_by ?? ''),
    approvedAt: String(data.approved_at ?? ''),
    body,
    path: file,
  }
}

// --- project fingerprint -----------------------------------------------------
// Which language / framework the project uses, so the router can filter skills.
// Rules come from `assets/detect.json` (the same table apply-harness uses):
// any listed file may hit; contentAny / contentAll are checked against the
// concatenated contents of the files that exist; higher priority wins.
const SUPPORTED_LANGUAGES = new Set(['java', 'python', 'go', 'rust', 'frontend'])

function loadDetectRules(assetsDir = join(PLUGIN_ROOT, 'assets')) {
  const file = join(assetsDir, 'detect.json')
  if (!existsSync(file)) return []
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8'))
    return Array.isArray(parsed?.rules) ? parsed.rules : []
  } catch {
    return []
  }
}

function ruleMatches(harnessRoot, rule) {
  const files = Array.isArray(rule?.files) ? rule.files : []
  const existing = files.filter(name => existsSync(join(harnessRoot, name)))
  if (existing.length === 0) return false
  const needsContent = (rule.contentAny?.length ?? 0) > 0 || (rule.contentAll?.length ?? 0) > 0
  if (!needsContent) return true
  const content = existing.map(name => readFileSync(join(harnessRoot, name), 'utf8')).join('\n')
  if (rule.contentAny?.length && !rule.contentAny.some(token => content.includes(token))) return false
  if (rule.contentAll?.length && !rule.contentAll.every(token => content.includes(token))) return false
  return true
}

const SKIP_DETECT_DIRS = new Set(['node_modules', 'dist', 'target', 'build', 'coverage', 'assets'])

function detectAt(harnessRoot, assetsDir) {
  const rules = [...loadDetectRules(assetsDir)].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))
  for (const rule of rules) {
    if (!SUPPORTED_LANGUAGES.has(rule.language)) continue
    if (!ruleMatches(harnessRoot, rule)) continue
    return { language: rule.language, framework: rule.framework, buildTool: rule.buildTool }
  }
  return undefined
}

function refinePythonBuildTool(harnessRoot, fingerprint) {
  if (fingerprint?.language !== 'python') return fingerprint
  if (existsSync(join(harnessRoot, 'uv.lock'))) return { ...fingerprint, buildTool: 'uv' }
  if (existsSync(join(harnessRoot, 'poetry.lock'))) return { ...fingerprint, buildTool: 'poetry' }
  return fingerprint
}

function detectChildren(harnessRoot, assetsDir) {
  let names
  try {
    names = readdirSync(harnessRoot)
  } catch {
    return []
  }
  const hits = []
  for (const name of names) {
    if (name.startsWith('.') || SKIP_DETECT_DIRS.has(name)) continue
    const child = join(harnessRoot, name)
    try {
      if (!statSync(child).isDirectory()) continue
    } catch {
      continue
    }
    const hit = refinePythonBuildTool(child, detectAt(child, assetsDir))
    if (hit) hits.push(hit)
  }
  return hits
}

export function detectProject(harnessRoot, assetsDir = join(PLUGIN_ROOT, 'assets')) {
  const rootHit = refinePythonBuildTool(harnessRoot, detectAt(harnessRoot, assetsDir))
  const weak = !rootHit || rootHit.framework === 'unknown'
  if (!weak) return rootHit

  const childHits = detectChildren(harnessRoot, assetsDir)
  if (childHits.length === 0) return rootHit

  const languages = new Set(childHits.map(hit => hit.language))
  if (languages.size > 1) return undefined

  const strong = childHits.find(hit => hit.framework !== 'unknown') ?? childHits[0]
  if (!rootHit || rootHit.language === strong.language) {
    return strong.framework !== 'unknown' ? strong : (rootHit ?? strong)
  }
  return strong
}

// --- routing -----------------------------------------------------------------
// Pick the stage skill for an intent. `stage` comes from the change's status when a
// change is active, otherwise from keyword inference on the user's message.
const STAGE_KEYWORDS = [
  { stage: 'status', patterns: [/状态|进度|做到哪|卡着|总览|还剩|帮我看看/, /status/i] },
  { stage: 'handoff', patterns: [/交接|换个对话|上下文压缩|handoff/i] },
  { stage: 'arch-review', patterns: [/架构(体检|审查|评审)|分层检查|依赖方向/] },
  { stage: 'diagnosing', patterns: [/bug|报错|异常|崩溃|排查|定位问题/i] },
  { stage: 'human-review', patterns: [/人工审查|意图级|human-review/i] },
  { stage: 'reviewing', patterns: [/评审|审查|review|严重问题|双轴/i] },
  { stage: 'general', patterns: [/准备发布|正式发布|harness-ship|打\s*tag|变更日志|changelog|复盘|retro|升级技能|upgrade-harness|改规范|harness-standard|质量达标|能不能放行|harness-quality|新人上手|onboard|知识老化|仓库发现/i] },
  { stage: 'verifying', patterns: [/部署|上线|冒烟|回滚|健康检查|验证环境/] },
  { stage: 'ci', patterns: [/门禁|静态分析|覆盖率检查|ci\b|质量闸门/i] },
  { stage: 'testing', patterns: [/单测|单元测试|测试用例|覆盖率|test/i] },
  { stage: 'loop', patterns: [/自动收敛|无人值守|loop|自己跑完/] },
  { stage: 'impact', patterns: [/影响面|impact-analysis|调用点扫描/] },
  { stage: 'design', patterns: [/技术方案|施工图|tech-design|solution\.md/i] },
  { stage: 'analyzing', patterns: [/需求|分析|澄清|方案|打磨|拷问/] },
  { stage: 'coding', patterns: [/加|新增|实现|开发|修改|修复|重构|接口|功能|编码|写代码/] },
]

export function inferStage(query) {
  for (const rule of STAGE_KEYWORDS) {
    if (rule.patterns.some(pattern => pattern.test(query))) return rule.stage
  }
  return 'status'
}

export function routeSkills(query, fingerprint, stage) {
  const registry = loadRegistry()
  if (!registry) return { stage, skills: [], reason: 'registry.json not built; run `npm run build:assets`' }
  const wanted = stage ?? inferStage(query)
  const language = fingerprint?.language
  const framework = fingerprint?.framework
  const candidates = skillsOf(registry).filter(entry => {
    if (entry.stage !== wanted) return false
    if (!language) return true
    return entry.language === language || entry.language === 'common'
  })
  const ranked = candidates.sort((a, b) => {
    const byQuery = queryScore(b, query) - queryScore(a, query)
    if (byQuery) return byQuery
    return score(b, language, framework) - score(a, language, framework)
  })
  return { stage: wanted, skills: ranked.slice(0, 3) }
}

function queryScore(entry, query) {
  const q = String(query ?? '').toLowerCase()
  let value = 0
  const name = String(entry.name ?? '').toLowerCase()
  if (name && q.includes(name)) value += 50
  for (const tag of entry.tags ?? []) {
    if (tag && q.includes(String(tag).toLowerCase())) value += 8
  }
  const desc = String(entry.description ?? '').toLowerCase()
  for (const token of ['发布', '复盘', '升级', '规范', '质量', 'changelog', 'ship', 'retro', 'status']) {
    if (q.includes(token) && (name.includes(token) || desc.includes(token))) value += 12
  }
  return value
}

function score(entry, language, framework) {
  let value = 0
  if (language && entry.language === language) value += 10
  if (framework && entry.frameworks?.includes(framework)) value += 5
  value += (entry.priority ?? 0) / 100
  return value
}

const PIPELINE_STAGES = new Set(['analyzing', 'impact', 'design', 'coding', 'testing', 'reviewing', 'human-review', 'ci', 'verifying', 'done'])

function nextStageHint(status) {
  const order = ['analyzing', 'coding', 'testing', 'reviewing', 'ci', 'verifying', 'done']
  const at = order.indexOf(status)
  if (status === 'analyzing') return 'Stay in analyzing: run harnessing, then impact-analysis, then tech-design. Needs impact.md, a confirmed solution.md, and the user\'s approval before coding.'
  if (status === 'reviewing') return 'After expert-reviewer has 0 🔴, run human-review-guide. Needs human-review.md pass and the user\'s confirmation before ci.'
  if (status === 'done') return 'Done. Write archive.md and backflow wiki/ADR if that is still missing.'
  if (status === 'verifying') return 'Next stage: done (needs the user\'s confirmation).'
  const next = order[at + 1]
  return next ? `Next stage: ${next}.` : ''
}

// A stage skill starts a run, not a step. The banner is placed before the skill
// body so the model reads the run mode first; toolkit skills (a `stage` outside
// the pipeline) get no banner and keep their own execution pace.
export const STAGE_RUN_MODE = [
  '> **Run mode — finish this stage in one run.** This is a stage skill: execute its steps back to back until its exit gate is met, then move `change.md` forward one stage. Do not pause between steps for the user to say "continue" — a slash command in an IDE runs this way too.',
  '> Stop only for the three approval points (`analyzing → coding`, `reviewing → ci`, `verifying → done`), a design divergence that needs a decision, a safety red line, a `[DEGRADED]` gate needing a signature, or blocked/stuck.',
  '',
].join('\n')

// The next move after a status change. Keeps the run going between stages while
// leaving the two approval points to the user.
export function handoffHint(status) {
  if (status === 'analyzing') return 'Stay in analyzing: harnessing, then impact-analysis, then tech-design. Needs impact.md, a confirmed solution.md, and the user\'s approval before coding.'
  if (status === 'reviewing') return 'Continue into reviewing. After 0 🔴, run human-review-guide; moving to ci needs human-review.md pass and the user\'s confirmation.'
  if (status === 'done') return 'Done. Write archive.md and backflow wiki/ADR if that is still missing.'
  if (status === 'verifying') return 'Continue into verifying in this run; going live (`done`) needs the user\'s confirmation.'
  return `Continue into ${status} in this run until its exit gate is met.`
}

// --- tool-facing text --------------------------------------------------------
// The strings the tools return. Kept here (not in tools.js) so `node --test` can
// exercise them without a DSH runtime.
export function renderStatus(args = {}, cwd = process.cwd()) {
  const root = findHarnessRoot(cwd)
  if (!root) return `No \`.harness/\` here (looked from ${resolve(cwd)}). Run \`/apply-harness\` (or ask me to apply the harness) to set this project up first.`
  if (args.change) {
    const change = readChange(root, args.change)
    if (!change) return `No change "${args.change}". Call harness_status without arguments to list changes.`
    return [
      `Change ${change.id}: ${change.title}`,
      `status: ${change.status}`,
      change.approvedBy ? `approved by ${change.approvedBy} at ${change.approvedAt}` : 'not yet approved',
      '',
      nextStageHint(change.status),
    ].filter(Boolean).join('\n')
  }
  const changes = listChanges(root)
  if (changes.length === 0) return 'The harness is applied, but no change has been created yet. Describe a requirement to start one at `analyzing`.'
  const fingerprint = detectProject(root)
  return [
    `Project: ${fingerprint ? `${fingerprint.language} / ${fingerprint.framework} (${fingerprint.buildTool})` : 'language not detected'} · ${root}`,
    '',
    ...changes.map(change => `- ${change.id} [${change.status}] ${change.title}`),
  ].join('\n')
}

export function renderRoute(args = {}, cwd = process.cwd()) {
  const query = String(args.query ?? '')
  if (!query.trim()) return 'Tell me what you want to do and I will pick the stage skill.'
  const root = findHarnessRoot(cwd)
  const fingerprint = root ? detectProject(root) : undefined
  const result = routeSkills(query, fingerprint, args.stage)
  if (result.skills.length === 0) return `No skill matched stage "${result.stage}".${result.reason ? ` (${result.reason})` : ''}`
  return [
    `Stage: ${result.stage}${fingerprint ? ` · ${fingerprint.language} / ${fingerprint.framework}` : ''}`,
    ...result.skills.map(skill => `- ${skill.name} — ${skill.description}`),
  ].join('\n')
}

export function renderSkill(args = {}) {
  const name = String(args.name ?? '').trim()
  if (!name) return 'Give the skill name from harness_route.'
  const registry = loadRegistry()
  if (!registry) return 'registry.json is missing. Run `npm run build:assets` in the harness-bot plugin folder.'
  const entry = skillsOf(registry).find(skill => skill.name === name)
  if (!entry) {
    const names = skillsOf(registry).map(skill => skill.name).slice(0, 20).join(', ')
    return `No skill "${name}". Some available: ${names} …`
  }
  const file = join(PLUGIN_ROOT, 'assets', entry.path)
  if (!existsSync(file)) return `Skill "${name}" is listed but its file is missing: ${entry.path}`
  const banner = PIPELINE_STAGES.has(entry.stage) ? STAGE_RUN_MODE : ''
  return `# ${name}\n\n${banner}${readFileSync(file, 'utf8')}`
}
