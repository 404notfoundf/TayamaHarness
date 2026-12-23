# Harness 实际项目落地使用手册（操作清单）

> 适用对象：要在真实项目里把 TayamaHarness 跑起来的使用者。
> 本文与 [article-harness-in-real-project.md](./article-harness-in-real-project.md)（体验式说明）互补——本文是可执行、可核对、含 hooks 门禁实操与故障排查的完整清单。
> 每个条目都有「命令 + 预期输出 + 判定标准」；做不到预期就停下来查第 5 节。
>
> 支持语言：Java / Python / Go / Rust / Frontend。流水线是 `harnessing → impact-analysis → tech-design → coding-skill → unit-test-write → expert-reviewer → human-review-guide → unit-test-ci → deploy-verify`。② 收尾仍是 V6，③ 核心覆盖率仍 ≥80%。

---

## 0. 前置条件核对表

| # | 条件 | 检查命令（Windows 用 Git Bash） | 通过标准 |
|---|---|---|---|
| 0.1 | bash（Windows 用 Git Bash） | `bash --version` | 有版本号输出 |
| 0.2 | node（Claude/Codex/Gemini shell hooks 需要） | `node --version` | `v18+`；TS 插件宿主（Cline/OpenCode）不需要 |
| 0.3 | 宿主 AI 工具已装 | `claude --version` / `gemini --version` / `codex --version`（按你用的） | 有版本号 |
| 0.4 | 目标项目是 git 仓库 | `git -C <项目根> status` | 输出正常（hooks 的状态机/凭据扫描依赖 git） |
| 0.5 | skill 包可用 | 你的 AI 工具能列出这个包里的斜杠命令（见 1.1） | `/apply-harness` 能弹出 |

> 检查发现工具缺失的：node 缺失 → hooks 会走脚本内粗解析回退（功能降级，见 5.3）；系统级工具只补装，**不要**让 AI 去改构建配置代偿。

---

## 1. 一次性接入（首次落地，做一次即可）

### 1.1 安装 skill 包

把 `tayama-harness-skills` 装进你的 AI 工具（两种方式任选）：

- **Reasonix**：对话里运行 `/install-capability`，指向本仓库（或将其 skills 目录加入 skill 根）。
- **Claude Code / Cursor / Windsurf / Copilot 等**：
  ```bash
  npx skills@latest add https://github.com/404notfoundf/TayamaHarness.git
  ```
  若更习惯 SSH：
  ```bash
  npx skills@latest add git@github.com:404notfoundf/TayamaHarness.git
  ```

判定：你的 AI 工具现在能列出 `apply-harness`、`harnessing`、`coding-skill` 等命令——**先注册，再开工**。

聊天宿主（Kettu / Cursor / Claude Code / OpenMausBot / DS Bot）走 [Harness Bot](harness-bot.md)，不必先装斜杠命令。

### 1.2 起手 apply-harness（生成规范骨架）

在**目标项目根目录**的 AI 对话里：

```
/apply-harness
```

它会检测语言/框架（Java / Python / Go / Rust / Frontend 及各主流框架）→ 生成 `.harness/agents/owner.md` → 复制规则 → 渲染技能模板 → Step 5.5 尝试把技能注册到当前 AI 工具 → 检测宿主 → 初始化变更追踪 → 初始化领域知识库 → 初始化确定性门禁层（scripts + hooks）→ 输出摘要卡片。斜杠命令弹不出来时，再跑 1.3② 的 `/install-skill`。

> 宿主检测：Claude Code / Gemini CLI / Codex CLI / Cline / OpenCode。检测到哪个生成哪个配置（`.claude/settings.json` / `.gemini/settings.json` / `.codex/hooks.json` / `.cline/plugins/harness-plugin.ts` / `.opencode/plugins/harness-plugin.ts`）；未检测到的宿主按技能文本兜底。Cursor 等无动作级 hooks 的宿主只装 scripts。

### 1.3 落地确认清单（3 项，一项都别省）

```bash
ls .harness/
# 预期：agents/ rules/ skills/ changes/ wiki/ CONTEXT.md scripts/ hooks/ gate-config.json 都在
```

```bash
/install-skill
/harnessing           # 能弹出建卡命令即注册成功；弹不出→回头看 1.1
```

```bash
# 确认 hooks 已生效（见 1.5 的连通性自测）
```

### 1.4 门禁依赖体检（install 后必做一次）

```bash
bash .harness/scripts/bootstrap-tools.sh check all
```

| 输出 | 退出码 | 含义 | 下一步 |
|---|---|---|---|
| 全 `[OK]` | 0 | 依赖就绪，门禁可真实执行 | 直接进 1.5 |
| `[MISS]` | 1 | 可自动安装的独立工具缺失 | `bash .harness/scripts/bootstrap-tools.sh install all` 自动装，再 check |
| `[GUIDE]` | 2 | **项目内组件未声明**（如 Maven 缺 checkstyle/jacoco 插件、缺 assertj/actuator 依赖） | 按输出指引**人工合入** `pom.xml` / `build.gradle` / `package.json`（门禁脚本绝不自动改写构建配置） |

> 举例：Java + Maven 项目，pom.xml 没配 checkstyle 插件 → `[GUIDE] …未在 pom.xml 中声明→ 请人工合入`，此时 `check-style` 门禁会输出 `[DEGRADED]` 并以退出码 2 显式降级，**不会**把 `mvn checkstyle:check` 的 BUILD FAILURE 误判成风格违规。

### 1.5 hooks 连通性自测（30 秒，做一次知道门禁是真拦还是摆设）

```bash
node .harness/hooks/validate-settings.mjs .claude/settings.json
CH=$(date +%s); mkdir -p ".harness/changes/demo-$CH"; printf 'id: demo-%s\nstatus: coding\n' "$CH" > ".harness/changes/demo-$CH/change.md"
```

改一个源码文件，看 AI 输出里是否出现 `[门禁·增量]`。Stop/SessionEnd 不再跑全量门禁，已收口到 ⑤ `unit-test-ci`。

```bash
printf '{"hook_event_name":"PreToolUse","tool_name":"Write","tool_input":{"file_path":".harness/scripts/check-style.sh"}}' | bash .harness/hooks/pre-tool-use.sh
# 预期（首次）：生成 .harness/clone/ 快照 + decision:"allow"

echo 'echo hacked' >> .harness/scripts/check-style.sh
printf '{"tool_name":"Write","tool_input":{"file_path":".harness/scripts/check-style.sh"}}' | bash .harness/hooks/pre-tool-use.sh
# 预期：decision:"block"（Claude/Codex）/ "deny"（Gemini）
# 测完把文件恢复：git checkout -- .harness/scripts/check-style.sh
```

---

## 2. 日常开发（每个需求走一遍）

### 2.1 起手：一句话需求建卡

```
/harnessing  <需求一句话>
```

生成 `.harness/changes/<id>/`（change.md 规格卡），状态进入 `draft → analyzing`。规格确认后还要跑 `/impact-analysis` 和 `/tech-design`。`impact.md` 存在、`solution.md` 为 `confirmed`、人审批通过后，才进入 `coding`。

### 2.2 流水线推进（状态机 `draft→analyzing→coding→testing→reviewing→ci→verifying→done`）

| 阶段 | 技能 | 出口门禁（Gate） | 不通过怎么办 |
|---|---|---|---|
| ① 规格构建 | `harnessing` | 需求卡 + 验收标准确认 | 继续追问，不擅自写方案 |
| 编码前 | `impact-analysis` | `impact.md` 列出调用点、配置、测试夹具 | 补扫描 |
| 编码前 | `tech-design` | `solution.md` 为 `confirmed`，人审批后 `analyzing → coding` | 改方案或请示人类 |
| ② 编码实现 | `coding-skill` | 失败测试先存在并转绿、收尾 V6（build/lint/测试/格式）、独立复核 | 退回修复或请示人类 |
| ③ 测试完善 | `unit-test-write` | 核心逻辑覆盖率 ≥80%，覆盖 AC 与边界 | 补测试 |
| ④ 专家评审 | `expert-reviewer` | Spec + Standards，0 个 🔴 才放行 | 按评审意见修复 |
| 评审后 | `human-review-guide` | 人确认放行且没有新的 🔴；通过后 `reviewing → ci` | 按人的意见修复 |
| ⑤ CI 门禁 | `unit-test-ci` | 6 项机器门禁统一收口，并保留编译 / 竞态 / 全量测试 / 覆盖率 ≥80% | 修复直至全绿 |
| ⑥ 部署验证 | `deploy-verify` | 部署后冒烟 + 健康检查 + 关键链路验证 | 回滚或修复重发 |

> 门禁原则：任一 Gate 不通过 → 退回修复或请示人类，**禁止进入下一阶段**。
> 状态推进责任：`coding→testing`、`testing→reviewing` 由对应产物完成时推进；**方案确认（analyzing→coding）、人工审查（reviewing→ci）和上线确认必须请示人类**。

### 2.3 hooks 在过程中自动做什么

| 挂点 | 宿主触发点 | 自动动作 | AI 输出里的记号 |
|---|---|---|---|
| PreToolUse（写文件前） | Claude/Codex/Gemini/Cline/OpenCode | 配置区守卫 + 状态机防呆提示 | `[门禁] 目标 …属配置区…` / `[门禁·状态机]` |
| PostToolUse（写文件后） | Claude/Codex/Gemini/Cline(afterRun) | **单文件增量深度检测** | `[门禁·增量]` / `[门禁·增量·红灯]` |
| Stop（每个回复结束） | Claude/Codex | **只注入变更状态机提示** | `[流程·状态]` |
| SessionEnd（会话结束） | Gemini / OpenCode(session.idle) | 同上 | `[流程·状态]` |

信号语义：**红灯（rc=1）必须修复后再继续**；**降级（rc=2）= 工具没装齐，先人工核对再继续**。批量/全量门禁只由 ⑤ `unit-test-ci` 统一执行。

### 2.4 门禁证据去哪看

```bash
ls .harness/changes/<id>/
/harness-status
cat .harness/changes/<id>/gate-coverage.md
```

### 2.5 严格模式（可选，建议 CI/核心仓开启）

在宿主环境变量设 `GATE_STRICT=1`：无流程中 change 却写源码 → PreToolUse 直接 `block`（默认只提示不阻断）。

---

## 3. 发布与收口

### 3.1 出口门禁

1. 阶段 ⑤ `unit-test-ci` 全绿（机器门禁唯一收口点：评审报告结构 / 静态分析 / 架构约束 / 覆盖率 / 全量测试 / 安全扫描，证据落盘 `.harness/changes/<id>/gate-*.md`）；
2. Stop/SessionEnd 不再跑全量检测；
3. `reviewing → ci → verifying → done` 推进完成。进入 `ci` 前必须已有人填写放行的 `human-review.md`。`done` 后写 `archive.md`。正式发布走 `/harness-ship` 前，若已跑 `/harness-quality`，须有人类放行签字。

### 3.2 证据留档

| 动作 | 命令 | 产出 |
|---|---|---|
| 迭代复盘 | `/harness-retro` | 历史留档 + 趋势报告 |
| 变更日志 | `/harness-changelog` | 带 change ID 的可追溯条目 |
| 发布 | `/harness-ship` | 版本 / tag / CI-CD（不可逆操作留人） |

### 3.3 提交 git

```bash
git add --ignore-missing \
  .harness/agents/ .harness/rules/ .harness/skills/ .harness/wiki/ .harness/CONTEXT.md \
  .harness/changes/ .harness/scripts/ .harness/hooks/ .harness/gate-config.json \
  .claude .gemini .codex .cline .opencode
echo '.harness/clone/' >> .gitignore
```

`.harness/clone/` 是运行时快照，建议忽略。`.harness/changes/` 与 `gate-*.md` 建议提交。

---

## 4. 配置 / 规则变更

配置区 = `.harness/{hooks,scripts,rules}` + `.harness/gate-config.json` + `.harness/动态事实来源.md`。
**任何宿主都会拦截直改**。

| 变更类型 | 正道 | 说明 |
|---|---|---|
| 改门禁/规则内容 | `/harness-standard` | 规范库管理流程，重大约束留人审批 |
| 重新生成整套规范 | `/apply-harness` | 流程开始自动挂 `.harness/.applying` 豁免标记，结束删除 |
| 已有项目升级技能 | `npx skills update` 后再跑升级脚本 | 默认不覆盖 `rules/`。Cursor 项目级：`python .agents/skills/apply-harness/scripts/upgrade-harness.py --yes`；Claude Code 项目级：`python .claude/skills/apply-harness/scripts/upgrade-harness.py --yes`。见 [升级手册](upgrade-harness.md) |
| 基线被旧快照卡住 | `rm -rf .harness/clone/` | 下次对配置区的写入会触发 hook 自举复制 |

---

## 5. 故障排查速查表

| 症状 | 可能原因 | 排查/修复 |
|---|---|---|
| 5.0 Claude Code 启动警告 `hooks must be an object mapping event names to matcher arrays` | 旧的 hooks 模板把 `hooks` 写成了数组 | 用 `node .harness/hooks/validate-settings.mjs .claude/settings.json` 校验；或跑仓库里的 `npm run fix:hooks` |
| 5.1 改动源码，AI 输出里从没有 `[门禁·增量]` | hook 没加载 | 看宿主配置是否含本模板条目；从 `.harness/hooks/pre-tool-use.sh` 手动跑（见 1.5） |
| 5.2 配置区写入提示"与规范快照一致"但你没改过 | 重复写相同内容被放行 | 无需处理 |
| 5.3 node 缺失，hooks 无输出 | 脚本内 node 解析失败静默回退 | 手动跑 1.5；补装 node |
| 5.4 `.harness/.applying` 残留 | apply-harness 中断未清理 | `rm -f .harness/.applying` |
| 5.5 合法流程被误拦"与快照不一致" | 配置先被手改过，克隆区快照是旧的 | 确认改动走规范流程后，`rm -rf .harness/clone/` |
| 5.6 GATE_STRICT 开启后写源码被 block | 没有活动 change | `/harnessing` 建卡 |
| 5.7 Windows 下 hook 命令找不到 | Git Bash 未在 PATH | 用 Git Bash 启动宿主工具 |

---

## 6. 卸载

```bash
rm -f .claude/settings.json .gemini/settings.json .codex/hooks.json
rm -rf .cline/plugins/harness-plugin.ts .opencode/plugins/harness-plugin.ts
rm -rf .harness/
```

技能包从 AI 工具移除：`npx skills remove`，或对应宿主的反向操作。DSH / Codex / Claude Code 全局技能用 `npm run uninstall:dsh-skills`。

---

## 7. 命令速查总表

| 目的 | 命令 |
|---|---|
| 安装包 | `npx skills@latest add https://github.com/404notfoundf/TayamaHarness.git` |
| 生成规范 | `/apply-harness` |
| 建需求卡 | `/harnessing <需求>` |
| 影响面 / 方案 | `/impact-analysis` → `/tech-design` |
| 依赖体检 | `bash .harness/scripts/bootstrap-tools.sh check all` |
| 自动装工具 | `bash .harness/scripts/bootstrap-tools.sh install all` |
| 手动跑任一门禁 | `bash .harness/scripts/harness-gate.sh <gate> [file\|all] [change-id]` |
| 进度总览 | `/harness-status` |
| 改动配置/规则 | `/harness-standard` |
| 聊天宿主 | 见 [Harness Bot](harness-bot.md) |
| 全局技能安装 | `npm run install:dsh-skills` |

## 8. 相关文档

- **原理文档（每个脚本一篇）**：[docs/harness-principles/00-overview.md](harness-principles/00-overview.md)
- **门禁层总览**：[gate-layer.md](gate-layer.md)
- **6 阶段流水线**：[6-stage-pipeline.md](6-stage-pipeline.md)
