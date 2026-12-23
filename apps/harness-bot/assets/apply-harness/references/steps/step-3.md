# Step 3: 渲染 owner.md（灵魂生成）

> 来源：apply-harness/SKILL.md；拆分序号 3。仅按需读取本步骤，不要整体加载。


将 `harness-core/templates/agents/owner.md` 参数化渲染。根据 Step 1 检测到的（语言、框架、构建工具）三元组，从下文「参数表」中选择对应的框架参数块。对于未匹配的框架（用户手动指定的），询问用户确认各参数值。

| 参数 | 说明 |
|------|------|
| `{{PROJECT_NAME}}` | 项目名称（从 Step 2 读取） |
| `{{LANGUAGE}}` | `Java` / `Python` / `Go` / `Rust` / `Frontend` |
| `{{LANGUAGE_DESC}}` | 语言技术栈描述（见下文参数表，按检测到的框架选择） |
| `{{LANGUAGE_RUNTIME}}` | 运行时版本 |
| `{{FRAMEWORK_VER}}` | 框架版本（从检测到的框架参数块读取） |
| `{{BUILD_TOOL}}` | 构建工具（从检测到的框架参数块读取） |
| `{{TEST_FRAMEWORK}}` | 测试框架（从检测到的框架参数块读取） |
| `{{COV_TOOL}}` | 覆盖率工具 |
| `{{LINT_TOOL}}` | 代码规范检查工具 |
| `{{ARCH_TEST_TOOL}}` | 架构约束守护工具 |
| `{{DB_ACCESS}}` | 数据库访问方式 |
