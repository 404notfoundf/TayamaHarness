// The host entry DSH loads. It imports the plugin host inside `apply`, so a host
// module that fails to load (a missing dependency, a DSH version mismatch) fails this
// entry's activation instead of its import.
export { name, inject } from './src/plugin/entry.js'

export async function apply(ctx, config = {}) {
  const host = await import('./src/plugin/host.js')
  host.apply(ctx, config)
}
