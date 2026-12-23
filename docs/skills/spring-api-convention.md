# Spring API 规范 — spring-api-convention

> **技能标识**: `spring-api-convention`
> **使用场景**: Spring Boot 项目需要统一响应、全局异常、幂等、分页、traceId
> **定位**: Java 语言包专属。Controller 不直接返回裸 `Map` 或 `ResponseEntity`

## 它做什么？

生成 API 规范基础设施：`ApiResponse`、错误码枚举、全局异常处理、`@Idempotent` 注解与切面、分页请求/响应、traceId 过滤器。

## 什么时候用？

- Spring Boot 项目首次引入 API 规范
- `coding-skill` 检测到 `@RestController` / `@RequestMapping` 且没有 `ApiResponse`
- `expert-reviewer` 混合加载，也可独立调用

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `spring-api-convention [response\|exception\|idempotent\|pagination\|trace\|all]` |
| 自动加载 | 检测到 REST Controller 且缺少统一响应 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `response` | ApiResponse + ErrorCode（HTTP 码与业务码 10001+ 分段） |
| `exception` | GlobalExceptionHandler |
| `idempotent` | Redis SET NX + SpEL key |
| `pagination` | page 从 1 开始，size 默认 20 最大 100，sort 白名单 |
| `trace` | 从 `X-Trace-Id` 读取或生成，响应头回写，MDC 清理 |
| `all`（默认） | 全部五个组件 |

默认包路径 `{basePackage}.api`。幂等需要 Redis，技能只提示用户自行加依赖。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| Spring API 基础设施 | **本技能** |
| 日志 traceId | `logging-toolkit` |
| 编码 | `coding-skill` |
