---
name: tech-design
description: 技术方案施工图——先跑 impact-analysis，再按五条纪律写出 solution.md。待确认问题收完、方案确认后，才允许进入 coding-skill。
language: common
frameworks: 
tags: design,tech
requires: 
priority: 40
---

# Tech Design — 技术方案施工图

把已确认规格写成可执行的施工图。编码阶段消费 `.harness/iterations/<ITER-ID>/solution.md`，本技能是它的生产者。

> **定位**：`analyzing` 阶段、进入 `coding` 之前。步骤 0 必须先跑 `impact-analysis`。`solution.md` 的 `status` 仍是 `draft` 时，禁止进入 `coding-skill`。

---

## 1. 何时使用

- 规格卡已写完，准备开工
- `coding-skill` 因方案未确认而退回
- 人要求重做方案

## 2. 前置

1. 定位 `status: analyzing` 的 change。0 个退回 `harnessing`；多个列出清单请人选择。
2. 读 change.md、相关 wiki / tech、`.harness/agents/owner.md`。
3. **步骤 0**：若 `.harness/changes/<id>/impact.md` 不存在或早于当前规格，先完整执行 `impact-analysis`。
4. 没有 iterations 目录时，把 `.harness/iterations/_TEMPLATE/` 复制为 `.harness/iterations/<slug>/`，在 change.md 写入 `iteration: <slug>`，并填 `prd.md` 的 REQ/AC。

## 3. 五条纪律

1. **按依赖排序**：数据 / 存储 → 协议 / 接口 → 业务逻辑 → 调用方。后一步不得依赖更后面才出现的产物。
2. **垂直切片**：一个切片包含数据、接口和最小可用逻辑，切片结束时系统可编译、可验证。
3. **粒度**：单步预计超过 5 个文件，或跨过 2 个独立子系统，必须拆开。标题里的「并且 / 同时」视为两步。
4. **检查点**：每 2～3 步写一个验证锚点，使用本仓库真实的构建或测试命令。
5. **对抗式自审**：写出这个方案最可能错在哪、未言明的假设、未处理的边界。至少 1 条具体风险，禁止套话。

## 4. 待确认问题池

不确定的事先问人，不带进编码。

- 分产品、技术两类。
- 能用选择题就用选择题，需要开放回答时写开放题。
- 至少 2 道。没有不确定点时，写「无待确认问题」并说明依据。
- 人逐题回答后，把答案写进「已确认决策」，问题标为已关闭。
- 已关闭的问题，编码阶段不得重新打开。

全部关闭，并且人确认方案后，才把 frontmatter 的 `status` 改为 `confirmed`。

## 5. 落盘

写入 `.harness/iterations/<ITER-ID>/solution.md`，结构沿用模板，并包含：

- 方案概述
- 系统链路
- REQ → 任务映射（每条 REQ 有任务，每条 AC 有观测点）
- 实现步骤（含检查点）
- 对抗式自审
- 待确认问题池与已确认决策

## 6. 完成标志

- `impact.md` 已存在
- `solution.md` 满足五条纪律
- 待确认问题已关闭，或仍为 `draft` 并明确停在等人回答
- 只有 `status: confirmed` 之后，才把 change.md 从 `analyzing` 改为 `coding`
