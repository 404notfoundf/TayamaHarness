# Frontend — Vue 3 + Vue CLI（Webpack）

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 21。


| 参数 | 值                                                                  |
|------|--------------------------------------------------------------------|
| `{{LANGUAGE_DESC}}` | Vue 3、Vue CLI、Webpack                                              |
| `{{FRAMEWORK_VER}}` | Vue 3.x + Vue CLI 5.x                                              |
| `{{LANGUAGE_RUNTIME}}` | Node 20+                                                           |
| `{{BUILD_TOOL}}` | npm/pnpm/yarn                                                      |
| `{{TEST_FRAMEWORK}}` | Jest + @vue/test-utils                                             |
| `{{COV_TOOL}}` | istanbul (核心逻辑 ≥80%)                                               |
| `{{LINT_TOOL}}` | ESLint + Prettier                                                  |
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
| `{{DEV_CMD}}` | `npm run serve`                                                    |
| `{{DOCSTYLE}}` | JSDoc / TSDoc                                                      |
| `{{FILE_LIMIT}}` | `400`                                                              |
| `{{ARCH_LAYER}}` | 依赖方向 `views → components → stores → services/api → models → utils` |
| `{{TEST_NAMING}}` | component/function 描述名                                             |
| `{{MOCK_LIB}}` | Jest mock / msw                                                    |
| `{{COV_CMD}}` | `npx jest --coverage`                                              |
| `{{DEBUG_TOOL}}` | 浏览器 DevTools / vue-devtools                                        |
| `{{ARCH_REVIEW_CMD}}` | `arch-review-front`                                               |
