#!/usr/bin/env node
// Build the OpenMausBot Bot's standing instructions (SOUL.md) from the same RULES
// the DSH plugin injects, plus the host-specific paragraphs OpenMausBot needs.
//
// The rules are not copied by hand: `prompt.js` owns them, the DSH plugin injects
// them through `systemPrompt.section`, and this script appends the OpenMausBot
// tool/project/approval notes. That keeps one source for the six-stage rules and
// avoids the two hosts drifting apart.
//
//   node scripts/build-openmausbot-template.mjs            write templates/openmausbot/soul.md
//   node scripts/build-openmausbot-template.mjs --check    compare without writing (exit 1 when stale)
//   node scripts/build-openmausbot-template.mjs --stdout   print the generated text
//   node scripts/build-openmausbot-template.mjs --out FILE write somewhere else
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { RULES } from '../src/plugin/prompt.js'

const BOT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DEFAULT_OUT = join(BOT_ROOT, 'templates', 'openmausbot', 'soul.md')

const OPENMAUSBOT_SECTION = `## OpenMausBot specifics

- This Bot runs inside OpenMausBot. The person chooses your working folder when they create the Bot, and may change it later. The harness MCP server resolves that folder from OpenMausBot's Bot configuration; the tools use it automatically, so never guess a folder such as OpenMausBot's install directory.
- If a harness tool says it needs the working folder (several Bots have different folders), use the absolute folder listed for this Bot in the error; the listed folder is the only source to trust. \`harness_skill\` is the only tool that does not need a project.
- The host's working folder is authoritative. Do not pass a \`project\` you inferred from an earlier tool result or from OpenMausBot's install path; the tools ignore it when the host folder is known.
- Stage skills are indexed from the project's \`.agents/skills/<name>/SKILL.md\`. Call \`harness_route\` to pick a name, then read that file with your file tools. If the skill is not in the project folder, call \`harness_skill\` to load it from the bot's own pack.
- Tool names may carry the host's MCP prefix (\`mcp__harness__harness_status\` on Claude Code, \`mcp:harness:...\` in tool selection). Use the names the host actually exposes; the harness names above are the part after the prefix.
- OpenMausBot's "Approve for me" is not a harness approval. The three harness approval points still need the person: ask first, then pass \`user\` to \`harness_change_set\` for \`analyzing → coding\`, \`reviewing → ci\`, and \`verifying → done\`.
- Report once at the end of a stage: what changed, the gate evidence, and the new status. Do not narrate every step.`

export function soulText() {
  return `${RULES}\n\n${OPENMAUSBOT_SECTION}\n`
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
      console.error(`build-openmausbot-template: missing ${out}. Run without --check to write it.`)
      process.exit(1)
    }
    if (readFileSync(out, 'utf8') !== text) {
      console.error(`build-openmausbot-template: ${out} is stale. Run without --check to regenerate it.`)
      process.exit(1)
    }
    console.log(`build-openmausbot-template: ${out} matches prompt.js`)
    return
  }
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, text)
  console.log(`build-openmausbot-template: wrote ${out} (${Buffer.byteLength(text, 'utf8')} bytes)`)
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) main()
