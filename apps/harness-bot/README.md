# Harness Bot

把本仓库的六阶段流水线带进聊天宿主。Bot 读取 `.harness/changes/<id>/change.md` 的 `status:`，按当前技能加载对应阶段说明，门禁只认 `harness-gate.sh` 的退出码。

支持语言：Java / Python / Go / Rust / Frontend。

主入口是 MCP stdio server（`mcp/server.mjs`）。Kettu、Cursor、Claude Code、OpenMausBot 都可以接。DSH 插件入口仍保留，给 DS Bot / DSH profile 用。

---

## 1. 它做什么

| | 说明 |
|---|---|
| 是 | 7 个工具 + 一套流水线规则，驱动已有 `.harness/` 项目 |
| 不是 | 独立云服务；不开端口、不连数据库 |
| 事实源 | `.harness/changes/<id>/change.md` |
| 门禁 | 只看 `harness-gate.sh` 退出码：0 通过 / 1 违规 / 2 `[DEGRADED]` / 3 用法错误 |

流水线：

```text
① harnessing → impact-analysis → tech-design → ② coding-skill → ③ unit-test-write → ④ expert-reviewer → human-review-guide → ⑤ unit-test-ci → ⑥ deploy-verify
```

状态机：

```text
draft → analyzing → coding → testing → reviewing → ci → verifying → done
```

三处人工审批：

- `analyzing → coding`：要有 `impact.md`、已确认的 `solution.md`，并传入 `user`
- `reviewing → ci`：要有判定为放行的 `human-review.md`，并传入 `user`
- `verifying → done`：要传入 `user`

② 收尾仍是 V6，③ 核心覆盖率仍 ≥80%。

---

一键启动见仓库根：

```bash
npm run start:bot                 # DSH / DS Bot
npm run start:bot:openmaus        # OpenMausBot
npm run install:dsh-skills        # 把渲染技能拍平装进 DSH / Codex / Claude Code
```

完整说明见 [docs/harness-bot.md](../../docs/harness-bot.md)。

---

## 2. 构建

要求 Node ≥ 22。Windows 跑门禁需要 Git Bash。

```bash
cd apps/harness-bot
npm install
npm run build:assets
npm test
npm run test:mcp
npm run check
```

`build:assets` 从仓库根的 `skills/` 渲染 `assets/`。改过技能后要重跑；`check:assets` 用 sha256 核对资产是否过期。

---

## 3. MCP 接入

```bash
node apps/harness-bot/mcp/server.mjs --project <项目绝对路径>
```

也可以设 `HARNESS_PROJECT=<项目绝对路径>`。路径必须是绝对路径。Windows 上把示例里的路径换成实际盘符路径。

把 `<repo>` 换成本仓库绝对路径，把 `<项目绝对路径>` 换成要推进的业务仓库。

### Cursor

项目级写 `.cursor/mcp.json`：

```json
{
  "mcpServers": {
    "harness": {
      "command": "node",
      "args": [
        "<repo>/apps/harness-bot/mcp/server.mjs",
        "--project",
        "<项目绝对路径>"
      ]
    }
  }
}
```

若宿主支持 Standing instructions，粘贴 [`templates/mcp/soul.md`](templates/mcp/soul.md)。

### Claude Code

项目根写 `.mcp.json`：

```json
{
  "mcpServers": {
    "harness": {
      "type": "stdio",
      "command": "node",
      "args": [
        "<repo>/apps/harness-bot/mcp/server.mjs",
        "--project",
        "<项目绝对路径>"
      ]
    }
  }
}
```

也可以：

```bash
claude mcp add harness -- node <repo>/apps/harness-bot/mcp/server.mjs --project <项目绝对路径>
```

Claude Code 会给工具名加前缀，例如 `mcp__harness__harness_status`。

### Kettu

Kettu 走 MCP，不加载 DSH 插件。可在项目根放 `.mcp.json`（与上面 Claude Code 相同），或在 Kettu 的 MCP 库里加一条 stdio server：command 为 `node`，args 指向 `mcp/server.mjs` 并带 `--project`。Kettu 会先询问是否启动该 server。Standing instructions 用 [`templates/mcp/soul.md`](templates/mcp/soul.md)。

### 其他宿主

| 宿主 | 怎么接 |
|---|---|
| OpenMausBot | 见 [`templates/openmausbot/README.md`](templates/openmausbot/README.md)；单 Bot 时可自动解析 working folder |
| DSH / DS Bot | 加载 `plugin.js`，由宿主注入 `tools` 与 `systemPrompt` |

七个工具：`harness_status`、`harness_route`、`harness_skill`、`harness_apply`、`harness_change_new`、`harness_change_set`、`harness_gate_run`。

`harness_apply` 只把模板写进 `.harness/`，不跑 `install-skill`，也不往宿主注册斜杠命令。阶段说明用 `harness_skill` 加载。

`analyzing` 阶段按顺序跑 `harnessing` → `impact-analysis` → `tech-design`。`reviewing` 在专家评审 0 个 🔴 之后跑 `human-review-guide`。

通用 MCP 规则由 `prompt.js` 生成：

```bash
node scripts/build-mcp-template.mjs
node scripts/build-mcp-template.mjs --check
```

---

## 4. 目录

```text
apps/harness-bot/
├── plugin.js              # DSH 入口
├── mcp/server.mjs         # MCP stdio 入口
├── src/plugin/            # 无宿主依赖的状态机、路由、写操作、提示词
├── assets/                # 由 build:assets 从 ../../skills 渲染
├── scripts/               # 资产构建、MCP / OpenMausBot 技能安装与 SOUL 生成
├── templates/mcp/         # Kettu / Cursor / Claude Code 的通用 MCP SOUL
└── templates/openmausbot/ # OpenMausBot 的 SOUL 与接入说明
```
