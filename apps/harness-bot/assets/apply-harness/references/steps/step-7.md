# Step 7: 初始化领域知识库

> 来源：apply-harness/SKILL.md；拆分序号 7。仅按需读取本步骤，不要整体加载。


从 `harness-core/templates/wiki/` 复制到 `.harness/wiki/`，从 `harness-core/templates/tech/` 复制到 `.harness/tech/`：

```
.harness/wiki/
├── _TEMPLATE/知识文件模板.md   ← 业务知识模板（frontmatter: title/category/tags/status/version/source）
├── 业务模型.md     ← 业务结构与关系模板，待补充
├── 接口协议.md     ← 接口契约模板，待补充
├── 数据模型.md     ← 数据模型模板，待补充
├── 架构决策.md     ← ADR 记录模板，待补充
└── ADR-FORMAT.md   ← ADR 编写规范（什么值得写 / 怎么写）

.harness/tech/
└── _TEMPLATE/链路模板.md       ← 技术上下文模板（链路/观测方式/废弃状态，含 wiki_ref）
```

> 分层纪律见 `rules/知识库治理规则.md`：wiki 存业务知识、tech 存技术上下文，不复制代码，事实来源（source）必填、链接用相对路径。
