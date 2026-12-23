# 技能安装 / 清理脚本技术文档

> 本文件说明 `scripts/install-dsh-skills.mjs`：把本仓库渲染后的技能拍平安装到 DSH、Codex、Claude Code 的技能根，并按清单安全清理。
>
> npm 入口：`npm run install:dsh-skills` / `npm run uninstall:dsh-skills`
>
> 技能来源是 `apps/harness-bot/assets/skills-rendered/`，由 `build-assets` 从本仓库 `skills/` 渲染。当前共 **91** 个技能：common 37，java 14，python / go / rust / frontend 各 10。语言范围是 Java / Python / Go / Rust / Frontend。

---

## 0. 一页摘要

| | 说明 |
|---|---|
| **是什么** | 把 91 个渲染技能拍平安装到 DSH、Codex、Claude Code 的技能根，并按清单安全清理 |
| **不是什么** | 不是技能渲染器（渲染由 `build-assets` 负责）；不是项目脚手架（那是 `apply-harness`）；不是把 `.harness/skills/` 注册进当前 IDE（那是 `install-skill`） |
| **默认目标** | `~/.agents/skills`（DSH + Codex 共用）、`~/.claude/skills`（Claude Code） |
| **清单** | 每个目标目录一份 `.harness-dsh-skills.json` |
| **自动构建** | 安装前跑 `check:assets`，过期/缺失才跑 `build:assets` |
| **清理边界** | 只删清单内技能 + 可确认属于本仓库的无清单旧安装 |
| **保留项** | `find-skills`、Codex `.system`、用户自己安装的其它技能 |
| **Codex 关键点** | Codex 的用户技能根是 `~/.agents/skills`，不是 `~/.codex/skills`（后者只放 `.system`） |

三种「安装」入口：

| 入口 | 目标 | 适用 |
|---|---|---|
| **本脚本** `install:dsh-skills` | 宿主全局：`~/.agents/skills`、`~/.claude/skills` | 让技能出现在 DSH / Codex / Claude Code 的技能列表 |
| `install-openmausbot-skills.mjs` | 项目级：`<project>/.agents/skills` | OpenMausBot 项目技能，默认只装阶段核心 |
| `skills/install-skill` | 项目级工具目录：`.reasonix/skills`、`.claude/skills`、`.cursor/skills` 等 | 把 `.harness/skills/` 注册到当前 AI 工具 |

三者共用同一套 `skills/` 方法论，但目标目录、清单和安全边界不同，不互相替代。Cursor 日常开发优先走 `npx skills add` + `/install-skill`，不必先跑本脚本。

![技能安装器整体架构](figures/dsh-skills-install-architecture.svg)

---

## 1. 为什么需要独立安装器

仓库里的技能按语言 / 角色分组，宿主却只发现技能根的**直接子目录**（`<root>/<name>/SKILL.md`），不递归嵌套目录。如果把整个 `harness-core/` 拷进去，Codex 会列出 80+ 条，或根本发现不了流水线技能。

本脚本把已渲染技能拍平到 `<target>/<frontmatter-name>/`，资源文件留在 `SKILL.md` 旁边。语言流水线技能的 frontmatter 名带语言后缀，例如 `coding-skill-java`、`coding-skill-golang`、`coding-skill-front`。

![技能根与发现规则](figures/dsh-skills-skill-roots.svg)

---

## 2. 安装

```bash
cd apps/harness-bot && npm install && cd ../..
npm run install:dsh-skills
```

常用选项：

```bash
node scripts/install-dsh-skills.mjs --lang java
node scripts/install-dsh-skills.mjs --project C:/code/my-app
node scripts/install-dsh-skills.mjs --target C:/code/my-app/.agents/skills
node scripts/install-dsh-skills.mjs --check
node scripts/install-dsh-skills.mjs --build
node scripts/install-dsh-skills.mjs --no-build
```

| 选项 | 作用 |
|---|---|
| `--lang <list>` | 只装 `common` + 指定语言，逗号分隔：`python,java,go,rust,frontend` |
| `--project <dir>` | 只装到 `<dir>/.dsh/skills` |
| `--target <dir>` | 只装到指定技能根，可重复 |
| `--check` | 只对比，不写入；有缺失/过期时退出码 1 |
| `--remove` | 按清单清理，并清理无清单的本仓库旧安装 |
| `--force` | 覆盖同名但不在清单中的目录 |
| `--build` / `--no-build` | 强制重建，或跳过自动构建 |

![安装流程](figures/dsh-skills-install-flow.svg)

安装是幂等的：只替换清单里记录过的技能。同名但不在清单、也无法确认是本仓库技能时默认跳过，需要覆盖时加 `--force`。

![清单生命周期](figures/dsh-skills-manifest-lifecycle.svg)

---

## 3. 检查与清理

```bash
node scripts/install-dsh-skills.mjs --check
npm run uninstall:dsh-skills
```

清理只删本脚本装过的技能，以及能确认属于本仓库的旧安装（例如曾经整目录拷进去的 `harness-core`）。`find-skills`、Codex `.system` 和你自己装的技能会保留。

![卸载流程](figures/dsh-skills-uninstall-flow.svg)

---

## 4. Codex 的 repo / user 重复

Codex 不会合并项目级 `.agents/skills` 和用户级 `~/.agents/skills` 里的同名技能，会各列一条。这是宿主行为，不是安装失败。

处理办法：

- 只保留一处：项目开发用项目级，全局试用用本脚本的默认两处；
- 或对项目目录单独 `--target`，不要两处都装同一套。

![Codex 技能范围](figures/dsh-skills-codex-scope.svg)

---

## 5. 故障排查

| 症状 | 处理 |
|---|---|
| 提示技能源目录不存在 | 先 `npm run install:dsh-skills`（会自动构建），或 `npm --prefix apps/harness-bot run build:assets` |
| `check:assets` 失败 | `skills/` 改过但没重渲染。跑 `npm run bot:build` |
| 技能列表突然变成 80+ | 旧安装把嵌套目录整棵拷进去了。跑 `npm run uninstall:dsh-skills` 再重装 |
| 同名技能出现两次 | 见第 4 节。Codex 的 repo / user 不会合并 |
| 卸载后还剩目录 | 看是否属于清单外、且无法确认是本仓库技能。确认后可用 `--force` 覆盖，或手工删 |
| `--lang php` 报未知语言 | 本仓库不提供 PHP。可选：`java,python,go,rust,frontend` |

---

## 6. 相关文档

- [Harness Bot](harness-bot.md)
- [apps/harness-bot/README.md](../apps/harness-bot/README.md)
- [install-skill](skills/install-skill.md)
