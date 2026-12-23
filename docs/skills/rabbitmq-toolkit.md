# RabbitMQ 工具 — rabbitmq-toolkit

> **技能标识**: `rabbitmq-toolkit`
> **使用场景**: 消费者手动 ack / 幂等 / 重试 / DLQ，生产者 confirm 与退回
> **定位**: 业务代码走封装层，不直接操作 Channel

## 它做什么？

生成 RabbitMQ 基础设施：消费者封装（手动 ack、幂等、重试、死信）、生产者封装（confirm / return）、exchange / queue / binding 声明。

## 什么时候用？

- 首次引入 RabbitMQ
- `coding-skill` 检测到 `RabbitMQ`、`amqp`、`@RabbitListener`、`amqp091-go`、`pika`
- 不要因为出现泛化的 `Consumer` / `Producer` 就加载本技能

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `rabbitmq-toolkit [consumer\|producer\|dlq\|topology\|all]` |
| 自动加载 | 检测到 RabbitMQ 生产或消费代码 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `consumer` | ConsumerWrapper + 幂等过滤 |
| `producer` | ProducerWrapper（confirm + 退回） |
| `dlq` | 死信交换机 + 重试队列 |
| `topology` | 队列拓扑集中声明 |
| `all`（默认） | 全部组件 |

支持 Java Spring AMQP、Go amqp091-go、Python pika 等。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| RabbitMQ | **本技能** |
| Kafka | `kafka-toolkit` |
| RocketMQ | `rocketmq-toolkit` |
| 进程内事件 | `eventbus-toolkit` |
| 编码 | `coding-skill` |
