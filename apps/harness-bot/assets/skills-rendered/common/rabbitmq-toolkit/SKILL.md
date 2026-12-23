---
name: rabbitmq-toolkit
stage: 组件封装
description: RabbitMQ 工具封装——消费者封装（手动 ack/幂等/重试/DLQ）、生产者封装（confirm/退回）、队列与死信配置
language: common
frameworks: 
tags: rabbitmq,scheduler,toolkit
requires: 
priority: 40
---

# RabbitMQ 工具封装（rabbitmq-toolkit）

## 1. 职责

为项目生成 RabbitMQ 基础设施代码，包括消费者封装（手动 ack、幂等、重试、死信）、生产者封装（publisher confirm / return）、交换机与队列声明。**禁止在业务代码中直接操作 Channel 而不经过封装层**。

## 2. 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `/rabbitmq-toolkit [consumer\|producer\|dlq\|topology\|all]` |
| 自动加载 | coding-skill 阶段检测到 `RabbitMQ` / `amqp` / `@RabbitListener` / `amqp091-go` / `pika` 时 |

Kafka 走 `kafka-toolkit`，RocketMQ 走 `rocketmq-toolkit`。不要因为出现泛化的 `Consumer` / `Producer` 就加载本技能。

## 3. 前置条件

- 项目已识别技术栈（Java Spring AMQP / Go amqp091-go / Python pika 等）
- 已确定目标包路径（按语言规范）
- 已确定 exchange、queue、routing key 和消息格式
- 用户未指定 → 生成全部组件（`all`）

## 4. 工作流程

### Step 1: 确定生成目标

| 子命令 | 组件 | 检测条件 |
|--------|------|---------|
| `consumer` | ConsumerWrapper + 幂等过滤 | 出现 `@RabbitListener` / `basicConsume` |
| `producer` | ProducerWrapper | 出现 `rabbitTemplate.convertAndSend` / `basicPublish` |
| `dlq` | 死信交换机 + 重试队列 | 消费者无异常处理或 DLQ |
| `topology` | exchange / queue / binding 声明 | 队列拓扑散落在业务代码 |
| `all`（默认） | 全部组件 | 首次引入 RabbitMQ |

### Step 2: 生成代码文件

```
# Java 示例
{basePackage}/rabbitmq/
├── consumer/
│   ├── ConsumerWrapper.java         — 消费者封装（手动 ack + 幂等 + 重试 + DLQ）
│   └── IdempotentConsumer.java      — 幂等消费处理器接口
├── producer/
│   └── ProducerWrapper.java         — 生产者封装（confirm + return + 重试）
├── dlq/
│   ├── DeadLetterQueue.java         — 死信处理
│   └── DlqMessage.java              — DLQ 消息结构
└── topology/
    └── RabbitTopology.java          — exchange / queue / binding / DLX 声明

# 其他语言按对应命名规范生成
```

**每个组件的关键实现约束**：

- `ConsumerWrapper`：手动 ack（处理成功再 ack），失败 nack/reject；幂等过滤（去重表 / 业务幂等）；重试有上限，超限入 DLQ
- 禁止 `autoAck=true`；禁止无限 requeue
- `ProducerWrapper`：publisher confirm；mandatory 退回要落日志或本地表；发送失败可重试，次数有上限
- `DeadLetterQueue`：消息含 originalExchange / originalQueue / routingKey / payload / error / retryCount / failedAt / traceId
- `RabbitTopology`：业务队列绑定 DLX；重试队列带 TTL 或延迟插件，由用户确认，不擅自上插件

### Step 3: 生成测试

```
{basePackage}/rabbitmq/
├── consumer/ConsumerWrapperTest.java
├── producer/ProducerWrapperTest.java
├── dlq/DeadLetterQueueTest.java
└── topology/RabbitTopologyTest.java
```

测试要求：
- 消费者：验证幂等过滤、手动 ack、重试上限后入 DLQ
- 生产者：验证 confirm、退回、失败重试
- DLQ：验证消息结构、可重新投递
- 使用 Mock Channel 或 Testcontainers / 嵌入式替身

### Step 4: 验证

1. 编译通过 + 测试通过
2. 检查清单：
   - [ ] 所有消费者经过 `ConsumerWrapper`
   - [ ] 所有生产者经过 `ProducerWrapper`
   - [ ] 手动 ack（非 autoAck）
   - [ ] 重试有上限 + DLQ 兜底
   - [ ] 队列拓扑集中声明

## 5. 输出文件清单

```
{targetPackage}/rabbitmq/
├── consumer/ConsumerWrapper.{java|py|go}
├── consumer/IdempotentConsumer.{java|py|go}
├── producer/ProducerWrapper.{java|py|go}
├── dlq/DeadLetterQueue.{java|py|go}
├── dlq/DlqMessage.{java|py|go}
├── topology/RabbitTopology.{java|py|go}
├── consumer/ConsumerWrapperTest.{java|py|go}
├── producer/ProducerWrapperTest.{java|py|go}
├── dlq/DeadLetterQueueTest.{java|py|go}
└── topology/RabbitTopologyTest.{java|py|go}
```

## 6. 质量门禁

- ✅ 编译通过 + 测试通过
- ✅ 消费者经过封装层
- ✅ 手动 ack
- ✅ 重试有上限 + DLQ
- ✅ 生产者 confirm
- ❌ 禁止 autoAck
- ❌ 禁止无限 requeue
- ❌ 禁止业务代码直接 `basicPublish` / `basicConsume`

## 7. 约束

- ❌ 不擅自创建生产集群上的 vhost / 用户（由运维或 IaC 管理）
- ❌ 不修改已有消费者业务逻辑（只新增封装层）
- ❌ 不引入未确认的客户端版本（项目中已有的优先复用）
- ❌ 不擅自决定序列化方式（JSON / Protobuf 由用户指定）
---
