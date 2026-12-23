---
name: human-review-guide
description: 给人看的意图级审查清单——在 expert-reviewer 写出 review.md 之后，引导人检查跨模块、边界、安全和需求意图。风格差异不挡放行。
language: common
frameworks: 
tags: guide,harnessing,human,quality,requirements,review,security
requires: 
priority: 40
---

# Human Review Guide — 意图级人工审查

`expert-reviewer` 是 AI 审变更。本技能把同一份变更收成给人看的 3～5 条核查项，避免人退回去逐行挑格式。

> **定位**：④ 之后、进入 ⑤ 之前。`review.md` 已落盘且 🔴 为 0 时调用。结论写回 `.harness/changes/<id>/human-review.md`，并映射到 review.md 的 🔴 / 🟡 / 🔵。

---

## 1. 何时使用

- `expert-reviewer` 报告 0 个 🔴，准备进入 CI
- 资金、安全、跨模块变更需要人看一眼
- 人说「帮我看这次改对了没有」

## 2. 输入

- `.harness/changes/<id>/review.md`
- `.harness/changes/<id>/change.md`
- `.harness/changes/<id>/impact.md`（若有）
- 本次 diff

## 3. 核查项

只问意图，不问格式。从下面挑 3～5 条，写成具体问题：

1. 跨模块交互是否和方案一致，有没有漏改调用方
2. 边界和失败路径是否按 AC 处理
3. 安全影响面是否评估（鉴权、数据范围、密钥）
4. 实现是否做成了需求，而不是做成了相近的另一件事
5. impact.md 里「需同步修改」是否都有变更或明确不做理由

放行标准：**改善即批准**。风格、命名偏好记 🟡，不挡进入 CI。功能缺失、安全问题、意图偏差记 🔴，退回对应阶段。

## 4. 落盘

AI 只起草核查项，把下面模板写入 `.harness/changes/<id>/human-review.md`。`人的判定` 必须留空或写成「待人填写」，由人亲手改成 `放行` 或 `退回`。AI 不得代填 `人的判定: 放行`，也不得在人填写之前把 `change.md` 从 `reviewing` 改为 `ci`。

```markdown
# 人工审查: C-NNN

## 核查项
1. <具体问题>
2. <具体问题>
3. <具体问题>

## 结论
- 人的判定: 待人填写
- 映射: 🔴 N / 🟡 N / 🔵 N
- 退回目标: 无 / analyzing / coding / testing
```

人确认放行且没有新的 🔴 后，才把 change.md 从 `reviewing` 改为 `ci`。人指出的 🔴 写回 `review.md`，状态退回对应阶段。

## 5. 完成标志

- `human-review.md` 已落盘，核查项不少于 3 条
- `人的判定` 由人填写为 `放行` 或 `退回`；AI 未代填放行
- 结论已映射到 🔴 / 🟡 / 🔵
- 未把风格问题升成阻塞项
- 仅当人的判定为 `放行` 且 🔴 为 0 时，才进入 `ci`
