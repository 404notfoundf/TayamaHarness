# JPA 工具 — jpa-toolkit

> **技能标识**: `jpa-toolkit`
> **使用场景**: JPA / Hibernate / Spring Data JPA 项目需要分页、乐观锁、逻辑删除、审计填充、数据权限、批量写入
> **定位**: Java 语言包专属。业务代码不手写分页查询和逻辑删除条件

## 它做什么？

生成 JPA 基础设施：`Pageable` 分页、`@Version` 乐观锁、逻辑删除、审计填充、Hibernate Filter 数据权限、按 batch_size 批量写入。

## 什么时候用？

- Java + JPA 项目首次引入增强
- `coding-skill` 检测到 `JpaRepository`、`@Entity`、`EntityManager`、`spring-boot-starter-data-jpa`
- MyBatis 项目走 `mybatis-toolkit`，不要两套一起生成

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `jpa-toolkit [page\|optimistic\|logic\|fill\|permission\|batch\|all]` |
| 自动加载 | 检测到 JPA 代码 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `page` | `Pageable` + 统一 `PageResult` |
| `optimistic` | `@Version` 冲突显式失败 |
| `logic` | `@SQLDelete` + 查询限制未删除行 |
| `fill` | 审计字段自动填充，名称对照 `ORM与库表映射.md` |
| `permission` | Hibernate Filter 追加租户/部门条件 |
| `batch` | 按 batch_size flush / clear |
| `all`（默认） | 全部组件 |

默认包路径 `{basePackage}.jpa`。不生成业务实体、Repository 和表结构。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| JPA 基础设施 | **本技能** |
| MyBatis 基础设施 | `mybatis-toolkit` |
| 表结构与迁移 | `harness-db-design` / `database-migration-toolkit` |
| 编码 | `coding-skill` |
