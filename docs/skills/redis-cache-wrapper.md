# 多级缓存封装 — redis-cache-wrapper

> **技能标识**: `redis-cache-wrapper`
> **使用场景**: 穿透/击穿/雪崩防护、分布式锁、本地缓存 + Redis 双级缓存
> **定位**: 业务代码走缓存服务层，不直接 `get/set` Redis 客户端

## 它做什么？

生成多级缓存基础设施：L1 本地 + L2 Redis + L3 DB 回填、分布式锁、热 key 探测。

## 什么时候用？

- 首次引入缓存
- `coding-skill` 检测到 Redis / Memcached / 缓存操作代码

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `redis-cache-wrapper [cache\|lock\|all]` |
| 自动加载 | 检测到缓存中间件或缓存操作 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `cache` | MultiLevelCacheService |
| `lock` | DistributedLock |
| `all`（默认） | 全部组件 |

- 穿透：空值短 TTL + 布隆过滤器
- 击穿：互斥锁只让一个请求重建缓存
- 雪崩：TTL 随机偏移 + Redis 不可用时本地缓存仍可用
- 包路径按语言规范：Java `{basePackage}.cache`，Python `{app}/cache/`，Go `internal/cache/`

## 与相邻技能

| 场景 | 归属 |
|------|------|
| 缓存与分布式锁 | **本技能** |
| 定时任务锁 | `scheduler-toolkit` |
| 编码 | `coding-skill` |
