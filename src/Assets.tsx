import { useEffect, useRef, useState } from 'react'
import '@flaticon/flaticon-uicons/css/solid/rounded.css'
import { api, Fi, toast, useSEO } from './lib'
import { readSiteCache } from './Ads'

type AssetCategory = 'certificate' | 'testimonial' | 'notice'
type CertDesign = 'guilloche' | 'classic-border' | 'geometric' | 'side-geometric' | 'tech-circuit'
type TestiDesign = 'quote-card' | 'geometric' | 'academic-endorsement' | 'letter'
type NoticeDesign = 'club-pad' | 'geometric' | 'urgent-banner' | 'official'
type SealIcon = 'award' | 'trophy' | 'medal' | 'badge-check' | 'diploma'

type AssetState = {
  category: AssetCategory
  certDesign: CertDesign
  testiDesign: TestiDesign
  noticeDesign: NoticeDesign
  sealIcon: SealIcon
  themeColor: string
  accentColor: string
  clubName: string
  clubInstitute: string
  clubShort: string
  clubSlogan: string
  clubAddress: string
  logoUrl: string
  logo2Url: string
  watermarkUrl: string
  showWatermark: boolean
  watermarkOpacity: number
  watermarkScale: number
  photoUrl: string
  photoZoom: number
  photoX: number
  photoY: number
  sig1Url: string
  sig2Url: string
  docTitle: string
  docSubtitle: string
  introLabel: string
  recipientName: string
  courseTitle: string
  sealText: string
  description: string
  dateText: string
  issueId: string
  signer1Name: string
  signer1Role: string
  signer2Name: string
  signer2Role: string
  bottomTag: string
  bottomHandles: string
}

const ASSET_THEMES = [
  { name: 'হাই-টেক ক্লাব সবুজ', theme: '#0D5D20', accent: '#16a34a' },
  { name: 'রয়েল নীল', theme: '#1d4ed8', accent: '#3b82f6' },
  { name: 'এমারেল্ড সবুজ', theme: '#14532d', accent: '#10b981' },
  { name: 'ডিপ ব্লু', theme: '#0f294a', accent: '#2563eb' },
  { name: 'ক্লাসিক ক্রিমসন', theme: '#990f15', accent: '#dc2626' },
]

const FLATICON_GLYPHS: Record<SealIcon | 'megaphone' | 'wreath', string> = {
  'award': '\uf1df',
  'badge-check': '\uf1eb',
  'diploma': '\uf558',
  'medal': '\uf901',
  'trophy': '\ufdf1',
  'megaphone': '\uf908',
  'wreath': '\ufef8',
}

const FONT = (weight: 400 | 500 | 700, px: number) => `${weight} ${px}px "DM Sans", "Siyam Rupali", sans-serif`

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)
  return new Promise(resolve => {
    const img = new Image()
    if (/^https?:\/\//i.test(src) && !src.startsWith(location.origin)) img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result || ''))
    r.onerror = rej
    r.readAsDataURL(file)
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

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const lines: string[] = []
  for (const para of text.replace(/\r\n/g, '\n').split('\n')) {
    const words = para.trim().split(/\s+/).filter(Boolean)
    if (!words.length) {
      lines.push('')
      continue
    }
    let cur = words[0]
    for (let i = 1; i < words.length; i++) {
      const test = cur + ' ' + words[i]
      if (ctx.measureText(test).width <= maxW) cur = test
      else {
        lines.push(cur)
        cur = words[i]
      }
    }
    lines.push(cur)
  }
  return lines
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number, y: number,
  maxW: number, lineH: number,
  align: CanvasTextAlign = 'left'
) {
  if (!text.trim()) return 0
  const lines = wrapText(ctx, text, maxW)
  ctx.textAlign = align
  lines.forEach((ln, i) => {
    if (ln) ctx.fillText(ln, x, y + i * lineH)
  })
  return lines.length * lineH
}

function drawFlaticon(ctx: CanvasRenderingContext2D, name: keyof typeof FLATICON_GLYPHS, cx: number, cy: number, size: number, color: string) {
  ctx.save()
  ctx.fillStyle = color
  ctx.font = `400 ${size}px "uicons-solid-rounded"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(FLATICON_GLYPHS[name], cx, cy)
  ctx.restore()
}

function drawVectorClubEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, isWatermark = false) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color

  ctx.lineWidth = isWatermark ? r * 0.08 : r * 0.14
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2); ctx.stroke()
  ctx.lineWidth = r * 0.032
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2); ctx.stroke()

  const cs = r * 0.44
  ctx.lineWidth = r * 0.055
  roundRectPath(ctx, cx - cs / 2, cy - cs / 2, cs, cs, r * 0.06)
  ctx.stroke()
  ctx.lineWidth = r * 0.035
  ctx.strokeRect(cx - cs * 0.28, cy - cs * 0.28, cs * 0.56, cs * 0.56)

  for (let i = -1; i <= 1; i++) {
    const off = i * cs * 0.28
    const pin = r * 0.12
    ctx.beginPath()
    ctx.moveTo(cx + off, cy - cs / 2); ctx.lineTo(cx + off, cy - cs / 2 - pin)
    ctx.moveTo(cx + off, cy + cs / 2); ctx.lineTo(cx + off, cy + cs / 2 + pin)
    ctx.moveTo(cx - cs / 2, cy + off); ctx.lineTo(cx - cs / 2 - pin, cy + off)
    ctx.moveTo(cx + cs / 2, cy + off); ctx.lineTo(cx + cs / 2 + pin, cy + off)
    ctx.stroke()
  }

  if (!isWatermark) {
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = FONT(700, r * 0.13)
    ctx.fillText('CPI HIGH TECH CLUB', cx, cy + r * 0.76)
    ctx.font = FONT(700, r * 0.11)
    ctx.fillText('ESTD. 2024', cx, cy - r * 0.76)
  }
  ctx.restore()
}

function drawCenterWatermark(
  ctx: CanvasRenderingContext2D,
  wmImg: HTMLImageElement | null,
  logoImg: HTMLImageElement | null,
  cx: number, cy: number,
  maxBox: number,
  st: AssetState
) {
  if (!st.showWatermark) return
  const activeImg = wmImg && wmImg.naturalWidth > 0 ? wmImg : (logoImg && logoImg.naturalWidth > 0 ? logoImg : null)
  const target = maxBox * (st.watermarkScale / 100)
  ctx.save()
  ctx.globalAlpha = Math.max(0.01, Math.min(0.25, st.watermarkOpacity))
  if (activeImg) {
    const sc = Math.min(target / activeImg.naturalWidth, target / activeImg.naturalHeight)
    const dw = activeImg.naturalWidth * sc
    const dh = activeImg.naturalHeight * sc
    ctx.drawImage(activeImg, cx - dw / 2, cy - dh / 2, dw, dh)
  } else {
    drawVectorClubEmblem(ctx, cx, cy, target * 0.48, st.themeColor, true)
  }
  ctx.restore()
}

function drawGeometricStrip(ctx: CanvasRenderingContext2D, w: number, patY: number, patH: number, st: AssetState) {
  const tileW = w / 6
  const pal = [st.themeColor, '#16a34a', '#22c55e', '#4ade80', '#15803d', '#0D5D20']
  ctx.save()
  ctx.fillStyle = pal[2]; ctx.fillRect(0, patY, tileW, patH); ctx.fillStyle = pal[0]
  for (let s = 0; s < 5; s++) ctx.fillRect(0, patY + s * (patH / 5), tileW, patH / 10)
  ctx.fillStyle = pal[3]; ctx.fillRect(tileW, patY, tileW, patH)
  ctx.beginPath(); ctx.arc(tileW * 1.5, patY + patH / 2, patH * 0.46, 0, Math.PI * 2); ctx.fillStyle = pal[1]; ctx.fill()
  ctx.beginPath(); ctx.arc(tileW * 1.5, patY + patH / 2, patH * 0.21, 0, Math.PI * 2); ctx.fillStyle = pal[3]; ctx.fill()
  ctx.fillStyle = pal[0]; ctx.fillRect(tileW * 2, patY, tileW, patH)
  ctx.beginPath(); ctx.moveTo(tileW * 2, patY + patH); ctx.lineTo(tileW * 2, patY); ctx.lineTo(tileW * 3, patY + patH); ctx.closePath(); ctx.fillStyle = pal[2]; ctx.fill()
  ctx.fillStyle = pal[3]; ctx.fillRect(tileW * 3, patY, tileW, patH); ctx.fillStyle = pal[1]
  for (let s = 0; s < 5; s++) ctx.fillRect(tileW * 3, patY + s * (patH / 5), tileW, patH / 10)
  ctx.fillStyle = pal[4]; ctx.fillRect(tileW * 4, patY, tileW, patH)
  ctx.beginPath(); ctx.arc(tileW * 4, patY + patH / 2, patH * 0.5, -Math.PI / 2, Math.PI / 2); ctx.fillStyle = pal[2]; ctx.fill()
  ctx.fillStyle = pal[1]; ctx.fillRect(tileW * 5, patY, tileW, patH)
  ctx.beginPath(); ctx.moveTo(tileW * 5, patY); ctx.lineTo(w, patY); ctx.lineTo(w, patY + patH); ctx.closePath(); ctx.fillStyle = pal[3]; ctx.fill()
  ctx.beginPath(); ctx.arc(tileW * 5, patY + patH, patH * 0.65, -Math.PI / 2, 0); ctx.lineTo(tileW * 5, patY + patH); ctx.closePath(); ctx.fillStyle = pal[0]; ctx.fill()
  ctx.restore()
}

function drawGeometricBottomStrip(ctx: CanvasRenderingContext2D, w: number, h: number, patH: number, st: AssetState) {
  drawGeometricStrip(ctx, w, h - patH, patH, st)
}

function drawGeometricSideStrip(ctx: CanvasRenderingContext2D, h: number, patW: number, st: AssetState) {
  const tileH = h / 5
  const pal = [st.themeColor, '#16a34a', '#22c55e', '#4ade80', '#15803d', '#0D5D20']
  ctx.save()
  ctx.fillStyle = pal[2]; ctx.fillRect(0, 0, patW, tileH); ctx.fillStyle = pal[0]
  for (let s = 0; s < 5; s++) ctx.fillRect(0, s * (tileH / 5), patW, tileH / 10)
  ctx.fillStyle = pal[3]; ctx.fillRect(0, tileH, patW, tileH)
  ctx.beginPath(); ctx.arc(patW / 2, tileH * 1.5, patW * 0.44, 0, Math.PI * 2); ctx.fillStyle = pal[1]; ctx.fill()
  ctx.beginPath(); ctx.arc(patW / 2, tileH * 1.5, patW * 0.20, 0, Math.PI * 2); ctx.fillStyle = pal[3]; ctx.fill()
  ctx.fillStyle = pal[0]; ctx.fillRect(0, tileH * 2, patW, tileH)
  ctx.beginPath(); ctx.moveTo(0, tileH * 3); ctx.lineTo(0, tileH * 2); ctx.lineTo(patW, tileH * 3); ctx.closePath(); ctx.fillStyle = pal[2]; ctx.fill()
  ctx.fillStyle = pal[4]; ctx.fillRect(0, tileH * 3, patW, tileH)
  ctx.beginPath(); ctx.arc(0, tileH * 3.5, Math.min(patW, tileH) * 0.56, -Math.PI / 2, Math.PI / 2); ctx.fillStyle = pal[2]; ctx.fill()
  ctx.fillStyle = pal[1]; ctx.fillRect(0, tileH * 4, patW, tileH)
  ctx.beginPath(); ctx.moveTo(0, tileH * 4); ctx.lineTo(patW, tileH * 4); ctx.lineTo(patW, h); ctx.closePath(); ctx.fillStyle = pal[3]; ctx.fill()
  ctx.beginPath(); ctx.arc(0, h, patW * 0.72, -Math.PI / 2, 0); ctx.lineTo(0, h); ctx.closePath(); ctx.fillStyle = pal[0]; ctx.fill()
  ctx.restore()
}

function drawSignature(
  ctx: CanvasRenderingContext2D,
  sigImg: HTMLImageElement | null,
  x: number, y: number, w: number, h: number,
  name: string, role: string,
  color = '#18181b',
  align: 'left' | 'center' = 'center',
  k = 1
) {
  const hasContent = Boolean((sigImg && sigImg.naturalWidth > 0) || name.trim() || role.trim())
  if (!hasContent) return

  const cx = align === 'center' ? x + w / 2 : x
  if (sigImg && sigImg.naturalWidth > 0) {
    const sc = Math.min(w / sigImg.naturalWidth, (h * 0.72) / sigImg.naturalHeight)
    const dw = sigImg.naturalWidth * sc
    const dh = sigImg.naturalHeight * sc
    const dx = align === 'center' ? cx - dw / 2 : x
    ctx.drawImage(sigImg, dx, y + h * 0.7 - dh, dw, dh)
  }

  ctx.save()
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.6 * k
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.72); ctx.lineTo(x + w, y + h * 0.72); ctx.stroke()

  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top'
  if (name.trim()) {
    ctx.font = FONT(700, 20 * k)
    ctx.fillText(name, cx, y + h * 0.78)
  }
  if (role.trim()) {
    ctx.fillStyle = '#64748b'; ctx.font = FONT(400, 15 * k)
    drawWrappedText(ctx, role, cx, y + h * 0.78 + (name.trim() ? 27 * k : 4 * k), w + 40 * k, 20 * k, align)
  }
  ctx.restore()
}

function drawQrMatrix(ctx: CanvasRenderingContext2D, seedText: string, x: number, y: number, size: number, fg: string) {
  const cells = 21
  const cell = size / cells
  let h = 2166136261
  for (let i = 0; i < seedText.length; i++) { h ^= seedText.charCodeAt(i); h = Math.imul(h, 16777619) }
  const finder = (fx: number, fy: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
          ctx.fillRect(x + (fx + c) * cell, y + (fy + r) * cell, cell, cell)
        }
      }
    }
  }
  ctx.save()
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4, y - 4, size + 8, size + 8)
  ctx.fillStyle = fg
  finder(0, 0); finder(cells - 7, 0); finder(0, cells - 7)
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      if ((r < 8 && c < 8) || (r < 8 && c >= cells - 8) || (r >= cells - 8 && c < 8)) continue
      h ^= (r * 31 + c * 17); h = Math.imul(h, 16777619)
      if ((h >>> 0) % 10 < 5) ctx.fillRect(x + c * cell, y + r * cell, cell, cell)
    }
  }
  ctx.restore()
}

function drawScallopSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, label: string, color: string, ribbon: boolean, k: number) {
  ctx.save()
  if (ribbon) {
    ctx.shadowColor = 'rgba(0,0,0,0.14)'; ctx.shadowBlur = 10 * k; ctx.shadowOffsetY = 4 * k
    ctx.fillStyle = color; ctx.globalAlpha = 0.88
    ctx.beginPath()
    ctx.moveTo(cx - r * 0.56, cy + r * 0.48)
    ctx.lineTo(cx - r * 0.78, cy + r * 1.56)
    ctx.lineTo(cx - r * 0.42, cy + r * 1.32)
    ctx.lineTo(cx - r * 0.08, cy + r * 1.56)
    ctx.lineTo(cx - r * 0.04, cy + r * 0.56)
    ctx.closePath(); ctx.fill()

    ctx.globalAlpha = 0.72
    ctx.beginPath()
    ctx.moveTo(cx + r * 0.56, cy + r * 0.48)
    ctx.lineTo(cx + r * 0.78, cy + r * 1.56)
    ctx.lineTo(cx + r * 0.42, cy + r * 1.32)
    ctx.lineTo(cx + r * 0.08, cy + r * 1.56)
    ctx.lineTo(cx + r * 0.04, cy + r * 0.56)
    ctx.closePath(); ctx.fill()
    ctx.globalAlpha = 1; ctx.shadowColor = 'transparent'
  }

  const pts = 28
  ctx.beginPath()
  for (let i = 0; i <= pts * 2; i++) {
    const ang = (i * Math.PI) / pts
    const rad = i % 2 === 0 ? r : r * 0.91
    const px = cx + Math.cos(ang) * rad
    const py = cy + Math.sin(ang) * rad
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = color; ctx.fill()

  ctx.beginPath(); ctx.arc(cx, cy, r * 0.80, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill()
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2); ctx.strokeStyle = color; ctx.lineWidth = 3.2 * k; ctx.stroke()
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.63, 0, Math.PI * 2); ctx.strokeStyle = color; ctx.globalAlpha = 0.35; ctx.lineWidth = 1.4 * k; ctx.stroke()
  ctx.globalAlpha = 1

  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = FONT(700, 17 * k)
  ctx.fillText('★  ★  ★', cx, cy - r * 0.41)
  ctx.fillText('★  ★  ★', cx, cy + r * 0.43)

  const cleanLabel = (label || 'BEST AWARD').trim().toUpperCase()
  const words = cleanLabel.split(/\s+/)
  if (words.length >= 2) {
    const mid = Math.ceil(words.length / 2)
    ctx.font = FONT(700, 27 * k)
    ctx.fillText(words.slice(0, mid).join(' '), cx, cy - 13 * k)
    ctx.font = FONT(500, 20 * k)
    ctx.fillText(words.slice(mid).join(' '), cx, cy + 16 * k)
  } else {
    ctx.font = FONT(700, 25 * k)
    ctx.fillText(cleanLabel, cx, cy + 1 * k)
  }
  ctx.restore()
}

function drawTopClubBranding(
  ctx: CanvasRenderingContext2D,
  st: AssetState,
  logoImg: HTMLImageElement | null,
  x: number, y: number, logoBox: number, k: number,
  showDotsFallback = false
) {
  let lx = x
  if (logoImg && logoImg.naturalWidth > 0) {
    const sc = Math.min(logoBox / logoImg.naturalWidth, logoBox / logoImg.naturalHeight)
    const dw = logoImg.naturalWidth * sc, dh = logoImg.naturalHeight * sc
    ctx.drawImage(logoImg, lx, y + (logoBox - dh) / 2, dw, dh)
    lx += dw + 22 * k
  } else if (showDotsFallback) {
    const dots = [st.accentColor, '#4ade80', st.themeColor]
    dots.forEach((dc, idx) => { ctx.beginPath(); ctx.arc(lx + (12 + idx * 26) * k, y + logoBox * 0.34, 9 * k, 0, Math.PI * 2); ctx.fillStyle = dc; ctx.fill() })
    ctx.fillStyle = '#0f172a'; ctx.fillRect(lx, y + logoBox * 0.52, 118 * k, 10 * k)
    lx += 138 * k
  } else {
    drawVectorClubEmblem(ctx, lx + logoBox / 2, y + logoBox / 2, logoBox * 0.46, st.themeColor)
    lx += logoBox + 22 * k
  }

  ctx.save()
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'
  ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 29 * k)
  ctx.fillText(st.clubName, lx, y + logoBox * 0.18)
  ctx.fillStyle = '#52525b'; ctx.font = FONT(400, 18 * k)
  ctx.fillText(st.clubSlogan, lx, y + logoBox * 0.58)
  ctx.restore()
}

function drawOfficialPadHeader(
  ctx: CanvasRenderingContext2D,
  st: AssetState,
  logoImg: HTMLImageElement | null,
  logo2Img: HTMLImageElement | null,
  w: number,
  k: number
) {
  const padX = 72 * k
  const topY = 52 * k
  const logoSize = 132 * k

  if (logoImg && logoImg.naturalWidth > 0) {
    const sc = Math.min(logoSize / logoImg.naturalWidth, logoSize / logoImg.naturalHeight)
    const dw = logoImg.naturalWidth * sc, dh = logoImg.naturalHeight * sc
    ctx.drawImage(logoImg, padX + (logoSize - dw) / 2, topY + (logoSize - dh) / 2, dw, dh)
  } else {
    drawVectorClubEmblem(ctx, padX + logoSize / 2, topY + logoSize / 2, logoSize * 0.48, st.themeColor)
  }

  if (logo2Img && logo2Img.naturalWidth > 0) {
    const sc = Math.min(logoSize / logo2Img.naturalWidth, logoSize / logo2Img.naturalHeight)
    const dw = logo2Img.naturalWidth * sc, dh = logo2Img.naturalHeight * sc
    ctx.drawImage(logo2Img, w - padX - logoSize + (logoSize - dw) / 2, topY + (logoSize - dh) / 2, dw, dh)
  } else if (logoImg && logoImg.naturalWidth > 0) {
    drawVectorClubEmblem(ctx, w - padX - logoSize / 2, topY + logoSize / 2, logoSize * 0.45, st.themeColor)
  }

  ctx.save()
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'
  ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 34 * k)
  ctx.fillText(st.clubInstitute, w / 2, topY + 6 * k)

  const shortTxt = st.clubShort || 'হাই টেক ক্লাব'
  ctx.font = FONT(700, 28 * k)
  const sw = ctx.measureText(shortTxt).width
  const lineY = topY + 64 * k
  ctx.fillText(shortTxt, w / 2, topY + 49 * k)
  ctx.strokeStyle = st.themeColor; ctx.lineWidth = 4 * k
  ctx.beginPath()
  ctx.moveTo(w / 2 - sw / 2 - 96 * k, lineY); ctx.lineTo(w / 2 - sw / 2 - 14 * k, lineY)
  ctx.moveTo(w / 2 + sw / 2 + 14 * k, lineY); ctx.lineTo(w / 2 + sw / 2 + 96 * k, lineY)
  ctx.stroke()

  ctx.fillStyle = '#18181b'; ctx.font = FONT(400, 20 * k); ctx.fillText(st.clubSlogan, w / 2, topY + 90 * k)
  ctx.font = FONT(400, 19 * k); ctx.fillText(st.clubAddress, w / 2, topY + 118 * k)

  ctx.textAlign = 'left'; ctx.fillStyle = '#18181b'; ctx.font = FONT(700, 19 * k)
  ctx.fillText(`তারিখঃ ${st.dateText}`, padX, topY + 166 * k)
  if (st.issueId.trim()) {
    ctx.textAlign = 'right'; ctx.fillText(`স্মারক নংঃ ${st.issueId}`, w - padX, topY + 166 * k)
  }

  const barY = topY + 202 * k
  ctx.fillStyle = st.themeColor; ctx.fillRect(36 * k, barY, w - 72 * k, 5 * k)
  ctx.fillStyle = '#7f1d1d'; ctx.fillRect(36 * k, barY + 8 * k, w - 72 * k, 3 * k)
  ctx.restore()

  return barY + 28 * k
}

function getCanvasDimensions(st: AssetState, hiRes: boolean): { w: number; h: number } {
  if (st.category === 'certificate') {
    return hiRes ? { w: 3508, h: 2480 } : { w: 1754, h: 1240 }
  }
  if (st.category === 'testimonial') {
    if (st.testiDesign === 'quote-card') return hiRes ? { w: 3240, h: 3240 } : { w: 1080, h: 1080 }
    return hiRes ? { w: 2480, h: 3508 } : { w: 1240, h: 1754 }
  }
  return hiRes ? { w: 2480, h: 3508 } : { w: 1240, h: 1754 }
}

function renderAsset(
  canvas: HTMLCanvasElement,
  st: AssetState,
  logoImg: HTMLImageElement | null,
  logo2Img: HTMLImageElement | null,
  wmImg: HTMLImageElement | null,
  photoImg: HTMLImageElement | null,
  sig1Img: HTMLImageElement | null,
  sig2Img: HTMLImageElement | null,
  hiRes = false
) {
  const { w, h } = getCanvasDimensions(st, hiRes)
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // ==================== CERTIFICATES ====================
  if (st.category === 'certificate') {
    if (st.certDesign === 'guilloche') {
      const k = w / 1754
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)

      ctx.save()
      ctx.strokeStyle = st.themeColor; ctx.globalAlpha = 0.13; ctx.lineWidth = 1.1 * k
      for (let i = 0; i < 36; i++) {
        ctx.beginPath()
        for (let x = 0; x <= w; x += 28 * k) {
          const y = h * 0.55 + Math.sin(x * 0.0038 + i * 0.14) * (160 + i * 7) * k + Math.cos(x * 0.002 + i * 0.2) * 140 * k
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.restore()

      drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.58, Math.min(w, h), st)

      // Top larger logo + 2-line Club Name & smaller Slogan ABOVE the green banner
      drawTopClubBranding(ctx, st, logoImg, 140 * k, 24 * k, 118 * k, k)

      // Banner
      ctx.fillStyle = st.themeColor; ctx.fillRect(0, 162 * k, w, 175 * k)

      ctx.save()
      ctx.fillStyle = '#ffffff'; ctx.font = FONT(700, 62 * k)
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
      ctx.fillText(st.docTitle || 'সনদপত্র', 140 * k, 252 * k)
      drawScallopSeal(ctx, w - 275 * k, 250 * k, 128 * k, st.sealText || 'BEST AWARD', st.themeColor, true, k)

      ctx.textBaseline = 'top'
      ctx.fillStyle = '#3f3f46'; ctx.font = FONT(500, 23 * k)
      ctx.fillText(st.introLabel || 'THIS CERTIFICATE IS PRESENTED TO', 140 * k, 405 * k)
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 90 * k)
      ctx.fillText(st.recipientName, 138 * k, 468 * k)
      ctx.fillStyle = '#18181b'; ctx.font = FONT(700, 34 * k)
      ctx.fillText(st.courseTitle, 140 * k, 625 * k)
      ctx.fillStyle = '#3f3f46'; ctx.font = FONT(400, 24 * k)
      drawWrappedText(ctx, st.description, 140 * k, 694 * k, w - 580 * k, 38 * k, 'left')

      drawSignature(ctx, sig1Img, 140 * k, h - 275 * k, 310 * k, 165 * k, st.signer1Name, st.signer1Role, '#18181b', 'center', k)
      drawSignature(ctx, sig2Img, 530 * k, h - 275 * k, 310 * k, 165 * k, st.signer2Name, st.signer2Role, '#18181b', 'center', k)

      ctx.save()
      ctx.translate(w - 270 * k, h - 320 * k); ctx.rotate(Math.PI / 2)
      ctx.fillStyle = '#3f3f46'; ctx.font = FONT(700, 19 * k)
      ctx.fillText(`DATE: ${st.dateText}`, -220 * k, 0)
      if (st.issueId.trim()) ctx.fillText(`ID: ${st.issueId}`, -220 * k, 42 * k)
      ctx.restore()
      drawQrMatrix(ctx, `${st.clubName}|${st.issueId}|${st.recipientName}`, w - 305 * k, h - 275 * k, 155 * k, st.themeColor)
      ctx.restore()
      return
    }

    if (st.certDesign === 'classic-border') {
      const k = w / 1754
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)

      ctx.save()
      ctx.strokeStyle = st.themeColor; ctx.lineWidth = 18 * k; ctx.strokeRect(44 * k, 44 * k, w - 88 * k, h - 88 * k)
      ctx.strokeStyle = st.accentColor; ctx.lineWidth = 4 * k; ctx.strokeRect(68 * k, 68 * k, w - 136 * k, h - 136 * k)
      ctx.strokeStyle = st.themeColor; ctx.lineWidth = 2 * k; ctx.strokeRect(82 * k, 82 * k, w - 164 * k, h - 164 * k)
      const cSize = 68 * k
      ctx.fillStyle = st.accentColor
      ;[[68 * k, 68 * k, 1, 1], [w - 68 * k, 68 * k, -1, 1], [68 * k, h - 68 * k, 1, -1], [w - 68 * k, h - 68 * k, -1, -1]].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * cSize, cy); ctx.lineTo(cx, cy + dy * cSize); ctx.closePath(); ctx.fill()
      })
      ctx.restore()

      drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h / 2, Math.min(w, h), st)

      ctx.save()
      if (logoImg && logoImg.naturalWidth > 0) {
        const sc = Math.min(126 * k / logoImg.naturalWidth, 126 * k / logoImg.naturalHeight)
        const dw = logoImg.naturalWidth * sc
        ctx.drawImage(logoImg, w / 2 - dw / 2, 102 * k, dw, logoImg.naturalHeight * sc)
      } else {
        drawVectorClubEmblem(ctx, w / 2, 165 * k, 62 * k, st.themeColor)
      }

      ctx.textAlign = 'center'; ctx.textBaseline = 'top'
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 32 * k); ctx.fillText(st.clubName, w / 2, 240 * k)
      ctx.fillStyle = '#52525b'; ctx.font = FONT(400, 19 * k); ctx.fillText(`${st.clubSlogan}  •  ${st.clubAddress}`, w / 2, 282 * k)

      roundRectPath(ctx, w / 2 - 320 * k, 332 * k, 640 * k, 68 * k, 34 * k)
      ctx.fillStyle = st.themeColor; ctx.fill(); ctx.strokeStyle = st.accentColor; ctx.lineWidth = 3 * k; ctx.stroke()
      ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.font = FONT(700, 34 * k)
      ctx.fillText(st.docTitle || 'সনদপত্র', w / 2, 367 * k)

      ctx.textBaseline = 'top'
      ctx.fillStyle = '#52525b'; ctx.font = FONT(500, 22 * k); ctx.fillText(st.introLabel || 'THIS CERTIFICATE IS PRESENTED TO', w / 2, 434 * k)
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 80 * k); ctx.fillText(st.recipientName, w / 2, 486 * k)

      ctx.strokeStyle = st.accentColor; ctx.lineWidth = 3 * k
      ctx.beginPath(); ctx.moveTo(w / 2 - 320 * k, 588 * k); ctx.lineTo(w / 2 + 320 * k, 588 * k); ctx.stroke()

      ctx.fillStyle = '#18181b'; ctx.font = FONT(700, 30 * k); ctx.fillText(st.courseTitle, w / 2, 614 * k)
      ctx.fillStyle = '#3f3f46'; ctx.font = FONT(400, 24 * k)
      drawWrappedText(ctx, st.description, w / 2, 672 * k, w - 420 * k, 38 * k, 'center')

      drawSignature(ctx, sig1Img, 210 * k, h - 295 * k, 310 * k, 155 * k, st.signer1Name, st.signer1Role, '#18181b', 'center', k)
      drawScallopSeal(ctx, w / 2, h - 220 * k, 102 * k, st.sealText || 'BEST AWARD', st.themeColor, false, k)
      drawSignature(ctx, sig2Img, w - 520 * k, h - 295 * k, 310 * k, 155 * k, st.signer2Name, st.signer2Role, '#18181b', 'center', k)

      ctx.fillStyle = '#64748b'; ctx.font = FONT(500, 17 * k); ctx.textAlign = 'center'
      ctx.fillText(st.issueId.trim() ? `তারিখ: ${st.dateText}   |   সনদ নং: ${st.issueId}` : `তারিখ: ${st.dateText}`, w / 2, h - 108 * k)
      ctx.restore()
      return
    }

    if (st.certDesign === 'geometric') {
      const k = w / 1754
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
      drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.46, Math.min(w, h), st)

      drawTopClubBranding(ctx, st, logoImg, 130 * k, 72 * k, 118 * k, k, true)

      ctx.save()
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 92 * k); ctx.fillText(st.docTitle || 'সনদপত্র', 130 * k, 232 * k)
      ctx.fillStyle = '#0f172a'; ctx.font = FONT(700, 24 * k); ctx.fillText(st.docSubtitle || 'OF ACHIEVEMENT', 134 * k, 346 * k)
      ctx.fillStyle = '#64748b'; ctx.font = FONT(500, 21 * k); ctx.fillText(st.introLabel || 'THIS CERTIFICATE IS PRESENTED TO', 134 * k, 392 * k)

      drawScallopSeal(ctx, w - 290 * k, 290 * k, 126 * k, st.sealText || 'BEST AWARD', st.themeColor, true, k)

      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 76 * k); ctx.fillText(st.recipientName, 130 * k, 490 * k)
      ctx.fillStyle = '#0f172a'; ctx.font = FONT(700, 30 * k); ctx.fillText(st.courseTitle, 132 * k, 610 * k)
      ctx.fillStyle = '#475569'; ctx.font = FONT(400, 23 * k)
      drawWrappedText(ctx, st.description, 132 * k, 668 * k, w - 340 * k, 38 * k, 'left')

      const footY = h - 290 * k
      ctx.fillStyle = '#0f172a'; ctx.font = FONT(700, 21 * k); ctx.fillText(st.dateText, 132 * k, footY + 78 * k)
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.6 * k
      ctx.beginPath(); ctx.moveTo(132 * k, footY + 112 * k); ctx.lineTo(360 * k, footY + 112 * k); ctx.stroke()
      ctx.fillStyle = '#64748b'; ctx.font = FONT(500, 16 * k); ctx.fillText('DATE', 132 * k, footY + 122 * k)

      drawSignature(ctx, sig1Img, w - 450 * k, footY, 290 * k, 145 * k, st.signer1Name, st.signer1Role, '#0f172a', 'center', k)
      ctx.restore()
      drawGeometricBottomStrip(ctx, w, h, 112 * k, st)
      return
    }

    if (st.certDesign === 'side-geometric') {
      const k = w / 1754
      const patW = 200 * k
      const sx = patW + 95 * k
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
      drawGeometricSideStrip(ctx, h, patW, st)
      drawCenterWatermark(ctx, wmImg, logoImg, patW + (w - patW) / 2, h / 2, Math.min(w - patW, h), st)

      drawTopClubBranding(ctx, st, logoImg, sx, 72 * k, 118 * k, k, true)

      ctx.save()
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 94 * k); ctx.fillText(st.docTitle || 'সনদপত্র', sx, 234 * k)
      ctx.fillStyle = '#0f172a'; ctx.font = FONT(700, 24 * k); ctx.fillText(st.docSubtitle || 'OF ACHIEVEMENT', sx + 4 * k, 350 * k)
      ctx.fillStyle = '#64748b'; ctx.font = FONT(500, 21 * k); ctx.fillText(st.introLabel || 'THIS CERTIFICATE IS PRESENTED TO', sx + 4 * k, 396 * k)

      drawScallopSeal(ctx, w - 250 * k, 295 * k, 126 * k, st.sealText || 'BEST AWARD', st.themeColor, true, k)

      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 76 * k); ctx.fillText(st.recipientName, sx, 496 * k)
      ctx.fillStyle = '#0f172a'; ctx.font = FONT(700, 30 * k); ctx.fillText(st.courseTitle, sx + 2 * k, 616 * k)
      ctx.fillStyle = '#475569'; ctx.font = FONT(400, 23 * k)
      drawWrappedText(ctx, st.description, sx + 2 * k, 676 * k, w - sx - 160 * k, 38 * k, 'left')

      ctx.fillStyle = '#0f172a'; ctx.font = FONT(700, 22 * k); ctx.fillText(st.dateText, sx + 2 * k, h - 205 * k)
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.6 * k
      ctx.beginPath(); ctx.moveTo(sx + 2 * k, h - 168 * k); ctx.lineTo(sx + 240 * k, h - 168 * k); ctx.stroke()
      ctx.fillStyle = '#64748b'; ctx.font = FONT(500, 16 * k); ctx.fillText('DATE', sx + 2 * k, h - 156 * k)
      if (st.issueId.trim()) ctx.fillText(`ID: ${st.issueId}`, sx + 2 * k, h - 130 * k)

      drawSignature(ctx, sig1Img, w - 450 * k, h - 290 * k, 290 * k, 150 * k, st.signer1Name, st.signer1Role, '#0f172a', 'center', k)
      ctx.restore()
      return
    }

    // High-Tech Circuit Certificate (NO yellow default border!)
    const k = w / 1754
    ctx.fillStyle = st.themeColor; ctx.fillRect(0, 0, w, h)

    ctx.save()
    ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.14; ctx.lineWidth = 3 * k
    for (let i = 0; i < 6; i++) {
      const y = (90 + i * 48) * k
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo((180 + i * 40) * k, y); ctx.lineTo((230 + i * 40) * k, y + 40 * k); ctx.stroke()
      ctx.beginPath(); ctx.arc((230 + i * 40) * k, y + 40 * k, 7 * k, 0, Math.PI * 2); ctx.fill()

      const ry = h - (90 + i * 48) * k
      ctx.beginPath(); ctx.moveTo(w, ry); ctx.lineTo(w - (180 + i * 40) * k, ry); ctx.lineTo(w - (230 + i * 40) * k, ry - 40 * k); ctx.stroke()
      ctx.beginPath(); ctx.arc(w - (230 + i * 40) * k, ry - 40 * k, 7 * k, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()

    // Crisp white inner sheet with green/slate border (NOT yellow!)
    roundRectPath(ctx, 72 * k, 72 * k, w - 144 * k, h - 144 * k, 24 * k)
    ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.strokeStyle = '#bbf7d0'; ctx.lineWidth = 4 * k; ctx.stroke()

    drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h / 2, Math.min(w, h), st)
    drawTopClubBranding(ctx, st, logoImg, 136 * k, 114 * k, 124 * k, k)
    drawScallopSeal(ctx, w - 265 * k, 245 * k, 118 * k, st.sealText || 'BEST AWARD', st.themeColor, true, k)

    ctx.save()
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    ctx.fillStyle = '#0f172a'; ctx.font = FONT(700, 74 * k); ctx.fillText(st.docTitle || 'সনদপত্র', 136 * k, 272 * k)
    ctx.fillStyle = st.themeColor; ctx.fillRect(136 * k, 368 * k, 180 * k, 6 * k)
    ctx.fillStyle = '#64748b'; ctx.font = FONT(500, 22 * k); ctx.fillText(st.introLabel || 'THIS CERTIFICATE IS PRESENTED TO', 136 * k, 400 * k)

    ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 86 * k); ctx.fillText(st.recipientName, 136 * k, 452 * k)
    ctx.fillStyle = '#18181b'; ctx.font = FONT(700, 32 * k); ctx.fillText(st.courseTitle, 136 * k, 594 * k)
    ctx.fillStyle = '#334155'; ctx.font = FONT(400, 23 * k)
    drawWrappedText(ctx, st.description, 136 * k, 654 * k, w - 500 * k, 38 * k, 'left')

    drawSignature(ctx, sig1Img, 136 * k, h - 305 * k, 290 * k, 155 * k, st.signer1Name, st.signer1Role, '#18181b', 'center', k)
    drawSignature(ctx, sig2Img, 486 * k, h - 305 * k, 290 * k, 155 * k, st.signer2Name, st.signer2Role, '#18181b', 'center', k)

    drawQrMatrix(ctx, `${st.clubName}|${st.issueId}|${st.recipientName}`, w - 315 * k, h - 320 * k, 155 * k, st.themeColor)
    ctx.fillStyle = '#475569'; ctx.textAlign = 'right'; ctx.font = FONT(500, 17 * k)
    ctx.fillText(st.issueId.trim() ? `তারিখ: ${st.dateText}  •  ID: ${st.issueId}` : `তারিখ: ${st.dateText}`, w - 136 * k, h - 145 * k)
    ctx.restore()
    return
  }

  // ==================== TESTIMONIALS ====================
  if (st.category === 'testimonial') {
    if (st.testiDesign === 'quote-card') {
      const k = w / 1080
      ctx.fillStyle = st.themeColor; ctx.fillRect(0, 0, w, h)

      ctx.save()
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.05
      ctx.beginPath(); ctx.arc(w * 0.9, h * 0.14, 320 * k, 0, Math.PI * 2); ctx.fill()
      ctx.restore()

      ctx.save()
      roundRectPath(ctx, 76 * k, 46 * k, 510 * k, 84 * k, 14 * k)
      ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.fill()
      let tx = 94 * k
      if (logoImg && logoImg.naturalWidth > 0) {
        const sc = Math.min(64 * k / logoImg.naturalWidth, 64 * k / logoImg.naturalHeight)
        ctx.drawImage(logoImg, tx, 88 * k - (logoImg.naturalHeight * sc) / 2, logoImg.naturalWidth * sc, logoImg.naturalHeight * sc)
        tx += logoImg.naturalWidth * sc + 14 * k
      }
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 19 * k); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
      ctx.fillText(st.clubName, tx, 78 * k)
      ctx.fillStyle = '#64748b'; ctx.font = FONT(400, 13 * k)
      ctx.fillText(st.clubSlogan, tx, 102 * k)
      ctx.restore()

      const cx = 76 * k, cy = 160 * k, cw = 590 * k, ch = 740 * k
      ctx.save()
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + cw - 220 * k, cy); ctx.quadraticCurveTo(cx + cw, cy, cx + cw, cy + 220 * k); ctx.lineTo(cx + cw, cy + ch); ctx.lineTo(cx, cy + ch); ctx.closePath()
      ctx.fillStyle = '#ffffff'; ctx.fill()
      ctx.restore()

      drawCenterWatermark(ctx, wmImg, logoImg, cx + cw / 2, cy + ch / 2, cw, st)

      ctx.save()
      ctx.fillStyle = '#d97706'; ctx.font = `700 ${110 * k}px Georgia, serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillText('“', cx + 46 * k, cy + 52 * k)
      ctx.fillStyle = '#1f2937'; ctx.font = FONT(400, 28 * k)
      drawWrappedText(ctx, st.description, cx + 52 * k, cy + 150 * k, cw - 125 * k, 44 * k, 'left')

      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 32 * k); ctx.fillText(st.recipientName, cx + 52 * k, cy + ch - 160 * k)
      ctx.fillStyle = '#52525b'; ctx.font = FONT(400, 21 * k)
      drawWrappedText(ctx, st.courseTitle, cx + 52 * k, cy + ch - 114 * k, cw - 120 * k, 28 * k, 'left')
      ctx.restore()

      const hx = 785 * k, hy = 585 * k
      ctx.save(); ctx.beginPath(); ctx.arc(hx, 640 * k, 232 * k, 0, Math.PI * 2); ctx.fillStyle = '#d97706'; ctx.fill(); ctx.restore()

      ctx.save()
      ctx.beginPath(); ctx.arc(hx, hy, 222 * k, 0, Math.PI * 2); ctx.clip()
      if (photoImg && photoImg.naturalWidth > 0) {
        const fw = 450 * k, fh = 450 * k, fx = hx - fw / 2, fy = hy - fh / 2
        const sc = Math.max(fw / photoImg.naturalWidth, fh / photoImg.naturalHeight) * Math.max(1, st.photoZoom)
        const dw = photoImg.naturalWidth * sc, dh = photoImg.naturalHeight * sc
        ctx.drawImage(photoImg, fx + (fw - dw) * (st.photoX / 100), fy + (fh - dh) * (st.photoY / 100), dw, dh)
      } else {
        ctx.fillStyle = '#e5e7eb'; ctx.fillRect(hx - 230 * k, hy - 230 * k, 460 * k, 460 * k)
        ctx.fillStyle = '#6b7280'; ctx.font = FONT(700, 24 * k); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText('বক্তার ছবি', hx, hy)
      }
      ctx.restore()
      ctx.save(); ctx.beginPath(); ctx.arc(hx, hy, 222 * k, 0, Math.PI * 2); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * k; ctx.stroke(); ctx.restore()

      const barY = 934 * k, barH = 66 * k, barW = w - 152 * k, lw = 350 * k
      ctx.save()
      roundRectPath(ctx, 76 * k, barY, barW, barH, 33 * k); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip()
      ctx.fillStyle = '#d97706'; ctx.fillRect(76 * k, barY, lw, barH)
      ctx.fillStyle = '#ffffff'; ctx.font = FONT(700, 22 * k); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(st.bottomTag || '#CPIHighTechClub', 76 * k + lw / 2, barY + barH / 2 + 1 * k)
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 20 * k)
      ctx.fillText(st.bottomHandles || st.clubSlogan, 76 * k + lw + (barW - lw) / 2, barY + barH / 2 + 1 * k)
      ctx.restore()
      return
    }

    if (st.testiDesign === 'geometric') {
      const k = w / 1240
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
      drawGeometricStrip(ctx, w, 0, 72 * k, st)
      drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.52, Math.min(w, h), st)
      drawTopClubBranding(ctx, st, logoImg, 118 * k, 110 * k, 122 * k, k, true)

      ctx.save()
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 44 * k)
      ctx.fillText((st.docTitle || 'TESTIMONIAL').toUpperCase(), 118 * k, 286 * k)
      ctx.fillStyle = st.themeColor; ctx.fillRect(118 * k, 350 * k, 120 * k, 5 * k)

      ctx.fillStyle = '#0f172a'; ctx.font = FONT(700, 38 * k); ctx.fillText(st.recipientName, 118 * k, 390 * k)
      ctx.fillStyle = '#475569'; ctx.font = FONT(500, 22 * k); ctx.fillText(st.courseTitle, 118 * k, 442 * k)

      ctx.fillStyle = '#1e293b'; ctx.font = FONT(400, 26 * k)
      drawWrappedText(ctx, st.description, 118 * k, 512 * k, w - 236 * k, 46 * k, 'left')

      const footY = h - 245 * k
      ctx.fillStyle = '#334155'; ctx.font = FONT(700, 21 * k); ctx.fillText(st.dateText, 118 * k, footY + 75 * k)
      drawSignature(ctx, sig1Img, w - 418 * k, footY - 30 * k, 290 * k, 150 * k, st.signer1Name, st.signer1Role, '#0f172a', 'left', k)
      ctx.restore()
      drawGeometricStrip(ctx, w, h - 76 * k, 76 * k, st)
      return
    }

    if (st.testiDesign === 'academic-endorsement') {
      const k = w / 1240
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
      const bodyStart = drawOfficialPadHeader(ctx, st, logoImg, logo2Img, w, k)
      drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.56, Math.min(w, h), st)

      ctx.save()
      ctx.textAlign = 'center'; ctx.textBaseline = 'top'
      ctx.fillStyle = '#111827'; ctx.font = FONT(700, 34 * k)
      const ttl = st.docTitle || 'প্রত্যয়নপত্র / TESTIMONIAL'
      ctx.fillText(ttl, w / 2, bodyStart + 28 * k)
      const tw = ctx.measureText(ttl).width
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.5 * k
      ctx.beginPath(); ctx.moveTo(w / 2 - tw / 2, bodyStart + 72 * k); ctx.lineTo(w / 2 + tw / 2, bodyStart + 72 * k); ctx.stroke()

      ctx.textAlign = 'left'
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 36 * k); ctx.fillText(st.recipientName, 100 * k, bodyStart + 125 * k)
      ctx.fillStyle = '#334155'; ctx.font = FONT(700, 23 * k); ctx.fillText(st.courseTitle, 100 * k, bodyStart + 178 * k)
      ctx.fillStyle = '#1f2937'; ctx.font = FONT(400, 26 * k)
      drawWrappedText(ctx, st.description, 100 * k, bodyStart + 245 * k, w - 200 * k, 46 * k, 'left')

      drawScallopSeal(ctx, 230 * k, h - 255 * k, 96 * k, st.sealText || 'VERIFIED', st.themeColor, false, k)
      drawSignature(ctx, sig1Img, w - 410 * k, h - 320 * k, 300 * k, 155 * k, st.signer1Name, st.signer1Role, '#18181b', 'center', k)
      ctx.fillStyle = st.themeColor; ctx.fillRect(0, h - 42 * k, w, 42 * k)
      ctx.restore()
      return
    }

    // Formal Letter Testimonial
    const k = w / 1240
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = st.themeColor; ctx.fillRect(0, 0, w, 24 * k); ctx.fillRect(0, h - 24 * k, w, 24 * k)
    drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.56, Math.min(w, h), st)
    drawTopClubBranding(ctx, st, logoImg, 100 * k, 64 * k, 126 * k, k)

    ctx.save()
    ctx.fillStyle = st.themeColor; ctx.fillRect(100 * k, 212 * k, w - 200 * k, 4 * k)

    roundRectPath(ctx, w / 2 - 220 * k, 252 * k, 440 * k, 58 * k, 29 * k)
    ctx.fillStyle = st.themeColor; ctx.fill()
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = FONT(700, 26 * k)
    ctx.fillText(st.docTitle || 'প্রশংসাপত্র / TESTIMONIAL', w / 2, 282 * k)

    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#52525b'; ctx.font = FONT(500, 20 * k)
    if (st.issueId.trim()) ctx.fillText(`স্মারক: ${st.issueId}`, 100 * k, 350 * k)
    ctx.textAlign = 'right'; ctx.fillText(`তারিখ: ${st.dateText}`, w - 100 * k, 350 * k)

    ctx.textAlign = 'left'; ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 42 * k); ctx.fillText(st.recipientName, 100 * k, 430 * k)
    ctx.fillStyle = '#18181b'; ctx.font = FONT(700, 24 * k); ctx.fillText(st.courseTitle, 100 * k, 488 * k)
    ctx.fillStyle = '#27272a'; ctx.font = FONT(400, 25 * k)
    drawWrappedText(ctx, st.description, 100 * k, 565 * k, w - 200 * k, 44 * k, 'left')

    drawScallopSeal(ctx, 235 * k, h - 250 * k, 104 * k, st.sealText || 'VERIFIED', st.themeColor, false, k)
    drawSignature(ctx, sig1Img, w - 410 * k, h - 320 * k, 300 * k, 160 * k, st.signer1Name, st.signer1Role, '#18181b', 'center', k)
    ctx.restore()
    return
  }

  // ==================== NOTICE PAGES ====================
  const k = w / 1240
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)

  if (st.noticeDesign === 'club-pad') {
    const bodyStart = drawOfficialPadHeader(ctx, st, logoImg, logo2Img, w, k)
    drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.56, Math.min(w, h), st)

    ctx.save()
    const heading = st.docTitle || 'নোটিশ'
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'
    ctx.fillStyle = '#111827'; ctx.font = FONT(700, 36 * k); ctx.fillText(heading, w / 2, bodyStart + 36 * k)
    const hw = ctx.measureText(heading).width
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.6 * k
    ctx.beginPath(); ctx.moveTo(w / 2 - hw / 2 - 4 * k, bodyStart + 82 * k); ctx.lineTo(w / 2 + hw / 2 + 4 * k, bodyStart + 82 * k); ctx.stroke()

    let textTop = bodyStart + 125 * k
    if (st.courseTitle.trim()) {
      ctx.textAlign = 'left'; ctx.fillStyle = '#111827'; ctx.font = FONT(700, 25 * k)
      textTop += drawWrappedText(ctx, `বিষয়ঃ ${st.courseTitle}`, 96 * k, textTop, w - 192 * k, 38 * k, 'left') + 22 * k
    }

    ctx.textAlign = 'left'; ctx.fillStyle = '#1f2937'; ctx.font = FONT(400, 24 * k)
    drawWrappedText(ctx, st.description, 96 * k, textTop, w - 192 * k, 42 * k, 'left')

    drawSignature(ctx, sig1Img, 96 * k, h - 305 * k, 340 * k, 150 * k, st.signer1Name, st.signer1Role, '#111827', 'left', k)
    drawSignature(ctx, sig2Img, w - 420 * k, h - 305 * k, 320 * k, 150 * k, st.signer2Name, st.signer2Role, '#111827', 'center', k)

    ctx.fillStyle = st.themeColor; ctx.fillRect(0, h - 48 * k, w, 48 * k)
    ctx.restore()
    return
  }

  if (st.noticeDesign === 'geometric') {
    drawGeometricStrip(ctx, w, 0, 72 * k, st)
    drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.52, Math.min(w, h), st)
    drawTopClubBranding(ctx, st, logoImg, 118 * k, 110 * k, 122 * k, k, true)

    ctx.save()
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    if (st.issueId.trim()) {
      ctx.fillStyle = '#64748b'; ctx.font = FONT(500, 18 * k)
      ctx.fillText(`স্মারক নং: ${st.issueId}`, 118 * k, 256 * k)
    }
    if (st.courseTitle.trim()) {
      ctx.fillStyle = '#111827'; ctx.font = FONT(700, 34 * k)
      drawWrappedText(ctx, st.courseTitle, 118 * k, 310 * k, w - 236 * k, 46 * k, 'left')
    }

    ctx.fillStyle = '#334155'; ctx.font = FONT(400, 25 * k)
    drawWrappedText(ctx, st.description, 118 * k, 398 * k, w - 236 * k, 44 * k, 'left')

    const footY = h - 245 * k
    ctx.fillStyle = '#334155'; ctx.font = FONT(700, 21 * k); ctx.fillText(st.dateText, 118 * k, footY + 75 * k)
    drawSignature(ctx, sig1Img, w - 418 * k, footY - 40 * k, 290 * k, 155 * k, st.signer1Name, st.signer1Role, '#0f172a', 'left', k)
    ctx.restore()

    drawGeometricStrip(ctx, w, h - 76 * k, 76 * k, st)
    return
  }

  if (st.noticeDesign === 'urgent-banner') {
    // Clean, Executive & Spacious Urgent Notice Page (no cramped gray boxes!)
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)

    // Top geometric radial corner wash + solid top bar
    ctx.save()
    ctx.fillStyle = st.themeColor; ctx.fillRect(0, 0, w, 18 * k)
    const wash = ctx.createLinearGradient(0, 0, w, 260 * k)
    wash.addColorStop(0, st.themeColor + '12'); wash.addColorStop(1, '#ffffff')
    ctx.fillStyle = wash; ctx.fillRect(0, 18 * k, w, 248 * k)

    // Subtle decorative corner arc top-right
    ctx.fillStyle = st.themeColor; ctx.globalAlpha = 0.08
    ctx.beginPath(); ctx.arc(w, 0, 320 * k, 0, Math.PI); ctx.fill()
    ctx.globalAlpha = 1

    // Prominent Club Logo + Title & Slogan
    const lx = 84 * k, ly = 64 * k, lSize = 136 * k
    let tx = lx
    if (logoImg && logoImg.naturalWidth > 0) {
      const sc = Math.min(lSize / logoImg.naturalWidth, lSize / logoImg.naturalHeight)
      const dw = logoImg.naturalWidth * sc, dh = logoImg.naturalHeight * sc
      ctx.drawImage(logoImg, lx, ly + (lSize - dh) / 2, dw, dh)
      tx += dw + 24 * k
    } else {
      drawVectorClubEmblem(ctx, lx + lSize / 2, ly + lSize / 2, lSize * 0.48, st.themeColor)
      tx += lSize + 24 * k
    }

    ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 32 * k); ctx.fillText(st.clubName, tx, ly + 16 * k)
    ctx.fillStyle = '#475569'; ctx.font = FONT(400, 19 * k); ctx.fillText(st.clubSlogan, tx, ly + 64 * k)
    ctx.fillStyle = '#64748b'; ctx.font = FONT(400, 17 * k); ctx.fillText(st.clubAddress, tx, ly + 94 * k)

    // Sleek Urgent Badge with Flaticon Megaphone on top-right
    const badgeW = 278 * k, badgeH = 62 * k, bx = w - 84 * k - badgeW, by = 96 * k
    roundRectPath(ctx, bx, by, badgeW, badgeH, 31 * k)
    ctx.fillStyle = st.themeColor; ctx.fill()
    drawFlaticon(ctx, 'megaphone', bx + 40 * k, by + badgeH / 2, 26 * k, '#ffffff')
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.font = FONT(700, 23 * k); ctx.fillText(st.docTitle || 'জরুরি বিজ্ঞপ্তি', bx + 70 * k, by + badgeH / 2 + 1 * k)

    // Clean divider + Metadata row
    ctx.fillStyle = st.themeColor; ctx.fillRect(84 * k, 254 * k, w - 168 * k, 4 * k)
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(84 * k, 262 * k, w - 168 * k, 1.5 * k)

    ctx.textBaseline = 'top'; ctx.fillStyle = '#334155'; ctx.font = FONT(700, 20 * k)
    ctx.textAlign = 'left'; ctx.fillText(`তারিখঃ  ${st.dateText}`, 84 * k, 286 * k)
    if (st.issueId.trim()) {
      ctx.textAlign = 'right'; ctx.fillText(`স্মারক নংঃ  ${st.issueId}`, w - 84 * k, 286 * k)
    }
    ctx.restore()

    // Center Watermark behind open writing canvas
    drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.57, Math.min(w, h), st)

    // Open Editorial Writing Area with clean Subject Callout Bar
    ctx.save()
    let bodyY = 360 * k
    if (st.courseTitle.trim()) {
      roundRectPath(ctx, 84 * k, 352 * k, w - 168 * k, 88 * k, 10 * k)
      ctx.fillStyle = st.themeColor + '0d'; ctx.fill()
      ctx.fillStyle = st.themeColor; ctx.fillRect(84 * k, 352 * k, 8 * k, 88 * k)
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 26 * k)
      bodyY = 352 * k + drawWrappedText(ctx, `বিষয়ঃ  ${st.courseTitle}`, 114 * k, 376 * k, w - 228 * k, 36 * k, 'left') + 64 * k
      bodyY = Math.max(bodyY, 480 * k)
    }

    ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    ctx.fillStyle = '#1e293b'; ctx.font = FONT(400, 26 * k)
    drawWrappedText(ctx, st.description, 88 * k, bodyY, w - 176 * k, 48 * k, 'left')

    drawSignature(ctx, sig1Img, 88 * k, h - 285 * k, 330 * k, 145 * k, st.signer1Name, st.signer1Role, '#0f172a', 'left', k)
    drawSignature(ctx, sig2Img, w - 418 * k, h - 285 * k, 330 * k, 145 * k, st.signer2Name, st.signer2Role, '#0f172a', 'center', k)

    ctx.fillStyle = st.themeColor; ctx.fillRect(0, h - 54 * k, w, 54 * k)
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = FONT(500, 18 * k)
    ctx.fillText(`${st.clubName}  •  ${st.clubSlogan}`, w / 2, h - 26 * k)
    ctx.restore()
    return
  }

  // Classic Official Notice Board
  drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.56, Math.min(w, h), st)
  ctx.save()
  ctx.fillStyle = st.themeColor; ctx.fillRect(0, 0, w, 24 * k); ctx.fillRect(0, h - 24 * k, w, 24 * k)

  if (logoImg && logoImg.naturalWidth > 0) {
    const sc = Math.min(128 * k / logoImg.naturalWidth, 128 * k / logoImg.naturalHeight)
    const dw = logoImg.naturalWidth * sc
    ctx.drawImage(logoImg, w / 2 - dw / 2, 48 * k, dw, logoImg.naturalHeight * sc)
  }

  const headTop = logoImg ? 192 * k : 72 * k
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'
  ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 36 * k); ctx.fillText(st.clubName, w / 2, headTop)
  ctx.fillStyle = '#64748b'; ctx.font = FONT(400, 20 * k); ctx.fillText(`${st.clubSlogan}  •  ${st.clubAddress}`, w / 2, headTop + 48 * k)

  const ruleY = headTop + 92 * k
  ctx.fillStyle = '#18181b'; ctx.fillRect(100 * k, ruleY, w - 200 * k, 4 * k)
  ctx.fillStyle = st.themeColor; ctx.fillRect(100 * k, ruleY + 8 * k, w - 200 * k, 2 * k)

  roundRectPath(ctx, w / 2 - 170 * k, ruleY + 34 * k, 340 * k, 54 * k, 27 * k)
  ctx.fillStyle = st.themeColor; ctx.fill()
  ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.font = FONT(700, 26 * k)
  ctx.fillText(st.docTitle || 'অফিসিয়াল নোটিশ', w / 2, ruleY + 62 * k)

  ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = '#334155'; ctx.font = FONT(700, 20 * k)
  if (st.issueId.trim()) ctx.fillText(`স্মারক নং: ${st.issueId}`, 100 * k, ruleY + 122 * k)
  ctx.textAlign = 'right'; ctx.fillText(`তারিখ: ${st.dateText}`, w - 100 * k, ruleY + 122 * k)

  if (st.courseTitle.trim()) {
    ctx.textAlign = 'left'; ctx.fillStyle = '#111827'; ctx.font = FONT(700, 27 * k)
    ctx.fillText(`বিষয়: ${st.courseTitle}`, 100 * k, ruleY + 185 * k)
  }
  ctx.textAlign = 'left'; ctx.fillStyle = '#27272a'; ctx.font = FONT(400, 25 * k)
  drawWrappedText(ctx, st.description, 100 * k, ruleY + 250 * k, w - 200 * k, 44 * k, 'left')

  drawSignature(ctx, sig2Img, 110 * k, h - 300 * k, 290 * k, 155 * k, st.signer2Name, st.signer2Role, '#18181b', 'center', k)
  drawSignature(ctx, sig1Img, w - 400 * k, h - 300 * k, 290 * k, 155 * k, st.signer1Name, st.signer1Role, '#18181b', 'center', k)
  ctx.restore()
}

const DEFAULT_TITLES: Record<AssetCategory, { docTitle: string; docSubtitle: string; introLabel: string; sealText: string }> = {
  certificate: { docTitle: 'সনদপত্র', docSubtitle: 'OF ACHIEVEMENT', introLabel: 'THIS CERTIFICATE IS PRESENTED TO', sealText: 'BEST AWARD' },
  testimonial: { docTitle: 'প্রত্যয়নপত্র / TESTIMONIAL', docSubtitle: '', introLabel: '', sealText: 'VERIFIED' },
  notice: { docTitle: 'নোটিশ', docSubtitle: '', introLabel: '', sealText: 'OFFICIAL' },
}

export function Assets() {
  useSEO({ title: 'অফিশিয়াল ডকুমেন্ট ও সনদ তৈরি', noindex: true })
  const cachedSite = readSiteCache()
  const todayBn = new Date().toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' })

  const [st, setSt] = useState<AssetState>({
    category: 'notice',
    certDesign: 'geometric',
    testiDesign: 'geometric',
    noticeDesign: 'geometric',
    sealIcon: 'award',
    themeColor: '#0D5D20',
    accentColor: '#16a34a',
    clubName: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব',
    clubInstitute: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট',
    clubShort: 'হাই টেক ক্লাব',
    clubSlogan: 'প্রযুক্তি, দক্ষতা, উদ্ভাবন ও সৃজনশীলতায় আগামীর দিশা',
    clubAddress: 'কোটবাড়ি, কুমিল্লা ৩৫০৩',
    logoUrl: cachedSite?.logo || '',
    logo2Url: '',
    watermarkUrl: '',
    showWatermark: true,
    watermarkOpacity: 0.03,
    watermarkScale: 48,
    photoUrl: '',
    photoZoom: 1,
    photoX: 50,
    photoY: 35,
    sig1Url: '',
    sig2Url: '',
    ...DEFAULT_TITLES.notice,
    recipientName: '',
    courseTitle: '',
    description: '',
    dateText: todayBn,
    issueId: '',
    signer1Name: '',
    signer1Role: '',
    signer2Name: '',
    signer2Role: '',
    bottomTag: '',
    bottomHandles: '',
  })

  const previewRef = useRef<HTMLCanvasElement>(null)
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null)
  const [logo2Img, setLogo2Img] = useState<HTMLImageElement | null>(null)
  const [wmImg, setWmImg] = useState<HTMLImageElement | null>(null)
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null)
  const [sig1Img, setSig1Img] = useState<HTMLImageElement | null>(null)
  const [sig2Img, setSig2Img] = useState<HTMLImageElement | null>(null)
  const [fontsReady, setFontsReady] = useState(false)
  const [busy, setBusy] = useState<'png' | 'jpg' | 'pdf' | null>(null)

  const set = <K extends keyof AssetState>(k: K, v: AssetState[K]) => setSt(prev => ({ ...prev, [k]: v }))

  const switchCategory = (cat: AssetCategory) => {
    setSt(prev => ({ ...prev, category: cat, ...DEFAULT_TITLES[cat] }))
  }

  useEffect(() => {
    Promise.all([
      document.fonts?.load('400 24px "DM Sans"'),
      document.fonts?.load('500 24px "DM Sans"'),
      document.fonts?.load('700 24px "DM Sans"'),
      document.fonts?.load('400 24px "Siyam Rupali"'),
      document.fonts?.load('700 24px "Siyam Rupali"'),
      document.fonts?.load('400 36px "uicons-solid-rounded"'),
      document.fonts?.ready,
    ]).then(() => setFontsReady(true)).catch(() => setFontsReady(true))

    if (!cachedSite?.logo) {
      api('/site').then(d => {
        if (d?.logo) setSt(prev => (prev.logoUrl ? prev : { ...prev, logoUrl: d.logo }))
      }).catch(() => { })
    }
  }, [])

  useEffect(() => { let ok = true; loadImage(st.logoUrl).then(i => ok && setLogoImg(i)); return () => { ok = false } }, [st.logoUrl])
  useEffect(() => { let ok = true; loadImage(st.logo2Url).then(i => ok && setLogo2Img(i)); return () => { ok = false } }, [st.logo2Url])
  useEffect(() => { let ok = true; loadImage(st.watermarkUrl).then(i => ok && setWmImg(i)); return () => { ok = false } }, [st.watermarkUrl])
  useEffect(() => { let ok = true; loadImage(st.photoUrl).then(i => ok && setPhotoImg(i)); return () => { ok = false } }, [st.photoUrl])
  useEffect(() => { let ok = true; loadImage(st.sig1Url).then(i => ok && setSig1Img(i)); return () => { ok = false } }, [st.sig1Url])
  useEffect(() => { let ok = true; loadImage(st.sig2Url).then(i => ok && setSig2Img(i)); return () => { ok = false } }, [st.sig2Url])

  useEffect(() => {
    if (!previewRef.current) return
    renderAsset(previewRef.current, st, logoImg, logo2Img, wmImg, photoImg, sig1Img, sig2Img, false)
  }, [st, logoImg, logo2Img, wmImg, photoImg, sig1Img, sig2Img, fontsReady])

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>, key: 'logoUrl' | 'logo2Url' | 'watermarkUrl' | 'photoUrl' | 'sig1Url' | 'sig2Url', msg: string) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return
    try { set(key, await readAsDataUrl(file)); toast(msg) } catch { toast('ছবি লোড করা যায়নি') }
  }

  const downloadAsset = async (fmt: 'png' | 'jpg' | 'pdf') => {
    setBusy(fmt)
    try {
      await Promise.all([
        document.fonts?.load('400 24px "DM Sans"'),
        document.fonts?.load('500 24px "DM Sans"'),
        document.fonts?.load('700 24px "DM Sans"'),
        document.fonts?.load('400 36px "uicons-solid-rounded"'),
        document.fonts?.ready,
      ])
      const [fLogo, fLogo2, fWm, fPhoto, fSig1, fSig2] = await Promise.all([
        logoImg ? Promise.resolve(logoImg) : loadImage(st.logoUrl),
        logo2Img ? Promise.resolve(logo2Img) : loadImage(st.logo2Url),
        wmImg ? Promise.resolve(wmImg) : loadImage(st.watermarkUrl),
        photoImg ? Promise.resolve(photoImg) : loadImage(st.photoUrl),
        sig1Img ? Promise.resolve(sig1Img) : loadImage(st.sig1Url),
        sig2Img ? Promise.resolve(sig2Img) : loadImage(st.sig2Url),
      ])
      const cv = document.createElement('canvas')
      renderAsset(cv, st, fLogo, fLogo2, fWm, fPhoto, fSig1, fSig2, true)
      const base = `cpi-htc-${st.category}-${Date.now()}`

      if (fmt === 'pdf') {
        const { jsPDF } = await import('jspdf')
        const dataUrl = cv.toDataURL('image/jpeg', 0.95)
        const pdf = new jsPDF({ orientation: cv.width > cv.height ? 'landscape' : 'portrait', unit: 'pt', format: [cv.width * 0.24, cv.height * 0.24] })
        pdf.addImage(dataUrl, 'JPEG', 0, 0, cv.width * 0.24, cv.height * 0.24)
        const url = URL.createObjectURL(pdf.output('blob'))
        const a = document.createElement('a'); a.href = url; a.download = `${base}.pdf`
        document.body.appendChild(a); a.click(); document.body.removeChild(a)
        setTimeout(() => URL.revokeObjectURL(url), 15000)
      } else {
        const mime = fmt === 'png' ? 'image/png' : 'image/jpeg'
        const blob = await new Promise<Blob | null>(res => cv.toBlob(res, mime, fmt === 'jpg' ? 0.96 : undefined))
        if (!blob) throw new Error('export failed')
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a'); a.href = url; a.download = `${base}.${fmt}`
        document.body.appendChild(a); a.click(); document.body.removeChild(a)
        setTimeout(() => URL.revokeObjectURL(url), 15000)
      }
      toast(`${fmt.toUpperCase()} ডাউনলোড শুরু হয়েছে`)
    } catch (err) {
      console.error(err)
      toast('ডাউনলোড তৈরি করা যায়নি')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="min-h-screen bg-off/60 overflow-x-hidden">
      <header className="bg-white border-b-2 border-ink">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold text-red leading-snug">ক্লাব অ্যাসেটস ও ডকুমেন্ট স্টুডিও</h1>
            <p className="text-xs sm:text-sm text-mute leading-snug">{st.clubName} — {st.clubSlogan}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {([['certificate', 'সার্টিফিকেট (৫)', 'award'], ['testimonial', 'টেস্টিমোনিয়াল (৪)', 'feather'], ['notice', 'নোটিশ পেজ (৪)', 'book-open-cover']] as const).map(([id, label, ic]) => (
              <button
                key={id}
                type="button"
                onClick={() => switchCategory(id)}
                className={'px-3 py-1.5 text-xs sm:text-sm border inline-flex items-center gap-1.5 font-bold ' + (st.category === id ? 'bg-red text-white border-red' : 'bg-white border-line hover:border-red')}
              >
                <Fi n={ic} />{label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 lg:sticky lg:top-4 space-y-3 min-w-0">
          <div className="bg-white border border-line p-2 sm:p-3 shadow-sm">
            <canvas ref={previewRef} className="w-full h-auto block border border-line bg-white" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <button type="button" disabled={busy !== null} onClick={() => downloadAsset('png')} className="btn w-full text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 font-bold disabled:opacity-60">
              <Fi n="picture" />{busy === 'png' ? 'তৈরি হচ্ছে…' : 'PNG ডাউনলোড'}
            </button>
            <button type="button" disabled={busy !== null} onClick={() => downloadAsset('jpg')} className="btn2 bg-white w-full text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 font-bold disabled:opacity-60">
              <Fi n="picture" />{busy === 'jpg' ? 'তৈরি হচ্ছে…' : 'JPG ডাউনলোড'}
            </button>
            <button type="button" disabled={busy !== null} onClick={() => downloadAsset('pdf')} className="btn2 bg-white w-full text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 font-bold disabled:opacity-60">
              <Fi n="file-pdf" />{busy === 'pdf' ? 'তৈরি হচ্ছে…' : 'PDF ডাউনলোড'}
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 space-y-4 min-w-0">
          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base border-b border-line pb-1.5">১. ডিজাইন ও থিম নির্বাচন</h2>
            {st.category === 'certificate' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {([
                  ['geometric', 'মডার্ন জিওমেট্রিক', 'নিচে গ্রিন প্যাটার্ন'],
                  ['side-geometric', 'সাইড জিওমেট্রি', 'বামে ভার্টিকাল প্যাটার্ন'],
                  ['tech-circuit', 'হাই-টেক সার্কিট', 'প্রযুক্তি প্যাটার্ন ও QR'],
                  ['guilloche', 'ভেরিফায়েড গ্রিন', 'গিলোশ • সনদপত্র ও QR'],
                  ['classic-border', 'ক্লাসিক বর্ডার', 'সবুজ ও অ্যাক্সেন্ট ফ্রেম']
                ] as const).map(([id, name, desc]) => (
                  <button key={id} type="button" onClick={() => set('certDesign', id)} className={'text-left p-2 border ' + (st.certDesign === id ? 'border-red bg-[#f0fdf4]' : 'border-line')}>
                    <p className={'text-xs font-bold ' + (st.certDesign === id ? 'text-red' : 'text-ink')}>{name}</p>
                    <p className="text-[11px] text-mute">{desc}</p>
                  </button>
                ))}
              </div>
            )}
            {st.category === 'testimonial' && (
              <div className="grid grid-cols-2 gap-2">
                {([
                  ['geometric', 'মডার্ন জিওমেট্রিক', 'উপরে-নিচে গ্রিন প্যাটার্ন'],
                  ['quote-card', 'কোট ও পোর্ট্রেট', 'স্কয়ার • সোশ্যাল কার্ড'],
                  ['academic-endorsement', 'ক্লাব প্যাড প্রত্যয়ন', 'পোর্ট্রেট • অফিসিয়াল প্যাড'],
                  ['letter', 'অফিসিয়াল প্রশংসাপত্র', 'পোর্ট্রেট • সিল ও স্বাক্ষর']
                ] as const).map(([id, name, desc]) => (
                  <button key={id} type="button" onClick={() => set('testiDesign', id)} className={'text-left p-2 border ' + (st.testiDesign === id ? 'border-red bg-[#f0fdf4]' : 'border-line')}>
                    <p className={'text-xs font-bold ' + (st.testiDesign === id ? 'text-red' : 'text-ink')}>{name}</p>
                    <p className="text-[11px] text-mute">{desc}</p>
                  </button>
                ))}
              </div>
            )}
            {st.category === 'notice' && (
              <div className="grid grid-cols-2 gap-2">
                {([
                  ['geometric', 'মডার্ন জিওমেট্রিক', 'উপরে-নিচে গ্রিন প্যাটার্ন'],
                  ['club-pad', 'অফিসিয়াল ক্লাব প্যাড', '২ লোগো • ক্লাব স্লোগান'],
                  ['urgent-banner', 'জরুরি বিজ্ঞপ্তি', 'পরিচ্ছন্ন আধুনিক লেআউট'],
                  ['official', 'ক্লাসিক নোটিশ বোর্ড', 'সেন্টার্ড লেটারহেড']
                ] as const).map(([id, name, desc]) => (
                  <button key={id} type="button" onClick={() => set('noticeDesign', id)} className={'text-left p-2 border ' + (st.noticeDesign === id ? 'border-red bg-[#f0fdf4]' : 'border-line')}>
                    <p className={'text-xs font-bold ' + (st.noticeDesign === id ? 'text-red' : 'text-ink')}>{name}</p>
                    <p className="text-[11px] text-mute">{desc}</p>
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {ASSET_THEMES.map(t => (
                <button key={t.name} type="button" onClick={() => setSt(p => ({ ...p, themeColor: t.theme, accentColor: t.accent }))} className={'px-2.5 py-1 text-xs border inline-flex items-center gap-1.5 ' + (st.themeColor === t.theme ? 'border-ink font-bold bg-off' : 'border-line')}>
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: t.theme }} />{t.name}
                </button>
              ))}
              <input type="color" aria-label="কাস্টম মূল রঙ" value={st.themeColor} onChange={e => set('themeColor', e.target.value)} className="h-7 w-9 border border-line cursor-pointer" />
            </div>

            {st.category === 'testimonial' && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-line text-xs">
                <span className="text-mute mr-1">থিম আইকন:</span>
                <span className="text-ink font-medium">ক্লাসিক রোসেট সিল</span>
              </div>
            )}
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-2.5">
            <h2 className="font-bold text-base border-b border-line pb-1.5">২. প্রতিষ্ঠান, লোগো ও মাঝখানের ওয়াটারমার্ক</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block text-xs">
                <span className="text-mute">ক্লাবের পুরো নাম</span>
                <input className="inp mt-1 text-sm" value={st.clubName} onChange={e => set('clubName', e.target.value)} />
              </label>
              <label className="block text-xs">
                <span className="text-mute">ঠিকানা</span>
                <input className="inp mt-1 text-sm" value={st.clubAddress} onChange={e => set('clubAddress', e.target.value)} />
              </label>
            </div>
            <label className="block text-xs">
              <span className="text-mute">ক্লাব স্লোগান</span>
              <input className="inp mt-1 text-sm" value={st.clubSlogan} onChange={e => set('clubSlogan', e.target.value)} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="block text-xs">
                <span className="text-mute block mb-1">ক্লাব লোগো (বাম / হেডার)</span>
                <input type="file" accept="image/*" className="w-full text-xs" onChange={e => pickFile(e, 'logoUrl', 'ক্লাব লোগো যুক্ত হয়েছে')} />
              </label>
              <label className="block text-xs">
                <span className="text-mute block mb-1">ইনস্টিটিউট / ২য় লোগো (ডান)</span>
                <input type="file" accept="image/*" className="w-full text-xs" onChange={e => pickFile(e, 'logo2Url', '২য় লোগো যুক্ত হয়েছে')} />
              </label>
            </div>

            <div className="border border-line bg-off/60 p-2.5 space-y-2 mt-2">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={st.showWatermark} onChange={e => set('showWatermark', e.target.checked)} />
                  মাঝখানে লো-ওপাসিটি ওয়াটারমার্ক দেখান
                </label>
                {st.watermarkUrl && (
                  <button type="button" onClick={() => set('watermarkUrl', '')} className="text-red text-[11px] font-bold">রিসেট</button>
                )}
              </div>
              <label className="block text-xs">
                <span className="text-mute block mb-1">মাঝখানের ওয়াটারমার্ক লোগো (আলাদাভাবে সেট করুন — না দিলে ক্লাব লোগোই বসবে)</span>
                <input type="file" accept="image/*" className="w-full text-xs" onChange={e => pickFile(e, 'watermarkUrl', 'মাঝখানের ওয়াটারমার্ক লোগো সেট হয়েছে')} />
              </label>
              {st.showWatermark && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <label>স্বচ্ছতা ({Math.round(st.watermarkOpacity * 100)}%)
                    <input type="range" min={0.01} max={0.15} step={0.005} value={st.watermarkOpacity} onChange={e => set('watermarkOpacity', Number(e.target.value))} className="w-full accent-red" />
                  </label>
                  <label>আকার ({st.watermarkScale}%)
                    <input type="range" min={24} max={78} step={2} value={st.watermarkScale} onChange={e => set('watermarkScale', Number(e.target.value))} className="w-full accent-red" />
                  </label>
                </div>
              )}
            </div>

            {st.category === 'testimonial' && st.testiDesign === 'quote-card' && (
              <div className="pt-1 border-t border-line space-y-2">
                <label className="block text-xs">
                  <span className="text-mute block mb-1">বক্তার ছবি (পোর্ট্রেট)</span>
                  <input type="file" accept="image/*" className="w-full text-xs" onChange={e => pickFile(e, 'photoUrl', 'ছবি যুক্ত হয়েছে')} />
                </label>
                {st.photoUrl && (
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <label>জুম ({st.photoZoom.toFixed(1)}x)<input type="range" min={1} max={2.5} step={0.05} value={st.photoZoom} onChange={e => set('photoZoom', Number(e.target.value))} className="w-full accent-red" /></label>
                    <label>ডান-বাম<input type="range" min={0} max={100} value={st.photoX} onChange={e => set('photoX', Number(e.target.value))} className="w-full accent-red" /></label>
                    <label>উপর-নিচ<input type="range" min={0} max={100} value={st.photoY} onChange={e => set('photoY', Number(e.target.value))} className="w-full accent-red" /></label>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-2.5">
            <h2 className="font-bold text-base border-b border-line pb-1.5">৩. মূল তথ্য ও লেখা</h2>
            {st.category !== 'notice' && (
              <label className="block text-xs">
                <span className="text-mute">{st.category === 'testimonial' ? 'বক্তা / প্রাপকের নাম' : 'প্রাপকের নাম'}</span>
                <input className="inp mt-1 text-sm" value={st.recipientName} onChange={e => set('recipientName', e.target.value)} placeholder="নাম লিখুন…" />
              </label>
            )}
            <label className="block text-xs">
              <span className="text-mute">{st.category === 'notice' ? 'নোটিশের বিষয় / শিরোনাম' : st.category === 'testimonial' ? 'পদবি / ব্যাচ ও বিভাগ' : 'প্রোগ্রাম / ওয়ার্কশপ / অর্জনের শিরোনাম'}</span>
              <input className="inp mt-1 text-sm" value={st.courseTitle} onChange={e => set('courseTitle', e.target.value)} placeholder={st.category === 'notice' ? 'বিষয় লিখুন…' : 'শিরোনাম / পদবি লিখুন…'} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs"><span className="text-mute">ডকুমেন্ট হেডিং</span><input className="inp mt-1 text-sm" value={st.docTitle} onChange={e => set('docTitle', e.target.value)} /></label>
              <label className="block text-xs"><span className="text-mute">সিলের লেখা</span><input className="inp mt-1 text-sm" value={st.sealText} onChange={e => set('sealText', e.target.value)} /></label>
            </div>
            <label className="block text-xs">
              <span className="text-mute">{st.category === 'notice' ? 'মূল নোটিশ / বিবরণ (এন্টার দিয়ে প্যারাগ্রাফ করুন)' : st.category === 'testimonial' ? 'মতামত / বাণী / প্রশংসাপত্রের লেখা' : 'সনদের বিবরণ'}</span>
              <textarea rows={4} className="inp mt-1 text-sm" value={st.description} onChange={e => set('description', e.target.value)} placeholder="এখানে মূল লেখা লিখুন…" />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs"><span className="text-mute">তারিখ</span><input className="inp mt-1 text-sm" value={st.dateText} onChange={e => set('dateText', e.target.value)} /></label>
              <label className="block text-xs"><span className="text-mute">আইডি / স্মারক নং (ঐচ্ছিক)</span><input className="inp mt-1 text-sm" value={st.issueId} onChange={e => set('issueId', e.target.value)} placeholder="যেমন: CPITHC-2026-01" /></label>
            </div>
            {st.category === 'testimonial' && st.testiDesign === 'quote-card' && (
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs"><span className="text-mute">হ্যাশট্যাগ</span><input className="inp mt-1 text-sm" value={st.bottomTag} onChange={e => set('bottomTag', e.target.value)} placeholder="#CPIHighTechClub" /></label>
                <label className="block text-xs"><span className="text-mute">নিচের ডানপাশের লেখা</span><input className="inp mt-1 text-sm" value={st.bottomHandles} onChange={e => set('bottomHandles', e.target.value)} placeholder="ওয়েবসাইট বা স্লোগান" /></label>
              </div>
            )}
          </div>

          {!(st.category === 'testimonial' && st.testiDesign === 'quote-card') && (
            <div className="bg-white border border-line p-3.5 sm:p-4 space-y-2.5">
              <h2 className="font-bold text-base border-b border-line pb-1.5">৪. স্বাক্ষর ও পদবি (ঐচ্ছিক)</h2>
              <div className="grid grid-cols-2 gap-2">
                <label className="block text-xs"><span className="text-mute">১ম স্বাক্ষরকারীর নাম</span><input className="inp mt-1 text-sm" value={st.signer1Name} onChange={e => set('signer1Name', e.target.value)} placeholder="নাম লিখুন…" /></label>
                <label className="block text-xs"><span className="text-mute">পদবি</span><input className="inp mt-1 text-sm" value={st.signer1Role} onChange={e => set('signer1Role', e.target.value)} placeholder="পদবি লিখুন…" /></label>
              </div>
              <label className="block text-xs"><span className="text-mute block mb-1">১ম স্বাক্ষরের ছবি (ঐচ্ছিক PNG)</span><input type="file" accept="image/*" className="w-full text-xs" onChange={e => pickFile(e, 'sig1Url', 'স্বাক্ষর যুক্ত হয়েছে')} /></label>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
                <label className="block text-xs"><span className="text-mute">২য় স্বাক্ষরকারীর নাম</span><input className="inp mt-1 text-sm" value={st.signer2Name} onChange={e => set('signer2Name', e.target.value)} placeholder="নাম লিখুন…" /></label>
                <label className="block text-xs"><span className="text-mute">পদবি</span><input className="inp mt-1 text-sm" value={st.signer2Role} onChange={e => set('signer2Role', e.target.value)} placeholder="পদবি লিখুন…" /></label>
              </div>
              <label className="block text-xs"><span className="text-mute block mb-1">২য় স্বাক্ষরের ছবি (ঐচ্ছিক PNG)</span><input type="file" accept="image/*" className="w-full text-xs" onChange={e => pickFile(e, 'sig2Url', '২য় স্বাক্ষর যুক্ত হয়েছে')} /></label>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
