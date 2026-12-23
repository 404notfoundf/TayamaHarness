# Python — Hugging Face Transformers（NLP）

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 44。


| 参数 | 值 |
|------|-----|
| `{{LANGUAGE_DESC}}` | Python、Hugging Face Transformers、预训练模型库 |
| `{{FRAMEWORK_VER}}` | transformers 4.x |
| `{{BUILD_TOOL}}` | pip / poetry / uv |
| `{{ARCH_TEST_TOOL}}` | 自定义 import-lint 检查 |
| `{{DB_ACCESS}}` | 预训练模型 + 数据集（datasets） |
| `{{DEV_CMD}}` | `python -m pytest` |
| `{{ARCH_LAYER}}` | 数据加载 → 模型加载 → fine-tune → 推理 |
| `{{MOCK_LIB}}` | `pytest-mock` |
