# 确定性门禁层

> apply-harness 在 Step 7.3 生成 `.harness/scripts/` 与 `.harness/hooks/`。  
> 门禁层把「靠技能自觉跑命令」补成项目内可执行脚本；**不改变** ② 收尾 V6、③ 覆盖率 ≥80% 的出口。

## 三层里它站哪

| 层 | 载体 | 干什么 |
|----|------|--------|
| 协议 | `.harness/rules/` + `owner.md` | 阶段、人工决策点、完成条件 |
| 能力 | `.harness/skills/` | 流水线与辅助技能 |
| 门禁 | `.harness/scripts/` + `.harness/hooks/` | 确定性检测脚本 + 宿主 hooks 触发器 |

原则：**能机器验证的交给脚本；工具未安装时显式 `[DEGRADED]`，禁止静默跳过。**

## 脚本怎么跑

总入口：

```bash
bash .harness/scripts/harness-gate.sh <gate> [file|all] [change-id]
```

`gate` 取值：`review-check` | `check-style` | `static-analysis` | `coverage` | `arch-check` | `security-scan`。

| 退出码 | 含义 | 处理 |
|--------|------|------|
| `0` | 通过 | 继续 |
| `1` | 违规红灯 | 修复后再跑 |
| `2` | 工具未安装 | 显式降级，人工核对并签名 |
| `3` | 用法错误 | 按提示重跑 |

依赖体检：`bash .harness/scripts/bootstrap-tools.sh check all`。脚本**不会**改写 `pom.xml` / `build.gradle` / `package.json`。

## 和 ②③④⑤ 出口的关系

| 阶段 | 跑什么 | 落盘 `gate-*.md`？ |
|------|--------|-------------------|
| ② `coding-skill` | 收尾 **V6**：build / lint / 核心测试 / 格式。有 `check-style.sh` 则用它，**不要**传 change-id | 否 |
| ③ `unit-test-write` | 测试通过 + 核心覆盖率 ≥80% + 阶段出口 lint/测试复核。有 `check-style.sh` 则用它，不传 change-id | 否 |
| ④ `expert-reviewer` | 双轴评审，不跑机器门禁 | 否 |
| ⑤ `unit-test-ci` | 有 `harness-gate.sh` 时跑 6 项 gate（含 `review-check`，原理见 [13-review-check.md](harness-principles/13-review-check.md)），并保留编译 / 竞态 / 全量测试 / 覆盖率 ≥80% | **是**，6 份 |

② 的 V6 与 ③ 的覆盖率**不能**替代 ⑤。⑤ 仍要重跑全量。

覆盖率阈值读 `.harness/gate-config.json` 的 `coverage_threshold`，缺省 80。

## hooks

hooks 是触发器，检测深度由 scripts 承载。

| 宿主 | 配置落点 |
|------|----------|
| Claude Code | `.claude/settings.json` 的 hooks **对象** |
| Gemini CLI | `.gemini/settings.json` |
| Codex CLI | `.codex/hooks.json` |
| Cline | `.cline/plugins/harness-plugin.ts` |
| OpenCode | `.opencode/plugins/harness-plugin.ts` |
| Cursor 等无动作级 hooks | 只装 scripts，由技能文本调用 |

默认 `GATE_STRICT=0`：写源码前只提示。直改 `.harness/{hooks,scripts,rules,gate-config.json}` 仍硬拦截。需要整体硬拦截时设 `GATE_STRICT=1`。

PostToolUse 只做单文件增量 `check-style.sh <file>`。Stop / SessionEnd 只注入状态机提示，**不**跑阶段出口全量。`gate-*.md` 只由 ⑤ 落盘。

Windows 跑 shell hooks 需要 Git Bash。缺 bash/node 时保留 scripts，hooks 不启用。

## 升级

`upgrade-harness.py` **默认**重渲染 `.harness/skills/`、`.harness/scripts/`、`.harness/hooks/`，**不覆盖** `rules/`。`gate-config.json` 仅在文件不存在时写入默认阈值。

升级还会按 apply Step 7.3 处理宿主 hooks：检测到的 Claude Code / Gemini / Codex / Cline / OpenCode 多宿主并存；没有配置就新建，已有则按事件名合并。Codex 只认 `.codex/` 目录。合并前备份宿主配置，校验失败则恢复并让升级失败。Cursor 只更新 scripts。

详见 [技能升级操作手册](upgrade-harness.md)、[apply-harness](skills/apply-harness.md)、[实际项目落地使用手册](harness-usage.md)、[门禁体系原理](harness-principles/00-overview.md)。
