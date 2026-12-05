export type CsvCertRow = {
  recipientName: string
  courseTitle?: string
  description?: string
  issueId?: string
  dateText?: string
  sealText?: string
}

const HEADER_ALIASES: Record<string, keyof CsvCertRow> = {
  name: 'recipientName',
  recipient: 'recipientName',
  recipientname: 'recipientName',
  recipient_name: 'recipientName',
  student: 'recipientName',
  studentname: 'recipientName',
  student_name: 'recipientName',
  fullname: 'recipientName',
  full_name: 'recipientName',
  নাম: 'recipientName',
  প্রাপকেরনাম: 'recipientName',

  course: 'courseTitle',
  coursetitle: 'courseTitle',
  course_title: 'courseTitle',
  title: 'courseTitle',
  program: 'courseTitle',
  event: 'courseTitle',
  workshop: 'courseTitle',
  department: 'courseTitle',
  শিরোনাম: 'courseTitle',
  প্রোগ্রাম: 'courseTitle',
  বিষয়: 'courseTitle',
  বিষয়: 'courseTitle',
  বিভাগ: 'courseTitle',

  description: 'description',
  desc: 'description',
  details: 'description',
  body: 'description',
  বিবরণ: 'description',

  id: 'issueId',
  issueid: 'issueId',
  issue_id: 'issueId',
  certid: 'issueId',
  cert_id: 'issueId',
  certificateid: 'issueId',
  certificate_id: 'issueId',
  roll: 'issueId',
  রোল: 'issueId',
  আইডি: 'issueId',
  সনদনং: 'issueId',

  date: 'dateText',
  datetext: 'dateText',
  date_text: 'dateText',
  তারিখ: 'dateText',

  seal: 'sealText',
  sealtext: 'sealText',
  seal_text: 'sealText',
  সিল: 'sealText',
}

function normHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[\s_-]+/g, '')
}

function parseDelimiterSeparated(text: string, sep: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  const clean = text.replace(/^\uFEFF/, '')

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === sep) {
      row.push(cell.trim())
      cell = ''
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++
      row.push(cell.trim())
      if (row.some(Boolean)) rows.push(row)
      row = []
      cell = ''
    } else if (ch === '\n') {
      row.push(cell.trim())
      if (row.some(Boolean)) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }
  row.push(cell.trim())
  if (row.some(Boolean)) rows.push(row)
  return rows
}

export function parseCsvRows(csvText: string): CsvCertRow[] {
  const firstLine = (csvText.replace(/^\uFEFF/, '').split(/\r?\n/)[0] || '')
  const sep = !firstLine.includes(',') && firstLine.includes(';') ? ';' : !firstLine.includes(',') && firstLine.includes('\t') ? '\t' : ','
  const matrix = parseDelimiterSeparated(csvText, sep)
  if (!matrix.length) return []

  const headerCells = matrix[0]
  const colMap: Partial<Record<number, keyof CsvCertRow>> = {}
  let matchedHeaders = 0
  headerCells.forEach((cell, idx) => {
    const key = HEADER_ALIASES[cell.trim().toLowerCase()] || HEADER_ALIASES[normHeader(cell)]
    if (key) {
      colMap[idx] = key
      matchedHeaders++
    }
  })

  const hasHeader = matchedHeaders > 0
  const startRow = hasHeader ? 1 : 0
  const out: CsvCertRow[] = []

  for (let r = startRow; r < matrix.length; r++) {
    const cells = matrix[r]
    const item: CsvCertRow = { recipientName: '' }
    if (hasHeader) {
      Object.entries(colMap).forEach(([idxStr, field]) => {
        const val = (cells[Number(idxStr)] || '').trim()
        if (val && field) item[field] = val
      })
    } else {
      item.recipientName = (cells[0] || '').trim()
      if (cells[1]) item.courseTitle = cells[1].trim()
      if (cells[2]) item.issueId = cells[2].trim()
      if (cells[3]) item.dateText = cells[3].trim()
      if (cells[4]) item.description = cells[4].trim()
    }
    if (item.recipientName) out.push(item)
  }
  return out
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    t[i] = c >>> 0
  }
  return t
})()

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

export function createZipBlob(entries: { name: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const centrals: Uint8Array[] = []
  let offset = 0

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name)
    const crc = crc32(entry.data)
    const size = entry.data.length

    const local = new Uint8Array(30 + nameBytes.length)
    const lv = new DataView(local.buffer)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(6, 0x0800, true)
    lv.setUint16(8, 0, true)
    lv.setUint16(10, 0, true)
    lv.setUint16(12, 0, true)
    lv.setUint32(14, crc, true)
    lv.setUint32(18, size, true)
    lv.setUint32(22, size, true)
    lv.setUint16(26, nameBytes.length, true)
    lv.setUint16(28, 0, true)
    local.set(nameBytes, 30)

    parts.push(local, entry.data)

    const central = new Uint8Array(46 + nameBytes.length)
    const cv = new DataView(central.buffer)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(8, 0x0800, true)
    cv.setUint16(10, 0, true)
    cv.setUint16(12, 0, true)
    cv.setUint16(14, 0, true)
    cv.setUint32(16, crc, true)
    cv.setUint32(20, size, true)
    cv.setUint32(24, size, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint16(30, 0, true)
    cv.setUint16(32, 0, true)
    cv.setUint16(34, 0, true)
    cv.setUint16(36, 0, true)
    cv.setUint32(38, 0, true)
    cv.setUint32(42, offset, true)
    central.set(nameBytes, 46)

    centrals.push(central)
    offset += local.length + size
  }

  const centralOffset = offset
  let centralSize = 0
  for (const c of centrals) {
    parts.push(c)
    centralSize += c.length
  }

  const eocd = new Uint8Array(22)
  const ev = new DataView(eocd.buffer)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(4, 0, true)
  ev.setUint16(6, 0, true)
  ev.setUint16(8, entries.length, true)
  ev.setUint16(10, entries.length, true)
  ev.setUint32(12, centralSize, true)
  ev.setUint32(16, centralOffset, true)
  ev.setUint16(20, 0, true)
  parts.push(eocd)

  return new Blob(parts as unknown as BlobPart[], { type: 'application/zip' })
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 15000)
}

export function downloadSampleCsv() {
  const sample = '\uFEFFname,course,id,date,description\n' +
    'মো. নাজমুল হাসান,Web Development Bootcamp 2026,CPITHC-2026-001,৫ ডিসেম্বর ২০২৬,"ক্যাম্পাসে আয়োজিত ওয়েব ডেভেলপমেন্ট ওয়ার্কশপে সফলভাবে অংশগ্রহণের স্বীকৃতিস্বরূপ এই সনদপত্র প্রদান করা হলো।"\n' +
    'তানজিনা আক্তার,Web Development Bootcamp 2026,CPITHC-2026-002,৫ ডিসেম্বর ২০২৬,"ক্যাম্পাসে আয়োজিত ওয়েব ডেভেলপমেন্ট ওয়ার্কশপে সফলভাবে অংশগ্রহণের স্বীকৃতিস্বরূপ এই সনদপত্র প্রদান করা হলো।"\n'
  triggerBlobDownload(new Blob([sample], { type: 'text/csv;charset=utf-8' }), 'cpihtc-certificate-sample.csv')
}
