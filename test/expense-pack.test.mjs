import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  dedupAndAuditInvoices,
  generateA4LayoutPdf,
  generateReimbursementSheet,
  matchInvoicesWithSlips,
  scanExpenseFolder,
} from '../lib/core/engine.js'

test('dsh-expense-pack: XML scan, dedup, red-flag audit, slip match, A4 PDF & CSV sheet', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dsh-expense-pack-test-'))

  const xml1 = `<?xml version="1.0" encoding="UTF-8"?>
<eInvoice>
  <InvoiceCode>031002300111</InvoiceCode>
  <InvoiceNo>10000001</InvoiceNo>
  <IssueTime>2026-12-26</IssueTime>
  <SellerName>上海星巴克咖啡餐饮有限公司</SellerName>
  <BuyerName>示例科技有限公司</BuyerName>
  <TaxInclusiveTotalAmount>68.50</TaxInclusiveTotalAmount>
</eInvoice>`

  // Consecutive invoice number + duplicate copy
  const xml2 = `<?xml version="1.0" encoding="UTF-8"?>
<eInvoice>
  <InvoiceCode>031002300111</InvoiceCode>
  <InvoiceNo>10000002</InvoiceNo>
  <IssueTime>2026-12-25</IssueTime>
  <SellerName>中国铁路12306</SellerName>
  <BuyerName>示例科技有限公司</BuyerName>
  <TaxInclusiveTotalAmount>553.00</TaxInclusiveTotalAmount>
</eInvoice>`

  const wechatCsv = [
    '微信支付账单明细',
    '交易时间,交易类型,交易对方,商品,收/支,金额(元),支付方式,当前状态,交易单号',
    '2026-12-26 14:20:00,商户消费,星巴克咖啡,拿铁,支出,¥68.50,零钱,支付成功,420000123456',
    '2026-12-25 09:10:00,商户消费,中国铁路网络有限公司,高铁票,支出,¥553.00,招商银行,支付成功,420000123457',
  ].join('\n')

  writeFileSync(path.join(dir, 'inv1.xml'), xml1, 'utf8')
  writeFileSync(path.join(dir, 'inv1-dup.xml'), xml1, 'utf8')
  writeFileSync(path.join(dir, 'inv2.xml'), xml2, 'utf8')
  writeFileSync(path.join(dir, 'wechat.csv'), wechatCsv, 'utf8')
  writeFileSync(path.join(dir, 'corrupt.pdf'), '%PDF-1.4\nnot an invoice', 'utf8')

  const scan = await scanExpenseFolder(dir)
  assert.equal(scan.invoices.length, 3)
  assert.equal(scan.slips.length, 2)
  assert.equal(scan.warnings.length, 1) // corrupt.pdf isolated without aborting

  const dedup = dedupAndAuditInvoices(scan.invoices)
  assert.equal(dedup.uniqueInvoices.length, 2)
  assert.equal(dedup.duplicateFiles.length, 1)
  assert.equal(dedup.netTotalFormatted, '621.50')
  assert.ok(dedup.riskFlags.some((f) => f.code === 'DUPLICATE_INVOICE'))
  assert.ok(dedup.riskFlags.some((f) => f.code === 'WEEKEND_DINING'))
  assert.ok(dedup.riskFlags.some((f) => f.code === 'CONSECUTIVE_INVOICE_NO'))

  const match = matchInvoicesWithSlips(dedup.uniqueInvoices, scan.slips, 3)
  assert.equal(match.matched.length, 2)
  assert.equal(match.unmatchedInvoices.length, 0)

  const pdfOut = path.join(dir, 'out', 'a4-pack.pdf')
  const pdfRes = await generateA4LayoutPdf(dedup.uniqueInvoices, pdfOut, '2-up-portrait')
  assert.equal(pdfRes.pageCount, 1)
  const pdfRaw = readFileSync(pdfOut, 'utf8')
  assert.ok(pdfRaw.startsWith('%PDF-1.4'))
  assert.ok(pdfRaw.trimEnd().endsWith('%%EOF'))

  const csvOut = path.join(dir, 'out', 'reimburse.csv')
  const csvRes = await generateReimbursementSheet(dedup, csvOut)
  assert.equal(csvRes.rowCount, 2)
  assert.equal(csvRes.netTotalFormatted, '621.50')
  const csvRaw = readFileSync(csvOut, 'utf8')
  assert.ok(csvRaw.startsWith('\ufeff'))
  assert.ok(csvRaw.includes('621.50'))
})
