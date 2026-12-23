# Harness Bot

> 把本仓库的流水线带进聊天宿主。主入口是 MCP stdio server；DSH 插件和 OpenMausBot 模板共用同一套状态机。
> 支持语言：Java / Python / Go / Rust / Frontend。
> 流水线：`harnessing → impact-analysis → tech-design → coding-skill → unit-test-write → expert-reviewer → human-review-guide → unit-test-ci → deploy-verify`。
> ② 收尾仍是 V6，③ 核心覆盖率仍 ≥80%。

可复制的宿主配置见 [apps/harness-bot/README.md](../apps/harness-bot/README.md)。本文补启动脚本、项目解析和排障。

---

## 1. 它做什么

| | 说明 |
|---|---|
| 是 | 7 个工具 + 一套流水线规则，驱动已有 `.harness/` 项目 |
| 不是 | 独立云服务；不开端口、不连数据库 |
| 事实源 | `.harness/changes/<id>/change.md` 的 `status:` |
| 门禁 | 只看 `harness-gate.sh` 退出码：0 通过 / 1 违规 / 2 `[DEGRADED]` / 3 用法错误 |

七个工具：`harness_status`、`harness_route`、`harness_skill`、`harness_apply`、`harness_change_new`、`harness_change_set`、`harness_gate_run`。

`harness_apply` 只把模板写进 `.harness/`，不跑 `install-skill`。

三处人工审批：

- `analyzing → coding`：要有 `impact.md`、已确认的 `solution.md`，并传入 `user`
- `reviewing → ci`：要有判定为放行的 `human-review.md`，并传入 `user`
- `verifying → done`：要传入 `user`

![整体架构](figures/harness-bot-architecture.svg)

---

## 2. 先构建

要求 Node ≥ 22。Windows 跑门禁需要 Git Bash。

```bash
cd apps/harness-bot
npm install
npm run build:assets
npm test
npm run test:mcp
npm run check
```

`build:assets` 从仓库根的 `skills/` 渲染 `assets/`。当前渲染结果是 94 个技能、45 份规则。

---

## 3. MCP 接入（Kettu / Cursor / Claude Code）

```bash
npm run bot:mcp -- --project <项目绝对路径>
```

也可以设 `HARNESS_PROJECT=<项目绝对路径>`。路径必须是绝对路径。配置示例见 Bot README。Standing instructions 用 [`apps/harness-bot/templates/mcp/soul.md`](../apps/harness-bot/templates/mcp/soul.md)。

MCP 形态不需要 DSH，也不需要 DS-Bot。

---

## 4. DSH / DS Bot 一键启动

`harness-bot` 在这条路径上是 DSH 插件。脚本会核对资产、必要时 clone DS-Bot、安装 `dev` profile，然后启动 `dsh --profile dev`。

```bash
npm run start:bot
npm run start:bot -- --check
npm run start:bot -- --port 8080 --no-open
npm run start:bot -- --no-clone-ds-bot
```

| 环境变量 | 默认 |
|---|---|
| `DS_BOT_PATH` | `<repo>/.dev-deps/DS-Bot/ds-bot` |
| `HARNESS_BOT_PATH` | `<repo>/apps/harness-bot` |
| `DSH_HOME` | `~/.dsh` |
| `DSH_BIN` | PATH 中的 `dsh` |

缺 DS-Bot 时，默认 clone `https://github.com/Fei2411/DS-Bot.git` 到 `.dev-deps/`（已加入 `.gitignore`）。不想自动 clone 时加 `--no-clone-ds-bot`，或把 `DS_BOT_PATH` 指到已有目录。

DSH 基线按 DS-Bot 0.3.8 使用 `0.2.2-rc.1`。版本不一致时脚本会警告，不会强行改你的全局安装。

![启动流程](figures/harness-bot-startup-flow.svg)

在 Web UI 里把 Bot 的工作目录设为项目根。没有 `.harness/` 时让 Bot 调 `harness_apply`。

---

## 5. OpenMausBot 一键启动

```bash
npm run start:bot:openmaus -- --project C:/code/my-app --lang java
npm run start:bot:openmaus -- --quickstart --app "C:/path/OpenMausBot.exe"
npm run start:bot:openmaus -- --check
```

`--lang` 只接受 `java|python|go|rust|frontend`。源码方式启动 OpenMausBot 时，该启动脚本要求 Node ≥ 24；已安装桌面应用可用 `--app`，不走这条源码检查。手工接入步骤见 [`templates/openmausbot/README.md`](../apps/harness-bot/templates/openmausbot/README.md)。

---

## 6. 项目根怎么解析

MCP 必须显式给 `--project` 或 `HARNESS_PROJECT`。DSH / OpenMausBot 用 Bot 的 working folder。解析失败时先跑 `harness_status`，看第一行打印的项目根。

![项目根解析](figures/harness-bot-project-resolution.svg)

![运行时拓扑](figures/harness-bot-runtime-topology.svg)

![命令调用流程](figures/harness-bot-command-flow.svg)

---

## 7. 故障排查

| 症状 | 处理 |
|---|---|
| MCP 报路径不是绝对路径 | 把 `--project` 换成盘符开头的绝对路径 |
| `check:assets` 失败 | `skills/` 改过。跑 `npm run bot:build` |
| `start:bot --check` 报找不到 dsh | `npm i -g @deepseek-ai/dsh@0.2.2-rc.1`，或设 `DSH_BIN` |
| 页面打开后 API 403 | 用 `localhost` 而不是 `127.0.0.1` 打开；启动脚本默认已经这样传 |
| 多语言仓库检测失败 | 显式传 `language`，或把 Bot 工作目录指到具体子项目 |
| 全局技能列表异常 | 见 [install-dsh-skills.md](install-dsh-skills.md) |
| OpenMausBot 源码启动报 Node 版本不够 | 升级到 Node ≥ 24，或改用 `--app` 启动已安装的桌面应用 |

---

## 8. 相关文档

- [apps/harness-bot/README.md](../apps/harness-bot/README.md)
- [实际项目落地使用手册](harness-usage.md)
- [确定性门禁层](gate-layer.md)
- [技能安装脚本](install-dsh-skills.md)
