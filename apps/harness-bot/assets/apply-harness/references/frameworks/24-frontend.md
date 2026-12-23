# Frontend — Nuxt

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 24。


| 参数 | 值                                                            |
|------|--------------------------------------------------------------|
| `{{LANGUAGE_DESC}}` | Vue、Nuxt、全栈框架（SSR/SSG + 自动导入）                                |
| `{{FRAMEWORK_VER}}` | Nuxt 4.x                                                     |
| `{{LANGUAGE_RUNTIME}}` | Node 20+                                                     |
| `{{BUILD_TOOL}}` | npm/pnpm/yarn                                                |
| `{{TEST_FRAMEWORK}}` | Vitest + @vue/test-utils                                     |
| `{{COV_TOOL}}` | c8 / istanbul (核心逻辑 ≥80%)                                    |
| `{{LINT_TOOL}}` | ESLint + Prettier + vue-tsc                                  |
| `{{ARCH_TEST_TOOL}}` | ESLint import 规则 + 自定义检查                                     |
| `{{DB_ACCESS}}` | Pinia store + Nitro API + Axios 封装                           |
| `{{LANG_TAG}}` | `-front`                                                     |
| `{{HARNESS_ME_NAME}}` | `harness-me-front`                                          |
| `{{HARNESSING_CMD}}` | `harnessing-front`                                          |
| `{{BUILD_CMD}}` | `npm run build`                                              |
| `{{TEST_CMD}}` | `npm run test`                                               |
| `{{LINT_CMD}}` | `npm run lint`                                               |
| `{{FORMAT_CHECK_CMD}}` | `npx prettier --check .` |
| `{{SRC_EXT}}` | `ts` |
| `{{DEV_CMD}}` | `npm run dev`                                                |
| `{{DOCSTYLE}}` | JSDoc / TSDoc                                                |
| `{{FILE_LIMIT}}` | `400`                                                        |
| `{{ARCH_LAYER}}` | 依赖方向 `pages → components → composables → server/api → utils` |
| `{{TEST_NAMING}}` | component/function 描述名                                       |
| `{{MOCK_LIB}}` | `vitest` mock / msw                                          |
| `{{COV_CMD}}` | `npx vitest --coverage`                                      |
| `{{DEBUG_TOOL}}` | 浏览器 DevTools / vue-devtools                                  |
| `{{ARCH_REVIEW_CMD}}` | `arch-review-front`                                         |
