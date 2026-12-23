# Excel 工具 — excel-toolkit

> **技能标识**: `excel-toolkit`
> **使用场景**: 模板导出、大数据量分批导出、导入行级校验、动态列/合并单元格
> **定位**: 业务代码走 Excel 封装层，不直接操作 POI / EasyExcel / openpyxl

## 它做什么？

生成导入导出基础设施：模板导出（填充+样式）、大数据量分批导出（SXSSF 流式写入）、导入校验（行级错误收集）、动态列与合并单元格。

## 什么时候用？

- 需要导入导出 Excel
- `coding-skill` 检测到 `Workbook`、`XSSFWorkbook`、`EasyExcel`、`openpyxl`、`xlsxwriter`

## 触发方式

| 方式 | 说明 |
|------|------|
| 独立命令 | `excel-toolkit [export\|import\|template\|bigdata\|all]` |
| 自动加载 | 检测到 Excel 库调用 |

## 核心机制

| 子命令 | 组件 |
|--------|------|
| `export` | 普通导出 |
| `import` | 导入器 + 行级校验 |
| `template` | 固定样式模板导出 |
| `bigdata` | 超过 10000 行的流式导出 |
| `all`（默认） | 全部组件 |

支持 Java EasyExcel/POI、Python openpyxl/xlsxwriter、Go excelize。

## 与相邻技能

| 场景 | 归属 |
|------|------|
| Excel 导入导出 | **本技能** |
| 编码 | `coding-skill` |
