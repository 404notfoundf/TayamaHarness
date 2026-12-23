// The plugin's name and the DSH services it needs. Kept apart from the host's modules
// so the entry DSH loads (plugin.js) can declare them without importing any of them.
//
// Chat itself needs no service: DSH runs the agent loop (the DS Bot chat UI,
// `docs/images/details.zh.png`), so the user talks to a Bot and the model calls the
// tools this plugin registers. The services below are what those tools read.
export const name = 'harness-bot'
export const inject = ['tools', 'systemPrompt']
