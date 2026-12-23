// Unit tests for the write-side harness logic (write-ops.js). Like the read-side
// tests, these run outside DSH and touch only throwaway temp directories.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { applyProject, createChange, setChangeStatus, runGate, nextStage, verdictFor, renderTemplate } from './write-ops.js'

function makeProject({ files = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'harness-bot-write-'))
  for (const [name, content] of Object.entries(files)) {
    const file = join(root, name)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, content)
  }
  return root
}

test('nextStage walks the six stages and stops at done', () => {
  assert.equal(nextStage('analyzing'), 'coding')
  assert.equal(nextStage('ci'), 'verifying')
  assert.equal(nextStage('done'), undefined)
  assert.equal(nextStage('draft'), undefined)
})

test('verdictFor maps the documented gate exit codes', () => {
  assert.equal(verdictFor(0), 'PASS')
  assert.equal(verdictFor(1), 'FAIL')
  assert.equal(verdictFor(2), 'DEGRADED')
  assert.equal(verdictFor(3), 'USAGE')
  assert.equal(verdictFor(-1), 'ERROR')
})

test('renderTemplate fills known placeholders and leaves unknown ones visible', () => {
  const out = renderTemplate('# {{PROJECT_NAME}} on {{FRAMEWORK_VER}} / {{MISSING}}', {
    PROJECT_NAME: 'demo', FRAMEWORK_VER: 'Spring Boot 3.x',
  })
  assert.match(out, /# demo on Spring Boot 3\.x \/ \{\{MISSING\}\}/)
})

test('renderTemplate expands <br> and treats （空） as empty', () => {
  assert.equal(renderTemplate('A{{TOOLS}}B', { TOOLS: 'lint<br>vet' }), 'Alint\nvetB')
  assert.equal(renderTemplate('{{EMPTY}}', { EMPTY: '（空）' }), '')
})

test('applyProject scaffolds .harness with owner, rules, skills and gate script', () => {
  const root = makeProject({ files: { 'pom.xml': '<dependency>spring-boot-starter-web</dependency>' } })
  const result = applyProject(root)
  assert.equal(result.ok, true)
  assert.match(result.project, /java \/ spring-boot/)

  const harness = join(root, '.harness')
  assert.ok(existsSync(join(harness, 'owner.md')))
  assert.ok(existsSync(join(harness, 'scripts', 'harness-gate.sh')))
  assert.ok(existsSync(join(harness, 'changes', '_TEMPLATE', 'change.md')))
  // Rules are flattened like apply-harness; skills stay under the language folder.
  assert.ok(existsSync(join(harness, 'rules', '开发流程规范.md')), 'common rules should be scaffolded')
  assert.ok(existsSync(join(harness, 'skills', 'java')), 'java skills should be scaffolded')
  assert.ok(existsSync(join(harness, 'hooks')), 'hooks should be scaffolded')
  assert.ok(existsSync(join(harness, 'skills', 'common', 'impact-analysis', 'SKILL.md')))
  assert.ok(existsSync(join(harness, 'skills', 'common', 'tech-design', 'SKILL.md')))
  assert.ok(existsSync(join(harness, 'skills', 'common', 'human-review-guide', 'SKILL.md')))
  assert.ok(existsSync(join(harness, 'skills', 'common', 'rabbitmq-toolkit', 'SKILL.md')))
  assert.ok(existsSync(join(harness, 'skills', 'common', 'grpc-toolkit', 'SKILL.md')))
  assert.ok(existsSync(join(harness, 'skills', 'java', 'jpa-toolkit', 'SKILL.md')))
  // Owner agent is rendered with the project language values, not left with {{...}}.
  const owner = readFileSync(join(harness, 'owner.md'), 'utf8')
  assert.doesNotMatch(owner, /\{\{PROJECT_NAME\}\}/)
  const bootstrap = readFileSync(join(harness, 'scripts', 'bootstrap-tools.sh'), 'utf8')
  assert.doesNotMatch(bootstrap, /\{\{DEP_RUNNERS\}\}/)
  assert.match(bootstrap, /RUNNERS=\(mvn\)/)
  const coverage = readFileSync(join(harness, 'scripts', 'coverage.sh'), 'utf8')
  assert.doesNotMatch(coverage, /\{\{COV_CMD\}\}/)
  assert.ok(existsSync(join(harness, '.apply-params.json')))
  assert.ok(existsSync(join(harness, 'gate-config.json')))
})

test('applyProject renders Go gate scripts instead of leaving placeholders', () => {
  const root = makeProject({ files: { 'go.mod': 'module example.com/x' } })
  const result = applyProject(root)
  assert.equal(result.ok, true)
  const bootstrap = readFileSync(join(root, '.harness', 'scripts', 'bootstrap-tools.sh'), 'utf8')
  assert.doesNotMatch(bootstrap, /\{\{DEP_RUNNERS\}\}/)
  assert.match(bootstrap, /RUNNERS=\(go\)/)
  const coverage = readFileSync(join(root, '.harness', 'scripts', 'coverage.sh'), 'utf8')
  assert.doesNotMatch(coverage, /\{\{COV_CMD\}\}/)
  assert.ok(existsSync(join(root, '.harness', 'skills', 'common', 'rabbitmq-toolkit', 'SKILL.md')))
  assert.ok(existsSync(join(root, '.harness', 'skills', 'common', 'grpc-toolkit', 'SKILL.md')))
  assert.equal(existsSync(join(root, '.harness', 'skills', 'java', 'jpa-toolkit', 'SKILL.md')), false)
})

test('applyProject is idempotent: re-run keeps existing files unless overwrite', () => {
  const root = makeProject({ files: { 'go.mod': 'module example.com/x' } })
  const first = applyProject(root)
  assert.equal(first.ok, true)
  const owner = join(root, '.harness', 'owner.md')
  writeFileSync(owner, 'SENTINEL')
  const second = applyProject(root)
  assert.equal(second.filesSkipped > 0 || second.filesWritten === 0, true)
  assert.equal(readFileSync(owner, 'utf8'), 'SENTINEL', 'existing owner.md must be kept on re-run')
})

test('applyProject refuses when it cannot detect a language and none is given', () => {
  const root = makeProject()
  const result = applyProject(root)
  assert.equal(result.ok, false)
  assert.match(result.reason, /detect/)
})

test('createChange mints a non-colliding id and starts at analyzing', () => {
  const root = makeProject({ files: { 'go.mod': 'module x' } })
  applyProject(root)
  // createChange takes the PROJECT ROOT and resolves .harness/changes itself.
  const a = createChange(root, { title: 'Add order lookup' })
  assert.equal(a.id, 'C-001')
  assert.equal(a.status, 'analyzing')
  // Seeded an existing change: the next id must not collide.
  mkdirSync(join(root, '.harness', 'changes', 'C-011'), { recursive: true })
  writeFileSync(join(root, '.harness', 'changes', 'C-011', 'change.md'), '---\nid: C-011\nstatus: done\n---\n# C-011\n')
  const b = createChange(root, { title: 'Another' })
  assert.equal(b.id, 'C-012')
  const raw = readFileSync(join(root, '.harness', 'changes', b.id, 'change.md'), 'utf8')
  assert.match(raw, /status: analyzing/)
  assert.match(raw, /id: C-012/)
  assert.match(raw, /# C-012 Another/)
})

test('applyProject refuses php', () => {
  const root = makeProject()
  const result = applyProject(root, { language: 'php' })
  assert.equal(result.ok, false)
  assert.match(result.reason, /java\|python\|go\|rust\|frontend/)
})

test('applyProject language override wins over a mismatched detection', () => {
  const root = makeProject({ files: { 'package.json': '{"name":"workspace"}' } })
  const result = applyProject(root, { language: 'java' })
  assert.equal(result.ok, true)
  assert.match(result.project, /java \/ unknown/)
  assert.ok(existsSync(join(root, '.harness', 'skills', 'java')))
})

function seedCodingReady(root, changeId = 'C-001') {
  const changeDir = join(root, '.harness', 'changes', changeId)
  mkdirSync(changeDir, { recursive: true })
  writeFileSync(join(changeDir, 'change.md'), `---\nid: ${changeId}\nstatus: analyzing\niteration: health\n---\n# ${changeId}\n`)
  writeFileSync(join(changeDir, 'impact.md'), '# impact\n')
  mkdirSync(join(root, '.harness', 'iterations', 'health'), { recursive: true })
  writeFileSync(join(root, '.harness', 'iterations', 'health', 'solution.md'), '---\nstatus: confirmed\n---\n# solution\n')
}

test('setChangeStatus moves one stage at a time and rejects skips', () => {
  const root = makeProject()
  seedCodingReady(root)
  const file = join(root, '.harness', 'changes', 'C-001', 'change.md')

  // Skip is refused. (setChangeStatus also takes the project root.)
  const skip = setChangeStatus(root, 'C-001', 'testing')
  assert.equal(skip.ok, false)
  assert.match(skip.reason, /one stage at a time/)

  // analyzing -> coding needs an approval; without a user it is refused.
  const noApproval = setChangeStatus(root, 'C-001', 'coding')
  assert.equal(noApproval.ok, false)
  assert.match(noApproval.reason, /approval/)

  // With a user it is recorded and the file updated.
  const ok = setChangeStatus(root, 'C-001', 'coding', { user: 'alice' })
  assert.equal(ok.ok, true)
  assert.equal(ok.approvedBy, 'alice')
  const raw = readFileSync(file, 'utf8')
  assert.match(raw, /status: coding/)
  assert.match(raw, /approved_by: alice/)

  // Bouncing back is allowed (review -> coding) without an approval.
  writeFileSync(file, '---\nid: C-001\nstatus: reviewing\n---\n# C-001\n')
  const back = setChangeStatus(root, 'C-001', 'coding')
  assert.equal(back.ok, true)
  assert.equal(back.to, 'coding')
})

test('analyzing to coding refuses missing impact.md or an unconfirmed solution', () => {
  const root = makeProject()
  mkdirSync(join(root, '.harness', 'changes', 'C-001'), { recursive: true })
  writeFileSync(join(root, '.harness', 'changes', 'C-001', 'change.md'), '---\nid: C-001\nstatus: analyzing\niteration: health\n---\n# C-001\n')
  const missingImpact = setChangeStatus(root, 'C-001', 'coding', { user: 'alice' })
  assert.equal(missingImpact.ok, false)
  assert.match(missingImpact.reason, /impact\.md/)

  writeFileSync(join(root, '.harness', 'changes', 'C-001', 'impact.md'), '# impact\n')
  mkdirSync(join(root, '.harness', 'iterations', 'health'), { recursive: true })
  writeFileSync(join(root, '.harness', 'iterations', 'health', 'solution.md'), '---\nstatus: draft\n---\n# solution\n')
  const draft = setChangeStatus(root, 'C-001', 'coding', { user: 'alice' })
  assert.equal(draft.ok, false)
  assert.match(draft.reason, /not confirmed/)
})

test('reviewing to ci needs a passing human-review.md and an approval', () => {
  const root = makeProject()
  const file = join(root, '.harness', 'changes', 'C-001', 'change.md')
  mkdirSync(join(root, '.harness', 'changes', 'C-001'), { recursive: true })
  writeFileSync(file, '---\nid: C-001\nstatus: reviewing\n---\n# C-001\n')

  const noApproval = setChangeStatus(root, 'C-001', 'ci')
  assert.equal(noApproval.ok, false)
  assert.match(noApproval.reason, /approval/)

  const missing = setChangeStatus(root, 'C-001', 'ci', { user: 'alice' })
  assert.equal(missing.ok, false)
  assert.match(missing.reason, /human-review\.md/)

  writeFileSync(join(root, '.harness', 'changes', 'C-001', 'human-review.md'), '# 人工审查\n\n## 结论\n- 人的判定: 待人填写\n- 映射: 🔴 0 / 🟡 1 / 🔵 0\n')
  const pending = setChangeStatus(root, 'C-001', 'ci', { user: 'alice' })
  assert.equal(pending.ok, false)
  assert.match(pending.reason, /not a pass/)

  writeFileSync(join(root, '.harness', 'changes', 'C-001', 'human-review.md'), '# 人工审查\n\n## 结论\n- 人的判定: 放行\n- 映射: 🔴 0 / 🟡 1 / 🔵 0\n')
  const ok = setChangeStatus(root, 'C-001', 'ci', { user: 'alice' })
  assert.equal(ok.ok, true)
  assert.equal(ok.to, 'ci')
})

test('verifying to done needs archive.md and an approval', () => {
  const root = makeProject()
  const file = join(root, '.harness', 'changes', 'C-001', 'change.md')
  mkdirSync(join(root, '.harness', 'changes', 'C-001'), { recursive: true })
  writeFileSync(file, '---\nid: C-001\nstatus: verifying\n---\n# C-001\n')

  const missing = setChangeStatus(root, 'C-001', 'done', { user: 'alice' })
  assert.equal(missing.ok, false)
  assert.match(missing.reason, /archive\.md/)

  writeFileSync(join(root, '.harness', 'changes', 'C-001', 'archive.md'), '# archive\n')
  const ok = setChangeStatus(root, 'C-001', 'done', { user: 'alice' })
  assert.equal(ok.ok, true)
  assert.equal(ok.to, 'done')
})

test('runGate reports USAGE for an unknown gate and ERROR when no script', () => {
  const bare = makeProject()
  assert.equal(runGate(bare, { gate: 'check-style' }).verdict, 'ERROR')

  const root = makeProject()
  mkdirSync(join(root, '.harness', 'scripts'), { recursive: true })
  writeFileSync(join(root, '.harness', 'scripts', 'harness-gate.sh'), '#!/usr/bin/env bash\nexit 0\n')
  const unknown = runGate(root, { gate: 'no-such-gate' })
  assert.equal(unknown.verdict, 'USAGE')
})

test('runGate judges by exit code, including DEGRADED for exit 2', () => {
  const root = makeProject()
  const harness = join(root, '.harness')
  const scripts = join(harness, 'scripts')
  mkdirSync(scripts, { recursive: true })
  // A fake harness-gate.sh that fails on the second call, so the worst-of verdict
  // is FAIL even though the first gate passed.
  const script = [
    '#!/usr/bin/env bash',
    'gate="$1"',
    'if [ "$gate" = "coverage" ]; then exit 1; fi',
    'if [ "$gate" = "arch-check" ]; then exit 2; fi',
    'exit 0',
  ].join('\n')
  writeFileSync(join(scripts, 'harness-gate.sh'), script)

  const pass = runGate(root, { gate: 'check-style' })
  assert.equal(pass.verdict, 'PASS')
  assert.equal(pass.ok, true)

  const fail = runGate(root, { gate: 'coverage' })
  assert.equal(fail.verdict, 'FAIL')
  assert.equal(fail.ok, false)

  const degraded = runGate(root, { gate: 'arch-check' })
  assert.equal(degraded.verdict, 'DEGRADED')

  // Multiple gates: the worst wins (PASS + FAIL => FAIL).
  const multi = runGate(root, { gate: 'check-style,coverage' })
  assert.equal(multi.verdict, 'FAIL')
  assert.equal(multi.gates.length, 2)
})
