#!/usr/bin/env node
// Build the generic MCP host standing instructions from the same RULES the DSH
// plugin injects, plus the notes Kettu / Cursor / Claude Code need.
//
//   node scripts/build-mcp-template.mjs            write templates/mcp/soul.md
//   node scripts/build-mcp-template.mjs --check    compare without writing (exit 1 when stale)
//   node scripts/build-mcp-template.mjs --stdout   print the generated text
//   node scripts/build-mcp-template.mjs --out FILE write somewhere else
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { RULES } from '../src/plugin/prompt.js'

const BOT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_OUT = join(BOT_ROOT, 'templates', 'mcp', 'soul.md')

const MCP_SECTION = `## MCP host specifics

- This Bot talks to the harness MCP server over stdio. Project-scoped tools need the absolute project path. Start the server with \`--project <path>\` or \`HARNESS_PROJECT\`, or pass \`project\` on each tool call. Never guess a folder such as the host install directory.
- \`harness_skill\` is the only tool that does not need a project.
- Tool names may carry the host's MCP prefix (\`mcp__harness__harness_status\` on Claude Code). Use the names the host actually exposes; the harness names above are the part after the prefix.
- Stage skills live in the project's \`.harness/skills/\`. Call \`harness_route\` to pick a name, then \`harness_skill\` to load it. If the skill is not in the project, \`harness_skill\` loads it from the bot's own pack.
- \`harness_apply\` writes \`.harness/\` from the bot pack. It does not run \`install-skill\` and does not register slash commands in the host.
- The three harness approval points still need the person: ask first, then pass \`user\` to \`harness_change_set\` for \`analyzing → coding\`, \`reviewing → ci\`, and \`verifying → done\`.
- Report once at the end of a stage: what changed, the gate evidence, and the new status. Do not narrate every step.`

export function soulText() {
  return `${RULES}\n\n${MCP_SECTION}\n`
}

function main() {
  const argv = process.argv.slice(2)
  const check = argv.includes('--check')
  const stdout = argv.includes('--stdout')
  const outFlag = argv.indexOf('--out')
  const out = outFlag >= 0 && argv[outFlag + 1] ? resolve(argv[outFlag + 1]) : DEFAULT_OUT

  const text = soulText()
  if (stdout) {
    process.stdout.write(text)
    return
  }
  if (check) {
    if (!existsSync(out)) {
      console.error(`build-mcp-template: missing ${out}. Run without --check to write it.`)
      process.exit(1)
    }
    if (readFileSync(out, 'utf8') !== text) {
      console.error(`build-mcp-template: ${out} is stale. Run without --check to regenerate it.`)
      process.exit(1)
    }
    console.log(`build-mcp-template: ${out} matches prompt.js`)
    return
  }
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, text)
  console.log(`build-mcp-template: wrote ${out} (${Buffer.byteLength(text, 'utf8')} bytes)`)
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main()
