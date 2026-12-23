# apply-harness 路由索引

> 由构建脚本从源 `apply-harness/SKILL.md`（113956 字符）自动拆分。
> Bot 初始化项目时先读本索引，再按步骤读取 `references/steps/*.md` 与对应框架参数块，**不要整体加载源技能**。

## 步骤索引

| # | 步骤 | 文件 | 字符 |
|---|---|---|---|
| 1 | Step 1: 检测项目语言与框架 | `references/steps/step-1.md` | 7690 |
| 2 | Step 2: 读取项目名称 | `references/steps/step-2.md` | 415 |
| 3 | Step 3: 渲染 owner.md（灵魂生成） | `references/steps/step-3.md` | 696 |
| 4 | Step 4: 复制规则文件 | `references/steps/step-4.md` | 1077 |
| 5 | Step 5: 渲染技能模板 + 复制技能文件 | `references/steps/step-5.md` | 9429 |
| 6 | Step 5.5: 检测当前 AI 工具并生成技能目录 | `references/steps/step-5-5.md` | 3241 |
| 7 | Step 6: 初始化变更追踪 | `references/steps/step-6.md` | 336 |
| 8 | Step 6.1: 初始化机器可读迭代协议（可选增强） | `references/steps/step-6-1.md` | 660 |
| 9 | Step 7: 初始化领域知识库 | `references/steps/step-7.md` | 623 |
| 10 | Step 7.1: 初始化共享语言上下文 | `references/steps/step-7-1.md` | 536 |
| 11 | Step 7.2: 初始化动态事实来源与公共能力依赖声明 | `references/steps/step-7-2.md` | 519 |
| 12 | Step 7.3: 初始化确定性门禁层（`.harness/scripts/` + `.harness/hooks/`） | `references/steps/step-7-3.md` | 1437 |
| 13 | Step 8: 输出项目摘要卡片 | `references/steps/step-8.md` | 698 |

## 框架参数

共 87 个参数块（Java / Python / Go / Rust / Frontend 各主流框架与构建工具组合），完整索引见 [`references/frameworks/INDEX.md`](references/frameworks/INDEX.md)。

## 使用方式

1. 读步骤 1（检测）→ 用 `assets/detect.json` 的机器规则得到 language/framework/buildTool；
2. 读步骤 2–7 生成 `.harness/`，参数取自 `assets/params/{lang}.json`，不要猜命令；
3. 未验证命令留空并在摘要卡片标注 `unverified`；
4. 生成后提交 `chore(harness): apply harness for <project>`，由审批卡确认。
