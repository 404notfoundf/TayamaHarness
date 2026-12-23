# 技能缺口清单

> 对照《别只盯着 AI Coding》与 [端到端能力对照清单](ok-platform-feature-list.md)，记录 TayamaHarness 还缺什么。
> 下面列出的 6 个技能和 E1～E4 已经落在 `harness-core/skills/`。对话侧可行性技能仍然不建。平台四阶段与技能包状态机分开。
> 边界见 [平台 vs Skill](platform-vs-skill-boundary.md)。

已有出口保持不变：② 收尾 V6，③ 核心覆盖率 ≥80%，④ 有子任务时双轴真实派发，⑤ 才经 `harness-gate.sh` 落 `gate-*.md`。技能名不加前导斜杠。语言包是 Java、Python、Go、Rust、Frontend。

---

## 一、对照

| # | 能力 | 本仓库现状 | 判定 |
|---|---|---|---|
| 1 | 访谈式评审：先复述再追问 | `harnessing` 追问前先复述意图 | 已落地 E1 |
| 2 | PM 收集池 | PRD 导入、文档校验、生成 Change、看板已有 | 平台已覆盖 |
| 3 | 可行性 7 维，总分 ≥60 才推进 | 平台已做规则评分和 `409 FEASIBILITY_REJECTED`。对话侧轻量技能没有 | 不再记为「可行性未做」。不新建技能 |
| 4 | 需求落到哪个仓库 | `repo-discovery` 用 `.harness/repo-map.yaml` 打分 | 已落地。多仓索引仍归平台 |
| 5 | 技术方案施工图 | `tech-design` 产出 `solution.md`；未确认不得进入 `coding-skill` | 已落地 |
| 6 | 简单优先、发现但不碰 | `coding-skill` 已写成自检，范围外写入「发现但不碰」 | 已落地 E2 |
| 7 | 审查：风格问题不挡合并 | `expert-reviewer` 写明改善即批准，风格和命名偏好不升成 🔴 | 已落地 E3 |
| 8 | 给人看的意图级审查清单 | `human-review-guide` 在进入 `ci` 前请人确认 | 已落地 |
| 9 | 开工前影响面扫描 | `impact-analysis` 产出 `impact.md`。`harness-relate` 仍管事后关系链 | 已落地 |
| 10 | 知识前置注入 | 流水线技能消费 wiki / change；`archive.md` 可回流 | 已有机制 |
| 11 | 知识老化：TTL、置信度、随代码刷新 | `knowledge-aging` 与 `knowledge-health` 分开。retro / ship 上报 `knowledge-feedback.md` | 已落地 E4 |
| 12 | 能力边界四象限 | 平台有能力边界清单表，没有四象限判定，也没有月度校准 | 平台表已有；判定和校准未做 |
| 13 | 结构化 Spec 流转 | 规格卡、`change.md` 状态机已有 | 已落地 |
| 14 | 新人上手流程 | `onboard-newbie` 带一条最小需求走完流水线 | 已落地 |
| 15 | 知识蒸馏置信度 | `knowledge-aging` 使用 0～1 置信度 | 并入知识老化，已落地 |
| 16 | 用本仓库开发本仓库 | PRD 平台与技能包同库 | 已落地 |

---

## 二、本轮已落地

### 技术方案生成

`tech-design` 先跑 `impact-analysis`，再按五条纪律写 `solution.md`：按依赖排序、垂直切片、单步不超过 5 个文件或 2 个子系统、每两三步有检查点、写完做对抗式自审。待确认问题收成问题池，人确认后才把状态改为 `confirmed`。

### 开工前影响面

`impact-analysis` 扫调用点、配置、测试夹具和文档，写出「需同步修改」和「发现但不碰」。产物是 `.harness/changes/<id>/impact.md`。

### 知识老化

`knowledge-aging` 扫 TTL、置信度和与代码不符。`knowledge-health` 仍只做静态检查。两者不合并成同一入口。平台侧 TTL 聚合仍未做。

### 给人的审查引导

`human-review-guide` 在 `expert-reviewer` 之后给出 3～5 条意图级核查。风格差异记 🟡。人确认放行后，change 才从 `reviewing` 进入 `ci`。

### 仓库匹配与新人上手

`repo-discovery` 和 `onboard-newbie` 是通用技能，不插入六阶段主链。

### 现有技能上的增强

| 编号 | 技能 | 已写入 |
|---|---|---|
| E1 | `harness-me`、`harnessing` | 追问前先用自己的话复述意图，请人确认 |
| E2 | `coding-skill` | 实现后自问能不能更少；范围外发现写入「发现但不碰」，不直接改 |
| E3 | `expert-reviewer` | 风格和命名偏好不升成 🔴 |
| E4 | `harness-retro`、`harness-ship` | 发现注入知识和代码不符时写入 `.harness/retro/knowledge-feedback.md` |

---

## 三、不再当成「没做」的项

这些已经在 Harness Flow（`com.tayama`）里：

- 7 维规则评分，加权总分 ≥60 为 `pass`，<60 为 `reject`
- 创建 Change 后自动评估；评估失败不阻断创建
- 推进时 `reject` 返回 `409 FEASIBILITY_REJECTED`
- 目标阶段审批未通过返回 `409 APPROVAL_REQUIRED`，并留下待审批任务
- 运营度量总览和报表
- 看板仍是四列

因此不单独立项「可行性检查技能」，也不把「流水线完全没有拦截」写进缺口。

对话侧的轻量打分、四象限执行模式、能力边界月度校准，仍然没做。它们留在平台侧后续项里。

---

## 四、和平台的分工

| 能力 | 放哪 |
|---|---|
| 粗想法到可开发文档、看板、审批、度量 | 平台，已有 |
| 评估拦截 | 平台，已有 |
| 方案生成、开工前扫描、本地知识老化入口 | 技能包，已落地 |
| 知识随代码增量刷新、多仓索引 | 平台，未做 |
