#!/usr/bin/env bash
# Gemini CLI SessionEnd hook — 会话结束时的状态机提示（不含机器门禁）
#
# 协议（官方 geminicli.com/docs/hooks/）：
#   stdin : 单 JSON 对象；stdout: Golden Rule —— 只输出一个最终 JSON 对象
#   systemMessage 立即显示；hookSpecificOutput.additionalContext 注入下一轮上下文
#   退出码 0（只汇报不阻断）
#
# 门禁边界：②③④ 阶段之间的每次会话结束**不再**在这里跑 check-style /
# static-analysis / security-scan；机器门禁统一收口到 ⑤ `unit-test-ci`，
# 通过 `.harness/scripts/harness-gate.sh` 一次性执行 6 项 gate 并落盘 `gate-*.md`。
#
# 本 hook 保留的只做一件事：注入「当前处于流程中的 change」提示，
# 让主 agent 明确自己在推哪个变更。
#
# Gemini CLI 的写文件后单文件增量检查（AfterTool hook → check-style.sh <file>）保持不变。
set -uo pipefail

INPUT="$(cat)"

HARNESS_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"   # 项目根（.harness/hooks/gemini/ 上三级）

# 检测流程中活动 change（用于状态机提示）
ACTIVE_FILE="$(grep -l -E '^status:[[:space:]]*(coding|testing|reviewing|ci|verifying)' "$HARNESS_DIR"/.harness/changes/*/change.md 2>/dev/null | head -1)"
CHANGE_ID=""
STATUS=""
if [ -n "$ACTIVE_FILE" ]; then
  CHANGE_ID="$(basename "$(dirname "$ACTIVE_FILE")")"
  STATUS="$(grep -m1 -E '^status:' "$ACTIVE_FILE" 2>/dev/null | awk -F: '{print $2}' | xargs)"
fi

HEADER="[流程·状态] 当前 change: ${CHANGE_ID:-无} ${STATUS:+($STATUS)}。机器门禁统一在 ⑤ unit-test-ci 阶段执行；本 hook 不再跑 check-style/static-analysis/security-scan。"

printf '%s' "$HEADER" | node -e '
let s=""; process.stdin.on("data",d=>s+=d);
process.stdin.on("end",()=>{
  const t=s.trim();
  process.stdout.write(JSON.stringify({
    systemMessage: t,
    hookSpecificOutput: { additionalContext: "[流程·状态]\n"+t }
  }, null, 0));
});' 2>/dev/null || echo '{}'
exit 0
