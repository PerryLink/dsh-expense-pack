import { defineTool } from '@deepseek-ai/dsh-tools'
import {
  dedupAndAuditInvoices,
  generateA4LayoutPdf,
  generateReimbursementSheet,
  matchInvoicesWithSlips,
  scanExpenseFolder,
} from '../core/engine.js'

function text(value: string): { type: 'text'; text: string }[] {
  return [{ type: 'text', text: value }]
}

function assertNotAborted(fiberSignal?: AbortSignal, execSignal?: AbortSignal): void {
  const signals = [fiberSignal, execSignal].filter((s): s is AbortSignal => Boolean(s))
  if (signals.length === 0) return
  const merged = signals.length === 1 ? signals[0] : AbortSignal.any(signals)
  if (merged.aborted) throw new Error('Operation cancelled')
}

export function createTools(fiberSignal?: AbortSignal) {
  const expenseScanFolder = defineTool({
    name: 'expense_scan_folder',
    isConcurrencySafe: () => true,
    description:
      'Offline-only recursive scan of a local folder containing OFD/XML/PDF e-invoices and WeChat/Alipay/bank CSV payment slips. Uses Magic Bytes detection and isolates malformed files into warnings without aborting.',
    parameters: {
      folder_path: { type: 'string', required: true, description: 'Local folder containing invoices and payment slips' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          folder: { type: 'string', required: true },
          invoice_count: { type: 'number', required: true },
          slip_count: { type: 'number', required: true },
          warning_count: { type: 'number', required: true },
          warnings: { type: 'array', items: { type: 'string' }, required: true },
        },
      },
      render: (_args, value) =>
        text(
          `Scanned ${value.folder}: ${value.invoice_count} invoices, ${value.slip_count} payment slips, ${value.warning_count} warnings.`,
        ),
    },
    async execute(args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const scan = await scanExpenseFolder(args.folder_path)
      return {
        folder: scan.folder,
        invoice_count: scan.invoices.length,
        slip_count: scan.slips.length,
        warning_count: scan.warnings.length,
        warnings: scan.warnings.slice(0, 15).map((w) => `[${w.code}] ${w.filePath}: ${w.message}`),
      }
    },
  })

  const expenseDedupInvoices = defineTool({
    name: 'expense_dedup_invoices',
    isConcurrencySafe: () => true,
    description:
      'Scan a folder, deduplicate invoices by invoiceCode+invoiceNo, compute exact BigInt net total, and flag red-ink credit notes, consecutive invoice numbers, and weekend dining.',
    parameters: {
      folder_path: { type: 'string', required: true, description: 'Local folder containing invoice files' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          unique_count: { type: 'number', required: true },
          duplicate_count: { type: 'number', required: true },
          net_total_cny: { type: 'string', required: true },
          risk_flag_count: { type: 'number', required: true },
          risk_flags: { type: 'array', items: { type: 'string' }, required: true },
        },
      },
      render: (_args, value) =>
        text(
          `Unique: ${value.unique_count} | Duplicates: ${value.duplicate_count} | Net Total: CNY ${value.net_total_cny} | Risk Flags: ${value.risk_flag_count}`,
        ),
    },
    async execute(args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const scan = await scanExpenseFolder(args.folder_path)
      const dedup = dedupAndAuditInvoices(scan.invoices)
      return {
        unique_count: dedup.uniqueInvoices.length,
        duplicate_count: dedup.duplicateFiles.length,
        net_total_cny: dedup.netTotalFormatted,
        risk_flag_count: dedup.riskFlags.length,
        risk_flags: dedup.riskFlags.slice(0, 20).map((f) => `[${f.severity.toUpperCase()}:${f.code}] ${f.message}`),
      }
    },
  })

  const expenseMatchSlips = defineTool({
    name: 'expense_match_slips',
    isConcurrencySafe: () => true,
    description:
      'Match deduplicated invoices against WeChat/Alipay/bank payment slips using exact BigInt cents and a configurable date window.',
    parameters: {
      folder_path: { type: 'string', required: true, description: 'Local folder containing both invoices and slip CSVs' },
      max_date_diff_days: { type: 'number', description: 'Max day difference between invoice date and payment date (default 3)' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          matched_count: { type: 'number', required: true },
          unmatched_invoice_count: { type: 'number', required: true },
          unmatched_slip_count: { type: 'number', required: true },
          unmatched_invoices: { type: 'array', items: { type: 'string' }, required: true },
        },
      },
      render: (_args, value) =>
        text(
          `Matched: ${value.matched_count} | Unmatched invoices: ${value.unmatched_invoice_count} | Unmatched slips: ${value.unmatched_slip_count}`,
        ),
    },
    async execute(args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const scan = await scanExpenseFolder(args.folder_path)
      const dedup = dedupAndAuditInvoices(scan.invoices)
      const match = matchInvoicesWithSlips(dedup.uniqueInvoices, scan.slips, args.max_date_diff_days ?? 3)
      return {
        matched_count: match.matched.length,
        unmatched_invoice_count: match.unmatchedInvoices.length,
        unmatched_slip_count: match.unmatchedSlips.length,
        unmatched_invoices: match.unmatchedInvoices
          .slice(0, 20)
          .map((u) => `${u.invoiceKey} (${u.filename}, CNY ${u.amountFormatted}, ${u.issueDate})`),
      }
    },
  })

  const expenseMergeA4Pdf = defineTool({
    name: 'expense_merge_a4_pdf',
    isConcurrencySafe: () => false,
    description:
      'Atomically generate a print-ready A4 multi-up (2-up-portrait, 2-up-landscape, or 4-up) reimbursement PDF from deduplicated invoices.',
    parameters: {
      folder_path: { type: 'string', required: true, description: 'Local folder containing invoice files' },
      output_path: { type: 'string', required: true, description: 'Destination PDF file path' },
      layout: { type: 'string', enum: ['2-up-portrait', '2-up-landscape', '4-up'], description: 'A4 grid layout (default 2-up-portrait)' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          output_path: { type: 'string', required: true },
          layout: { type: 'string', required: true },
          page_count: { type: 'number', required: true },
          size_bytes: { type: 'number', required: true },
        },
      },
      render: (_args, value) =>
        text(`Generated A4 PDF (${value.layout}, ${value.page_count} pages, ${value.size_bytes} bytes): ${value.output_path}`),
    },
    async execute(args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const scan = await scanExpenseFolder(args.folder_path)
      const dedup = dedupAndAuditInvoices(scan.invoices)
      const res = await generateA4LayoutPdf(dedup.uniqueInvoices, args.output_path, args.layout ?? '2-up-portrait')
      return {
        output_path: res.outputPath,
        layout: res.layout,
        page_count: res.pageCount,
        size_bytes: res.sizeBytes,
      }
    },
  })

  const expenseFillSheet = defineTool({
    name: 'expense_fill_sheet',
    isConcurrencySafe: () => false,
    description:
      'Export an Excel-friendly UTF-8 BOM CSV reimbursement detail sheet with exact BigInt totals.',
    parameters: {
      folder_path: { type: 'string', required: true, description: 'Local folder containing invoice files' },
      output_path: { type: 'string', required: true, description: 'Destination CSV file path' },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          output_path: { type: 'string', required: true },
          row_count: { type: 'number', required: true },
          net_total_cny: { type: 'string', required: true },
        },
      },
      render: (_args, value) =>
        text(`Exported reimbursement sheet (${value.row_count} invoices, CNY ${value.net_total_cny}): ${value.output_path}`),
    },
    async execute(args, exec) {
      assertNotAborted(fiberSignal, exec?.signal)
      const scan = await scanExpenseFolder(args.folder_path)
      const dedup = dedupAndAuditInvoices(scan.invoices)
      const res = await generateReimbursementSheet(dedup, args.output_path)
      return {
        output_path: res.outputPath,
        row_count: res.rowCount,
        net_total_cny: res.netTotalFormatted,
      }
    },
  })

  return [expenseScanFolder, expenseDedupInvoices, expenseMatchSlips, expenseMergeA4Pdf, expenseFillSheet]
}
