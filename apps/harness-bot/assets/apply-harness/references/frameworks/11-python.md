# Python — Django

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 11。


| 参数 | 值                                           |
|------|---------------------------------------------|
| `{{LANGUAGE}}` | `Python`                                    |
| `{{LANGUAGE_DESC}}` | Python、Django、全栈 MTV 框架（自带 ORM/Admin/迁移）    |
| `{{LANGUAGE_RUNTIME}}` | Python 3.11+                                |
| `{{FRAMEWORK_VER}}` | Django 5.x                                  |
| `{{BUILD_TOOL}}` | pip + virtualenv / poetry / uv              |
| `{{TEST_FRAMEWORK}}` | Django TestCase + pytest-django             |
| `{{COV_TOOL}}` | pytest-cov (核心逻辑 ≥80%)                      |
| `{{LINT_TOOL}}` | flake8 + mypy + black + isort               |
| `{{ARCH_TEST_TOOL}}` | 自定义 import-lint 检查                          |
| `{{DB_ACCESS}}` | Django ORM + 内置迁移（makemigrations）           |
| `{{LANG_TAG}}` | `-python`                                   |
| `{{HARNESS_ME_NAME}}` | `harness-me-python`                        |
| `{{HARNESSING_CMD}}` | `harnessing-python`                        |
| `{{BUILD_CMD}}` | `python -m compileall .`                    |
| `{{TEST_CMD}}` | `python manage.py test`                     |
| `{{LINT_CMD}}` | `flake8 .`                                  |
| `{{FORMAT_CHECK_CMD}}` | `black --check .` |
| `{{SRC_EXT}}` | `py` |
| `{{DEV_CMD}}` | `python manage.py runserver`                |
| `{{DOCSTYLE}}` | `docstring`                                 |
| `{{FILE_LIMIT}}` | `800`                                       |
| `{{ARCH_LAYER}}` | MTV 分层：依赖方向 `views → services/models → ORM` |
| `{{TEST_NAMING}}` | `test_x_when_y`                             |
| `{{MOCK_LIB}}` | `pytest-mock` / `unittest.mock`             |
| `{{COV_CMD}}` | `pytest --cov`                              |
| `{{DEBUG_TOOL}}` | `pdb` / `django-debug-toolbar`              |
| `{{ARCH_REVIEW_CMD}}` | `arch-review-python`                       |

---
