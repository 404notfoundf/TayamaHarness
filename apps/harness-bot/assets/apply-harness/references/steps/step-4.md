# Step 4: 复制规则文件

> 来源：apply-harness/SKILL.md；拆分序号 4。仅按需读取本步骤，不要整体加载。


1. 从 `harness-core/rules/` 复制通用规则到 `.harness/rules/`
2. 从 `harness-{lang}/rules/` 复制语言特有规则到 `.harness/rules/`（同名覆盖）

```
.harness/rules/
├── SDD-TDD模式.md       ← 来自 harness-core（跨语言通用）
├── 开发流程规范.md       ← 来自 harness-core（跨语言通用）
├── 变更定位规则.md       ← 来自 harness-core（跨语言通用）
├── 知识库治理规则.md     ← 来自 harness-core（跨语言通用）
├── 数据库命名规范.md     ← 来自 harness-core（跨语言通用）
├── 运行时可靠性.md       ← 来自 harness-core（后端）/ 来自 harness-front（前端特有）
├── 编码规范.md           ← 来自 harness-{lang}（语言特有）
├── ORM与库表映射.md       ← 来自 harness-{lang}（若存在；Java/Python/Go/Rust 等）
└── 工程结构.md           ← 来自 harness-{lang}（语言特有）
```

> **注意**: 对于后端项目（Java/Python/Go/Rust），`运行时可靠性.md` 来自通用版；对于前端项目，`运行时可靠性.md` 来自 `harness-front`（前端特有版本，会覆盖通用版）。
>
> **工程结构.md**：整份拷贝（默认树 + 全部附录），**apply 时不要按框架裁文件**。编码时再选附录：Go go-zero→附录 A；Front Vue 默认 / React→附录 A / Next→附录 B；Python FastAPI 默认 / Django→附录 A / 训练→附录 B；Java 多模块 Boot→§1 / 单模块 Boot→附录 A / Spring Cloud→附录 B；Rust 单 crate 默认 / workspace→附录 A。框架未定只守铁律，不生造 goctl、`*-server` 拆分或 gateway。用户指定优先于扫描。
