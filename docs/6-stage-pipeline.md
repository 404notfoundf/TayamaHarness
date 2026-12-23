# 6 阶段流水线

## 总览

```
                                   ┌──────────── 每一步都对照 .harness/rules/ 校验 ────────────┐
                                   │                                                          │
   人类意图                         ▼                                                          │
      │   ① harnessing → impact-analysis → tech-design → ② coding-skill → ③ unit-test-write → ④ expert-reviewer → human-review-guide → ⑤ unit-test-ci → ⑥ deploy-verify → 交付
      │   规格构建                 测试先行实现       测试完善              专家评审             CI 门禁            部署验证
      ▼
   .harness/changes/<id>/   （全程留档，状态机驱动）
```

六个编号阶段按序推进。编码前还要跑 `impact-analysis`、`tech-design`，评审后还要跑 `human-review-guide`。**严格按序，不可跳步**。

## 阶段定义

### ① 需求分析 — `harnessing`

| 属性 | 说明 |
|------|------|
| **输入** | 一句话意图 |
| **产出** | 规格卡 + 验收标准 + 设计约束 + 测试策略 |
| **出口门禁** | 规格明确、AC 可测试、≥3 边界情况、测试策略清晰 |
| **核心原则** | 先搞清楚"做什么"，再想"怎么做" |

### 编码前 — `impact-analysis`

| 属性 | 说明 |
|------|------|
| **输入** | 已确认的规格卡 |
| **产出** | `.harness/changes/<id>/impact.md` |
| **出口门禁** | `impact.md` 存在，调用点、配置、测试夹具已列出 |
| **核心原则** | 开工前先看会碰到什么，再写方案 |

### 编码前 — `tech-design`

| 属性 | 说明 |
|------|------|
| **输入** | 已确认规格 + `impact.md` |
| **产出** | `.harness/iterations/<ITER-ID>/solution.md` |
| **出口门禁** | `solution.md` 为 `confirmed`；人审批后 `analyzing → coding` |
| **核心原则** | 方案确认后才进入编码 |

### ② 编码实现 — `coding-skill`

| 属性 | 说明 |
|------|------|
| **输入** | `status: coding` 的规格卡、`impact.md`、已确认的 `solution.md` |
| **产出** | 失败测试 + 最小实现 |
| **出口门禁** | 核心 AC 失败测试转绿、逐 AC 通过 V1~V5、收尾 V6（build/lint/测试/格式）通过、独立复核通过、符合编码规范 |
| **核心原则** | 先写失败测试，再做最小实现，垂直切片 |

### ③ 单元测试编写 — `unit-test-write`

| 属性 | 说明 |
|------|------|
| **输入** | `status: testing` 的 change.md + ② 交付的实现与核心失败测试 |
| **产出** | 完整测试套件 |
| **出口门禁** | 测试通过、核心逻辑覆盖率 ≥80%、覆盖全部 AC/边界/降级、阶段出口 lint/测试复核 |
| **核心原则** | 核验 ② 的核心测试，补齐边界与降级；每条 AC 至少一个测试 |

### ④ 专家评审 — `expert-reviewer`

| 属性 | 说明 |
|------|------|
| **输入** | `status: reviewing` 的 change.md + 实现代码 + 单元测试 |
| **产出** | `.harness/changes/<id>/review.md` |
| **出口门禁** | 双轴报告落盘且 0 个 🔴；有 subagent 时必须真实派发 |
| **核心原则** | Spec / Standards 分开写；审查范围含未提交 + 已提交 diff |

### 评审后 — `human-review-guide`

| 属性 | 说明 |
|------|------|
| **输入** | `review.md`（🔴 为 0）+ 本次 diff |
| **产出** | `.harness/changes/<id>/human-review.md` |
| **出口门禁** | 人确认放行且没有新的 🔴；通过后 `reviewing → ci` |
| **核心原则** | 给人 3～5 条意图级核查；风格和命名偏好不挡放行 |

### ⑤ CI 门禁 — `unit-test-ci`

| 属性 | 说明 |
|------|------|
| **输入** | 通过 ④ 评审且 `human-review.md` 已放行的完整变更 + `review.md` |
| **产出** | CI 报告 +（有脚本时）6 份 `gate-*.md` |
| **出口门禁** | 编译 + 竞态 + 静态分析 + 架构约束 + 全量测试 + 覆盖率 ≥80% + 安全扫描全绿；有脚本时再加 review-check |
| **核心原则** | 机械化执行；有 `harness-gate.sh` 时经它跑 gate 并落盘证据 |

### ⑥ 部署验证 — `deploy-verify`

| 属性 | 说明 |
|------|------|
| **输入** | 通过 ⑤ CI 的构建 |
| **产出** | `.harness/changes/<id>/verify.md` |
| **出口门禁** | 冒烟 + 健康检查通过、有回滚预案 |
| **核心原则** | "CI 绿"不等于"线上可用" |

## 编码前、评审后与辅助技能

六个编号阶段之外，主链上还有编码前和评审后技能；其余技能按需调用：

| 技能 | 调用时机 | 说明 |
|------|---------|------|
| `harness-me` / `harnessing` | 需求不清晰时 | 需求拷问引擎，帮用户打磨需求 |
| `impact-analysis` | 规格确认后、写方案前 | 扫调用点、配置、测试夹具，产出 `impact.md` |
| `tech-design` | `impact.md` 已有 | 写 `solution.md`。确认后才进入编码 |
| `human-review-guide` | `review.md` 的 🔴 为 0 之后 | 给人 3～5 条意图级核查，确认后才进入 CI |
| `diagnosing-bugs` | 线上出 Bug 时 | 先建立稳定复现的反馈循环，再分析根因 |
| `handoff` | 对话上下文快满时 | 将工作上下文压缩为交接文档 |
| `arch-review` | 需要架构体检时 | 扫描代码库，发现架构摩擦点 |
| `repo-discovery` / `onboard-newbie` / `knowledge-aging` | 按需 | 不插入六阶段主链。仓库匹配、新人带教、知识老化 |

## 状态机

每个变更通过 `change.md` 的状态字段驱动流转：

```
draft → analyzing → coding → testing → reviewing → ci → verifying → done
```

`analyzing` 期间先跑 `impact-analysis`，再由 `tech-design` 写出并确认 `solution.md`，然后才进入 `coding`。`reviewing` 的 🔴 为 0 之后，`human-review-guide` 由人确认，才进入 `ci`。

详见 [变更管理](change-management.md)。

## 门禁层

apply 会生成 `.harness/scripts/` 与 `.harness/hooks/`。② 收尾 V6、③ 覆盖率 ≥80% 仍是阶段出口；`gate-*.md` 只在 ⑤ 经 `harness-gate.sh` 落盘。详见 [门禁层](gate-layer.md)。

## 在 PRD 智能解析平台中的体现

本仓库中的 PRD 智能解析平台（Harness Flow）用自己的四阶段管理文档和 Change，不替代技能包六阶段：

| 平台阶段 | 说明 |
|------|------|
| 文档导入 | 上传 PRD，解析为 4 篇文档 |
| 文档校验 | 人工确认候选条目 |
| 生成 Change | 从 4 篇文档合成 Change 内容 |
| 平台推进 | `drafting → reviewing → approved → completed` |

平台到 `completed` 只表示 Change 已生成并在平台内走完。要把 Change 拿去写代码，复制 `change.md` 到业务仓库的 `.harness/changes/`，再从 `harnessing` 或已有规格进入技能包：`impact-analysis` → `tech-design` → `coding-skill` → `unit-test-write` → `expert-reviewer` → `human-review-guide` → `unit-test-ci` → `deploy-verify`。平台阶段不对应 `coding-skill`。

### 看板映射

PRD 平台将流水线状态映射到 4 列看板：

```
PRD 导入 → 文档校验 → 设计评审 → 已完成
```

详见 [PRD 平台变更管理](change-management-prd.md)。

## 相关文档

- [确定性门禁层](gate-layer.md) — `.harness/scripts/` 与 `.harness/hooks/`
- [门禁体系原理](harness-principles/00-overview.md) — 每个脚本一篇
- [实际项目落地使用手册](harness-usage.md) — 真项目接入与日常推进
- [Harness Bot](harness-bot.md) — 聊天宿主怎么驱动同一套流水线