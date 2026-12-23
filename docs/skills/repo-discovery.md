# 仓库匹配 — repo-discovery

> **技能标识**: `repo-discovery`
> **使用场景**: 判断一条需求该进哪个仓库
> **定位**: 通用技能，不插入六阶段主链。多仓索引仍归平台

## 它做什么？

用 `.harness/repo-map.yaml` 的职责和关键词打分，给出前 3 个候选。分数接近时请人选择。不猜一个没有指纹的仓库。

## 产物

`.harness/retro/repo-discovery-<日期>.md`
