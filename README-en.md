# dsh-expense-pack

[简体中文](README.md) | English

> End-to-end reimbursement packager for China e-invoices (PDF/OFD/XML), payment slips, A4 2-up print merging, and expense sheet autofill (`perrylink-expense-pack`).

<!-- automd:compat -->
- **DSH Compatibility**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`
- **Data Flow**: Local-only file parsing and PDF/CSV generation; zero invoice uploads
- **License**: Apache-2.0
<!-- /automd:compat -->

## Overview

`dsh-expense-pack` turns a messy folder of digital invoices (China full-digital e-invoices, VAT PDFs, OFD/XML files) and ride-hailing or meal payment slips into a clean, deduplicated reimbursement package ready for finance submission.

## Quick Start

Install the plugin in DeepSeek Harness:

```bash
dsh plugin add dsh-expense-pack
```

Or configure it in `cordis.patch.yml`:

```yaml
plugins:
  perrylink-expense-pack:
    workspaceDir: ./expenses
    defaultA4Layout: 2up
```

**First prompt to try**:

> Scan my March business-trip folder, deduplicate invoices by invoice number, match them against payment slips, and generate an A4 2-up PDF plus an expense ledger CSV.

## Core Capabilities

- **Multi-Format Invoice Scanning**: Parses PDF, OFD, XML, and image receipts in a target folder (`expense_scan_folder`).
- **Strict Invoice Deduplication**: Detects duplicate reimbursement risks by invoice code/number, amount, and date (`expense_dedup_invoices`).
- **Slip-to-Invoice Matching**: Matches WeChat/Alipay/bank payment slips against invoice totals with configurable date/amount tolerance (`expense_match_slips`).
- **A4 Print Layout & Ledger Export**: Generates print-ready A4 2-up/4-up PDF bundles (`expense_merge_a4_pdf`) and fills company reimbursement templates (`expense_fill_sheet`).

## How It Works

1. `expense_scan_folder` indexes all invoices and payment slips in the source directory.
2. `expense_dedup_invoices` flags exact and near-duplicate invoices before reimbursement.
3. `expense_match_slips` pairs each invoice with its corresponding payment proof and highlights unmatched gaps.
4. `expense_merge_a4_pdf` and `expense_fill_sheet` produce the final printable bundle and accounting table.

## Tools

| Tool | Purpose | Side Effects |
| --- | --- | --- |
| `expense_scan_folder` | Scan a folder for PDF/OFD/XML invoices and payment slips, extracting structured fields | Read-only |
| `expense_dedup_invoices` | Detect duplicate invoice numbers, hashes, or identical amount/date pairs | Read-only |
| `expense_match_slips` | Match payment slips against invoices and report unmatched items | Read-only |
| `expense_merge_a4_pdf` | Arrange verified invoices into a print-ready A4 2-up or 4-up PDF manifest/output | Writes output file |
| `expense_fill_sheet` | Populate an expense reimbursement CSV/XLSX sheet with categorized totals | Writes output file |

## Configuration

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `workspaceDir` | `string` | `./expenses` | Default directory for scanning and outputs |
| `defaultA4Layout` | `'2up' \| '4up'` | `'2up'` | Default invoices-per-page layout for A4 merging |
| `dateToleranceDays` | `number` | `3` | Maximum day gap when matching payment slips to invoices |

## Security & Privacy Boundaries

- **Local-Only Financial Data**: Tax IDs, bank slips, and invoice PDFs never leave your machine.
- **Non-Destructive Processing**: Original invoice files are never overwritten or deleted; all outputs are written to a dedicated output directory.

## Compatibility

Tested against DeepSeek Harness `0.4.0-rc.1`, `@deepseek-ai/cordis` `4.2.x`, and Node.js `24.9+`.

## FAQ

**Does it handle both 20-digit China full-digital e-invoices (数电票) and legacy 12-digit VAT invoices?**
Yes. The deduplication and parser rules normalize both formats and warn when an invoice lacks required tax fields.

## Ecosystem

Part of the **PerryLink DSH Plugin Ecosystem**. Pairs well with `dsh-einvoice` for deep tax verification and `dsh-bill-audit` for personal spending reconciliation.

## Development & License

```bash
pnpm install
pnpm run check
```

Licensed under the **Apache-2.0** License.

<!-- automd:footer -->
