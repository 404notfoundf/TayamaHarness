# OpenMausBot 形态的 Harness Bot

这是 `harness-bot` 在 OpenMausBot 里的接入资产。核心逻辑与 MCP / DSH 入口共用：

| 共享 | 说明 |
|---|---|
| `src/plugin/harness.js`、`write-ops.js`、`assets/` | 状态机、门禁、技能快照 |
| 六阶段规则 | 本目录的 `soul.md`，由 `prompt.js` 生成 |
| 项目状态 | `.harness/changes/<id>/change.md` |

`soul.md` 不要手改：

```bash
cd apps/harness-bot
node scripts/build-openmausbot-template.mjs
node scripts/build-openmausbot-template.mjs --check
```

## 手工接入

1. 注册 MCP server：command 用 `node` 的绝对路径，args 指向 `<repo>/apps/harness-bot/mcp/server.mjs`
2. 可选：安装项目技能
   ```bash
   node scripts/install-openmausbot-skills.mjs --project <项目根> --lang <java|python|go|rust|frontend>
   ```
3. 创建 Bot：Working folder 选项目根，Standing instructions 粘贴 `soul.md`，只勾选 `harness` MCP
4. 在聊天里问 harness 状态；没有 `.harness/` 时先 `harness_apply`

支持语言只有 Java / Python / Go / Rust / Frontend。

Kettu、Cursor、Claude Code 等其他 MCP 宿主同样跑 `mcp/server.mjs`，但要把项目绝对路径通过 `--project` 或 `HARNESS_PROJECT` 传进去。可复制配置和通用规则见 [`../../README.md`](../../README.md) 与 [`../mcp/`](../mcp/)。`harness_apply` 不跑 `install-skill`。
