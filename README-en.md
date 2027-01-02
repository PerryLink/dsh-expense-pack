<div align="center">

# dsh-expense-pack

**Local Invoice Deduplication, Slip Matching & A4 Print Imposition Plugin for DSH 0.4.x**

DSH 0.4.x · v0.1.3 · Plugin Local-Only · Zero-Config

[简体中文](README.md) · **English** · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

`dsh-expense-pack` (Cordis ID: `perrylink-expense-pack`) streamlines local reimbursement prep 100% offline. It identifies PDF/OFD invoices and payment slips via Magic Bytes, deduplicates by SHA-256 and invoice code/number, matches slips in exact `BigInt` integer cents, and outputs A4 2-up/4-up imposition PDFs plus Excel-ready UTF-8 BOM sheets.

## Core Capabilities

- **Magic-Byte Scanning & Metadata Extraction**: Scans local reimbursement folders to identify PDF/OFD invoices and payment slips and extract metadata; image-only PDFs are flagged for local OCR via `dsh-ingest` first.
- **Dual Deduplication & Risk Flagging**: Deduplicates by SHA-256 hash and invoice code/number while flagging red-ink credit notes and sequential-number anomalies.
- **Integer-Cent Slip Matching**: Matches invoices against payment slips using exact `BigInt` integer cents and date windows, listing all unmatched items clearly.
- **A4 Imposition & Excel-Ready Sheets**: Generates A4 2-up / 4-up merged print PDFs and UTF-8 BOM reimbursement detail sheets using atomic `.tmp → rename` writes without touching originals.

## Tools

| Tool | Risk Level | Description |
| --- | --- | --- |
| `expense_scan_folder` | R0 (Local Read-Only) | Scans a local reimbursement folder via Magic Bytes to identify PDF/OFD invoices and payment slips and extract metadata. |
| `expense_dedup_invoices` | R0 (Local Read-Only) | Deduplicates by SHA-256 and invoice code/number, flagging red-ink credit notes and sequential-number risks. |
| `expense_match_slips` | R0 (Local Read-Only) | Matches invoices against payment slips using exact `BigInt` integer cents and date windows, listing unmatched items. |
| `expense_merge_a4_pdf` | R1 (Local Write) | Generates A4 2-up / 4-up print imposition layouts and merged PDFs. |
| `expense_fill_sheet` | R1 (Local Write) | Generates Excel-ready UTF-8 BOM reimbursement detail sheets. |

## Installation

Requirements: DSH `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` (zero native dependencies).

```bash
dsh plugin --profile <name> add dsh-expense-pack
```

## Configuration

This plugin is zero-config and works out of the box with no required settings or API keys in the DSH plugin panel. Folder paths, imposition layouts, and output targets are passed directly when invoking each tool.

## Security & Privacy

- **Execution Isolation**: `Plugin Local-Only`. Runs 100% offline with zero file uploads and zero tax-bureau API calls; outputs use atomic `.tmp → rename` writes without modifying original invoices.
- **End-to-End Data Boundary**: `Egress: Unknown (Host-Managed)`. Whether tool summaries returned to the conversation leave your machine depends on the model endpoint configured in your DSH host.
- **Image-Only PDF Note**: Scanned image-only PDFs are automatically flagged so you can run local OCR via `dsh-ingest` before matching.

## Documentation & License

- Chinese Market Brief: [docs/MARKET-zh.md](docs/MARKET-zh.md)
- English Market Brief: [docs/MARKET-en.md](docs/MARKET-en.md)
- Screenshot Storyboard: [docs/SCREENSHOT-STORYBOARD.md](docs/SCREENSHOT-STORYBOARD.md)
- License: see [LICENSE](LICENSE)
