# dsh-expense-pack 截图分镜与采集计划

本插件暂未内嵌截图；在完成真实 `1440×900` 脱敏实拍前，11 语 README 严禁插入占位图标签。

## 采集目标与输出目录

- 目标分辨率：`1440×900` PNG（高分屏缩放 100%）
- 暂存采集目录：`C:\dshcap\dsh-expense-pack\`
- 脱敏要求：严禁暴露真实公司税号、员工姓名、银行卡号或真实发票二维码，统一使用合成演练数电票与水单样本。

## 3 张推荐实拍分镜

1. **`01-scan-and-dedup.png`（报销目录扫描与双维强去重）**
   - 展示 `expense_scan_folder` 与 `expense_dedup_invoices` 识别 PDF/OFD 重复票、红字冲销票与连号风险。
2. **`02-match-slips-redflags.png`（发票-水单精确匹配与雷区预警）**
   - 展示 `expense_match_slips` 整数分匹配结果以及周末餐饮/金额不符/无票水单预警清单。
3. **`03-a4-layout-and-sheet.png`（A4 二合一拼版与报销明细表输出）**
   - 展示 `expense_merge_a4_pdf` 与 `expense_fill_sheet` 原子生成 A4 拼版 PDF 与 UTF-8 BOM 明细表的完整产出。
