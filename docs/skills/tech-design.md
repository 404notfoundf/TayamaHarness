# 技术方案施工图 — tech-design

> **技能标识**: `tech-design`
> **使用场景**: 规格已确认，准备进入编码
> **定位**: 生产 `iterations/<ITER-ID>/solution.md`。方案未确认时，`coding-skill` 不得开工

## 它做什么？

先跑 `impact-analysis`，再按五条纪律写施工图：依赖顺序、垂直切片、单步粒度、检查点、对抗式自审。不确定的事放进待确认问题池，人答完才把 `status` 改为 `confirmed`。

## 五条纪律

1. 按依赖排序，不按重要性排序
2. 垂直切片，切片结束时可编译、可验证
3. 单步超过 5 个文件或 2 个子系统就拆开
4. 每 2～3 步有一个验证锚点
5. 写出最可能错的地方，至少 1 条具体风险

## 产物

`.harness/iterations/<ITER-ID>/solution.md`
