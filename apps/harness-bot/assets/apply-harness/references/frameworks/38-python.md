# Python — Tornado（异步 Web）

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 38。


| 参数 | 值 |
|------|-----|
| `{{LANGUAGE_DESC}}` | Python、Tornado、异步非阻塞 Web 框架 |
| `{{FRAMEWORK_VER}}` | Tornado 6.x |
| `{{BUILD_TOOL}}` | pip / poetry / uv |
| `{{ARCH_TEST_TOOL}}` | 自定义 import-lint 检查 |
| `{{DB_ACCESS}}` | SQLAlchemy + Alembic |
| `{{DEV_CMD}}` | `python -m tornado.autoreload main.py` |
| `{{ARCH_LAYER}}` | 依赖方向 RequestHandler → service → model |
| `{{MOCK_LIB}}` | `pytest-mock` |
