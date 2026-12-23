# 一键应用 Harness — apply-harness

> **技能标识**: `apply-harness`
> **使用场景**: 在新项目初始化 Harness 开发规范体系

## 它做什么？

在任意项目根目录执行此命令，自动检测项目语言、框架与构建工具，生成 `.harness/` 目录（含 Owner Agent、规则、技能、变更追踪、领域知识库、确定性门禁脚本与 hooks）。

## 支持的语言和框架

| 语言 | 框架检测（部分） | 构建工具 |
|------|----------------|---------|
| Java | Spring Boot / Quarkus / Micronaut / Vert.x / Dropwizard / Spring MVC / Dubbo / Spring Cloud Alibaba / Spring AI / LangChain4j / Semantic Kernel / AgentScope Java / Genkit Java | Maven / Gradle |
| Python | Django / FastAPI / Flask / Tornado / TensorFlow / PyTorch / LangChain / LangGraph / CrewAI / PydanticAI / SmolAgents / OpenAI Agents SDK | pip / poetry / uv |
| Go | Gin / go-zero / Echo / Fiber / Chi / Beego / Go-Kit / Go-Kratos / Kitex / Hertz / Iris / GoFrame / LangChainGo / eino / ADK-Go / Genkit / Anyi | go mod |
| Rust | Axum / Actix Web / Rocket / Warp / Poem / Loco / Salvo / Tauri / Iced / egui / Dioxus / Candle / Burn / tch-rs / ort / ADK-Rust / vLLM | cargo |
| Frontend | Vue 3 / React / Angular / Svelte / Next.js / Nuxt | npm / pnpm / yarn |

## 工作流程

### Step 1: 检测项目语言与框架

扫描项目根目录特征文件，按优先级检测语言、框架和构建工具。支持 120+ 主流框架。

### Step 2: 读取项目名称

从 `pom.xml` / `go.mod` / `Cargo.toml` / `package.json` / `pyproject.toml` 等文件读取项目名称。

### Step 3: 渲染 Owner Agent

将 `harness-core/templates/agents/owner.md` 参数化渲染，生成 `.harness/agents/owner.md`。

### Step 4: 复制规则文件

- 从 `harness-core/rules/` 复制通用规则（SDD-TDD、开发流程、变更定位、知识库治理、数据库命名、运行时可靠性）
- 从 `harness-{lang}/rules/` 复制语言特有规则（编码规范、工程结构；若有则含 ORM 映射）
- **工程结构.md** 整份拷贝（默认树 + 全部附录），apply 时不按框架裁文件

### Step 5: 渲染技能模板 + 复制技能文件

- 从 `harness-core/skills/` 渲染 10 个流水线/辅助技能模板
- 复制语言包专属技能（如 `java-code-review`、`spring-api-convention` 等）
- 复制跨语言通用技能到 `.harness/skills/common/`
- 业务项目落地后：非 Java 为 49 个技能，Java 为 54 个（多 5 个框架专属技能）

### Step 5.5: 检测当前 AI 工具并注册技能

把 `.harness/skills/` 下的技能注册到当前 AI 工具可识别的技能目录，使斜杠命令可用。检测失败或命令仍弹不出来时，再跑 `/install-skill`。Bot 的 `harness_apply` 只写 `.harness/`，不跑这一步。

### Step 6: 创建变更追踪目录

创建 `.harness/changes/` 与可选的 `.harness/iterations/_TEMPLATE/`。

### Step 7: 初始化领域知识库

复制 wiki / tech 模板（含 `_TEMPLATE`）。

### Step 7.1: 初始化共享语言上下文

复制 `CONTEXT.md` 与 `CONTEXT-FORMAT.md`。

### Step 7.2: 初始化动态事实来源与公共能力依赖声明

复制 `动态事实来源.md` 与 `skill-dependencies.json`。

### Step 7.3: 初始化确定性门禁层

生成 `.harness/scripts/` 与 `.harness/hooks/`，写入 `gate-config.json`（覆盖率阈值默认 80），并把渲染参数写入 `.apply-params.json`。按检测到的 Claude Code / Gemini / Codex / Cline / OpenCode 新建或合并宿主 hooks；Codex 只认 `.codex/` 目录。hooks 默认只提示；`GATE_STRICT=1` 才硬拦截。Cursor 等无动作级 hooks 的工具只装 scripts。详见 [门禁层](../gate-layer.md)。

## 约束

- ❌ 禁止修改已存在的 `.harness/` 内容（除非用户明确要求覆盖）
- ❌ 禁止在检测到多语言时擅自选择
- ✅ 如果 `.harness/` 已存在，输出提示并询问是否覆盖

## 技能升级

已有 `.harness/` **不要**整目录盲覆盖。升级脚本会重渲染 skills / scripts / hooks，并按 Step 7.3 新建或合并宿主 hooks；默认不改 rules。操作手册：[技能升级](../upgrade-harness.md)。

```bash
npx skills update
# Cursor 项目级才是 .agents/skills；Claude Code 用 .claude/skills
python .agents/skills/apply-harness/scripts/upgrade-harness.py --yes
```

## 相关文档

- [安装技能](install-skill.md) — Step 5.5 没把斜杠命令注册成功时再跑一次
- [技能升级操作手册](../upgrade-harness.md) — npx 用户日常升级
- [门禁层](../gate-layer.md) — scripts / hooks 怎么跑、和 ②③⑤ 出口的关系