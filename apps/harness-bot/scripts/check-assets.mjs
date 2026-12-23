// Fail when the built assets are stale: skills/ changed since the last build.
// Wired into `npm run check`, so an out-of-date assets/ tree (the Bot would serve
// old skills) is caught locally and in CI instead of silently shipped.
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { computeSourceDigest } from './assets-digest.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const BOT_ROOT = resolve(HERE, '..')
const reportPath = join(BOT_ROOT, 'assets', 'build-report.json')

let report
try {
  report = JSON.parse(readFileSync(reportPath, 'utf8'))
} catch {
  console.error('check:assets: no assets/build-report.json — run `npm run build:assets`.')
  process.exit(1)
}

if (typeof report.sourceDigest !== 'string') {
  console.error('check:assets: build-report.json has no sourceDigest (built by an older script) — run `npm run build:assets`.')
  process.exit(1)
}

const current = await computeSourceDigest()
if (report.sourceDigest !== current) {
  console.error([
    'check:assets: assets/ is stale — skills/ changed after the last build.',
    `  recorded: ${report.sourceDigest}`,
    `  current:  ${current}`,
    'Run `npm run build:assets` to rebuild from skills/.',
  ].join('\n'))
  process.exit(1)
}

console.log(`check:assets: assets match skills/ (${current})`)
