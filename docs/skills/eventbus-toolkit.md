# 事件总线工具 — eventbus-toolkit

> **技能标识**: `eventbus-toolkit`
> **使用场景**: 同步/异步事件、事务提交后发布、发布与消费追踪
> **定位**: 业务代码通过事件总线封装层发事件，不直接散落 `ApplicationEventPublisher`

## 它做什么？

生成事件总线基础设施：同步/异步发布、事务事件（事务提交后才发）、事件追踪（发布/消费记录 + 监控）。

## 什么时候用？

- 首次引入事件驱动
- `coding-skill` 检测到 `ApplicationEventPublisher`、`@EventListener`、`EventBus`、`go-eventbus`

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `eventbus-toolkit [sync\|async\|transactional\|trace\|all]` |
| 自动加载 | 检测到事件发布或监听代码 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `sync` | 同步事件总线 |
| `async` | 异步事件总线 |
| `transactional` | 事务提交后发布 |
| `trace` | 发布/消费记录 |
| `all`（默认） | 全部组件 |

支持 Spring Events / Guava EventBus / Go eventbus / Python PyPubSub。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| 事件基础设施 | **本技能** |
| 消息中间件 | `kafka-toolkit` / `rocketmq-toolkit` / `rabbitmq-toolkit` |
| 编码 | `coding-skill` |
