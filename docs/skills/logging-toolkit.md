# 日志工具 — logging-toolkit

> **技能标识**: `logging-toolkit`
> **使用场景**: MDC traceId、日志脱敏、动态级别、文件滚动策略
> **定位**: 业务代码不手动拼 traceId，也不在日志里手写脱敏

## 它做什么？

生成日志基础设施：MDC traceId 自动注入、配置化日志脱敏、动态日志级别 API、滚动/压缩/保留策略、链路日志格式化。

## 什么时候用？

- 首次引入日志基础设施
- `coding-skill` 阶段始终可加载（日志是所有项目的必选项）

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `logging-toolkit [trace\|desensitize\|dynamic\|strategy\|all]` |
| 自动加载 | `coding-skill` 阶段始终加载 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `trace` | 入口注入 + 出站透传 + 线程池 MDC 传递 |
| `desensitize` | 配置化脱敏规则 |
| `dynamic` | 动态日志级别 |
| `strategy` | 文件滚动/压缩/保留 |
| `all`（默认） | 全部组件 |

支持 Java Logback/Log4j2、Python logging、Go zap。敏感字段至少覆盖手机号、邮箱、身份证、银行卡、Token、密码。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| 日志基础设施 | **本技能** |
| 鉴权与安全脱敏 | `security-toolkit` |
| Spring API traceId | `spring-api-convention` |
| 编码 | `coding-skill` |
