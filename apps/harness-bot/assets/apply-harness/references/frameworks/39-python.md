# Python — TensorFlow（深度学习）

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 39。


| 参数 | 值 |
|------|-----|
| `{{LANGUAGE_DESC}}` | Python、TensorFlow、深度学习框架 |
| `{{FRAMEWORK_VER}}` | TensorFlow 2.x |
| `{{BUILD_TOOL}}` | pip / poetry / uv |
| `{{ARCH_TEST_TOOL}}` | 自定义 import-lint 检查 |
| `{{DB_ACCESS}}` | 数据集管道（tf.data）+ 模型检查点 |
| `{{DEV_CMD}}` | `python -m pytest`（训练脚本按需运行） |
| `{{ARCH_LAYER}}` | 数据加载 → 模型构建 → 训练/评估 → 服务导出 |
| `{{MOCK_LIB}}` | `pytest-mock` |
