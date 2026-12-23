# HTTP 客户端工具 — http-client-toolkit

> **技能标识**: `http-client-toolkit`
> **使用场景**: 下游 HTTP 调用需要连接池、超时、重试、熔断、traceId 透传
> **定位**: 业务代码走封装层创建客户端，不直接 `new` HTTP 客户端

## 它做什么？

生成 HTTP 客户端基础设施：连接池、超时三件套（connect/read/write）、指数退避重试、熔断降级、负载均衡、traceId 透传。

## 什么时候用？

- 首次引入下游 HTTP 调用
- `coding-skill` 检测到 `HttpClient`、`RestTemplate`、`OkHttp`、`httpx`、`requests`、`net/http`

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `http-client-toolkit [pool\|retry\|circuit\|loadbalance\|all]` |
| 自动加载 | 检测到 HTTP 客户端代码 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `pool` | 连接池与超时 |
| `retry` | 指数退避重试 |
| `circuit` | 熔断降级 |
| `loadbalance` | 多实例负载均衡 |
| `all`（默认） | 全部组件 |

支持 Java RestTemplate/OkHttp/WebClient、Python httpx/requests、Go net/http/resty。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| 通用 HTTP 客户端 | **本技能** |
| Java OpenFeign | `openfeign-toolkit` |
| gRPC | `grpc-toolkit` |
| 编码 | `coding-skill` |
