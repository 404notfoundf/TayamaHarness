# Step 1: 检测项目语言与框架

> 来源：apply-harness/SKILL.md；拆分序号 1。仅按需读取本步骤，不要整体加载。


扫描项目根目录，按优先级检测。先识别语言，再从语言特征中识别具体框架和构建工具。

#### Java 检测

| 检测特征 | 框架 | 构建工具 | 版本 |
|---------|------|---------|------|
| `pom.xml` + `spring-boot-starter-parent` 或 `spring-boot-maven-plugin` | Spring Boot | Maven | 读取 Spring Boot 版本 |
| `pom.xml` + `quarkus-maven-plugin` 或 `quarkus` BOM | Quarkus | Maven | 读取 Quarkus 版本 |
| `pom.xml` + `micronaut-parent` 或 `micronaut-maven-plugin` | Micronaut | Maven | 读取 Micronaut 版本 |
| `pom.xml` + `vertx` 依赖 | Vert.x | Maven | 读取 Vert.x 版本 |
| `pom.xml` + `dropwizard` 核心依赖 | Dropwizard | Maven | 读取 Dropwizard 版本 |
| `pom.xml` + `spring-webmvc`（无 spring-boot-starter） | Spring MVC | Maven | 读取 Spring 版本 |
| `pom.xml` + `dubbo`（`dubbo-spring-boot-starter` 等） | Dubbo | Maven | 读取 Dubbo 版本 |
| `pom.xml` + `spring-cloud-alibaba` 依赖 | Spring Cloud Alibaba | Maven | 读取版本 |
| `pom.xml` + `spring-ai-alibaba` 依赖 | Spring AI Alibaba | Maven | 读取版本 |
| `pom.xml` + `spring-ai` 依赖（无 alibaba） | Spring AI | Maven | 读取 Spring AI 版本 |
| `pom.xml` + `agentscope` 依赖 | AgentScope Java | Maven | 读取版本 |
| `pom.xml` + `langchain4j` 依赖 | LangChain4j | Maven | 读取版本 |
| `pom.xml` + `semantic-kernel` 依赖 | Semantic Kernel | Maven | 读取版本 |
| `pom.xml` + `genkit` 依赖 | Genkit Java | Maven | 读取版本 |
| `pom.xml`（通用，未匹配以上） | 询问用户 | Maven | 读取 Java 版本 |
| `build.gradle(.kts)` + `spring-boot` plugin | Spring Boot | Gradle | 读取 Spring Boot 版本 |
| `build.gradle(.kts)` + `quarkus` plugin | Quarkus | Gradle | 读取 Quarkus 版本 |
| `build.gradle(.kts)` + `micronaut` plugin | Micronaut | Gradle | 读取 Micronaut 版本 |
| `build.gradle(.kts)`（通用，未匹配以上） | 询问用户 | Gradle | Gradle 版本 |

#### Python 检测

| 检测特征 | 框架 | 构建工具 | 版本 |
|---------|------|---------|------|
| `pyproject.toml` + `django` 依赖 | Django | pip/poetry/uv | 读取 Python 版本 |
| `pyproject.toml` + `fastapi` 依赖 | FastAPI | pip/poetry/uv | 读取 Python 版本 |
| `pyproject.toml` + `flask` 依赖 | Flask | pip/poetry/uv | 读取 Python 版本 |
| `pyproject.toml`（通用，未匹配以上） | 询问用户 | pip/poetry/uv | 读取 Python 版本 |
| `requirements.txt` + `django` | Django | pip | 推断 Python 3.x |
| `requirements.txt` + `fastapi` | FastAPI | pip | 推断 Python 3.x |
| `requirements.txt` + `flask` | Flask | pip | 推断 Python 3.x |
| `pyproject.toml` / `requirements.txt` + `tornado` | Tornado | pip/poetry/uv | 推断/读取 Python 版本 |
| `requirements.txt` + `tensorflow` | TensorFlow | pip | 推断 Python 3.x |
| `requirements.txt` + `torch` | PyTorch | pip | 推断 Python 3.x |
| `requirements.txt` + `keras` | Keras | pip | 推断 Python 3.x |
| `requirements.txt` + `scikit-learn` | scikit-learn | pip | 推断 Python 3.x |
| `requirements.txt` + `xgboost` | XGBoost | pip | 推断 Python 3.x |
| `requirements.txt` + `transformers` | Hugging Face Transformers | pip | 推断 Python 3.x |
| `requirements.txt` + `langchain` | LangChain | pip | 推断 Python 3.x |
| `requirements.txt` + `langgraph` | LangGraph | pip | 推断 Python 3.x |
| `requirements.txt` + `crewai` | CrewAI | pip | 推断 Python 3.x |
| `requirements.txt` + `pydantic-ai` | PydanticAI | pip | 推断 Python 3.x |
| `requirements.txt` + `smolagents` | SmolAgents | pip | 推断 Python 3.x |
| `requirements.txt` + `openai-agents` | OpenAI Agents SDK | pip | 推断 Python 3.x |
| `requirements.txt`（通用，未匹配） | 询问用户 | pip | 推断 Python 3.x |
| `setup.py` / `setup.cfg` | 询问用户 | pip | 推断 Python 3.x |
| `manage.py` + `django` 已安装 | Django | pip | 推断 Python 3.x |

#### Go 检测

| 检测特征 | 框架 | 构建工具 | 版本 |
|---------|------|---------|------|
| `go.mod` + `gin` import | Gin | go mod | 读取 Go 版本 |
| `go.mod` + `go-zero` 依赖 | go-zero | go mod | 读取 Go 版本 |
| `go.mod` + `echo` 依赖 | Echo | go mod | 读取 Go 版本 |
| `go.mod` + `fiber` 依赖 | Fiber | go mod | 读取 Go 版本 |
| `go.mod` + `chi` 依赖 | Chi | go mod | 读取 Go 版本 |
| `go.mod` + `beego` 依赖 | Beego | go mod | 读取 Go 版本 |
| `go.mod` + `go-kit` 依赖 | Go-Kit | go mod | 读取 Go 版本 |
| `go.mod` + `kratos` 依赖 | Go-Kratos | go mod | 读取 Go 版本 |
| `go.mod` + `gorilla/mux` 依赖 | Gorilla Mux | go mod | 读取 Go 版本 |
| `go.mod` + `kitex` 依赖 | Kitex | go mod | 读取 Go 版本 |
| `go.mod` + `hertz` 依赖 | Hertz | go mod | 读取 Go 版本 |
| `go.mod` + `iris` 依赖 | Iris | go mod | 读取 Go 版本 |
| `go.mod` + `macaron` 依赖 | Macaron | go mod | 读取 Go 版本 |
| `go.mod` + `tango` 依赖 | Tango | go mod | 读取 Go 版本 |
| `go.mod` + `goframe` 依赖 | goframe | go mod | 读取 Go 版本 |
| `go.mod` + `langchaingo` 依赖 | LangChainGo | go mod | 读取 Go 版本 |
| `go.mod` + `adk-go` 依赖 | Google ADK-Go | go mod | 读取 Go 版本 |
| `go.mod` + `cloudwego/eino` 依赖 | eino（cloudwego） | go mod | 读取 Go 版本 |
| `go.mod` + `trpc-agent` 依赖 | tRPC-Agent-Go | go mod | 读取 Go 版本 |
| `go.mod` + `genkit` 依赖 | Firebase Genkit | go mod | 读取 Go 版本 |
| `go.mod` + `anyi` 依赖 | Anyi | go mod | 读取 Go 版本 |
| `go.mod`（通用，未匹配以上） | 框架未定，继续 apply（见「框架未定时」） | go mod | 读取 Go 版本 |

#### Frontend 检测

| 检测特征 | 框架 | 构建工具 | 版本 |
|---------|------|---------|------|
| `package.json` + `vue` + `vite` 或 `vite.config.ts` | Vue 3 + Vite | npm/pnpm/yarn | 读取 Vue 版本 |
| `package.json` + `vue` + `vue.config.js` | Vue 3 + Vue CLI | npm/pnpm/yarn | 读取 Vue 版本 |
| `package.json` + `nuxt` 或 `nuxt.config.ts` | Nuxt | npm/pnpm/yarn | 读取 Nuxt 版本 |
| `package.json` + `react` + `next` 或 `next.config` | Next.js | npm/pnpm/yarn | 读取 Next.js 版本 |
| `package.json` + `react` + `vite` | React + Vite | npm/pnpm/yarn | 读取 React 版本 |
| `package.json` + `react` + `react-scripts`（CRA） | React + CRA | npm/pnpm/yarn | 读取 React 版本 |
| `package.json` + `@angular/core` 或 `angular.json` | Angular | npm/pnpm/yarn | 读取 Angular 版本 |
| `package.json` + `svelte` + `vite` | Svelte + Vite | npm/pnpm/yarn | 读取 Svelte 版本 |
| `package.json`（含前端框架，未匹配以上） | 询问用户 | npm/pnpm/yarn | 读取 Node 版本 |
| `package.json`（仅有 `vite`）+ `index.html` + 无前端框架 | 纯 Vite | npm/pnpm/yarn | 推断为纯 Vite 项目 |

#### Rust 检测

| 检测特征 | 框架 | 构建工具 | 版本 |
|---------|------|---------|------|
| `Cargo.toml` + `axum` 依赖 | Axum | cargo | 读取 workspace/package 版本 |
| `Cargo.toml` + `actix-web` 依赖 | Actix Web | cargo | 读取版本 |
| `Cargo.toml` + `rocket` 依赖 | Rocket | cargo | 读取版本 |
| `Cargo.toml` + `warp` 依赖 | Warp | cargo | 读取版本 |
| `Cargo.toml` + `poem` 依赖 | Poem | cargo | 读取版本 |
| `Cargo.toml` + `loco-rs` 依赖 | Loco | cargo | 读取版本 |
| `Cargo.toml` + `salvo` 依赖 | Salvo | cargo | 读取版本 |
| `Cargo.toml` + `candle-core` 依赖 | Candle | cargo | 读取版本 |
| `Cargo.toml` + `burn` 依赖 | Burn | cargo | 读取版本 |
| `Cargo.toml` + `tch` 依赖 | tch-rs | cargo | 读取版本 |
| `Cargo.toml` + `ort` 依赖 | ort | cargo | 读取版本 |
| `Cargo.toml` + `rlx-models` 依赖 | rlx-models | cargo | 读取版本 |
| `Cargo.toml` + `adk` / `google-adk` 依赖 | ADK-Rust | cargo | 读取版本 |
| `Cargo.toml` + `blockcell` 依赖 | Blockcell | cargo | 读取版本 |
| `Cargo.toml` + `vllm` 依赖 | vLLM（Rust） | cargo | 读取版本 |
| `Cargo.toml` + `tauri` 依赖 | Tauri | cargo | 读取版本 |
| `Cargo.toml` + `iced` 依赖 | Iced | cargo | 读取版本 |
| `Cargo.toml` + `egui` / `eframe` 依赖 | egui | cargo | 读取版本 |
| `Cargo.toml` + `dioxus` 依赖 | Dioxus | cargo | 读取版本 |
| `Cargo.toml`（通用，未匹配以上） | 询问用户 | cargo | 读取 rust-toolchain / Cargo.toml edition |

#### 多语言项目处理

同时有前端+后端（如 `package.json` + `pom.xml` / `go.mod` / `pyproject.toml` / `Cargo.toml`）：询问用户选择当前焦点语言。

#### 无法识别

未匹配任何**语言**特征：询问用户指定语言（及若已知的框架、构建工具）。  
语言已识别、框架未识别：**不阻塞 apply**（见下）。

#### 框架未定时（apply 仍要做完拷贝）

`/apply-harness` 的职责是把 Harness **整包拷进** `.harness/`（规则全文、技能、wiki 模板）。**允许此时尚未决定** Gin / go-zero / Kratos。

- **不要**为选框架卡住整次 apply；**不要**按某一附录裁掉 `工程结构.md`。
- owner / 技能占位符：用该语言「通用 Web」参数块（Go 用 Gin 块作渲染默认，仅填命令与 `{{ARCH_LAYER}}`，不代表已锁定 Gin）。
- `.apply-params.json` 可记 `FRAMEWORK: unset`（或省略）。
- **落地目录与 goctl**：等到用户指定框架、或 `go.mod` 出现对应依赖、或存量已是 go-zero 树时，再按 `工程结构.md` 对应附录编码。

#### 用户显式指定框架（晚于 apply 也可以）

用户已说明目标框架（如「用 go-zero」）时，**以用户指定为准**（可覆盖先前的 unset 或扫描结果）。写入 `.apply-params.json`，按该框架参数表补渲染/对照附录。冲突时复述将采用的附录，用户否认再改。

---
