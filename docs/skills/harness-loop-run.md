# 自主收敛循环 — harness-loop-run

> **技能标识**: `harness-loop-run`
> **使用场景**: "把这个 change 无人值守地推到可评审状态"——烧掉机械收敛段
> **终态**: `review.md` 落盘且 🔴 为 0 后停机，交人跑 `human-review-guide`。绝不自动进入 CI / 部署 / 发布

## 它做什么？

把机械收敛段 `coding → testing → reviewing` 烧成一个自主循环：从 change 的当前 `status` 出发逐阶段自动推进。`expert-reviewer` 写出 0 个 🔴 的 `review.md` 后停机，等人跑 `human-review-guide`。本引擎不把状态改成 `ci`。派发的技能必须跑完当前出口：② 含 V6 与独立复核，③ 含覆盖率 ≥80%，④ 含双轴报告。不跑 ⑤，也不跑 `harness-gate.sh`。

> ⛔ **终态停在人工审查前**：本引擎只覆盖机械收敛段。AI 评审通过后成功停机，交人跑 `human-review-guide`。人确认放行后才进入 `ci`。**绝不**自动进入 CI / 部署 / 发布。

## 核心机制

### 循环算法

```
当前 status = change.md frontmatter 的 status 字段
steps = 0
loop:
  if status == reviewing 且 review.md 已有 0 个 🔴: → 核双轴后成功停机，等人跑 human-review-guide
  if status not in 收敛段:    → blocked 停机
  next_skill = 映射表[status]
  steps += 1
  if steps > max_steps:      → 预算耗尽，停机交还人类
  派发 next_skill → fresh subagent（--autonomous，必须跑完该阶段当前出口）
  重读 change.md 的 status（git diff 验证 status 行确实变了）
  if status == reviewing 且 review.md 缺双轴 → blocked
  if status 未前进（stuck）:  → stuck-stop，停机交还人类
```

### 阶段映射表

| 当前 status | 派发技能 | 成功后新 status |
|-------------|---------|----------------|
| `coding` | `/coding-skill <id>` | `testing` |
| `testing` | `/unit-test-write <id>` | `reviewing` |
| `reviewing` | `/expert-reviewer <id>` | 仍为 `reviewing`（0 严重问题后停机，等人跑 `human-review-guide`） |

### 参数

- 必选：change `<id>`
- 可选：`--max-steps`（迭代上限，缺省 **4**）
- 未指定 `<id>` → 自动扫描收敛段中的 change；恰好 1 个自动选中；0 个报错停机；≥2 个停下列出候选请人类选择

## 派发纪律

- **每个 stage 派发给一个 fresh subagent**：上下文相对隔离，防止长循环中上下文污染累积
- 派发时带完整上下文指针（change.md + `.harness/wiki/*` + `.harness/rules/`），不把内容塞进循环主进程
- 每个 subagent 声明 `--autonomous`：不暂停、不询问、只按技能流程执行到当前出口门禁
- subagent 返回后**重读 change.md 的 status**，而不是信任其口头汇报——状态字段才是真相源
- `expert-reviewer` 跑完后核 `review.md`：必须存在且含 `## Spec 轴报告` 与 `## Standards 轴报告`，🔴 为 0；缺了就 blocked。通过后停机等人

## 停机信号（机器可读）

```
<<<HARNESS next=<coding|testing|reviewing> step=<n>/<max_steps> status=<当前status>>>>
<<<HARNESS done stage=reviewing>>>                   # 成功停机：AI 评审通过，交人跑 human-review-guide
<<<HARNESS blocked reason="<原因>">>>                # 被阻塞：需要人类决策
<<<HARNESS stuck  stage=<status> attempt=<n>>>       # 同阶段无进展
<<<HARNESS budget-exhausted steps=<n> max=<max_steps>>>  # 预算耗尽
```

## blocked / stuck 判定

- **blocked**：subagent 返回"缺前置/规格不明确/需人类审批/发现需人类决策的架构问题" → 立即停机交还人类；`status: ci` 但 `review.md` 缺双轴同样 blocked
- **stuck**：同一 `status` 连续 **2** 次迭代未前进 → 停机交还人类
- **打回循环**：`reviewing` 打回 `coding` 是正常的收敛回路，不算 stuck；但同一打回回路累计 > 2 次仍未写出 0 个 🔴 的 `review.md` → 停机交人类判断需求/设计是否本身有问题

## 什么时候用？

- 把 change 从编码一路推到可评审状态，无人值守
- 迭代上限与停机信号可被外层 bash 循环 / CI 解析

## 为什么需要它？

| 问题 | 解法 |
|------|------|
| 机械收敛段反复人工介入 | 烧成自主循环，AI 评审通过后停机等人 |
| 上下文污染导致长循环质量下降 | 每个 stage 独立 fresh subagent |
| 循环失控/死循环 | `--max-steps` 上限 + stuck/blocked 判定 |
| 被花言巧语糊弄"做完了" | 重读 status 字段，`git diff` 验证 |

## 完成标志

- 成功停机：`review.md` 含 Spec / Standards 两轴且 🔴 为 0，`status` 仍为 `reviewing`，已输出 `<<<HARNESS done stage=reviewing>>>` 并提示交人跑 `human-review-guide`
- 或被 blocked / stuck / 预算耗尽停机，已输出对应机器可读信号与人类可读原因
- 全程未触碰 `ci → verifying → done` 及发布链路

## 与其余技能的边界

| 场景 | 归属 |
|------|------|
| 需求/设计关键取舍 | `harnessing` + 人工，**不在本引擎** |
| CI 门禁 / 部署 / 发布 | `/unit-test-ci` `/deploy-verify` `/harness-ship`，**留人**，不在本引擎 |
| 状态总览 | `/harness-status`（只读） |
| 变更间影响 | `/harness-relate impact <id>` |