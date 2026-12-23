---
name: impact-analysis
description: 开工前影响面扫描——列出本次改动必须同步修改的调用点、配置、测试夹具和文档，以及发现但不碰的范围外项。作为 tech-design 的步骤 0，也可单独调用。
language: common
frameworks: 
tags: analysis,coverage,impact,knowledge,testing
requires: 
priority: 40
---

# Impact Analysis — 开工前影响面扫描

在写技术方案和编码之前，扫本次改动会碰到哪些关联物。`harness-relate` 管 change 之间的事后关系；本技能扫仓库里的调用点、配置、测试和文档。

> **定位**：编码前必跑。产物落 `.harness/changes/<id>/impact.md`，并回写 change.md 的「影响面」与「发现但不碰」。

---

## 1. 何时使用

- `tech-design` 的步骤 0
- 人类要求先看影响面
- 评审时核验「需同步修改」是否都有对应变更或明确不做理由

## 2. 前置

1. 按 `.harness/rules/变更定位规则.md` 定位目标 change。没有 change 就先回到 `harnessing`。
2. 读 change.md、相关 wiki / tech、`owner.md`。
3. 若存在 `.harness/changes/_relations.json`，调用 `harness-relate` 的 `impact` 把受影响 change 列入清单。

## 3. 扫描范围

| 类别 | 怎么找 |
|------|--------|
| 代码调用点 | 从规格里的符号、接口、表名做反向搜索 |
| 配置 | 配置文件、环境变量、特性开关 |
| 监控 / 巡检 | 告警规则、健康检查、定时任务 |
| 测试夹具 | 固定数据、契约测试、端到端用例 |
| 文档 | wiki、tech、接口协议里提到同一概念的文件 |
| 下游消费方 | 调用本模块的服务、前端、消息消费者 |

范围外但值得改的点，写入「发现但不碰」，不直接改。

## 4. 执行

1. 列出「需同步修改」：路径、原因、建议动作（改 / 明确不做并写理由）。
2. 列出「发现但不碰」：路径、为什么不在本次范围。
3. 写入 `.harness/changes/<id>/impact.md`：

```markdown
# 影响面: C-NNN

## 需同步修改
| 路径 | 原因 | 动作 |
|------|------|------|
| <path> | <…> | 改 / 不做（理由） |

## 发现但不碰
| 路径 | 发现 | 为什么不改 |
|------|------|-----------|
| <path> | <…> | <…> |
```

4. 把「需同步修改」摘要写回 change.md「影响面」。把「发现但不碰」写回 change.md 同名小节。不改范围外代码。

## 5. 完成标志

- `impact.md` 已落盘，两类清单都有（没有也要写「无」）
- change.md「影响面」与 impact.md 一致
- 未改任何范围外代码
- 下一步是 `tech-design`；`solution.md` 确认前不要进入 `coding-skill`
