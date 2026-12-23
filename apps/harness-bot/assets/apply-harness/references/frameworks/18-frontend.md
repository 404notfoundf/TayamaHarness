# Frontend — Vue 3 + Vite

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 18。


| 参数 | 值                                                                  |
|------|--------------------------------------------------------------------|
| `{{LANGUAGE}}` | `Frontend`                                                         |
| `{{LANGUAGE_DESC}}` | Vue 3、Vite、Pinia、Vue Router、TypeScript                             |
| `{{LANGUAGE_RUNTIME}}` | Node 20+                                                           |
| `{{FRAMEWORK_VER}}` | Vue 3.x+ / Vite 5.x+                                               |
| `{{BUILD_TOOL}}` | npm/pnpm/yarn                                                      |
| `{{TEST_FRAMEWORK}}` | Vitest + @vue/test-utils                                           |
| `{{COV_TOOL}}` | c8 / istanbul (核心逻辑 ≥80%)                                          |
| `{{LINT_TOOL}}` | ESLint + Prettier + vue-tsc                                        |
| `{{ARCH_TEST_TOOL}}` | ESLint import 规则 + 自定义检查                                           |
| `{{DB_ACCESS}}` | Pinia store + Axios 封装                                             |
| `{{LANG_TAG}}` | `-front`                                                           |
| `{{HARNESS_ME_NAME}}` | `harness-me-front`                                                |
| `{{HARNESSING_CMD}}` | `harnessing-front`                                                |
| `{{BUILD_CMD}}` | `npm run build`                                                    |
| `{{TEST_CMD}}` | `npm run test`                                                     |
| `{{LINT_CMD}}` | `npm run lint`                                                     |
| `{{FORMAT_CHECK_CMD}}` | `npx prettier --check .` |
| `{{SRC_EXT}}` | `ts` |
| `{{DEV_CMD}}` | `npm run dev`                                                      |
| `{{DOCSTYLE}}` | JSDoc / TSDoc                                                      |
| `{{FILE_LIMIT}}` | `400`                                                              |
| `{{ARCH_LAYER}}` | 依赖方向 `views → components → stores → services/api → models → utils` |
| `{{TEST_NAMING}}` | component/function 描述名                                             |
| `{{MOCK_LIB}}` | `vitest` mock / msw                                                |
| `{{COV_CMD}}` | `npx vitest --coverage`                                            |
| `{{DEBUG_TOOL}}` | 浏览器 DevTools / vue-devtools                                        |
| `{{ARCH_REVIEW_CMD}}` | `arch-review-front`                                               |
| `{{ARCH_TEST_CMD}}` | 架构约束测试命令                                                           |
| `{{SECURITY_CMD}}` | 安全扫描命令                                                             |
| `{{INTEGRATION_CMD}}` | 集成测试命令                                                             |
| `{{RUN_CMD}}` | 启动服务命令                                                             |
| `{{HEALTH_CHECK_CMD}}` | 健康检查命令                                                             |
| `{{HEALTH_ENDPOINT}}` | 健康检查端点                                                             |
| `{{METRICS_ENDPOINT}}` | 指标端点                                                               |
| `{{VET_CMD}}` | 静态分析命令：`eslint --fix`                                              |
| `{{DEP_CMD}}` | 依赖管理命令：`npm install`                                               |
| `{{ORM_TOOL}}` | ORM 框架：N/A                                                         |
| `{{TYPE_CHECK_TOOL}}` | 类型检查工具：`vue-tsc` / `tsc`                                           |
| `{{TYPE_CHECK_CMD}}` | 类型检查命令：`{{TYPE_CHECK_TOOL}} --noEmit`                              |
| `{{FORMAT_TOOL}}` | 格式化工具：Prettier                                                     |
| `{{ASSERT_LIB}}` | 断言库：来自测试框架（如 expect/assertThat/assertSame）                                          |
| `{{RACE_DETECT_ARG}}` | 竞态检测参数：空                                                           |
| `{{DEVTOOLS_TOOL}}` | DevTools：Vue Devtools / React DevTools / Angular DevTools          |
| `{{ENV_LIB}}` | 测试环境库：`jsdom`                                                      |
| `{{UTIL_LIB}}` | 测试工具库：`@vue/test-utils` / `@testing-library/react`                 |
| `{{STATE_MGMT_LIB}}` | 状态管理库：Pinia / Redux / NgRx / Zustand                               |
| `{{API_FILE}}` | API 层文件：`request.ts`                                               |
| `{{METRICS_CHECK_CMD}}` | 指标检查命令：N/A                                                         |
| `{{ROLLBACK_CMD}}` | 回滚命令：`npm run rollback`                                            |
