# 知识老化 — knowledge-aging

> **技能标识**: `knowledge-aging`
> **使用场景**: 扫 wiki/tech 是否过期、置信度过低、或与代码不符
> **定位**: 与 `knowledge-health` 分开。后者只查重复、冲突、失效链接和无来源结论

## 它做什么？

读取 `ttl`、`owner`、`confidence`。过期或收到 knowledge_feedback 时降低置信度，低于 0.4 进入待复核。删除和归档留人确认。

## 产物

`.harness/retro/knowledge-aging-<日期>.md`
