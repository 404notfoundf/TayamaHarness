# OpenFeign 工具 — openfeign-toolkit

> **技能标识**: `openfeign-toolkit`
> **使用场景**: Spring Cloud OpenFeign 需要统一超时、错误解码、重试、traceId/鉴权拦截、熔断
> **定位**: Java 语言包专属。业务代码不手动注入 traceId 和鉴权头

## 它做什么？

生成 Feign 基础设施：统一超时（connect/read）、ErrorDecoder、指数退避重试、请求/响应拦截器（traceId 透传、Token 自动注入）、Sentinel / Resilience4j 熔断。

## 什么时候用？

- Java + OpenFeign 项目首次引入
- `coding-skill` 检测到 `@FeignClient`、`Feign.Builder`、`feign` 依赖
- `expert-reviewer` 混合加载，也可独立调用

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `openfeign-toolkit [timeout\|decoder\|retry\|interceptor\|circuit\|all]` |
| 自动加载 | 检测到 Feign 客户端 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `timeout` | 全局默认 + 按服务名覆盖 |
| `decoder` | 状态码解码为业务异常，保留原始响应体 |
| `retry` | 仅幂等 GET 重试，最多 3 次 |
| `interceptor` | MDC 注入 `X-Trace-Id`，鉴权头自动注入 |
| `circuit` | 失败率 50% / 窗口 10s / 半开 3 次 |
| `all`（默认） | 全部组件 |

默认包路径 `{basePackage}.feign`。不生成 `@FeignClient` 接口，也不生成注册中心配置。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| OpenFeign 基础设施 | **本技能** |
| 通用 HTTP 客户端 | `http-client-toolkit` |
| 编码 | `coding-skill` |
