#!/usr/bin/env node
// Validate host hook settings before leaving them on disk.
//
// Claude Code (and Codex, which reuses the same shape) requires `hooks` to be an
// OBJECT mapping event names to matcher arrays:
//
//   { "hooks": { "PreToolUse": [ { "matcher": "Write|Edit", "hooks": [ ... ] } ] } }
//
// A top-level ARRAY makes Claude Code skip the whole settings file — not just the
// bad entry — so no hook ever runs. This script fails loudly on that shape and
// on the handler-level mistakes that usually accompany it.
//
//   node .harness/hooks/validate-settings.mjs .claude/settings.json
//   node .harness/hooks/validate-settings.mjs .codex/hooks.json .gemini/settings.json
import { readFileSync } from 'node:fs'

const files = process.argv.slice(2)
if (files.length === 0) {
  console.error('usage: node validate-settings.mjs <settings.json> [...]')
  process.exit(2)
}

let failed = false
for (const file of files) {
  const errors = []
  let config
  try {
    config = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    console.error(`[FAIL] ${file}: invalid JSON: ${error.message}`)
    failed = true
    continue
  }

  const hooks = config?.hooks
  if (hooks === undefined) {
    errors.push('missing "hooks"')
  } else if (hooks === null || typeof hooks !== 'object' || Array.isArray(hooks)) {
    errors.push('"hooks" must be an object mapping event names to matcher arrays, not an array')
  } else {
    for (const [event, groups] of Object.entries(hooks)) {
      if (!Array.isArray(groups)) {
        errors.push(`hooks.${event} must be an array`)
        continue
      }
      for (const [index, group] of groups.entries()) {
        const at = `hooks.${event}[${index}]`
        if (!group || typeof group !== 'object' || Array.isArray(group)) {
          errors.push(`${at} must be an object`)
          continue
        }
        if (group.matcher !== undefined && typeof group.matcher !== 'string') {
          errors.push(`${at}.matcher must be a string`)
        }
        if (event === 'Stop' && group.matcher !== undefined) {
          errors.push(`${at}.matcher: Stop hooks do not use a matcher`)
        }
        if (!Array.isArray(group.hooks) || group.hooks.length === 0) {
          errors.push(`${at}.hooks must be a non-empty array`)
          continue
        }
        for (const [handlerIndex, handler] of group.hooks.entries()) {
          const hAt = `${at}.hooks[${handlerIndex}]`
          if (!handler || typeof handler !== 'object' || Array.isArray(handler)) {
            errors.push(`${hAt} must be an object`)
            continue
          }
          if (handler.type !== 'command') {
            errors.push(`${hAt}.type must be "command" (the event name belongs on the hooks object, not here)`)
          }
          if (typeof handler.command !== 'string' || handler.command.trim() === '') {
            errors.push(`${hAt}.command must be a non-empty string`)
          }
          if ('async' in handler) {
            errors.push(`${hAt}.async is not a Claude Code/Codex hook field`)
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    failed = true
    console.error(`[FAIL] ${file}`)
    for (const error of errors) console.error(`  - ${error}`)
  } else {
    console.log(`[OK] ${file}`)
  }
}

process.exit(failed ? 1 : 0)
