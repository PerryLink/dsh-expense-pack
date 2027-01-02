# dsh-expense-pack Market Listing (English)

## What Problem It Solves

Preparing travel reimbursement packages from mixed PDF/OFD e-invoices, rail itineraries, and WeChat/Alipay/bank payment slips is error-prone: duplicate invoices, missed credit-note offsets, slip mismatches, sequential invoice red flags, and tedious A4 print imposition often trigger finance rejections. `dsh-expense-pack` runs 100% offline with `BigInt` integer-cent arithmetic to scan, deduplicate, match slips, flag audit risks, and emit A4 2-up/4-up layouts plus Excel-ready UTF-8 BOM reimbursement sheets.

## Core Tools

| Tool | Risk Level | Description |
| --- | --- | --- |
| `expense_scan_folder` | R0 Local Read-Only | Scans a local folder using Magic Bytes to identify PDF/OFD invoices and payment slips |
| `expense_dedup_invoices` | R0 Local Read-Only | Deduplicates by SHA-256 and invoice code/number, flagging credit notes and sequential numbers |
| `expense_match_slips` | R0 Local Read-Only | Matches invoices against payment slips using exact integer cents and date windows |
| `expense_merge_a4_pdf` | R1 Local Write | Generates A4 2-up/4-up print imposition layouts and merged PDF output |
| `expense_fill_sheet` | R1 Local Write | Exports an Excel-ready UTF-8 BOM reimbursement sheet following company column specs |

## First Prompt to Try

> Scan all invoices and payment slips in `./expenses/2026-12`, deduplicate them, match payment records, flag any finance rejection risks, and generate an A4 2-up print layout plus reimbursement detail sheet.

## Security & Privacy Boundaries

- **Execution Isolation**: `Plugin Local-Only` — processes invoices and slips 100% offline with zero uploads and zero tax-bureau API calls; writes atomically via `.tmp → rename` without modifying originals.
- **End-to-End Data Boundary**: `Egress: Unknown (Host-Managed)` — summaries and exception lists enter the host LLM context according to the host's model endpoint.
- **Scanned PDF Notice**: Pure image-only PDFs without a text layer are flagged for local OCR via `dsh-ingest` first.

## Compatibility & Install

- DSH `>=0.4.0-rc.1 <0.5.0-0` · Node.js `^24.22.3 || >=26.13.1` · Zero native deps · Zero-Config
- Install: `dsh plugin --profile <name> add dsh-expense-pack`
