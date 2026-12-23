# MyBatis 工具 — mybatis-toolkit

> **技能标识**: `mybatis-toolkit`
> **使用场景**: MyBatis / MyBatis-Plus 项目需要分页、乐观锁、逻辑删除、自动填充、数据权限、批量操作
> **定位**: Java 语言包专属。业务代码不手写分页 SQL 和逻辑删除条件

## 它做什么？

生成 MyBatis 基础设施：通用分页、乐观锁插件、逻辑删除拦截器、创建/更新时间与操作人自动填充、数据权限拦截器、BATCH 模式批量操作。

## 什么时候用？

- Java + MyBatis 项目首次引入增强
- `coding-skill` 检测到 `MyBatis`、`MyBatis-Plus`、`SqlSessionFactory`、`Mapper.xml`
- `expert-reviewer` 混合加载，也可独立调用

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `mybatis-toolkit [page\|optimistic\|logic\|fill\|permission\|batch\|all]` |
| 自动加载 | 检测到 MyBatis 代码 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `page` | ThreadLocal 分页 + SQL 改写 COUNT / LIMIT |
| `optimistic` | `@Version` 自动 `version + 1` |
| `logic` | DELETE 转 UPDATE，SELECT 追加 `deleted = 0` |
| `fill` | INSERT/UPDATE 自动填充，字段名对照 `ORM与库表映射.md` |
| `permission` | 租户/部门条件自动追加 |
| `batch` | BATCH 执行器，每批 1000 条 |
| `all`（默认） | 全部组件 |

默认包路径 `{basePackage}.mybatis`。不生成实体类、Mapper 接口和表结构。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| MyBatis 基础设施 | **本技能** |
| JPA 基础设施 | `jpa-toolkit` |
| 表结构与迁移 | `harness-db-design` / `database-migration-toolkit` |
| 编码 | `coding-skill` |
