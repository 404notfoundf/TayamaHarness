# gRPC 工具 — grpc-toolkit

> **技能标识**: `grpc-toolkit`
> **使用场景**: 出站/入站 gRPC 需要拦截器、deadline、状态码映射、trace 透传
> **定位**: 业务代码走封装层创建客户端和服务端，不裸 `Dial`

## 它做什么？

生成 gRPC 基础设施：客户端工厂、服务端拦截器、仅对幂等方法重试、业务错误到 status 的映射、trace metadata 透传。

## 什么时候用？

- 首次引入 gRPC
- `coding-skill` 检测到 `grpc`、`.proto`、`ManagedChannel`、`grpc.Dial`、`tonic`、`grpcio`
- HTTP 调用走 `http-client-toolkit`

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `grpc-toolkit [client\|server\|retry\|trace\|all]` |
| 自动加载 | 检测到 gRPC 代码或 `.proto` |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `client` | ClientFactory + 超时 / keepalive / 拦截器 |
| `server` | recover、日志、trace 拦截器 |
| `retry` | 仅幂等 unary 方法重试 |
| `trace` | metadata 透传 traceId |
| `all`（默认） | 全部组件 |

支持 Java grpc-java、Go `google.golang.org/grpc`、Python grpcio、Rust tonic。HTTP 与 gRPC 入口共用同一 service。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| gRPC | **本技能** |
| HTTP 客户端 | `http-client-toolkit` |
| Java OpenFeign | `openfeign-toolkit` |
| 编码 | `coding-skill` |
