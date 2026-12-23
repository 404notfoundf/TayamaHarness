# Step 7.2: 初始化动态事实来源与公共能力依赖声明

> 来源：apply-harness/SKILL.md；拆分序号 7-2。仅按需读取本步骤，不要整体加载。


从 `harness-core/templates/动态事实来源.md` 复制到 `.harness/动态事实来源.md`，从 `harness-core/templates/skill-dependencies.json` 复制到 `.harness/skill-dependencies.json`：

```
.harness/
├── 动态事实来源.md          ← 动态事实（工作项/环境/日志/DB/配置）经 MCP/CLI 连接清单
└── skill-dependencies.json  ← 公共能力依赖声明（来源 + 兼容版本，声明而非复制）
```

> **动态事实来源**：稳定上下文进 Git，动态事实从权威系统实时查询，两者在 Agent 执行时汇合。
> **skill-dependencies.json**：公共能力声明依赖而非复制进项目，便于统一升级（三层结构见 `rules/开发流程规范.md §1.1`）。
