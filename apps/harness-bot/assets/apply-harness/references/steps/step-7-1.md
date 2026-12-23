# Step 7.1: 初始化共享语言上下文

> 来源：apply-harness/SKILL.md；拆分序号 7-1。仅按需读取本步骤，不要整体加载。


从 `harness-core/templates/CONTEXT.md` 复制到 `.harness/CONTEXT.md`，从 `harness-core/templates/CONTEXT-FORMAT.md` 复制到 `.harness/CONTEXT-FORMAT.md`：

```
.harness/
├── CONTEXT.md          ← 领域语言术语表（活词典）
└── CONTEXT-FORMAT.md   ← CONTEXT.md 编写规范
```

> **CONTEXT.md 的作用**：AI 与人类之间的共享语言机制，记录项目特有的领域术语、缩写、决策、约定。由 `domain-modeling` 技能在对话中主动维护——术语敲定后**当场写**，不批量累积。每次对话结束时，AI 应检查是否有新术语/决策需要补充。
> **CONTEXT-FORMAT.md 的作用**：定义 CONTEXT.md 的编写规范（只存术语、要有主见、定义克制、只收项目特有概念）。
