# tayama-harness-skills

> 开箱即用的 Harness Engineering 跨语言开发流水线技能包（支持 Java / Python / Go / Rust / Frontend）
>
> 参考 [mattpocock/skills](https://github.com/mattpocock/skills) 的 SKILL.md 体系开发

一键安装：`npx skills@latest add https://github.com/404notfoundf/TayamaHarness.git`

## 什么是 Harness Engineering？

Harness 是一个**人类设计约束、AI 写代码、机器验证**的开发方法论。核心是 **Owner Agent**（应用负责人智能体），它编排 6 阶段流水线：

```
① harnessing → impact-analysis → tech-design → ② coding-skill → ③ unit-test-write → ④ expert-reviewer → human-review-guide → ⑤ unit-test-ci → ⑥ deploy-verify
```

## 快速开始

```bash
# 在任意项目根目录执行
npx skills@latest add https://github.com/404notfoundf/TayamaHarness.git

# 若更习惯 SSH：
# npx skills@latest add git@github.com:404notfoundf/TayamaHarness.git

# 在 AI 对话中键入
/apply-harness
```

### 技能升级（已有 `.harness/` 的项目）

`npx skills` 只更新技能包源，不会改已经渲染好的 `.harness/`。路径随工具而变（Cursor 项目级才是 `.agents/skills/`）：

```bash
npx skills update
# 先确认脚本在哪：npx skills list
# Cursor 项目级：
python .agents/skills/apply-harness/scripts/upgrade-harness.py --yes
# Claude Code 项目级：
# python .claude/skills/apply-harness/scripts/upgrade-harness.py --yes
```

完整步骤、会覆盖什么、找不到脚本怎么办：见 **[技能升级操作手册](docs/upgrade-harness.md)**。

聊天宿主（Kettu / Cursor / OpenMausBot / DS Bot）走 **[Harness Bot](docs/harness-bot.md)**：MCP 为主入口，按同一套 `change.md` 状态机推进。真项目接入清单见 **[使用手册](docs/harness-usage.md)**。

`/apply-harness` 之后，`.harness/skills/` 里是当前语言的技能：非 Java 49 个，Java 54 个。Step 5.5 会尝试注册到当前 AI 工具；斜杠命令弹不出来时再跑 `/install-skill`。Bot / DSH 全局安装看到的是 94 个渲染技能。流水线命令如下：

```bash
# ① 需求分析 — 打磨需求，生成规格说明书
/harnessing

# 编码前 — 扫影响面，写并确认技术方案
/impact-analysis
/tech-design

# ② 编码实现 — 按 AC 列表逐个实现，垂直切片
/coding-skill

# ③ 单测编写 — 为核心逻辑编写单元测试（覆盖率 ≥80%）
/unit-test-write

# ④ 专家评审 — 双轴评审（Spec 匹配 + 规范合规），0 个 🔴 才放行
/expert-reviewer

# 评审后 — 给人 3～5 条意图级核查，确认后才进入 CI
/human-review-guide

# ⑤ CI 门禁 — 机械化执行 review-check + 静态分析 + 竞态 + 架构 + 全量测试；有脚本时落盘 gate-*.md
/unit-test-ci

# ⑥ 部署验证 — 冒烟测试、健康检查、关键链路验证、回滚确认
/deploy-verify
```

> 每个技能完成后，自动进入下一个阶段。遇到 Bug 可用 `/diagnosing-bugs`，需要切换上下文时用 `/handoff`，定期运行 `/arch-review` 做架构体检。

AI 自动检测项目语言与框架（Java / Python / Go / Rust / Frontend，支持 Spring Boot / Spring Cloud Alibaba / Dubbo / Quarkus / Django / FastAPI / TensorFlow / PyTorch / LangChain / Gin / Beego / GoFrame / Kitex / Axum / Actix Web / React / Vue / Angular / Next.js 等 80+ 主流框架和构建工具），生成 `.harness/` 目录：
- **Owner Agent** — 应用负责人智能体（灵魂，定义你是谁、怎么工作）
- **Rules** — 通用规则（SDD-TDD / 开发流程 / 变更定位 / 知识库治理 / 数据库命名 / 运行时可靠性）+ 语言 **编码规范** / **工程结构**
- **Skills** — 业务项目内非 Java 49 个、Java 54 个（39 个跨语言通用 + 10 个语言模板；Java 另有 5 个框架专属）。Bot 渲染资产是 94 个技能
- **Changes** — 变更追踪模板
- **Wiki** — 领域知识库模板
- **CONTEXT.md** — 共享语言机制（AI 与人类间的术语表）
- **Scripts / Hooks** — 确定性门禁脚本与宿主触发器（详见 [门禁层](docs/gate-layer.md)）

## 支持的语言

| 语言 | 支持框架 | 构建工具 | 测试框架 | 代码规范 |
|------|---------|---------|---------|---------|
| **Java** | Spring Boot / Spring Cloud Alibaba / Spring MVC / Quarkus / Micronaut / Vert.x / Dropwizard / Dubbo / Spring AI / Spring AI Alibaba / LangChain4j / Semantic Kernel / AgentScope Java / Genkit Java | Maven / Gradle | JUnit 5 + Mockito | Checkstyle + PMD |
| **Python** | Django / FastAPI / Flask / Tornado / TensorFlow / PyTorch / Keras / scikit-learn / XGBoost / LangChain / LangGraph / CrewAI / PydanticAI / Hugging Face Transformers / OpenAI Agents SDK | pip / Poetry / uv | pytest（Django 用 TestCase） | flake8 + mypy + black |
| **Go** | Gin / go-zero / Echo / Fiber / Chi / Beego / Go-Kit / Go-Kratos / Gorilla Mux / Kitex / Hertz / Iris / Macaron / Tango / GoFrame / LangChainGo / eino / ADK-Go / tRPC-Agent-Go / Genkit / Anyi | go mod | go test + testify | golangci-lint + go vet |
| **Rust** | Axum / Actix Web / Rocket / Warp / Poem / Loco / Salvo / Tauri / Iced / egui / Dioxus / Candle / Burn / tch-rs / ort / rlx-models / ADK-Rust / Blockcell / vLLM | cargo | cargo test + rstest | clippy + rustfmt |
| **Frontend** | Vue 3 / React / Angular / Svelte / Next.js / Nuxt | Vite / Webpack / Angular CLI | Vitest / Jest / Jasmine | ESLint + Prettier |

## 技能清单

| 技能 | 阶段 | 一句话摘要                                                      |
|------|------|------------------------------------------------------------|
| `/install-skill` | 技能注册 | 手动将 `.harness/skills/` 下的技能注册到当前 AI 工具（19+ 主流工具），使斜杠命令立即可用 |
| `/harness-me` | 需求打磨 | 一场"灵魂拷问"式对话，帮你把模糊需求打磨到可落地                                  |
| `/harnessing` | ① 需求分析 | 规格构建、AC 可测试、边界 ≥3；一次只问一个问题，沿决策树推进，输出需求总结卡片 |
| `impact-analysis` | 编码前 | 开工前扫描调用点、配置和测试夹具，产出 impact.md |
| `tech-design` | 编码前 | 写 solution.md。方案确认后才进入 coding-skill |
| `/coding-skill` | ② 编码实现 | 先写失败测试 → 最小实现 → 重构，垂直切片不批量                                 |
| `/unit-test-write` | ③ 单测编写 | 每条 AC 一个测试，覆盖率 ≥80%，不测 happy path                          |
| `/expert-reviewer` | ④ 专家评审 | 双轴评审（Spec + Standards），0 个 🔴 才放行                          |
| `human-review-guide` | 评审后 | 给人 3～5 条意图级核查，确认后才进入 CI |
| `/unit-test-ci` | ⑤ CI 门禁 | 机械化执行，任一检查失败即红灯                                            |
| `/deploy-verify` | ⑥ 部署验证 | "CI 绿"≠"线上可用"，确认健康检查+链路+回滚                                 |
| `/domain-modeling` | 通用辅助 | 主动维护领域模型，术语敲定当场写 CONTEXT.md / ADR                          |
| `/research` | 通用辅助 | 对一手来源调研，结果落 wiki                                           |
| `/resolving-merge-conflicts` | 通用辅助 | 解决 git merge/rebase 冲突，保留双方意图                              |
| `/diagnosing-bugs` | Bug 诊断 | 先建反馈循环再猜原因，6 阶段严谨流程                                        |
| `/handoff` | 上下文交接 | 压缩对话上下文为交接文档，无缝续接                                          |
| `/arch-review` | 架构体检 | 扫描浅模块，生成 Mermaid 报告，逐一打磨                                   |
| `knowledge-aging` | 通用辅助 | 扫 TTL、置信度和与代码不符的知识 |
| `repo-discovery` | 通用辅助 | 用仓库指纹判断需求该进哪个仓库 |
| `onboard-newbie` | 通用辅助 | 用一条最小需求带新人走完流水线 |

### 封装组件技能（21 个，即插即用）

注册后可作为斜杠命令调用；流水线检测到对应技术栈时也会加载。`db-encrypt-toolkit` 按需单独调用。

| 技能 | 领域 | 一句话摘要 |
|------|------|------------|
| `/redis-cache-wrapper` | 缓存 | 多级缓存封装（穿透/击穿/雪崩防护、分布式锁、热 key 探测） |
| `/database-migration-toolkit` | 数据库迁移 | 迁移模板、回滚脚本、数据回填辅助、兼容性检查 |
| `/kafka-toolkit` | 消息中间件 | 消费者封装（幂等/重试/DLQ）、生产者封装、Lag 监控 |
| `/k8s-release-toolkit` | K8s 部署 | Deployment/HPA/探针/灰度发布/回滚检查脚本 |
| `/performance-toolkit` | 性能诊断 | 一键诊断脚本、火焰图采集、GC 分析、慢 SQL 分析、线程 dump |
| `/security-toolkit` | 安全 | 脱敏/加密工具、输入校验、鉴权中间件、日志脱敏、安全配置 |
| `/rocketmq-toolkit` | 消息中间件 | 事务消息（半消息+反查）、顺序消息、延迟消息、DLQ |
| `/rabbitmq-toolkit` | 消息中间件 | 手动 ack、幂等、重试、DLQ、publisher confirm |
| `/grpc-toolkit` | gRPC | 拦截器、deadline、状态码映射、trace 透传、幂等重试 |
| `/http-client-toolkit` | HTTP 调用 | 连接池管理、超时三件套、重试/熔断/负载均衡、traceId 透传 |
| `/logging-toolkit` | 日志 | MDC traceId 自动注入、日志脱敏、动态级别 API、文件策略 |
| `/scheduler-toolkit` | 分布式调度 | 分布式锁调度、任务幂等、补偿机制、控制台 API |
| `/oss-toolkit` | 对象存储 | 统一接口、分片上传/断点续传、图片处理、CDN 刷新 |
| `/excel-toolkit` | Excel | 模板导出、大数据量分批、导入校验、动态列/合并单元格 |
| `/db-encrypt-toolkit` | 数据库加密 | 敏感字段加密方案分诊、方言验证脚本、实施清单 |
| `/eventbus-toolkit` | 事件总线 | 同步/异步事件、事务事件、事件追踪持久化 |
| `/java-code-review` | Java 并发 | 线程池工厂、锁模板、重试模板、限流模板、异步模板 |
| `/spring-api-convention` | Spring API | 统一响应体、全局异常处理、幂等注解、分页工具、traceId 链路 |
| `/mybatis-toolkit` | MyBatis | 通用分页、乐观锁、逻辑删除、自动填充、数据权限、批量操作 |
| `/jpa-toolkit` | JPA | 通用分页、乐观锁、逻辑删除、审计填充、数据权限、批量写入 |
| `/openfeign-toolkit` | OpenFeign | 统一超时、错误解码器、重试、traceId/鉴权拦截器、熔断集成 |

## 核心设计理念

1. **Owner Agent 是灵魂** — 它定义"你是谁、怎么工作、怎么决策"
2. **方法论跨语言通用** — SDD-TDD、6 阶段流水线、变更状态机、人机协同协议
3. **技术栈语言特有** — 编码规范、工程结构、工具链按语言独立
4. **一键迁移** — 在任意项目执行 `/apply-harness` 即可应用完整规范
5. **垂直切片** — 一次只做一个 Red-Green-Refactor 循环，不批量
6. **战争迷雾** — 只规划当前层，下一层做标记，迷雾层不碰

## 项目结构

```
tayama-harness-skills/
├── .claude-plugin/
│   ├── plugin.json                # 插件清单
│   └── marketplace.json           # 插件市场元数据
├── docs/                          # 文档中心（📖 从这里开始学习）
│   ├── README.md                  # 文档索引
│   ├── harness-overview.md        # Harness Engineering 总览
│   ├── upgrade-harness.md         # 技能升级操作手册
│   ├── gate-layer.md              # 确定性门禁层
│   ├── harness-usage.md           # 实际项目落地使用手册
│   ├── harness-principles/        # 门禁脚本原理
│   ├── harness-bot.md             # Harness Bot 启动与接入
│   ├── install-dsh-skills.md      # 全局技能安装脚本
│   ├── article-harness-in-real-project.md  # 真项目体验式说明
│   ├── owner-agent.md             # Owner Agent 概念
│   ├── sdd-tdd.md                 # SDD-TDD 方法论
│   ├── 6-stage-pipeline.md        # 6 阶段流水线
│   ├── change-management.md       # 变更管理
│   ├── figures/                   # 文档示意图
│   ├── articles/                  # 专栏文章
│   ├── skills/                    # 各技能文档
│   └── languages/                 # 各语言规范文档
├── scripts/
│   ├── list-skills.sh             # 列出所有技能
│   ├── sync-version.mjs           # 把 package.json 版本同步到 plugin.json
│   ├── fix-hook-settings.mjs      # 把旧版 hooks 数组配置改成按事件名分组的对象
│   ├── upgrade-harness.py         # 转发到 apply-harness/scripts（本仓库开发用）
│   ├── install-dsh-skills.mjs     # 把渲染技能拍平装进 DSH / Codex / Claude Code
│   ├── start-harness-bot.mjs      # DSH / DS Bot 一键启动
│   ├── start-openmausbot-harness-bot.mjs  # OpenMausBot 一键启动
│   ├── install-dev-profile.mjs    # 写入 DSH dev profile
│   └── docs-tools/                # 专栏 / SVG / PRD 示意图辅助脚本
├── skills/
│   ├── apply-harness/             # ★ 入口技能（/apply-harness）
│   │   └── scripts/upgrade-harness.py   # 已有项目的保守升级（随 npx 分发）
│   ├── install-skill/             # ★ 技能注册（/install-skill）
│   ├── harness-core/              # 核心骨架模板 + 通用技能
│   │   ├── templates/
│   │   │   ├── agents/owner.md    # Owner Agent 模板（参数化）
│   │   │   ├── changes/_TEMPLATE/ # 变更卡/评审/验证模板
│   │   │   ├── wiki/              # 领域知识库模板（含 ADR-FORMAT）
│   │   │   ├── CONTEXT.md         # 领域语言词典模板
│   │   │   ├── CONTEXT-FORMAT.md  # CONTEXT.md 编写规范
│   │   │   ├── scripts/           # 确定性门禁脚本模板
│   │   │   └── hooks/             # 宿主 hooks 模板
│   │   └── skills/                # 技能模板 + 跨语言通用技能
│   │       ├── domain-modeling/   # 领域语言维护
│   │       ├── research/          # 外部事实查证
│   │       ├── resolving-merge-conflicts/ # 合并冲突解决
│   │       ├── arch-review/       # ⚙ 模板化技能（被 apply-harness 渲染）
│   │       ├── coding-skill/      # ⚙ 模板化技能
│   │       ├── deploy-verify/     # ⚙ 模板化技能
│   │       ├── diagnosing-bugs/   # ⚙ 模板化技能
│   │       ├── expert-reviewer/   # ⚙ 模板化技能
│   │       ├── handoff/           # ⚙ 模板化技能
│   │       ├── harness-me/        # ⚙ 模板化技能
│   │       ├── harnessing/        # ⚙ 模板化技能
│   │       ├── unit-test-ci/      # ⚙ 模板化技能
│   │       ├── unit-test-write/   # ⚙ 模板化技能
│   │       ├── redis-cache-wrapper/       # 多级缓存封装
│   │       ├── database-migration-toolkit/ # 数据库迁移工具
│   │       ├── kafka-toolkit/             # Kafka 工具封装
│   │       ├── k8s-release-toolkit/       # K8s 发布工具
│   │       ├── performance-toolkit/       # 性能诊断工具
│   │       ├── security-toolkit/          # 安全工具封装
│   │       ├── rocketmq-toolkit/          # RocketMQ 工具封装
│   │       ├── rabbitmq-toolkit/          # RabbitMQ 工具封装
│   │       ├── grpc-toolkit/              # gRPC 工具封装
│   │       ├── http-client-toolkit/       # HTTP 客户端工具
│   │       ├── logging-toolkit/           # 日志工具
│   │       ├── scheduler-toolkit/         # 分布式调度工具
│   │       ├── oss-toolkit/               # 对象存储工具
│   │       ├── excel-toolkit/             # Excel 工具
│   │       ├── db-encrypt-toolkit/        # 数据库敏感字段加密方案
│   │       └── eventbus-toolkit/          # 事件总线工具
│   ├── harness-java/              # Java 语言规范包（流水线技能由 core 渲染，仅保留专属技能）
│   │   ├── rules/                 # 通用 + 语言规则（含数据库命名规范）
│   │   └── skills/                # 5 个框架专属技能（java-code-review、spring-api-convention、mybatis-toolkit、jpa-toolkit、openfeign-toolkit）
│   ├── harness-python/            # Python 语言规范包（规则 + 参数，技能由 core 渲染）
│   ├── harness-golang/            # Golang 语言规范包（同上）
│   ├── harness-rust/              # Rust 语言规范包（同上）
│   └── harness-front/             # Frontend 语言规范包（同上）
├── apps/harness-bot/              # 聊天宿主入口（MCP + DSH 插件）
├── prd-ingestion-front/           # Harness Flow 前端参考实现
├── prd-ingestion-server/          # Harness Flow 后端参考实现
├── CONTEXT.md                     # 项目共享上下文
├── CHANGELOG.md                   # 变更日志
├── LICENSE                        # MIT 许可证
├── README.md                      # 本文件
└── package.json                   # npm 包配置
```

## 学习路径

建议按以下顺序阅读文档：

1. **[Harness Engineering 总览](docs/harness-overview.md)** — 了解核心概念和哲学
2. **[Owner Agent](docs/owner-agent.md)** — 了解应用负责人智能体
3. **[SDD-TDD 方法论](docs/sdd-tdd.md)** — 了解规格驱动 + 测试驱动开发
4. **[6 阶段流水线](docs/6-stage-pipeline.md)** — 了解完整流水线
5. **[确定性门禁层](docs/gate-layer.md)** — scripts / hooks 与 ②③⑤ 出口
6. **[门禁体系原理](docs/harness-principles/00-overview.md)** — 每个脚本一篇，和实现对账
7. **[实际项目落地使用手册](docs/harness-usage.md)** — 真项目接入与日常推进
8. **[变更管理](docs/change-management.md)** — 了解变更状态机
9. **[技能升级操作手册](docs/upgrade-harness.md)** — 已有项目如何更新技能包
10. **[Harness Bot](docs/harness-bot.md)** — 聊天宿主如何用 MCP 驱动同一套流水线
11. **[技能安装脚本](docs/install-dsh-skills.md)** — DSH / Codex / Claude Code 全局技能安装
12. **语言规范** — 选择你的语言：[Java](docs/languages/java.md) / [Python](docs/languages/python.md) / [Go](docs/languages/golang.md) / [Rust](docs/languages/rust.md) / [Frontend](docs/languages/frontend.md)
13. **各技能文档** — 在 `docs/skills/` 目录下

> 📖 **完整文档中心**: [docs/README.md](docs/README.md)
>
> 参考实现 **Harness Flow**（`prd-ingestion-front` + `prd-ingestion-server`）本地启动：[docs/prd-local-start.md](docs/prd-local-start.md)

## 许可证

MIT
