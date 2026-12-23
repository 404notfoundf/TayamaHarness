# Python — FastAPI

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 9。


| 参数 | 值                                         |
|------|-------------------------------------------|
| `{{LANGUAGE}}` | `Python`                                  |
| `{{LANGUAGE_DESC}}` | Python、FastAPI、异步 API 服务                  |
| `{{LANGUAGE_RUNTIME}}` | Python 3.11+                              |
| `{{FRAMEWORK_VER}}` | FastAPI 0.110+                            |
| `{{BUILD_TOOL}}` | pip + virtualenv / poetry / uv            |
| `{{TEST_FRAMEWORK}}` | pytest + pytest-mock                      |
| `{{COV_TOOL}}` | pytest-cov (核心逻辑 ≥80%)                    |
| `{{LINT_TOOL}}` | flake8 + mypy + black + isort             |
| `{{ARCH_TEST_TOOL}}` | 自定义 import-lint 检查                        |
| `{{DB_ACCESS}}` | SQLAlchemy + Alembic                      |
| `{{LANG_TAG}}` | `-python`                                 |
| `{{HARNESS_ME_NAME}}` | `harness-me-python`                      |
| `{{HARNESSING_CMD}}` | `harnessing-python`                      |
| `{{BUILD_CMD}}` | `python -m compileall .`                  |
| `{{TEST_CMD}}` | `python -m pytest`                        |
| `{{LINT_CMD}}` | `flake8 .`                                |
| `{{SRC_EXT}}` | `py` |
| `{{DEV_CMD}}` | `uvicorn main:app --reload`               |
| `{{DOCSTYLE}}` | `docstring`                               |
| `{{FILE_LIMIT}}` | `800`                                     |
| `{{ARCH_LAYER}}` | 依赖方向 `router → handler → service → model` |
| `{{TEST_NAMING}}` | `test_x_when_y`                           |
| `{{MOCK_LIB}}` | `pytest-mock`                             |
| `{{COV_CMD}}` | `pytest --cov`                            |
| `{{DEBUG_TOOL}}` | `pdb` / `breakpoint()` / `ipdb`           |
| `{{ARCH_REVIEW_CMD}}` | `arch-review-python`                     |
| `{{ARCH_TEST_CMD}}` | 架构约束测试命令                                  |
| `{{SECURITY_CMD}}` | 安全扫描命令                                    |
| `{{INTEGRATION_CMD}}` | 集成测试命令                                    |
| `{{RUN_CMD}}` | 启动服务命令                                    |
| `{{HEALTH_CHECK_CMD}}` | 健康检查命令                                    |
| `{{HEALTH_ENDPOINT}}` | 健康检查端点                                    |
| `{{METRICS_ENDPOINT}}` | 指标端点                                      |
| `{{VET_CMD}}` | 静态分析命令：`mypy`                             |
| `{{DEP_CMD}}` | 依赖管理命令：`pip install` / `poetry add`       |
| `{{ORM_TOOL}}` | ORM 框架：SQLAlchemy                         |
| `{{TYPE_CHECK_TOOL}}` | 类型检查工具：mypy                               |
| `{{TYPE_CHECK_CMD}}` | 类型检查命令：`mypy`                             |
| `{{FORMAT_TOOL}}` | 格式化工具：black                               |
| `{{FORMAT_CHECK_CMD}}` | 格式检查命令：`black --check .`                  |
| `{{METRICS_CHECK_CMD}}` | 指标检查命令：`curl {{METRICS_ENDPOINT}}`        |
| `{{ASSERT_LIB}}` | 断言库：`assert`                              |
| `{{RACE_DETECT_ARG}}` | 竞态检测参数：空                                  |
