// A content digest of the source skill pack (../../skills). The built assets under
// ./assets are rendered from that source (placeholders replaced, apply-harness split,
// registry generated), so they go stale whenever the source changes. Comparing this
// digest catches a stale build without trusting file mtimes, which a checkout resets.
import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const BOT_ROOT = path.resolve(HERE, '..')
const REPO_ROOT = path.resolve(BOT_ROOT, '..', '..')

export const SRC_SKILLS = path.join(REPO_ROOT, 'skills')

async function walk(dir, out = []) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) await walk(full, out)
    else if (entry.isFile()) out.push(full)
  }
  return out
}

// sha256 over each file's repo-relative path and bytes, sorted by path. Same content
// yields the same digest on any machine, in any checkout order, independent of mtime.
export async function computeSourceDigest(srcDir = SRC_SKILLS) {
  const files = (await walk(srcDir)).sort()
  const hash = createHash('sha256')
  for (const file of files) {
    const rel = path.relative(srcDir, file).split(path.sep).join('/')
    hash.update(rel)
    hash.update('\0')
    hash.update(await fs.readFile(file))
    hash.update('\0')
  }
  return `sha256:${hash.digest('hex')}`
}
