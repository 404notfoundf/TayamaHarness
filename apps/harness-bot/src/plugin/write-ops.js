// Write-side harness logic: the mutating counterpart to the read-only harness.js.
// Still no DSH dependency, so it runs under `node --test` outside a DSH profile.
// Each function does exactly one job the model cannot be trusted to do by hand:
//   applyProject  — scaffold `.harness/` from the plugin's own templates + skill pack
//   createChange  — mint a new change at `analyzing` with a collision-free id
//   setChangeStatus — move the state machine one step, recording who approved
//   runGate       — execute `.harness/scripts/harness-gate.sh` and judge it by exit code
//
// The design rule throughout is the same as the read side: never trust the model to
// edit state by hand. The change id, the status transition and the gate verdict are
// all computed here from disk / process exit codes, not accepted as model output.

import { existsSync, mkdirSync, readFileSync, writeFileSync, cpSync, readdirSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseFrontmatter, normalizeStatus, detectProject } from './harness.js'

export const PLUGIN_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const ASSETS = join(PLUGIN_ROOT, 'assets')

// The six stages in order, and which transitions are legal. A change may only move
// one stage at a time; going backwards is allowed (a review can bounce back to
// coding) but never skips. These are the guardrails the tool enforces regardless of
// what the model asks for.
const STAGES = ['analyzing', 'coding', 'testing', 'reviewing', 'ci', 'verifying', 'done']

const SUPPORTED_LANGUAGES = new Set(['java', 'python', 'go', 'rust', 'frontend'])
const DEFAULT_BUILD_TOOL = { java: 'maven', python: 'pip', go: 'go', rust: 'cargo', frontend: 'npm' }

function defaultBuildTool(language) {
  return DEFAULT_BUILD_TOOL[language] ?? 'unknown'
}

// Stage transitions that require a recorded human approval before they are allowed.
// Mirrors prompt.js: analyzing needs sign-off before coding, reviewing needs it
// before ci, verifying needs it before done. The approval is written back into
// change.md, not just trusted.
const NEEDS_APPROVAL = new Set([
  'analyzing->coding',
  'reviewing->ci',
  'verifying->done',
])

export function nextStage(status) {
  const at = STAGES.indexOf(status)
  return at >= 0 && at < STAGES.length - 1 ? STAGES[at + 1] : undefined
}

// --- templating -----------------------------------------------------------------
// Templates use `{{PLACEHOLDER}}`. We substitute from the language `params` common
// block plus anything the caller passes. Unknown placeholders are left intact rather
// than blanked, so a missing value is visible instead of silently wrong.
const TEXT_FILE_RE = /\.(md|json|ya?ml|txt|sh|mjs|ts|tpl)$/i

function normalizeRenderedValue(value) {
  const text = String(value ?? '').replace(/<br\s*\/?>/gi, '\n')
  return ['（空）', '(空)', '空'].includes(text.trim()) ? '' : text
}

export function renderTemplate(text, values) {
  return String(text).replace(/\{\{([A-Z0-9_]+)\}\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(values, key) ? normalizeRenderedValue(values[key]) : match)
}

// --- apply ----------------------------------------------------------------------
// Scaffold `.harness/` into the project. Reuses the plugin's own assets so the
// scaffolded content is identical to what `/apply-harness` (the skill pack) produces:
//   .harness/
//     owner.md                  rendered with the project's language values
//     CONTEXT.md                domain-language dictionary template
//     rules/                    common + language rules, flattened like apply-harness
//     skills/{lang}/ + common/  stage skills + wrappers, ready to load
//     scripts/                  harness-gate.sh + the six gate scripts
//     hooks/                    host gate triggers
//     changes/_TEMPLATE/        change / review / verify / archive cards
//     wiki/ iterations/ tech/   knowledge-base skeletons
// Idempotent on re-run: existing files are left alone unless overwrite is set.
export function applyProject(cwd = process.cwd(), { language, framework, buildTool, overwrite = false } = {}) {
  const root = resolve(cwd)
  const harness = join(root, '.harness')

  const detected = detectProject(root)
  const fingerprint = language
    ? {
        language,
        framework: framework ?? (detected?.language === language ? detected.framework : 'unknown'),
        buildTool: buildTool ?? (detected?.language === language ? detected.buildTool : defaultBuildTool(language)),
      }
    : detected
  if (!fingerprint?.language) {
    return { ok: false, reason: 'Could not detect the project language. Pass `language` (java|python|go|rust|frontend) or add a manifest (pom.xml, go.mod, package.json, ...).' }
  }
  const lang = fingerprint.language
  if (!SUPPORTED_LANGUAGES.has(lang)) {
    return { ok: false, reason: `Unsupported language "${lang}". Pass \`language\` (java|python|go|rust|frontend).` }
  }
  const values = buildValues(lang, fingerprint, root)

  const alreadyApplied = existsSync(join(harness, 'owner.md'))
  const copied = []
  const skipped = []

  // Where a source tree should land, and whether it is a template (render) or an
  // asset (copy verbatim). Templates are rendered per-language; assets are copied.
  const plan = [
    { src: join(ASSETS, 'templates'), into: harness, render: true, subs: ['agents', 'changes', 'scripts', 'hooks', 'wiki', 'iterations', 'tech', 'CONTEXT.md', 'CONTEXT-FORMAT.md', '动态事实来源.md', 'skill-dependencies.json'] },
    { src: join(ASSETS, 'skills-rendered', lang), into: join(harness, 'skills', lang), skip: ['_rules'] },
    { src: join(ASSETS, 'skills-rendered', 'common'), into: join(harness, 'skills', 'common'), skip: ['_rules'] },
    { src: join(ASSETS, 'skills-rendered', lang, '_rules'), into: join(harness, 'rules') },
  ]

  for (const step of plan) {
    if (!existsSync(step.src)) continue
    const entries = step.subs ?? readdirSync(step.src).filter(name => !name.startsWith('.'))
    for (const entry of entries) {
      if (step.skip?.includes(entry)) continue
      const from = join(step.src, entry)
      if (!existsSync(from)) continue
      const to = join(step.into, entry)
      if (existsSync(to) && !overwrite) { skipped.push(relativeTo(root, to)); continue }
      mkdirSync(join(to, '..'), { recursive: true })
      copyOrRender(from, to, step.render ? values : null)
      copied.push(relativeTo(root, to))
    }
  }

  // Owner agent gets the language-specific values rendered in.
  const ownerSrc = join(ASSETS, 'templates', 'agents', 'owner.md')
  if (existsSync(ownerSrc)) {
    const ownerTo = join(harness, 'owner.md')
    if (overwrite || !existsSync(ownerTo)) {
      mkdirSync(harness, { recursive: true })
      writeFileSync(ownerTo, renderTemplate(readFileSync(ownerSrc, 'utf8'), values))
    }
  }

  mkdirSync(join(harness, 'changes'), { recursive: true })
  mkdirSync(join(harness, 'wiki'), { recursive: true })

  const paramsTo = join(harness, '.apply-params.json')
  if (overwrite || !existsSync(paramsTo)) {
    writeFileSync(paramsTo, `${JSON.stringify(values, null, 2)}\n`)
  }
  const gateCfg = join(harness, 'gate-config.json')
  if (!existsSync(gateCfg)) {
    writeFileSync(gateCfg, `${JSON.stringify({ coverage_threshold: 80 }, null, 2)}\n`)
  }

  return {
    ok: true,
    alreadyApplied,
    project: `${lang} / ${fingerprint.framework} (${fingerprint.buildTool})`,
    harness: relativeTo(root, harness),
    filesWritten: copied.length,
    filesSkipped: skipped.length,
    values,
  }
}

function buildValues(lang, fingerprint, projectRoot = process.cwd()) {
  let common = {}
  try { common = JSON.parse(readFileSync(join(ASSETS, 'params', `${lang}.json`), 'utf8')).common ?? {} } catch { /* no params for this language; render with what we have */ }
  const project = { PROJECT_NAME: basename(resolve(projectRoot)) }
  // Framework-specific overrides win over the language-common block.
  const fw = fingerprint.framework && common.FRAMEWORK_VER
    ? { FRAMEWORK_VER: fingerprint.framework }
    : {}
  return { ...common, ...project, ...fw, LANGUAGE: common.LANGUAGE ?? lang }
}

// Read a scaffold template by its path under assets/templates.
function readTemplate(...segments) {
  return readFileSync(join(ASSETS, 'templates', ...segments), 'utf8')
}

function copyOrRender(from, to, values) {
  const isDir = existsSync(from) && statSync(from).isDirectory()
  if (isDir) {
    mkdirSync(to, { recursive: true })
    for (const name of readdirSync(from)) {
      copyOrRender(join(from, name), join(to, name), values)
    }
    return
  }
  if (values !== null && TEXT_FILE_RE.test(from)) {
    writeFileSync(to, renderTemplate(readFileSync(from, 'utf8'), values))
  } else {
    cpSync(from, to)
  }
}

function relativeTo(root, target) {
  const rel = resolve(target).slice(resolve(root).length)
  return rel.startsWith('/') || rel.startsWith('\\') ? rel.slice(1) : rel
}

// --- change creation ------------------------------------------------------------
// Mint a change id that does not collide with anything already on disk, starting
// from the highest existing C-NNN plus one. The model never supplies the id.
export function createChange(harnessRoot, { title, user = '' } = {}) {
  const dir = join(harnessRoot, '.harness', 'changes')
  mkdirSync(dir, { recursive: true })
  const nextId = nextChangeId(dir)
  const slug = slugify(title)
  const template = readTemplate(join('changes', '_TEMPLATE', 'change.md'))
  const values = {
    id: nextId,
    slug,
    title,
    date: today(),
  }
  let body = renderTemplate(template, values)
  body = body.replace(/^id:\s*C-NNN/m, `id: ${nextId}`)
  body = body.replace(/^slug:\s*<slug>/m, `slug: ${slug}`)
  body = body.replace(/^created:\s*<date>/m, `created: ${today()}`)
  // The template's H1 carries the title; make sure it reads cleanly for a new change.
  body = body.replace(/^# C-NNN .*/m, `# ${nextId} ${title}`)
  const changeDir = join(dir, nextId)
  mkdirSync(changeDir, { recursive: true })
  writeFileSync(join(changeDir, 'change.md'), body)
  return { id: nextId, status: 'analyzing', dir: relativeTo(harnessRoot, changeDir), title, user }
}

function nextChangeId(changesDir) {
  let max = 0
  for (const name of readdirSync(changesDir)) {
    const match = /^C-(\d+)$/i.exec(name)
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `C-${String(max + 1).padStart(3, '0')}`
}

function slugify(title) {
  const base = String(title ?? '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-').replace(/^-+|-+$/g, '')
  return base || 'change'
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

// --- status transitions ---------------------------------------------------------
// Move a change one stage. Returns a structured result; never throws on a guard
// violation — it reports it, because the model needs to tell the user, not crash.
export function setChangeStatus(harnessRoot, changeId, to, { user = '', note = '' } = {}) {
  const file = join(harnessRoot, '.harness', 'changes', changeId, 'change.md')
  if (!existsSync(file)) return { ok: false, reason: `No change "${changeId}".` }
  const target = normalizeStatus(to)
  if (!target) return { ok: false, reason: `Unknown status "${to}". Stages: ${STAGES.join(', ')}.` }

  const { data, body } = parseFrontmatter(readFileSync(file, 'utf8'))
  const from = normalizeStatus(data.status) ?? 'draft'
  if (target === from) return { ok: true, id: changeId, from, to: from, unchanged: true }

  // Guardrail: only one step forward, or any number of steps backward (a bounce).
  const forwardOk = nextStage(from) === target
  const backwardOk = STAGES.indexOf(target) < STAGES.indexOf(from)
  if (!forwardOk && !backwardOk) {
    return { ok: false, reason: `Cannot go from "${from}" to "${target}". Move one stage at a time (next is "${nextStage(from)}"), or bounce back to an earlier stage.` }
  }

  // Guardrail: some transitions need a recorded human approval.
  const key = `${from}->${target}`
  if (NEEDS_APPROVAL.has(key) && !user) {
    return { ok: false, reason: `Moving from "${from}" to "${target}" needs an approval. Pass \`user\` (who approved) to record it, after the human confirms.` }
  }

  if (key === 'analyzing->coding') {
    const blocked = codingGate(harnessRoot, changeId, data)
    if (blocked) return { ok: false, reason: blocked }
  }
  if (key === 'reviewing->ci') {
    const blocked = ciGate(harnessRoot, changeId)
    if (blocked) return { ok: false, reason: blocked }
  }
  if (key === 'verifying->done') {
    const blocked = doneGate(harnessRoot, changeId)
    if (blocked) return { ok: false, reason: blocked }
  }

  const updated = writeStatus(file, body, { from, to: target, user, note })
  return { ok: true, id: changeId, from, to: target, approvedBy: user || undefined, line: updated }
}

function codingGate(harnessRoot, changeId, data) {
  const impact = join(harnessRoot, '.harness', 'changes', changeId, 'impact.md')
  if (!existsSync(impact)) {
    return 'impact.md is missing. Run impact-analysis before coding.'
  }
  const iteration = String(data.iteration ?? '').replace(/#.*$/, '').trim()
  if (!iteration || iteration === '<ITER-ID>') {
    return 'change.md needs `iteration` pointing at `.harness/iterations/<ITER-ID>/solution.md`.'
  }
  const solution = join(harnessRoot, '.harness', 'iterations', iteration, 'solution.md')
  if (!existsSync(solution)) {
    return `solution.md is missing at .harness/iterations/${iteration}/. Run tech-design first.`
  }
  const status = String(parseFrontmatter(readFileSync(solution, 'utf8')).data.status ?? '').split(/\s+/)[0]
  if (status !== 'confirmed') {
    return 'solution.md is not confirmed. Close the open questions and confirm the design before coding.'
  }
  return ''
}

function ciGate(harnessRoot, changeId) {
  const file = join(harnessRoot, '.harness', 'changes', changeId, 'human-review.md')
  if (!existsSync(file)) {
    return 'human-review.md is missing. Run human-review-guide before ci.'
  }
  const text = readFileSync(file, 'utf8')
  const verdict = /人的判定:\s*(.+)/.exec(text)?.[1] ?? ''
  if (/待人填写/.test(verdict) || !/放行/.test(verdict) || /退回/.test(verdict)) {
    return 'human-review.md is not a pass. The human must confirm 放行 before ci.'
  }
  const red = /🔴\s*(\d+)/.exec(text)
  if (red && Number(red[1]) > 0) {
    return 'human-review.md still has 🔴 findings. Bounce back instead of entering ci.'
  }
  return ''
}

function doneGate(harnessRoot, changeId) {
  const archive = join(harnessRoot, '.harness', 'changes', changeId, 'archive.md')
  if (!existsSync(archive)) {
    return 'archive.md is missing. Write the knowledge backflow archive before done.'
  }
  return ''
}

function writeStatus(file, body, { to, user, note }) {
  let text = readFileSync(file, 'utf8')
  // Replace the status: line in the frontmatter.
  text = text.replace(/^status:\s*.*$/m, `status: ${to}`)
  // Record the approval when one was given.
  if (user) {
    const stamp = new Date().toISOString()
    const approvalLine = `approved_by: ${user}\napproved_at: ${stamp}`
    text = text.replace(/^status:\s*.*$/m, match => `${match}\n${approvalLine}`)
    if (note) text = text.replace(/^approved_at:\s*.*$/m, match => `${match}\napproval_note: ${note}`)
  }
  writeFileSync(file, text)
  void body
  return to
}

// --- gate execution -------------------------------------------------------------
// The six sub-gates harness-gate.sh knows. "Run the gates" means run all of them;
// there is no single `all` argument to the script (gate is a required positional).
const GATES = ['check-style', 'static-analysis', 'coverage', 'arch-check', 'security-scan', 'review-check']

// Run one gate or all six via the project's own harness-gate.sh, judging each purely
// by exit code. This is the one place the model must not be the judge: a gate passes
// because the script exited 0, never because the model said so. The overall verdict
// is the worst of the gates: any FAIL sinks it, DEGRADED flags it for sign-off.
export function runGate(harnessRoot, { gate = GATES.join(','), changeId = '' } = {}) {
  const script = join(harnessRoot, '.harness', 'scripts', 'harness-gate.sh')
  if (!existsSync(script)) {
    return { ok: false, verdict: 'ERROR', reason: 'No .harness/scripts/harness-gate.sh here. Apply the harness first.' }
  }
  const wanted = gate === 'all' ? GATES : String(gate).split(',').map(g => g.trim()).filter(Boolean)
  const unknown = wanted.filter(g => !GATES.includes(g))
  if (unknown.length) {
    return { ok: false, verdict: 'USAGE', reason: `Unknown gate(s): ${unknown.join(', ')}. Gates: ${GATES.join(', ')}.` }
  }

  const results = wanted.map(name => {
    const args = [script, name]
    if (changeId) args.push(changeId)
    try {
      const stdout = execFileSync('bash', args, {
        cwd: harnessRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      return { gate: name, verdict: 'PASS', exitCode: 0, output: tail(stdout) }
    } catch (error) {
      const code = typeof error.status === 'number' ? error.status : -1
      const output = tail([error.stdout, error.stderr].filter(Boolean).join('\n'))
      return { gate: name, exitCode: code, verdict: verdictFor(code), output }
    }
  })

  // Worst-of aggregation: FAIL > DEGRADED > USAGE > PASS, so a single red gate is
  // never hidden by green ones.
  const rank = { FAIL: 4, ERROR: 4, DEGRADED: 3, USAGE: 2, PASS: 1 }
  const overall = results.reduce((worst, r) => (rank[r.verdict] > rank[worst] ? r.verdict : worst), 'PASS')
  return {
    ok: overall === 'PASS',
    verdict: overall,
    changeId: changeId || undefined,
    gates: results,
    summary: results.map(r => `${r.gate}: ${r.verdict} (${r.exitCode})`).join('\n'),
  }
}

// Map the documented gate exit codes to a verdict the model can relay verbatim.
// 0 pass · 1 violation · 2 tool missing (explicit degrade) · 3 usage error.
export function verdictFor(code) {
  if (code === 0) return 'PASS'
  if (code === 1) return 'FAIL'
  if (code === 2) return 'DEGRADED'
  if (code === 3) return 'USAGE'
  return 'ERROR'
}

function tail(text) {
  const lines = String(text ?? '').trim().split(/\r?\n/)
  return lines.slice(-40).join('\n')
}
