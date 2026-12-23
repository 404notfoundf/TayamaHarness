# 6 阶段流水线

## 总览

```
                                   ┌──────────── 每一步都对照 .harness/rules/ 校验 ────────────┐
                                   │                                                          │
   人类意图                         ▼                                                          │
      │   ① harnessing  ──▶ ② coding-skill ──▶ ③ unit-test-write ──▶ ④ expert-reviewer ──▶ ⑤ unit-test-ci ──▶ ⑥ deploy-verify ──▶ 交付
      │   规格构建                 测试先行实现       测试完善              专家评审             CI 门禁            部署验证
      ▼
   .harness/changes/<id>/   （全程留档，状态机驱动）
```

每个阶段对应 `.harness/skills/` 下的一个技能，**严格按序，不可跳步**。

## 阶段定义

### ① 需求分析 — `harnessing`

| 属性 | 说明 |
|------|------|
| **输入** | 一句话意图 |
| **产出** | 规格卡 + 验收标准 + 设计约束 + 测试策略 |
| **出口门禁** | 规格明确、AC 可测试、≥3 边界情况、测试策略清晰 |
| **核心原则** | 先搞清楚"做什么"，再想"怎么做" |

### ② 编码实现 — `coding-skill`

| 属性 | 说明 |
|------|------|
| **输入** | `status: coding` 的规格卡 |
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

### ⑤ CI 门禁 — `unit-test-ci`

| 属性 | 说明 |
|------|------|
| **输入** | 通过 ④ 评审的完整变更 + `review.md` |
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

## 辅助技能

除了 6 个流水线技能，还有 3 个辅助技能在需要时按需调用：

| 技能 | 调用时机 | 说明 |
|------|---------|------|
| `harness-me` / `harnessing` | 需求不清晰时 | 需求拷问引擎，帮用户打磨需求 |
| `diagnosing-bugs` | 线上出 Bug 时 | 先建立稳定复现的反馈循环，再分析根因 |
| `handoff` | 对话上下文快满时 | 将工作上下文压缩为交接文档 |
| `arch-review` | 需要架构体检时 | 扫描代码库，发现架构摩擦点 |

## 状态机

每个变更通过 `change.md` 的状态字段驱动流转：

```
drafting → reviewing → approved → coding → testing → reviewing → ci → verifying → done
```

详见 [变更管理](change-management.md)。

## 门禁层

apply 会生成 `.harness/scripts/` 与 `.harness/hooks/`。② 收尾 V6、③ 覆盖率 ≥80% 仍是阶段出口；`gate-*.md` 只在 ⑤ 经 `harness-gate.sh` 落盘。详见 [门禁层](gate-layer.md)。

## 在 PRD 智能解析平台中的体现

本仓库中的 PRD 智能解析平台（Harness Flow）实现了 6 阶段流水线的子集——一种**4 阶段流水线**，专门用于 PRD 文档的解析和变更管理：

| 阶段 | 对应技能 | 说明 |
|------|---------|------|
| ① 文档导入 | `prd-ingest` | 上传 PRD 文档 → 解析为 4 篇 Wiki 文档 |
| ② 文档校验 | — | 人工校验 4 篇文档内容，确认候选条目 |
| ③ 变更合成 | `change-composer` | 从 4 文档合成 Change.md，8 个模块正交推导 |
| ④ 变更管理 | `pipeline` | 流水线：drafting → reviewing → approved → completed |

### 与 Harness 方法论流水线的对应关系

| Harness 流水线阶段 | PRD 平台阶段 | 说明 |
|-------------------|-------------|------|
| ① 需求分析 (`harnessing`) | ① 文档导入 + ② 文档校验 | 先写规格，AI 辅助解析，人工确认 |
| ② 编码实现 (`coding-skill`) | ③ 变更合成 | ChangeComposer 生成 Change.md |
| ③ 单元测试 (`unit-test-write`) | — | 当前人工编写测试策略 |
| ④ 专家评审 (`expert-reviewer`) | ④ 变更管理 | 人工评审 Change 内容 |
| ⑤ CI 门禁 (`unit-test-ci`) | — | 未来扩展 |
| ⑥ 部署验证 (`deploy-verify`) | — | 未来扩展 |

### 看板映射

PRD 平台将流水线状态映射到 4 列看板：

```
PRD 导入 → 文档校验 → 设计评审 → 已完成
```

详见 [PRD 平台变更管理](change-management-prd.md)。