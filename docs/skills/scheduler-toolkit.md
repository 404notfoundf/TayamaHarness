# 分布式调度工具 — scheduler-toolkit

> **技能标识**: `scheduler-toolkit`
> **使用场景**: 分布式锁调度、任务幂等、失败重试、执行记录、手动触发/暂停/恢复
> **定位**: 没有分布式锁保护时，禁止执行定时任务

## 它做什么？

生成分布式任务调度基础设施：分布式锁防重复执行、去重表幂等、失败重试与补偿、执行记录（开始/结束/耗时/结果）、手动触发/暂停/恢复 API。

## 什么时候用？

- 首次引入定时任务
- `coding-skill` 检测到 `@Scheduled`、`@SchedulerLock`、`cron`、`CronJob`、`robfig/cron`

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `scheduler-toolkit [task\|lock\|retry\|console\|all]` |
| 自动加载 | 检测到定时任务代码 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `task` | 任务基类（锁 → 执行 → 记录 → 异常处理） |
| `lock` | Redis / 数据库分布式锁 |
| `retry` | 最大次数 + 补偿扫描 |
| `console` | 手动触发/暂停/恢复 |
| `all`（默认） | 全部组件 |

支持 Spring `@Scheduled`、Quartz、XXL-Job、Python APScheduler、Go robfig/cron。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| 定时任务基础设施 | **本技能** |
| 通用分布式锁 | `redis-cache-wrapper` |
| 编码 | `coding-skill` |
