/**
 * Exact BigInt cents (fen) arithmetic and CJK/encoding utilities (E1 + E2).
 * Zero floating-point operations on currency values.
 */

export function parseMoneyToFen(raw: string | number): bigint {
  const cleaned = String(raw)
    .trim()
    .replace(/[¥￥,\s元]/g, '')
  if (!cleaned) throw new Error(`Empty monetary value: ${JSON.stringify(raw)}`)
  const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(cleaned)
  if (!match) throw new Error(`Invalid monetary value: ${JSON.stringify(raw)}`)
  const sign = match[1] === '-' ? -1n : 1n
  const whole = BigInt(match[2])
  const fracRaw = match[3] ?? ''
  const fracTwo = (fracRaw + '00').slice(0, 2)
  let fen = whole * 100n + BigInt(fracTwo)
  // Half-up rounding if input has >2 decimal places
  if (fracRaw.length > 2 && Number(fracRaw[2]) >= 5) {
    fen += 1n
  }
  return sign * fen
}

export function formatFen(fen: bigint): string {
  const negative = fen < 0n
  const abs = negative ? -fen : fen
  const whole = abs / 100n
  const rem = (abs % 100n).toString().padStart(2, '0')
  return `${negative ? '-' : ''}${whole.toString()}.${rem}`
}

export function decodeSmartText(buf: Buffer): { text: string; encoding: string } {
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    return { text: buf.subarray(3).toString('utf8'), encoding: 'utf-8-bom' }
  }
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    return { text: buf.subarray(2).toString('utf16le'), encoding: 'utf-16le' }
  }
  const utf8Text = buf.toString('utf8')
  if (!utf8Text.includes('\ufffd')) {
    return { text: utf8Text, encoding: 'utf-8' }
  }
  try {
    const gbDecoder = new TextDecoder('gb18030')
    return { text: gbDecoder.decode(buf), encoding: 'gb18030' }
  } catch {
    return { text: utf8Text, encoding: 'utf-8-lossy' }
  }
}

export function detectMagicKind(buf: Buffer, filename: string): 'pdf' | 'ofd' | 'xml' | 'csv' | 'unknown' {
  if (buf.length >= 4 && buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) {
    return 'pdf'
  }
  if (buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
    return 'ofd'
  }
  const head = decodeSmartText(buf.subarray(0, Math.min(buf.length, 512))).text.trimStart()
  if (head.startsWith('<?xml') || head.startsWith('<eInvoice') || head.startsWith('<Invoice')) {
    return 'xml'
  }
  const ext = filename.toLowerCase()
  if (ext.endsWith('.csv') || ext.endsWith('.txt') || head.includes(',') || head.includes('\t')) {
    return 'csv'
  }
  return 'unknown'
}
