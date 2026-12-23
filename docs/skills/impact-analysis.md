# 开工前影响面 — impact-analysis

> **技能标识**: `impact-analysis`
> **使用场景**: 写方案或编码前，扫调用点、配置、测试夹具和文档
> **定位**: `tech-design` 的步骤 0，也可单独调用。产物是 `.harness/changes/<id>/impact.md`

## 它做什么？

列出两类清单：必须同步修改的关联物，以及发现但不碰的范围外项。`harness-relate` 只看 change 之间的关系，本技能看仓库里的代码和配置。

## 什么时候用？

- 准备写 `solution.md` 之前
- 评审要核对「需同步修改」是否都有着落

## 产物

`.harness/changes/<id>/impact.md`，并回写 change.md 的「影响面」和「发现但不碰」。完成后进入 `tech-design`；`solution.md` 确认前不要编码。
