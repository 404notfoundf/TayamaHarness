---
name: repo-discovery
description: 仓库匹配——用 .harness/repo-map.yaml 的仓库指纹，判断一条需求该进哪个仓库和模块。多仓索引仍归平台。
language: common
frameworks: 
tags: discovery,harnessing,repo,requirements
requires: 
priority: 40
---

# Repo Discovery — 仓库匹配

当前仓库里的 `apply-harness` 只识别语言和框架。本技能回答「这条需求该落到哪个仓库」。

> **定位**：通用技能，不插入六阶段主链。轻量指纹表在仓库内；跨仓库索引不在本技能内实现。

---

## 1. 何时使用

- 需求还没确定进哪个仓库
- 一个组织有多个服务，人不确定改哪一个
- `onboard-newbie` 带人认识仓库地图

## 2. 指纹表

若没有 `.harness/repo-map.yaml`，先按当前仓库建一份最小表，并请人补全其他仓库：

```yaml
repos:
  - id: <repo-id>
    path: .
    duty: <这个仓库负责什么>
    language: <Java|Python|Go|Rust|Frontend>
    framework: <框架>
    keywords: [<支付>, <对账>]
```

关键词来自目录名、CONTEXT.md、owner.md 和 wiki 标题。不扫描其他机器上的仓库，除非人给出路径。

## 3. 匹配

1. 读需求文本和指纹表。
2. 按关键词、职责描述打分，列出前 3 个候选：仓库、模块路径、命中理由、置信度。
3. 最高分明显领先时给出推荐；分数接近时停下请人选择。
4. 都不匹配时说明缺口，不猜一个仓库。

结论写入 `.harness/retro/repo-discovery-<日期>.md`。若人确认就在当前仓库做，再进入 `harnessing`。

## 4. 完成标志

- 给出候选仓库和理由，或明确说明指纹表不够
- 未擅自在未确认的仓库里改代码
