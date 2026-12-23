# Java — Spring MVC + Maven（经典 Servlet 架构）

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 8。


| 参数 | 值                                                  |
|------|----------------------------------------------------|
| `{{LANGUAGE}}` | `Java`                                             |
| `{{LANGUAGE_DESC}}` | Java、Spring MVC、经典 Servlet 分层架构                    |
| `{{LANGUAGE_RUNTIME}}` | JDK 21 LTS                                         |
| `{{FRAMEWORK_VER}}` | Spring 6.x Web MVC                                 |
| `{{BUILD_TOOL}}` | Maven 3.9+                                         |
| `{{TEST_FRAMEWORK}}` | JUnit 5 + Mockito + AssertJ                        |
| `{{COV_TOOL}}` | JaCoCo (核心逻辑 ≥80%)                                 |
| `{{LINT_TOOL}}` | Checkstyle + PMD + SpotBugs                        |
| `{{ARCH_TEST_TOOL}}` | ArchUnit                                           |
| `{{DB_ACCESS}}` | MyBatis-Plus / JPA + Flyway                        |
| `{{LANG_TAG}}` | `-java`                                            |
| `{{HARNESS_ME_NAME}}` | `harness-me`                                      |
| `{{HARNESSING_CMD}}` | `harnessing`                                      |
| `{{BUILD_CMD}}` | `mvn compile`                                      |
| `{{TEST_CMD}}` | `mvn test`                                         |
| `{{LINT_CMD}}` | `mvn checkstyle:check`                             |
| `{{FORMAT_CHECK_CMD}}` | `mvn spotless:check` |
| `{{SRC_EXT}}` | `java` |
| `{{DEV_CMD}}` | `mvn tomcat7:run` / 部署到外部 Servlet 容器               |
| `{{DOCSTYLE}}` | `Javadoc`                                          |
| `{{FILE_LIMIT}}` | `500`                                              |
| `{{ARCH_LAYER}}` | 分层 `controller → service → mapper/repository`，依赖单向 |
| `{{TEST_NAMING}}` | `method_should_x_when_y`                           |
| `{{MOCK_LIB}}` | `Mockito`                                          |
| `{{COV_CMD}}` | `mvn jacoco:report`                                |
| `{{DEBUG_TOOL}}` | 调试器 / `jdb`                                        |
| `{{ARCH_REVIEW_CMD}}` | `arch-review`                                     |

---
