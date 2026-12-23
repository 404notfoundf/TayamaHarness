// The generic MCP SOUL must stay generated from the DSH plugin's RULES.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { soulText } from './build-mcp-template.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const SOUL = join(HERE, '..', 'templates', 'mcp', 'soul.md')

test('templates/mcp/soul.md matches the generated text', () => {
  assert.equal(readFileSync(SOUL, 'utf8'), soulText())
})

test('the generated MCP SOUL keeps the approval points and the host notes', () => {
  const text = soulText()
  assert.match(text, /analyzing → coding/)
  assert.match(text, /reviewing → ci/)
  assert.match(text, /verifying → done/)
  assert.match(text, /impact-analysis/)
  assert.match(text, /human-review-guide/)
  assert.match(text, /DEGRADED/)
  assert.match(text, /MCP host specifics/)
  assert.match(text, /install-skill/)
  assert.match(text, /harness_change_set/)
  assert.ok(Buffer.byteLength(text, 'utf8') <= 24_000, 'SOUL must fit the 24 KB bot limit')
})
