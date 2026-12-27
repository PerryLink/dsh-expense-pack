import { createHash, randomBytes } from 'node:crypto'
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { decodeSmartText, detectMagicKind, formatFen, parseMoneyToFen } from './money.js'
import { extractZipEntries } from './zip.js'

export interface ParsedInvoiceItem {
  filePath: string
  filename: string
  format: 'ofd' | 'xml' | 'pdf'
  sha256: string
  invoiceCode: string
  invoiceNo: string
  issueDate: string
  sellerName: string
  buyerName: string
  category: string
  amountFen: string
  amountFormatted: string
  isRedInk: boolean
}

export interface PaymentSlipItem {
  filePath: string
  filename: string
  rowNo: number
  platform: 'wechat' | 'alipay' | 'bank' | 'generic'
  tradeTime: string
  tradeDate: string
  counterparty: string
  amountFen: string
  amountFormatted: string
  tradeNo: string
}

export interface ScanWarning {
  filePath: string
  code: string
  message: string
}

export interface FolderScanResult {
  folder: string
  invoices: ParsedInvoiceItem[]
  slips: PaymentSlipItem[]
  warnings: ScanWarning[]
}

export interface DedupRiskFlag {
  code: 'RED_INK_CREDIT' | 'CONSECUTIVE_INVOICE_NO' | 'WEEKEND_DINING' | 'DUPLICATE_INVOICE'
  severity: 'warn' | 'high'
  invoiceKey: string
  message: string
}

export interface DedupResult {
  uniqueInvoices: ParsedInvoiceItem[]
  duplicateFiles: Array<{ filePath: string; duplicateOf: string; invoiceKey: string }>
  riskFlags: DedupRiskFlag[]
  netTotalFen: string
  netTotalFormatted: string
}

export interface SlipMatchResult {
  matched: Array<{
    invoiceKey: string
    invoiceFile: string
    slipTradeNo: string
    slipCounterparty: string
    amountFormatted: string
    dateDiffDays: number
  }>
  unmatchedInvoices: Array<{ invoiceKey: string; filename: string; amountFormatted: string; issueDate: string }>
  unmatchedSlips: Array<{ tradeNo: string; counterparty: string; amountFormatted: string; tradeDate: string }>
}

function sha256Hex(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex')
}

async function atomicWriteFile(targetPath: string, data: Buffer | string): Promise<void> {
  await mkdir(path.dirname(targetPath), { recursive: true })
  const tmpPath = `${targetPath}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
  await writeFile(tmpPath, data)
  await rename(tmpPath, targetPath)
}

function extractXmlTag(xml: string, tagNames: string[]): string {
  for (const tag of tagNames) {
    const re = new RegExp(`<(?:[a-zA-Z0-9_-]+:)?${tag}[^>]*>([^<]+)</(?:[a-zA-Z0-9_-]+:)?${tag}>`, 'i')
    const m = re.exec(xml)
    if (m && m[1].trim()) return m[1].trim()
  }
  return ''
}

function normalizeDate(raw: string): string {
  const m = /(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})/.exec(raw)
  if (!m) return raw.trim().slice(0, 10)
  return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
}

function inferCategory(text: string): string {
  if (/餐饮|餐费|美食|咖啡|星巴克|瑞幸|美团外卖|饭店|酒楼/.test(text)) return '餐饮'
  if (/火车|铁路|12306|航空|机票|客票|打车|滴滴|出行|出租车|地铁/.test(text)) return '交通差旅'
  if (/酒店|住宿|宾馆|民宿|如家|汉庭|全季|亚朵/.test(text)) return '住宿'
  if (/办公|文具|耗材|打印|快递|顺丰/.test(text)) return '办公杂费'
  return '其他'
}

function parseInvoiceFromXmlText(
  xml: string,
  filePath: string,
  format: 'ofd' | 'xml',
  sha256: string,
): ParsedInvoiceItem {
  const invoiceCode = extractXmlTag(xml, ['InvoiceCode', 'Fpdm', 'TaxControlCode'])
  const invoiceNo = extractXmlTag(xml, ['InvoiceNo', 'InvoiceNumber', 'Fphm', 'EInvoiceNo'])
  const issueDate = normalizeDate(extractXmlTag(xml, ['IssueTime', 'IssueDate', 'Kprq', 'BillingDate']))
  const sellerName = extractXmlTag(xml, ['SellerName', 'XsfMc', 'SalerName'])
  const buyerName = extractXmlTag(xml, ['BuyerName', 'GmfMc', 'PurchaserName'])
  const itemText = extractXmlTag(xml, ['ItemName', 'GoodsName', 'Hpmc']) || sellerName
  const totalRaw = extractXmlTag(xml, [
    'TaxInclusiveTotalAmount',
    'TotalTaxIncludedAmount',
    'Jshj',
    'AmountWithTax',
    'TotalAmount',
  ])

  if (!invoiceNo || !totalRaw) {
    throw new Error('Missing mandatory invoice number or tax-inclusive total amount in XML/OFD.')
  }
  const fen = parseMoneyToFen(totalRaw)
  return {
    filePath,
    filename: path.basename(filePath),
    format,
    sha256,
    invoiceCode,
    invoiceNo,
    issueDate,
    sellerName,
    buyerName,
    category: inferCategory(`${sellerName} ${itemText}`),
    amountFen: fen.toString(),
    amountFormatted: formatFen(fen),
    isRedInk: fen < 0n || /红字|冲销/.test(xml),
  }
}

function parseInvoiceFromPdfBuffer(buf: Buffer, filePath: string, sha256: string): ParsedInvoiceItem {
  const raw = buf.toString('latin1')
  const utf8 = buf.toString('utf8')
  const combined = `${utf8}\n${raw}`
  const noMatch = /(?:发票号码|Invoice\s*No\.?|号码)[:：\s]*([0-9]{8,20})/i.exec(combined)
  const codeMatch = /(?:发票代码|Invoice\s*Code)[:：\s]*([0-9]{10,12})/i.exec(combined)
  const dateMatch = /(?:开票日期|Date)[:：\s]*(\d{4}[-/年]\d{1,2}[-/月]\d{1,2})/i.exec(combined)
  const amtMatch = /(?:价税合计|小写|合计|Total)[^0-9+-]{0,20}([+-]?\d+(?:\.\d{1,2})?)/i.exec(combined)
  if (!noMatch || !amtMatch) {
    throw new Error('Unable to extract invoice number/amount from PDF text layer (scanned image PDF requires OCR via dsh-ingest).')
  }
  const fen = parseMoneyToFen(amtMatch[1])
  return {
    filePath,
    filename: path.basename(filePath),
    format: 'pdf',
    sha256,
    invoiceCode: codeMatch?.[1] ?? '',
    invoiceNo: noMatch[1],
    issueDate: dateMatch ? normalizeDate(dateMatch[1]) : '',
    sellerName: '',
    buyerName: '',
    category: inferCategory(combined),
    amountFen: fen.toString(),
    amountFormatted: formatFen(fen),
    isRedInk: fen < 0n || /红字/.test(combined),
  }
}

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim())
      cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur.trim())
  return out
}

function parsePaymentSlipsFromCsv(buf: Buffer, filePath: string): PaymentSlipItem[] {
  const { text } = decodeSmartText(buf)
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
  const headerIdx = lines.findIndex((l) => /交易时间|付款时间|交易日期|date/i.test(l) && /金额|amount/i.test(l))
  if (headerIdx < 0) return []

  const header = splitCsvLine(lines[headerIdx])
  const findCol = (re: RegExp) => header.findIndex((h) => re.test(h))
  const timeCol = findCol(/交易时间|付款时间|交易日期|date/i)
  const partyCol = findCol(/交易对方|商户|对方|merchant|counterparty/i)
  const amtCol = findCol(/金额|amount/i)
  const tradeNoCol = findCol(/交易单号|订单号|流水号|trade_no|id/i)
  const dirCol = findCol(/收\/支|收支|type/i)

  const headBanner = lines.slice(0, headerIdx + 1).join('\n')
  const platform: PaymentSlipItem['platform'] = /微信支付/.test(headBanner)
    ? 'wechat'
    : /支付宝/.test(headBanner)
      ? 'alipay'
      : /银行|卡号/.test(headBanner)
        ? 'bank'
        : 'generic'

  const slips: PaymentSlipItem[] = []
  for (let i = headerIdx + 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i])
    if (cols.length < 2) continue
    if (dirCol >= 0 && /收入|不计收支/.test(cols[dirCol] ?? '')) continue
    const rawAmt = cols[amtCol] ?? ''
    if (!rawAmt) continue
    try {
      const fen = parseMoneyToFen(rawAmt)
      const absFen = fen < 0n ? -fen : fen
      const tradeTime = cols[timeCol] ?? ''
      slips.push({
        filePath,
        filename: path.basename(filePath),
        rowNo: i + 1,
        platform,
        tradeTime,
        tradeDate: normalizeDate(tradeTime),
        counterparty: (cols[partyCol] ?? '').replace(/^["']|["']$/g, ''),
        amountFen: absFen.toString(),
        amountFormatted: formatFen(absFen),
        tradeNo: (cols[tradeNoCol] ?? `${path.basename(filePath)}#L${i + 1}`).replace(/\t/g, ''),
      })
    } catch {
      // Skip footer summary lines cleanly.
    }
  }
  return slips
}

async function walkFiles(dir: string): Promise<string[]> {
  const out: string[] = []
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
      out.push(...(await walkFiles(full)))
    } else if (entry.isFile()) {
      out.push(full)
    }
  }
  return out
}

export async function scanExpenseFolder(folderPath: string): Promise<FolderScanResult> {
  const resolved = path.resolve(folderPath)
  const info = await stat(resolved)
  if (!info.isDirectory()) throw new Error(`Not a directory: ${folderPath}`)

  const files = await walkFiles(resolved)
  const invoices: ParsedInvoiceItem[] = []
  const slips: PaymentSlipItem[] = []
  const warnings: ScanWarning[] = []

  for (const filePath of files) {
    try {
      const buf = await readFile(filePath)
      if (buf.length === 0) {
        warnings.push({ filePath, code: 'W_EMPTY_FILE', message: 'Skipped empty file.' })
        continue
      }
      const kind = detectMagicKind(buf, filePath)
      const sha256 = sha256Hex(buf)
      if (kind === 'ofd') {
        const zipEntries = extractZipEntries(buf)
        const xmlEntry =
          zipEntries.find((e) => /original_invoice\.xml$/i.test(e.name)) ??
          zipEntries.find((e) => /invoice.*\.xml$/i.test(e.name)) ??
          zipEntries.find((e) => e.name.toLowerCase().endsWith('.xml') && /InvoiceNo|Fphm|TaxInclusiveTotalAmount/i.test(decodeSmartText(e.data).text))
        if (!xmlEntry) {
          warnings.push({ filePath, code: 'W_OFD_NO_XML', message: 'OFD archive contains no recognizable invoice XML.' })
          continue
        }
        const xmlText = decodeSmartText(xmlEntry.data).text
        invoices.push(parseInvoiceFromXmlText(xmlText, filePath, 'ofd', sha256))
      } else if (kind === 'xml') {
        const xmlText = decodeSmartText(buf).text
        invoices.push(parseInvoiceFromXmlText(xmlText, filePath, 'xml', sha256))
      } else if (kind === 'pdf') {
        invoices.push(parseInvoiceFromPdfBuffer(buf, filePath, sha256))
      } else if (kind === 'csv') {
        const parsedSlips = parsePaymentSlipsFromCsv(buf, filePath)
        if (parsedSlips.length > 0) slips.push(...parsedSlips)
      }
    } catch (err) {
      warnings.push({
        filePath,
        code: 'W_PARSE_ISOLATED',
        message: err instanceof Error ? err.message : String(err),
      })
    }
  }

  return { folder: resolved, invoices, slips, warnings }
}

export function dedupAndAuditInvoices(invoices: ParsedInvoiceItem[]): DedupResult {
  const seenByKey = new Map<string, ParsedInvoiceItem>()
  const uniqueInvoices: ParsedInvoiceItem[] = []
  const duplicateFiles: DedupResult['duplicateFiles'] = []
  const riskFlags: DedupRiskFlag[] = []

  for (const inv of invoices) {
    const key = inv.invoiceCode ? `${inv.invoiceCode}-${inv.invoiceNo}` : inv.invoiceNo
    const prev = seenByKey.get(key)
    if (prev) {
      duplicateFiles.push({ filePath: inv.filePath, duplicateOf: prev.filePath, invoiceKey: key })
      riskFlags.push({
        code: 'DUPLICATE_INVOICE',
        severity: 'high',
        invoiceKey: key,
        message: `Duplicate invoice ${key}: ${inv.filename} matches ${prev.filename}.`,
      })
      continue
    }
    seenByKey.set(key, inv)
    uniqueInvoices.push(inv)

    if (inv.isRedInk) {
      riskFlags.push({
        code: 'RED_INK_CREDIT',
        severity: 'high',
        invoiceKey: key,
        message: `Red-ink / credit note detected (${inv.amountFormatted} CNY) in ${inv.filename}.`,
      })
    }
    if (inv.category === '餐饮' && /^\d{4}-\d{2}-\d{2}$/.test(inv.issueDate)) {
      const day = new Date(`${inv.issueDate}T00:00:00Z`).getUTCDay()
      if (day === 0 || day === 6) {
        riskFlags.push({
          code: 'WEEKEND_DINING',
          severity: 'warn',
          invoiceKey: key,
          message: `Weekend dining invoice on ${inv.issueDate} (${inv.sellerName || inv.filename}, ${inv.amountFormatted} CNY).`,
        })
      }
    }
  }

  // Detect consecutive numeric invoice numbers (high-frequency finance audit trigger)
  const numericInvoices = uniqueInvoices
    .filter((i) => /^\d+$/.test(i.invoiceNo))
    .map((i) => ({ inv: i, num: BigInt(i.invoiceNo), key: i.invoiceCode ? `${i.invoiceCode}-${i.invoiceNo}` : i.invoiceNo }))
    .sort((a, b) => (a.num < b.num ? -1 : a.num > b.num ? 1 : 0))

  for (let i = 1; i < numericInvoices.length; i += 1) {
    if (numericInvoices[i].num - numericInvoices[i - 1].num === 1n) {
      riskFlags.push({
        code: 'CONSECUTIVE_INVOICE_NO',
        severity: 'warn',
        invoiceKey: numericInvoices[i].key,
        message: `Consecutive invoice numbers detected: ${numericInvoices[i - 1].inv.invoiceNo} and ${numericInvoices[i].inv.invoiceNo}.`,
      })
    }
  }

  const netFen = uniqueInvoices.reduce((acc, inv) => acc + BigInt(inv.amountFen), 0n)
  return {
    uniqueInvoices,
    duplicateFiles,
    riskFlags,
    netTotalFen: netFen.toString(),
    netTotalFormatted: formatFen(netFen),
  }
}

export function matchInvoicesWithSlips(
  invoices: ParsedInvoiceItem[],
  slips: PaymentSlipItem[],
  maxDateDiffDays = 3,
): SlipMatchResult {
  const usedSlipIdx = new Set<number>()
  const matched: SlipMatchResult['matched'] = []
  const unmatchedInvoices: SlipMatchResult['unmatchedInvoices'] = []

  const dayDiff = (d1: string, d2: string): number => {
    const t1 = Date.parse(`${d1}T00:00:00Z`)
    const t2 = Date.parse(`${d2}T00:00:00Z`)
    if (!Number.isFinite(t1) || !Number.isFinite(t2)) return 0
    return Math.round(Math.abs(t1 - t2) / (24 * 3600 * 1000))
  }

  for (const inv of invoices) {
    const key = inv.invoiceCode ? `${inv.invoiceCode}-${inv.invoiceNo}` : inv.invoiceNo
    const targetFen = BigInt(inv.amountFen)
    if (targetFen <= 0n) continue

    let bestIdx = -1
    let bestDiff = Number.POSITIVE_INFINITY
    for (let i = 0; i < slips.length; i += 1) {
      if (usedSlipIdx.has(i)) continue
      if (BigInt(slips[i].amountFen) !== targetFen) continue
      const diff = dayDiff(inv.issueDate, slips[i].tradeDate)
      if (diff <= maxDateDiffDays && diff < bestDiff) {
        bestDiff = diff
        bestIdx = i
      }
    }

    if (bestIdx >= 0) {
      usedSlipIdx.add(bestIdx)
      matched.push({
        invoiceKey: key,
        invoiceFile: inv.filename,
        slipTradeNo: slips[bestIdx].tradeNo,
        slipCounterparty: slips[bestIdx].counterparty,
        amountFormatted: inv.amountFormatted,
        dateDiffDays: bestDiff,
      })
    } else {
      unmatchedInvoices.push({
        invoiceKey: key,
        filename: inv.filename,
        amountFormatted: inv.amountFormatted,
        issueDate: inv.issueDate,
      })
    }
  }

  const unmatchedSlips = slips
    .filter((_, idx) => !usedSlipIdx.has(idx))
    .map((s) => ({
      tradeNo: s.tradeNo,
      counterparty: s.counterparty,
      amountFormatted: s.amountFormatted,
      tradeDate: s.tradeDate,
    }))

  return { matched, unmatchedInvoices, unmatchedSlips }
}

function escapePdfAscii(text: string): string {
  const safe = text.replace(/[^\x20-\x7e]/g, '?').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  return safe
}

/**
 * Pure-JS A4 PDF 1.4 generator for print-ready 2-up/4-up reimbursement sheets.
 * Zero external binaries or native dependencies.
 */
export async function generateA4LayoutPdf(
  invoices: ParsedInvoiceItem[],
  outputPath: string,
  layout: '2-up-portrait' | '2-up-landscape' | '4-up' = '2-up-portrait',
): Promise<{ outputPath: string; pageCount: number; layout: string; sizeBytes: number }> {
  const perPage = layout === '4-up' ? 4 : 2
  const pageWidth = layout === '2-up-landscape' ? 842 : 595
  const pageHeight = layout === '2-up-landscape' ? 595 : 842
  const pageCount = Math.max(1, Math.ceil(invoices.length / perPage))

  const objects: string[] = []
  // 1: Catalog, 2: Pages, 3: Font Helvetica
  objects.push('<< /Type /Catalog /Pages 2 0 R >>')
  const pageObjNums: number[] = []
  for (let p = 0; p < pageCount; p += 1) pageObjNums.push(4 + p * 2)
  objects.push(`<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageCount} >>`)
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')

  for (let p = 0; p < pageCount; p += 1) {
    const slice = invoices.slice(p * perPage, (p + 1) * perPage)
    const cmds: string[] = []
    cmds.push(`BT /F1 12 Tf 36 ${pageHeight - 36} Td (DSH Expense Pack - ${layout} - Page ${p + 1}/${pageCount}) Tj ET`)

    slice.forEach((inv, idx) => {
      let x = 36
      let y = pageHeight - 60
      let w = pageWidth - 72
      let h = (pageHeight - 108) / 2 - 12
      if (layout === '4-up') {
        w = (pageWidth - 84) / 2
        h = (pageHeight - 108) / 2 - 12
        const col = idx % 2
        const row = Math.floor(idx / 2)
        x = 36 + col * (w + 12)
        y = pageHeight - 60 - row * (h + 12)
      } else if (layout === '2-up-landscape') {
        w = (pageWidth - 84) / 2
        h = pageHeight - 96
        x = 36 + idx * (w + 12)
        y = pageHeight - 60
      } else {
        y = pageHeight - 60 - idx * (h + 12)
      }

      const bottomY = y - h
      cmds.push(`0.8 w ${x.toFixed(1)} ${bottomY.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`)
      const lines = [
        `Invoice No: ${inv.invoiceNo}${inv.invoiceCode ? ` (Code: ${inv.invoiceCode})` : ''}`,
        `Date: ${inv.issueDate || 'N/A'} | Amount: CNY ${inv.amountFormatted}${inv.isRedInk ? ' [RED-INK]' : ''}`,
        `Format: ${inv.format.toUpperCase()} | File: ${inv.filename}`,
        `SHA-256: ${inv.sha256.slice(0, 24)}...`,
      ]
      lines.forEach((line, li) => {
        cmds.push(`BT /F1 10 Tf ${(x + 12).toFixed(1)} ${(y - 24 - li * 18).toFixed(1)} Td (${escapePdfAscii(line)}) Tj ET`)
      })
    })

    const stream = cmds.join('\n')
    const contentObjNum = 5 + p * 2
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjNum} 0 R >>`,
    )
    objects.push(`<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream`)
  }

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'))
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8')
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`

  const resolved = path.resolve(outputPath)
  const buf = Buffer.from(pdf, 'utf8')
  await atomicWriteFile(resolved, buf)
  return { outputPath: resolved, pageCount, layout, sizeBytes: buf.length }
}

function csvCell(val: string): string {
  if (/[",\r\n]/.test(val)) return `"${val.replace(/"/g, '""')}"`
  return val
}

export async function generateReimbursementSheet(
  dedup: DedupResult,
  outputPath: string,
): Promise<{ outputPath: string; rowCount: number; netTotalFormatted: string }> {
  const header = ['序号', '发票代码', '发票号码', '开票日期', '费用类别', '销方名称', '价税合计(元)', '红字票', '源文件']
  const rows = [header.join(',')]
  dedup.uniqueInvoices.forEach((inv, idx) => {
    rows.push(
      [
        String(idx + 1),
        inv.invoiceCode,
        inv.invoiceNo,
        inv.issueDate,
        inv.category,
        inv.sellerName,
        inv.amountFormatted,
        inv.isRedInk ? '是' : '否',
        inv.filename,
      ]
        .map(csvCell)
        .join(','),
    )
  })
  rows.push(['合计', '', '', '', '', '', dedup.netTotalFormatted, '', `${dedup.uniqueInvoices.length} 张`].map(csvCell).join(','))

  // UTF-8 BOM ensures Excel on Windows opens CJK headers cleanly without mojibake.
  const csvContent = '\ufeff' + rows.join('\r\n') + '\r\n'
  const resolved = path.resolve(outputPath)
  await atomicWriteFile(resolved, csvContent)
  return {
    outputPath: resolved,
    rowCount: dedup.uniqueInvoices.length,
    netTotalFormatted: dedup.netTotalFormatted,
  }
}
