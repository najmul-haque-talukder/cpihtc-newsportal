import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, Fi, toast } from './lib'
import { readSiteCache } from './Ads'

type HighlightStyle = 'text' | 'bg'
type TemplateId = 'split' | 'quote' | 'overlay' | 'editorial' | 'side'

type CardState = {
  template: TemplateId
  dateText: string
  logoUrl: string
  logoText: string
  photoUrl: string
  photoZoom: number
  photoX: number
  photoY: number
  headline: string
  headlineSize: number
  headlineColor: string
  highlightColor: string
  highlightStyle: HighlightStyle
  highlightBg: string
  authorName: string
  authorRole: string
  ctaText: string
  bottomBarText: string
  bottomBarColor: string
  themeColor: string
  accentColor: string
}

const TEMPLATES: { id: TemplateId; name: string; desc: string }[] = [
  { id: 'split', name: 'à¦•à§à¦²à¦¾à¦¸à¦¿à¦• à¦¸à§à¦ªà§à¦²à¦¿à¦Ÿ', desc: 'à¦¸à¦¾à¦¦à¦¾ à¦“ à¦¥à¦¿à¦® à¦°à¦™à§‡à¦° à§¨-à¦¸à§à¦¤à¦° à¦•à¦¾à¦°à§à¦¡' },
  { id: 'quote', name: 'à¦‰à¦•à§à¦¤à¦¿ / à¦¬à¦¾à¦£à§€ à¦•à¦¾à¦°à§à¦¡', desc: 'à¦¸à¦¾à¦¦à¦¾ à¦•à§‹à¦Ÿ à¦•à¦¾à¦°à§à¦¡ à¦“ à¦—à§‹à¦² à¦ªà§‹à¦°à§à¦Ÿà§à¦°à§‡à¦Ÿ' },
  { id: 'overlay', name: 'à¦¬à§à¦°à§‡à¦•à¦¿à¦‚ à¦«à§à¦²-à¦«à¦Ÿà§‹', desc: 'à¦ªà§à¦°à§‹ à¦›à¦¬à¦¿à¦œà§à§œà§‡ à¦—à§à¦°à§‡à¦¡à¦¿à§Ÿà§‡à¦¨à§à¦Ÿ à¦¶à¦¿à¦°à§‹à¦¨à¦¾à¦®' },
  { id: 'editorial', name: 'à¦ªà¦¤à§à¦°à¦¿à¦•à¦¾ à¦®à¦¿à¦¨à¦¿à¦®à¦¾à¦²', desc: 'à¦ªà¦°à¦¿à¦šà§à¦›à¦¨à§à¦¨ à¦¸à¦¾à¦¦à¦¾ à¦•à¦¾à¦—à¦œà§‡à¦° à¦¸à¦‚à¦¬à¦¾à¦¦ à¦•à¦¾à¦°à§à¦¡' },
  { id: 'side', name: 'à¦¸à¦¾à¦‡à¦¡ à¦¸à§à¦ªà§à¦²à¦¿à¦Ÿ', desc: 'à¦¬à¦¾à¦®à§‡ à¦›à¦¬à¦¿ à¦“ à¦¡à¦¾à¦¨à§‡ à¦—à¦¾à§ à¦ªà§à¦¯à¦¾à¦¨à§‡à¦²' },
]

const THEMES = [
  { name: 'à¦¹à¦¾à¦‡-à¦Ÿà§‡à¦• à¦•à§à¦²à¦¾à¦¬ à¦¸à¦¬à§à¦œ', theme: '#0D5D20', accent: '#15803d' },
  { name: 'à¦¸à¦¬à§à¦œ', theme: '#065f46', accent: '#10b981' },
  { name: 'à¦—à¦¾à§ à¦¨à§€à¦²', theme: '#0f294a', accent: '#1d4ed8' },
  { name: 'à¦²à¦¾à¦²', theme: '#990f15', accent: '#dc2626' },
  { name: 'à¦•à¦¾à¦²à§‹', theme: '#18181b', accent: '#0D5D20' },
]

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)
  return new Promise(resolve => {
    const img = new Image()
    if (/^https?:\/\//i.test(src) && !src.startsWith(location.origin)) {
      img.crossOrigin = 'anonymous'
    }
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2)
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

function layoutRichLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  bgPadX: number
): LineRun[][] {
  const spaceW = ctx.measureText(' ').width
  const lines: LineRun[][] = []

  const buildRuns = (toks: WordTok[]): LineRun[] => {
    const runs: LineRun[] = []
    for (const t of toks) {
      const prev = runs[runs.length - 1]
      if (prev && prev.hl === t.hl) {
        prev.text += (t.space ? ' ' : '') + t.text
      } else {
        runs.push({ text: t.text, hl: t.hl, gapBefore: prev && t.space ? spaceW : 0, w: 0 })
      }
    }
    for (const r of runs) r.w = ctx.measureText(r.text).width
    return runs
  }

  const lineWidth = (toks: WordTok[]) => {
    const runs = buildRuns(toks)
    return runs.reduce((acc, r) => acc + r.gapBefore + r.w + (r.hl ? bgPadX * 2 : 0), 0)
  }

  for (const para of text.replace(/\r\n/g, '\n').split('\n')) {
    const toks = parseParagraphTokens(para)
    if (!toks.length) {
      lines.push([])
      continue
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

function drawCoverPhoto(
  ctx: CanvasRenderingContext2D,
  photoImg: HTMLImageElement | null,
  fx: number, fy: number, fw: number, fh: number,
  zoom: number, px: number, py: number,
  emptyLabel = 'à¦à¦–à¦¾à¦¨à§‡ à¦¸à¦‚à¦¬à¦¾à¦¦à§‡à¦° à¦®à§‚à¦² à¦›à¦¬à¦¿ à¦¬à¦¸à¦¬à§‡',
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
    ctx.font = `700 ${28 * k}px "DM Sans", "Siyam Rupali", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emptyLabel, fx + fw / 2, fy + fh / 2)
  }
}

function drawLogoOrText(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  logoText: string,
  x: number, y: number, w: number, h: number,
  k: number,
  textColor = '#18181b',
  align: 'center' | 'left' = 'center'
) {
  if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
    const scale = Math.min(w / logoImg.naturalWidth, h / logoImg.naturalHeight)
    const dw = logoImg.naturalWidth * scale
    const dh = logoImg.naturalHeight * scale
    const dx = align === 'left' ? x : x + (w - dw) / 2
    ctx.drawImage(logoImg, dx, y + (h - dh) / 2, dw, dh)
  } else if (logoText.trim()) {
    let lFont = 26 * k
    ctx.font = `700 ${lFont}px "DM Sans", "Siyam Rupali", sans-serif`
    while (ctx.measureText(logoText).width > w && lFont > 12 * k) {
      lFont -= 1.2 * k
      ctx.font = `700 ${lFont}px "DM Sans", "Siyam Rupali", sans-serif`
    }
    ctx.fillStyle = textColor
    ctx.textAlign = align
    ctx.textBaseline = 'middle'
    ctx.fillText(logoText, align === 'left' ? x : x + w / 2, y + h / 2 + 1 * k)
  }
}

function isLightHex(hex: string) {
  const m = hex.replace('#', '')
  if (m.length !== 6) return false
  const r = parseInt(m.slice(0, 2), 16), g = parseInt(m.slice(2, 4), 16), b = parseInt(m.slice(4, 6), 16)
  return (r * 299 + g * 587 + b * 114) / 1000 > 180
}

function renderHeadlineBlock(
  ctx: CanvasRenderingContext2D,
  st: CardState,
  x: number, y: number, maxTextW: number, bandH: number,
  k: number,
  opts: { align?: 'center' | 'left'; onLightBg?: boolean; shadow?: boolean } = {}
) {
  if (!st.headline.trim()) return 0
  const align = opts.align || 'center'
  const baseColor = opts.onLightBg && isLightHex(st.headlineColor) ? '#111827' : st.headlineColor
  const hlTextColor = opts.onLightBg && st.highlightStyle === 'text' && isLightHex(st.highlightColor) ? st.themeColor : st.highlightColor

  ctx.save()
  let fSize = st.headlineSize * k
  let lines: LineRun[][] = []
  let lineH = fSize * 1.32
  let bgPadX = st.highlightStyle === 'bg' ? 12 * k : 0
  while (fSize >= 22 * k) {
    ctx.font = `700 ${fSize}px "DM Sans", "Siyam Rupali", sans-serif`
    bgPadX = st.highlightStyle === 'bg' ? Math.max(6 * k, fSize * 0.22) : 0
    lines = layoutRichLines(ctx, st.headline, maxTextW, bgPadX)
    lineH = fSize * 1.32
    if (lines.length * lineH <= bandH) break
    fSize -= 2 * k
  }
  const totalH = lines.length * lineH
  let startY = align === 'center' ? y + (bandH - totalH) / 2 + lineH * 0.5 : y + lineH * 0.5
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'

  for (const runs of lines) {
    const totalW = runs.reduce((acc, r) => acc + r.gapBefore + r.w + (r.hl ? bgPadX * 2 : 0), 0)
    let curX = align === 'center' ? x + (maxTextW - totalW) / 2 : x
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

function renderPhotocard(
  canvas: HTMLCanvasElement,
  size: number,
  st: CardState,
  logoImg: HTMLImageElement | null,
  photoImg: HTMLImageElement | null
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size
    canvas.height = size
  }
  const k = size / 1080
  const hasBottomBar = Boolean(st.bottomBarText.trim())
  const bottomBarH = hasBottomBar ? 58 * k : 0
  const cardBottom = size - bottomBarH

  if (st.template === 'quote') {
    // Template 2: Quote / Portrait Card (inspired by uploaded green quote template)
    ctx.fillStyle = st.themeColor
    ctx.fillRect(0, 0, size, size)

    // Subtle geometric accent arc top-right
    ctx.save()
    ctx.fillStyle = '#ffffff'
    ctx.globalAlpha = 0.05
    ctx.beginPath()
    ctx.arc(size * 0.92, size * 0.12, 340 * k, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Top row: logo & date pill
    if (logoImg || st.logoText.trim()) {
      ctx.save()
      roundRectPath(ctx, 76 * k, 56 * k, 280 * k, 68 * k, 14 * k)
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      ctx.fill()
      drawLogoOrText(ctx, logoImg, st.logoText, 92 * k, 64 * k, 248 * k, 52 * k, k, st.themeColor)
      ctx.restore()
    }
    if (st.dateText.trim()) {
      ctx.save()
      ctx.font = `700 ${22 * k}px "DM Sans", "Siyam Rupali", sans-serif`
      const dw = Math.min(340 * k, ctx.measureText(st.dateText).width + 44 * k)
      roundRectPath(ctx, size - 76 * k - dw, 66 * k, dw, 48 * k, 24 * k)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 1.5 * k
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(st.dateText, size - 76 * k - dw / 2, 91 * k)
      ctx.restore()
    }

    // Main rounded white quote card (left/center)
    const cardX = 76 * k
    const cardY = 160 * k
    const cardW = 590 * k
    const cardH = 740 * k
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(cardX, cardY)
    ctx.lineTo(cardX + cardW - 220 * k, cardY)
    ctx.quadraticCurveTo(cardX + cardW, cardY, cardX + cardW, cardY + 220 * k)
    ctx.lineTo(cardX + cardW, cardY + cardH)
    ctx.lineTo(cardX, cardY + cardH)
    ctx.closePath()
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.restore()

    // Decorative quote glyph
    ctx.save()
    ctx.fillStyle = '#d97706'
    ctx.font = `700 ${110 * k}px Georgia, serif`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText('â€œ', cardX + 46 * k, cardY + 54 * k)
    ctx.restore()

    // Quote text inside white card
    const textH = renderHeadlineBlock(ctx, { ...st, headlineSize: Math.min(st.headlineSize, 44) }, cardX + 52 * k, cardY + 150 * k, cardW - 116 * k, 380 * k, k, { align: 'left', onLightBg: true, shadow: false })

    // Author / Speaker block
    const authY = Math.max(cardY + 180 * k + textH + 28 * k, cardY + cardH - 165 * k)
    if (st.authorName.trim()) {
      ctx.save()
      ctx.fillStyle = st.themeColor
      ctx.font = `700 ${32 * k}px "DM Sans", "Siyam Rupali", sans-serif`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'
      ctx.fillText(st.authorName.trim(), cardX + 52 * k, authY)
      if (st.authorRole.trim()) {
        ctx.fillStyle = '#52525b'
        ctx.font = `400 ${21 * k}px "DM Sans", "Siyam Rupali", sans-serif`
        ctx.fillText(st.authorRole.trim(), cardX + 52 * k, authY + 44 * k)
      }
      ctx.restore()
    }

    // Right circular accent halo + portrait
    const haloCx = 785 * k
    const haloCy = 640 * k
    const haloR = 235 * k
    ctx.save()
    ctx.beginPath()
    ctx.arc(haloCx, haloCy, haloR, 0, Math.PI * 2)
    ctx.fillStyle = '#d97706'
    ctx.fill()
    ctx.restore()

    const px = 560 * k, py = 270 * k, pw = 450 * k, ph = 630 * k
    ctx.save()
    ctx.beginPath()
    ctx.arc(haloCx, 580 * k, 225 * k, 0, Math.PI * 2)
    ctx.clip()
    drawCoverPhoto(ctx, photoImg, px, py, pw, ph, st.photoZoom, st.photoX, st.photoY, 'à¦ªà§‹à¦°à§à¦Ÿà§à¦°à§‡à¦Ÿ à¦›à¦¬à¦¿', k)
    ctx.restore()

    ctx.save()
    ctx.beginPath()
    ctx.arc(haloCx, 580 * k, 225 * k, 0, Math.PI * 2)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 6 * k
    ctx.stroke()
    ctx.restore()

    // Bottom split pill bar
    const barY = 934 * k
    const barH = 66 * k
    const barW = size - 152 * k
    const leftBarW = 360 * k
    ctx.save()
    roundRectPath(ctx, 76 * k, barY, barW, barH, 33 * k)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.clip()
    ctx.fillStyle = '#d97706'
    ctx.fillRect(76 * k, barY, leftBarW, barH)

    ctx.fillStyle = '#ffffff'
    ctx.font = `700 ${23 * k}px "DM Sans", "Siyam Rupali", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText((st.ctaText || st.logoText).trim(), 76 * k + leftBarW / 2, barY + barH / 2 + 1 * k)

    ctx.fillStyle = st.themeColor
    ctx.font = `700 ${21 * k}px "DM Sans", "Siyam Rupali", sans-serif`
    ctx.fillText((st.bottomBarText || st.logoText).trim(), 76 * k + leftBarW + (barW - leftBarW) / 2, barY + barH / 2 + 1 * k)
    ctx.restore()
    return
  }

  if (st.template === 'overlay') {
    // Template 3: Full-Bleed Photo Overlay Breaking Card
    ctx.fillStyle = st.themeColor
    ctx.fillRect(0, 0, size, cardBottom)
    if (photoImg) {
      drawCoverPhoto(ctx, photoImg, 0, 0, size, cardBottom, st.photoZoom, st.photoX, st.photoY, '', k)
    }
    const grad = ctx.createLinearGradient(0, 0, 0, cardBottom)
    grad.addColorStop(0, 'rgba(0,0,0,0.55)')
    grad.addColorStop(0.38, 'rgba(0,0,0,0.12)')
    grad.addColorStop(0.62, 'rgba(0,0,0,0.78)')
    grad.addColorStop(1, st.themeColor)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, cardBottom)

    // Top badges
    if (st.dateText.trim()) {
      ctx.save()
      ctx.font = `700 ${24 * k}px "DM Sans", "Siyam Rupali", sans-serif`
      const bw = Math.min(440 * k, ctx.measureText(st.dateText).width + 48 * k)
      roundRectPath(ctx, 56 * k, 48 * k, bw, 56 * k, 28 * k)
      ctx.fillStyle = st.accentColor
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(st.dateText, 56 * k + bw / 2, 77 * k)
      ctx.restore()
    }
    if (logoImg || st.logoText.trim()) {
      ctx.save()
      roundRectPath(ctx, size - 356 * k, 44 * k, 300 * k, 64 * k, 32 * k)
      ctx.fillStyle = 'rgba(255,255,255,0.94)'
      ctx.fill()
      drawLogoOrText(ctx, logoImg, st.logoText, size - 340 * k, 50 * k, 268 * k, 52 * k, k, st.themeColor)
      ctx.restore()
    }

    // Accent divider & Headline
    const ctaY = cardBottom - (hasBottomBar ? 94 * k : 110 * k)
    const bandTop = cardBottom - 410 * k
    const bandH = (st.ctaText.trim() ? ctaY - 22 * k : cardBottom - 36 * k) - bandTop
    ctx.save()
    ctx.fillStyle = st.accentColor
    ctx.fillRect(size / 2 - 60 * k, bandTop - 18 * k, 120 * k, 6 * k)
    ctx.restore()

    renderHeadlineBlock(ctx, st, 72 * k, bandTop, size - 144 * k, bandH, k, { align: 'center', onLightBg: false })
  } else if (st.template === 'editorial') {
    // Template 4: Clean White Newspaper Editorial Card
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, cardBottom)

    // Top & side border frame
    ctx.fillStyle = st.themeColor
    ctx.fillRect(0, 0, size, 16 * k)

    // Masthead row
    drawLogoOrText(ctx, logoImg, st.logoText, 64 * k, 36 * k, 460 * k, 64 * k, k, st.themeColor, 'left')
    if (st.dateText.trim()) {
      ctx.save()
      ctx.fillStyle = '#52525b'
      ctx.font = `700 ${24 * k}px "DM Sans", "Siyam Rupali", sans-serif`
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText(st.dateText, size - 64 * k, 68 * k)
      ctx.restore()
    }
    ctx.fillStyle = '#18181b'
    ctx.fillRect(64 * k, 114 * k, size - 128 * k, 3 * k)
    ctx.fillStyle = st.themeColor
    ctx.fillRect(64 * k, 121 * k, size - 128 * k, 1.5 * k)

    // Photo frame
    const fx = 64 * k, fy = 146 * k, fw = size - 128 * k, fh = hasBottomBar ? 470 * k : 510 * k
    ctx.save()
    ctx.beginPath()
    ctx.rect(fx, fy, fw, fh)
    ctx.clip()
    drawCoverPhoto(ctx, photoImg, fx, fy, fw, fh, st.photoZoom, st.photoX, st.photoY, 'à¦à¦–à¦¾à¦¨à§‡ à¦¸à¦‚à¦¬à¦¾à¦¦à§‡à¦° à¦®à§‚à¦² à¦›à¦¬à¦¿ à¦¬à¦¸à¦¬à§‡', k)
    ctx.restore()
    ctx.strokeStyle = '#e4e4e7'
    ctx.lineWidth = 2 * k
    ctx.strokeRect(fx, fy, fw, fh)

    const ctaY = cardBottom - (hasBottomBar ? 88 * k : 102 * k)
    const bandTop = fy + fh + 16 * k
    const bandH = (st.ctaText.trim() ? ctaY - 14 * k : cardBottom - 24 * k) - bandTop
    renderHeadlineBlock(ctx, st, 64 * k, bandTop, size - 128 * k, bandH, k, { align: 'center', onLightBg: true, shadow: false })
  } else if (st.template === 'side') {
    // Template 5: Modern Side-by-Side Split
    const splitX = 490 * k
    ctx.fillStyle = st.themeColor
    ctx.fillRect(splitX, 0, size - splitX, cardBottom)

    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, splitX, cardBottom)
    ctx.clip()
    drawCoverPhoto(ctx, photoImg, 0, 0, splitX, cardBottom, st.photoZoom, st.photoX, st.photoY, 'à¦¸à¦‚à¦¬à¦¾à¦¦à§‡à¦° à¦›à¦¬à¦¿', k)
    ctx.restore()

    // Date pill on photo top-left
    if (st.dateText.trim()) {
      ctx.save()
      ctx.font = `700 ${22 * k}px "DM Sans", "Siyam Rupali", sans-serif`
      const bw = Math.min(splitX - 56 * k, ctx.measureText(st.dateText).width + 40 * k)
      roundRectPath(ctx, 28 * k, 32 * k, bw, 48 * k, 24 * k)
      ctx.fillStyle = st.themeColor
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(st.dateText, 28 * k + bw / 2, 57 * k)
      ctx.restore()
    }

    // Logo pill top-right
    if (logoImg || st.logoText.trim()) {
      ctx.save()
      roundRectPath(ctx, splitX + 44 * k, 46 * k, size - splitX - 88 * k, 72 * k, 14 * k)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      drawLogoOrText(ctx, logoImg, st.logoText, splitX + 60 * k, 54 * k, size - splitX - 120 * k, 56 * k, k, st.themeColor)
      ctx.restore()
    }

    // Headline on right panel
    ctx.fillStyle = st.accentColor
    ctx.fillRect(splitX + 44 * k, 168 * k, 96 * k, 6 * k)
    const ctaY = cardBottom - (hasBottomBar ? 100 * k : 112 * k)
    renderHeadlineBlock(ctx, { ...st, headlineSize: Math.min(st.headlineSize, 48) }, splitX + 44 * k, 198 * k, size - splitX - 88 * k, ctaY - 220 * k, k, { align: 'left', onLightBg: false })

    // CTA pill right-aligned / left-aligned in right panel
    if (st.ctaText.trim()) {
      ctx.save()
      ctx.font = `700 ${24 * k}px "DM Sans", "Siyam Rupali", sans-serif`
      const tw = ctx.measureText(st.ctaText.trim()).width
      const bw = Math.min(size - splitX - 88 * k, Math.max(240 * k, tw + 64 * k))
      roundRectPath(ctx, splitX + 44 * k, ctaY, bw, 48 * k, 24 * k)
      ctx.fillStyle = st.accentColor
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = 2 * k
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(st.ctaText.trim(), splitX + 44 * k + bw / 2, ctaY + 25 * k)
      ctx.restore()
    }
  } else {
    // Template 1: Classic Split (default)
    const splitY = hasBottomBar ? 508 * k : 535 * k
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, splitY)
    ctx.fillStyle = st.themeColor
    ctx.fillRect(0, splitY, size, cardBottom - splitY)

    // Corner triangle
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(size - 178 * k, 0)
    ctx.lineTo(size, 178 * k)
    ctx.strokeStyle = '#d4d4d8'
    ctx.lineWidth = 3 * k
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(size - 166 * k, 0)
    ctx.lineTo(size, 0)
    ctx.lineTo(size, 166 * k)
    ctx.closePath()
    ctx.fillStyle = st.accentColor
    ctx.fill()
    ctx.restore()

    // Top-left dot grid
    ctx.save()
    ctx.fillStyle = st.themeColor
    ctx.globalAlpha = 0.72
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 9; c++) {
        ctx.beginPath()
        ctx.arc((20 + c * 12) * k, (104 + r * 12) * k, 2.2 * k, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()

    // Bottom-right dot grid
    ctx.save()
    ctx.fillStyle = '#ffffff'
    ctx.globalAlpha = 0.42
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.beginPath()
        ctx.arc((978 + c * 13) * k, cardBottom - ((hasBottomBar ? 96 : 102) - r * 13) * k, 2.4 * k, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()

    // Top pill header
    const pillW = 730 * k, pillH = 84 * k, pillX = (size - pillW) / 2, pillY = 66 * k
    ctx.save()
    roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = st.accentColor
    ctx.lineWidth = 1.8 * k
    ctx.stroke()

    const hasDate = Boolean(st.dateText.trim())
    const hasLogo = Boolean(logoImg || st.logoText.trim())
    const divX = pillX + pillW * 0.46
    if (hasDate && hasLogo) {
      ctx.beginPath()
      ctx.moveTo(divX, pillY + 14 * k)
      ctx.lineTo(divX, pillY + pillH - 14 * k)
      ctx.strokeStyle = st.accentColor
      ctx.globalAlpha = 0.45
      ctx.lineWidth = 1.6 * k
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    if (hasDate) {
      const leftX = pillX + 20 * k
      const leftW = (hasLogo ? divX - pillX : pillW) - 34 * k
      let dFont = 30 * k
      ctx.font = `700 ${dFont}px "DM Sans", "Siyam Rupali", sans-serif`
      while (ctx.measureText(st.dateText).width > leftW && dFont > 16 * k) {
        dFont -= 1.5 * k
        ctx.font = `700 ${dFont}px "DM Sans", "Siyam Rupali", sans-serif`
      }
      ctx.fillStyle = st.themeColor
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(st.dateText, leftX + leftW / 2, pillY + pillH / 2 + 1 * k)
    }
    if (hasLogo) {
      const rightX = hasDate ? divX + 16 * k : pillX + 24 * k
      const rightW = hasDate ? pillX + pillW - divX - 36 * k : pillW - 48 * k
      drawLogoOrText(ctx, logoImg, st.logoText, rightX, pillY + 10 * k, rightW, pillH - 20 * k, k, '#18181b')
    }
    ctx.restore()

    // Photo frame
    const fx = 94 * k, fy = 196 * k, fw = size - 188 * k, fh = hasBottomBar ? 474 * k : 520 * k, fr = 24 * k
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.22)'
    ctx.shadowBlur = 22 * k
    ctx.shadowOffsetY = 6 * k
    roundRectPath(ctx, fx, fy, fw, fh, fr)
    ctx.fillStyle = '#f3f4f6'
    ctx.fill()
    ctx.restore()

    ctx.save()
    roundRectPath(ctx, fx, fy, fw, fh, fr)
    ctx.clip()
    drawCoverPhoto(ctx, photoImg, fx, fy, fw, fh, st.photoZoom, st.photoX, st.photoY, 'à¦à¦–à¦¾à¦¨à§‡ à¦¸à¦‚à¦¬à¦¾à¦¦à§‡à¦° à¦®à§‚à¦² à¦›à¦¬à¦¿ à¦¬à¦¸à¦¬à§‡', k)
    ctx.restore()

    ctx.save()
    roundRectPath(ctx, fx, fy, fw, fh, fr)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 6 * k
    ctx.stroke()
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'
    ctx.lineWidth = 1.2 * k
    ctx.stroke()
    ctx.restore()

    const ctaY = cardBottom - (hasBottomBar ? 92 * k : 108 * k)
    const textTop = fy + fh + 20 * k
    const textBottom = st.ctaText.trim() ? ctaY - 16 * k : cardBottom - 28 * k
    renderHeadlineBlock(ctx, st, 75 * k, textTop, size - 150 * k, Math.max(80 * k, textBottom - textTop), k, { align: 'center', onLightBg: false })
  }

  // Shared CTA pill (for split, overlay, editorial)
  if (st.ctaText.trim() && st.template !== 'side') {
    const ctaH = 50 * k
    const ctaY = cardBottom - (hasBottomBar ? 92 * k : 108 * k)
    ctx.save()
    ctx.font = `700 ${26 * k}px "DM Sans", "Siyam Rupali", sans-serif`
    const tw = ctx.measureText(st.ctaText.trim()).width
    const bw = Math.max(310 * k, Math.min(780 * k, tw + 80 * k))
    const bx = (size - bw) / 2
    roundRectPath(ctx, bx, ctaY, bw, ctaH, ctaH / 2)
    ctx.fillStyle = st.accentColor
    ctx.fill()
    ctx.strokeStyle = st.template === 'editorial' ? st.themeColor : 'rgba(255,255,255,0.9)'
    ctx.lineWidth = 2.2 * k
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(st.ctaText.trim(), size / 2, ctaY + ctaH / 2 + 1 * k)
    ctx.restore()
  }

  // Shared Bottom strip (for split, overlay, editorial, side)
  if (hasBottomBar) {
    const isDarkStrip = st.template === 'editorial'
    ctx.save()
    ctx.fillStyle = isDarkStrip ? st.themeColor : '#ffffff'
    ctx.fillRect(0, cardBottom, size, bottomBarH)
    ctx.fillStyle = st.accentColor
    ctx.globalAlpha = 0.25
    ctx.fillRect(0, cardBottom, size, 2 * k)
    ctx.globalAlpha = 1

    const bText = st.bottomBarText.trim()
    let bFont = 24 * k
    const maxBW = size - 64 * k
    ctx.font = `700 ${bFont}px "DM Sans", "Siyam Rupali", sans-serif`
    while (ctx.measureText(bText).width > maxBW && bFont > 13 * k) {
      bFont -= 1.2 * k
      ctx.font = `700 ${bFont}px "DM Sans", "Siyam Rupali", sans-serif`
    }
    ctx.fillStyle = isDarkStrip ? '#ffffff' : (st.bottomBarColor || '#18181b')
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(bText, size / 2, cardBottom + bottomBarH / 2 + 3 * k)
    ctx.restore()
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result || ''))
    r.onerror = rej
    r.readAsDataURL(file)
  })
}

export function Photocard() {
  const cachedSite = readSiteCache()
  const todayBn = new Date().toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' })

  const [st, setSt] = useState<CardState>({
    template: 'split',
    dateText: todayBn,
    logoUrl: cachedSite?.logo || '',
    logoText: 'à¦¸à¦¿à¦ªà¦¿à¦†à¦‡ à¦¹à¦¾à¦‡-à¦Ÿà§‡à¦• à¦•à§à¦²à¦¾à¦¬',
    photoUrl: '',
    photoZoom: 1,
    photoX: 50,
    photoY: 35,
    headline: 'à¦•à§à¦¯à¦¾à¦®à§à¦ªà¦¾à¦¸ à¦¸à¦‚à¦¬à¦¾à¦¦à§‡à¦° à¦œà¦¨à§à¦¯ [[à¦•à§à¦®à¦¿à¦²à§à¦²à¦¾ à¦ªà¦²à¦¿à¦Ÿà§‡à¦•à¦¨à¦¿à¦• à¦‡à¦¨à¦¸à§à¦Ÿà¦¿à¦Ÿà¦¿à¦‰à¦Ÿ à¦¹à¦¾à¦‡-à¦Ÿà§‡à¦• à¦•à§à¦²à¦¾à¦¬à§‡à¦°]] à¦¸à¦¾à¦¥à§‡à¦‡ à¦¥à¦¾à¦•à§à¦¨',
    headlineSize: 52,
    headlineColor: '#fde047',
    highlightColor: '#ffffff',
    highlightStyle: 'text',
    highlightBg: '#0D5D20',
    authorName: 'à¦¸à¦­à¦¾à¦ªà¦¤à¦¿ / à¦…à¦¤à¦¿à¦¥à¦¿ à¦¬à¦•à§à¦¤à¦¾',
    authorRole: 'à¦•à§à¦®à¦¿à¦²à§à¦²à¦¾ à¦ªà¦²à¦¿à¦Ÿà§‡à¦•à¦¨à¦¿à¦• à¦‡à¦¨à¦¸à§à¦Ÿà¦¿à¦Ÿà¦¿à¦‰à¦Ÿ à¦¹à¦¾à¦‡-à¦Ÿà§‡à¦• à¦•à§à¦²à¦¾à¦¬',
    ctaText: 'à¦¨à¦¿à¦‰à¦œ à¦²à¦¿à¦‚à¦• à¦•à¦®à§‡à¦¨à§à¦Ÿà§‡',
    bottomBarText: 'à¦ªà§à¦°à¦¯à§à¦•à§à¦¤à¦¿, à¦¦à¦•à§à¦·à¦¤à¦¾, à¦‰à¦¦à§à¦­à¦¾à¦¬à¦¨ à¦“ à¦¸à§ƒà¦œà¦¨à¦¶à§€à¦²à¦¤à¦¾à§Ÿ à¦†à¦—à¦¾à¦®à§€à¦° à¦¦à¦¿à¦¶à¦¾ â€¢ à¦•à§à¦®à¦¿à¦²à§à¦²à¦¾ à¦ªà¦²à¦¿à¦Ÿà§‡à¦•à¦¨à¦¿à¦• à¦‡à¦¨à¦¸à§à¦Ÿà¦¿à¦Ÿà¦¿à¦‰à¦Ÿ à¦¹à¦¾à¦‡-à¦Ÿà§‡à¦• à¦•à§à¦²à¦¾à¦¬',
    bottomBarColor: '#0D5D20',
    themeColor: '#0D5D20',
    accentColor: '#15803d',
  })

  const previewRef = useRef<HTMLCanvasElement>(null)
  const headlineRef = useRef<HTMLTextAreaElement>(null)
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null)
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null)
  const [fontsReady, setFontsReady] = useState(false)
  const [busy, setBusy] = useState<'png' | 'jpg' | null>(null)

  const set = <K extends keyof CardState>(k: K, v: CardState[K]) => setSt(prev => ({ ...prev, [k]: v }))

  useEffect(() => {
    Promise.all([
      document.fonts?.load('400 24px "DM Sans"'),
      document.fonts?.load('700 24px "DM Sans"'),
      document.fonts?.ready,
    ]).then(() => setFontsReady(true)).catch(() => setFontsReady(true))
    if (!cachedSite?.logo) {
      api('/site').then(d => {
        if (d?.logo) setSt(prev => (prev.logoUrl ? prev : { ...prev, logoUrl: d.logo }))
      }).catch(() => { })
    }
  }, [])

  useEffect(() => {
    let ok = true
    loadImage(st.logoUrl).then(img => { if (ok) setLogoImg(img) })
    return () => { ok = false }
  }, [st.logoUrl])

  useEffect(() => {
    let ok = true
    loadImage(st.photoUrl).then(img => { if (ok) setPhotoImg(img) })
    return () => { ok = false }
  }, [st.photoUrl])

  useEffect(() => {
    if (!previewRef.current) return
    renderPhotocard(previewRef.current, 1080, st, logoImg, photoImg)
  }, [st, logoImg, photoImg, fontsReady])

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>, key: 'logoUrl' | 'photoUrl', msg: string) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const url = await readAsDataUrl(file)
      set(key, url)
      toast(msg)
    } catch {
      toast('à¦›à¦¬à¦¿ à¦²à§‹à¦¡ à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿')
    }
  }

  const toggleHighlightSelection = () => {
    const el = headlineRef.current
    const v = st.headline
    if (!el) return
    const s = el.selectionStart ?? v.length
    const e = el.selectionEnd ?? v.length
    if (s === e) {
      const snippet = '[[à¦¹à¦¾à¦‡à¦²à¦¾à¦‡à¦Ÿ]]'
      const next = v.slice(0, s) + snippet + v.slice(e)
      set('headline', next)
      requestAnimationFrame(() => {
        el.focus()
        el.setSelectionRange(s + 2, s + snippet.length - 2)
      })
      return
    }
    const sel = v.slice(s, e)
    const unwrapped = sel.startsWith('[[') && sel.endsWith(']]') ? sel.slice(2, -2) : `[[${sel}]]`
    const next = v.slice(0, s) + unwrapped + v.slice(e)
    set('headline', next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(s, s + unwrapped.length)
    })
  }

  const clearHighlights = () => {
    set('headline', st.headline.replace(/\[\[([\s\S]*?)\]\]/g, '$1'))
  }

  const download4k = async (fmt: 'png' | 'jpg') => {
    setBusy(fmt)
    try {
      if (document.fonts?.ready) await document.fonts.ready
      const [freshLogo, freshPhoto] = await Promise.all([
        logoImg ? Promise.resolve(logoImg) : loadImage(st.logoUrl),
        photoImg ? Promise.resolve(photoImg) : loadImage(st.photoUrl),
      ])
      const cv = document.createElement('canvas')
      renderPhotocard(cv, 3840, st, freshLogo, freshPhoto)
      const mime = fmt === 'png' ? 'image/png' : 'image/jpeg'
      const blob = await new Promise<Blob | null>(res => cv.toBlob(res, mime, fmt === 'jpg' ? 0.96 : undefined))
      if (!blob) throw new Error('export failed')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `cpi-htc-photocard-4k-${Date.now()}.${fmt}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 15000)
      toast(`4K ${fmt.toUpperCase()} (3840Ã—3840) à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡ à¦¶à§à¦°à§ à¦¹à¦¯à¦¼à§‡à¦›à§‡`)
    } catch (err) {
      console.error(err)
      toast('4K à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡ à¦¤à§ˆà¦°à¦¿ à¦•à¦°à¦¾ à¦¯à¦¾à¦¯à¦¼à¦¨à¦¿')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="min-h-screen bg-off/60 overflow-x-hidden">
      <header className="bg-white border-b-2 border-ink">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold text-red leading-snug">à¦«à¦Ÿà§‹à¦•à¦¾à¦°à§à¦¡ à¦®à§‡à¦•à¦¾à¦° (4K UHD)</h1>
            <p className="text-xs sm:text-sm text-mute leading-snug">à¦•à§à¦®à¦¿à¦²à§à¦²à¦¾ à¦ªà¦²à¦¿à¦Ÿà§‡à¦•à¦¨à¦¿à¦• à¦‡à¦¨à¦¸à§à¦Ÿà¦¿à¦Ÿà¦¿à¦‰à¦Ÿ à¦¹à¦¾à¦‡-à¦Ÿà§‡à¦• à¦•à§à¦²à¦¾à¦¬ â€” à¦²à¦—à¦‡à¦¨ à¦›à¦¾à§œà¦¾à¦‡ à¦¤à¦¾à§Žà¦•à§à¦·à¦£à¦¿à¦• à¦¨à¦¿à¦‰à¦œ à¦«à¦Ÿà§‹à¦•à¦¾à¦°à§à¦¡ à¦¤à§ˆà¦°à¦¿ à¦“ 4K à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡</p>
          </div>
          <Link to="/" className="btn2 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 bg-white shrink-0 w-full sm:w-auto">
            <Fi n="home" />à¦®à§‚à¦² à¦ªà§‹à¦°à§à¦Ÿà¦¾à¦²à§‡ à¦«à¦¿à¦°à§à¦¨
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        <section className="lg:col-span-6 lg:sticky lg:top-4 space-y-3 min-w-0">
          <div className="bg-white border border-line p-2 sm:p-3 shadow-sm max-w-[440px] lg:max-w-none mx-auto">
            <canvas ref={previewRef} className="w-full h-auto aspect-square block border border-line bg-white" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 max-w-[440px] lg:max-w-none mx-auto">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => download4k('png')}
              className="btn w-full text-sm inline-flex items-center justify-center gap-2 font-bold disabled:opacity-60"
            >
              <Fi n="picture" />{busy === 'png' ? '4K à¦¤à§ˆà¦°à¦¿ à¦¹à¦šà§à¦›à§‡â€¦' : '4K PNG à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡'}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => download4k('jpg')}
              className="btn2 bg-white w-full text-sm inline-flex items-center justify-center gap-2 font-bold disabled:opacity-60"
            >
              <Fi n="picture" />{busy === 'jpg' ? '4K à¦¤à§ˆà¦°à¦¿ à¦¹à¦šà§à¦›à§‡â€¦' : '4K JPG à¦¡à¦¾à¦‰à¦¨à¦²à§‹à¦¡'}
            </button>
          </div>
          <p className="text-[11px] text-mute text-center">à¦†à¦‰à¦Ÿà¦ªà§à¦Ÿ à¦°à§‡à¦œà§‹à¦²à¦¿à¦‰à¦¶à¦¨: 3840 Ã— 3840 à¦ªà¦¿à¦•à§à¦¸à§‡à¦² (Full 4K UHD)</p>
        </section>

        <section className="lg:col-span-6 space-y-4 min-w-0">
          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base sm:text-lg border-b border-line pb-1.5">à§¦. à¦«à¦Ÿà§‹à¦•à¦¾à¦°à§à¦¡ à¦¡à¦¿à¦œà¦¾à¦‡à¦¨ / à¦Ÿà§‡à¦®à¦ªà§à¦²à§‡à¦Ÿ</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TEMPLATES.map(tpl => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => set('template', tpl.id)}
                  className={'text-left p-2.5 border transition-colors ' + (st.template === tpl.id ? 'border-red bg-[#f0fdf4]' : 'border-line bg-white hover:border-red/60')}
                >
                  <p className={'text-xs font-bold ' + (st.template === tpl.id ? 'text-red' : 'text-ink')}>{tpl.name}</p>
                  <p className="text-[11px] text-mute leading-tight mt-0.5">{tpl.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base sm:text-lg border-b border-line pb-1.5">à§§. à¦‰à¦ªà¦°à§‡à¦° à¦¤à¦¾à¦°à¦¿à¦– à¦“ à¦²à§‹à¦—à§‹</h2>
            <label className="block">
              <span className="text-xs text-mute">à¦¤à¦¾à¦°à¦¿à¦– (à¦–à¦¾à¦²à¦¿ à¦°à¦¾à¦–à¦²à§‡ à¦¦à§‡à¦–à¦¾à¦¬à§‡ à¦¨à¦¾)</span>
              <input className="inp mt-1 text-sm" value={st.dateText} onChange={e => set('dateText', e.target.value)} placeholder="à§¨à§© à¦®à¦¾à¦°à§à¦š à§¨à§¦à§¨à§¬" />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <label className="block min-w-0">
                <span className="text-xs text-mute block mb-1">à¦²à§‹à¦—à§‹ à¦›à¦¬à¦¿ à¦†à¦ªà¦²à§‹à¦¡ (PNG/JPG)</span>
                <input type="file" accept="image/*" className="block w-full max-w-full text-xs" onChange={e => pickFile(e, 'logoUrl', 'à¦²à§‹à¦—à§‹ à¦¯à§‹à¦— à¦¹à¦¯à¦¼à§‡à¦›à§‡')} />
              </label>
              <label className="block min-w-0">
                <span className="text-xs text-mute">à¦¬à¦¿à¦•à¦²à§à¦ª à¦²à§‹à¦—à§‹ à¦Ÿà§‡à¦•à§à¦¸à¦Ÿ (à¦›à¦¬à¦¿ à¦¨à¦¾ à¦¦à¦¿à¦²à§‡)</span>
                <input className="inp mt-1 text-sm" value={st.logoText} onChange={e => set('logoText', e.target.value)} placeholder="à¦¸à¦¿à¦ªà¦¿à¦†à¦‡ à¦¹à¦¾à¦‡-à¦Ÿà§‡à¦• à¦•à§à¦²à¦¾à¦¬" />
              </label>
            </div>
            {st.logoUrl && (
              <div className="flex items-center justify-between gap-2 bg-off border border-line px-3 py-2">
                <img src={st.logoUrl} alt="à¦²à§‹à¦—à§‹" className="h-8 w-auto max-w-[160px] object-contain" />
                <button type="button" onClick={() => set('logoUrl', '')} className="text-red text-xs inline-flex items-center gap-1 shrink-0">
                  <Fi n="trash" />à¦²à§‹à¦—à§‹ à¦¸à¦°à¦¾à¦¨
                </button>
              </div>
            )}
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base sm:text-lg border-b border-line pb-1.5">à§¨. à¦®à§‚à¦² à¦›à¦¬à¦¿</h2>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="btn cursor-pointer inline-flex items-center justify-center gap-1.5 text-sm w-full sm:w-auto">
                <Fi n="picture" />{st.photoUrl ? 'à¦…à¦¨à§à¦¯ à¦›à¦¬à¦¿ à¦¨à¦¿à¦°à§à¦¬à¦¾à¦šà¦¨ à¦•à¦°à§à¦¨' : 'à¦›à¦¬à¦¿ à¦†à¦ªà¦²à§‹à¦¡ à¦•à¦°à§à¦¨'}
                <input type="file" accept="image/*" className="hidden" onChange={e => pickFile(e, 'photoUrl', 'à¦›à¦¬à¦¿ à¦¯à§‹à¦— à¦¹à¦¯à¦¼à§‡à¦›à§‡')} />
              </label>
              {st.photoUrl && (
                <button type="button" onClick={() => set('photoUrl', '')} className="text-red text-xs inline-flex items-center gap-1">
                  <Fi n="trash" />à¦›à¦¬à¦¿ à¦¸à¦°à¦¾à¦¨
                </button>
              )}
            </div>
            {st.photoUrl && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                <label className="block">
                  <span className="text-mute">à¦œà§à¦® ({st.photoZoom.toFixed(1)}x)</span>
                  <input type="range" min={1} max={2.5} step={0.05} value={st.photoZoom} onChange={e => set('photoZoom', Number(e.target.value))} className="w-full accent-red" />
                </label>
                <label className="block">
                  <span className="text-mute">à¦¡à¦¾à¦¨à§‡-à¦¬à¦¾à¦®à§‡ ({st.photoX}%)</span>
                  <input type="range" min={0} max={100} value={st.photoX} onChange={e => set('photoX', Number(e.target.value))} className="w-full accent-red" />
                </label>
                <label className="block">
                  <span className="text-mute">à¦‰à¦ªà¦°-à¦¨à¦¿à¦š ({st.photoY}%)</span>
                  <input type="range" min={0} max={100} value={st.photoY} onChange={e => set('photoY', Number(e.target.value))} className="w-full accent-red" />
                </label>
              </div>
            )}
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base sm:text-lg border-b border-line pb-1.5">à§©. à¦¶à¦¿à¦°à§‹à¦¨à¦¾à¦®, à¦¹à¦¾à¦‡à¦²à¦¾à¦‡à¦Ÿ à¦“ à¦¨à¦¿à¦šà§‡à¦° à¦¬à§à¦¯à¦¾à¦œ</h2>
            <label className="block">
              <span className="text-xs text-mute">à¦®à§‚à¦² à¦¶à¦¿à¦°à§‹à¦¨à¦¾à¦® / à¦‰à¦¦à§à¦§à§ƒà¦¤à¦¿ (à¦¯à§‡à¦•à§‹à¦¨à§‹ à¦…à¦‚à¦¶ à¦°à¦™à¦¿à¦¨ à¦•à¦°à¦¤à§‡ `[[à¦²à§‡à¦–à¦¾]]` à¦¬à§à¦¯à¦¬à¦¹à¦¾à¦° à¦•à¦°à§à¦¨)</span>
              <textarea ref={headlineRef} rows={3} className="inp mt-1 text-sm" value={st.headline} onChange={e => set('headline', e.target.value)} placeholder="à¦¸à¦‚à¦¬à¦¾à¦¦à§‡à¦° à¦¶à¦¿à¦°à§‹à¦¨à¦¾à¦® à¦²à¦¿à¦–à§à¦¨â€¦" />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleHighlightSelection}
                className="btn2 text-xs px-2.5 py-1.5 inline-flex items-center gap-1 border-red text-red bg-white"
                title="à¦†à¦—à§‡ à¦²à§‡à¦–à¦¾ à¦¸à¦¿à¦²à§‡à¦•à§à¦Ÿ à¦•à¦°à§‡ à¦à¦‡ à¦¬à¦¾à¦Ÿà¦¨à§‡ à¦šà¦¾à¦ªà§à¦¨"
              >
                <Fi n="pencil" />à¦¸à¦¿à¦²à§‡à¦•à§à¦Ÿ à¦•à¦°à¦¾ à¦²à§‡à¦–à¦¾ à¦¹à¦¾à¦‡à¦²à¦¾à¦‡à¦Ÿ (`[[ ]]`)
              </button>
              {/\[\[[\s\S]*?\]\]/.test(st.headline) && (
                <button type="button" onClick={clearHighlights} className="btn2 text-xs px-2.5 py-1.5 bg-white">
                  à¦¹à¦¾à¦‡à¦²à¦¾à¦‡à¦Ÿ à¦¸à¦°à¦¾à¦¨
                </button>
              )}
            </div>

            <div className="border border-line bg-off/50 p-3 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-ink">à¦¹à¦¾à¦‡à¦²à¦¾à¦‡à¦Ÿ à¦•à¦°à¦¾ à¦…à¦‚à¦¶à§‡à¦° à¦§à¦°à¦¨ (`[[...]]`):</span>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => set('highlightStyle', 'text')} className={'px-2.5 py-1 border ' + (st.highlightStyle === 'text' ? 'bg-red text-white border-red' : 'bg-white border-line')}>
                    à¦¶à§à¦§à§ à¦²à§‡à¦–à¦¾à¦° à¦°à¦™
                  </button>
                  <button type="button" onClick={() => set('highlightStyle', 'bg')} className={'px-2.5 py-1 border ' + (st.highlightStyle === 'bg' ? 'bg-red text-white border-red' : 'bg-white border-line')}>
                    à¦¬à§à¦¯à¦¾à¦•à¦—à§à¦°à¦¾à¦‰à¦¨à§à¦¡ à¦¬à¦•à§à¦¸à¦¸à¦¹
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-mute">à¦¹à¦¾à¦‡à¦²à¦¾à¦‡à¦Ÿ à¦²à§‡à¦–à¦¾à¦° à¦°à¦™:</span>
                {[['#ffffff', 'à¦¸à¦¾à¦¦à¦¾'], ['#fde047', 'à¦¹à¦²à§à¦¦'], ['#7dd3fc', 'à¦†à¦•à¦¾à¦¶à¦¿'], ['#86efac', 'à¦¹à¦¾à¦²à¦•à¦¾ à¦¸à¦¬à§à¦œ'], ['#18181b', 'à¦•à¦¾à¦²à§‹']].map(([c, l]) => (
                  <button key={c} type="button" onClick={() => set('highlightColor', c)} className={'px-2 py-1 border ' + (st.highlightColor === c ? 'border-red font-bold bg-white' : 'border-line bg-white')}>
                    {l}
                  </button>
                ))}
                <input type="color" aria-label="à¦¹à¦¾à¦‡à¦²à¦¾à¦‡à¦Ÿ à¦²à§‡à¦–à¦¾à¦° à¦•à¦¾à¦¸à§à¦Ÿà¦® à¦°à¦™" value={st.highlightColor} onChange={e => set('highlightColor', e.target.value)} className="h-7 w-9 border border-line cursor-pointer" />
              </div>
              {st.highlightStyle === 'bg' && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-mute">à¦¹à¦¾à¦‡à¦²à¦¾à¦‡à¦Ÿ à¦¬à¦•à§à¦¸à§‡à¦° à¦°à¦™:</span>
                  {[['#0D5D20', 'à¦¸à¦¬à§à¦œ'], ['#18181b', 'à¦•à¦¾à¦²à§‹'], ['#facc15', 'à¦¹à¦²à§à¦¦'], ['#1d4ed8', 'à¦¨à§€à¦²'], ['#dc2626', 'à¦²à¦¾à¦²'], ['#ffffff', 'à¦¸à¦¾à¦¦à¦¾']].map(([c, l]) => (
                    <button key={c} type="button" onClick={() => set('highlightBg', c)} className={'px-2 py-1 border ' + (st.highlightBg === c ? 'border-red font-bold bg-white' : 'border-line bg-white')}>
                      {l}
                    </button>
                  ))}
                  <input type="color" aria-label="à¦¹à¦¾à¦‡à¦²à¦¾à¦‡à¦Ÿ à¦¬à¦•à§à¦¸à§‡à¦° à¦•à¦¾à¦¸à§à¦Ÿà¦® à¦°à¦™" value={st.highlightBg} onChange={e => set('highlightBg', e.target.value)} className="h-7 w-9 border border-line cursor-pointer" />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <label className="block text-xs">
                <span className="text-mute">à¦²à§‡à¦–à¦¾à¦° à¦†à¦•à¦¾à¦° ({st.headlineSize}px)</span>
                <input type="range" min={34} max={76} value={st.headlineSize} onChange={e => set('headlineSize', Number(e.target.value))} className="w-full accent-red mt-1" />
              </label>
              <div className="text-xs">
                <span className="text-mute block mb-1">à¦®à§‚à¦² à¦²à§‡à¦–à¦¾à¦° à¦°à¦™</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[['#fde047', 'à¦¹à¦²à§à¦¦'], ['#ffffff', 'à¦¸à¦¾à¦¦à¦¾'], ['#fef08a', 'à¦¹à¦¾à¦²à¦•à¦¾ à¦¹à¦²à§à¦¦']].map(([c, l]) => (
                    <button key={c} type="button" onClick={() => set('headlineColor', c)} className={'px-2.5 py-1 border ' + (st.headlineColor === c ? 'border-red font-bold bg-off' : 'border-line')}>
                      {l}
                    </button>
                  ))}
                  <input type="color" aria-label="à¦•à¦¾à¦¸à§à¦Ÿà¦® à¦²à§‡à¦–à¦¾à¦° à¦°à¦™" value={st.headlineColor} onChange={e => set('headlineColor', e.target.value)} className="h-7 w-9 border border-line cursor-pointer" />
                </div>
              </div>
            </div>
            {st.template === 'quote' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="block">
                  <span className="text-xs text-mute">à¦¬à¦•à§à¦¤à¦¾ / à¦²à§‡à¦–à¦•à§‡à¦° à¦¨à¦¾à¦®</span>
                  <input className="inp mt-1 text-sm" value={st.authorName} onChange={e => set('authorName', e.target.value)} placeholder="à¦¨à¦¾à¦® à¦²à¦¿à¦–à§à¦¨" />
                </label>
                <label className="block">
                  <span className="text-xs text-mute">à¦ªà¦¦à¦¬à¦¿ / à¦ªà¦°à¦¿à¦šà¦¿à¦¤à¦¿</span>
                  <input className="inp mt-1 text-sm" value={st.authorRole} onChange={e => set('authorRole', e.target.value)} placeholder="à¦ªà¦¦à¦¬à¦¿ à¦²à¦¿à¦–à§à¦¨" />
                </label>
              </div>
            )}
            <label className="block">
              <span className="text-xs text-mute">{st.template === 'quote' ? 'à¦¬à¦¾à¦® à¦¨à¦¿à¦šà§‡à¦° à¦Ÿà§à¦¯à¦¾à¦— / à¦¹à§à¦¯à¦¾à¦¶à¦Ÿà§à¦¯à¦¾à¦—' : 'à¦¨à¦¿à¦šà§‡à¦° à¦¬à§à¦¯à¦¾à¦œ à¦Ÿà§‡à¦•à§à¦¸à¦Ÿ (à¦–à¦¾à¦²à¦¿ à¦°à¦¾à¦–à¦²à§‡ à¦²à§à¦•à¦¾à¦¨à§‹ à¦¥à¦¾à¦•à¦¬à§‡)'}</span>
              <input className="inp mt-1 text-sm" value={st.ctaText} onChange={e => set('ctaText', e.target.value)} placeholder="à¦¨à¦¿à¦‰à¦œ à¦²à¦¿à¦‚à¦• à¦•à¦®à§‡à¦¨à§à¦Ÿà§‡" />
            </label>
            <div className="border-t border-line pt-3 space-y-2">
              <label className="block">
                <span className="text-xs font-bold text-ink">à¦à¦•à¦¦à¦® à¦¨à¦¿à¦šà§‡à¦° à¦¸à¦¾à¦¦à¦¾ à¦…à¦‚à¦¶ â€” à¦²à¦¿à¦‚à¦• à¦¬à¦¾ à¦¬à¦¾à¦£à§€ (à¦–à¦¾à¦²à¦¿ à¦°à¦¾à¦–à¦²à§‡ à¦²à§à¦•à¦¾à¦¨à§‹ à¦¥à¦¾à¦•à¦¬à§‡)</span>
                <input className="inp mt-1 text-sm" value={st.bottomBarText} onChange={e => set('bottomBarText', e.target.value)} placeholder="à¦¯à§‡à¦®à¦¨: à¦•à§à¦®à¦¿à¦²à§à¦²à¦¾ à¦ªà¦²à¦¿à¦Ÿà§‡à¦•à¦¨à¦¿à¦• à¦‡à¦¨à¦¸à§à¦Ÿà¦¿à¦Ÿà¦¿à¦‰à¦Ÿ à¦¹à¦¾à¦‡-à¦Ÿà§‡à¦• à¦•à§à¦²à¦¾à¦¬ à¦…à¦¥à¦¬à¦¾ à¦à¦•à¦Ÿà¦¿ à¦¬à¦¾à¦£à§€" />
              </label>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-mute">à¦¸à¦¾à¦¦à¦¾ à¦…à¦‚à¦¶à§‡à¦° à¦²à§‡à¦–à¦¾à¦° à¦°à¦™:</span>
                {[['#0D5D20', 'à¦•à§à¦²à¦¾à¦¬ à¦¸à¦¬à§à¦œ'], ['#18181b', 'à¦•à¦¾à¦²à§‹'], ['#0f294a', 'à¦—à¦¾à§ à¦¨à§€à¦²'], ['#990f15', 'à¦—à¦¾à§ à¦²à¦¾à¦²']].map(([c, l]) => (
                  <button key={c} type="button" onClick={() => set('bottomBarColor', c)} className={'px-2 py-1 border ' + (st.bottomBarColor === c ? 'border-red font-bold bg-off' : 'border-line bg-white')}>
                    {l}
                  </button>
                ))}
                <input type="color" aria-label="à¦¸à¦¾à¦¦à¦¾ à¦…à¦‚à¦¶à§‡à¦° à¦•à¦¾à¦¸à§à¦Ÿà¦® à¦²à§‡à¦–à¦¾à¦° à¦°à¦™" value={st.bottomBarColor} onChange={e => set('bottomBarColor', e.target.value)} className="h-7 w-9 border border-line cursor-pointer" />
              </div>
            </div>
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base sm:text-lg border-b border-line pb-1.5">à§ª. à¦•à¦¾à¦°à§à¦¡à§‡à¦° à¦¥à¦¿à¦® à¦“ à¦°à¦™</h2>
            <div className="flex flex-wrap gap-2">
              {THEMES.map(t => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setSt(prev => ({ ...prev, themeColor: t.theme, accentColor: t.accent }))}
                  className={'px-3 py-1.5 text-xs border inline-flex items-center gap-1.5 ' + (st.themeColor === t.theme ? 'border-ink font-bold bg-off' : 'border-line')}
                >
                  <span className="w-3 h-3 rounded-full inline-block" style={{ background: t.theme }} />
                  {t.name}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 text-xs pt-1">
              <label className="inline-flex items-center gap-2">
                <span className="text-mute">à¦¨à¦¿à¦šà§‡à¦° à¦®à§‚à¦² à¦°à¦™:</span>
                <input type="color" value={st.themeColor} onChange={e => set('themeColor', e.target.value)} className="h-7 w-10 border border-line cursor-pointer" />
              </label>
              <label className="inline-flex items-center gap-2">
                <span className="text-mute">à¦…à§à¦¯à¦¾à¦•à§à¦¸à§‡à¦¨à§à¦Ÿ / à¦¬à¦°à§à¦¡à¦¾à¦° à¦°à¦™:</span>
                <input type="color" value={st.accentColor} onChange={e => set('accentColor', e.target.value)} className="h-7 w-10 border border-line cursor-pointer" />
              </label>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
