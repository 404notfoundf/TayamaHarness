# Kafka 工具 — kafka-toolkit

> **技能标识**: `kafka-toolkit`
> **使用场景**: 消费者幂等/重试/DLQ、生产者确认与重试、Lag 监控
> **定位**: 业务代码走封装层消费和发送，不手动操作 Kafka 客户端

## 它做什么？

生成 Kafka 基础设施：消费者封装（幂等消费/重试/DLQ）、生产者封装（确认/重试）、Lag 监控。

## 什么时候用？

- 首次引入 Kafka
- `coding-skill` 检测到 `Kafka`、`@KafkaListener`、`kafkaTemplate`

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `kafka-toolkit [consumer\|producer\|dlq\|monitor\|all]` |
| 自动加载 | 检测到 Kafka 生产或消费代码 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `consumer` | ConsumerWrapper + 幂等过滤 |
| `producer` | ProducerWrapper（acks=all + 重试） |
| `dlq` | 死信队列 + 重试 Topic |
| `monitor` | Lag 监控 + 健康检查 |
| `all`（默认） | 全部组件 |

支持 Java Spring Kafka、Go sarama、Python kafka-python 等。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| Kafka | **本技能** |
| RocketMQ | `rocketmq-toolkit` |
| RabbitMQ | `rabbitmq-toolkit` |
| 进程内事件 | `eventbus-toolkit` |
| 编码 | `coding-skill` |
