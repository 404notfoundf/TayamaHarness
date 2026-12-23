// Tests for the OpenMausBot skill installer. They use a throwaway project and a
// throwaway target so nothing under the repository or ~/.openmausbot is touched.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const SCRIPT = fileURLToPath(new URL('./install-openmausbot-skills.mjs', import.meta.url))
const MANIFEST = '.harness-openmausbot-skills.json'
// The rendered Go pack names its skills with the `golang` suffix, while the
// source folder is `go`; the installer uses the frontmatter name.
const GO_SKILL = 'coding-skill-golang'

function run(args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' })
}

function makeFixture() {
  const root = mkdtempSync(join(tmpdir(), 'harness-omb-skills-'))
  const project = join(root, 'proj')
  const target = join(root, 'skills')
  mkdirSync(project, { recursive: true })
  writeFileSync(join(project, 'go.mod'), 'module example.com/probe\n\ngo 1.22\n')
  return { root, project, target }
}

test('installs the stage core into .agents/skills with its own manifest', () => {
  const { root, project, target } = makeFixture()
  try {
    const result = run(['--project', project, '--lang', 'go', '--target', target])
    assert.equal(result.status, 0, result.stderr)
    assert.ok(existsSync(join(target, GO_SKILL, 'SKILL.md')))
    assert.ok(existsSync(join(target, 'harness-status', 'SKILL.md')))
    assert.ok(existsSync(join(target, MANIFEST)))
    const manifest = JSON.parse(readFileSync(join(target, MANIFEST), 'utf8'))
    assert.equal(manifest.coreOnly, true)
    assert.ok(Object.keys(manifest.skills).length >= 8)
    assert.ok(Object.keys(manifest.skills).length <= 12)
    // The installer never writes into the project's own files.
    assert.equal(readdirSync(project).filter((name) => name !== 'go.mod').length, 0)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('--check detects a local edit and --remove removes only what it installed', () => {
  const { root, project, target } = makeFixture()
  try {
    assert.equal(run(['--project', project, '--lang', 'go', '--target', target]).status, 0)
    assert.equal(run(['--project', project, '--lang', 'go', '--target', target, '--check']).status, 0)

    writeFileSync(join(target, GO_SKILL, 'SKILL.md'), '\nlocal edit\n', { flag: 'a' })
    const stale = run(['--project', project, '--lang', 'go', '--target', target, '--check'])
    assert.equal(stale.status, 1)
    assert.match(stale.stdout, /stale/)

    const removed = run(['--project', project, '--target', target, '--remove'])
    assert.equal(removed.status, 0)
    assert.equal(existsSync(join(target, MANIFEST)), false)
    assert.equal(existsSync(join(target, GO_SKILL)), false)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('a same-named folder outside the manifest is kept unless --force is given', () => {
  const { root, project, target } = makeFixture()
  try {
    const foreign = join(target, GO_SKILL)
    mkdirSync(foreign, { recursive: true })
    writeFileSync(join(foreign, 'SKILL.md'), `---\nname: ${GO_SKILL}\ndescription: mine\n---\n`)
    const first = run(['--project', project, '--lang', 'go', '--target', target])
    assert.equal(first.status, 0)
    assert.match(first.stdout, /冲突/)
    assert.match(readFileSync(join(foreign, 'SKILL.md'), 'utf8'), /mine/)

    const forced = run(['--project', project, '--lang', 'go', '--target', target, '--force'])
    assert.equal(forced.status, 0)
    assert.match(readFileSync(join(foreign, 'SKILL.md'), 'utf8'), new RegExp(GO_SKILL))
    assert.doesNotMatch(readFileSync(join(foreign, 'SKILL.md'), 'utf8'), /mine/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
