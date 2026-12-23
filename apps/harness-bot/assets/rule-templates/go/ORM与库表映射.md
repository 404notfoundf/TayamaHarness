# ORM 与库表映射（Go）

> **作用域**: Go 结构体、sqlx、GORM 与关系型库列的对应关系。  
> **库表列命名**: 以 `.harness/rules/数据库命名规范.md` §1–3 为准。  
> **状态**: 强制 · 与 `编码规范.md` 一并由 golangci-lint 与代码评审对照

---

## 1. 基本原则

- **库列**：snake_case（`sku_id`、`created_at`）；禁止在 DDL/迁移中使用 camelCase 列名。
- **结构体字段**：导出字段 PascalCase（`SkuID`、`CreatedAt`），与 `编码规范.md` 一致。`json` tag 按 API 约定，与库列 tag 分开写。
- sqlx：库列用 `db:"created_at"`。非常规列必须显式写出 `db` tag。
- GORM：默认按 snake 列名映射；非常规列用 `gorm:"column:created_at"`。表名与 wiki 不一致时用 `TableName()` 或 NamingStrategy 对齐。
- 同一模块只选 sqlx 或 GORM 一种主访问方式。
- 全项目选定一种时间字段命名，并与自动填充配置**一致**（见 §2）。

---

## 2. 推荐对照（与 `数据库命名规范.md` 库列一致）

| 库列 | Go 结构体字段（本项目默认） | sqlx | GORM |
|------|----------------------------|------|------|
| `created_at` | `CreatedAt` | `db:"created_at"` | 默认可映射；非常规时 `column:created_at` |
| `updated_at` | `UpdatedAt` | `db:"updated_at"` | 默认可映射；非常规时 `column:updated_at` |

- 需要时间戳时使用上表字段；不需要的表不必补这两列。
- 软删除按表和 wiki 决定，**不是每张表的必选项**。未采用软删的表不要加软删列，也不要嵌入带 `DeletedAt` 的 `gorm.Model`。
- 若某表采用软删：列名跟随 wiki。`数据库命名规范.md` 默认列名是 `deleted`；GORM 默认字段 `DeletedAt` 对应 `deleted_at`。二者不一致时必须显式 `column` / `db` tag，并在 wiki 登记。
- 布尔列名跟随 `数据库命名规范.md`（推荐 `xxx_flag`，存量 `is_xxx` 则跟随）。结构体字段用导出 PascalCase，必要时显式 tag。
- 遗留项目若已统一为 `CreateTime` / `UpdateTime`，在 wiki「命名约定」声明后全库沿用，禁止混用 `CreatedAt` 与 `CreateTime`。

---

## 3. 表名

- 表名以 wiki `数据模型.md` 为准，默认遵守 `数据库命名规范.md` 的单数约定。
- GORM 默认复数表名（如 `users`）。新表须用 `TableName()` 或 NamingStrategy 对齐 wiki；存量 wiki 已是复数则跟随，禁止混用。
- sqlx 查询里的表名同样与 wiki 逐字一致。

---

## 4. 与 wiki、编码

- 新表/新列：在 `.harness/wiki/数据模型.md` 的 ORM 映射表登记库列与结构体字段。
- `/coding-skill` 写 model、sqlx 查询、GORM tag、update 字段时，以 wiki + 结构体为准，禁止仅照抄 change.md 未验证的字段名。
