# ⑤ CI 门禁 — unit-test-ci

> **流水线阶段**: ⑤ 第五步
> **技能标识**: `unit-test-ci`
> **输入**: 通过 ④ 评审且人已确认放行的完整变更 + `review.md` + `human-review.md`
> **出口门禁**: 所有 CI 阶段全绿；有 `.harness/scripts/harness-gate.sh` 时 6 项 gate 落盘 `gate-*.md`

## 它做什么？

机械化执行全量质量门禁——把约束从"靠人记"变成"靠机器验"。

### CI 流水线阶段

```
stage-0  review-check（有脚本时）
stage-1  编译检查
stage-2  静态分析 / check-style
stage-3  竞态检测
stage-4  架构约束
stage-5  单元测试 + 覆盖率 ≥80%
stage-6  安全扫描
```

任一阶段失败即红灯，禁止放行。

② 的 V6 与 ③ 的覆盖率出口**不能**替代本阶段；本阶段仍要重跑全量。无 `harness-gate.sh` 时退回直接命令，并在 change.md 注明「未安装门禁脚本」。

## 什么时候用？

- `review.md` 已 0 个 🔴，且 `human-review.md` 判定为放行，需要机器验证
- 流水线第五步，在 `human-review-guide` 之后

## 各阶段详解

### 编译检查

确保代码可以编译通过，没有语法错误和类型错误。

### 评审报告结构（有脚本时）

先跑 `bash .harness/scripts/harness-gate.sh review-check <change-id>`，校验 `review.md` 的双轴节头、审查范围和 🔴 引用。未通过则退回 ④。

### 静态分析

有脚本时走 `harness-gate.sh check-style` / `static-analysis`；否则跑 `{{LINT_CMD}}` / `{{VET_CMD}}`。具体工具因语言/框架而异，详见 `apply-harness` 参数表。

### 架构约束

确保代码符合工程结构规范。架构约束工具（`{{ARCH_TEST_TOOL}}`）和检查规则因语言/框架而异，详见 `apply-harness` 参数表。

### 单元测试 + 覆盖率

- 运行全量单元测试
- 检查覆盖率 ≥80%（核心逻辑）

### 安全扫描

扫描已知漏洞和安全隐患。

## 核心原则

> **机械化执行：评审报告结构 → 编译 → 静态分析 → 竞态 → 架构约束 → 单元测试+覆盖率 → 安全扫描。任一检查失败即红灯，不放过。**

## 前置检查

- [ ] 目标 change 的 `status` 为 `ci`
- [ ] `review.md` 已存在
- [ ] `human-review.md` 已存在，人的判定为放行，且 🔴 为 0

缺 `human-review.md` 或未放行 → 退回 `human-review-guide`，不跑 CI。

## 出口门禁

- [ ] 编译通过
- [ ] 静态分析通过
- [ ] 竞态检测通过（参数为空则登记跳过）
- [ ] 架构约束通过
- [ ] 全量测试通过
- [ ] 覆盖率 ≥80%
- [ ] 安全扫描通过
- [ ] 有脚本时 6 份 `gate-*.md` 已落盘；`[DEGRADED]` 已人工签名