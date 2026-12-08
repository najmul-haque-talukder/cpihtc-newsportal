const HAS_BN_RE = /[\u0980-\u09FF]/

async function callGoogleTranslateGet(text) {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=bn&tl=en&dt=t&q=' + encodeURIComponent(text)
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) throw new Error('GTX GET HTTP ' + res.status)
  const data = await res.json()
  if (!Array.isArray(data?.[0])) throw new Error('GTX GET invalid response')
  return data[0].map(seg => (Array.isArray(seg) ? seg[0] || '' : '')).join('')
}

async function callGoogleTranslatePost(text) {
  const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=bn&tl=en&dt=t'
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      'User-Agent': 'Mozilla/5.0',
    },
    body: 'q=' + encodeURIComponent(text),
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) throw new Error('GTX POST HTTP ' + res.status)
  const data = await res.json()
  if (!Array.isArray(data?.[0])) throw new Error('GTX POST invalid response')
  return data[0].map(seg => (Array.isArray(seg) ? seg[0] || '' : '')).join('')
}

async function callMyMemory(text) {
  if (text.length > 480) return text
  const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=bn|en'
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) })
  if (!res.ok) throw new Error('MyMemory HTTP ' + res.status)
  const data = await res.json()
  const out = data?.responseData?.translatedText
  if (!out || typeof out !== 'string' || /MYMEMORY WARNING/i.test(out)) throw new Error('MyMemory empty')
  return out
}

async function translatePlainChunk(chunk) {
  if (!chunk || !HAS_BN_RE.test(chunk)) return chunk
  let out = ''
  try {
    out = await callGoogleTranslateGet(chunk)
  } catch {
    try {
      out = await callGoogleTranslatePost(chunk)
    } catch {
      out = ''
    }
  }
  if (!out || HAS_BN_RE.test(out)) {
    try {
      const mm = await callMyMemory(chunk)
      if (mm && !HAS_BN_RE.test(mm)) return mm
      if (!out && mm) out = mm
    } catch { }
  }
  return out || chunk
}

function splitChunkSmart(s, maxLen = 320) {
  const chunks = []
  let cur = ''
  const pushPiece = (piece) => {
    if (piece.length <= maxLen) {
      chunks.push(piece)
      return
    }
    const words = piece.split(/(\s+)/)
    let buf = ''
    for (const w of words) {
      if (buf && buf.length + w.length > maxLen) {
        chunks.push(buf)
        buf = w
      } else {
        buf += w
      }
    }
    if (buf) chunks.push(buf)
  }
  for (const line of s.split('\n')) {
    if (cur && cur.length + line.length + 1 > maxLen) {
      pushPiece(cur)
      cur = line
    } else {
      cur = cur ? `${cur}\n${line}` : line
    }
  }
  if (cur) pushPiece(cur)
  return chunks
}

export async function translateTextBnToEn(raw) {
  const s = String(raw || '')
  if (!s.trim() || !HAS_BN_RE.test(s)) return s

  const chunks = splitChunkSmart(s, 320)
  const out = new Array(chunks.length)
  for (let i = 0; i < chunks.length; i += 3) {
    const batch = chunks.slice(i, i + 3)
    const res = await Promise.all(batch.map(ch => translatePlainChunk(ch)))
    res.forEach((v, j) => { out[i + j] = v })
  }
  return out.join('\n')
}

export async function translateRichBnToEn(raw) {
  const s = String(raw || '')
  if (!s.trim() || !HAS_BN_RE.test(s)) return s

  const parts = s.split(/(<[^>]+>|\[\[(?:AD|বিজ্ঞাপন)\]\])/gi)
  const translated = []
  for (const part of parts) {
    if (!part) continue
    if (/^<[^>]+>$/.test(part)) {
      translated.push(part)
    } else if (/^\[\[(?:AD|বিজ্ঞাপন)\]\]$/i.test(part)) {
      translated.push('[[AD]]')
    } else if (HAS_BN_RE.test(part)) {
      const lines = part.split('\n')
      const cleanLines = []
      const prefixes = []
      for (const ln of lines) {
        const m = ln.match(/^([ \t]*#{1,3}[ \t]+)(.*)$/)
        if (m) {
          prefixes.push(m[1])
          cleanLines.push(m[2])
        } else {
          prefixes.push('')
          cleanLines.push(ln)
        }
      }
      const trJoined = await translateTextBnToEn(cleanLines.join('\n'))
      const trLines = trJoined.split('\n')
      const rebuilt = lines.map((_, i) => (prefixes[i] || '') + (trLines[i] ?? cleanLines[i] ?? ''))
      translated.push(rebuilt.join('\n'))
    } else {
      translated.push(part)
    }
  }
  return translated.join('')
}
