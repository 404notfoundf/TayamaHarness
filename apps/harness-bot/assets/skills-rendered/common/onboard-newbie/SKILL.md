---
name: onboard-newbie
description: 新人上手——按 CONTEXT、owner、规则和一条最小需求带人走完流水线，产出《我的理解》。知识内容仍在 wiki，本技能只带流程。
language: common
frameworks: 
tags: harnessing,knowledge,newbie,onboard,requirements
requires: 
priority: 40
---

# Onboard Newbie — 新人上手

把已有知识用起来。一次只带一个新人、一条最小需求。

> **定位**：通用技能，不插入日常六阶段主链。知识正文留在 wiki，本技能只规定阅读和练习顺序。

---

## 1. 顺序

1. 读 `.harness/CONTEXT.md`，让新人用自己的话复述 3 个核心术语。
2. 读 `.harness/agents/owner.md` 和规则：开发流程、编码规范、工程结构、变更定位、知识库治理。
3. 若有 `.harness/repo-map.yaml`，用 `repo-discovery` 说明当前仓库职责。
4. 选一条最小需求，按新流程走一遍：`harnessing` → `impact-analysis` → `tech-design` → `coding-skill` → `unit-test-write` → `expert-reviewer` → `human-review-guide` → `unit-test-ci` → `deploy-verify`。每步只做这一条需求。
5. 读 wiki 高层和最近 2 条 ADR。
6. 让新人写 `.harness/retro/onboard-<日期>.md`，标题为《我的理解》：术语、这条需求改了什么、还不确定什么。

## 2. 纪律

- 不替新人跳过确认。方案未确认不进入编码。
- 不把练习需求做成范围外改造。
- ② 收尾仍跑 V6，③ 核心覆盖率仍 ≥80%。

## 3. 完成标志

- 《我的理解》已落盘
- 最小需求走到人确认的当前阶段，或明确停在哪一步等人
