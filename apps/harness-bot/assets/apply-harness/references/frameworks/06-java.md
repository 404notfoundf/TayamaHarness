# Java — Vert.x + Maven

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 6。


| 参数 | 值                               |
|------|---------------------------------|
| `{{LANGUAGE}}` | `Java`                          |
| `{{LANGUAGE_DESC}}` | Java、Vert.x、响应式事件驱动框架           |
| `{{LANGUAGE_RUNTIME}}` | JDK 21 LTS                      |
| `{{FRAMEWORK_VER}}` | Vert.x 4.x                      |
| `{{BUILD_TOOL}}` | Maven 3.9+                      |
| `{{TEST_FRAMEWORK}}` | JUnit 5 + Mockito + Vert.x Test |
| `{{COV_TOOL}}` | JaCoCo (核心逻辑 ≥80%)              |
| `{{LINT_TOOL}}` | Checkstyle + PMD + SpotBugs     |
| `{{ARCH_TEST_TOOL}}` | ArchUnit                        |
| `{{DB_ACCESS}}` | Vert.x JDBC/MySQL 客户端           |
| `{{LANG_TAG}}` | `-java`                         |
| `{{HARNESS_ME_NAME}}` | `harness-me`                   |
| `{{HARNESSING_CMD}}` | `harnessing`                   |
| `{{BUILD_CMD}}` | `mvn compile`                   |
| `{{TEST_CMD}}` | `mvn test`                      |
| `{{LINT_CMD}}` | `mvn checkstyle:check`          |
| `{{FORMAT_CHECK_CMD}}` | `mvn spotless:check` |
| `{{SRC_EXT}}` | `java` |
| `{{DEV_CMD}}` | `mvn vertx:run`                 |
| `{{DOCSTYLE}}` | `Javadoc`                       |
| `{{FILE_LIMIT}}` | `500`                           |
| `{{ARCH_LAYER}}` | Verticle 间通过事件总线通信，禁止直接耦合       |
| `{{TEST_NAMING}}` | `method_should_x_when_y`        |
| `{{MOCK_LIB}}` | `Mockito`                       |
| `{{COV_CMD}}` | `mvn jacoco:report`             |
| `{{DEBUG_TOOL}}` | 调试器 / `jdb`                     |
| `{{ARCH_REVIEW_CMD}}` | `arch-review`                  |
