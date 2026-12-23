# Rust — Dioxus（跨平台 UI）

> 来源：apply-harness/SKILL.md「参数表」；框架参数块 87。


| 参数 | 值 |
|------|-----|
| `{{LANGUAGE_DESC}}` | Rust、Dioxus、跨平台 UI 框架（React 风格） |
| `{{FRAMEWORK_VER}}` | Dioxus 0.6 |
| `{{DEV_CMD}}` | `dx serve` / `cargo run` |
| `{{ARCH_LAYER}}` | 组件树 → 状态（hooks）→ 事件 |
| `{{DB_ACCESS}}` | 本地存储（rusqlite / localStorage） |

---

## 技能升级（已有 `.harness/`）

全量再跑本技能会询问是否覆盖整棵 `.harness/`，容易毁掉 wiki / CONTEXT / 进行中的 change。

日常升级见仓库 **[docs/upgrade-harness.md](../../docs/upgrade-harness.md)**。npx 用户在业务项目根：

```bash
npx skills update
# Cursor 项目级：
python .agents/skills/apply-harness/scripts/upgrade-harness.py --yes
# Claude Code 项目级：.claude/skills/apply-harness/scripts/upgrade-harness.py
```

脚本随本技能一起被 npx 拷进项目。**默认更新 `.harness/skills/`、`.harness/scripts/`、`.harness/hooks/`**，并按 Step 7.3 新建或合并宿主 hooks；不改你已确认的 rules。需要连规则一起升时加 `--with-rules`，见 [docs/upgrade-harness.md](../../docs/upgrade-harness.md)。

## 约束

- ❌ 禁止修改已存在的 `.harness/` 内容（除非用户明确要求覆盖）
- ❌ 禁止在检测到多语言时擅自选择
- ❌ 禁止跳过 Step 1 直接使用默认语言
- ❌ 禁止把 `HARNESSING_CMD` / `HARNESS_ME_NAME` / `ARCH_REVIEW_CMD` 写成带前导 `/` 的值（YAML `name:` 必须是字符串；工具会再加 `/`，写成 `/harnessing` 会变成 `//harnessing`）
- ❌ 禁止未加引号地把 `{{PLACEHOLDER}}` 写进 `name:`（`{{` 会被 YAML 解析成 map）
- ✅ 渲染 `name` 时保持 `"{{HARNESSING_CMD}}"` 这种引号形式，替换后仍是带引号的字符串
- ✅ 如果 `.harness/` 已存在，输出提示并询问是否覆盖
- ✅ 每个步骤完成后输出简要状态
---


