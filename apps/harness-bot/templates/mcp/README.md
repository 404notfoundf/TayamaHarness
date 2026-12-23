# 通用 MCP 形态的 Harness Bot

Kettu、Cursor、Claude Code 等宿主走 MCP stdio，不加载 DSH 的 `plugin.js`。

| 共享 | 说明 |
|---|---|
| `src/plugin/harness.js`、`write-ops.js`、`assets/` | 状态机、门禁、技能快照 |
| 六阶段规则 | 本目录的 `soul.md`，由 `prompt.js` 生成 |
| 项目状态 | `.harness/changes/<id>/change.md` |

`soul.md` 不要手改：

```bash
cd apps/harness-bot
node scripts/build-mcp-template.mjs
node scripts/build-mcp-template.mjs --check
```

## 手工接入

1. 注册 MCP server：`node` + `<repo>/apps/harness-bot/mcp/server.mjs`，并传入项目绝对路径
2. 若宿主支持 Standing instructions，粘贴本目录的 `soul.md`
3. 没有 `.harness/` 时先 `harness_apply`。该工具只写 `.harness/`，不跑 `install-skill`
4. 阶段工作走 `harness_route` → `harness_skill`

支持语言只有 Java / Python / Go / Rust / Frontend。

可复制配置见 [`../../README.md`](../../README.md) 第 3 节。OpenMausBot 用 [`../openmausbot/`](../openmausbot/)。
