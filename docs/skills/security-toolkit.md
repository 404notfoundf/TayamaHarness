# 安全工具 — security-toolkit

> **技能标识**: `security-toolkit`
> **使用场景**: 脱敏、加密、输入校验、鉴权、日志脱敏、安全配置
> **定位**: 业务代码不手写敏感信息脱敏和鉴权分支

## 它做什么？

生成安全基础设施：脱敏工具、加密工具、输入校验框架、鉴权中间件、日志脱敏、安全配置。

## 什么时候用？

- 首次引入安全基础设施
- `coding-skill` 阶段始终可加载（安全组件是每个项目的必选项）

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `security-toolkit [desensitize\|crypto\|validation\|auth\|audit\|all]` |
| 自动加载 | `coding-skill` 阶段始终加载 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `desensitize` | 接口与展示脱敏 |
| `crypto` | 密码/Token/密钥存储 |
| `validation` | XSS / SQL 注入 / 参数校验 |
| `auth` | 鉴权中间件与 Token |
| `audit` | 日志脱敏 + 安全配置 |
| `all`（默认） | 全部组件 |

## 与相邻技能

| 场景 | 归属 |
|------|------|
| 安全基础设施 | **本技能** |
| 日志脱敏与 traceId | `logging-toolkit` |
| 库表字段加密方案 | `db-encrypt-toolkit` |
| 编码 | `coding-skill` |
