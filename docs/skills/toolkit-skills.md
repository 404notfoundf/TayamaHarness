# 工具包技能（Toolkit Skills）

> 这些技能既可以由流水线在检测到对应技术栈时加载，也可以在 `install-skill` 注册后作为斜杠命令单独调用。
> 技能本体在 `skills/harness-core/skills/`；Java 专属技能在 `skills/harness-java/skills/`。

## 列表

| 工具包 | 说明 | 文档 |
|--------|------|------|
| `database-migration-toolkit` | 数据库迁移——迁移模板、回滚脚本、数据回填辅助、兼容性检查模板 | [文档](database-migration-toolkit.md) |
| `eventbus-toolkit` | 事件总线——同步/异步事件、事务事件、事件追踪、事件总线配置 | [文档](eventbus-toolkit.md) |
| `db-encrypt-toolkit` | 数据库敏感字段加密——能力分诊、方言验证脚本、实施/回滚清单 | [文档](db-encrypt-toolkit.md) |
| `excel-toolkit` | Excel 工具——模板导出（填充+样式）、大数据量分批导出（SXSSF）、导入校验、动态列/合并单元格 | [文档](excel-toolkit.md) |
| `grpc-toolkit` | gRPC 工具——拦截器、deadline、状态码映射、trace 透传、幂等重试 | [文档](grpc-toolkit.md) |
| `http-client-toolkit` | HTTP 客户端——连接池管理、超时三件套、重试（指数退避）、熔断降级、负载均衡、traceId 透传 | [文档](http-client-toolkit.md) |
| `k8s-release-toolkit` | K8s 发布——Deployment 模板、HPA 配置、探针模板、灰度发布策略、回滚检查脚本 | [文档](k8s-release-toolkit.md) |
| `kafka-toolkit` | Kafka 工具——消费者封装（幂等消费/重试/DLQ）、生产者封装（确认/重试）、监控指标 | [文档](kafka-toolkit.md) |
| `logging-toolkit` | 日志工具——MDC traceId 自动注入、日志脱敏（配置化规则）、动态日志级别、日志文件策略 | [文档](logging-toolkit.md) |
| `oss-toolkit` | 对象存储——统一接口（上传/下载/删除/预签名URL）、分片上传/断点续传、图片处理、CDN 刷新 | [文档](oss-toolkit.md) |
| `performance-toolkit` | 性能诊断——诊断脚本、火焰图分析、GC 分析、慢 SQL 分析、线程 dump 分析模板 | [文档](performance-toolkit.md) |
| `redis-cache-wrapper` | 多级缓存——穿透/击穿/雪崩防护、分布式锁、本地缓存 + Redis 双级缓存 | [文档](redis-cache-wrapper.md) |
| `rabbitmq-toolkit` | RabbitMQ 工具——手动 ack、幂等、重试、DLQ、publisher confirm | [文档](rabbitmq-toolkit.md) |
| `rocketmq-toolkit` | RocketMQ 工具——事务消息（半消息+反查）、顺序消息、延迟消息、重试/DLQ | [文档](rocketmq-toolkit.md) |
| `scheduler-toolkit` | 分布式调度——分布式锁调度、任务幂等、失败重试、执行记录、手动触发/暂停/恢复 | [文档](scheduler-toolkit.md) |
| `security-toolkit` | 安全工具——脱敏/加密工具、输入校验框架、鉴权模板、日志脱敏、安全配置 | [文档](security-toolkit.md) |

## Java 框架专属技能

| 技能 | 说明 | 文档 |
|------|------|------|
| `java-code-review` | Java 并发编程工具封装（线程池工厂、锁、重试、限流、异步） | [文档](java-code-review.md) |
| `spring-api-convention` | Spring API 规范封装（统一响应、全局异常、幂等、分页、traceId） | [文档](spring-api-convention.md) |
| `mybatis-toolkit` | MyBatis 工具封装（分页、乐观锁、逻辑删除、自动填充、数据权限、批量） | [文档](mybatis-toolkit.md) |
| `jpa-toolkit` | JPA 工具封装（分页、乐观锁、逻辑删除、审计填充、数据权限、批量） | [文档](jpa-toolkit.md) |
| `openfeign-toolkit` | OpenFeign 工具封装（超时、错误解码、重试、拦截器、熔断） | [文档](openfeign-toolkit.md) |

## 调用机制

注册完成后，可以直接跑对应斜杠命令。流水线技能（`coding-skill`、`arch-review` 等）在检测到项目使用了对应技术栈时，也会把这些技能加载进上下文。

例如：
- Java：`pom.xml` 含 `mybatis-spring-boot-starter` → `mybatis-toolkit`；含 `spring-boot-starter-data-jpa` → `jpa-toolkit`；含 `spring-kafka` → `kafka-toolkit`；含 `spring-boot-starter-amqp` → `rabbitmq-toolkit`；`application.yml` 含 `redis` → `redis-cache-wrapper`
- Python：`requirements.txt` / `pyproject.toml` 含 `redis`、`kafka`、`pika`、`grpcio`、`celery` 等对应依赖时加载同名 toolkit
- Go：`go.mod` 含 `go-redis`、`sarama`、`amqp091-go`、`google.golang.org/grpc` 等对应依赖时加载同名 toolkit
- Rust / Frontend：按 `Cargo.toml` / `package.json` 里的对应依赖加载

`db-encrypt-toolkit` 按需单独调用，不进流水线自动加载。
