# RocketMQ 工具 — rocketmq-toolkit

> **技能标识**: `rocketmq-toolkit`
> **使用场景**: 事务消息、顺序消息、延迟消息、重试/DLQ
> **定位**: 业务代码走封装层，不直接操作 RocketMQ 客户端

## 它做什么？

生成 RocketMQ 基础设施：生产者封装、消费者封装（幂等/重试/DLQ）、事务消息（半消息+反查）、顺序消息、延迟消息。

## 什么时候用？

- 首次引入 RocketMQ
- `coding-skill` 检测到 `RocketMQ`、`MQProducer`、`MQPushConsumer`、`@RocketMQListener`

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `rocketmq-toolkit [producer\|consumer\|transaction\|order\|delay\|all]` |
| 自动加载 | 检测到 RocketMQ 生产或消费代码 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `producer` | 同步/异步/单向发送 |
| `consumer` | 幂等过滤 + 重试 + DLQ |
| `transaction` | 半消息 + 本地事务反查 |
| `order` | 队列选择器顺序发送/消费 |
| `delay` | 延迟消息 |
| `all`（默认） | 全部组件 |

支持 Java / Python / Go 的 RocketMQ 客户端。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| RocketMQ | **本技能** |
| Kafka | `kafka-toolkit` |
| RabbitMQ | `rabbitmq-toolkit` |
| 编码 | `coding-skill` |
