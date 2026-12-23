# 评审报告结构门禁 — `.harness/scripts/review-check.sh`

## 一、用途

⑤ `unit-test-ci` 的 6 项机器门禁之一。它**不重做双轴评审**，只机械核对
`.harness/changes/<id>/review.md` 的结构是否可对账：

- 文件在不在
- 有没有 `## Spec 轴报告` 与 `## Standards 轴报告`
- 总览有没有「审查范围」
- 两轴是否各有 `### 🔴 严重问题` 节；非空 🔴 条目能不能回溯到规范文件、行号、hunk 或 `change.md`

双轴内容质量仍由 `expert-reviewer` 负责。`human-review-guide` 的意图级核查也不替代本门禁：人确认的是意图，本脚本确认的是评审报告结构。

## 二、调用方式

```bash
bash .harness/scripts/review-check.sh <change-id>
# 等价总入口： bash .harness/scripts/harness-gate.sh review-check <change-id>
```

`change-id` 必填。缺参 → stderr 打印用法并 `exit 3`。

## 三、运行原理

1. **定位报告**：读 `.harness/changes/<id>/review.md`。文件不存在 → `[FAIL]`，累计失败。
2. **双轴节头**：用前缀匹配 `## Spec 轴报告` / `## Standards 轴报告`，兼容后面带括号的写法，例如 `## Spec 轴报告（需求匹配）`。
3. **审查范围**：全文检索「审查范围」。模板总览第一项就是这一栏。
4. **🔴 节与引用**：
   - 进入某一轴后，收集 `### 🔴 严重问题` 下的列表项；
   - 非空条目必须带引用特征：`.md` 引用、`L<行号>`、`hunk:` 或 `change.md`；
   - 节头在、列表为空，视为 0 个严重问题，通过；
   - 轴节头在但找不到 🔴 节头，失败。
5. **落盘**：无论通过与否，只要带了 change-id，末尾调用 `report.sh review-check <id>`，写出 `gate-review-check.md`。

本脚本不跑构建、不测覆盖率，也没有 `[DEGRADED]` 分支。结构不合规就是违规。

## 四、如何出结果

- stdout：`[OK]` / `[FAIL]` / `[PASS]`，失败时打印缺节头或无引用的条目（最多 10 行）。
- 退出码：`0` 通过 / `1` 违规 / `3` 用法错误。没有 `2`。
- 证据：`report.sh` → `.harness/changes/<id>/gate-review-check.md`。

## 五、结果不满足时如何报错

| 情形 | 表现 | 处理 |
|---|---|---|
| 没传 change-id | stderr 用法 + rc=3 | 补上变更 id 再跑 |
| `review.md` 不存在 | `[FAIL] review.md 不存在` + rc=1 | 先跑 `expert-reviewer`，把报告写进该目录 |
| 缺 Spec / Standards 轴节头 | `[FAIL] 缺少 '## Spec 轴报告'` 等 + rc=1 | 按模板补双轴报告，不要只写一段总评 |
| 总览没有「审查范围」 | `[FAIL] 总览缺少 '审查范围' 标注` + rc=1 | 写明基线、工作区和 diff 范围 |
| 🔴 条目没有引用 | `[FAIL] …存在无引用条目` + rc=1 | 每条严重问题补规范文件、行号、hunk 或 `change.md` |

⑤ 看到 rc=1 即红灯，不能进入 ⑥。

## 六、与其他文件的关系

- 模板源：`skills/harness-core/templates/scripts/review-check.sh`
- 报告模板：`skills/harness-core/templates/changes/_TEMPLATE/review.md`
- 调用方：⑤ `unit-test-ci`，经 `.harness/scripts/harness-gate.sh review-check <id>`
- 上游技能：`expert-reviewer` 产出 `review.md`；`human-review-guide` 在评审后请人确认，不改本脚本的结构检查
- 证据：`report.sh` → `gate-review-check.md`
- 总入口说明：见 [07-harness-gate.md](07-harness-gate.md)
