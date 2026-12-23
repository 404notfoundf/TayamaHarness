---
name: jpa-toolkit
stage: 组件封装
description: JPA 工具封装——分页、乐观锁、逻辑删除、审计填充、数据权限过滤、批量写入
language: java
frameworks: spring-boot,quarkus,micronaut,vertx,dropwizard,spring-mvc,dubbo,spring-cloud-alibaba,spring-ai,spring-ai-alibaba,langchain4j
tags: java,jpa,spring-boot,toolkit
requires: 
priority: 60
---

# JPA 工具封装（jpa-toolkit）

> **Lang**: Java 特有（基于 JPA / Hibernate / Spring Data JPA）
> **存放位置**: `harness-java/skills/`

## 1. 职责

为 Java 项目生成 JPA 基础设施代码，包括分页、乐观锁、逻辑删除、审计填充（创建时间/更新时间/操作人）、数据权限过滤、批量写入。**禁止在业务代码中手写分页查询和逻辑删除条件**。

## 2. 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `/jpa-toolkit [page\|optimistic\|logic\|fill\|permission\|batch\|all]` |
| 自动加载 | coding-skill 阶段检测到 `JpaRepository` / `@Entity` / `EntityManager` / `spring-boot-starter-data-jpa` 时 |

MyBatis 项目走 `mybatis-toolkit`，不要两套一起生成。

## 3. 前置条件

- 项目已识别为 Java + JPA / Hibernate / Spring Data JPA
- 已确定目标包路径（`{basePackage}.jpa`）
- 已确定至少 1 张表的表名与字段名，并对照 `ORM与库表映射.md`
- 用户未指定 → 生成全部组件（`all`）

## 4. 工作流程

### Step 1: 确定生成目标

| 子命令 | 组件 | 检测条件 |
|--------|------|---------|
| `page` | 通用分页 | 手写 `setFirstResult` / `LIMIT` 分页 |
| `optimistic` | 乐观锁 | 并发更新无 `@Version` |
| `logic` | 逻辑删除 | 硬删除（`repository.delete` / `DELETE`） |
| `fill` | 审计填充 | 实体无创建时间/更新时间自动填充 |
| `permission` | 数据权限 | 多租户/部门数据隔离 |
| `batch` | 批量写入 | 循环逐条 `save` |
| `all`（默认） | 全部组件 | 首次引入 JPA 增强 |

### Step 2: 生成代码文件

```
{basePackage}/jpa/
├── page/
│   ├── PageQuery.java                  — 分页入参（pageNum/pageSize）
│   └── PageResult.java                 — 分页结果（total/pages/pageNum/pageSize/list）
├── entity/
│   └── AuditableEntity.java            — 审计基类（createdAt/updatedAt/operator/deleted/version）
├── listener/
│   └── AuditListener.java              — @PrePersist / @PreUpdate 填充
├── filter/
│   └── TenantFilter.java               — Hibernate Filter 启用与参数绑定
├── batch/
│   └── BatchWriter.java                — 按 batch_size 分批 persist/flush/clear
└── config/
    └── JpaAutoConfig.java              — 审计、Filter、批量与分页配置
```

**每个组件的关键实现约束**：

- 分页：Repository 方法接收 `Pageable`，返回统一 `PageResult<T>`；禁止业务代码手写 `LIMIT OFFSET`
- 乐观锁：实体 `version` 字段加 `@Version`；冲突时抛出明确异常，禁止吞掉 `OptimisticLockException`
- 逻辑删除：`@SQLDelete` 把 DELETE 改成 `UPDATE ... SET deleted = 1`；查询加 `@SQLRestriction("deleted = 0")`（Hibernate 6）或项目已用的等价注解。字段名对照 `ORM与库表映射.md`
- 审计填充：`@EnableJpaAuditing` + `@CreatedDate` / `@LastModifiedDate`，或 `AuditListener`；禁止业务代码手动 `setCreatedAt`
- 数据权限：从安全上下文取 tenant/dept，启用 Hibernate Filter；禁止每个查询手写租户条件却漏加
- 批量：`hibernate.jdbc.batch_size` 建议 50～100，每批 `flush` + `clear`；禁止循环逐条提交

### Step 3: 生成测试

```
{basePackage}/jpa/
├── page/PageResultTest.java
├── listener/AuditListenerTest.java
├── filter/TenantFilterTest.java
└── batch/BatchWriterTest.java
```

测试要求：
- 分页：验证 pageNum/pageSize 与 total/pages
- 乐观锁：验证 version 自增与冲突
- 逻辑删除：验证删除后默认查询不可见
- 审计：验证 INSERT/UPDATE 自动填充
- 使用 H2 或项目已有测试库

### Step 4: 验证

1. 编译通过 + 测试通过
2. 检查清单：
   - [ ] 分页走 `Pageable` / `PageResult`（非手写 LIMIT）
   - [ ] 删除走逻辑删除（非物理删除）
   - [ ] 更新时间自动填充（非业务代码手动 set）
   - [ ] 批量写入按 batch_size 提交（非逐条 save）
   - [ ] 数据权限通过 Filter 追加（非漏加租户条件）

## 5. 输出文件清单

```
{basePackage}/jpa/
├── page/PageQuery.java
├── page/PageResult.java
├── entity/AuditableEntity.java
├── listener/AuditListener.java
├── filter/TenantFilter.java
├── batch/BatchWriter.java
├── config/JpaAutoConfig.java
├── page/PageResultTest.java
├── listener/AuditListenerTest.java
├── filter/TenantFilterTest.java
└── batch/BatchWriterTest.java
```

## 6. 质量门禁

- ✅ 编译通过 + 测试通过
- ✅ 分页使用统一 Pageable / PageResult
- ✅ 删除使用逻辑删除
- ✅ 更新时间字段自动填充
- ✅ 批量写入按批次 flush
- ✅ 数据权限自动追加
- ❌ 禁止手写 `LIMIT OFFSET` 分页
- ❌ 禁止对业务表做物理删除
- ❌ 禁止手动 set 创建时间/更新时间
- ❌ 禁止循环逐条 `save` 大批量数据

## 7. 约束

- ❌ 不生成业务实体类和 Repository 接口（由业务需求生成）
- ❌ 不修改已有实体映射（只新增基类、监听器和配置；存量实体按需继承或补注解）
- ❌ 不引入未确认的 Hibernate / Spring Data 版本（项目中已有的优先复用）
- ❌ 不生成数据库表结构（由 `harness-db-design` / `database-migration-toolkit` 处理）
- ❌ 不与 `mybatis-toolkit` 同时落地到同一模块
---
