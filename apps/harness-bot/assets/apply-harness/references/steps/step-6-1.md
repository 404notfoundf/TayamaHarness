# Step 6.1: 初始化机器可读迭代协议（可选增强）

> 来源：apply-harness/SKILL.md；拆分序号 6-1。仅按需读取本步骤，不要整体加载。


从 `harness-core/templates/iterations/` 复制到 `.harness/iterations/`：

```
.harness/iterations/
└── _TEMPLATE/
    ├── prd.md          ← 需求 + 验收标准（REQ/AC）
    ├── solution.md     ← 技术方案（REQ→任务/观测点）
    └── test/
        ├── design.md   ← 测试设计（AC→测试方法）
        ├── cases.md    ← 测试用例（TC）
        └── report.md   ← 测试报告（真实证据）
```

> 复杂需求可将单文件 `change.md` 扩展为多文件迭代协议，使阶段产物可被机器对账。归档与知识回流统一落在 `.harness/changes/<id>/archive.md`（不随迭代协议拆分）。实例化由需求阶段（`harnessing`）把 `_TEMPLATE/` 复制为 `.harness/iterations/<ITER-ID>/`，并在 `change.md` 的 `iteration:` 字段回填（阶段间接口门禁见 `rules/开发流程规范.md §2.2`）。
