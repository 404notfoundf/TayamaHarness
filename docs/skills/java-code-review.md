# Java 并发编程工具 — java-code-review

> **技能标识**: `java-code-review`
> **使用场景**: Java 项目需要线程池工厂、锁模板、重试/限流/熔断/批量并行
> **定位**: Java 语言包专属。禁止直接 `new ThreadPoolExecutor()` 或使用 `Executors` 默认工厂

## 它做什么？

生成生产级并发基础设施：线程池工厂（带监控 + 优雅关闭）、本地锁与 Redis 分布式锁统一接口、并发操作模板（重试/限流/熔断/批量并行）。

## 什么时候用？

- Java 项目首次引入并发基础设施
- `coding-skill` 检测到 `ThreadPoolExecutor`、`Executors`、`synchronized`、`Lock`
- `expert-reviewer` 混合加载，也可独立调用

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `java-code-review [threadpool\|lock\|concurrent\|all]` |
| 自动加载 | 检测到线程池或锁代码 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `threadpool` | ThreadPoolFactory，禁止无限队列 |
| `lock` | LockTemplate + RedisLockTemplate（Lua 释放 + 看门狗） |
| `concurrent` | 指数退避重试、限流、滑动窗口熔断 |
| `all`（默认） | 全部组件 |

默认包路径 `{basePackage}.concurrent`。生成后跑编译和单测。

## 约束

- 不生成与并发无关的工具类
- 不擅自引入 Redisson，除非项目已有
- 监控对接预留 SPI，由用户选择实现

## 与相邻技能

| 场景 | 归属 |
|------|------|
| Java 并发基础设施 | **本技能** |
| 通用缓存锁 | `redis-cache-wrapper` |
| 编码 | `coding-skill` |
