# 意图级人工审查 — human-review-guide

> **技能标识**: `human-review-guide`
> **使用场景**: `expert-reviewer` 写出 `review.md` 且 🔴 为 0 之后，给人看这次改对了没有
> **定位**: ④ 和 ⑤ 之间。风格差异不挡进入 CI

## 它做什么？

从跨模块、边界、安全、需求意图里挑 3～5 条具体问题。人的结论写入 `human-review.md`，并映射回 🔴 / 🟡 / 🔵。

## 放行

改善即批准：命名和风格记 🟡。功能缺失、安全问题、意图偏差记 🔴，退回对应阶段。人确认放行后，change 才从 `reviewing` 进入 `ci`。
