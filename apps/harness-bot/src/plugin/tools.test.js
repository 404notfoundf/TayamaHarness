// Unit tests for the harness logic. These run outside DSH (`npm test`) against
// harness.js, which has no DSH dependency. The tool wrappers in tools.js are a
// thin defineTool layer over these render* functions, so covering them here covers
// the tool behaviour too — without needing @deepseek-ai/dsh-tools to resolve.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  normalizeStatus,
  parseFrontmatter,
  findHarnessRoot,
  sessionCwdOf,
  listChanges,
  readChange,
  detectProject,
  inferStage,
  routeSkills,
  skillsOf,
  renderStatus,
  renderRoute,
  renderSkill,
  STAGE_RUN_MODE,
  handoffHint,
} from './harness.js'

// A throwaway project tree per test, so nothing touches the real workspace.
function makeProject({ files = {}, changes = [] } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'harness-bot-test-'))
  mkdirSync(join(root, '.harness'), { recursive: true })
  for (const [name, content] of Object.entries(files)) {
    const file = join(root, name)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, content)
  }
  for (const change of changes) {
    const dir = join(root, '.harness', 'changes', change.id)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'change.md'), change.raw)
  }
  return root
}

test('normalizeStatus accepts the eight pipeline stages and rejects others', () => {
  for (const status of ['draft', 'analyzing', 'coding', 'testing', 'reviewing', 'ci', 'verifying', 'done']) {
    assert.equal(normalizeStatus(status), status)
  }
  assert.equal(normalizeStatus('Coding'), 'coding')
  assert.equal(normalizeStatus('done    # 2026-10-13 部署验证通过'), 'done')
  assert.equal(normalizeStatus('verifying # 待最终确认'), 'verifying')
  assert.equal(normalizeStatus('"done" # quoted note'), 'done')
  assert.equal(normalizeStatus('bogus'), undefined)
  assert.equal(normalizeStatus(undefined), undefined)
})

test('parseFrontmatter splits status/title from the body', () => {
  const { data, body } = parseFrontmatter('---\nid: C-012\nstatus: coding\n---\n# C-012 Add order lookup\nBody here.')
  assert.equal(data.id, 'C-012')
  assert.equal(data.status, 'coding')
  assert.match(body, /# C-012 Add order lookup/)
})

test('parseFrontmatter returns the whole text as body when there is no frontmatter', () => {
  const { data, body } = parseFrontmatter('plain text, no fences')
  assert.deepEqual(data, {})
  assert.equal(body, 'plain text, no fences')
})

test('findHarnessRoot walks up to the folder holding .harness', () => {
  const root = makeProject()
  const nested = join(root, 'a', 'b')
  mkdirSync(nested, { recursive: true })
  assert.equal(findHarnessRoot(nested), root)
  assert.equal(findHarnessRoot(root), root)
  const bare = mkdtempSync(join(tmpdir(), 'harness-bot-bare-'))
  assert.equal(findHarnessRoot(bare), undefined)
})

test('sessionCwdOf uses the Session header, not the process cwd', () => {
  const root = makeProject()
  const exec = { agent: { session: { header: { cwd: root } } } }
  assert.equal(sessionCwdOf(exec), root)
  // A missing Session or header keeps the caller-provided fallback.
  assert.equal(sessionCwdOf(undefined, undefined, root), root)
  assert.equal(sessionCwdOf({ agent: { session: { header: {} } } }, undefined, root), root)
})

test('sessionCwdOf lets the workingDirectory service override the header', () => {
  const headerDir = makeProject()
  const movedDir = makeProject()
  const session = { header: { cwd: headerDir } }
  const service = { get: value => { assert.equal(value, session); return movedDir } }
  assert.equal(sessionCwdOf({ agent: { session } }, service), movedDir)
})

test('sessionCwdOf keeps the header when the service cannot resolve it', () => {
  const root = makeProject()
  const session = { header: { cwd: root } }
  const service = { get: () => { throw new Error('directory disappeared') } }
  assert.equal(sessionCwdOf({ agent: { session } }, service), root)
})

test('listChanges and readChange read the change state machine from disk', () => {
  const root = makeProject({
    changes: [
      { id: 'C-011', raw: '---\nid: C-011\nstatus: done\ntitle: Earlier change\n---\n# C-011 Earlier change\n' },
      { id: 'C-012', raw: '---\nid: C-012\nstatus: coding\napproved_by: alice\n---\n# C-012 Add order lookup\n' },
    ],
  })
  const changes = listChanges(root)
  assert.equal(changes.length, 2)
  assert.equal(changes[0].id, 'C-011')
  assert.equal(changes[0].status, 'done')
  assert.equal(changes[1].status, 'coding')
  // _TEMPLATE and dot dirs are skipped.
  mkdirSync(join(root, '.harness', 'changes', '_TEMPLATE'), { recursive: true })
  assert.equal(listChanges(root).length, 2)

  const change = readChange(root, 'C-012')
  assert.equal(change.status, 'coding')
  assert.equal(change.approvedBy, 'alice')
  assert.equal(readChange(root, 'C-999'), undefined)
})

test('detectProject reads language/framework/buildTool from the manifest', () => {
  const spring = makeProject({ files: { 'pom.xml': '<dependency>spring-boot-starter-web</dependency>' } })
  assert.deepEqual(detectProject(spring), { language: 'java', framework: 'spring-boot', buildTool: 'maven' })
  const fastapi = makeProject({ files: { 'pyproject.toml': '[project]\ndependencies = ["fastapi"]' } })
  assert.deepEqual(detectProject(fastapi), { language: 'python', framework: 'fastapi', buildTool: 'pip' })
  const fastapiReq = makeProject({ files: { 'requirements.txt': 'fastapi==0.115.0\n' } })
  assert.deepEqual(detectProject(fastapiReq), { language: 'python', framework: 'fastapi', buildTool: 'pip' })
  const plain = makeProject({ files: { 'go.mod': 'module example.com/x' } })
  assert.deepEqual(detectProject(plain), { language: 'go', framework: 'unknown', buildTool: 'go' })
  const gin = makeProject({ files: { 'go.mod': 'module example.com/x\nrequire github.com/gin-gonic/gin v1.10.0\n' } })
  assert.deepEqual(detectProject(gin), { language: 'go', framework: 'gin', buildTool: 'go' })
  const axum = makeProject({ files: { 'Cargo.toml': '[dependencies]\naxum = "0.7"\n' } })
  assert.deepEqual(detectProject(axum), { language: 'rust', framework: 'axum', buildTool: 'cargo' })
  const next = makeProject({ files: { 'package.json': '{"dependencies":{"next":"14.0.0"}}' } })
  assert.deepEqual(detectProject(next), { language: 'frontend', framework: 'next', buildTool: 'npm' })
  const fastapiUv = makeProject({ files: { 'pyproject.toml': '[project]\ndependencies = ["fastapi"]', 'uv.lock': '' } })
  assert.deepEqual(detectProject(fastapiUv), { language: 'python', framework: 'fastapi', buildTool: 'uv' })
  const fastapiPoetry = makeProject({ files: { 'pyproject.toml': '[project]\ndependencies = ["fastapi"]', 'poetry.lock': '' } })
  assert.deepEqual(detectProject(fastapiPoetry), { language: 'python', framework: 'fastapi', buildTool: 'poetry' })
  const djangoManage = makeProject({ files: { 'manage.py': '#!/usr/bin/env python\nprint(1)\n' } })
  assert.deepEqual(detectProject(djangoManage), { language: 'python', framework: 'django', buildTool: 'pip' })
  const mixed = makeProject({
    files: {
      'package.json': '{"name":"workspace"}',
      'server/pom.xml': '<project><artifactId>spring-boot-starter-web</artifactId></project>',
      'web/package.json': '{"dependencies":{"vue":"3.5.0"}}',
      'web/vite.config.ts': 'import { defineConfig } from "vite"\nexport default defineConfig({})\n',
    },
  })
  assert.equal(detectProject(mixed), undefined)
  const nestedJava = makeProject({
    files: {
      'package.json': '{"name":"workspace"}',
      'server/pom.xml': '<project><artifactId>spring-boot-starter-web</artifactId></project>',
    },
  })
  assert.deepEqual(detectProject(nestedJava), { language: 'java', framework: 'spring-boot', buildTool: 'maven' })
  const none = makeProject()
  assert.equal(detectProject(none), undefined)
})

test('inferStage maps a user message to a pipeline stage', () => {
  assert.equal(inferStage('给订单服务加一个按手机号查询的接口'), 'coding')
  assert.equal(inferStage('先澄清一下需求和验收标准'), 'analyzing')
  assert.equal(inferStage('先扫一下影响面'), 'impact')
  assert.equal(inferStage('写一份技术方案施工图'), 'design')
  assert.equal(inferStage('补一下单元测试覆盖率'), 'testing')
  assert.equal(inferStage('做一次专家评审'), 'reviewing')
  assert.equal(inferStage('做一次意图级人工审查'), 'human-review')
  assert.equal(inferStage('跑一遍门禁和静态分析'), 'ci')
  assert.equal(inferStage('部署上线前做冒烟验证'), 'verifying')
  assert.equal(inferStage('准备发布'), 'general')
  assert.equal(inferStage('做个复盘'), 'general')
  assert.equal(inferStage('升级技能'), 'general')
  assert.equal(inferStage('帮我看看这个'), 'status')
})

test('skillsOf filters the registry to skill entries', () => {
  const registry = { skills: [{ kind: 'skill', name: 'a' }, { kind: 'rule', name: 'b' }] }
  assert.deepEqual(skillsOf(registry).map(s => s.name), ['a'])
  assert.deepEqual(skillsOf(null), [])
})

test('routeSkills prefers language-matched skills and caps at three', () => {
  const fingerprint = { language: 'java', framework: 'spring-boot', buildTool: 'maven' }
  const result = routeSkills('加个接口', fingerprint, 'coding')
  assert.equal(result.stage, 'coding')
  assert.ok(result.skills.length > 0)
  assert.ok(result.skills.length <= 3)
})

test('routeSkills sends unmatched and release queries away from coding', () => {
  const fingerprint = { language: 'go', framework: 'gin', buildTool: 'go' }
  const status = routeSkills('帮我看看这个', fingerprint)
  assert.equal(status.stage, 'status')
  assert.ok(status.skills.some(skill => skill.name === 'harness-status'))

  const ship = routeSkills('准备发布', fingerprint)
  assert.equal(ship.stage, 'general')
  assert.ok(ship.skills.some(skill => skill.name === 'harness-ship'))
})

test('renderStatus reports a project with no .harness', () => {
  const bare = mkdtempSync(join(tmpdir(), 'harness-bot-bare-'))
  assert.match(renderStatus({}, bare), /No `\.harness\/`/)
})

test('renderStatus lists changes, detects the project, and shows one change', () => {
  const root = makeProject({
    files: { 'pom.xml': '<dependency>spring-boot-starter-web</dependency>' },
    changes: [{ id: 'C-012', raw: '---\nid: C-012\nstatus: coding\ntitle: Add order lookup\n---\n# C-012 Add order lookup\n' }],
  })
  const list = renderStatus({}, root)
  assert.match(list, /java \/ spring-boot/)
  assert.match(list, /C-012 \[coding\]/)

  const detail = renderStatus({ change: 'C-012' }, root)
  assert.match(detail, /Change C-012/)
  assert.match(detail, /status: coding/)
  assert.match(detail, /Next stage: testing/)

  assert.match(renderStatus({ change: 'C-999' }, root), /No change "C-999"/)
})

test('renderStatus reports an applied harness with no changes yet', () => {
  const root = makeProject()
  assert.match(renderStatus({}, root), /no change has been created yet/)
})

test('renderRoute rejects an empty query and returns a stage for a real one', () => {
  assert.match(renderRoute({ query: '   ' }), /Tell me what you want to do/)
  // A real query against the built registry returns a stage line.
  const text = renderRoute({ query: '给 Spring Boot 项目加订单查询接口', stage: 'coding' })
  assert.match(text, /Stage: coding/)
})

test('renderRoute detects the project from the Session cwd', () => {
  const root = makeProject({
    files: { 'pom.xml': '<dependency>spring-boot-starter-web</dependency>' },
  })
  const text = renderRoute({ query: '加订单查询接口', stage: 'coding' }, root)
  assert.match(text, /Stage: coding · java \/ spring-boot/)
})

test('renderSkill rejects a missing name and lists skills for an unknown one', () => {
  assert.match(renderSkill({}), /Give the skill name/)
  const text = renderSkill({ name: 'no-such-skill-xyz' })
  assert.match(text, /No skill "no-such-skill-xyz"/)
})

test('STAGE_RUN_MODE tells the model to finish the stage in one run', () => {
  assert.match(STAGE_RUN_MODE, /finish this stage in one run/)
  assert.match(STAGE_RUN_MODE, /[Dd]o not pause/)
  assert.match(STAGE_RUN_MODE, /approval points/)
})

test('renderSkill prefixes stage skills with the run mode, not toolkit skills', () => {
  assert.match(renderSkill({ name: 'coding-skill-java' }), /finish this stage in one run/)
  assert.doesNotMatch(renderSkill({ name: 'redis-cache-wrapper' }), /finish this stage in one run/)
})

test('handoffHint keeps the run going except at the two approval points', () => {
  assert.match(handoffHint('coding'), /Continue into coding/)
  assert.match(handoffHint('ci'), /Continue into ci/)
  assert.match(handoffHint('analyzing'), /impact-analysis/)
  assert.match(handoffHint('reviewing'), /human-review-guide/)
  assert.match(handoffHint('verifying'), /confirmation/)
  assert.match(handoffHint('done'), /archive\.md/)
})
