# Java — Spring Boot + Gradle

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 2。


仅 `{{BUILD_TOOL}}`、`{{BUILD_CMD}}`、`{{TEST_CMD}}`、`{{LINT_CMD}}`、`{{FORMAT_CHECK_CMD}}`、`{{DEV_CMD}}`、`{{COV_CMD}}` 与 Maven 版不同：

| 参数 | 值 |
|------|-----|
| `{{LANGUAGE_DESC}}` | Java、Spring Boot、多模块 Gradle 架构 |
| `{{BUILD_TOOL}}` | Gradle 8.x（Gradle Wrapper） |
| `{{BUILD_CMD}}` | `./gradlew build` |
| `{{TEST_CMD}}` | `./gradlew test` |
| `{{LINT_CMD}}` | `./gradlew checkstyleMain` |
| `{{FORMAT_CHECK_CMD}}` | `./gradlew spotlessCheck` |
| `{{DEV_CMD}}` | `./gradlew bootRun` |
| `{{COV_CMD}}` | `./gradlew jacocoTestReport` |
| `{{DEP_RUNNERS}}` | `./gradlew` |
| `{{DEP_TOOLS}}` | （空） |
| `{{DEP_PROJECT}}` | `lint\|checkstyle\|build.gradle\|checkstyle\|应用 checkstyle 插件`<br>`cov\|jacoco\|build.gradle\|jacoco\|应用 jacoco 插件`<br>`cov\|assertj-core\|build.gradle\|assertj\|testImplementation assertj` |
