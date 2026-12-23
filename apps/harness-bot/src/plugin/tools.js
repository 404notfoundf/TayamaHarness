// Harness Bot tool definitions. Each tool is a thin `defineTool` wrapper over the
// pure logic in harness.js. Using `defineTool` (not a hand-built object) matters:
// it compiles the shorthand `parameters` into the JSON Schema that `tools.register`
// and the model expect, so a mismatch cannot silently hide the tool's arguments.
import { defineTool } from '@deepseek-ai/dsh-tools'
import { renderRoute, renderSkill, renderStatus, findHarnessRoot, sessionCwdOf, handoffHint } from './harness.js'
import { applyProject, createChange, setChangeStatus, runGate } from './write-ops.js'

// Each tool resolves the project from the Session's working directory (the folder
// the user gave this Bot), then reports the outcome as plain text the model relays.
// `exec.agent.session` is the live Session, and `workingDirectory` tracks a change
// made after it was created. process.cwd() is only the last resort.
function rootOrMessage(cwd) {
  const root = findHarnessRoot(cwd)
  return root ? { root } : { message: `No \`.harness/\` here (looked from ${cwd}) and I need one. Call \`harness_apply\` first to scaffold it into this project.` }
}

function renderApply(args = {}, cwd = process.cwd()) {
  const result = applyProject(cwd, { language: args.language, overwrite: args.overwrite })
  if (!result.ok) return `Could not apply the harness: ${result.reason}`
  const parts = [
    result.alreadyApplied ? 'Harness already applied — refreshed (existing files kept).' : 'Harness applied.',
    `Project: ${result.project}`,
    `Written to ${result.harness}/: ${result.filesWritten} file(s)${result.filesSkipped ? `, ${result.filesSkipped} already present and kept` : ''}.`,
    'Skills are under `.harness/skills/`. This tool does not run `install-skill` and does not register slash commands in the host; load a stage with `harness_skill`.',
    '',
    'Next: describe a requirement and I will create a change for it at `analyzing`.',
  ]
  return parts.join('\n')
}

function renderChangeNew(args = {}, cwd = process.cwd()) {
  const { root, message } = rootOrMessage(cwd)
  if (message) return message
  const result = createChange(root, { title: args.title, user: args.user })
  return [
    `Created change ${result.id}: ${result.title}`,
    `status: ${result.status} (analyzing — needs the user's approval before coding)`,
    `at ${result.dir}/change.md`,
    '',
    'Run harnessing, then impact-analysis, then tech-design. Ask the user to approve moving to `coding` only after impact.md exists and solution.md is confirmed.',
  ].join('\n')
}

function renderChangeSet(args = {}, cwd = process.cwd()) {
  const { root, message } = rootOrMessage(cwd)
  if (message) return message
  const result = setChangeStatus(root, args.change, args.status, { user: args.user, note: args.note })
  if (!result.ok) return `Cannot update ${args.change}: ${result.reason}`
  if (result.unchanged) return `Change ${result.id} is already at \`${result.to}\`.`
  const approval = result.approvedBy ? ` (approved by ${result.approvedBy})` : ''
  return `Change ${result.id}: ${result.from} → ${result.to}${approval}. ${handoffHint(result.to)}`
}

function renderGateRun(args = {}, cwd = process.cwd()) {
  const { root, message } = rootOrMessage(cwd)
  if (message) return message
  const result = runGate(root, { gate: args.gate, changeId: args.change })
  if (!result.ok && result.reason) return `Gate could not run: ${result.reason}`
  const lines = [`Gate verdict: ${result.verdict}`]
  if (result.summary) lines.push('', result.summary)
  // A DEGRADED gate (exit 2) means a tool is missing — never a silent pass. Say so.
  if (result.verdict === 'DEGRADED') {
    lines.push('', 'A gate reported [DEGRADED] (exit code 2): a tool is missing or unmeasurable. Ask the user to sign off; do not treat it as a pass.')
  } else if (result.verdict === 'PASS') {
    lines.push('', 'All gates exited 0. Move the change to `verifying` and continue in this run; going live (`done`) needs the user\'s confirmation.')
  }
  if (result.gates?.length) {
    const detail = result.gates.filter(g => g.output).map(g => `\n--- ${g.gate} ---\n${g.output}`)
    if (detail.length) lines.push(...detail)
  }
  return lines.join('\n')
}

// A tool that returns one text block. `defineTool` then wraps it with arg validation
// and the schema the registry publishes.
const text = () => ({
  schema: { type: 'string' },
  render: (_args, value) => [{ type: 'text', text: String(value) }],
})

export function defineTools(ctx) {
  // Resolve the Session directory at call time: a Bot may change its working folder
  // after the tool was registered, and the service then reports the new one.
  const cwdOf = exec => sessionCwdOf(exec, ctx?.get?.('workingDirectory'))

  return [
    defineTool({
      name: 'harness_status',
      description: 'Show this project\'s harness state: which changes exist, each one\'s stage in the six-stage pipeline (analyzing → coding → testing → reviewing → ci → verifying → done), and which stage skill to load next. Call it when the user asks about progress, status, or what to do next.',
      parameters: {
        change: { type: 'string', description: 'Optional change id (e.g. "C-012") to show one change in detail instead of the list' },
      },
      output: text(),
      async execute(args, exec) {
        return renderStatus(args, cwdOf(exec))
      },
    }),
    defineTool({
      name: 'harness_route',
      description: 'Pick the harness stage skill for what the user wants. Returns the top matching skill name(s) for the current project language and the intent (coding, testing, reviewing, ci, verifying, analyzing, ...). Call it before loading a stage skill, so you load the right one for the project.',
      parameters: {
        query: { type: 'string', description: 'What the user wants to do, in their words' },
        stage: { type: 'string', description: 'Optional stage override; otherwise inferred from the query' },
      },
      output: text(),
      async execute(args, exec) {
        return renderRoute(args, cwdOf(exec))
      },
    }),
    defineTool({
      name: 'harness_skill',
      description: 'Read the full text of a harness stage skill by name (e.g. "coding-skill-java", "harnessing-python"). Call harness_route first to pick the right name, then this to load its instructions before doing the work.',
      parameters: {
        name: { type: 'string', required: true, description: 'Exact skill name from harness_route' },
      },
      output: text(),
      async execute(args) {
        return renderSkill(args)
      },
    }),
    defineTool({
      name: 'harness_apply',
      description: 'Scaffold this project\'s `.harness/` from the harness templates: detect the language, write owner.md, rules, stage skills, gate scripts (harness-gate.sh), change templates, wiki/iterations skeletons, and CONTEXT.md. Call this when the project has no `.harness/` yet (harness_status says so). Idempotent: existing files are kept unless you pass overwrite.',
      parameters: {
        language: { type: 'string', description: 'Optional language override (java|python|go|rust|frontend). Wins over auto-detection when the scan is wrong or the repo mixes languages.' },
        overwrite: { type: 'boolean', description: 'Set true to re-render files that already exist; default keeps existing ones' },
      },
      output: text(),
      async execute(args, exec) {
        return renderApply(args, cwdOf(exec))
      },
    }),
    defineTool({
      name: 'harness_change_new',
      description: 'Create a new change at the `analyzing` stage and return its id (e.g. "C-013"). Call this when the user describes a requirement and no change exists for it yet. The id is assigned for you — never invent one. The change starts at analyzing; it needs impact.md, a confirmed solution.md, and the user\'s approval before it can move to coding.',
      parameters: {
        title: { type: 'string', required: true, description: 'One-line title for the requirement, e.g. "Add order lookup by phone"' },
        user: { type: 'string', description: 'Who asked for it (recorded as the requester)' },
      },
      output: text(),
      async execute(args, exec) {
        return renderChangeNew(args, cwdOf(exec))
      },
    }),
    defineTool({
      name: 'harness_change_set',
      description: 'Move a change one stage forward or back, or record an approval. Stages: analyzing → coding → testing → reviewing → ci → verifying → done. Passing `user` records who approved a transition that needs sign-off (analyzing→coding, reviewing→ci, verifying→done). analyzing→coding also needs impact.md and a confirmed solution.md; reviewing→ci also needs a passing human-review.md; verifying→done also needs archive.md. Do not use this to skip stages or to mark a gate passed — gates are only ever set by harness_gate_run.',
      parameters: {
        change: { type: 'string', required: true, description: 'Change id, e.g. "C-013"' },
        status: { type: 'string', required: true, description: 'Target stage: analyzing|coding|testing|reviewing|ci|verifying|done' },
        user: { type: 'string', description: 'Who approved this transition (required for analyzing→coding, reviewing→ci, and verifying→done)' },
        note: { type: 'string', description: 'Optional approval note' },
      },
      output: text(),
      async execute(args, exec) {
        return renderChangeSet(args, cwdOf(exec))
      },
    }),
    defineTool({
      name: 'harness_gate_run',
      description: 'Run the deterministic quality gates in .harness/scripts/harness-gate.sh and report the verdict by exit code (0=PASS, 1=FAIL, 2=DEGRADED/tool missing, 3=usage error). Run all gates by default, or one via `gate`. NEVER claim a gate passed without calling this — the script exit code is the only verdict that counts. A DEGRADED result means a tool is missing: ask the user to sign off, do not treat it as a pass.',
      parameters: {
        gate: { type: 'string', description: 'One gate to run (check-style|static-analysis|coverage|arch-check|security-scan|review-check); default runs all six' },
        change: { type: 'string', description: 'Optional change id, written into the gate evidence directory' },
      },
      output: text(),
      async execute(args, exec) {
        return renderGateRun(args, cwdOf(exec))
      },
    }),
  ]
}
