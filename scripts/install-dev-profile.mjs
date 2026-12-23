// Install the harness-bot dev profile into $DSH_HOME/profiles/dev.
//
// DSH resolves a profile strictly as <home>/profiles/<name> (see
// dsh-app-boot's resolveProfileDir), and link: deps must be absolute because
// the profile lives outside this repo. So this script takes the template in
// .dev-profile/profile.package.json, rewrites the __*_PATH__ placeholders to
// absolute paths, writes it to the real profile dir, and runs pnpm install so
// the two plugins (ds-bot host, harness-bot) are symlinked into the profile.
//
//   node scripts/install-dev-profile.mjs           install / refresh the profile
//   node scripts/install-dev-profile.mjs --check   verify the symlinks resolve
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(fileURLToPath(import.meta.url), '..', '..')

// The profile manifest template. Kept inline rather than reading a file so the
// script is self-contained and committable; .dev-profile/ is gitignored.
// __DS_BOT_PATH__ / __HARNESS_BOT_PATH__ are rewritten to absolute paths below.
const template = `{
  "name": "harness-dev-profile",
  "version": "0.0.0",
  "private": true,
  "description": "Tayama Harness dev profile: DSH web + DS Bot (host) + harness-bot. Both plugins are link:ed to local checkouts so source edits apply on DSH restart.",
  "type": "module",
  "dependencies": {
    "ds-bot": "link:__DS_BOT_PATH__",
    "harness-bot": "link:__HARNESS_BOT_PATH__"
  },
  "dsh": {
    "profile": {
      "bundles": [
        "@deepseek-ai/dsh-base",
        "@deepseek-ai/dsh-web-app",
        "ds-bot",
        "harness-bot"
      ]
    }
  }
}
`

// Where DSH looks for profiles. Honor DSH_HOME so a custom home works the same
// way the launcher does; default is ~/.dsh.
const dshHome = process.env.DSH_HOME ?? join(homedir(), '.dsh')
const profileDir = join(dshHome, 'profiles', 'dev')

const dsBotPath = process.env.DS_BOT_PATH
  ?? join(repoRoot, '.dev-deps', 'DS-Bot', 'ds-bot')
const harnessBotPath = process.env.HARNESS_BOT_PATH ?? join(repoRoot, 'apps', 'harness-bot')

if (!existsSync(dsBotPath)) {
  console.error(
    `ds-bot not found at ${dsBotPath}. Run \`npm run start:bot\` to clone it, ` +
    'or set DS_BOT_PATH to an existing ds-bot checkout.',
  )
  process.exit(1)
}
if (!existsSync(harnessBotPath)) {
  console.error(`harness-bot not found at ${harnessBotPath}.`)
  process.exit(1)
}

const manifest = (template
  .replace('__DS_BOT_PATH__', dsBotPath)
  .replace('__HARNESS_BOT_PATH__', harnessBotPath)
  // Windows backslashes are illegal JSON escapes (`\c`); forward slashes work
  // for both pnpm's link: spec and Node on Windows.
  .replace(/\\/g, '/'))

// The profile patch layer. It defaults new Bots to `workspace-write` so a Bot can
// edit change.md and run harness-gate.sh inside its working folder — the six-stage
// pipeline needs that. The presets are restated because a config override replaces
// the whole entry config (ds-bot README: "A config override replaces the whole
// entry config"). `approval: ask` keeps the wider operations behind a prompt, which
// is where the harness approval points surface.
const patchYml = `# Tayama Harness bot dev profile patch layer, applied after every bundle layer.
# Default new Bots to workspace-write so the pipeline can edit change.md
# and run harness-gate.sh inside the working folder. The presets are restated
# because a config override replaces the whole entry config.
- id: permission
  config:
    presets:
      read-only:
        sandbox: read-only
        approval: ask
      workspace-write:
        sandbox: workspace-write
        approval: ask
      danger-full-access:
        sandbox: danger-full-access
        approval: never
    defaultPreset: workspace-write
`

if (process.argv.includes('--check')) {
  const nm = join(profileDir, 'node_modules')
  const dsBotLink = join(nm, 'ds-bot')
  const harnessBotLink = join(nm, 'harness-bot')
  const patchPath = join(profileDir, 'cordis.patch.yml')
  const patch = existsSync(patchPath) ? readFileSync(patchPath, 'utf8') : ''
  const defaultWrite = /defaultPreset:\s*workspace-write/.test(patch)
  const ok = existsSync(dsBotLink) && existsSync(harnessBotLink)
    && existsSync(join(harnessBotLink, 'plugin.js'))
    && existsSync(join(dsBotLink, 'plugin.js'))
    && defaultWrite
  console.log(`profile: ${profileDir}`)
  console.log(`ds-bot link resolves: ${existsSync(dsBotLink)}`)
  console.log(`harness-bot link resolves: ${existsSync(harnessBotLink)}`)
  console.log(`harness-bot/plugin.js readable: ${existsSync(join(harnessBotLink, 'plugin.js'))}`)
  console.log(`permission defaultPreset workspace-write: ${defaultWrite}`)
  console.log(ok ? 'OK' : 'NOT READY — run without --check to install')
  process.exit(ok ? 0 : 1)
}

mkdirSync(profileDir, { recursive: true })
writeFileSync(join(profileDir, 'package.json'), manifest)
console.log(`wrote ${join(profileDir, 'package.json')}`)
writeFileSync(join(profileDir, 'cordis.patch.yml'), patchYml)
console.log(`wrote ${join(profileDir, 'cordis.patch.yml')}`)

console.log('running pnpm install in the profile…')
const result = spawnSync('pnpm', ['install'], { cwd: profileDir, stdio: 'inherit', shell: true })
process.exit(result.status ?? 1)
