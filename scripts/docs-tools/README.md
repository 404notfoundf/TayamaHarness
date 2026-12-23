# 文档辅助脚本

这些脚本只服务本仓库的专栏文章和 PRD 示意图，不参与业务项目门禁，也不进入 `.harness/scripts/`。

在仓库根目录执行，例如：

```bash
python scripts/docs-tools/verify_articles_14_20.py
python scripts/docs-tools/gen_prd_er.py
```

| 脚本 | 用途 |
|---|---|
| `verify_articles_14_20.py` | 核对专栏 14–20 的字数和 SVG 块 |
| `check_all.py` / `check_corners.py` / `check_svg_box.py` | 查文章里残留的 ASCII 框线 |
| `find_remaining.py` / `find_remaining2.py` | 列出仍落在 SVG 外的框线字符 |
| `fix_time.py` | 替换专栏 20 的时间线示意图 |
| `gen_prd_er.py` | 生成 PRD 平台 ER 图 |
