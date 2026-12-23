# Python — LangChain（LLM 应用）

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 45。


| 参数 | 值 |
|------|-----|
| `{{LANGUAGE_DESC}}` | Python、LangChain、LLM 应用编排框架 |
| `{{FRAMEWORK_VER}}` | LangChain 0.3.x / 1.x |
| `{{BUILD_TOOL}}` | pip / poetry / uv |
| `{{ARCH_TEST_TOOL}}` | 自定义 import-lint 检查 |
| `{{DB_ACCESS}}` | 向量库（Chroma/Pinecone） + LangSmith 追踪 |
| `{{DEV_CMD}}` | `python -m pytest` |
| `{{ARCH_LAYER}}` | Chain → Model → Tool/Retriever，链式编排 |
| `{{MOCK_LIB}}` | `pytest-mock` |
