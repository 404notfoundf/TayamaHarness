# Step 7.3: 初始化确定性门禁层（`.harness/scripts/` + `.harness/hooks/`）

> 来源：apply-harness/SKILL.md；拆分序号 7-3。仅按需读取本步骤，不要整体加载。


> 把「靠技能自觉跑命令」补成项目内可执行脚本。**不改变** ② 收尾 V6、③ 覆盖率 ≥80% 的出口；⑤ 优先走这些脚本并落盘 `gate-*.md`。
> hooks 默认只提示、不阻断；`GATE_STRICT=1` 才硬拦截。Cursor 等无动作级 hooks 的工具只装 scripts。

0. 开始前 `touch .harness/.applying`，结束后删除。生成期间 hooks 对配置区写入放行。
1. 从 `harness-core/templates/scripts/` 复制到 `.harness/scripts/`，替换 `{{LINT_CMD}}` / `{{VET_CMD}}` / `{{COV_CMD}}` / `{{ARCH_TEST_CMD}}` / `{{SECURITY_CMD}}` / `{{LINT_TOOL}}` / `{{COV_TOOL}}` / `{{ARCH_TEST_TOOL}}` / `{{FILE_LIMIT}}` / `{{DEP_RUNNERS}}` / `{{DEP_TOOLS}}` / `{{DEP_PROJECT}}`。命令为空则保留为空，脚本运行时 `[DEGRADED]`（退出码 2），禁止静默跳过。参数表里的 `<br>` 必须展开成真实换行；值为「（空）」时写成空，不要把这四个字写进脚本。
2. 从 `harness-core/templates/hooks/` 复制到 `.harness/hooks/`。
3. 按宿主生成 hooks（可多宿主并存）：Claude Code → 合并 `.claude/settings.json` 的 hooks **对象**；Gemini → `.gemini/settings.json`；Codex → `.codex/hooks.json`；Cline / OpenCode → 对应 plugin。已有配置按事件名合并，禁止把 `hooks` 写成数组。
4. 写 `.harness/gate-config.json`：`{"coverage_threshold": 80}`（已存在则不覆盖）。
5. 把本次渲染用到的参数（含 `DEP_*`、命令、语言标签）写入 `.harness/.apply-params.json`，供日后 `upgrade-harness.py` 收割。
6. 有 node 时校验：`node .harness/hooks/validate-settings.mjs` 对已生成的 settings/hooks.json；失败即停。
7. Windows 跑 shell hooks 需要 Git Bash。缺 bash/node 时保留 scripts，Step 8 注明 hooks 未启用。

`DEP_*` 按语言基础参数表取值（Java Gradle 用 Gradle 差异块）。`bootstrap-tools.sh` **不得**自动改写 `pom.xml` / `build.gradle` / `package.json`。
