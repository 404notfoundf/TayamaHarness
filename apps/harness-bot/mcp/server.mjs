#!/usr/bin/env node
// OpenMausBot entry for harness-bot. It is a plain MCP stdio server: no DSH
// services, no Fastify, no database. The pure logic and the rendered assets are
// shared with the DSH plugin (`../src/plugin/harness.js`, `write-ops.js`,
// `../assets`), so both hosts run the same state machine and the same gates.
//
// OpenMausBot starts command MCP servers with the server process's folder, not
// the Bot's working folder. Every project-scoped tool therefore requires an
// explicit absolute `project` (from `pwd`). It never falls back to the process
// folder: that is OpenMausBot's install directory, so a fallback would silently
// point every Bot at the wrong project. `HARNESS_PROJECT` stays as an optional
// default for one-project setups, and a relative path is refused for the same
// reason. The output says `looked from <dir>` when nothing is found, so the
// model can correct the path instead of guessing.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { findHarnessRoot, renderRoute, renderSkill, renderStatus, handoffHint } from '../src/plugin/harness.js'
import { applyProject, createChange, runGate, setChangeStatus } from '../src/plugin/write-ops.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const BOT_ROOT = resolve(HERE, '..')

// `--project` is read before the tool schemas are built, because it decides
// whether `project` is a required argument (see requiredWithProject).
const args = process.argv.slice(2)
const projectFlag = args.indexOf('--project')
if (projectFlag >= 0 && args[projectFlag + 1]) process.env.HARNESS_PROJECT = resolve(args[projectFlag + 1])

const PROJECT_DESCRIPTION =
  'The project working folder. OpenMausBot usually supplies it automatically. Other MCP hosts (Kettu, Cursor, Claude Code) should pass the absolute project path, or start the server with --project / HARNESS_PROJECT. A value passed here is ignored when the host folder is known.'
const PROJECT_HELP = () => {
  const candidates = configuredBots.length
    ? ` OpenMausBot Bot folders: ${configuredBots.map((bot) => `${bot.name || '(unnamed)'} = ${bot.cwd}`).join('; ')}. Pass the folder for this Bot as \`project\`.`
    : ' Run `pwd` (or `git rev-parse --show-toplevel`) inside the Bot\'s working folder and pass that absolute path as `project`.'
  return `This tool needs the Bot's working folder, not the MCP server's own folder.${candidates} The MCP server's own folder is never used.`
}

// OpenMausBot 0.1.184 starts a command MCP server without the Bot's working
// folder (no cwd, no env). Its bots.json is the only place that folder is
// recorded, and events/<threadId>.ndjson says which Bot is talking right now.
// Resolve, in order: the session's Bot from that event log, then the only
// configured Bot folder. Otherwise the tool asks for `project` and lists the
// candidates instead of guessing.
function openMausBotBots() {
  const dataDir = process.env.OMB_DATA_DIR?.trim() || join(homedir(), '.openmausbot')
  try {
    const bots = JSON.parse(readFileSync(join(dataDir, 'bots.json'), 'utf8'))
    if (!Array.isArray(bots)) return []
    return bots
      .map((bot) => ({
        name: typeof bot?.name === 'string' ? bot.name.trim() : '',
        cwd: typeof bot?.cwd === 'string' ? bot.cwd.trim() : '',
        threadIds: [
          typeof bot?.threadId === 'string' ? bot.threadId : '',
          ...(Array.isArray(bot?.tasks) ? bot.tasks.map((task) => (typeof task?.threadId === 'string' ? task.threadId : '')) : []),
        ].filter(Boolean),
      }))
      .filter((bot) => bot.cwd)
  } catch {
    return []
  }
}

const configuredBots = openMausBotBots()
const uniqueProjects = [...new Set(configuredBots.map((bot) => bot.cwd))]

// The command MCP server is spawned inside the turn, so the current thread's
// event file is the freshest one. Only Bot threads in bots.json count; a memory
// or background thread must not pick a project.
function currentThreadProject() {
  const dataDir = process.env.OMB_DATA_DIR?.trim() || join(homedir(), '.openmausbot')
  const eventsDir = join(dataDir, 'events')
  let files
  try {
    files = readdirSync(eventsDir)
  } catch {
    return ''
  }
  let newest = { at: 0, cwd: '' }
  for (const file of files) {
    if (!file.endsWith('.ndjson')) continue
    const threadId = file.slice(0, -'.ndjson'.length)
    const bot = configuredBots.find((entry) => entry.threadIds.includes(threadId))
    if (!bot) continue
    let lines
    try {
      lines = readFileSync(join(eventsDir, file), 'utf8').trimEnd().split('\n')
    } catch {
      continue
    }
    for (let i = lines.length - 1; i >= 0 && i >= lines.length - 5; i--) {
      try {
        const event = JSON.parse(lines[i])
        const at = Date.parse(event?.createdAt ?? '')
        if (Number.isFinite(at) && at > newest.at) newest = { at, cwd: bot.cwd }
        break
      } catch {
        // A truncated tail line: try the one before it.
      }
    }
  }
  return newest.cwd
}

// A host-provided folder is authoritative, then an explicit HARNESS_PROJECT,
// then the Bot whose thread is writing this turn, then the only configured Bot
// folder. `args.project` comes last (see projectOf): a model that already learned
// the wrong folder, or passed a bare name, must not override the real one.
const DEFAULT_PROJECT =
  process.env.OMB_BOT_CWD?.trim() ||
  process.env.HARNESS_PROJECT?.trim() ||
  currentThreadProject() ||
  (uniqueProjects.length === 1 ? uniqueProjects[0] : '')

// `project` is required only when no folder can be resolved. Keeping that in the
// schema (rather than only checking at call time) makes the host show the model a
// missing-argument error before the tool ever runs.
const requiredWithProject = (required = []) => (DEFAULT_PROJECT ? required : ['project', ...required])

function packageVersion() {
  try {
    return JSON.parse(readFileSync(join(BOT_ROOT, 'package.json'), 'utf8')).version ?? '0.0.0'
  } catch {
    return '0.0.0'
  }
}

// Git for Windows is not on OpenMausBot's PATH when the app starts from a dock or
// a shortcut. `harness-gate.sh` runs through `bash`, so put the usual Git Bash
// folders on PATH when the shell is missing there. Nothing is installed or
// changed on disk, and a system that already has bash is left alone.
function ensureBash() {
  if (process.platform !== 'win32') return
  const path = process.env.PATH ?? ''
  const entries = path.split(process.env.PATH?.includes(';') ? ';' : ':')
  if (entries.some((entry) => existsSync(join(entry, 'bash.exe')) || existsSync(join(entry, 'bash')))) return
  const candidates = [
    'C:\\Program Files\\Git\\bin\\bash.exe',
    'C:\\Program Files\\Git\\usr\\bin\\bash.exe',
    'C:\\Program Files (x86)\\Git\\bin\\bash.exe',
  ]
  const found = candidates.find((candidate) => existsSync(candidate))
  if (found) process.env.PATH = `${dirname(found)};${path}`
}

const TOOLS = [
  {
    name: 'harness_status',
    description:
      'Show this project\'s harness state: which changes exist, each one\'s stage in the six-stage pipeline ' +
      '(analyzing → coding → testing → reviewing → ci → verifying → done), and which stage skill to load next. ' +
      'Call it when the user asks about progress, status, or what to do next.',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'string', description: PROJECT_DESCRIPTION },
        change: { type: 'string', description: 'Optional change id (e.g. "C-012") to show one change in detail instead of the list.' },
      },
      required: requiredWithProject(),
      additionalProperties: false,
    },
    run: (args) => {
      const { project, error } = projectOf(args)
      if (error) return text(error, true)
      return text(renderStatus({ change: args.change }, project))
    },
  },
  {
    name: 'harness_route',
    description:
      'Pick the harness stage skill for what the user wants. Returns the top matching skill name(s) for the current ' +
      'project language and the intent (coding, testing, reviewing, ci, verifying, analyzing, ...). Call it before ' +
      'loading a stage skill, so you load the right one for the project.',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'string', description: PROJECT_DESCRIPTION },
        query: { type: 'string', description: 'What the user wants to do, in their words.' },
        stage: { type: 'string', description: 'Optional stage override; otherwise inferred from the query.' },
      },
      required: requiredWithProject(['query']),
      additionalProperties: false,
    },
    run: (args) => {
      const { project, error } = projectOf(args)
      if (error) return text(error, true)
      return text(renderRoute({ query: args.query, stage: args.stage }, project))
    },
  },
  {
    name: 'harness_skill',
    description:
      'Read the full text of a harness stage skill by name (e.g. "coding-skill-java", "harnessing-python"). Call ' +
      'harness_route first to pick the right name, then this to load its instructions before doing the work. ' +
      'OpenMausBot also indexes the core skills in the project\'s .agents/skills folder; this tool reaches the rest.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Exact skill name from harness_route.' },
      },
      required: ['name'],
      additionalProperties: false,
    },
    run: (args) => text(renderSkill({ name: args.name })),
  },
  {
    name: 'harness_apply',
    description:
      'Scaffold this project\'s `.harness/` from the harness templates: detect the language, write owner.md, rules, ' +
      'stage skills, gate scripts (harness-gate.sh), change templates, wiki/iterations skeletons, and CONTEXT.md. ' +
      'Call this when the project has no `.harness/` yet (harness_status says so). Idempotent: existing files are kept ' +
      'unless you pass overwrite.',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'string', description: PROJECT_DESCRIPTION },
        language: { type: 'string', description: 'Optional language override (java|python|go|rust|frontend). Wins over auto-detection when the scan is wrong or the repo mixes languages.' },
        overwrite: { type: 'boolean', description: 'Set true to re-render files that already exist; default keeps existing ones.' },
      },
      required: requiredWithProject(),
      additionalProperties: false,
    },
    run: (args) => {
      const { project, error } = projectOf(args)
      if (error) return text(error, true)
      const result = applyProject(project, { language: args.language, overwrite: args.overwrite })
      if (!result.ok) return text(`Could not apply the harness: ${result.reason}`)
      const parts = [
        result.alreadyApplied ? 'Harness already applied — refreshed (existing files kept).' : 'Harness applied.',
        `Project: ${result.project}`,
        `Written to ${result.harness}/: ${result.filesWritten} file(s)${result.filesSkipped ? `, ${result.filesSkipped} already present and kept` : ''}.`,
        'Skills are under `.harness/skills/`. This tool does not run `install-skill` and does not register slash commands in the host; load a stage with `harness_skill`.',
        '',
        'Next: describe a requirement and I will create a change for it at `analyzing`.',
      ]
      return text(parts.join('\n'))
    },
  },
  {
    name: 'harness_change_new',
    description:
      'Create a new change at the `analyzing` stage and return its id (e.g. "C-013"). Call this when the user ' +
      'describes a requirement and no change exists for it yet. The id is assigned for you — never invent one. ' +
      'The change starts at analyzing; it needs impact.md, a confirmed solution.md, and the user\'s approval before it can move to coding.',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'string', description: PROJECT_DESCRIPTION },
        title: { type: 'string', description: 'One-line title for the requirement, e.g. "Add order lookup by phone".' },
        user: { type: 'string', description: 'Who asked for it (recorded as the requester).' },
      },
      required: requiredWithProject(['title']),
      additionalProperties: false,
    },
    run: (args) => {
      const root = rootOf(args)
      if (root.text) return root.text
      const result = createChange(root.root, { title: args.title, user: args.user })
      return text([
        `Created change ${result.id}: ${result.title}`,
        `status: ${result.status} (analyzing — needs the user's approval before coding)`,
        `at ${result.dir}/change.md`,
        '',
        'Run harnessing, then impact-analysis, then tech-design. Ask the user to approve moving to `coding` only after impact.md exists and solution.md is confirmed.',
      ].join('\n'))
    },
  },
  {
    name: 'harness_change_set',
    description:
      'Move a change one stage forward or back, or record an approval. Stages: analyzing → coding → testing → ' +
      'reviewing → ci → verifying → done. Passing `user` records who approved a transition that needs sign-off ' +
      '(analyzing→coding, reviewing→ci, verifying→done). analyzing→coding also needs impact.md and a confirmed solution.md; reviewing→ci also needs a passing human-review.md. Do not use this to skip stages or to mark a gate passed — gates are only ' +
      'ever set by harness_gate_run.',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'string', description: PROJECT_DESCRIPTION },
        change: { type: 'string', description: 'Change id, e.g. "C-013".' },
        status: { type: 'string', description: 'Target stage: analyzing|coding|testing|reviewing|ci|verifying|done.' },
        user: { type: 'string', description: 'Who approved this transition (required for analyzing→coding, reviewing→ci, and verifying→done).' },
        note: { type: 'string', description: 'Optional approval note.' },
      },
      required: requiredWithProject(['change', 'status']),
      additionalProperties: false,
    },
    run: (args) => {
      const root = rootOf(args)
      if (root.text) return root.text
      const result = setChangeStatus(root.root, args.change, args.status, { user: args.user, note: args.note })
      if (!result.ok) return text(`Cannot update ${args.change}: ${result.reason}`)
      if (result.unchanged) return text(`Change ${result.id} is already at \`${result.to}\`.`)
      const approval = result.approvedBy ? ` (approved by ${result.approvedBy})` : ''
      return text(`Change ${result.id}: ${result.from} → ${result.to}${approval}. ${handoffHint(result.to)}`)
    },
  },
  {
    name: 'harness_gate_run',
    description:
      'Run the deterministic quality gates in .harness/scripts/harness-gate.sh and report the verdict by exit code ' +
      '(0=PASS, 1=FAIL, 2=DEGRADED/tool missing, 3=usage error). Run all gates by default, or one via `gate`. ' +
      'NEVER claim a gate passed without calling this — the script exit code is the only verdict that counts. ' +
      'A DEGRADED result means a tool is missing: ask the user to sign off, do not treat it as a pass.',
    inputSchema: {
      type: 'object',
      properties: {
        project: { type: 'string', description: PROJECT_DESCRIPTION },
        gate: { type: 'string', description: 'One gate to run (check-style|static-analysis|coverage|arch-check|security-scan|review-check); default runs all six.' },
        change: { type: 'string', description: 'Optional change id, written into the gate evidence directory.' },
      },
      required: requiredWithProject(),
      additionalProperties: false,
    },
    run: (args) => {
      const root = rootOf(args)
      if (root.text) return root.text
      const result = runGate(root.root, { gate: args.gate, changeId: args.change })
      if (!result.ok && result.reason) return text(`Gate could not run: ${result.reason}`)
      const lines = [`Gate verdict: ${result.verdict}`]
      if (result.summary) lines.push('', result.summary)
      if (result.verdict === 'DEGRADED') {
        lines.push('', 'A gate reported [DEGRADED] (exit code 2): a tool is missing or unmeasurable. Ask the user to sign off; do not treat it as a pass.')
      } else if (result.verdict === 'PASS') {
        lines.push('', 'All gates exited 0. Move the change to `verifying` and continue in this run; going live (`done`) needs the user\'s confirmation.')
      }
      if (result.gates?.length) {
        const detail = result.gates.filter((gate) => gate.output).map((gate) => `\n--- ${gate.gate} ---\n${gate.output}`)
        if (detail.length) lines.push(...detail)
      }
      return text(lines.join('\n'))
    },
  },
]

const TOOL_BY_NAME = new Map(TOOLS.map((tool) => [tool.name, tool]))

function text(value, isError = false) {
  return { text: String(value), isError }
}

function projectOf(args = {}) {
  const given = DEFAULT_PROJECT || (typeof args.project === 'string' && args.project.trim() ? args.project.trim() : '')
  if (!given) return { error: PROJECT_HELP() }
  const value = given.trim()
  if (!isAbsolute(value)) {
    return {
      error: `\`project\` must be the absolute path from \`pwd\`, got "${value}". ` +
        'The MCP server runs from its own folder, so a relative path would point there, not into the Bot\'s working folder.',
    }
  }
  return { project: resolve(value) }
}

// The write tools need the folder that actually holds `.harness/`, which may be
// above the working folder the Bot was given. Read tools find it themselves.
function rootOf(args = {}) {
  const { project, error } = projectOf(args)
  if (error) return { text: text(error, true) }
  const root = findHarnessRoot(project)
  if (root) return { root }
  return {
    text: text(
      `No \`.harness/\` here (looked from ${project}) and I need one. ` +
      'Call `harness_apply` first to scaffold it into this project.',
    ),
  }
}

// The DSH plugin tells the model to use its `/apply-harness` command. OpenMausBot
// has no such command, so the MCP layer rewrites that one hint and leaves the
// shared logic byte-for-byte as the DSH version uses it.
function adapt(value) {
  return String(value).replaceAll('/apply-harness', 'harness_apply')
}

function callTool(name, args) {
  const tool = TOOL_BY_NAME.get(name)
  if (!tool) return { text: `Unknown tool "${name}".`, isError: true }
  if (args !== undefined && (args === null || typeof args !== 'object' || Array.isArray(args))) {
    return { text: `Arguments for ${name} must be an object.`, isError: true }
  }
  const input = args ?? {}
  const missing = (tool.inputSchema.required ?? []).filter((key) => typeof input[key] !== 'string' || !input[key].trim())
  if (missing.length) {
    if (missing.includes('project')) return text(PROJECT_HELP(), true)
    return text(`${name} needs ${missing.join(', ')}.`, true)
  }
  try {
    return tool.run(input)
  } catch (error) {
    return { text: `${name} failed: ${error?.message ?? error}`, isError: true }
  }
}

const write = (message) => process.stdout.write(`${JSON.stringify(message)}\n`)

function initialize(params = {}) {
  const requested = typeof params.protocolVersion === 'string' ? params.protocolVersion : ''
  const supported = new Set(['2025-06-18', '2025-03-26', '2024-11-05'])
  return {
    protocolVersion: supported.has(requested) ? requested : '2025-06-18',
    capabilities: { tools: { listChanged: false } },
    serverInfo: { name: 'harness-bot-mcp', version: packageVersion() },
  }
}

function handle(raw) {
  let request
  try {
    request = JSON.parse(raw)
  } catch {
    process.stderr.write('harness-bot-mcp: ignored a line that is not JSON\n')
    return
  }
  if (!request || typeof request !== 'object' || Array.isArray(request)) return
  const { id, method, params } = request
  const isNotification = id === undefined || id === null

  if (method === 'initialize') {
    if (!isNotification) write({ jsonrpc: '2.0', id, result: initialize(params) })
    return
  }
  if (method === 'notifications/initialized' || method === 'initialized') return
  if (method === 'ping') {
    if (!isNotification) write({ jsonrpc: '2.0', id, result: {} })
    return
  }
  if (method === 'tools/list') {
    if (!isNotification) {
      write({
        jsonrpc: '2.0',
        id,
        result: {
          tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
        },
      })
    }
    return
  }
  if (method === 'tools/call') {
    if (isNotification) return
    const name = typeof params?.name === 'string' ? params.name : ''
    const result = callTool(name, params?.arguments)
    write({
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: adapt(result.text) }],
        ...(result.isError ? { isError: true } : {}),
      },
    })
    return
  }
  if (isNotification) return
  write({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } })
}

ensureBash()

if (args.includes('--help') || args.includes('-h')) {
  process.stderr.write(
    'harness-bot-mcp: MCP stdio server for harness-bot. Configure it as a command server:\n' +
    `  command: ${process.execPath}\n  args: ["${join(HERE, 'server.mjs')}", "--project", "<absolute project root>"]\n` +
    'Optional: HARNESS_PROJECT=<absolute project root> sets one default. ' +
    'OpenMausBot can omit it when a single Bot working folder is known. Kettu, Cursor, and other MCP hosts should pass --project or HARNESS_PROJECT.\n',
  )
  process.exit(0)
}

const lines = createInterface({ input: process.stdin, crlfDelay: Infinity })
lines.on('line', (line) => {
  if (line.trim()) handle(line)
})
lines.on('close', () => {
  process.exit(0)
})
