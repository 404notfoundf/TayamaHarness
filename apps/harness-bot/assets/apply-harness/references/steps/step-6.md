# Step 6: 初始化变更追踪

> 来源：apply-harness/SKILL.md；拆分序号 6。仅按需读取本步骤，不要整体加载。


从 `harness-core/templates/changes/` 复制到 `.harness/changes/`：

```
.harness/changes/
└── _TEMPLATE/
    ├── change.md      ← 变更卡模板
    ├── review.md      ← 评审报告模板
    ├── verify.md      ← 部署验证报告模板（含动态事实核验 + traceId/断言回填）
    └── archive.md     ← 归档 + 知识回流清单模板
```
