# Harness Engineering 技能包文档

> 开箱即用的 Harness Engineering 跨语言开发流水线技能包 — 文档中心
>
> 本仓库同时包含 **PRD 智能解析平台**（Harness Flow）的完整参考实现，该平台是 Harness Engineering 方法论在 PRD 文档处理领域的落地实践。

## 目录

- [Harness Engineering 总览](harness-overview.md) — 核心概念
- [Owner Agent](owner-agent.md) — 应用负责人智能体
- [SDD-TDD 方法论](sdd-tdd.md) — 规格驱动 + 测试驱动
- [6 阶段流水线](6-stage-pipeline.md) — 从需求到交付
- [确定性门禁层](gate-layer.md) — scripts / hooks 与 ②③⑤ 出口
- [实际项目落地使用手册](harness-usage.md) — 真项目接入、日常开发、发布收口、故障排查
- [真项目体验式说明](article-harness-in-real-project.md) — 从图纸到落地的一次跑通
- [门禁体系原理](harness-principles/00-overview.md) — 每个脚本一篇：用途、原理、调用链、报错（含 `review-check`）
- [变更管理](change-management.md) — 状态机与文档模板
- [技能升级操作手册](upgrade-harness.md) — npx 更新源 + 脚本灌进 `.harness/`，并新建或合并宿主 hooks
- [Harness Bot](harness-bot.md) — 聊天宿主入口，MCP 为主，驱动同一套流水线
- [技能安装脚本](install-dsh-skills.md) — 把渲染技能拍平装进 DSH / Codex / Claude Code
- [语言规范](languages/) — 各语言编码标准
- [学习路径](learning-path.md) — 学习目标与方法（知识星球专栏版）
- [吸收清单](absorb-list.md) — 《AI 驱动研发体系的实践和思考》→ 脚手架的吸收规划与实施清单
- [吸收落地使用指南](absorb-usage-guide.md) — 新资产怎么用、如何与 6 阶段流水线联动
- [平台 vs Skill 边界](platform-vs-skill-boundary.md) — 能力归 Harness Flow 还是技能包
- [技能缺口清单](skill-development-roadmap.md) — 已落地的 6 个技能与仍留在平台侧的缺口

## 专栏文章

Harness 方法论与技术实践的深度拆解系列（共 51 篇，图文并茂、内嵌 SVG 图）：

- 📖 [**文章总清单 column-series**](articles/column-series.md) — 四季分类：核心思想 / 命令深度拆解 / 实战与扩展 / 新增技能文档
- 🔗 第一季 核心思想（5 篇）：[工程纪律即架构](articles/column-01-engineering-discipline.md) → [参数化](articles/column-02-parameterization.md) → [自动检测](articles/column-03-autodetect.md) → [apply-harness](articles/column-10-apply-harness.md) → [SDD-TDD](articles/column-51-sdd-tdd.md)
- 🔗 第二季 命令深度拆解（12 篇）：[harnessing](articles/column-04-harnessing.md) → [coding-skill](articles/column-05-coding-skill.md) → [unit-test-write](articles/column-06-unit-test-write.md) → [expert-reviewer](articles/column-07-expert-reviewer.md) → [unit-test-ci](articles/column-22-unit-test-ci.md) → [deploy-verify](articles/column-08-deploy-verify.md) → [domain-modeling](articles/column-23-domain-modeling.md) → [diagnosing-bugs](articles/column-09-diagnosing-bugs.md) → [install-skill](articles/column-11-install-skill.md) → [arch-review](articles/column-14-arch-review-golang.md) → [handoff](articles/column-15-handoff-golang.md) → [harness-me](articles/column-16-harness-me-golang.md)
- 🔗 第三季 实战与扩展（6 篇）：[自定义 Skill](articles/column-17-custom-skill.md) → [新增框架](articles/column-18-new-framework.md) → [迁移实战](articles/column-19-migration.md) → [Change Management](articles/column-20-change-management.md) → [Owner Agent](articles/column-52-owner-agent.md) → [6 阶段流水线](articles/column-53-pipeline.md)
- 🔗 第四季 新增技能文档（28 篇）：[research](articles/column-24-research.md) / [merge-conflicts](articles/column-25-resolving-merge-conflicts.md) / [harness-* 机制](articles/column-26-harness-status.md)（26~29）/ [harness-* 工程](articles/column-30-harness-e2e.md)（30~33）/ [harness-* 治理](articles/column-34-harness-retro.md)（34~37）/ [Toolkit 工具箱](articles/column-38-database-migration-toolkit.md)（38~50）
- 🔗 第五季 AI 驱动研发体系（6 篇）：[演进路径](articles/column-54-evolution.md) → [上下文瓶颈](articles/column-55-context-bottleneck.md) → [本地优先](articles/column-56-local-first.md) → [文件 Wiki](articles/column-57-file-wiki.md) → [共性协同](articles/column-58-common-vs-domain.md) → [Harness 收缩与 FDE](articles/column-59-fde.md)

## 核心概念

| 文档 | 说明 |
|------|------|
| [Harness Engineering 总览](harness-overview.md) | 什么是 Harness、核心哲学、6 阶段流水线概览 |
| [Owner Agent](owner-agent.md) | 应用负责人智能体——流水线的编排者 |
| [SDD-TDD 方法论](sdd-tdd.md) | 规格驱动 + 测试驱动——三层关系与工作模式 |
| [6 阶段流水线](6-stage-pipeline.md) | 从需求到交付的完整流水线，阶段门禁与状态机 |
| [确定性门禁层](gate-layer.md) | scripts / hooks 怎么跑，和 ② V6、③ 覆盖率、⑤ gate 的关系 |
| [实际项目落地使用手册](harness-usage.md) | 真项目接入、hooks 自测、日常推进与卸载 |
| [真项目体验式说明](article-harness-in-real-project.md) | 从图纸到落地的一次跑通，和使用手册互补 |
| [门禁体系原理](harness-principles/00-overview.md) | 每个脚本一篇，和实现对账 |
| [变更管理](change-management.md) | 变更状态机、文档模板、追踪机制 |
| [技能升级操作手册](upgrade-harness.md) | 已有项目如何 `npx skills update` 后再灌 `.harness/`，并处理宿主 hooks |
| [Harness Bot](harness-bot.md) | MCP / DSH / OpenMausBot 怎么启动同一套流水线 |
| [技能安装脚本](install-dsh-skills.md) | DSH / Codex / Claude Code 全局技能安装与清理 |

## 流水线技能

| 阶段 | 技能 | 文档 |
|------|------|------|
| ① 需求分析 | `harnessing` | [文档](skills/harnessing.md) |
| 编码前 | `impact-analysis` | [文档](skills/impact-analysis.md) |
| 编码前 | `tech-design` | [文档](skills/tech-design.md) |
| ② 编码实现 | `coding-skill` | [文档](skills/coding-skill.md) |
| ③ 单元测试编写 | `unit-test-write` | [文档](skills/unit-test-write.md) |
| ④ 专家评审 | `expert-reviewer` | [文档](skills/expert-reviewer.md) |
| 评审后 | `human-review-guide` | [文档](skills/human-review-guide.md) |
| ⑤ CI 门禁 | `unit-test-ci` | [文档](skills/unit-test-ci.md) |
| ⑥ 部署验证 | `deploy-verify` | [文档](skills/deploy-verify.md) |

## 辅助技能

| 技能 | 用途 | 文档 |
|------|------|------|
| `harness-me` | 需求打磨入口 | [文档](skills/harness-me.md) |
| `harnessing` | 需求拷问引擎 | [文档](skills/harnessing.md) |
| `diagnosing-bugs` | Bug 诊断 | [文档](skills/diagnosing-bugs.md) |
| `handoff` | 上下文交接 | [文档](skills/handoff.md) |
| `arch-review` | 架构体检 | [文档](skills/arch-review.md) |
| `domain-modeling` | 领域语言维护 | [文档](skills/domain-modeling.md) |
| `research` | 外部事实查证 | [文档](skills/research.md) |
| `resolving-merge-conflicts` | 解决合并冲突 | [文档](skills/resolving-merge-conflicts.md) |

## 跨语言治理技能（harness-*）

| 技能 | 用途 | 文档 |
|------|------|------|
| `harness-status` | 变更状态总览 | [文档](skills/harness-status.md) |
| `harness-loop-run` | 自主收敛循环引擎 | [文档](skills/harness-loop-run.md) |
| `harness-quality` | 质量闸门与报告 | [文档](skills/harness-quality.md) |
| `harness-relate` | 变更关系链管理 | [文档](skills/harness-relate.md) |
| `harness-e2e` | 端到端测试 | [文档](skills/harness-e2e.md) |
| `harness-db-design` | 数据库设计 | [文档](skills/harness-db-design.md) |
| `harness-api-mock` | API Mock 数据生成 | [文档](skills/harness-api-mock.md) |
| `harness-refactor` | 重构 | [文档](skills/harness-refactor.md) |
| `harness-retro` | 迭代复盘 | [文档](skills/harness-retro.md) |
| `harness-ship` | 发布工作流 | [文档](skills/harness-ship.md) |
| `harness-changelog` | 变更日志维护 | [文档](skills/harness-changelog.md) |
| `harness-standard` | 规范库管理 | [文档](skills/harness-standard.md) |
| `legacy-bootstrap` | 老系统冷启动（submodule/清洗/采访稿） | [文档](skills/legacy-bootstrap.md) |
| `knowledge-health` | 知识健康检查（重复/冲突/失效链接） | [文档](skills/knowledge-health.md) |
| `knowledge-aging` | 知识老化扫描（TTL、置信度、与代码不符） | [文档](skills/knowledge-aging.md) |
| `impact-analysis` | 开工前影响面 | [文档](skills/impact-analysis.md) |
| `tech-design` | 技术方案施工图 | [文档](skills/tech-design.md) |
| `human-review-guide` | 意图级人工审查 | [文档](skills/human-review-guide.md) |
| `repo-discovery` | 仓库匹配 | [文档](skills/repo-discovery.md) |
| `onboard-newbie` | 新人上手 | [文档](skills/onboard-newbie.md) |

## 初始化技能

| 技能 | 用途 | 文档 |
|------|------|------|
| `apply-harness` | 一键应用 Harness 开发规范 | [文档](skills/apply-harness.md) |
| `install-skill` | 注册技能到当前 AI 工具 | [文档](skills/install-skill.md) |
| （脚本）升级 | 已有 `.harness/` 的保守升级，并新建或合并宿主 hooks | [操作手册](upgrade-harness.md) |

## 工具包技能

注册后可作为斜杠命令调用；流水线检测到对应技术栈时也会加载。

| 技能 | 说明 | 文档 |
|------|------|------|
| `database-migration-toolkit` | 数据库迁移模板与回滚 | [文档](skills/database-migration-toolkit.md) |
| `eventbus-toolkit` | 事件总线封装 | [文档](skills/eventbus-toolkit.md) |
| `db-encrypt-toolkit` | 数据库敏感字段加密方案 | [文档](skills/db-encrypt-toolkit.md) |
| `excel-toolkit` | Excel 导入导出 | [文档](skills/excel-toolkit.md) |
| `grpc-toolkit` | gRPC 拦截器与 deadline | [文档](skills/grpc-toolkit.md) |
| `http-client-toolkit` | HTTP 客户端连接池与重试 | [文档](skills/http-client-toolkit.md) |
| `k8s-release-toolkit` | K8s 发布与灰度 | [文档](skills/k8s-release-toolkit.md) |
| `kafka-toolkit` | Kafka 生产消费封装 | [文档](skills/kafka-toolkit.md) |
| `logging-toolkit` | 日志脱敏与 MDC traceId | [文档](skills/logging-toolkit.md) |
| `oss-toolkit` | 对象存储统一接口 | [文档](skills/oss-toolkit.md) |
| `performance-toolkit` | 性能诊断工具 | [文档](skills/performance-toolkit.md) |
| `redis-cache-wrapper` | 多级缓存防护 | [文档](skills/redis-cache-wrapper.md) |
| `rabbitmq-toolkit` | RabbitMQ 生产消费封装 | [文档](skills/rabbitmq-toolkit.md) |
| `rocketmq-toolkit` | RocketMQ 事务消息 | [文档](skills/rocketmq-toolkit.md) |
| `scheduler-toolkit` | 分布式调度 | [文档](skills/scheduler-toolkit.md) |
| `security-toolkit` | 安全脱敏与鉴权 | [文档](skills/security-toolkit.md) |
| `java-code-review` | Java 并发编程工具封装 | [文档](skills/java-code-review.md) |
| `spring-api-convention` | Spring API 规范封装 | [文档](skills/spring-api-convention.md) |
| `mybatis-toolkit` | MyBatis 工具封装 | [文档](skills/mybatis-toolkit.md) |
| `jpa-toolkit` | JPA 工具封装 | [文档](skills/jpa-toolkit.md) |
| `openfeign-toolkit` | OpenFeign 工具封装 | [文档](skills/openfeign-toolkit.md) |

详见 [工具包技能总览](skills/toolkit-skills.md)。

## 语言规范

| 语言 | 基线规范 | 文档 |
|------|---------|------|
| Java | 阿里巴巴 Java 开发手册 + Spring Boot | [文档](languages/java.md) |
| Python | PEP 8 + Google Style + Flask/FastAPI | [文档](languages/python.md) |
| Go | Go Code Review + Uber Style + go-zero/Gin | [文档](languages/golang.md) |
| Rust | Rustfmt + Clippy 严格模式 + Axum/Actix Web | [文档](languages/rust.md) |
| Frontend | Vue 3 + TypeScript 严格模式 + Vite | [文档](languages/frontend.md) |

---

## PRD 智能解析平台（Harness Flow）

本仓库包含 **PRD 智能解析平台** 的完整参考实现，作为 Harness Engineering 方法论在 PRD 文档解析领域的落地实践。

### 架构设计

| 文档 | 说明 |
|------|------|
| [系统架构图](arch/01-项目架构设计.svg) | 前后端架构、服务分层、外部依赖 |
| [4 文档拆分算法](arch/02-4文档拆分核心算法设计.svg) | 三层混合解析策略：模板 → LLM → 章节算法 |
| [Change 算法](arch/03-change核心算法设计.svg) | ChangeComposer 合成器 + 流水线生命周期 |
| [4 文档拆分算法详解](4-document-split-algorithm.md) | 章节树构建、分类器加权评分、提取器实现细节 |
| [Change 算法详解](change-core-algorithm.md) | ChangeComposer 8 模块、流水线推进、看板映射 |
| [平台架构详解](prd-platform-architecture.md) | 架构设计文档（文字版） |
| [平台 vs Skill 边界](platform-vs-skill-boundary.md) | 可行性、审批、度量归平台；仓库内流水线归技能包 |
| [端到端能力对照清单](ok-platform-feature-list.md) | 《别只盯着 AI Coding》摘录，不是已实现功能表 |

### 使用指南

| 文档 | 说明 |
|------|------|
| [本地启动](prd-local-start.md) | front + server 如何起、环境变量、验证 |
| [使用教程](prd-usage-tutorial.md) | 图文并茂的完整使用教程（2000+ 字） |
| [API 接口文档](prd-platform-api.md) | 后端 REST API 完整参考 |
| [变更管理（PRD 平台）](change-management-prd.md) | PRD 平台的变更管理、流水线、看板机制 |

### 流程截图

系统各页面截图见 [`docs/flow/`](flow/) 目录，共 17 张截图覆盖所有核心页面。