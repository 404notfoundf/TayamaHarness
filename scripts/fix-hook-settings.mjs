#!/usr/bin/env node
// Migrate hook settings written by the old harness template.
//
// The old template wrote `hooks` as an ARRAY and put the event name in each
// handler's `type`:
//
//   { "hooks": [ { "matcher": "Write|Edit", "hooks": [
//       { "type": "PreToolUse", "command": "...", "async": false } ] } ] }
//
// Claude Code / Codex require an OBJECT keyed by event name, with handlers using
// `type: "command"`:
//
//   { "hooks": { "PreToolUse": [ { "matcher": "Write|Edit", "hooks": [
//       { "type": "command", "command": "..." } ] } ] } }
//
// A top-level array makes Claude Code skip the whole settings file, so no hook
// runs. This script converts an existing project and keeps a .bak copy.
//
//   node scripts/fix-hook-settings.mjs <project root or settings.json>
//   node scripts/fix-hook-settings.mjs <project root> --dry-run
import { copyFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const EVENTS = new Set([
  'PreToolUse', 'PostToolUse', 'Stop',
  'SubagentStop', 'SessionStart', 'SessionEnd',
  'UserPromptSubmit', 'Notification', 'PreCompact',
])

const argv = process.argv.slice(2)
const dryRun = argv.includes('--dry-run')
const targets = argv.filter((arg) => arg !== '--dry-run')

if (targets.length === 0) {
  console.error('usage: node scripts/fix-hook-settings.mjs <project root or settings.json> [--dry-run]')
  process.exit(2)
}

const files = []
for (const target of targets) {
  const path = resolve(target)
  if (!existsSync(path)) {
    console.error(`[SKIP] 不存在：${path}`)
    continue
  }
  if (statSync(path).isDirectory()) {
    for (const relative of ['.claude/settings.json', '.codex/hooks.json']) {
      const file = join(path, relative)
      if (existsSync(file)) files.push(file)
    }
  } else {
    files.push(path)
  }
}

if (files.length === 0) {
  console.error('没有找到 .claude/settings.json 或 .codex/hooks.json')
  process.exit(1)
}

function eventOf(entry, handler) {
  if (handler && typeof handler.type === 'string' && EVENTS.has(handler.type)) return handler.type
  if (typeof entry.event === 'string' && EVENTS.has(entry.event)) return entry.event
  if (entry.matcher === 'Stop') return 'Stop'
  return undefined
}

let changed = 0
for (const file of files) {
  let config
  try {
    config = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    console.error(`[FAIL] ${file}: invalid JSON: ${error.message}`)
    process.exitCode = 1
    continue
  }

  const hooks = config?.hooks
  if (hooks === undefined) {
    console.error(`[FAIL] ${file}: missing "hooks"`)
    process.exitCode = 1
    continue
  }
  if (!Array.isArray(hooks)) {
    console.log(`[OK] ${file}: hooks 已是对象格式，无需迁移`)
    continue
  }

  const migrated = {}
  let broken = false
  for (const [index, entry] of hooks.entries()) {
    if (!entry || typeof entry !== 'object' || !Array.isArray(entry.hooks)) {
      console.error(`[FAIL] ${file}: hooks[${index}] 结构无法识别`)
      broken = true
      continue
    }
    for (const [handlerIndex, handler] of entry.hooks.entries()) {
      const event = eventOf(entry, handler)
      if (!event) {
        console.error(`[FAIL] ${file}: hooks[${index}].hooks[${handlerIndex}] 无法判断事件名`)
        broken = true
        continue
      }
      if (!handler || typeof handler.command !== 'string' || handler.command.trim() === '') {
        console.error(`[FAIL] ${file}: hooks[${index}].hooks[${handlerIndex}] 缺少 command`)
        broken = true
        continue
      }
      const clean = { type: 'command', command: handler.command }
      if (handler.timeout !== undefined) clean.timeout = handler.timeout
      const group = {}
      if (event !== 'Stop' && typeof entry.matcher === 'string' && entry.matcher !== 'Stop') {
        group.matcher = entry.matcher
      }
      group.hooks = [clean]
      ;(migrated[event] ??= []).push(group)
    }
  }
  if (broken) {
    process.exitCode = 1
    continue
  }

  const next = { ...config, hooks: migrated }
  if (dryRun) {
    console.log(`[DRY RUN] ${file}`)
    console.log(JSON.stringify(next, null, 2))
    changed++
    continue
  }

  const backup = `${file}.bak-${Date.now()}`
  copyFileSync(file, backup)
  writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`)
  changed++
  console.log(`[FIXED] ${file}`)
  console.log(`  hooks: ${Object.keys(migrated).join(', ')}`)
  console.log(`  备份: ${backup}`)
}

console.log(`\n完成：${changed} 个文件${dryRun ? '（dry run，未写入）' : '已迁移'}。`)
console.log('迁移后请运行：node .harness/hooks/validate-settings.mjs .claude/settings.json')
