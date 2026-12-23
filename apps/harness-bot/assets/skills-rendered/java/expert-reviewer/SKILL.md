---
name: expert-reviewer-java
stage: ④ 专家评审
description: 双轴并行代码审查（Spec 需求匹配 + Standards 规范合规），0 个严重问题方可放行
language: java
frameworks: spring-boot,quarkus,micronaut,vertx,dropwizard,spring-mvc,dubbo,spring-cloud-alibaba,spring-ai,spring-ai-alibaba,langchain4j
tags: expert,harnessing,java,quality,requirements,review,reviewer,spring-boot,standard
requires: 
priority: 85
---

# 专家评审技能（expert-reviewer）— Java 版

> **流水线阶段**: ④ 第四步
> **输入**: `status: reviewing` 的 change.md + 实现代码 + 单元测试
> **产出**: `.harness/changes/<id>/review.md`
> **出口门禁**: 完整报告已落盘，且 0 个 🔴 严重问题。宿主有 subagent 时必须真实派发双轴子任务。0 个 🔴 之后还要跑 `human-review-guide`，人确认放行才进入 `ci`。

### 核心规则（一句话摘要）

> **不手下留情。Spec 轴查是否做对了事，Standards 轴查是否合规做事。两轴分开写，禁止合成一句「总体不错」。本技能只评审、不改业务代码。**

---

## 前置检查

1. **定位目标 change**（按 `.harness/rules/变更定位规则.md`）：
   - 扫描 `.harness/changes/*/change.md`，过滤 `status: reviewing`
   - 用户已指定 `<id>` → 校验该 change 状态是否为 `reviewing`，否则报错
   - 恰好 1 个 → 自动选中
   - 0 个 → 报错：无处于 `reviewing` 状态的 change，退回 ③ unit-test-write
   - ≥ 2 个 → **列出候选清单（id + 标题 + 摘要），停下请用户选择**，不得擅自默认取第一个
2. **锁定审查范围**（未提交 + 已提交都要算）：
   - 工作区：`git diff HEAD`（含未暂存/已暂存相对 HEAD）
   - 已提交：相对默认基线（`main` / `master` / `develop` 或用户指定）的 `git merge-base ... HEAD` 再 diff；基线不明则问用户，不得假装没提交
   - **两段都为空** → 报错「无变更可审查」，停下让用户确认范围；**不要默认退回 ③**（也可能是已合入错分支或状态切错）
   - `git rev-parse --verify HEAD` 失败同样报错退回
   - 报告开头写明范围：基线、分支、文件数、增减行、是否含未提交
3. **捕获两轴共同输入**（一次生成，派发时原样传给两个子任务）：工作区 `git diff HEAD` + 相对基线的已提交 diff + `git log --oneline -5` + `change.md` 全文 + `.harness/rules/` 规范清单（含 `数据库命名规范.md`）
4. `review.md`：不存在则新建；已存在则先复制为 `review.prev.md` 再覆盖，保留上一轮 🔴
5. 缺前置（无 reviewing 卡）→ 退回 ③ unit-test-write

> **机器门禁边界**：④ **不跑** `harness-gate.sh`，也**不落盘** `gate-*.md`。`review.md` 的双轴节头 / 审查范围 / 🔴 引用结构由 ⑤ 跑 `harness-gate.sh review-check <id>` 校验。

---

## 领域技能加载（混合模式）

评审过程中按 **diff 内代码特征** 注入领域检查清单。只读清单，**禁止**在本技能里顺便改业务代码或生成封装实现。

| 检测条件（语言中性） | 加载技能 | 补充哪几维 |
|---------|---------|---------|
| Redis / 缓存客户端调用 | `redis-cache-wrapper` | 4~6 |
| 迁移脚本（`migrations/`、`V*__*.sql`、语言包迁移目录） | `database-migration-toolkit` | 4~6 |
| 库表/SQL/实体持久化字段（`ALTER`、Mapper、`@Table` 等） | 对照规则 `数据库命名规范.md` + wiki `数据模型.md`（及 `ORM与库表映射.md` 若有） | 4 |
| 消息队列生产/消费 | `kafka-toolkit` / `rocketmq-toolkit` / `rabbitmq-toolkit`（按依赖出现的那个） | 4~6 |
| K8s/Helm 清单（`k8s/`、`charts/`、`kind: Deployment` 等），**不是**任意 `*.yaml` | `k8s-release-toolkit` | 4~6 |
| diff 中出现 dump / 火焰图 / GC 日志，或用户明确要求看性能 | `performance-toolkit` | 5 |
| 密钥、注入、鉴权、未校验外部输入 | `security-toolkit` | 6 |
| 敏感字段加密、密文列、`AES_ENCRYPT` / 视图触发器加密 | `db-encrypt-toolkit` | 4~6 |
| 出站 HTTP 客户端 | `http-client-toolkit` | 4~6 |
| gRPC / `.proto` | `grpc-toolkit` | 4~6 |
| 日志配置或日志调用 | `logging-toolkit` | 5~6 |
| 定时任务 / cron | `scheduler-toolkit` | 4~6 |
| 对象存储客户端（S3/OSS/MinIO/COS 等） | `oss-toolkit` | 4~6 |
| Excel 导入导出 | `excel-toolkit` | 4~6 |
| 事件总线发布/订阅 | `eventbus-toolkit` | 4~6 |

语言/框架专属技能（如 `java-code-review`、`mybatis-toolkit`、`jpa-toolkit`，在 `harness-{lang}/skills/`）同样按检测条件注入，作为维度 4~6 的补充细则，**不替代**下面 10 维。

`/skill-name` 直接调用是另一条路径（专项生成或排查），**不要**在 ④ 评审会话里改走代码生成。

---

## 审查设计

两轴必须分开成文：

- **Spec 轴**（维度 1~2）：对照 change.md / 迭代协议，是否做对、是否多做
- **Standards 轴**（维度 3~6）：对照 `.harness/rules/` 与代码质量基线，是否合规
- **公共维度**（维度 7~10）：测试 / TDD / 流程 / 领域语言；其中测试质量 🔴 **单独计入总览**，并决定是否退回 ③

## 双轴并行子智能体（必须真实派发）

流程：**fail-fast → 并行派发两个独立子智能体 → 原样聚合**。两轴互不可见对方推理。

### Step A. 捕获评审输入
使用前置检查第 3 步的共同输入。

### Step B. 并行派发（同一时刻一次发出，前台等待）
宿主提供 subagent 原语时**必须使用**。**一次调用派两个只读子任务，禁止串行两次、禁止只派一个拿两份结果。**

- **Spec 轴**：输入 diff/commit + change.md。检查缺失/做错的 AC、越界行为。每条发现引用 change.md 行号。禁止再调用技能或再派生 agent。
- **Standards 轴**：输入 diff/commit + `.harness/rules/` 全部规范（含数据库命名）+ 维度 3~6 检查单。每处违规引用规范文件与条款。仓库规范优先于味道基线。禁止再调用技能或再派生 agent。

### Step C. 聚合
报告分 `## Spec 轴报告` / `## Standards 轴报告` 原样呈现；测试与流程（维度 7~10）由主会话补写，不并入两轴。禁止跨轴选 winner。
宿主无 subagent：**同一会话顺序两遍**，且必须在 review.md 标注「降级模式」，不得伪装成双轴独立。

任一轮有 🔴，另一轴仍要跑完再落盘。

---

## 1. Spec 轴（需求匹配）

### 维度 1: 功能完整性（对照 change.md / iterations 协议）
- [ ] 实现了 **所有** AC？
- [ ] **性质型/横切 AC**（锁内零网络写、热路径日志、全链路下线、开关双端等）：是否用搜索枚举全部位点，而不是只看影响面文件清单？
- [ ] 边界在实现上处理了吗？对应测试是否存在（测试深度见维度 7）？
- [ ] 有 scope creep（未要求的代码/功能）？
- [ ] 实现与设计约束一致？
- [ ] （若走 iterations）`prd.md` 每条 REQ 都有 `solution.md` 任务承接、每条 AC 都有 `test/cases.md` 的 TC 覆盖？

### 维度 2: SDD 合规
- [ ] `change.md`（或 `prd.md`）是否足够构成规格真相源？
- [ ] 实现是否严格对齐 change.md / prd.md，而非擅自扩 scope？
- [ ] （若走 iterations）REQ/AC/TC 编号一致、无孤立 TC、无缺失 AC 的 TC？

---

## 2. Standards 轴（规范合规）

### 维度 3: 架构合规（对照 工程结构.md）
- [ ] 模块间仅通过接口通信？依赖方向正确（按 `工程结构.md`）？
- [ ] 新架构决策是否补了 ADR？

### 维度 4: 编码规范（对照 编码规范.md）
- [ ] 命名、Javadoc 合规？
- [ ] 无硬编码密钥 / 魔法值？
- [ ] LLM/外部调用有超时+重试+限频+降级？
- [ ] 异常/错误处理完整（不吞、不空 catch、不忽略错误返回）？
- [ ] **若 diff 含 DDL / SQL 列名 / 持久化实体字段**：表名、列名、索引名与 `.harness/wiki/数据模型.md` 逐字一致，且符合 `数据库命名规范.md`；应用层映射符合 `ORM与库表映射.md`（若有）。不一致 → 🔴

### 维度 5: 代码质量
- [ ] 函数/方法 ≤50 行 / 文件 ≤500 行 / 圈复杂度 ≤10？
- [ ] 无未使用 import/变量/方法？
- [ ] 无重复代码块？
- [ ] 日志级别合适？热路径无「每条消息一条 Info」、无整对象/隐私明文落日志？

**代码味道基线**（Fowler, _Refactoring_ ch.3）——可能性判断而非硬违规，仓库规范优先；工具已能查的跳过。

| 味道 | 检查点 | 说明 |
|------|--------|------|
| Mysterious Name | 函数/变量名是否揭示意图 | 想不到好名字意味着设计不清 |
| Duplicated Code | 相同逻辑形状出现在多处 | 提取共享部分 |
| Feature Envy | 方法取别人数据多于自己数据 | 把方法移到它羡慕的数据上 |
| Data Clumps | 相同字段/参数总一起出现 | 打包成新类型 |
| Primitive Obsession | 原始类型代表领域概念 | 给概念一个专有类型 |
| Repeated Switches | 同一类型的 switch/if 链重复 | 多态或映射表 |
| Shotgun Surgery | 一个逻辑改动散落多处 | 聚集到同一模块 |
| Divergent Change | 一个文件因多种原因被改 | 拆分为单一职责 |
| Speculative Generality | 为未来需求提前加的抽象 | 删掉，直到真有需求 |
| Message Chains | 长链 a.b().c().d() | 在第一个对象上隐藏路径 |
| Middle Man | 类/函数只是转发 | 砍掉，直接调目标 |
| Refused Bequest | 子类大部分继承被重写/忽略 | 放弃继承，用组合 |

### 维度 6: 安全
- [ ] 外部输入已校验？
- [ ] 日志无敏感信息（Token/密码/隐私）？
- [ ] 危险 schema 变更（DROP / TRUNCATE / ALTER 等）及无范围约束的批量删除是否走了审批？业务删除（按 AC 删除指定记录）**不因语句类型打 🔴**；无 WHERE/租户/鉴权、与 AC 软删/硬删不符、或规格外的破坏性删除 → 🔴
- [ ] 递归删目录等破坏性文件操作是否受控？
- [ ] 无硬编码生产密钥（连接串、Token、Secret 走环境变量/配置中心）？

---

## 3. 公共维度

### 维度 7: 测试质量（🔴 计入总览；此类问题退回 ③）
- [ ] 覆盖所有 AC 与边界？
- [ ] 测了降级逻辑？
- [ ] 核心覆盖率 ≥80%？
- [ ] Mock 合理（不 Mock 自己写的类）？

### 维度 8: TDD 合规
- [ ] 核心业务逻辑是否体现测试先行（② 留下的失败测试或 ③ 独立入口补的 Red）？
- [ ] 测试是否覆盖 AC / 边界 / 降级路径？

### 维度 9: 流程合规
- [ ] 变更范围与 change.md「影响面」一致、无夹带？
- [ ] 「影响面 / 契约影响 / 设计约束」里写明的交付（wiki/ADR/配置/回滚/文档）是否兑现或标明不适用？（不含「变更关系」边）

### 维度 10: 领域语言一致性（对照 CONTEXT.md）
- [ ] 代码中的术语与 `.harness/CONTEXT.md` 一致？
- [ ] 新引入的领域概念是否已在 CONTEXT.md 中定义？

---

## 4. 输出格式（写入 review.md）

> **无论有无 🔴，都必须先把完整报告写入** `.harness/changes/<id>/review.md`。未落盘不得改状态、不得进入 ⑤。
> 总览 🔴 数 = Spec + Standards + 测试质量（维度 7）三类严重项之和。🟢 通过项必须按维度填写，禁止只写问题。

```markdown
# 📋 评审报告: C-NNN

## 总览
- 审查范围: 基线 <ref> + 工作区；N 个文件，+N/-N 行
- 分支: <branch-name>
- 🔴 严重问题: N（必须修复）
- 🟡 建议改进: N（推荐修复）
- 🟢 通过项: N
- 建议退回: 无 / ② coding-skill / ③ unit-test-write

## Spec 轴报告（需求匹配 · 维度 1~2）
### 🔴 严重问题
### 🟡 建议改进
### 🟢 通过项

## Standards 轴报告（规范合规 · 维度 3~6）
### 🔴 严重问题
### 🟡 建议改进
### 🟢 通过项

## 测试与流程（维度 7~10）
### 🔴 严重问题
### 🟡 建议改进
### 🟢 通过项

## 结论
<一句话结论 + 退回目标>
```

---

## 5. 严重程度标准

| 级别 | 定义 | 示例 |
|------|------|------|
| 🔴 严重 | 功能缺失或做错 / 安全漏洞 / 架构依赖打穿 / 测试未覆盖必测 AC·边界·降级或覆盖率不达标 | Missing AC；横切 AC 只改了清单内文件；模块穿透调用 |
| 🟡 建议 | 不立即出错但影响可维护/性能。**改善即批准**：风格差异、命名偏好只记 🟡，不得升成 🔴 | 方法过长、缺 Javadoc、味道基线、TDD 痕迹弱但行为已测 |

架构摩擦（浅模块、耦合过深等）本身默认 🟡，建议再跑 `arch-review` 做体检，不挡 ④ 除非已构成依赖打穿（那是 🔴）。
领域语言不一致：调用 `domain-modeling` 修正术语；未定义核心术语且已写入代码 → 🔴。

---

## 6. 完成标志

无论审查结果如何，**必须先**写入 `review.md`（含 🟢），然后：

1. 宿主有 subagent 却未真实派发双轴 → 停留 `reviewing`，不算完成
2. **0 个 🔴** → 先运行 `human-review-guide`。人在 `human-review.md` 确认放行且没有新的 🔴 后，才把状态改为 `reviewing → ci`，进入 ⑤ CI 门禁。风格和命名偏好不挡这一步
3. **仅维度 7（及纯测试缺口的维度 8）有 🔴** → 状态 `reviewing → testing`，退回 ③；review.md 作补测依据
4. **Spec / Standards（维度 1~6）或流程交付（维度 9）有 🔴** → 状态 `reviewing → coding`，退回 ②；若测试也有 🔴，在报告里写明 ② 修完后须再经 ③
5. 未写 review.md → 停留 `reviewing`，不算本阶段完成
