# Rust 基础参数（通用）

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 68。


| 参数 | 值                                      |
|------|----------------------------------------|
| `{{LANGUAGE}}` | `Rust`                                 |
| `{{LANGUAGE_RUNTIME}}` | Rust 1.75+（2021 edition）             |
| `{{COV_TOOL}}` | cargo llvm-cov (核心逻辑 ≥80%)             |
| `{{LINT_TOOL}}` | cargo clippy + rustfmt                 |
| `{{ARCH_TEST_TOOL}}` | cargo clippy 架构检查 + 自定义模块检查          |
| `{{LANG_TAG}}` | `-rust`                                |
| `{{HARNESS_ME_NAME}}` | `harness-me-rust`                     |
| `{{HARNESSING_CMD}}` | `harnessing-rust`                     |
| `{{BUILD_CMD}}` | `cargo build`                          |
| `{{TEST_CMD}}` | `cargo test`                           |
| `{{TEST_FRAMEWORK}}` | cargo test + rstest + mockall        |
| `{{LINT_CMD}}` | `cargo clippy -- -D warnings`          |
| `{{FORMAT_CHECK_CMD}}` | `cargo fmt -- --check` |
| `{{SRC_EXT}}` | `rs` |
| `{{COV_CMD}}` | `cargo llvm-cov --workspace --summary-only` |
| `{{DOCSTYLE}}` | Rustdoc 注释                             |
| `{{FILE_LIMIT}}` | `600`                                  |
| `{{TEST_NAMING}}` | `fn test_x_when_y()`                   |
| `{{DEBUG_TOOL}}` | `rust-gdb` / `lldb`                    |
| `{{ARCH_REVIEW_CMD}}` | `arch-review-rust`                     |
| `{{ARCH_TEST_CMD}}` | 架构约束测试命令                               |
| `{{SECURITY_CMD}}` | 安全扫描命令：`cargo audit`                    |
| `{{INTEGRATION_CMD}}` | 集成测试命令：`cargo test --test`（tests/ 下集成） |
| `{{RUN_CMD}}` | 启动服务命令：`cargo run`                   |
| `{{HEALTH_CHECK_CMD}}` | 健康检查命令                               |
| `{{HEALTH_ENDPOINT}}` | 健康检查端点                               |
| `{{METRICS_ENDPOINT}}` | 指标端点                                 |
| `{{VET_CMD}}` | 静态分析命令：`cargo clippy`               |
| `{{DEP_CMD}}` | 依赖管理命令：`cargo add` / `cargo update` |
| `{{ORM_TOOL}}` | ORM 框架：SQLx / Diesel / SeaORM         |
| `{{TYPE_CHECK_TOOL}}` | 类型检查工具：cargo check（编译期强类型）        |
| `{{TYPE_CHECK_CMD}}` | 类型检查命令：`cargo check`                |
| `{{ASSERT_LIB}}` | 断言库：内置 `assert!` / rstest / proptest |
| `{{MOCK_LIB}}` | `mockall` / `wiremock`                 |
| `{{RACE_DETECT_ARG}}` | 竞态检测参数：`cargo test`（所有权/借用保证线程安全） |
| `{{HTTP_MOCK_UTIL}}` | HTTP Mock 工具：`httpmock` / `wiremock` |
| `{{FRAMEWORK_NAME}}` | 框架名称（从 {{LANGUAGE_DESC}} 提取）        |
| `{{ARCH_LAYER}}` | Router → Handler → Service，依赖单向 |
| `{{DEP_RUNNERS}}` | `cargo` |
| `{{DEP_TOOLS}}` | `lint\|clippy\|rustup component add clippy`<br>`cov\|cargo-llvm-cov\|cargo install cargo-llvm-cov` |
| `{{DEP_PROJECT}}` | （空） |
