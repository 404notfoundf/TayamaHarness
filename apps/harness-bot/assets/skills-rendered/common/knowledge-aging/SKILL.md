---
name: knowledge-aging
description: 知识老化扫描——检查 wiki/tech 的 TTL、置信度，以及注入知识是否与代码不符。与 knowledge-health 分开：后者只做静态健康检查。
language: common
frameworks: 
tags: aging,knowledge
requires: 
priority: 40
---

# Knowledge Aging — 知识老化扫描

过期知识比没有知识更危险。本技能扫描生命周期，不替代 `knowledge-health` 的重复、冲突、失效链接检查。

> **定位**：按需或迭代结束时运行。报告落 `.harness/retro/knowledge-aging-<日期>.md`。平台侧的 TTL 聚合、全局待复核队列不在本技能内。

---

## 1. 何时使用

- 迭代结束，或 `harness-retro` / `harness-ship` 收到 knowledge_feedback
- 人怀疑某条知识已和代码不符
- 准备发布前扫一遍即将过期的知识

## 2. 字段

知识文件 frontmatter 使用：

- `ttl`: 复核日期，`YYYY-MM-DD`。缺省视为未设 TTL，记 🟡，不自动归档
- `owner`: 负责人
- `confidence`: 0～1。缺省记 0.5
- `status`: `draft` / `confirmed` / `deprecated`

低于 0.4 进入待复核。已过 `ttl` 且未复核，置信度降 0.2，最低到 0。降到 0 时建议 `deprecated`，删除或改状态前留人确认。

## 3. 执行

1. 列出 `.harness/wiki/`、`.harness/tech/` 的知识文件。
2. 对每份文件记录：路径、ttl、是否过期、confidence、owner。
3. 对照代码抽查「与代码不符」：接口、表名、模块路径在仓库中不存在，或 tech 链路描述的调用点已消失。每条附文件路径和代码证据。
4. 合并 `.harness/retro/knowledge-feedback.md` 里尚未处理的上报，对对应知识降置信度 0.2。
5. 写报告：

```markdown
# 知识老化: <日期>

## 总览
- 扫描: wiki X / tech Y
- 过期: N
- 低置信（<0.4）: N
- 与代码不符: N

## 待复核
| 文件 | 原因 | 当前置信度 | 建议 |
|------|------|------------|------|
| <path> | 过期 / 不符 / feedback | 0.3 | 复核 / 归档 |
```

6. 只自动改 confidence 数字和报告。`deprecated`、删除、合并留给人确认。

## 4. 完成标志

- 报告已落盘
- 过期和 feedback 项的置信度已按规则下降
- 未删除知识文件
