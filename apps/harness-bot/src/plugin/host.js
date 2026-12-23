// Harness Bot host: what DSH runs when it activates the plugin. Chat needs no
// separate UI — DSH runs the agent loop (the DS Bot chat, `docs/images/details.zh.png`),
// so a user talks to a Bot and the model calls the tools this host registers. The
// host's whole job is: register the harness tools on every Bot, and inject the
// pipeline rules into the system prompt.
import { defineTools } from './tools.js'
import { install as installPrompt } from './prompt.js'

export function apply(ctx, _config = {}) {
  const tools = defineTools(ctx)

  // Register on each Bot's Agent as it is created, the way DS Bot's own modules do.
  // Creation runs before the first step collects the tool list, so the tools are in
  // it from the first turn. A tool whose registration the Agent refuses simply is
  // not offered there; we do not fail the whole activation for it.
  const registered = new WeakMap()
  ctx.on('agent/created', ({ agent }) => {
    if (!agent || typeof agent.ctx?.tools?.register !== 'function') return
    if (registered.has(agent)) return
    registered.set(agent, true)
    for (const def of tools) {
      try {
        agent.ctx.tools.register(def)
      } catch (error) {
        // A same-named tool already registered (a reload) is fine; anything else we
        // note and move on rather than break the chat.
        if (!/already registered/i.test(String(error?.message ?? error))) {
          ctx.warn?.('harness-bot: tool %s not registered: %s', def.name, error?.message ?? error)
        }
      }
    }
  })

  // And on any Agent that was already live when the plugin loaded (a reload): the
  // creation event will not fire for it again.
  ctx.on('system-prompt/assemble', async (_assembly, context, next) => {
    const agent = context?.agent
    if (agent && !registered.has(agent) && typeof agent.ctx?.tools?.register === 'function') {
      registered.set(agent, true)
      for (const def of tools) {
        try {
          agent.ctx.tools.register(def)
        } catch { /* already registered or refused; leave it */ }
      }
    }
    return next()
  })

  installPrompt({ ctx })
}
