<div align="center">

# dsh-expense-pack

**面向 DSH 0.4.x 的本地发票查重、支付凭证核对与 A4 拼版报销打包插件**

DSH 0.4.x · v0.1.2 · Plugin Local-Only · 零配置

**简体中文** · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

`dsh-expense-pack`（Cordis ID：`perrylink-expense-pack`）专为差旅与日常报销整理打造，100% 在本地通过 Magic Bytes 识别 PDF/OFD 发票与支付水单，基于 SHA-256 与发票代码/号码查重并预警红字冲红及连号风险，采用 `BigInt` 整数分精度核对凭证、生成 A4 2-up/4-up 打印拼版 PDF 及 Excel 可直接打开的 UTF-8 BOM 报销明细表。

## 核心能力

- **Magic Bytes 扫描与元数据提取**：自动扫描本地报销目录，按文件头识别 PDF/OFD 发票与支付凭证并提取关键票面信息；纯图片扫描件将提示先经 `dsh-ingest` 本地 OCR 处理。
- **双重查重与合规预警**：同时按 SHA-256 文件哈希与发票代码/号码去重，自动标记红字冲红发票与连号异常风险。
- **整数分精度发票—水单核对**：全程使用 `BigInt` 整数分按金额与日期窗口自动匹配发票和支付凭证，清晰列出未匹配项。
- **A4 打印拼版与 Excel 报销表**：一键输出 A4 2-up / 4-up 拼版合并 PDF 与 UTF-8 BOM 编码报销明细表，采用 `.tmp → rename` 原子写入且绝不修改原始票据。

## 工具一览

| 工具名 | 风险等级 | 说明 |
| --- | --- | --- |
| `expense_scan_folder` | R0（本地只读） | 基于 Magic Bytes 扫描本地报销目录，识别 PDF/OFD 发票与支付水单并提取元数据。 |
| `expense_dedup_invoices` | R0（本地只读） | 按 SHA-256 与发票代码/号码查重，标记红字冲红与连号风险。 |
| `expense_match_slips` | R0（本地只读） | 按 `BigInt` 整数分金额与日期窗口核对发票与支付水单，输出未匹配清单。 |
| `expense_merge_a4_pdf` | R1（本地写） | 生成 A4 2-up / 4-up 打印拼版布局与合并 PDF 文件。 |
| `expense_fill_sheet` | R1（本地写） | 生成 Excel 可直接打开的 UTF-8 BOM 报销明细表。 |

## 安装

环境要求：DSH `>=0.4.0-rc.1 <0.5.0-0`，Node.js `^24.22.3 || >=26.13.1`（零原生依赖）。

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

## 配置说明

本插件采用零配置设计，开箱即用，无需在 DSH 插件配置面板中填写任何参数或密钥。报销目录路径、拼版模式与输出路径均在调用对应工具时按需传入。

## 安全与隐私边界

- **执行隔离级别**：`Plugin Local-Only`。插件代码 100% 本地离线运行，无任何文件上传，不调用税务局查验接口；写入产物统一采用 `.tmp → rename` 原子替换，绝不修改原始发票文件。
- **端到端数据边界**：`Egress: Unknown (Host-Managed)`。本地工具返回给对话上下文的票据摘要是否出站，取决于宿主所配置的模型服务路由。
- **扫描件提示**：对于纯图片扫描版 PDF，插件会自动标记并建议先使用 `dsh-ingest` 进行本地 OCR 提取后再核对。

## 文档与许可证

- 中文市场说明：[docs/MARKET-zh.md](docs/MARKET-zh.md)
- English Market Brief: [docs/MARKET-en.md](docs/MARKET-en.md)
- 截图分镜与采集规划：[docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)
- 许可证：见 [LICENSE](LICENSE)
