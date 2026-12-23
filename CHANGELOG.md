# Changelog

## Unreleased

- **补齐 Go ORM 映射规则**：`harness-golang/rules/ORM与库表映射.md` 同时覆盖 sqlx 与 GORM（表名、字段 tag、时间戳）。软删除按表和 wiki 选用，不作为每张表的默认必选项。apply 仍整份拷贝该规则；已落地项目需 `--with-rules` 才会覆盖

- **补齐 JPA / RabbitMQ / gRPC 封装**：Java 增加 `jpa-toolkit`，ORM 规则同时覆盖 MyBatis 与 JPA；跨语言增加 `rabbitmq-toolkit`、`grpc-toolkit`。业务项目技能数改为非 Java 49 / Java 54，Bot 渲染 94。`kafka-toolkit` 不再因泛化的 Consumer/Producer 自动加载

- **补齐接入、升级与收口缺口**：Bot `harness_apply` 渲染 `.sh` / hooks 等文本模板，展开 `<br>`，并把「（空）」写成空值；同时写入 `.apply-params.json` 与 `gate-config.json`。`upgrade-harness.py` 补上 6 个 common 技能，并兼容 Bot 的 `skills/go` / `frontend` 目录；缺 `.apply-params.json` 时用语言默认命令补齐占位符。`deploy-verify` 在 `done` 后写 `archive.md`。编码前必须有已确认的 `solution.md`；`human-review-guide` 禁止 AI 代填放行。Bot 未匹配问句默认走状态总览，不再误判为 coding

- **对齐技能门禁与语言包口径**：`unit-test-ci` 进入前核放行的 `human-review.md`；`coding-skill` 文首改为当前流水线；五个语言包补上 `impact-analysis` / `tech-design` / `human-review-guide` 与 rules 数量；封装组件改为可斜杠调用也可按栈加载；补 Java 专属技能与 toolkit 文档页

- **对齐体验文章、注册口径、技能数量与脚本路径**：`article-harness-in-real-project.md` 补上当前流水线；`apply-harness` Step 5.5 先尝试注册，弹不出再跑 `install-skill`；业务项目技能数改为非 Java 47 / Java 51，Bot 渲染仍为 91；专栏辅助脚本迁到 `scripts/docs-tools/`；补 `review-check` 原理篇；不再跟踪 `prd-ingestion-front` 的 `*.tsbuildinfo`

- **整理文档与门禁路径**：原理文档改指向业务项目内 `.harness/scripts/` 与模板源 `skills/harness-core/templates/`；OpenCode 落点统一为 `.opencode/plugins/harness-plugin.ts`；README / CONTEXT / 文档索引补上 `docs/`、使用手册、原理目录与参考实现路径

- **按本仓库口径合入使用手册、门禁原理、Bot 启动脚本与全局技能安装器**：`docs/harness-usage.md`、`docs/harness-principles/`、`docs/harness-bot.md`、`docs/install-dsh-skills.md` 改成 TayamaHarness 品牌、当前流水线和 Java / Python / Go / Rust / Frontend。新增 `install-dsh-skills`、`start-harness-bot`、`start-openmausbot-harness-bot`、`install-dev-profile`。不合宣传稿，不恢复 PHP

- **对齐 Owner Agent、流水线文档与 Bot 宿主说明**：`owner.md`、README 快速开始、6 阶段文档、开发流程规范、`harness-status` 待办建议和学习路径补上 `impact-analysis` / `tech-design` / `human-review-guide`。Bot 补 Kettu / Cursor / Claude Code 可复制的 MCP 配置与通用 MCP 规则；语言检测改走 `assets/detect.json`；`harness_apply` 写明不跑 `install-skill`

- **修正待办口径与语言检测**：`analyzing` 待办先跑 `harnessing`；README 技能清单按主链排序。Python 识别 `uv.lock` / `poetry.lock` 与单独的 `manage.py`；根目录只有弱信号时再看一层子目录，多语言混合则要求显式传入 `language`；`harness_apply` 的 `language` 覆盖自动检测

- **新增 harness-bot**：MCP 为主入口，DSH 插件与 OpenMausBot 模板共用同一套状态机。语言仅 Java / Python / Go / Rust / Frontend。`analyzing` 走 harnessing → impact-analysis → tech-design；进入 coding 前检查 impact.md 与已确认的 solution.md；进入 ci 前检查放行的 human-review.md

- **补齐技能包缺口并校正文档口径**：新增 `impact-analysis`、`tech-design`、`human-review-guide`、`knowledge-aging`、`repo-discovery`、`onboard-newbie`；方案确认后才编码，人工审查确认后才进 CI。技能状态机统一为 `draft → analyzing → … → done`，平台四阶段单独保留。总览补上 Rust

- **补齐 PRD 平台已落地能力的操作闭环**：可行性页可上报失败案例、改状态，并增改停用能力边界；审批门禁触发阶段收成平台四阶段 `drafting` / `reviewing` / `approved` / `completed`

- **补齐合并后的测试、文档与仓库脚本**：看板测试补上文档 store mock，PRD 导入测试等待分块上传；架构与总览文档改成当前页面、控制器和服务；恢复 `sync-version.mjs` / `list-skills.sh`，并增加 `npm run fix:hooks`

- **合入平台边界与缺口对照文档**：按本仓库品牌改写平台/Skill 边界、技能缺口和端到端能力摘录；可行性评估按已落地写法，不新建技能，不合宣传稿

- **PRD 平台合入可行性评估、审批门禁与运营度量**：以本地 `com.tayama` 为底拣选代码、表结构和页面；推进时可行性 `reject` 与审批未通过仍返回 409；保留本地启动文档与 AI 环境变量

- **从 huazai-harness-skills 合并流水线与门禁层**（保留本仓库既有出口）：
  - 新增 `db-encrypt-toolkit`；落地命名须遵守 `数据库命名规范.md`
  - `apply-harness` Step 7.3 生成 `.harness/scripts/` 与 `.harness/hooks/`；参数表补 `DEP_RUNNERS` / `DEP_TOOLS` / `DEP_PROJECT`（无 PHP）
  - ② 保留收尾 V6，并增加独立复核；lint 优先走 `check-style.sh`（不传 change-id）
  - ③ 保留核心覆盖率 ≥80% 与 Step 5.5 出口复核
  - ④ 有 subagent 时必须真实派发双轴；审查范围仍含未提交 + 已提交；动库仍对照数据库命名规范
  - ⑤ 有脚本时经 `harness-gate.sh` 跑 6 项 gate 并落盘 `gate-*.md`，同时保留编译 / 竞态 / 全量测试 / 覆盖率 ≥80%
  - `upgrade-harness.py` 默认更新 skills + scripts + hooks，仍不覆盖 rules
  - hooks 默认 `GATE_STRICT=0`；去掉模板中的 PHP / composer 探测
  - 文档对齐合并后出口：新增 `docs/gate-layer.md`，更新 README、6 阶段流水线、技能说明与升级手册
  - `upgrade-harness.py` 默认按宿主新建或合并 hooks 配置（多宿主并存；Codex 只认 `.codex/`）；合并前备份，校验失败则恢复
  - `harness-loop-run` 遵守 ② V6 / 独立复核、③ 覆盖率 ≥80%、④ 双轴报告；进入 `ci` 前核 `review.md` 的 Spec / Standards

- **移除 PHP 语言支持**：删除 `skills/harness-php/` 语言包、PHP 检测规则与框架参数块，以及 `docs/languages/php.md`；当前支持 Java / Python / Go / Rust / Frontend

- **吸收《AI 驱动研发体系的实践和思考》（淘天集团-营销&交易技术团队）**:
  - 新增机器可读迭代协议模板 `iterations/_TEMPLATE/`（`prd.md` / `solution.md` / `test/design.md` / `test/cases.md` / `test/report.md`），REQ/AC/TC 编号与阶段间接口门禁见 `rules/开发流程规范.md §2.2`
  - 新增 wiki/tech 分层知识库模板（`wiki/_TEMPLATE/知识文件模板.md`、`tech/_TEMPLATE/链路模板.md`）与规则 `知识库治理规则.md`
  - 新增 `动态事实来源.md` 与 `skill-dependencies.json`（公共能力声明依赖而非复制）
  - 新增两个技能：`legacy-bootstrap`（老系统冷启动）、`knowledge-health`（知识健康检查）
  - 6 个流水线技能焊入对新资产的消费点（`harnessing` / `coding-skill` / `unit-test-write` / `expert-reviewer` / `unit-test-ci` / `deploy-verify`）；`archive.md` 落于 `changes/_TEMPLATE/` 作知识回流入口，`harness-ship` 增加发布后回查、`harness-retro` 增加知识回流率与 AI Trace 信号

- **重构：语言包技能单一事实源（方案 A）**:
  - 6 个语言包（java/python/golang/rust/php/front，当时含 PHP）内的 10 个流水线/辅助技能全部收敛到 `harness-core/skills/` 参数化模板，语言包不再维护同名副本，消除 60 份重复文件与内容漂移
  - `harness-core/skills/` 新增 5 个参数化模板：`arch-review`、`deploy-verify`、`expert-reviewer`、`harnessing`、`unit-test-ci`
  - `apply-harness` Step 5 改为「渲染 core 模板 + 复制语言包专属技能」：10 个技能全部由 `harness-core/skills/` 渲染，语言差异通过参数表占位符表达；java 语言包仅保留 4 个框架专属技能（`java-code-review`、`spring-api-convention`、`mybatis-toolkit`、`openfeign-toolkit`）
  - 参数表新增「Frontend 基础参数（通用）」块，并补齐 Java/Python/Go/Rust/PHP 基础参数块缺失键（ARCH_LAYER、TEST_FRAMEWORK、MOCK_LIB 等），当时 6 语言 × 111 个框架块对 29 个模板占位符全覆盖、零缺失
  - 语言特有内容（部署命令、架构审查关注点、自检项等）下沉到各语言包 `rules/`

## 1.3.0 (2025-08-14)

- **新增 Rust 语言支持**:
  - 新增 `skills/harness-rust/` 语言包：基础参数 + 10 个技能 + rules
  - Web 框架: Axum、Actix Web、Rocket、Warp、Poem、Loco、Salvo
  - AI/深度学习: Candle、Burn、tch-rs、ort、rlx-models、ADK-Rust、Blockcell、vLLM
  - 桌面/UI: Tauri、Iced、egui、Dioxus
- **新增 PHP 语言支持**:
  - 新增 `skills/harness-php/` 语言包：基础参数 + 10 个技能 + rules
  - Web/网络框架: Laravel、ThinkPHP、Hyperf、Yii / Yii 3、Workerman、webman、CodeIgniter (CI) / Slim、Phalcon、CakePHP、Symfony2、Yaf、Swoole
  - CMS/电商: WordPress、WooCommerce、Drupal、Joomla、phpcms、dedecms、discuz、Craft CMS、October CMS、OpenCart、GravCMS
  - AI/LLM: Laravel AI SDK、Neuron AI、LLPhant、Prism、PocketFlow PHP、Cognesy Instructor PHP、Papiai
- 参数表新增 Rust/PHP 基础参数 + 各框架差异块
- 检测表新增 Rust（Cargo.toml / 19 框架）与 PHP（composer.json / 29+ 框架）识别规则
- 文档与元数据同步更新：README、CONTEXT、docs/languages/{rust,php}.md、plugin.json、marketplace.json、package.json

## 1.2.0 (2025-08-11)

- **新增 30+ 框架/构建工具识别**:
  - Java: Dubbo、Spring Cloud Alibaba、Spring AI、Spring AI Alibaba、AgentScope Java、LangChain4j、Semantic Kernel、Genkit Java
  - Python: Tornado、TensorFlow、PyTorch、Keras、scikit-learn、XGBoost、Hugging Face Transformers、LangChain、LangGraph、CrewAI、PydanticAI、SmolAgents、OpenAI Agents SDK
  - Go: Beego、Go-Kit、Go-Kratos、Gorilla Mux、Kitex、Hertz、Iris、Macaron、Tango、GoFrame、LangChainGo、Google ADK-Go、cloudwego/eino、tRPC-Agent-Go、Firebase Genkit、Anyi
- 参数表新增差异化参数块（基础参数 + 差异块），50+ 框架参数块在手
- 语言包内部技能全部参数化（8 个核心技能 × 4 语言），使用 {{PLACEHOLDER}} 动态渲染
- 语言文档全面更新，覆盖所有框架
- 检测表新增 50+ 识别规则

## 1.1.0 (2025-08-11)

- 大幅扩展框架/构建工具识别支持
- **Java**: 新增 Spring MVC、Quarkus、Micronaut、Vert.x、Dropwizard 框架 + Gradle 构建工具
- **Python**: 新增 Django 全栈框架 + uv 构建工具
- **Go**: 新增 Echo、Fiber、Chi 框架
- **Frontend**: 新增 React、Angular、Svelte、Next.js、Nuxt 框架 + Webpack/Angular CLI 构建工具
- 参数表重构为按框架独立参数块，自动选择对应参数
- 检测表新增 40+ 识别规则，覆盖主流框架和构建工具
- 语言文档全面更新，列出各语言全部支持框架
- coding-skill 角色描述参数化，支持按检测到的框架动态渲染

## 1.0.0 (2025-06-01)

- 初始发布
- 支持 Java / Python / Go / Frontend 四种语言
- 核心 Harness Engineering 方法论：SDD-TDD、6 阶段流水线
- 包含 5 条规则（编码规范、工程结构、开发流程、运行时可靠性、SDD-TDD 模式）
- 包含 9 个技能（6 流水线 + 3 辅助）
- 变更状态机 + 模板系统
- 共享语言机制（CONTEXT.md）