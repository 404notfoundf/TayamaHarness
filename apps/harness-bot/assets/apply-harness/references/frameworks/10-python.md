# Python — Flask

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 10。


| 参数 | 值                                                   |
|------|-----------------------------------------------------|
| `{{LANGUAGE_DESC}}` | Python、Flask、轻量模板化 Web 服务                           |
| `{{FRAMEWORK_VER}}` | Flask 3.x                                           |
| `{{LANGUAGE_RUNTIME}}` | Python 3.11+                                        |
| `{{BUILD_TOOL}}` | pip + virtualenv / poetry / uv                      |
| `{{TEST_FRAMEWORK}}` | pytest + pytest-mock                                |
| `{{COV_TOOL}}` | pytest-cov (核心逻辑 ≥80%)                              |
| `{{LINT_TOOL}}` | flake8 + mypy + black + isort                       |
| `{{ARCH_TEST_TOOL}}` | 自定义 import-lint 检查                                  |
| `{{DB_ACCESS}}` | SQLAlchemy + Flask-Migrate（Alembic）                 |
| `{{LANG_TAG}}` | `-python`                                           |
| `{{HARNESS_ME_NAME}}` | `harness-me-python`                                |
| `{{HARNESSING_CMD}}` | `harnessing-python`                                |
| `{{BUILD_CMD}}` | `python -m compileall .`                            |
| `{{TEST_CMD}}` | `python -m pytest`                                  |
| `{{LINT_CMD}}` | `flake8 .`                                          |
| `{{FORMAT_CHECK_CMD}}` | `black --check .` |
| `{{SRC_EXT}}` | `py` |
| `{{DEV_CMD}}` | `flask --app <app> run --debug`                     |
| `{{DOCSTYLE}}` | `docstring`                                         |
| `{{FILE_LIMIT}}` | `800`                                               |
| `{{ARCH_LAYER}}` | 依赖方向 `blueprint/router → handler → service → model` |
| `{{TEST_NAMING}}` | `test_x_when_y`                                     |
| `{{MOCK_LIB}}` | `pytest-mock`                                       |
| `{{COV_CMD}}` | `pytest --cov`                                      |
| `{{DEBUG_TOOL}}` | `pdb` / `breakpoint()` / `ipdb`                     |
| `{{ARCH_REVIEW_CMD}}` | `arch-review-python`                               |
