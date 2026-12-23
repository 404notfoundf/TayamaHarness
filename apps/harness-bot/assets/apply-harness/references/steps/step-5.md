# Step 5: 渲染技能模板 + 复制技能文件

> 来源：apply-harness/SKILL.md；拆分序号 5。仅按需读取本步骤，不要整体加载。


1. **渲染模板化技能**：从 `harness-core/skills/` 读取 10 个流水线技能模板 SKILL.md，替换其中的 `{{PLACEHOLDER}}` 为语言参数表中对应框架参数块的值，写入 `.harness/skills/{lang}/`（唯一事实源，清单见下方「模板化技能清单」）
2. **复制语言包专属技能**：若 `harness-{lang}/skills/` 下存在**专属技能**（语言/框架特有、core 无模板，如 java 的 `java-code-review`、`spring-api-convention`、`mybatis-toolkit`、`jpa-toolkit`、`openfeign-toolkit`），将其目录复制到 `.harness/skills/{lang}/`，并替换其中的 `{{PLACEHOLDER}}`（流水线技能一律以 core 模板渲染为准，语言包不再提供同名覆写）
3. **复制跨语言通用技能**：从 `harness-core/skills/` 复制以下技能到 `.harness/skills/common/`（纯通用，无需渲染）：
    - `domain-modeling` — 领域语言维护
    - `research` — 外部事实查证
    - `resolving-merge-conflicts` — 合并冲突解决
    - `redis-cache-wrapper` — 多级缓存封装
    - `database-migration-toolkit` — 数据库迁移工具
    - `kafka-toolkit` — Kafka 工具封装
    - `k8s-release-toolkit` — K8s 发布工具
    - `performance-toolkit` — 性能诊断工具
    - `security-toolkit` — 安全工具封装
    - `rocketmq-toolkit` — RocketMQ 工具封装
    - `rabbitmq-toolkit` — RabbitMQ 工具封装
    - `grpc-toolkit` — gRPC 工具封装
    - `http-client-toolkit` — HTTP 客户端工具封装
    - `logging-toolkit` — 日志工具封装
    - `scheduler-toolkit` — 分布式调度工具封装
    - `oss-toolkit` — 对象存储工具封装
    - `excel-toolkit` — Excel 工具封装
    - `db-encrypt-toolkit` — 数据库敏感字段加密方案生成器
    - `eventbus-toolkit` — 事件总线工具封装
    - `harness-status` — 变更状态总览（聚合 changes 进度/待办）
    - `harness-loop-run` — 自主收敛循环引擎（编码→测试→评审到 reviewing 停机，等人跑 human-review-guide）
    - `harness-quality` — 质量闸门与报告（真实 check + flow→test + 人签字）
    - `harness-relate` — 变更之间的事后关系链。开工前扫描走 impact-analysis
    - `harness-e2e` — 端到端测试（主链路/降级链路）
    - `harness-db-design` — 数据库设计（表结构/索引/迁移设计）
    - `harness-api-mock` — API Mock 数据生成
    - `harness-refactor` — 重构（行为不变、测试保护、小步）
    - `harness-retro` — 迭代复盘（历史趋势报告）
    - `harness-ship` — 发布工作流（版本/tag/CI/CD，留人确认）
    - `harness-changelog` — 变更日志（可追溯条目）
    - `harness-standard` — 规范库管理（新增/修订/归档/审批）
    - `legacy-bootstrap` — 老系统冷启动（submodule 关联 src/、清洗 SKILL、采访稿）
    - `knowledge-health` — 知识健康检查（重复/冲突/失效链接/无来源结论）
    - `knowledge-aging` — 知识老化扫描（TTL、置信度、与代码不符）
    - `impact-analysis` — 开工前影响面（tech-design 步骤 0）
    - `tech-design` — 技术方案施工图（产出 solution.md）
    - `human-review-guide` — 意图级人工审查（expert-reviewer 之后）
    - `repo-discovery` — 仓库匹配（指纹表，不进六阶段主链）
    - `onboard-newbie` — 新人上手（一条最小需求带教）

4. **清理残留技能目录**：删除 `.harness/skills/{lang}/` 下在本仓库中已不存在的旧技能目录（如旧版本语言包中的 `agents/`、旧版专属技能等），确保 `.harness/skills/` 仅包含当前渲染的技能，无残留文件干扰。

**模板化技能清单**（10 个流水线技能的核心逻辑均来自 `harness-core/skills/` 模板，语言差异通过 `{{PLACEHOLDER}}` 表达；语言包不再维护同名副本）：

| 技能 | 模板位置 |
|------|---------|
| `arch-review` | `harness-core/skills/arch-review/` |
| `coding-skill` | `harness-core/skills/coding-skill/` |
| `deploy-verify` | `harness-core/skills/deploy-verify/` |
| `diagnosing-bugs` | `harness-core/skills/diagnosing-bugs/` |
| `expert-reviewer` | `harness-core/skills/expert-reviewer/` |
| `handoff` | `harness-core/skills/handoff/` |
| `harness-me` | `harness-core/skills/harness-me/` |
| `harnessing` | `harness-core/skills/harnessing/` |
| `unit-test-ci` | `harness-core/skills/unit-test-ci/` |
| `unit-test-write` | `harness-core/skills/unit-test-write/` |

**技能参数说明**——渲染时替换模板中的 `{{PLACEHOLDER}}`：

| 参数 | 说明                                                                                       |
|------|------------------------------------------------------------------------------------------|
| `{{LANG_TAG}}` | 技能名称后缀，如 `-python`、`-java`、`-golang`、`-rust`、`-front` |                                            |
| `{{HARNESS_ME_NAME}}` | harness-me 的 `name`（不含 `/`：`harness-me` / `harness-me-python` / `harness-me-golang` / `harness-me-rust` / `harness-me-front`） |
| `{{HARNESSING_CMD}}` | harnessing 的 `name`（不含 `/`：`harnessing`、`harnessing-python`） |
| `{{BUILD_CMD}}` | 编译命令，如 `mvn compile`、`go build ./...`                                                    |
| `{{TEST_CMD}}` | 测试命令                                                                                     |
| `{{LINT_CMD}}` | 代码规范检查命令                                                                                 |
| `{{FORMAT_CHECK_CMD}}` | 格式检查命令（只检查不改写，如 `black --check .`、`mvn spotless:check`）；空则跳过 |
| `{{SRC_EXT}}` | 源文件扩展名（不含点），供 `unit-test-ci` 扫描 `*.{{SRC_EXT}}`：`java` / `py` / `go` / `rs` / `ts` |
| `{{DEV_CMD}}` | 开发服务器启动命令                                                                                |
| `{{DOCSTYLE}}` | 文档注释风格，如 `Javadoc`、`docstring`、`JSDoc`                                                   |
| `{{FILE_LIMIT}}` | 单文件行数上限                                                                                  |
| `{{ARCH_LAYER}}` | 架构依赖方向描述                                                                                 |
| `{{TEST_NAMING}}` | 测试命名规范                                                                                   |
| `{{MOCK_LIB}}` | Mock 库                                                                                   |
| `{{COV_CMD}}` | 覆盖率检查命令                                                                                  |
| `{{DEBUG_TOOL}}` | 调试工具                                                                                     |
| `{{ARCH_REVIEW_CMD}}` | 架构审查技能 `name`（不含 `/`：`arch-review`、`arch-review-python`） |
| `{{LANGUAGE}}` | 语言名，如 `Java`、`Python`、`Go`、`Rust`、`Frontend`                                  |
| `{{TEST_FRAMEWORK}}` | 测试框架，如 `JUnit 5 + Mockito`                                                          |
| `{{LINT_TOOL}}` | 代码规范检查工具，如 `Checkstyle + PMD`                                                      |
| `{{RACE_DETECT_ARG}}` | 竞态检测参数（无竞态检测能力的语言为 `空`）                                                    |
| `{{VET_CMD}}` | 静态分析命令，如 `go vet ./...`                                                              |
| `{{ASSERT_LIB}}` | 断言库，如 `AssertJ`                                                                          |
| `{{ARCH_TEST_CMD}}` | 架构约束检查命令                                                                              |
| `{{SECURITY_CMD}}` | 安全扫描命令                                                                                |
| `{{INTEGRATION_CMD}}` | 集成测试命令                                                                                |
| `{{RUN_CMD}}` | 启动服务命令                                                                                |
| `{{HEALTH_CHECK_CMD}}` | 健康检查命令                                                                                |
| `{{METRICS_ENDPOINT}}` | 指标端点                                                                                  |
| `{{DEP_CMD}}` | 依赖管理/编译前置命令，如 `mvn dependency:tree`                                                  |
| `{{DEP_RUNNERS}}` | 门禁依赖·运行器清单（空格分隔命令名），如 `mvn`、`npm` |
| `{{DEP_TOOLS}}` | 门禁依赖·可自动安装的独立工具（多行：`gates\|name\|install_cmd`） |
| `{{DEP_PROJECT}}` | 门禁依赖·项目内声明组件（多行：`gates\|name\|file\|probe\|指引`；脚本只探测不改构建文件） |

```
.harness/skills/
├── {lang}/                # 语言特有技能
│   ├── coding-skill/      # 编码实现
│   ├── unit-test-write/   # 单测编写
│   ├── expert-reviewer/   # 专家评审
│   ├── unit-test-ci/      # CI 门禁
│   ├── deploy-verify/     # 部署验证
│   ├── harness-me/        # 需求打磨（可选辅助）
│   ├── harnessing/        # 需求拷问引擎（可选辅助）
│   ├── diagnosing-bugs/   # Bug 诊断（可选辅助）
│   ├── handoff/           # 上下文交接（可选辅助）
│   └── arch-review/       # 架构体检（可选辅助）
└── common/                # 跨语言通用技能
    ├── domain-modeling/           # 领域语言维护（术语敲定当场写 CONTEXT.md / ADR）
    ├── research/                  # 外部事实查证（一手来源，结果落 wiki）
    ├── resolving-merge-conflicts/ # 解决 git merge/rebase 冲突
    ├── redis-cache-wrapper/       # 多级缓存封装（穿透/击穿/雪崩防护 + 分布式锁）
    ├── database-migration-toolkit/ # 数据库迁移工具封装（迁移/回滚/数据回填）
    ├── kafka-toolkit/             # Kafka 工具封装（消费者/DLQ/生产者/Lag 监控）
    ├── k8s-release-toolkit/       # K8s 发布工具封装（Deployment/HPA/探针/灰度/回滚）
    ├── performance-toolkit/       # 性能诊断工具封装（火焰图/GC/慢SQL/线程 dump）
    └── security-toolkit/          # 安全工具封装（脱敏/加密/输入校验/鉴权/日志脱敏）
    ├── rocketmq-toolkit/          # RocketMQ 工具封装（事务消息/顺序消息/DLQ）
    ├── rabbitmq-toolkit/          # RabbitMQ 工具封装（手动 ack/幂等/DLQ）
    ├── grpc-toolkit/              # gRPC 工具封装（拦截器/deadline/trace）
    ├── http-client-toolkit/       # HTTP 客户端工具封装（连接池/超时/重试/熔断）
    ├── logging-toolkit/           # 日志工具封装（traceId/MDC/脱敏/动态级别）
    ├── scheduler-toolkit/         # 分布式调度工具封装（分布式锁/幂等/补偿）
    ├── oss-toolkit/               # 对象存储工具封装（统一接口/分片上传/预签名）
    ├── excel-toolkit/             # Excel 工具封装（模板导出/大数据量/导入校验）
    ├── db-encrypt-toolkit/        # 数据库敏感字段加密方案生成器
    └── eventbus-toolkit/          # 事件总线工具封装（同步/异步/事务事件）
    ├── harness-status/            # 变更状态总览（聚合 changes 进度/待办）
    ├── harness-loop-run/          # 自主收敛循环引擎（编码→测试→评审到 reviewing 停机）
    ├── harness-quality/           # 质量闸门与报告（真实 check + flow→test + 人签字）
    ├── harness-relate/            # 变更之间的事后关系链
    ├── harness-e2e/               # 端到端测试（主链路/降级链路）
    ├── harness-db-design/         # 数据库设计（表结构/索引/约束/迁移设计）
    ├── harness-api-mock/          # API Mock 数据生成（忠于契约）
    ├── harness-refactor/          # 重构（行为不变、测试保护、小步）
    ├── harness-retro/             # 迭代复盘（历史留档聚合趋势报告）
    ├── harness-ship/              # 发布工作流（版本/tag/CI/CD，留人确认）
    ├── harness-changelog/         # 变更日志（可追溯条目）
    ├── harness-standard/          # 规范库管理（新增/修订/归档/审批）
    ├── legacy-bootstrap/          # 老系统冷启动（submodule 关联 src/、清洗 SKILL、采访稿）
    ├── knowledge-health/          # 知识健康检查（重复/冲突/失效链接/无来源结论）
    ├── knowledge-aging/           # 知识老化扫描（TTL、置信度、与代码不符）
    ├── impact-analysis/           # 开工前影响面
    ├── tech-design/               # 技术方案施工图
    ├── human-review-guide/        # 意图级人工审查
    ├── repo-discovery/            # 仓库匹配
    └── onboard-newbie/            # 新人上手
```
