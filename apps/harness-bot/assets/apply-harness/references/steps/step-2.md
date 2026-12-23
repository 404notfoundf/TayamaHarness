# Step 2: 读取项目名称

> 来源：apply-harness/SKILL.md；拆分序号 2。仅按需读取本步骤，不要整体加载。


| 语言 | 读取方式 |
|------|---------|
| Java (Maven) | `pom.xml` → `<artifactId>` 或 `<name>` |
| Java (Gradle) | `settings.gradle(.kts)` → `rootProject.name` 或目录名 |
| Go | `go.mod` → `module` 后的模块名 |
| Rust | `Cargo.toml` → `[package] name` 或目录名 |
| Python | `pyproject.toml` → `[project] name` 或目录名 |
| Frontend | `package.json` → `name` 字段或目录名 |
