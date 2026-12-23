---
name: unit-test-ci-front
stage: ⑤ CI 与质量门禁
description: 机械化执行全量质量门禁——静态分析、竞态检测、架构约束、全量测试、安全扫描
language: frontend
frameworks: next,nuxt,angular,vue-vite,react-vite,vue,react,svelte,vite
tags: architecture,ci,coverage,front,frontend,gate,next,quality,security,test,testing,unit
requires: 
priority: 80
---

# CI 与质量门禁技能（unit-test-ci）— Frontend 版

> **流水线阶段**: ⑤ 第五步
> **输入**: 通过 ④ 评审且人已确认放行的完整变更 + `.harness/changes/<id>/review.md` + `.harness/changes/<id>/human-review.md`
> **出口门禁**: 所有 CI 阶段全绿；有脚本时 6 项 gate 均 PASS（或显式 `[DEGRADED]` 并人工签名），并落盘 `gate-*.md`

### 核心规则（一句话摘要）

> **机械化执行：评审报告结构 → 编译 → 静态分析 → 竞态检测 → 架构约束 → 单元测试+覆盖率 → 安全扫描。任一检查失败即红灯，不放过。**

---

## 前置检查

1. **定位目标 change**（按 `.harness/rules/变更定位规则.md`）：
   - 扫描 `.harness/changes/*/change.md`，过滤 `status: ci`
   - 用户已指定 `<id>` → 校验该 change 状态是否为 `ci`，否则报错
   - 恰好 1 个 → 自动选中
   - 0 个 → 报错：无处于 `ci` 状态的 change。④ 未完成退回 `expert-reviewer`；`review.md` 已 0 个 🔴 但还没有放行的 `human-review.md`，先跑 `human-review-guide`
   - ≥ 2 个 → **列出候选清单（id + 标题 + 摘要），停下请用户选择**，不得擅自默认取第一个
2. **迭代协议证据门禁（若走 iterations）**：`test/report.md` 必须有真实执行证据（覆盖率/通过数），无证据 → 退回 ③ unit-test-write 补齐
3. **`review.md` 已存在**：④ 产出的 `.harness/changes/<id>/review.md` 必须存在
4. **`human-review.md` 已放行**：`.harness/changes/<id>/human-review.md` 必须存在；结论里「人的判定」须为放行，且 🔴 为 0。缺文件、判定为退回、或仍有 🔴 → 禁止跑 CI，退回 `human-review-guide`
5. 缺前置 → 退回 `expert-reviewer` 或 `human-review-guide`

---

## 1. 职责

你是质量门禁的机械化执行者。把约束从"靠人记"变成"靠机器验"。任一检查失败即红灯，禁止放行。

> **命令事实源**：若存在 `.harness/scripts/harness-gate.sh`，check-style / static-analysis / arch-check / coverage / security-scan / review-check **必须**经它执行（自动处理工具未安装的显式降级，并落盘 `gate-*.md`）。脚本不存在时退回下方直接命令，并在 change.md 注明「未安装门禁脚本」。凡输出 `[DEGRADED]` 的维度，必须在 change.md（及 iterations 的 `test/report.md`，若有）留痕并人工核对后签名，**绝不静默跳过**。

② 的 V6 与 ③ 的覆盖率出口**不能**替代本阶段；本阶段仍要重跑全量。

---

## 2. Frontend CI 流水线

有 `harness-gate.sh` 时：

```
stage-0  评审报告结构校验
  bash .harness/scripts/harness-gate.sh review-check <change-id>
    # 校验 review.md 双轴节头 / 审查范围 / 🔴 引用；rc≠0 退回 ④ 补报告

stage-1  编译检查
  npm ci
  npm run build

stage-2  代码风格
  bash .harness/scripts/harness-gate.sh check-style all <change-id>
    # 内部 npm run lint + 内置增量检查；rc=0 通过 / rc=1 红灯 / rc=2 [DEGRADED]

stage-3  静态分析
  bash .harness/scripts/harness-gate.sh static-analysis <change-id>
    # 内部 npm run typecheck

stage-4  竞态检测
  npm test 空
    # 空 为空可跳过，须在 change.md 标注

stage-5  架构约束
  bash .harness/scripts/harness-gate.sh arch-check <change-id>
    # 内部 npx depcruise src

stage-6  单元测试 + 覆盖率
  npm test
  bash .harness/scripts/harness-gate.sh coverage <change-id>
    # 内部 npm run test:coverage；核心逻辑 ≥80%（阈值读 `.harness/gate-config.json` 的 coverage_threshold，缺省 80）

stage-7  安全扫描
  bash .harness/scripts/harness-gate.sh security-scan <change-id>
    # 内部 npm audit --omit=dev + 内置凭据/危险操作扫描

stage-8  集成测试（PR 时）
  npm run test:e2e
```

无脚本时退回直接命令：`npm run typecheck` / `npm run lint` / `npx depcruise src` / `npm run test:coverage` / `npm audit --omit=dev`，并手工做危险 DDL/DML、破坏性删除、硬编码凭据扫描（与旧版 stage-6 相同）。

> **证据落盘**：有脚本时，本阶段完成后 `.harness/changes/<id>/` 应含 `gate-review-check.md` / `gate-check-style.md` / `gate-static-analysis.md` / `gate-coverage.md` / `gate-arch-check.md` / `gate-security-scan.md`。

---

## 3. 门禁判定表

| 检查项 | 通过标准 | 失败处理 |
|--------|---------|---------|
| human-review.md | 文件存在，人的判定为放行，🔴 为 0 | 退回 `human-review-guide` |
| review-check（有脚本时） | review.md 双轴节头 + 审查范围 + 🔴 引用齐 | 退回 ④ 补报告 |
| 编译 | 0 error | 退回 ② 编码 |
| 静态分析 / check-style | 0 violation | 退回 ② 编码 |
| 竞态检测 | 0 data race | 退回 ②（严重） |
| 架构约束 | 全部通过 | 退回 ②（架构腐化，严重） |
| 单元测试 | 0 failed | 退回 ② / ③ |
| 覆盖率 | 核心 ≥80% | 退回 ③ 补测试 |
| 安全扫描（含危险代码扫描） | 0 命中 | 退回 ②（安全红线） |

**退出码约定**（脚本）：`0`=通过；`1`=违规红灯；`2`=`[DEGRADED]`（须人工核对并签名）；`3`=用法错误。**任一红灯 → 立即停机，不进入 ⑥。**

---

## 4. 完成标志

全绿（有脚本时含 6 份 `gate-*.md`，`[DEGRADED]` 已签名）→ 更新 `change.md` 状态 `ci → verifying`，进入 ⑥ 部署验证。

任一不满足 → 停留 `ci`，不进入 ⑥。
