# dsh-expense-pack

[![npm version](https://img.shields.io/npm/v/dsh-expense-pack?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-expense-pack)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![dshfind downloads](https://dshfind.com/api/badge/PerryLink/dsh-expense-pack?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-expense-pack?ref=badge)

简体中文 | [English](README-en.md)

**面向 DeepSeek Harness 的离线差旅报销一键打包工作台：本地扫描数电票 PDF/OFD 与微信/支付宝/银行水单，按发票号强去重、智能核对水单、A4 二合一/四合一拼版并填充报销明细表。**

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zero native deps
<!-- /automd:compat -->

> **双轴隐私边界**：轴1 执行隔离：`Plugin Local-Only`（全程离线处理本地发票与支付水单，零外联、零上传）；轴2 端到端数据边界：`Egress: Unknown (Host-Managed)`（汇总摘要与异常清单会进入宿主 LLM 上下文，取决于宿主机模型端点）。

## 简介

`dsh-expense-pack`（Cordis 行 ID `perrylink-expense-pack`）专为打工人、差旅员工与行政财务打造。无需把敏感发票与支付流水上传到任何云端小程序，直接把本月杂乱的发票与水单文件夹交给插件，即可完成 OFD/PDF 解析、发票代码+号码强去重、红字冲销识别、发票与水单金额日期匹配、财务退单雷区预警（连号发票、非工作日餐饮、金额不符），并输出 A4 打印拼版清单与标准报销明细 CSV/TSV。

## 快速上手

1. 在 DSH 工作区安装插件：

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

2. 确认 profile 中已挂载 `perrylink-expense-pack`：

```powershell
dsh --profile <name> --dump-config | Select-String 'perrylink-expense-pack'
```

### 装完后第一句试试

> 扫描 `D:\报销\2026-12` 下的全部发票和水单，帮我查重、匹配支付记录、标出可能被财务退单的风险项，并按 A4 二合一生成打印拼版和报销明细表。

卸载请执行 `dsh plugin --profile <name> remove dsh-expense-pack`。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **多格式本地扫描**：原生纯 JS 解压 OFD（`node:zlib`）并解析 XML/PDF 文本层发票，同时兼容火车票/行程单与微信/支付宝/银行水单。
- **双维强去重与红冲识别**：按文件 SHA-256 与「发票代码 + 发票号码」双重去重，自动识别红字负数冲销票，防止重复报销。
- **发票-水单智能核对**：基于整数分精确金额与消费日期窗口自动匹配发票与支付流水，标记无票水单或无水单发票。
- **财务退单雷区预警**：自动检查连号发票、周末/节假日餐饮票及发票金额与实付差额。
- **A4 拼版与报销表填充**：内置 A4 横向二合一、纵向二合一、四合一拼版布局计划，并导出标准报销明细表。

## 工作原理

插件先通过 `expense_scan_folder` 遍历目标目录并基于 Magic Bytes 校验文件真实类型；金额全程使用整数分运算消除浮点尾差；随后依次执行 `expense_dedup_invoices` 去重、`expense_match_slips` 核对水单、`expense_merge_a4_pdf` 生成拼版输出以及 `expense_fill_sheet` 生成报销汇总表。

## 命令、工具与界面

插件注册 5 个核心工具，无独立 Web UI：

| 工具名 | 权限/风险 | 用途 |
| --- | --- | --- |
| `expense_scan_folder` | R0（只读） | 扫描本地报销目录，识别 PDF/OFD 发票与支付水单并提取元数据 |
| `expense_dedup_invoices` | R0（只读） | 按 SHA-256 与发票代码/号码去重，识别红字冲销票与连号风险 |
| `expense_match_slips` | R0（只读） | 按整数分金额与日期窗口匹配发票与支付水单，输出未匹配项 |
| `expense_merge_a4_pdf` | R1（本地写入） | 按 A4 二合一/四合一模板生成打印拼版清单与合并 PDF |
| `expense_fill_sheet` | R1（本地写入） | 按公司报销明细列规范生成可导入 Excel 的 UTF-8 BOM 明细表 |

## 配置

```yaml
- insert:
    - id: perrylink-expense-pack
      name: 'dsh-expense-pack'
```

## 安全边界、权限与已知限制

- **全程离线、不连税局**：不上传发票与银行流水，也不连接国家税务总局查验平台做在线真伪核验。
- **纯图片扫描件提示**：遇到无文本层的纯图片 PDF 发票时，会标注降级并建议先经 `dsh-ingest` OCR 提取文本。
- **原子落盘**：所有生成文件均走 `.tmp → rename` 原子写入，不覆盖原始发票原件。

## 兼容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **Peer Dependencies**：`@deepseek-ai/dsh-tools >=0.4.0-rc.1 <0.5.0-0`、`@deepseek-ai/cordis >=4.0.5 <5.0.0`

## FAQ

- **同一张发票同时下载了 PDF 和 OFD 会被算两次吗？**
  不会。`expense_dedup_invoices` 会按发票代码+号码识别重复，只保留一条有效报销记录并列出重复文件。
- **报销金额会出现 `0.01` 元浮点误差吗？**
  不会。所有金额均转换为整数分进行加总与核对。
- **需要安装 Python 或 Acrobat 吗？**
  不需要。纯 Node 24 TypeScript 实现，零原生依赖。

## 生态与互操作

可与 `dsh-einvoice`（深度电子发票归档与税号校验）、`dsh-ingest`（扫描件 OCR）及 `dsh-officegen`（正式报销报告输出）无缝衔接。

## 开发与许可证

```bash
pnpm install
pnpm run check
```

基于 Apache-2.0 许可证发布。

<!-- automd:footer -->
© PerryLink · Apache-2.0 · `dsh-expense-pack`
<!-- /automd:footer -->
