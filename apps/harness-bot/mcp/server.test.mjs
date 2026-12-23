// Integration tests for the OpenMausBot MCP entry. They spawn the real server over
// stdio, exactly as OpenMausBot does, and drive the shared harness logic through
// `initialize` / `tools/list` / `tools/call`. No OpenMausBot install is needed.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const SERVER = fileURLToPath(new URL('./server.mjs', import.meta.url))

// Tests must never read the developer's real ~/.openmausbot/bots.json: one Bot
// there would make every project optional and could point a write at a real
// project. Each server gets this empty data dir unless a test overrides it.
const EMPTY_OMB_DATA = mkdtempSync(join(tmpdir(), 'harness-omb-empty-'))
writeFileSync(join(EMPTY_OMB_DATA, 'bots.json'), '[]')
process.on('exit', () => {
  try { rmSync(EMPTY_OMB_DATA, { recursive: true, force: true }) } catch { /* best effort */ }
})

function startServer(env = {}) {
  const child = spawn(process.execPath, [SERVER], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, OMB_DATA_DIR: EMPTY_OMB_DATA, ...env },
  })
  const pending = new Map()
  let nextId = 1
  let closed = false

  createInterface({ input: child.stdout }).on('line', (line) => {
    if (!line.trim()) return
    let message
    try {
      message = JSON.parse(line)
    } catch {
      return
    }
    const entry = pending.get(message.id)
    if (!entry) return
    pending.delete(message.id)
    entry.resolve(message)
  })

  child.once('close', () => {
    closed = true
    for (const entry of pending.values()) entry.reject(new Error('MCP server exited'))
    pending.clear()
  })
  child.stderr.resume()

  return {
    notify(method, params) {
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`)
    },
    request(method, params, timeout = 20_000) {
      if (closed) return Promise.reject(new Error('MCP server is closed'))
      const id = nextId++
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          reject(new Error(`MCP request timed out: ${method}`))
        }, timeout)
        pending.set(id, {
          resolve: (message) => {
            clearTimeout(timer)
            resolve(message)
          },
          reject: (error) => {
            clearTimeout(timer)
            reject(error)
          },
        })
        child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`)
      })
    },
    async tool(name, args) {
      const response = await this.request('tools/call', { name, arguments: args })
      assert.ok(response.result, `tools/call ${name} returned an error: ${JSON.stringify(response.error)}`)
      return {
        text: response.result.content.map((part) => part.text ?? '').join('\n'),
        isError: response.result.isError === true,
      }
    },
    close() {
      child.stdin.end()
      child.kill()
    },
  }
}

function tempProject() {
  const dir = mkdtempSync(join(tmpdir(), 'harness-mcp-'))
  writeFileSync(join(dir, 'go.mod'), 'module example.com/mcp-probe\n\ngo 1.22\n')
  return dir
}

function tempOpenMausBotData(bots) {
  const dir = mkdtempSync(join(tmpdir(), 'harness-omb-data-'))
  writeFileSync(join(dir, 'bots.json'), JSON.stringify(bots))
  return dir
}

function writeThreadEvent(dataDir, threadId, createdAt) {
  const events = join(dataDir, 'events')
  mkdirSync(events, { recursive: true })
  writeFileSync(join(events, `${threadId}.ndjson`), `${JSON.stringify({ threadId, type: 'turn.completed', createdAt })}\n`)
}

test('MCP handshake exposes the seven harness tools', async () => {
  const server = startServer()
  try {
    const init = await server.request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'harness-test', version: '0.0.0' },
    })
    assert.equal(init.result.protocolVersion, '2025-06-18')
    assert.equal(init.result.serverInfo.name, 'harness-bot-mcp')
    assert.ok(init.result.capabilities.tools)
    server.notify('notifications/initialized')

    const list = await server.request('tools/list', {})
    assert.deepEqual(
      list.result.tools.map((tool) => tool.name).sort(),
      [
        'harness_apply',
        'harness_change_new',
        'harness_change_set',
        'harness_gate_run',
        'harness_route',
        'harness_skill',
        'harness_status',
      ],
    )
    for (const tool of list.result.tools) {
      assert.equal(tool.inputSchema.type, 'object')
      assert.equal(typeof tool.description, 'string')
    }
  } finally {
    server.close()
  }
})

test('project-scoped tools require the Bot working folder, not the MCP server folder', async () => {
  const dataDir = tempOpenMausBotData([])
  const server = startServer({ OMB_DATA_DIR: dataDir, OMB_BOT_CWD: '', HARNESS_PROJECT: '' })
  try {
    await server.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
    server.notify('notifications/initialized')

    const list = await server.request('tools/list', {})
    const byName = new Map(list.result.tools.map((tool) => [tool.name, tool]))
    for (const name of ['harness_status', 'harness_route', 'harness_apply', 'harness_change_new', 'harness_change_set', 'harness_gate_run']) {
      assert.ok(byName.get(name).inputSchema.required.includes('project'), `${name} should require project`)
    }
    assert.ok(!byName.get('harness_skill').inputSchema.required.includes('project'))

    const missing = await server.tool('harness_status', {})
    assert.equal(missing.isError, true)
    assert.match(missing.text, /Run `pwd`/)
    assert.match(missing.text, /not the MCP server's own folder/)

    const relative = await server.tool('harness_status', { project: '.' })
    assert.equal(relative.isError, true)
    assert.match(relative.text, /absolute path from `pwd`/)
  } finally {
    server.close()
    rmSync(dataDir, { recursive: true, force: true })
  }
})

test('HARNESS_PROJECT keeps a single-project default and makes project optional', async () => {
  const project = tempProject()
  const dataDir = tempOpenMausBotData([])
  const server = startServer({ OMB_DATA_DIR: dataDir, OMB_BOT_CWD: '', HARNESS_PROJECT: project })
  try {
    await server.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
    server.notify('notifications/initialized')

    const list = await server.request('tools/list', {})
    const status = list.result.tools.find((tool) => tool.name === 'harness_status')
    assert.ok(!status.inputSchema.required.includes('project'))

    const result = await server.tool('harness_status', {})
    assert.equal(result.isError, false)
    assert.match(result.text, /harness_apply/)
  } finally {
    server.close()
    rmSync(project, { recursive: true, force: true })
    rmSync(dataDir, { recursive: true, force: true })
  }
})

test('uses the only OpenMausBot Bot folder and ignores a wrong project guess', async () => {
  const project = tempProject()
  const dataDir = tempOpenMausBotData([{ name: 'probe', cwd: project }])
  const server = startServer({ OMB_DATA_DIR: dataDir, OMB_BOT_CWD: '', HARNESS_PROJECT: '' })
  try {
    await server.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
    server.notify('notifications/initialized')

    const list = await server.request('tools/list', {})
    const status = list.result.tools.find((tool) => tool.name === 'harness_status')
    assert.ok(!status.inputSchema.required.includes('project'))

    const result = await server.tool('harness_status', { project: 'C:\\code\\typescript\\OpenMausBot' })
    assert.equal(result.isError, false)
    assert.ok(result.text.includes(project), result.text)
    assert.ok(!result.text.includes('OpenMausBot'), result.text)
  } finally {
    server.close()
    rmSync(project, { recursive: true, force: true })
    rmSync(dataDir, { recursive: true, force: true })
  }
})

test('resolves the project from the Bot whose thread owns the turn', async () => {
  const alpha = tempProject()
  const beta = tempProject()
  const dataDir = tempOpenMausBotData([
    { name: 'alpha', cwd: alpha, threadId: 'thread-alpha', tasks: [] },
    { name: 'beta', cwd: beta, threadId: 'thread-beta', tasks: [] },
  ])
  writeThreadEvent(dataDir, 'thread-alpha', '2026-11-28T03:00:00.000Z')
  writeThreadEvent(dataDir, 'thread-beta', '2026-11-28T04:00:00.000Z')
  const server = startServer({ OMB_DATA_DIR: dataDir, OMB_BOT_CWD: '', HARNESS_PROJECT: '' })
  try {
    await server.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
    server.notify('notifications/initialized')

    const list = await server.request('tools/list', {})
    const status = list.result.tools.find((tool) => tool.name === 'harness_status')
    assert.ok(!status.inputSchema.required.includes('project'))

    // A bare name is not a path; the thread's Bot folder must win over it.
    const result = await server.tool('harness_status', { project: 'beta' })
    assert.equal(result.isError, false)
    assert.ok(result.text.includes(beta), result.text)
    assert.ok(!result.text.includes(alpha), result.text)
  } finally {
    server.close()
    rmSync(alpha, { recursive: true, force: true })
    rmSync(beta, { recursive: true, force: true })
    rmSync(dataDir, { recursive: true, force: true })
  }
})

test('several OpenMausBot Bot folders make project required and list candidates', async () => {
  const one = tempProject()
  const two = tempProject()
  const dataDir = tempOpenMausBotData([{ name: 'alpha', cwd: one }, { name: 'beta', cwd: two }])
  const server = startServer({ OMB_DATA_DIR: dataDir, OMB_BOT_CWD: '', HARNESS_PROJECT: '' })
  try {
    await server.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
    server.notify('notifications/initialized')

    const list = await server.request('tools/list', {})
    const status = list.result.tools.find((tool) => tool.name === 'harness_status')
    assert.ok(status.inputSchema.required.includes('project'))

    const result = await server.tool('harness_status', {})
    assert.equal(result.isError, true)
    assert.match(result.text, /alpha = /)
    assert.match(result.text, /beta = /)
  } finally {
    server.close()
    rmSync(one, { recursive: true, force: true })
    rmSync(two, { recursive: true, force: true })
    rmSync(dataDir, { recursive: true, force: true })
  }
})

test('status adapts the DSH command hint and changes move through the guarded state machine', async () => {
  const project = tempProject()
  const server = startServer()
  try {
    await server.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
    server.notify('notifications/initialized')

    const initial = await server.tool('harness_status', { project })
    assert.equal(initial.isError, false)
    assert.match(initial.text, /harness_apply/)
    assert.doesNotMatch(initial.text, /\/apply-harness/)

    const applied = await server.tool('harness_apply', { project, language: 'go' })
    assert.equal(applied.isError, false)
    assert.match(applied.text, /Harness applied/)
    assert.ok(existsSync(join(project, '.harness', 'owner.md')))
    assert.ok(existsSync(join(project, '.harness', 'scripts', 'harness-gate.sh')))

    const created = await server.tool('harness_change_new', { project, title: 'Probe: add a health endpoint' })
    assert.equal(created.isError, false)
    assert.match(created.text, /Created change C-001/)

    const refused = await server.tool('harness_change_set', { project, change: 'C-001', status: 'coding' })
    assert.equal(refused.isError, false)
    assert.match(refused.text, /needs an approval/)

    mkdirSync(join(project, '.harness', 'iterations', 'health'), { recursive: true })
    writeFileSync(join(project, '.harness', 'changes', 'C-001', 'impact.md'), '# impact\n')
    writeFileSync(join(project, '.harness', 'iterations', 'health', 'solution.md'), '---\nstatus: confirmed\n---\n# solution\n')
    writeFileSync(
      join(project, '.harness', 'changes', 'C-001', 'change.md'),
      '---\nid: C-001\nstatus: analyzing\niteration: health\n---\n# C-001 Probe: add a health endpoint\n',
    )

    const approved = await server.tool('harness_change_set', {
      project,
      change: 'C-001',
      status: 'coding',
      user: 'probe-user',
    })
    assert.equal(approved.isError, false)
    assert.match(approved.text, /analyzing → coding/)
    assert.match(approved.text, /probe-user/)

    const unknownGate = await server.tool('harness_gate_run', { project, gate: 'not-a-gate' })
    assert.equal(unknownGate.isError, false)
    assert.match(unknownGate.text, /Unknown gate/)
  } finally {
    server.close()
    rmSync(project, { recursive: true, force: true })
  }
})

test('missing required arguments and unknown tools are reported as tool errors', async () => {
  const project = tempProject()
  const server = startServer()
  try {
    await server.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
    server.notify('notifications/initialized')

    const missing = await server.tool('harness_change_new', { project })
    assert.equal(missing.isError, true)
    assert.match(missing.text, /needs title/)

    const unknown = await server.tool('harness_no_such_tool', { project })
    assert.equal(unknown.isError, true)
    assert.match(unknown.text, /Unknown tool/)
  } finally {
    server.close()
    rmSync(project, { recursive: true, force: true })
  }
})

test('skill text is readable without a project', async () => {
  const server = startServer()
  try {
    await server.request('initialize', { protocolVersion: '2025-06-18', capabilities: {} })
    server.notify('notifications/initialized')

    const skill = await server.tool('harness_skill', { name: 'harness-status' })
    assert.equal(skill.isError, false)
    assert.match(skill.text, /harness-status/)
  } finally {
    server.close()
  }
})
