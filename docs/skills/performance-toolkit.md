# 性能诊断工具 — performance-toolkit

> **技能标识**: `performance-toolkit`
> **使用场景**: CPU 高、内存泄漏、高延迟、慢 SQL、线程 hang
> **定位**: 没有采集数据时，不给出性能优化建议

## 它做什么？

生成性能诊断工具集：一键诊断脚本、火焰图采集、GC 分析、慢 SQL 分析模板、线程 dump 分析模板。

## 什么时候用？

- 超时、OOM、CPU 高、接口慢
- `diagnosing-bugs` 检测到性能相关异常

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `performance-toolkit [diagnose\|flame\|gc\|slow-sql\|thread\|all]` |
| 自动加载 | `diagnosing-bugs` 检测到性能症状 |

## 核心机制

| 子命令 | 工具 |
|--------|------|
| `diagnose` | 一键诊断入口 |
| `flame` | Java async-profiler / Python py-spy / Go pprof |
| `gc` | GC 日志采集与关键指标 |
| `slow-sql` | 慢查询与执行计划 |
| `thread` | 连续 3 次线程 dump，间隔 5s |
| `all`（默认） | 全部工具 |

调用前先确定 PID 或服务名、运行时（JVM / Python / Go / Node.js）和诊断目标。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| 性能采集与分析脚本 | **本技能** |
| Bug 诊断流程 | `diagnosing-bugs` |
