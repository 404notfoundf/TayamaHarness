# 宿主 hooks：Claude Code / Codex CLI（09）

> 对应实现：`.harness/hooks/pre-tool-use.sh` `.harness/hooks/post-tool-use.sh` `.harness/hooks/stop.sh`
> 模板源：`skills/harness-core/templates/hooks/settings.json.tpl`（Claude） `skills/harness-core/templates/hooks/codex/hooks.json.tpl`（Codex）
>
> 两宿主共享同一套 shell hooks（Codex 官方兼容 Claude Code hooks 格式），差别只在配置文件
> 与放行路径：Claude → `.claude/settings.json`；Codex → `.codex/hooks.json`。

## 一、hook 是如何触发的

```jsonc
// settings.json.tpl（渲染进 .claude/settings.json；Codex 同名结构进 .codex/hooks.json）
// 注意：hooks 顶层是「事件名 → matcher 数组」的对象，不是数组。
{
  "hooks": {
    "PreToolUse": [
      { "matcher": "Write|Edit|MultiEdit",
        "hooks": [
          { "type": "command", "command": "bash .harness/hooks/pre-tool-use.sh", "timeout": 15 }
        ] }
    ],
    "PostToolUse": [
      { "matcher": "Write|Edit|MultiEdit",
        "hooks": [
          { "type": "command", "command": "bash .harness/hooks/post-tool-use.sh", "timeout": 60 }
        ] }
    ],
    "Stop": [
      { "hooks": [
          { "type": "command", "command": "bash .harness/hooks/stop.sh", "timeout": 300 }
      ] }
    ]
  }
}
```

> 写成 `"hooks": [ ... ]` 会让 Claude Code **跳过整份 settings**，hook 完全不执行。生成后必须跑
> `node .harness/hooks/validate-settings.mjs .claude/settings.json` 校验。

| 事件 | matcher | 触发时刻 | stdin 内容（宿主注入） |
|---|---|---|---|
| PreToolUse | Write/Edit/MultiEdit | 工具执行**前** | hooks JSON：`hook_event_name`、`tool_name`、`tool_input`（含 `file_path`/`path`/`edits[].path`）… |
| PostToolUse | Write/Edit/MultiEdit | 工具执行**后** | 同上 |
| Stop | —（不使用 matcher） | 每轮回复**结束** | hooks JSON（`hook_event_name:"Stop"`） |

宿主引擎命中 matcher 后：以 stdin 注入 JSON → 阻塞执行 command → 读取 **stdout 上的 hooks 回执 JSON**。

## 二、pre-tool-use.sh 如何检测、如何出结果

stdout 只输出回执 JSON（`exit_json` 保证单 JSON），默认退出码 0（**意图性阻断用 JSON decision 表达**，
不用退出码）。

**守卫 1｜配置区直改**（目标文件命中 `.harness/{hooks,scripts,rules,gate-config.json,动态事实来源.md}`）：

1. `ensure_clone()`：`.harness/clone/`（配置区只读快照）缺失时自动 `cp -R` 自举，**缺失不报错**。
2. `.harness/.applying` 标记存在（apply-harness 规范流程中）→ `allow` + 增量同步基线快照。
3. 快照无此文件（**新增配置**）→ `decision:"block"` + 「配置变更请通过 harness-standard / apply-harness」。
4. `diff` 不一致（**配置被直改过**）→ `decision:"block"` + 「正在 block」。
5. 与快照一致（重复写相同内容）→ `decision:"allow"` + 「如需变更请走规范流程」。

**守卫 2｜状态机提示**（非配置区源码；`.harness/*` 与 vendor/node_modules/target 等自动放行）：
扫描 `.harness/changes/*/change.md` 的 `status:` 集合——

- 无 `coding/testing/reviewing` 中的 change 却在写源码：
  - `GATE_STRICT=1` → `decision:"block"`（硬拦）；
  - 默认 → 仅 `additionalContext` 注入提示（「请先 /harnessing 建卡…Hotfix/Spike 请在 change.md 显式记录」）。

**结果不满足时的呈现**：`block` 时宿主中止该次工具调用；`allow+提示` 时模型下一轮看到
`additionalContext` 红字提示，但写操作放行（故意宽松，防误伤 Hotfix/Spike/纯文档）。

## 三、post-tool-use.sh 如何检测、如何出结果

1. 从 stdin JSON 提取本次写改**所有**文件路径（Write.file_path / Edit.path / MultiEdit.edits[].path，去重）。
2. 按守卫白名单过滤（`.harness/*`、产物目录跳过），逐个 `bash check-style.sh <file>` 增量快检。
3. stdout 只输出一个回执 JSON：全绿 → `additionalContext:"[门禁·增量] 本次写改文件已通过风格增量检测: …"`；
   任一违规 → `additionalContext:"[门禁·增量·红灯] …存在风格违规，请修复后再继续: …"`（含文件名与命中行）。

**结果不满足时**：不阻断写操作（写后检测本来就无法回滚），把红灯**注入 AI 下一轮上下文**——
让模型看到具体违规位置并自行修复（本地预检性质，机器门禁收口到 ⑤ `unit-test-ci`）。检测脚本缺失 → 静默跳过（`exit 0`）。

## 四、stop.sh 如何检测、如何出结果

前置条件（满足才执行，避免每轮回复空转）：存在流程中 change（`status ∈ coding/testing/reviewing/ci/verifying`）。

然后只提取流程中 change 的 `status:`，输出单个回执 JSON 注入状态机提示：

```bash
ACTIVE_FILE="$(grep -l -E '^status:[[:space:]]*(coding|testing|reviewing|ci|verifying)' \
  "$HARNESS_DIR"/.harness/changes/*/change.md 2>/dev/null | head -1)"
[ -z "$ACTIVE_FILE" ] && exit 0   # 无活动 change → 静默退出
STATUS="$(grep -m1 -E '^status:' "$ACTIVE_FILE" 2>/dev/null | awk -F: '{print $2}' | xargs)"
# additionalContext: "[流程·状态] 当前 change: <id> (<阶段>)，机器门禁统一在 ⑤ unit-test-ci 阶段执行…"
```

（真实实现与 stop.sh 一致：`HARNESS_DIR` 由 `BASH_SOURCE` 锚定项目根，不依赖 cwd。）

> **收口说明**：出口全量门禁已收口到 ⑤ `unit-test-ci` 统一执行与落盘（见 [07-harness-gate.md](07-harness-gate.md)），
> Stop 只注入状态机提示，不再跑 `check-style/static-analysis/security-scan` 等全量检测。

**结果不满足时**：状态机提示不阻断本轮；机器门禁（含证据落盘）由 ⑤ `unit-test-ci` 统一兜底，
该阶段停在当前 change，`harness-status` 对账时红灯可见。

## 五、关键差异与坑

| 项 | Claude | Codex |
|---|---|---|
| 配置文件 | `.claude/settings.json`（按事件名合并 hooks 对象，保留原配置） | `.codex/hooks.json`（合并/经用户确认） |
| 命令相对路径 | hook 命令相对项目根执行 | **版本不同 cwd 行为不同**——模板注释已提醒：若命令不生效，改为绝对路径 |
| async | 不支持（不是 Claude/Codex hook 字段；模板已移除） | 同 |

> 命令相对路径经 `HARNESS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"` 锚定项目根再取
> 脚本，**与 cwd 无关**，从任何目录触发都同一基准（这是 scripts 层"不依赖 cwd"原则在 hooks 层的延续）。