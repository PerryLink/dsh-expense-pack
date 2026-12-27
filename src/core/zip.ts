import { inflateRawSync } from 'node:zlib'

export interface ZipEntry {
  name: string
  data: Buffer
}

const MAX_ZIP_ENTRIES = 256
const MAX_UNCOMPRESSED_BYTES = 20 * 1024 * 1024

/**
 * Pure Node.js ZIP reader for OFD archives using built-in `node:zlib` (zero native or external deps).
 * Enforces entry count, zip-slip path safety, and decompression bomb ceilings.
 */
export function extractZipEntries(buf: Buffer): ZipEntry[] {
  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1
  const minOffset = Math.max(0, buf.length - 65557)
  for (let i = buf.length - 22; i >= minOffset; i -= 1) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i
      break
    }
  }
  if (eocdOffset < 0) throw new Error('Invalid OFD/ZIP archive: missing EOCD record.')

  const totalEntries = buf.readUInt16LE(eocdOffset + 10)
  const cdOffset = buf.readUInt32LE(eocdOffset + 16)
  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new Error(`OFD/ZIP exceeds safe entry limit (${totalEntries} > ${MAX_ZIP_ENTRIES}).`)
  }

  const entries: ZipEntry[] = []
  let ptr = cdOffset
  let totalOut = 0

  for (let idx = 0; idx < totalEntries; idx += 1) {
    if (ptr + 46 > buf.length || buf.readUInt32LE(ptr) !== 0x02014b50) {
      throw new Error('Corrupt OFD/ZIP central directory header.')
    }
    const method = buf.readUInt16LE(ptr + 10)
    const compressedSize = buf.readUInt32LE(ptr + 20)
    const uncompressedSize = buf.readUInt32LE(ptr + 24)
    const nameLen = buf.readUInt16LE(ptr + 28)
    const extraLen = buf.readUInt16LE(ptr + 30)
    const commentLen = buf.readUInt16LE(ptr + 32)
    const localHeaderOffset = buf.readUInt32LE(ptr + 42)
    const name = buf.subarray(ptr + 46, ptr + 46 + nameLen).toString('utf8')
    ptr += 46 + nameLen + extraLen + commentLen

    if (name.endsWith('/')) continue
    if (name.startsWith('/') || name.includes('..') || name.includes('\\') || name.includes('\0')) {
      throw new Error(`Unsafe ZIP entry path rejected: ${name}`)
    }
    if (totalOut + uncompressedSize > MAX_UNCOMPRESSED_BYTES) {
      throw new Error('OFD/ZIP exceeds safe uncompressed size ceiling.')
    }

    if (localHeaderOffset + 30 > buf.length || buf.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      throw new Error(`Corrupt local file header for ${name}`)
    }
    const lhNameLen = buf.readUInt16LE(localHeaderOffset + 26)
    const lhExtraLen = buf.readUInt16LE(localHeaderOffset + 28)
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen
    const slice = buf.subarray(dataStart, dataStart + compressedSize)

    let data: Buffer
    if (method === 0) {
      data = Buffer.from(slice)
    } else if (method === 8) {
      data = inflateRawSync(slice, { maxOutputLength: MAX_UNCOMPRESSED_BYTES - totalOut })
    } else {
      throw new Error(`Unsupported ZIP compression method ${method} in ${name}`)
    }
    totalOut += data.length
    entries.push({ name, data })
  }

  return entries
}
