import { CardState } from './photocardTypes'

export const FONT = (w: number, sz: number) => `${w} ${sz}px "Li Ador Noirrit", "IBM Plex Sans Condensed", sans-serif`

let _pcFontsLoaded = false
export async function ensureNoirritFonts() {
  if (typeof document === 'undefined') return
  if (!_pcFontsLoaded && typeof FontFace !== 'undefined') {
    _pcFontsLoaded = true
    const defs: [string, string][] = [
      ['400', '/fonts/li-ador-regular.ttf'],
      ['500', '/fonts/li-ador-semibold.ttf'],
      ['600', '/fonts/li-ador-semibold.ttf'],
      ['700', '/fonts/li-ador-bold.ttf'],
    ]
    await Promise.all(
      defs.map(async ([weight, url]) => {
        try {
          const face = new FontFace('Li Ador Noirrit', `url(${url})`, { weight })
          const loaded = await face.load()
          document.fonts.add(loaded)
        } catch { }
      })
    )
  }
  await Promise.all([
    document.fonts?.load('400 28px "Li Ador Noirrit"', 'অআক'),
    document.fonts?.load('600 28px "Li Ador Noirrit"', 'অআক'),
    document.fonts?.load('700 28px "Li Ador Noirrit"', 'অআক'),
    document.fonts?.load('400 24px "IBM Plex Sans Condensed"'),
    document.fonts?.load('700 24px "IBM Plex Sans Condensed"'),
    document.fonts?.ready,
  ]).catch(() => { })
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

export function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '')
  if (m.length === 3) {
    return [parseInt(m[0] + m[0], 16), parseInt(m[1] + m[1], 16), parseInt(m[2] + m[2], 16)]
  }
  if (m.length === 6) {
    return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)]
  }
  return [13, 93, 32]
}

export function hexAlpha(hex: string, alpha: number) {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function mixHex(hex: string, mixWithWhite: number) {
  const [r, g, b] = hexToRgb(hex)
  const rr = Math.round(r + (255 - r) * mixWithWhite)
  const gg = Math.round(g + (255 - g) * mixWithWhite)
  const bb = Math.round(b + (255 - b) * mixWithWhite)
  return `rgb(${rr}, ${gg}, ${bb})`
}

export function darkenHex(hex: string, darkness = 0.55) {
  const [r, g, b] = hexToRgb(hex)
  const f = Math.max(0, Math.min(1, 1 - darkness))
  return `rgb(${Math.round(r * f)}, ${Math.round(g * f)}, ${Math.round(b * f)})`
}

export function isLightHex(hex: string) {
  const [r, g, b] = hexToRgb(hex)
  return (r * 299 + g * 587 + b * 114) / 1000 > 155
}

type WordTok = { text: string; hl: boolean; space: boolean }
type LineRun = { text: string; hl: boolean; gapBefore: number; w: number }

function parseParagraphTokens(para: string): WordTok[] {
  const tokens: WordTok[] = []
  let pendingSpace = false
  const parts = para.split(/(\[\[[\s\S]*?\]\])/g)
  for (const part of parts) {
    if (!part) continue
    const isHl = part.startsWith('[[') && part.endsWith(']]')
    const raw = isHl ? part.slice(2, -2) : part
    const segs = raw.split(/(\s+)/)
    for (const s of segs) {
      if (!s) continue
      if (/^\s+$/.test(s)) {
        pendingSpace = true
      } else {
        tokens.push({ text: s, hl: isHl, space: tokens.length > 0 && pendingSpace })
        pendingSpace = false
      }
    }
  }
  return tokens
}

function layoutRichLines(ctx: CanvasRenderingContext2D, raw: string, maxWidth: number, bgPadX: number): LineRun[][] {
  const paragraphs = raw.replace(/\r\n/g, '\n').split('\n')
  const spaceW = ctx.measureText(' ').width
  const lines: LineRun[][] = []

  const buildRuns = (toks: WordTok[]): LineRun[] => {
    const runs: LineRun[] = []
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i]
      const w = ctx.measureText(t.text).width
      const gapBefore = i === 0 ? 0 : t.space ? spaceW : 0
      const prev = runs[runs.length - 1]
      if (prev && prev.hl === t.hl) {
        const sep = t.space ? ' ' : ''
        prev.text += sep + t.text
        prev.w = ctx.measureText(prev.text).width
      } else {
        runs.push({ text: t.text, hl: t.hl, gapBefore, w })
      }
    }
    return runs
  }

  const lineWidth = (toks: WordTok[]) => {
    const runs = buildRuns(toks)
    return runs.reduce((acc, r) => acc + r.gapBefore + r.w + (r.hl ? bgPadX * 2 : 0), 0)
  }

  for (const para of paragraphs) {
    const rawToks = parseParagraphTokens(para)
    if (!rawToks.length) {
      lines.push([])
      continue
    }
    // Split overlong single words/tokens so they never exceed maxWidth
    const toks: WordTok[] = []
    for (const t of rawToks) {
      const pad = t.hl ? bgPadX * 2 : 0
      if (ctx.measureText(t.text).width + pad <= maxWidth || t.text.length <= 2) {
        toks.push(t)
      } else {
        let chunk = ''
        let first = true
        for (const ch of t.text) {
          if (chunk && ctx.measureText(chunk + ch).width + pad > maxWidth) {
            toks.push({ text: chunk, hl: t.hl, space: first ? t.space : false })
            first = false
            chunk = ch
          } else {
            chunk += ch
          }
        }
        if (chunk) toks.push({ text: chunk, hl: t.hl, space: first ? t.space : false })
      }
    }

    let cur: WordTok[] = []
    for (const t of toks) {
      const candidate = [...cur, cur.length ? t : { ...t, space: false }]
      if (!cur.length || lineWidth(candidate) <= maxWidth) {
        cur = candidate
      } else {
        lines.push(buildRuns(cur))
        cur = [{ ...t, space: false }]
      }
    }
    if (cur.length) lines.push(buildRuns(cur))
  }
  return lines
}

export function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  photoImg: HTMLImageElement | null,
  fx: number, fy: number, fw: number, fh: number,
  zoom: number, px: number, py: number,
  emptyLabel = 'এখানে সংবাদের মূল ছবি বসবে',
  k = 1
) {
  if (photoImg && photoImg.naturalWidth > 0 && photoImg.naturalHeight > 0) {
    const baseScale = Math.max(fw / photoImg.naturalWidth, fh / photoImg.naturalHeight)
    const sc = baseScale * Math.max(1, zoom)
    const dw = photoImg.naturalWidth * sc
    const dh = photoImg.naturalHeight * sc
    const dx = fx + (fw - dw) * (px / 100)
    const dy = fy + (fh - dh) * (py / 100)
    ctx.drawImage(photoImg, dx, dy, dw, dh)
  } else {
    ctx.fillStyle = '#e5e7eb'
    ctx.fillRect(fx, fy, fw, fh)
    ctx.fillStyle = '#6b7280'
    ctx.font = FONT(700, 26 * k)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emptyLabel, fx + fw / 2, fy + fh / 2, fw - 24 * k)
  }
}

export function drawPortraitOrAvatar(
  ctx: CanvasRenderingContext2D,
  photoImg: HTMLImageElement | null,
  fx: number, fy: number, fw: number, fh: number,
  st: CardState,
  k: number
) {
  if (photoImg && photoImg.naturalWidth > 0 && photoImg.naturalHeight > 0) {
    drawCoverPhoto(ctx, photoImg, fx, fy, fw, fh, st.photoZoom, st.photoX, st.photoY, '', k)
    return
  }
  const grad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh)
  grad.addColorStop(0, mixHex(st.themeColor, 0.85))
  grad.addColorStop(1, mixHex(st.accentColor, 0.7))
  ctx.fillStyle = grad
  ctx.fillRect(fx, fy, fw, fh)

  const cx = fx + fw / 2
  const cy = fy + fh * 0.43
  const r = Math.min(fw, fh) * 0.16
  ctx.fillStyle = st.themeColor
  ctx.globalAlpha = 0.25
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cx, fy + fh * 0.96, r * 2.1, Math.PI, 0)
  ctx.fill()
  ctx.globalAlpha = 1

  ctx.fillStyle = st.themeColor
  ctx.font = FONT(700, 18 * k)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('ছবি আপলোড করুন', cx, fy + fh * 0.84, fw - 24 * k)
}

function splitLogoLines(rawText: string, maxWidth: number, ctx: CanvasRenderingContext2D): string[] {
  const explicit = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(s => s.trim())
    .filter(Boolean)
  if (explicit.length >= 2) return [explicit[0], explicit.slice(1).join(' ')]
  const single = explicit[0] || ''
  if (!single) return []
  const words = single.split(/\s+/).filter(Boolean)
  if (words.length >= 2 && ctx.measureText(single).width > maxWidth) {
    let bestIdx = 1
    let bestDiff = Infinity
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(' ')
      const b = words.slice(i).join(' ')
      const diff = Math.abs(ctx.measureText(a).width - ctx.measureText(b).width)
      if (diff < bestDiff) {
        bestDiff = diff
        bestIdx = i
      }
    }
    return [words.slice(0, bestIdx).join(' '), words.slice(bestIdx).join(' ')]
  }
  return [single]
}

export function drawLogoOrText(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  logoText: string,
  x: number, y: number, w: number, h: number,
  k: number,
  textColor = '#18181b',
  align: 'center' | 'left' = 'left'
) {
  const hasImg = Boolean(logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0)
  const cleanText = logoText.trim()

  if (hasImg && cleanText && logoImg) {
    const maxLogoW = Math.min(h, w * 0.24)
    const scale = Math.min(maxLogoW / logoImg.naturalWidth, h / logoImg.naturalHeight)
    const dw = logoImg.naturalWidth * scale
    const dh = logoImg.naturalHeight * scale
    const gap = Math.max(10 * k, dh * 0.2)
    const maxTextW = Math.max(40 * k, w - dw - gap)

    let lFont = Math.min(22 * k, h * 0.34)
    ctx.font = FONT(700, lFont)
    const lines = splitLogoLines(cleanText, maxTextW, ctx)
    while (lFont > 10 * k) {
      ctx.font = FONT(700, lFont)
      const maxLineW = Math.max(...lines.map(l => ctx.measureText(l).width), 0)
      const totalTextH = lines.length * lFont * 1.24
      if (maxLineW <= maxTextW && totalTextH <= h * 0.96) break
      lFont -= 0.8 * k
    }
    ctx.font = FONT(700, lFont)
    const maxLineW = Math.min(maxTextW, Math.max(...lines.map(l => ctx.measureText(l).width), 0))
    const groupW = dw + gap + maxLineW
    const startX = align === 'left' ? x : x + Math.max(0, (w - groupW) / 2)

    ctx.drawImage(logoImg, startX, y + (h - dh) / 2, dw, dh)

    const lineH = lFont * 1.24
    const totalH = lines.length * lineH
    let textY = y + (h - totalH) / 2 + lineH * 0.52
    ctx.fillStyle = textColor
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    for (const ln of lines) {
      ctx.fillText(ln, startX + dw + gap, textY, maxTextW)
      textY += lineH
    }
    return
  }

  if (hasImg && logoImg) {
    const scale = Math.min(w / logoImg.naturalWidth, h / logoImg.naturalHeight)
    const dw = logoImg.naturalWidth * scale
    const dh = logoImg.naturalHeight * scale
    const dx = align === 'left' ? x : x + (w - dw) / 2
    ctx.drawImage(logoImg, dx, y + (h - dh) / 2, dw, dh)
  } else if (cleanText) {
    let lFont = 24 * k
    ctx.font = FONT(700, lFont)
    const lines = splitLogoLines(cleanText, w, ctx)
    while (lFont > 10 * k) {
      ctx.font = FONT(700, lFont)
      const maxLineW = Math.max(...lines.map(l => ctx.measureText(l).width), 0)
      const totalTextH = lines.length * lFont * 1.24
      if (maxLineW <= w && totalTextH <= h * 0.96) break
      lFont -= 0.9 * k
    }
    ctx.font = FONT(700, lFont)
    const lineH = lFont * 1.24
    const totalH = lines.length * lineH
    let textY = y + (h - totalH) / 2 + lineH * 0.52
    ctx.fillStyle = textColor
    ctx.textAlign = align === 'center' ? 'center' : 'left'
    ctx.textBaseline = 'middle'
    const tx = align === 'center' ? x + w / 2 : x
    for (const ln of lines) {
      ctx.fillText(ln, tx, textY, w)
      textY += lineH
    }
  }
}

export function drawFittedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  startFontPx: number,
  weight: number,
  color: string,
  align: CanvasTextAlign,
  baseline: CanvasTextBaseline,
  k: number,
  minFontPx = 11
) {
  const clean = text.replace(/\[\[([\s\S]*?)\]\]/g, '$1').replace(/\s+/g, ' ').trim()
  if (!clean) return
  let f = startFontPx * k
  const minF = minFontPx * k
  ctx.save()
  ctx.font = FONT(weight, f)
  while (ctx.measureText(clean).width > maxW && f > minF) {
    f -= 1 * k
    ctx.font = FONT(weight, f)
  }
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = baseline
  ctx.fillText(clean, x, y, maxW)
  ctx.restore()
}

export function drawFittedBoxText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  maxH: number,
  startFontPx: number,
  minFontPx: number,
  weight: number,
  color: string,
  align: 'left' | 'center' | 'right',
  vAlign: 'top' | 'middle',
  k: number
) {
  const clean = text.replace(/\[\[([\s\S]*?)\]\]/g, '$1').trim()
  if (!clean) return 0

  const wrapAtFont = (sz: number): string[] => {
    ctx.font = FONT(weight, sz)
    const out: string[] = []
    for (const para of clean.split(/\r?\n/)) {
      const words = para.trim().split(/\s+/).filter(Boolean)
      if (!words.length) continue
      let line = ''
      for (const word of words) {
        const cand = line ? `${line} ${word}` : word
        if (ctx.measureText(cand).width <= maxW) {
          line = cand
        } else {
          if (line) out.push(line)
          if (ctx.measureText(word).width <= maxW) {
            line = word
          } else {
            // Hard break long single word
            let part = ''
            for (const ch of word) {
              if (part && ctx.measureText(part + ch).width > maxW) {
                out.push(part)
                part = ch
              } else {
                part += ch
              }
            }
            line = part
          }
        }
      }
      if (line) out.push(line)
    }
    return out
  }

  ctx.save()
  let f = startFontPx * k
  const minF = minFontPx * k
  let lines = wrapAtFont(f)
  let lineH = f * 1.3
  while (lines.length * lineH > maxH && f > minF) {
    f -= 1.2 * k
    lines = wrapAtFont(f)
    lineH = f * 1.3
  }
  const maxLines = Math.max(1, Math.floor(maxH / lineH))
  if (lines.length > maxLines) lines = lines.slice(0, maxLines)

  const totalH = lines.length * lineH
  let curY = vAlign === 'middle' ? y + Math.max(0, (maxH - totalH) / 2) : y

  ctx.beginPath()
  ctx.rect(x - 4 * k, y - 2 * k, maxW + 8 * k, maxH + 4 * k)
  ctx.clip()

  ctx.fillStyle = color
  ctx.font = FONT(weight, f)
  ctx.textAlign = align
  ctx.textBaseline = 'top'
  const drawX = align === 'center' ? x + maxW / 2 : align === 'right' ? x + maxW : x
  for (const ln of lines) {
    ctx.fillText(ln, drawX, curY, maxW)
    curY += lineH
  }
  ctx.restore()
  return Math.min(totalH, maxH)
}

export function renderHeadlineBlock(
  ctx: CanvasRenderingContext2D,
  st: CardState,
  x: number, y: number, maxTextW: number, bandH: number,
  k: number,
  opts: { align?: 'center' | 'left'; onLightBg?: boolean; shadow?: boolean; baseOverride?: string; maxFont?: number } = {}
) {
  if (!st.headline.trim()) return 0
  const align = opts.align || 'center'
  const baseColor = opts.baseOverride || st.headlineColor
  const hlTextColor = st.highlightColor

  ctx.save()
  let fSize = Math.min(opts.maxFont ?? st.headlineSize, st.headlineSize) * k
  let lines: LineRun[][] = []
  let lineH = fSize * 1.32
  let bgPadX = st.highlightStyle === 'bg' ? 12 * k : 0
  while (fSize > 12 * k) {
    ctx.font = FONT(700, fSize)
    bgPadX = st.highlightStyle === 'bg' ? Math.max(6 * k, fSize * 0.22) : 0
    lines = layoutRichLines(ctx, st.headline, maxTextW, bgPadX)
    lineH = fSize * 1.32
    if (lines.length * lineH <= bandH) break
    fSize -= 2 * k
  }
  const maxLines = Math.max(1, Math.floor(bandH / lineH))
  if (lines.length > maxLines) lines = lines.slice(0, maxLines)

  const totalH = lines.length * lineH
  let startY = align === 'center' ? y + Math.max(0, (bandH - totalH) / 2) + lineH * 0.5 : y + lineH * 0.5

  ctx.beginPath()
  ctx.rect(x - 6 * k, y - 4 * k, maxTextW + 12 * k, bandH + 8 * k)
  ctx.clip()

  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'

  for (const runs of lines) {
    const totalW = runs.reduce((acc, r) => acc + r.gapBefore + r.w + (r.hl ? bgPadX * 2 : 0), 0)
    let curX = align === 'center' ? x + Math.max(0, (maxTextW - totalW) / 2) : x
    for (const r of runs) {
      curX += r.gapBefore
      if (r.hl && st.highlightStyle === 'bg') {
        ctx.save()
        ctx.shadowColor = 'transparent'
        roundRectPath(ctx, curX, startY - lineH * 0.43, r.w + bgPadX * 2, lineH * 0.86, 10 * k)
        ctx.fillStyle = st.highlightBg
        ctx.fill()
        ctx.restore()

        ctx.fillStyle = st.highlightColor
        ctx.shadowColor = opts.shadow !== false ? 'rgba(0,0,0,0.2)' : 'transparent'
        ctx.shadowBlur = opts.shadow !== false ? 4 * k : 0
        ctx.shadowOffsetY = 1 * k
        ctx.fillText(r.text, curX + bgPadX, startY)
        curX += r.w + bgPadX * 2
      } else {
        ctx.fillStyle = r.hl ? hlTextColor : baseColor
        ctx.shadowColor = opts.shadow !== false && !opts.onLightBg ? 'rgba(0,0,0,0.34)' : 'transparent'
        ctx.shadowBlur = opts.shadow !== false && !opts.onLightBg ? 8 * k : 0
        ctx.shadowOffsetY = 2 * k
        ctx.fillText(r.text, curX, startY)
        curX += r.w
      }
    }
    startY += lineH
  }
  ctx.restore()
  return totalH
}

export function drawPillFooter(
  ctx: CanvasRenderingContext2D,
  size: number,
  k: number,
  st: CardState,
  fillBg = '#ffffff',
  textColor = '#0D5D20',
  strokeColor?: string
) {
  const txt = st.bottomBarText.trim()
  if (!txt) return
  const pillW = size - 140 * k
  const pillH = 54 * k
  const pillY = size - 78 * k
  ctx.save()
  roundRectPath(ctx, 70 * k, pillY, pillW, pillH, 27 * k)
  ctx.fillStyle = fillBg
  ctx.fill()
  if (strokeColor) {
    ctx.strokeStyle = strokeColor
    ctx.lineWidth = 1.6 * k
    ctx.stroke()
  }
  drawFittedLine(ctx, txt, size / 2, pillY + pillH / 2 + 1 * k, pillW - 52 * k, 21, 700, textColor, 'center', 'middle', k, 11)
  ctx.restore()
}
