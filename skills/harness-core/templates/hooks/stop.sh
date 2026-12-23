#!/usr/bin/env bash
# Stop hook — 每个回复结束时的状态机提示（不含机器门禁）
#
# 门禁边界：② 编码 / ③ 单测 / ④ 评审 / ⑤ CI 之前的每一次回复结束，都**不再**在这里
# 跑 check-style / static-analysis / security-scan 全量门禁；机器门禁统一收口到
# ⑤ `unit-test-ci`，通过 `.harness/scripts/harness-gate.sh` 一次性执行 6 项 gate
# 并落盘 `gate-*.md`。
#
# 本 hook 保留的只做一件事：把「当前处于流程中的 change」注入下一轮上下文，
# 让主 agent 知道自己在推哪个变更——不再承担门禁职责。
#
# PostToolUse 阶段的 `check-style.sh <file>` 增量检查（每次写文件后跑单文件）保持不变，
# 参见 `post-tool-use.sh`。
set -uo pipefail

INPUT="$(cat)"
HARNESS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"    # 项目根（本脚本位于 .harness/hooks/，上两级）

# 1) 是否存在流程中 change（coding/testing/reviewing/ci/verifying）
ACTIVE_FILE="$(grep -l -E '^status:[[:space:]]*(coding|testing|reviewing|ci|verifying)' "$HARNESS_DIR"/.harness/changes/*/change.md 2>/dev/null | head -1)"
[ -z "$ACTIVE_FILE" ] && exit 0
CHANGE_ID="$(basename "$(dirname "$ACTIVE_FILE")")"
STATUS="$(grep -m1 -E '^status:' "$ACTIVE_FILE" 2>/dev/null | awk -F: '{print $2}' | xargs)"

# 2) 只注入状态机提示（不做任何机器门禁）
HEADER="[流程·状态] 当前 change: $CHANGE_ID ($STATUS)。机器门禁统一在 ⑤ unit-test-ci 阶段执行；本 hook 不再跑 check-style/static-analysis/security-scan。"

node -e 'const o={hookSpecificOutput:{hookEventName:"Stop",additionalContext:process.argv[1]}};process.stdout.write(JSON.stringify(o));' "$HEADER" 2>/dev/null || true
exit 0
