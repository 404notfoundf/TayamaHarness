---
name: grpc-toolkit
stage: 组件封装
description: gRPC 工具封装——客户端/服务端拦截器、deadline、状态码映射、trace 透传、幂等重试
language: common
frameworks: 
tags: grpc,http,logging,observability,scheduler,toolkit
requires: 
priority: 40
---

# gRPC 工具封装（grpc-toolkit）

## 1. 职责

为项目生成 gRPC 基础设施代码，包括客户端与服务端拦截器、deadline、状态码映射、trace 透传、仅对幂等方法重试。**禁止在业务代码中直接 `Dial` / 裸建 Server 而不经过封装层**。HTTP 调用走 `http-client-toolkit`，不要用本技能包一层 HTTP。

## 2. 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `/grpc-toolkit [client\|server\|retry\|trace\|all]` |
| 自动加载 | coding-skill 阶段检测到 `grpc` / `.proto` / `ManagedChannel` / `grpc.Dial` / `tonic` / `grpcio` 时 |

## 3. 前置条件

- 项目已识别技术栈（Java grpc-java / Go google.golang.org/grpc / Python grpcio / Rust tonic）
- 已确定目标包路径（按语言规范）
- 已有或即将新增 `.proto` 契约
- 用户未指定 → 生成全部组件（`all`）

## 4. 工作流程

### Step 1: 确定生成目标

| 子命令 | 组件 | 检测条件 |
|--------|------|---------|
| `client` | ClientFactory + 拦截器 | 出站 gRPC 无统一 Dial / Channel |
| `server` | Server 拦截器 | 入站无统一恢复、日志、鉴权入口 |
| `retry` | 幂等重试 | 外部调用无重试或对非幂等方法重试 |
| `trace` | trace 透传 | metadata 无 traceId |
| `all`（默认） | 全部组件 | 首次引入 gRPC |

### Step 2: 生成代码文件

```
# Go 示例
internal/grpc/
├── client/
│   ├── ClientFactory.go          — 统一 Dial（超时、keepalive、拦截器链）
│   └── TraceClientInterceptor.go — 写入 outgoing metadata
├── server/
│   ├── RecoverInterceptor.go     — panic 恢复
│   └── TraceServerInterceptor.go — 读取 incoming metadata
├── retry/
│   └── IdempotentRetry.go        — 仅幂等方法重试
└── status/
    └── StatusMapper.go           — 业务错误映射到 gRPC status

# 其他语言按对应命名规范生成
```

**每个组件的关键实现约束**：

- Client：必须带 deadline / timeout，默认 unary 超时 3～10s，可配置；禁止无超时调用
- keepalive 参数可配置，禁止用过短 ping 打满连接
- 拦截器顺序：trace → 日志 → 鉴权 → 重试；业务 handler 保持薄，规则留在 service（对照语言包 `工程结构.md`）
- 重试：仅对明确幂等的 unary 方法；`UNAVAILABLE` / 连接失败可重试，`INVALID_ARGUMENT` / `NOT_FOUND` 不重试
- 状态码：业务错误映射到 `InvalidArgument` / `NotFound` / `FailedPrecondition` / `Internal`，禁止一律 `Unknown`
- trace：从上下文取 traceId，写入 metadata `x-trace-id`（或项目已有键名）
- HTTP 与 gRPC 两套入口共用同一 service，禁止复制业务规则

### Step 3: 生成测试

```
internal/grpc/
├── client/ClientFactoryTest.go
├── retry/IdempotentRetryTest.go
├── status/StatusMapperTest.go
└── server/TraceServerInterceptorTest.go
```

测试要求：
- 客户端：验证超时生效、拦截器注入 metadata
- 重试：验证幂等方法重试、非幂等不重试、不可重试状态码立即返回
- 状态码：验证业务错误映射
- 使用 bufconn / in-process server，不依赖真实网络

### Step 4: 验证

1. 编译通过 + 测试通过
2. 检查清单：
   - [ ] 所有出站调用经过 ClientFactory
   - [ ] 每次调用都有 deadline
   - [ ] 重试仅对幂等方法
   - [ ] 服务端有 recover 与 trace 拦截器
   - [ ] HTTP 与 gRPC 不复制业务规则

## 5. 输出文件清单

```
{targetPackage}/grpc/
├── client/ClientFactory.{java|py|go|rs}
├── client/TraceClientInterceptor.{java|py|go|rs}
├── server/RecoverInterceptor.{java|py|go|rs}
├── server/TraceServerInterceptor.{java|py|go|rs}
├── retry/IdempotentRetry.{java|py|go|rs}
├── status/StatusMapper.{java|py|go|rs}
├── client/ClientFactoryTest.{java|py|go|rs}
├── retry/IdempotentRetryTest.{java|py|go|rs}
└── status/StatusMapperTest.{java|py|go|rs}
```

## 6. 质量门禁

- ✅ 编译通过 + 测试通过
- ✅ 出站调用经过封装层
- ✅ 每次调用有 deadline
- ✅ 重试仅对幂等方法
- ✅ trace 自动透传
- ❌ 禁止无超时的 `Dial` / stub 调用
- ❌ 禁止对非幂等方法自动重试
- ❌ 禁止 HTTP 与 gRPC 各写一套业务规则

## 7. 约束

- ❌ 不生成 `.proto` 业务契约（由接口设计 / wiki `接口协议.md` 给出）
- ❌ 不修改已有 handler 业务逻辑（只新增拦截器与工厂）
- ❌ 不引入未确认的 gRPC 版本（项目中已有的优先复用）
- ❌ 不把本技能用于普通 HTTP / OpenFeign 调用
---
