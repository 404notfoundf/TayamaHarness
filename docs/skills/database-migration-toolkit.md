# 数据库迁移工具 — database-migration-toolkit

> **技能标识**: `database-migration-toolkit`
> **使用场景**: 表结构或数据需要可回滚的迁移脚本
> **定位**: 与 `harness-db-design` 分工——设计技能决定表长什么样，本技能把设计落成正向迁移、回滚和回填脚本

## 它做什么？

生成正向迁移 SQL、回滚 SQL、数据回填脚本和兼容性检查清单。没有回滚脚本时禁止执行迁移。脚本只生成，不自动执行。

## 什么时候用？

- 订单表加字段、改类型、拆表、回填历史数据
- `coding-skill` 检测到 `V*__*.sql`、`migrations/` 或 `ALTER TABLE`

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `database-migration-toolkit <migration-description>` |
| 自动加载 | `coding-skill` 检测到迁移文件或 DDL |

## 核心机制

1. 解析迁移需求：DDL 还是 DML，是否影响已有数据，是否大表
2. 生成 `V{version}__{description}.sql` 与对应 `R{version}__{description}.sql`，需要时再生成回填脚本
3. 生成兼容性检查清单：NOT NULL 默认值、类型兼容、大表 Online DDL、回滚后数据
4. 核对语法、版本号对应、回填可重入

## 约束

- 新增列允许 NULL，向前兼容
- 大表 ALTER 注明 gh-ost / pt-online-schema-change
- 回填分批、游标分页、幂等可重入
- 列名与 `.harness/wiki/数据模型.md`、`数据库命名规范.md` 一致；不一致时先跑 `harness-db-design`

## 与相邻技能

| 场景 | 归属 |
|------|------|
| 表结构设计 | `harness-db-design` |
| 迁移脚本 | **本技能** |
| 编码 | `coding-skill` |
