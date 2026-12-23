# Frontend 基础参数（通用）

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 17。


| 参数 | 值                                                                  |
|------|--------------------------------------------------------------------|
| `{{LANGUAGE}}` | `Frontend`                                                         |
| `{{LANG_TAG}}` | `-front`                                                           |
| `{{FORMAT_CHECK_CMD}}` | `npx prettier --check .` |
| `{{SRC_EXT}}` | `ts` |
| `{{HARNESS_ME_NAME}}` | `harness-me-front`                                                |
| `{{HARNESSING_CMD}}` | `harnessing-front`                                                |
| `{{ARCH_REVIEW_CMD}}` | `arch-review-front`                                               |
| `{{DOCSTYLE}}` | JSDoc / TSDoc                                                      |
| `{{FILE_LIMIT}}` | `400`                                                              |
| `{{TEST_NAMING}}` | component/function 描述名                                             |
| `{{RACE_DETECT_ARG}}` | 竞态检测参数：空                                                         |
| `{{ARCH_TEST_CMD}}` | 架构约束测试命令                                                       |
| `{{ASSERT_LIB}}` | 断言库：来自测试框架（如 expect/assertThat/assertSame）                                      |
| `{{DEP_CMD}}` | 依赖管理命令：`npm install`                                             |
| `{{HEALTH_CHECK_CMD}}` | 健康检查命令                                                         |
| `{{INTEGRATION_CMD}}` | 集成测试命令                                                         |
| `{{METRICS_ENDPOINT}}` | 指标端点                                                           |
| `{{RUN_CMD}}` | 启动服务命令                                                         |
| `{{SECURITY_CMD}}` | 安全扫描命令                                                         |
| `{{VET_CMD}}` | 静态分析命令：`eslint` / `vue-tsc`                                     |
| `{{DEP_RUNNERS}}` | `npm` |
| `{{DEP_TOOLS}}` | `lint\|eslint\|npm install -D eslint`<br>`lint\|prettier\|npm install -D prettier`<br>`cov\|c8\|npm install -D c8`<br>`all\|vitest\|npm install -D vitest` |
| `{{DEP_PROJECT}}` | `all\|eslint\|package.json\|eslint\|在 package.json 声明 eslint` |
