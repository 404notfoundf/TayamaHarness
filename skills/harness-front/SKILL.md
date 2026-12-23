---
name: harness-front
description: Frontend 语言规范包 — 编码规范、工程结构、支持 Vue 3 + Vite/React + Vite/Next.js/Angular/Svelte/Nuxt 等框架（SDD-TDD/开发流程/运行时可靠性共享自 harness-core）
---

# Harness Front — 前端语言规范包

本包为前端项目提供完整的 Harness 开发规范体系，支持 Vue 3 + Vite、React + Vite、Next.js、Vue 3 + Vue CLI（Webpack）、Angular、Svelte + Vite、Nuxt、React + CRA（Webpack）、纯 Vite 等框架，基于：

- **状态管理**: Pinia / Redux / NgRx / Zustand（框架自选）
- **UI 库**: Element Plus / Arco Design / Ant Design / Tailwind CSS（项目自选）
- **CSS 方案**: Tailwind CSS / Less / Sass（项目自选）
- **测试框架**: Vitest + @vue/test-utils + jsdom / React Testing Library / Angular TestBed
- **代码规范**: ESLint + Prettier + TypeScript 严格模式
- **HTTP 请求**: Axios / fetch 封装
- **构建工具**: npm / pnpm / yarn

包含 rules（3 个语言特有：编码规范、工程结构、运行时可靠性 + 6 个通用来自 harness-core：SDD-TDD、开发流程、变更定位、知识库治理、数据库命名、运行时可靠性）。流水线技能（10 个）与辅助技能由 `apply-harness` 从 `harness-core/skills/` 模板渲染，语言包不再维护副本。编码前还要跑 `impact-analysis`、`tech-design`，评审后还要跑 `human-review-guide`。

### 流水线技能（由 apply-harness 渲染，语言包不维护副本）
| 技能 | 阶段 | 说明 | 模板位置 |
|------|------|------|---------|
| `harnessing` | ① 需求打磨 | 需求拷问引擎，打磨方案 | `harness-core/skills/harnessing/` |
| `impact-analysis` | 编码前 | 开工前影响面，写出 `impact.md` | `harness-core/skills/impact-analysis/` |
| `tech-design` | 编码前 | 技术方案施工图，确认后才进入编码 | `harness-core/skills/tech-design/` |
| `coding-skill` | ② 编码实现 | 按需求卡/规范实现可编译代码 | `harness-core/skills/coding-skill/` |
| `unit-test-write` | ③ 单元测试 | 核心逻辑覆盖率 ≥80% | `harness-core/skills/unit-test-write/` |
| `expert-reviewer` | ④ 专家评审 | 双轴审查，0 严重问题放行 | `harness-core/skills/expert-reviewer/` |
| `human-review-guide` | 评审后 | 意图级人工审查，放行后才进入 CI | `harness-core/skills/human-review-guide/` |
| `unit-test-ci` | ⑤ CI 门禁 | 静态分析+竞态检测+全量测试；先核 `human-review.md` | `harness-core/skills/unit-test-ci/` |
| `deploy-verify` | ⑥ 部署验证 | 冒烟/健康检查/关键链路验证 | `harness-core/skills/deploy-verify/` |
| `arch-review` | 非流水线 | 架构体检，发现摩擦点 | `harness-core/skills/arch-review/` |
| `diagnosing-bugs` | 辅助 | Bug 诊断，稳定复现后分析 | `harness-core/skills/diagnosing-bugs/` |
| `handoff` | 辅助 | 上下文压缩，交接文档 | `harness-core/skills/handoff/` |
| `harness-me` | 辅助（入口） | 灵魂拷问式需求打磨 | `harness-core/skills/harness-me/` |

> **辅助技能**: `harness-me`（需求打磨）、`domain-modeling`（领域语言维护）、`research`（外部事实查证）、`resolving-merge-conflicts`（合并冲突解决）、`diagnosing-bugs`（Bug 诊断）、`handoff`（上下文交接）、`arch-review`（架构体检）、`knowledge-aging`、`repo-discovery`、`onboard-newbie`——在流水线各阶段按需调用。
---


