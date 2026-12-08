import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import '@flaticon/flaticon-uicons/css/solid/rounded.css'
import { api, Fi, toast, useSEO, loadDraft, saveDraft, clearDraft } from './lib'
import { CsvCertRow, parseCsvRows, createZipBlob, triggerBlobDownload, downloadSampleCsv } from './bulkCert'
import { readSiteCache } from './Ads'

type AssetCategory = 'certificate' | 'testimonial' | 'notice'
type CertDesign = 'guilloche' | 'classic-border' | 'geometric' | 'side-geometric' | 'tech-circuit'
type TestiDesign = 'quote-card' | 'geometric' | 'academic-endorsement' | 'letter'
type NoticeDesign = 'club-pad' | 'geometric' | 'urgent-banner' | 'official'
type SealIcon = 'award' | 'trophy' | 'medal' | 'badge-check' | 'diploma'
type QrPosition = 'auto' | 'middle' | 'side' | 'off'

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
  clubEmail: string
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
  qrPosition: QrPosition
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

const FONT = (weight: 400 | 500 | 600 | 700, px: number) => `${weight} ${px}px "IBM Plex Sans Condensed", "Siyam Rupali", sans-serif`

async function ensureAssetsFonts() {
  if (typeof document === 'undefined') return
  await Promise.all([
    document.fonts?.load('400 24px "IBM Plex Sans Condensed"'),
    document.fonts?.load('500 24px "IBM Plex Sans Condensed"'),
    document.fonts?.load('700 24px "IBM Plex Sans Condensed"'),
    document.fonts?.load('400 24px "Siyam Rupali"', 'অআক'),
    document.fonts?.load('700 24px "Siyam Rupali"', 'অআক'),
    document.fonts?.load('400 36px "uicons-solid-rounded"'),
    document.fonts?.ready,
  ]).catch(() => { })
}

function hexRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '')
  if (m.length === 6) return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)]
  return [13, 93, 32]
}
function tintHex(hex: string, mixWhite: number) {
  const [r, g, b] = hexRgb(hex)
  return `rgb(${Math.round(r + (255 - r) * mixWhite)}, ${Math.round(g + (255 - g) * mixWhite)}, ${Math.round(b + (255 - b) * mixWhite)})`
}
function shadeHex(hex: string, dark: number) {
  const [r, g, b] = hexRgb(hex)
  const f = 1 - dark
  return `rgb(${Math.round(r * f)}, ${Math.round(g * f)}, ${Math.round(b * f)})`
}
function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number, y: number, maxW: number,
  startPx: number, weight: 400 | 500 | 600 | 700,
  k: number,
  align: CanvasTextAlign = 'left',
  baseline: CanvasTextBaseline = 'top',
  minPx = 14
) {
  const clean = text.trim()
  if (!clean) return
  let sz = startPx * k
  const minSz = minPx * k
  ctx.save()
  ctx.font = FONT(weight, sz)
  while (ctx.measureText(clean).width > maxW && sz > minSz) {
    sz -= 1.2 * k
    ctx.font = FONT(weight, sz)
  }
  ctx.textAlign = align
  ctx.textBaseline = baseline
  ctx.fillText(clean, x, y, maxW)
  ctx.restore()
}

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
  const pal = [
    st.themeColor,
    st.accentColor,
    tintHex(st.accentColor, 0.25),
    tintHex(st.accentColor, 0.55),
    shadeHex(st.themeColor, 0.22),
  ]
  ctx.save()
  ctx.beginPath(); ctx.rect(0, patY, w, patH); ctx.clip()

  // Tile 1: Clean horizontal stripes
  ctx.fillStyle = pal[2]; ctx.fillRect(0, patY, tileW, patH)
  ctx.fillStyle = pal[0]
  for (let s = 0; s < 5; s++) ctx.fillRect(0, patY + s * (patH / 5), tileW, patH / 10)

  // Tile 2: Centered concentric circles
  ctx.fillStyle = pal[3]; ctx.fillRect(tileW, patY, tileW, patH)
  ctx.beginPath(); ctx.arc(tileW * 1.5, patY + patH / 2, patH * 0.42, 0, Math.PI * 2); ctx.fillStyle = pal[1]; ctx.fill()
  ctx.beginPath(); ctx.arc(tileW * 1.5, patY + patH / 2, patH * 0.19, 0, Math.PI * 2); ctx.fillStyle = pal[3]; ctx.fill()

  // Tile 3: Crisp 45° split triangle
  ctx.fillStyle = pal[0]; ctx.fillRect(tileW * 2, patY, tileW, patH)
  ctx.beginPath(); ctx.moveTo(tileW * 2, patY + patH); ctx.lineTo(tileW * 2, patY); ctx.lineTo(tileW * 3, patY + patH); ctx.closePath(); ctx.fillStyle = pal[2]; ctx.fill()

  // Tile 4: Balanced dual half-arch
  ctx.fillStyle = pal[3]; ctx.fillRect(tileW * 3, patY, tileW, patH)
  ctx.beginPath(); ctx.arc(tileW * 3.5, patY + patH, Math.min(tileW, patH * 1.3) * 0.48, Math.PI, 0); ctx.closePath(); ctx.fillStyle = pal[1]; ctx.fill()

  // Tile 5: Side semicircular arch
  ctx.fillStyle = pal[4]; ctx.fillRect(tileW * 4, patY, tileW, patH)
  ctx.beginPath(); ctx.arc(tileW * 4, patY + patH / 2, patH * 0.5, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fillStyle = pal[2]; ctx.fill()

  // Tile 6: Corner diagonal + quarter circle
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
  const pal = [
    st.themeColor,
    st.accentColor,
    tintHex(st.accentColor, 0.25),
    tintHex(st.accentColor, 0.55),
    shadeHex(st.themeColor, 0.22),
  ]
  ctx.save()
  ctx.beginPath(); ctx.rect(0, 0, patW, h); ctx.clip()

  ctx.fillStyle = pal[2]; ctx.fillRect(0, 0, patW, tileH); ctx.fillStyle = pal[0]
  for (let s = 0; s < 5; s++) ctx.fillRect(0, s * (tileH / 5), patW, tileH / 10)

  ctx.fillStyle = pal[3]; ctx.fillRect(0, tileH, patW, tileH)
  ctx.beginPath(); ctx.arc(patW / 2, tileH * 1.5, patW * 0.42, 0, Math.PI * 2); ctx.fillStyle = pal[1]; ctx.fill()
  ctx.beginPath(); ctx.arc(patW / 2, tileH * 1.5, patW * 0.19, 0, Math.PI * 2); ctx.fillStyle = pal[3]; ctx.fill()

  ctx.fillStyle = pal[0]; ctx.fillRect(0, tileH * 2, patW, tileH)
  ctx.beginPath(); ctx.moveTo(0, tileH * 3); ctx.lineTo(0, tileH * 2); ctx.lineTo(patW, tileH * 3); ctx.closePath(); ctx.fillStyle = pal[2]; ctx.fill()

  ctx.fillStyle = pal[4]; ctx.fillRect(0, tileH * 3, patW, tileH)
  ctx.beginPath(); ctx.arc(0, tileH * 3.5, Math.min(patW, tileH) * 0.54, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fillStyle = pal[2]; ctx.fill()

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

  const isFullBlack = color === '#000000'
  ctx.save()
  ctx.strokeStyle = isFullBlack ? '#000000' : '#64748b'; ctx.lineWidth = (isFullBlack ? 2 : 1.6) * k
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.72); ctx.lineTo(x + w, y + h * 0.72); ctx.stroke()

  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top'
  if (name.trim()) {
    ctx.font = FONT(700, (isFullBlack ? 23 : 20) * k)
    ctx.fillText(name, cx, y + h * 0.77)
  }
  if (role.trim()) {
    ctx.fillStyle = isFullBlack ? '#000000' : '#64748b'; ctx.font = FONT(isFullBlack ? 500 : 400, (isFullBlack ? 18 : 15) * k)
    drawWrappedText(ctx, role, cx, y + h * 0.77 + (name.trim() ? (isFullBlack ? 30 : 27) * k : 4 * k), w + 40 * k, (isFullBlack ? 22 : 20) * k, align)
  }
  ctx.restore()
}

function getEffectiveCertId(issueId: string, recipientName: string, courseTitle: string, rowIndex?: number): string {
  const clean = issueId.trim()
  if (clean) return clean
  const yr = new Date().getFullYear()
  if (typeof rowIndex === 'number') return `CPITHC-${yr}-${String(rowIndex + 1).padStart(3, '0')}`
  const seed = `${recipientName.trim()}|${courseTitle.trim()}`
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) }
  return `CPITHC-${yr}-${String((h >>> 0) % 9000 + 1000)}`
}

function getCertVerifyUrl(certId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://cpihtc-newsportal.vercel.app'
  return `${origin}/verify/${encodeURIComponent(certId)}`
}

function drawQrMatrix(ctx: CanvasRenderingContext2D, payload: string, x: number, y: number, size: number, fg = '#000000', k = 1, label = 'SCAN TO VERIFY') {
  if (!payload.trim()) return
  try {
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' })
    const cells = qr.modules.size
    const cell = size / cells
    const pad = 7 * k
    const labelH = label ? 16 * k : 0
    ctx.save()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(x - pad, y - pad, size + pad * 2, size + pad * 2 + labelH)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1.2 * k
    ctx.strokeRect(x - pad, y - pad, size + pad * 2, size + pad * 2 + labelH)
    ctx.fillStyle = fg
    const drawSize = Math.ceil(cell + 0.35)
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        if (qr.modules.get(r, c)) {
          ctx.fillRect(Math.floor(x + c * cell), Math.floor(y + r * cell), drawSize, drawSize)
        }
      }
    }
    if (label) {
      ctx.fillStyle = '#000000'
      ctx.font = FONT(700, 12.5 * k)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.fillText(label, x + size / 2, y + size + 3 * k)
    }
    ctx.restore()
  } catch { }
}

function drawCertFooter(
  ctx: CanvasRenderingContext2D,
  st: AssetState,
  sig1Img: HTMLImageElement | null,
  sig2Img: HTMLImageElement | null,
  certId: string,
  leftX: number,
  rightEdge: number,
  centerX: number,
  footY: number,
  sigW: number,
  sigGap: number,
  qrSize: number,
  k: number
) {
  const hasSig1 = Boolean((sig1Img && sig1Img.naturalWidth > 0) || st.signer1Name.trim() || st.signer1Role.trim())
  const hasSig2 = Boolean((sig2Img && sig2Img.naturalWidth > 0) || st.signer2Name.trim() || st.signer2Role.trim())
  const sigs = [
    hasSig1 ? { img: sig1Img, name: st.signer1Name, role: st.signer1Role } : null,
    hasSig2 ? { img: sig2Img, name: st.signer2Name, role: st.signer2Role } : null,
  ].filter(Boolean) as Array<{ img: HTMLImageElement | null; name: string; role: string }>

  // Left: Date & Certificate Number (clean text without top border, bottom-aligned with signatures & QR)
  const dateLabel = st.dateText.trim() ? `তারিখ: ${st.dateText.trim()}` : ''
  const idLabel = `সনদ নং: ${certId}`
  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillStyle = '#000000'
  ctx.font = FONT(700, 20 * k)
  const wDate = dateLabel ? ctx.measureText(dateLabel).width : 0
  ctx.font = FONT(500, 18 * k)
  const wId = ctx.measureText(idLabel).width
  const metaW = Math.max(wDate, wId, 190 * k)

  if (dateLabel) {
    ctx.font = FONT(700, 20 * k)
    ctx.fillText(dateLabel, leftX, footY + 119.35 * k)
    ctx.font = FONT(500, 18 * k)
    ctx.fillText(idLabel, leftX, footY + 149.35 * k)
  } else {
    ctx.font = FONT(700, 18 * k)
    ctx.fillText(idLabel, leftX, footY + 149.35 * k)
  }
  ctx.restore()

  // QR Code: Auto (middle when signatures exist, right side otherwise), Middle, Side, or Off (skip)
  const mode = st.qrPosition || 'auto'
  const showQr = mode !== 'off'
  const qrBoxSize = Math.max(qrSize, 122 * k)
  const qrOnRight = showQr && (mode === 'side' || (mode === 'auto' && sigs.length === 0))
  const qrX = qrOnRight ? rightEdge - qrBoxSize - 8 * k : centerX - qrBoxSize / 2
  // Outer QR frame bottom = qrY + qrBoxSize + 23*k -> align flush with bottom text baseline (footY + 167.35*k)
  const qrY = footY + 144.35 * k - qrBoxSize
  if (showQr) {
    drawQrMatrix(ctx, getCertVerifyUrl(certId), qrX, qrY, qrBoxSize, '#000000', k)
  }

  // Right: Active Signature(s) cleanly positioned without colliding with QR or left metadata
  if (sigs.length === 1) {
    const sigRight = qrOnRight ? qrX - 36 * k : rightEdge
    const w1 = Math.min(sigW, 300 * k)
    drawSignature(ctx, sigs[0].img, sigRight - w1, footY, w1, 155 * k, sigs[0].name, sigs[0].role, '#000000', 'center', k)
  } else if (sigs.length === 2) {
    const sigRight = qrOnRight ? qrX - 34 * k : rightEdge
    const availW = (qrOnRight || !showQr)
      ? sigRight - (leftX + metaW + 44 * k)
      : rightEdge - (qrX + qrBoxSize + 38 * k)
    const gap = Math.min(sigGap, Math.max(24 * k, availW * 0.06))
    const slotW = Math.min(sigW, 275 * k, Math.max(185 * k, (availW - gap) / 2))
    const sx2 = sigRight - slotW
    const sx1 = sx2 - gap - slotW
    drawSignature(ctx, sigs[0].img, sx1, footY, slotW, 155 * k, sigs[0].name, sigs[0].role, '#000000', 'center', k)
    drawSignature(ctx, sigs[1].img, sx2, footY, slotW, 155 * k, sigs[1].name, sigs[1].role, '#000000', 'center', k)
  }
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

  // Smooth scalloped wave rosette seal (curved lobes instead of sharp sawtooth spikes)
  const lobes = 20
  ctx.beginPath()
  for (let i = 0; i < lobes; i++) {
    const a1 = (i * 2 * Math.PI) / lobes
    const aMid = ((i + 0.5) * 2 * Math.PI) / lobes
    const a2 = ((i + 1) * 2 * Math.PI) / lobes
    const x1 = cx + Math.cos(a1) * r * 0.91
    const y1 = cy + Math.sin(a1) * r * 0.91
    const xm = cx + Math.cos(aMid) * r * 1.04
    const ym = cy + Math.sin(aMid) * r * 1.04
    const x2 = cx + Math.cos(a2) * r * 0.91
    const y2 = cy + Math.sin(a2) * r * 0.91
    if (i === 0) ctx.moveTo(x1, y1)
    ctx.quadraticCurveTo(xm, ym, x2, y2)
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
    ctx.font = FONT(700, 26 * k)
    ctx.fillText(words.slice(0, mid).join(' '), cx, cy - 13 * k, r * 1.15)
    ctx.font = FONT(500, 19 * k)
    ctx.fillText(words.slice(mid).join(' '), cx, cy + 16 * k, r * 1.15)
  } else {
    ctx.font = FONT(700, 24 * k)
    ctx.fillText(cleanLabel, cx, cy + 1 * k, r * 1.15)
  }
  ctx.restore()
}

function drawTopClubBranding(
  ctx: CanvasRenderingContext2D,
  st: AssetState,
  logoImg: HTMLImageElement | null,
  x: number, y: number, logoBox: number, k: number,
  showDotsFallback = false,
  showAddress = false,
  fullBlack = false
) {
  let lx = x
  if (logoImg && logoImg.naturalWidth > 0) {
    const sc = Math.min(logoBox / logoImg.naturalWidth, logoBox / logoImg.naturalHeight)
    const dw = logoImg.naturalWidth * sc, dh = logoImg.naturalHeight * sc
    ctx.drawImage(logoImg, lx, y + (logoBox - dh) / 2, dw, dh)
    lx += dw + 22 * k
  } else if (showDotsFallback) {
    const dots = [st.accentColor, tintHex(st.accentColor, 0.4), st.themeColor]
    dots.forEach((dc, idx) => { ctx.beginPath(); ctx.arc(lx + (12 + idx * 26) * k, y + logoBox * 0.34, 9 * k, 0, Math.PI * 2); ctx.fillStyle = dc; ctx.fill() })
    ctx.fillStyle = '#0f172a'; ctx.fillRect(lx, y + logoBox * 0.52, 118 * k, 10 * k)
    lx += 138 * k
  } else {
    drawVectorClubEmblem(ctx, lx + logoBox / 2, y + logoBox / 2, logoBox * 0.46, st.themeColor)
    lx += logoBox + 22 * k
  }

  ctx.save()
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'
  const metaLine = [showAddress ? st.clubAddress.trim() : '', st.clubEmail.trim()].filter(Boolean).join('  •  ')
  const availW = 920 * k
  ctx.fillStyle = fullBlack ? '#000000' : st.themeColor
  drawFittedText(ctx, st.clubName, lx, y + logoBox * 0.08, availW, fullBlack ? 30 : 28, 700, k, 'left', 'top', 17)
  ctx.fillStyle = fullBlack ? '#000000' : '#52525b'
  drawFittedText(ctx, st.clubSlogan, lx, y + logoBox * 0.44, availW, fullBlack ? 19 : 17.5, fullBlack ? 500 : 400, k, 'left', 'top', 12)
  if (metaLine) {
    ctx.fillStyle = fullBlack ? '#000000' : '#475569'
    drawFittedText(ctx, metaLine, lx, y + logoBox * 0.72, availW, fullBlack ? 17.5 : 16, 500, k, 'left', 'top', 11)
  }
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
  ctx.font = FONT(400, 18.5 * k); ctx.fillText([st.clubAddress.trim(), st.clubEmail.trim()].filter(Boolean).join('  |  '), w / 2, topY + 118 * k)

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

function drawGeometricDocumentHeader(
  ctx: CanvasRenderingContext2D,
  w: number, h: number, k: number,
  st: AssetState,
  wmImg: HTMLImageElement | null,
  logoImg: HTMLImageElement | null,
  badgeLabel: string
) {
  drawGeometricStrip(ctx, w, 0, 72 * k, st)
  drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.52, Math.min(w, h), st)
  drawTopClubBranding(ctx, st, logoImg, 118 * k, 110 * k, 122 * k, k, true, true)

  ctx.save()
  ctx.fillStyle = st.themeColor
  ctx.fillRect(118 * k, 248 * k, w - 236 * k, 3 * k)
  ctx.fillStyle = '#cbd5e1'
  ctx.fillRect(118 * k, 255 * k, w - 236 * k, 1.5 * k)

  const label = badgeLabel.trim()
  if (label) {
    ctx.font = FONT(700, 24 * k)
    const bw = Math.min(w - 236 * k, Math.max(260 * k, ctx.measureText(label).width + 76 * k))
    roundRectPath(ctx, w / 2 - bw / 2, 316 * k, bw, 54 * k, 27 * k)
    ctx.fillStyle = st.themeColor
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, w / 2, 344 * k)
  }
  ctx.restore()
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
    const certId = getEffectiveCertId(st.issueId, st.recipientName, st.courseTitle)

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
      drawTopClubBranding(ctx, st, logoImg, 140 * k, 24 * k, 118 * k, k, false, false, true)

      // Banner with sleek dual top/bottom accent trim
      ctx.fillStyle = st.themeColor; ctx.fillRect(0, 162 * k, w, 175 * k)
      ctx.fillStyle = tintHex(st.accentColor, 0.5); ctx.fillRect(0, 162 * k, w, 5 * k); ctx.fillRect(0, 332 * k, w, 5 * k)

      ctx.save()
      ctx.fillStyle = '#ffffff'
      drawFittedText(ctx, st.docTitle || 'সনদপত্র', 140 * k, 250 * k, w - 580 * k, 62, 700, k, 'left', 'middle', 28)
      drawScallopSeal(ctx, w - 275 * k, 250 * k, 128 * k, st.sealText || 'BEST AWARD', st.themeColor, true, k)

      ctx.textBaseline = 'top'
      ctx.fillStyle = '#000000'
      drawFittedText(ctx, st.introLabel || 'এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,', 140 * k, 392 * k, w - 460 * k, 26, 500, k, 'left', 'top', 15)
      drawFittedText(ctx, st.recipientName, 138 * k, 448 * k, w - 420 * k, 88, 700, k, 'left', 'top', 36)
      ctx.fillStyle = st.accentColor; ctx.fillRect(140 * k, 566 * k, 260 * k, 5 * k)

      ctx.fillStyle = '#000000'; ctx.font = FONT(700, 36 * k)
      const gCourseH = st.courseTitle.trim() ? drawWrappedText(ctx, st.courseTitle, 140 * k, 602 * k, w - 280 * k, 46 * k, 'left') + 20 * k : 0
      ctx.fillStyle = '#000000'; ctx.font = FONT(500, 28 * k)
      drawWrappedText(ctx, st.description, 140 * k, 602 * k + gCourseH, w - 280 * k, 44 * k, 'left')

      drawCertFooter(ctx, st, sig1Img, sig2Img, certId, 140 * k, w - 140 * k, w / 2, h - 295 * k, 275 * k, 36 * k, 118 * k, k)
      ctx.restore()
      return
    }

    if (st.certDesign === 'classic-border') {
      const k = w / 1754
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)

      ctx.save()
      ctx.strokeStyle = st.themeColor; ctx.lineWidth = 18 * k; ctx.strokeRect(44 * k, 44 * k, w - 88 * k, h - 88 * k)
      ctx.strokeStyle = st.accentColor; ctx.lineWidth = 4 * k; ctx.strokeRect(68 * k, 68 * k, w - 136 * k, h - 136 * k)
      ctx.strokeStyle = st.themeColor; ctx.lineWidth = 1.6 * k; ctx.strokeRect(82 * k, 82 * k, w - 164 * k, h - 164 * k)
      // Elegant ornamental L-brackets + inner diamond medallions at all 4 corners
      const arm = 76 * k
      ctx.strokeStyle = st.themeColor; ctx.lineWidth = 5 * k
      ctx.fillStyle = st.accentColor
      ;[[82 * k, 82 * k, 1, 1], [w - 82 * k, 82 * k, -1, 1], [82 * k, h - 82 * k, 1, -1], [w - 82 * k, h - 82 * k, -1, -1]].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath()
        ctx.moveTo(cx + dx * arm, cy + dy * 14 * k)
        ctx.lineTo(cx + dx * 14 * k, cy + dy * 14 * k)
        ctx.lineTo(cx + dx * 14 * k, cy + dy * arm)
        ctx.stroke()
        ctx.beginPath(); ctx.arc(cx + dx * 24 * k, cy + dy * 24 * k, 7 * k, 0, Math.PI * 2); ctx.fill()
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

      ctx.fillStyle = '#000000'
      drawFittedText(ctx, st.clubName, w / 2, 240 * k, w - 420 * k, 34, 700, k, 'center', 'top', 18)
      drawFittedText(ctx, [st.clubSlogan.trim(), st.clubAddress.trim(), st.clubEmail.trim()].filter(Boolean).join('  •  '), w / 2, 284 * k, w - 420 * k, 20.5, 500, k, 'center', 'top', 12)

      roundRectPath(ctx, w / 2 - 320 * k, 332 * k, 640 * k, 68 * k, 34 * k)
      ctx.fillStyle = st.themeColor; ctx.fill(); ctx.strokeStyle = st.accentColor; ctx.lineWidth = 3 * k; ctx.stroke()
      ctx.fillStyle = '#ffffff'
      drawFittedText(ctx, st.docTitle || 'সনদপত্র', w / 2, 366 * k, 580 * k, 36, 700, k, 'center', 'middle', 18)

      ctx.fillStyle = '#000000'
      drawFittedText(ctx, st.introLabel || 'এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,', w / 2, 428 * k, w - 420 * k, 26, 500, k, 'center', 'top', 15)
      drawFittedText(ctx, st.recipientName, w / 2, 476 * k, w - 340 * k, 82, 700, k, 'center', 'top', 32)

      ctx.strokeStyle = st.accentColor; ctx.lineWidth = 3 * k
      ctx.beginPath(); ctx.moveTo(w / 2 - 320 * k, 588 * k); ctx.lineTo(w / 2 + 320 * k, 588 * k); ctx.stroke()

      ctx.fillStyle = '#000000'; ctx.font = FONT(700, 36 * k)
      const cCourseH = st.courseTitle.trim() ? drawWrappedText(ctx, st.courseTitle, w / 2, 610 * k, w - 420 * k, 44 * k, 'center') + 18 * k : 0
      ctx.fillStyle = '#000000'; ctx.font = FONT(500, 28 * k)
      drawWrappedText(ctx, st.description, w / 2, 610 * k + cCourseH, w - 420 * k, 44 * k, 'center')

      drawScallopSeal(ctx, w - 240 * k, 232 * k, 96 * k, st.sealText || 'BEST AWARD', st.themeColor, true, k)
      drawCertFooter(ctx, st, sig1Img, sig2Img, certId, 146 * k, w - 146 * k, w / 2, h - 320 * k, 270 * k, 36 * k, 118 * k, k)
      ctx.restore()
      return
    }

    if (st.certDesign === 'geometric') {
      const k = w / 1754
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
      drawGeometricStrip(ctx, w, 0, 22 * k, st)
      drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.46, Math.min(w, h), st)

      drawTopClubBranding(ctx, st, logoImg, 130 * k, 72 * k, 118 * k, k, true, false, true)

      ctx.save()
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillStyle = st.themeColor
      drawFittedText(ctx, st.docTitle || 'সনদপত্র', 130 * k, 224 * k, w - 550 * k, 90, 700, k, 'left', 'top', 42)
      const hasSub = Boolean(st.docSubtitle.trim())
      if (hasSub) {
        ctx.fillStyle = '#000000'
        drawFittedText(ctx, st.docSubtitle.trim(), 134 * k, 336 * k, w - 550 * k, 26, 700, k, 'left', 'top', 15)
      }
      ctx.fillStyle = '#000000'
      drawFittedText(ctx, st.introLabel || 'এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,', 134 * k, hasSub ? 392 * k : 352 * k, w - 540 * k, 25, 500, k, 'left', 'top', 15)

      drawScallopSeal(ctx, w - 290 * k, 286 * k, 126 * k, st.sealText || 'BEST AWARD', st.themeColor, true, k)

      ctx.fillStyle = '#000000'
      drawFittedText(ctx, st.recipientName, 130 * k, hasSub ? 466 * k : 434 * k, w - 340 * k, 80, 700, k, 'left', 'top', 32)
      ctx.fillStyle = st.accentColor; ctx.fillRect(132 * k, hasSub ? 566 * k : 534 * k, 280 * k, 5 * k)

      ctx.fillStyle = '#000000'; ctx.font = FONT(700, 36 * k)
      const bodyStart = hasSub ? 598 * k : 566 * k
      const geoCourseH = st.courseTitle.trim() ? drawWrappedText(ctx, st.courseTitle, 132 * k, bodyStart, w - 340 * k, 46 * k, 'left') + 20 * k : 0
      ctx.fillStyle = '#000000'; ctx.font = FONT(500, 28 * k)
      drawWrappedText(ctx, st.description, 132 * k, bodyStart + geoCourseH, w - 340 * k, 44 * k, 'left')

      drawCertFooter(ctx, st, sig1Img, sig2Img, certId, 132 * k, w - 132 * k, w / 2, h - 335 * k, 275 * k, 36 * k, 118 * k, k)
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

      drawTopClubBranding(ctx, st, logoImg, sx, 72 * k, 118 * k, k, true, false, true)

      ctx.save()
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillStyle = st.themeColor
      drawFittedText(ctx, st.docTitle || 'সনদপত্র', sx, 226 * k, w - sx - 380 * k, 90, 700, k, 'left', 'top', 42)
      const hasSub = Boolean(st.docSubtitle.trim())
      if (hasSub) {
        ctx.fillStyle = '#000000'
        drawFittedText(ctx, st.docSubtitle.trim(), sx + 4 * k, 342 * k, w - sx - 380 * k, 26, 700, k, 'left', 'top', 15)
      }
      ctx.fillStyle = '#000000'
      drawFittedText(ctx, st.introLabel || 'এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,', sx + 4 * k, hasSub ? 392 * k : 354 * k, w - sx - 380 * k, 25, 500, k, 'left', 'top', 15)

      drawScallopSeal(ctx, w - 250 * k, 295 * k, 126 * k, st.sealText || 'BEST AWARD', st.themeColor, true, k)

      ctx.fillStyle = '#000000'
      drawFittedText(ctx, st.recipientName, sx, hasSub ? 472 * k : 438 * k, w - sx - 180 * k, 80, 700, k, 'left', 'top', 32)
      ctx.fillStyle = st.accentColor; ctx.fillRect(sx + 2 * k, hasSub ? 570 * k : 538 * k, 260 * k, 5 * k)

      ctx.fillStyle = '#000000'; ctx.font = FONT(700, 36 * k)
      const sideStart = hasSub ? 602 * k : 570 * k
      const sideCourseH = st.courseTitle.trim() ? drawWrappedText(ctx, st.courseTitle, sx + 2 * k, sideStart, w - sx - 160 * k, 46 * k, 'left') + 20 * k : 0
      ctx.fillStyle = '#000000'; ctx.font = FONT(500, 28 * k)
      drawWrappedText(ctx, st.description, sx + 2 * k, sideStart + sideCourseH, w - sx - 160 * k, 44 * k, 'left')

      drawCertFooter(ctx, st, sig1Img, sig2Img, certId, sx, w - 115 * k, patW + (w - patW) / 2, h - 295 * k, 255 * k, 30 * k, 118 * k, k)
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

    // Crisp white inner sheet with theme-matched double frame + corner circuit brackets
    roundRectPath(ctx, 72 * k, 72 * k, w - 144 * k, h - 144 * k, 24 * k)
    ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.strokeStyle = tintHex(st.accentColor, 0.52); ctx.lineWidth = 5 * k; ctx.stroke()
    roundRectPath(ctx, 88 * k, 88 * k, w - 176 * k, h - 176 * k, 16 * k)
    ctx.strokeStyle = tintHex(st.themeColor, 0.72); ctx.lineWidth = 2 * k; ctx.stroke()

    drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h / 2, Math.min(w, h), st)
    drawTopClubBranding(ctx, st, logoImg, 136 * k, 114 * k, 124 * k, k, false, false, true)
    drawScallopSeal(ctx, w - 265 * k, 245 * k, 118 * k, st.sealText || 'BEST AWARD', st.themeColor, true, k)

    ctx.save()
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    ctx.fillStyle = '#000000'
    drawFittedText(ctx, st.docTitle || 'সনদপত্র', 136 * k, 268 * k, w - 580 * k, 74, 700, k, 'left', 'top', 32)
    ctx.fillStyle = st.themeColor; ctx.fillRect(136 * k, 362 * k, 200 * k, 6 * k)
    ctx.fillStyle = '#000000'
    drawFittedText(ctx, st.introLabel || 'এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,', 136 * k, 388 * k, w - 540 * k, 26, 500, k, 'left', 'top', 15)

    drawFittedText(ctx, st.recipientName, 136 * k, 444 * k, w - 340 * k, 84, 700, k, 'left', 'top', 34)
    ctx.fillStyle = st.accentColor; ctx.fillRect(136 * k, 550 * k, 260 * k, 4 * k)
    ctx.fillStyle = '#000000'; ctx.font = FONT(700, 36 * k)
    const tcCourseH = st.courseTitle.trim() ? drawWrappedText(ctx, st.courseTitle, 136 * k, 582 * k, w - 280 * k, 46 * k, 'left') + 20 * k : 0
    ctx.fillStyle = '#000000'; ctx.font = FONT(500, 28 * k)
    drawWrappedText(ctx, st.description, 136 * k, 582 * k + tcCourseH, w - 280 * k, 44 * k, 'left')

    drawCertFooter(ctx, st, sig1Img, sig2Img, certId, 136 * k, w - 136 * k, w / 2, h - 310 * k, 275 * k, 36 * k, 118 * k, k)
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
      roundRectPath(ctx, 76 * k, 40 * k, 520 * k, 96 * k, 14 * k)
      ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.fill()
      let tx = 94 * k
      if (logoImg && logoImg.naturalWidth > 0) {
        const sc = Math.min(68 * k / logoImg.naturalWidth, 68 * k / logoImg.naturalHeight)
        ctx.drawImage(logoImg, tx, 88 * k - (logoImg.naturalHeight * sc) / 2, logoImg.naturalWidth * sc, logoImg.naturalHeight * sc)
        tx += logoImg.naturalWidth * sc + 14 * k
      }
      ctx.fillStyle = st.themeColor; drawFittedText(ctx, st.clubName, tx, 64 * k, 590 * k - tx, 18.5, 700, k, 'left', 'middle', 12)
      ctx.fillStyle = '#64748b'; drawFittedText(ctx, st.clubSlogan, tx, 90 * k, 590 * k - tx, 13, 400, k, 'left', 'middle', 9.5)
      if (st.clubEmail.trim()) {
        ctx.fillStyle = st.themeColor; drawFittedText(ctx, st.clubEmail.trim(), tx, 114 * k, 590 * k - tx, 13, 500, k, 'left', 'middle', 9.5)
      }
      ctx.restore()

      const cx = 76 * k, cy = 160 * k, cw = 590 * k, ch = 740 * k
      ctx.save()
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + cw - 220 * k, cy); ctx.quadraticCurveTo(cx + cw, cy, cx + cw, cy + 220 * k); ctx.lineTo(cx + cw, cy + ch); ctx.lineTo(cx, cy + ch); ctx.closePath()
      ctx.fillStyle = '#ffffff'; ctx.fill()
      ctx.restore()

      drawCenterWatermark(ctx, wmImg, logoImg, cx + cw / 2, cy + ch / 2, cw, st)

      // Keep text strictly <= 405*k wide so it never crosses into circular portrait halo at x = 553*k!
      const safeQuoteW = 408 * k
      ctx.save()
      ctx.fillStyle = '#d97706'; ctx.font = `700 ${110 * k}px Georgia, serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillText('“', cx + 46 * k, cy + 52 * k)
      ctx.fillStyle = '#1f2937'; ctx.font = FONT(400, 27 * k)
      drawWrappedText(ctx, st.description, cx + 52 * k, cy + 150 * k, safeQuoteW, 43 * k, 'left')

      ctx.fillStyle = st.themeColor; drawFittedText(ctx, st.recipientName, cx + 52 * k, cy + ch - 160 * k, safeQuoteW, 30, 700, k, 'left', 'top', 16)
      ctx.fillStyle = '#52525b'; ctx.font = FONT(400, 21 * k)
      drawWrappedText(ctx, st.courseTitle, cx + 52 * k, cy + ch - 114 * k, safeQuoteW, 28 * k, 'left')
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
      ctx.fillStyle = '#ffffff'
      drawFittedText(ctx, st.bottomTag || '#CPIHighTechClub', 76 * k + lw / 2, barY + barH / 2 + 1 * k, lw - 32 * k, 22, 700, k, 'center', 'middle', 12)
      ctx.fillStyle = st.themeColor
      drawFittedText(ctx, st.bottomHandles || st.clubSlogan, 76 * k + lw + (barW - lw) / 2, barY + barH / 2 + 1 * k, barW - lw - 40 * k, 20, 700, k, 'center', 'middle', 11)
      ctx.restore()
      return
    }

    if (st.testiDesign === 'geometric') {
      const k = w / 1240
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
      drawGeometricDocumentHeader(ctx, w, h, k, st, wmImg, logoImg, st.docTitle || 'প্রত্যয়নপত্র / TESTIMONIAL')

      ctx.save()
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      if (st.issueId.trim()) {
        ctx.fillStyle = '#64748b'; ctx.font = FONT(500, 18 * k)
        ctx.fillText(`স্মারক নং: ${st.issueId}`, 118 * k, 422 * k)
      }
      const startY = st.issueId.trim() ? 482 * k : 442 * k
      ctx.fillStyle = '#0f172a'; ctx.font = FONT(700, 38 * k); ctx.fillText(st.recipientName, 118 * k, startY)
      ctx.fillStyle = '#475569'; ctx.font = FONT(500, 22 * k); ctx.fillText(st.courseTitle, 118 * k, startY + 54 * k)

      ctx.fillStyle = '#1e293b'; ctx.font = FONT(400, 26 * k)
      drawWrappedText(ctx, st.description, 118 * k, startY + 120 * k, w - 236 * k, 46 * k, 'left')

      const footY = h - 255 * k
      ctx.fillStyle = '#334155'; ctx.font = FONT(700, 21 * k); ctx.fillText(`তারিখ: ${st.dateText}`, 118 * k, footY + 95 * k)
      drawSignature(ctx, sig1Img, w - 418 * k, footY - 30 * k, 300 * k, 155 * k, st.signer1Name, st.signer1Role, '#0f172a', 'center', k)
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
      ctx.fillStyle = st.themeColor; drawFittedText(ctx, st.recipientName, 100 * k, bodyStart + 125 * k, w - 200 * k, 36, 700, k, 'left', 'top', 18)
      ctx.fillStyle = '#334155'; drawFittedText(ctx, st.courseTitle, 100 * k, bodyStart + 178 * k, w - 200 * k, 23, 700, k, 'left', 'top', 14)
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

    ctx.textAlign = 'left'; ctx.fillStyle = st.themeColor; drawFittedText(ctx, st.recipientName, 100 * k, 430 * k, w - 200 * k, 42, 700, k, 'left', 'top', 20)
    ctx.fillStyle = '#18181b'; drawFittedText(ctx, st.courseTitle, 100 * k, 488 * k, w - 200 * k, 24, 700, k, 'left', 'top', 14)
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
    ctx.fillStyle = '#111827'; ctx.font = FONT(700, 36 * k); ctx.fillText(heading, w / 2, bodyStart + 48 * k)
    const hw = ctx.measureText(heading).width
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.6 * k
    ctx.beginPath(); ctx.moveTo(w / 2 - hw / 2 - 4 * k, bodyStart + 94 * k); ctx.lineTo(w / 2 + hw / 2 + 4 * k, bodyStart + 94 * k); ctx.stroke()

    let textTop = bodyStart + 146 * k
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
    const noticeBadge = !st.docTitle.trim() || st.docTitle.trim() === 'নোটিশ' ? 'জরুরি বিজ্ঞপ্তি' : st.docTitle.trim()
    drawGeometricDocumentHeader(ctx, w, h, k, st, wmImg, logoImg, noticeBadge)

    ctx.save()
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    if (st.issueId.trim()) {
      ctx.fillStyle = '#64748b'; ctx.font = FONT(500, 18 * k)
      ctx.fillText(`স্মারক নং: ${st.issueId}`, 118 * k, 422 * k)
    }
    let bodyY = st.issueId.trim() ? 482 * k : 442 * k
    if (st.courseTitle.trim()) {
      ctx.fillStyle = '#111827'; ctx.font = FONT(700, 34 * k)
      bodyY += drawWrappedText(ctx, st.courseTitle, 118 * k, bodyY, w - 236 * k, 46 * k, 'left') + 28 * k
    }

    ctx.fillStyle = '#334155'; ctx.font = FONT(400, 25 * k)
    drawWrappedText(ctx, st.description, 118 * k, bodyY, w - 236 * k, 44 * k, 'left')

    const footY = h - 255 * k
    ctx.fillStyle = '#334155'; ctx.font = FONT(700, 21 * k); ctx.fillText(`তারিখ: ${st.dateText}`, 118 * k, footY + 95 * k)
    drawSignature(ctx, sig1Img, w - 418 * k, footY - 30 * k, 300 * k, 155 * k, st.signer1Name, st.signer1Role, '#0f172a', 'center', k)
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

    // Sleek Urgent Badge with Flaticon Megaphone on top-right
    const badgeLabel = (st.docTitle || 'জরুরি বিজ্ঞপ্তি').trim()
    ctx.font = FONT(700, 23 * k)
    const badgeW = Math.max(250 * k, Math.min(360 * k, ctx.measureText(badgeLabel).width + 104 * k))
    const badgeH = 62 * k, bx = w - 84 * k - badgeW, by = 96 * k
    roundRectPath(ctx, bx, by, badgeW, badgeH, 31 * k)
    ctx.fillStyle = st.themeColor; ctx.fill()
    drawFlaticon(ctx, 'megaphone', bx + 40 * k, by + badgeH / 2, 26 * k, '#ffffff')
    ctx.fillStyle = '#ffffff'
    drawFittedText(ctx, badgeLabel, bx + 70 * k, by + badgeH / 2 + 1 * k, badgeW - 92 * k, 23, 700, k, 'left', 'middle', 14)

    const headMaxW = bx - tx - 26 * k
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    ctx.fillStyle = st.themeColor; drawFittedText(ctx, st.clubName, tx, ly + 16 * k, headMaxW, 32, 700, k, 'left', 'top', 17)
    ctx.fillStyle = '#475569'; drawFittedText(ctx, st.clubSlogan, tx, ly + 64 * k, headMaxW, 19, 400, k, 'left', 'top', 12)
    ctx.fillStyle = '#64748b'; drawFittedText(ctx, [st.clubAddress.trim(), st.clubEmail.trim()].filter(Boolean).join('  •  '), tx, ly + 94 * k, headMaxW, 17, 400, k, 'left', 'top', 11)

    // Clean divider + Metadata row
    ctx.fillStyle = st.themeColor; ctx.fillRect(84 * k, 254 * k, w - 168 * k, 4 * k)
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(84 * k, 262 * k, w - 168 * k, 1.5 * k)

    ctx.textBaseline = 'top'; ctx.fillStyle = '#334155'; ctx.font = FONT(700, 20 * k)
    ctx.textAlign = 'left'; ctx.fillText(`তারিখঃ  ${st.dateText}`, 84 * k, 302 * k)
    if (st.issueId.trim()) {
      ctx.textAlign = 'right'; ctx.fillText(`স্মারক নংঃ  ${st.issueId}`, w - 84 * k, 302 * k)
    }
    ctx.restore()

    // Center Watermark behind open writing canvas
    drawCenterWatermark(ctx, wmImg, logoImg, w / 2, h * 0.57, Math.min(w, h), st)

    // Open Editorial Writing Area with clean Subject Callout Bar
    ctx.save()
    let bodyY = 380 * k
    if (st.courseTitle.trim()) {
      ctx.font = FONT(700, 26 * k)
      const subLines = wrapText(ctx, `বিষয়ঃ  ${st.courseTitle}`, w - 228 * k)
      const subTextH = subLines.length * 36 * k
      const subBoxH = Math.max(84 * k, subTextH + 40 * k)
      ctx.save()
      roundRectPath(ctx, 84 * k, 372 * k, w - 168 * k, subBoxH, 10 * k)
      ctx.fillStyle = tintHex(st.themeColor, 0.94); ctx.fill()
      ctx.clip()
      ctx.fillStyle = st.themeColor; ctx.fillRect(84 * k, 372 * k, 8 * k, subBoxH)
      ctx.restore()
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'
      ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 26 * k)
      drawWrappedText(ctx, `বিষয়ঃ  ${st.courseTitle}`, 114 * k, 394 * k, w - 228 * k, 36 * k, 'left')
      bodyY = 372 * k + subBoxH + 34 * k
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
  ctx.fillStyle = '#64748b'; ctx.font = FONT(400, 19 * k); ctx.fillText([st.clubSlogan.trim(), st.clubAddress.trim(), st.clubEmail.trim()].filter(Boolean).join('  •  '), w / 2, headTop + 48 * k)

  const ruleY = headTop + 92 * k
  ctx.fillStyle = '#18181b'; ctx.fillRect(100 * k, ruleY, w - 200 * k, 4 * k)
  ctx.fillStyle = st.themeColor; ctx.fillRect(100 * k, ruleY + 8 * k, w - 200 * k, 2 * k)

  roundRectPath(ctx, w / 2 - 170 * k, ruleY + 56 * k, 340 * k, 54 * k, 27 * k)
  ctx.fillStyle = st.themeColor; ctx.fill()
  ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle'; ctx.font = FONT(700, 26 * k)
  ctx.fillText(st.docTitle || 'অফিসিয়াল নোটিশ', w / 2, ruleY + 84 * k)

  ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = '#334155'; ctx.font = FONT(700, 20 * k)
  if (st.issueId.trim()) ctx.fillText(`স্মারক নং: ${st.issueId}`, 100 * k, ruleY + 158 * k)
  ctx.textAlign = 'right'; ctx.fillText(`তারিখ: ${st.dateText}`, w - 100 * k, ruleY + 158 * k)

  let offY = ruleY + 218 * k
  if (st.courseTitle.trim()) {
    ctx.textAlign = 'left'; ctx.fillStyle = '#111827'; ctx.font = FONT(700, 27 * k)
    offY += drawWrappedText(ctx, `বিষয়: ${st.courseTitle}`, 100 * k, offY, w - 200 * k, 38 * k, 'left') + 26 * k
  }
  ctx.textAlign = 'left'; ctx.fillStyle = '#27272a'; ctx.font = FONT(400, 25 * k)
  drawWrappedText(ctx, st.description, 100 * k, offY, w - 200 * k, 44 * k, 'left')

  drawSignature(ctx, sig2Img, 110 * k, h - 300 * k, 290 * k, 155 * k, st.signer2Name, st.signer2Role, '#18181b', 'center', k)
  drawSignature(ctx, sig1Img, w - 400 * k, h - 300 * k, 290 * k, 155 * k, st.signer1Name, st.signer1Role, '#18181b', 'center', k)
  ctx.restore()
}

const DEFAULT_TITLES: Record<AssetCategory, { docTitle: string; docSubtitle: string; introLabel: string; sealText: string }> = {
  certificate: { docTitle: 'সনদপত্র', docSubtitle: '', introLabel: 'এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,', sealText: 'BEST AWARD' },
  testimonial: { docTitle: 'প্রত্যয়নপত্র / TESTIMONIAL', docSubtitle: '', introLabel: '', sealText: 'VERIFIED' },
  notice: { docTitle: 'নোটিশ', docSubtitle: '', introLabel: '', sealText: 'OFFICIAL' },
}

const ASSETS_DRAFT_KEY = 'cpithc_assets_draft_v1'

export function Assets() {
  useSEO({ title: 'অফিশিয়াল ডকুমেন্ট ও সনদ তৈরি', noindex: true })
  const [authState, setAuthState] = useState<'load' | 'login' | 'ok' | 'no'>('load')
  const [loginErr, setLoginErr] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const [showPw, setShowPw] = useState(false)

  useEffect(() => {
    (async () => {
      const me = localStorage.getItem('tk') ? await api('/auth/me').catch(() => null) : null
      if (!me) { setAuthState('login'); return }
      setAuthState(me.role === 'admin' ? 'ok' : 'no')
    })()
  }, [])

  const cachedSite = readSiteCache()
  const todayBn = new Date().toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' })

  const createDefaultState = (logo = cachedSite?.logo || cachedSite?.favicon || '/default-logo.webp'): AssetState => ({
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
    clubEmail: 'cpihtc@gmail.com',
    logoUrl: logo,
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
    qrPosition: 'auto',
    bottomTag: '',
    bottomHandles: '',
  })

  const [st, setSt] = useState<AssetState>(() => {
    const d = loadDraft(ASSETS_DRAFT_KEY, createDefaultState())
    return {
      ...d,
      introLabel: d.introLabel === 'THIS CERTIFICATE IS PRESENTED TO' ? 'এই মর্মে প্রত্যয়ন করা যাচ্ছে যে,' : d.introLabel,
      docSubtitle: d.docSubtitle === 'OF ACHIEVEMENT' ? '' : d.docSubtitle,
    }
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
  const [csvRows, setCsvRows] = useState<CsvCertRow[]>([])
  const [csvIdx, setCsvIdx] = useState(0)
  const [csvName, setCsvName] = useState('')
  const [bulkBusy, setBulkBusy] = useState<'png' | 'jpg' | 'pdf-zip' | 'pdf-all' | null>(null)
  const [bulkProg, setBulkProg] = useState<{ done: number; total: number } | null>(null)

  const set = <K extends keyof AssetState>(k: K, v: AssetState[K]) => setSt(prev => ({ ...prev, [k]: v }))

  const mergeCsvRow = (row?: CsvCertRow, idx?: number): AssetState => {
    if (!row) return st
    const nextIssue = row.issueId?.trim() || (st.issueId.trim() && typeof idx === 'number' ? `${st.issueId.trim()}-${idx + 1}` : getEffectiveCertId('', row.recipientName, row.courseTitle ?? st.courseTitle, idx))
    return {
      ...st,
      recipientName: row.recipientName || st.recipientName,
      courseTitle: row.courseTitle ?? st.courseTitle,
      description: row.description ?? st.description,
      issueId: nextIssue,
      dateText: row.dateText ?? st.dateText,
      sealText: row.sealText ?? st.sealText,
    }
  }

  const activeRenderState = st.category === 'certificate' && csvRows[csvIdx] ? mergeCsvRow(csvRows[csvIdx], csvIdx) : st
  const activeCertId = activeRenderState.category === 'certificate'
    ? getEffectiveCertId(activeRenderState.issueId, activeRenderState.recipientName, activeRenderState.courseTitle, csvRows.length ? csvIdx : undefined)
    : ''

  const switchCategory = (cat: AssetCategory) => {
    setSt(prev => ({ ...prev, category: cat, ...DEFAULT_TITLES[cat] }))
  }

  const resetDesign = () => {
    clearDraft(ASSETS_DRAFT_KEY)
    setCsvRows([])
    setCsvIdx(0)
    setCsvName('')
    setSt(createDefaultState())
    toast('ডিফল্ট ডিজাইন ফিরিয়ে আনা হয়েছে')
  }

  useEffect(() => {
    const t = setTimeout(() => {
      saveDraft(ASSETS_DRAFT_KEY, st, ['logoUrl', 'logo2Url', 'watermarkUrl', 'photoUrl', 'sig1Url', 'sig2Url'])
    }, 250)
    return () => clearTimeout(t)
  }, [st])

  useEffect(() => {
    ensureAssetsFonts().then(() => setFontsReady(true)).catch(() => setFontsReady(true))

    api('/site', { force: true }).then(d => {
      const liveLogo = d?.logo || d?.favicon || ''
      if (liveLogo) {
        setSt(prev => (!prev.logoUrl || prev.logoUrl === '/default-logo.webp' ? { ...prev, logoUrl: liveLogo } : prev))
      }
    }).catch(() => { })
  }, [])

  useEffect(() => { let ok = true; loadImage(st.logoUrl).then(i => ok && setLogoImg(i)); return () => { ok = false } }, [st.logoUrl])
  useEffect(() => { let ok = true; loadImage(st.logo2Url).then(i => ok && setLogo2Img(i)); return () => { ok = false } }, [st.logo2Url])
  useEffect(() => { let ok = true; loadImage(st.watermarkUrl).then(i => ok && setWmImg(i)); return () => { ok = false } }, [st.watermarkUrl])
  useEffect(() => { let ok = true; loadImage(st.photoUrl).then(i => ok && setPhotoImg(i)); return () => { ok = false } }, [st.photoUrl])
  useEffect(() => { let ok = true; loadImage(st.sig1Url).then(i => ok && setSig1Img(i)); return () => { ok = false } }, [st.sig1Url])
  useEffect(() => { let ok = true; loadImage(st.sig2Url).then(i => ok && setSig2Img(i)); return () => { ok = false } }, [st.sig2Url])

  useEffect(() => {
    if (authState !== 'ok' || !previewRef.current) return
    renderAsset(previewRef.current, activeRenderState, logoImg, logo2Img, wmImg, photoImg, sig1Img, sig2Img, false)
  }, [authState, st, csvRows, csvIdx, logoImg, logo2Img, wmImg, photoImg, sig1Img, sig2Img, fontsReady])

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>, key: 'logoUrl' | 'logo2Url' | 'watermarkUrl' | 'photoUrl' | 'sig1Url' | 'sig2Url', msg: string) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return
    try { set(key, await readAsDataUrl(file)); toast(msg) } catch { toast('ছবি লোড করা যায়নি') }
  }

  const pickCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return
    try {
      const txt = await file.text()
      const rows = parseCsvRows(txt)
      if (!rows.length) {
        toast('CSV ফাইলে প্রাপকের নাম পাওয়া যায়নি')
        return
      }
      setCsvRows(rows)
      setCsvIdx(0)
      setCsvName(file.name)
      toast(`মোট ${rows.length.toLocaleString('bn-BD')}টি সার্টিফিকেট লোড হয়েছে`)
    } catch {
      toast('CSV ফাইল পড়া যায়নি')
    }
  }

  const ensureExportAssets = async () => {
    await ensureAssetsFonts()
    return Promise.all([
      logoImg ? Promise.resolve(logoImg) : loadImage(st.logoUrl),
      logo2Img ? Promise.resolve(logo2Img) : loadImage(st.logo2Url),
      wmImg ? Promise.resolve(wmImg) : loadImage(st.watermarkUrl),
      photoImg ? Promise.resolve(photoImg) : loadImage(st.photoUrl),
      sig1Img ? Promise.resolve(sig1Img) : loadImage(st.sig1Url),
      sig2Img ? Promise.resolve(sig2Img) : loadImage(st.sig2Url),
    ])
  }

  const registerCertificatesInDb = async (states: AssetState[]) => {
    const items = states
      .filter(s => s.recipientName.trim())
      .map(s => ({
        cert_id: getEffectiveCertId(s.issueId, s.recipientName, s.courseTitle),
        recipient_name: s.recipientName.trim(),
        course_title: s.courseTitle.trim(),
        description: s.description.trim(),
        date_text: s.dateText.trim(),
        design: s.certDesign,
        signer1_name: s.signer1Name.trim(),
        signer1_role: s.signer1Role.trim(),
        signer2_name: s.signer2Name.trim(),
        signer2_role: s.signer2Role.trim(),
      }))
    if (!items.length) return
    try {
      await api('/admin/certificates/issue', { method: 'POST', body: { items } })
    } catch {
      toast('সার্টিফিকেট ডাটাবেসে সেভ করা যায়নি — লগইন বা নেটওয়ার্ক পরীক্ষা করুন')
    }
  }

  const downloadAsset = async (fmt: 'png' | 'jpg' | 'pdf') => {
    setBusy(fmt)
    try {
      const renderState = activeRenderState.category === 'certificate' && activeRenderState.recipientName.trim()
        ? { ...activeRenderState, issueId: activeCertId }
        : activeRenderState
      if (renderState.category === 'certificate' && renderState.recipientName.trim()) {
        await registerCertificatesInDb([renderState])
      }
      const [fLogo, fLogo2, fWm, fPhoto, fSig1, fSig2] = await ensureExportAssets()
      const cv = document.createElement('canvas')
      renderAsset(cv, renderState, fLogo, fLogo2, fWm, fPhoto, fSig1, fSig2, true)
      const base = `cpi-htc-${st.category}-${Date.now()}`

      if (fmt === 'pdf') {
        const { jsPDF } = await import('jspdf')
        const dataUrl = cv.toDataURL('image/jpeg', 0.95)
        const pdf = new jsPDF({ orientation: cv.width > cv.height ? 'landscape' : 'portrait', unit: 'pt', format: [cv.width * 0.24, cv.height * 0.24] })
        pdf.addImage(dataUrl, 'JPEG', 0, 0, cv.width * 0.24, cv.height * 0.24)
        triggerBlobDownload(pdf.output('blob'), `${base}.pdf`)
      } else {
        const mime = fmt === 'png' ? 'image/png' : 'image/jpeg'
        const blob = await new Promise<Blob | null>(res => cv.toBlob(res, mime, fmt === 'jpg' ? 0.96 : undefined))
        if (!blob) throw new Error('export failed')
        triggerBlobDownload(blob, `${base}.${fmt}`)
      }
      toast(`${fmt.toUpperCase()} ডাউনলোড শুরু হয়েছে`)
    } catch (err) {
      console.error(err)
      toast('ডাউনলোড তৈরি করা যায়নি')
    } finally {
      setBusy(null)
    }
  }

  const downloadBulk = async (mode: 'png' | 'jpg' | 'pdf-zip' | 'pdf-all') => {
    if (!csvRows.length) return
    setBulkBusy(mode)
    setBulkProg({ done: 0, total: csvRows.length })
    try {
      const mergedList = csvRows.map((row, idx) => mergeCsvRow(row, idx))
      await registerCertificatesInDb(mergedList)
      const [fLogo, fLogo2, fWm, fPhoto, fSig1, fSig2] = await ensureExportAssets()
      const cv = document.createElement('canvas')

      if (mode === 'pdf-all') {
        const { jsPDF } = await import('jspdf')
        let pdf: InstanceType<typeof jsPDF> | null = null
        for (let i = 0; i < mergedList.length; i++) {
          renderAsset(cv, mergedList[i], fLogo, fLogo2, fWm, fPhoto, fSig1, fSig2, true)
          const dataUrl = cv.toDataURL('image/jpeg', 0.94)
          const pw = cv.width * 0.24, ph = cv.height * 0.24
          if (!pdf) {
            pdf = new jsPDF({ orientation: cv.width > cv.height ? 'landscape' : 'portrait', unit: 'pt', format: [pw, ph] })
          } else {
            pdf.addPage([pw, ph], cv.width > cv.height ? 'landscape' : 'portrait')
          }
          pdf.addImage(dataUrl, 'JPEG', 0, 0, pw, ph)
          setBulkProg({ done: i + 1, total: mergedList.length })
          await new Promise(r => setTimeout(r, 0))
        }
        if (pdf) triggerBlobDownload(pdf.output('blob'), `cpi-htc-certificates-${mergedList.length}.pdf`)
        toast(`${mergedList.length.toLocaleString('bn-BD')}টি সার্টিফিকেট PDF ডাউনলোড শুরু হয়েছে`)
        return
      }

      const jsPdfMod = mode === 'pdf-zip' ? await import('jspdf') : null
      const entries: { name: string; data: Uint8Array }[] = []
      const ext = mode === 'pdf-zip' ? 'pdf' : mode

      for (let i = 0; i < mergedList.length; i++) {
        const rowState = mergedList[i]
        renderAsset(cv, rowState, fLogo, fLogo2, fWm, fPhoto, fSig1, fSig2, true)
        const safeName = (rowState.recipientName || `certificate-${i + 1}`).replace(/[\\/:*?"<>|]/g, '-').slice(0, 60)
        const fname = `${String(i + 1).padStart(3, '0')}-${safeName}.${ext}`
        let buf: ArrayBuffer
        if (mode === 'pdf-zip' && jsPdfMod) {
          const dataUrl = cv.toDataURL('image/jpeg', 0.94)
          const pw = cv.width * 0.24, ph = cv.height * 0.24
          const pdf = new jsPdfMod.jsPDF({ orientation: cv.width > cv.height ? 'landscape' : 'portrait', unit: 'pt', format: [pw, ph] })
          pdf.addImage(dataUrl, 'JPEG', 0, 0, pw, ph)
          buf = await pdf.output('blob').arrayBuffer()
        } else {
          const mime = mode === 'png' ? 'image/png' : 'image/jpeg'
          const blob = await new Promise<Blob | null>(res => cv.toBlob(res, mime, mode === 'jpg' ? 0.95 : undefined))
          if (!blob) throw new Error('export failed')
          buf = await blob.arrayBuffer()
        }
        entries.push({ name: fname, data: new Uint8Array(buf) })
        setBulkProg({ done: i + 1, total: csvRows.length })
        await new Promise(r => setTimeout(r, 0))
      }

      triggerBlobDownload(createZipBlob(entries), `cpi-htc-certificates-${csvRows.length}-${ext}.zip`)
      toast(`${csvRows.length.toLocaleString('bn-BD')}টি সার্টিফিকেট ZIP ডাউনলোড শুরু হয়েছে`)
    } catch (err) {
      console.error(err)
      toast('বাল্ক সার্টিফিকেট তৈরি করা যায়নি')
    } finally {
      setBulkBusy(null)
      setBulkProg(null)
    }
  }

  const submitLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoginBusy(true)
    setLoginErr('')
    const d = new FormData(e.currentTarget)
    try {
      const r = await api('/auth/login', { method: 'POST', body: { email: String(d.get('email')), password: String(d.get('password')) } })
      localStorage.setItem('tk', r.token)
      const me = await api('/auth/me').catch(() => null)
      setAuthState(me?.role === 'admin' ? 'ok' : 'no')
    } catch (er: any) {
      const msg = er?.message
      setLoginErr(msg && msg !== 'ত্রুটি হয়েছে' ? msg : 'সার্ভারের সাথে সংযোগ করা যাচ্ছে না বা তথ্য সঠিক নয়।')
    } finally {
      setLoginBusy(false)
    }
  }

  const logoutAssets = () => {
    localStorage.removeItem('tk')
    setAuthState('login')
  }

  if (authState === 'load') return <p className="p-10 text-center">লোড হচ্ছে…</p>
  if (authState === 'no') {
    return (
      <div className="min-h-screen grid place-items-center px-4">
        <div className="text-center space-y-3 border border-line bg-white p-6">
          <p>আপনার এই স্টুডিওতে প্রবেশের অনুমতি নেই।</p>
          <button type="button" className="btn" onClick={logoutAssets}>অন্য অ্যাকাউন্টে প্রবেশ করুন</button>
        </div>
      </div>
    )
  }
  if (authState === 'login') {
    return (
      <div className="min-h-screen bg-off/60 grid place-items-center px-4">
        <form onSubmit={submitLogin} className="w-full max-w-sm bg-white border-t-4 border-red border-x border-b border-line p-6 space-y-4">
          <Link to="/" className="block text-center text-lg font-bold text-red leading-snug">{st.clubName}</Link>
          <h1 className="text-center text-lg font-bold flex items-center justify-center gap-2">
            <Fi n="lock" c="text-red" />অফিশিয়াল ডকুমেন্ট স্টুডিও প্রবেশ
          </h1>
          <p className="text-xs text-mute text-center">সার্টিফিকেট ও নোটিশ তৈরির জন্য অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিন।</p>
          <label className="block text-sm">
            ইমেইল
            <input name="email" type="email" required className="inp mt-1" autoComplete="email" />
          </label>
          <label className="block text-sm">
            পাসওয়ার্ড
            <div className="relative mt-1">
              <input name="password" type={showPw ? 'text' : 'password'} required className="inp pr-10" autoComplete="current-password" />
              <button type="button" aria-label={showPw ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'} onClick={() => setShowPw(!showPw)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mute hover:text-ink">
                <Fi n={showPw ? 'eye-crossed' : 'eye'} />
              </button>
            </div>
          </label>
          {loginErr && <p role="alert" className="text-red text-sm">{loginErr}</p>}
          <button className="btn w-full inline-flex items-center justify-center gap-1.5" disabled={loginBusy}>
            <Fi n="arrow-right-to-bracket" />{loginBusy ? 'অপেক্ষা করুন…' : 'প্রবেশ করুন'}
          </button>
          <div className="text-center text-xs text-mute pt-1">
            <Link to="/" className="hover:underline">মূল পোর্টালে ফিরুন</Link>
          </div>
        </form>
      </div>
    )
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
            <button type="button" onClick={resetDesign} className="px-3 py-1.5 text-xs sm:text-sm border border-line bg-white hover:border-red inline-flex items-center gap-1.5">
              <Fi n="trash" />রিসেট
            </button>
            <button type="button" onClick={logoutAssets} className="px-3 py-1.5 text-xs sm:text-sm border border-line bg-white hover:border-red inline-flex items-center gap-1.5">
              <Fi n="sign-out-alt" />লগআউট
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 lg:sticky lg:top-4 space-y-3 min-w-0">
          <div className="bg-white border border-line p-2 sm:p-3 shadow-sm">
            <canvas ref={previewRef} className="w-full h-auto block border border-line bg-white" />
          </div>
          {st.category === 'certificate' && csvRows.length > 0 && (
            <div className="bg-white border border-red/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#0D5D20]">CSV প্রিভিউ ({csvIdx + 1}/{csvRows.length}): {csvRows[csvIdx]?.recipientName}</span>
              <div className="flex items-center gap-1.5">
                <button type="button" disabled={csvIdx <= 0} onClick={() => setCsvIdx(i => Math.max(0, i - 1))} className="px-2 py-0.5 border border-line bg-white disabled:opacity-40">পূর্ববর্তী</button>
                <button type="button" disabled={csvIdx >= csvRows.length - 1} onClick={() => setCsvIdx(i => Math.min(csvRows.length - 1, i + 1))} className="px-2 py-0.5 border border-line bg-white disabled:opacity-40">পরবর্তী</button>
              </div>
            </div>
          )}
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block text-xs">
                <span className="text-mute">ক্লাব স্লোগান</span>
                <input className="inp mt-1 text-sm" value={st.clubSlogan} onChange={e => set('clubSlogan', e.target.value)} />
              </label>
              <label className="block text-xs">
                <span className="text-mute">ইমেইল ঠিকানা</span>
                <input className="inp mt-1 text-sm" value={st.clubEmail} onChange={e => set('clubEmail', e.target.value)} placeholder="cpihtc@gmail.com" />
              </label>
            </div>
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
            {st.category === 'certificate' && (
              <div className="border border-[#0D5D20]/30 bg-[#f0fdf4]/70 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0D5D20]">CSV দিয়ে একসাথে সব সার্টিফিকেট তৈরি ও ডাউনলোড</span>
                  <button type="button" onClick={downloadSampleCsv} className="text-[11px] font-bold text-red underline">নমুনা CSV ডাউনলোড</button>
                </div>
                <p className="text-[11px] text-ink/80">কলাম: <code className="bg-white px-1 border border-line">name</code> (আবশ্যিক), ঐচ্ছিক: <code className="bg-white px-1 border border-line">course</code>, <code className="bg-white px-1 border border-line">id</code>, <code className="bg-white px-1 border border-line">date</code>, <code className="bg-white px-1 border border-line">description</code></p>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="btn text-xs py-1.5 px-3 cursor-pointer inline-flex items-center gap-1.5">
                    <Fi n="folder" />{csvRows.length ? 'অন্য CSV আপলোড' : 'CSV ফাইল আপলোড করুন'}
                    <input type="file" accept=".csv,text/csv" className="hidden" onChange={pickCsv} />
                  </label>
                  {csvRows.length > 0 && (
                    <button type="button" onClick={() => { setCsvRows([]); setCsvIdx(0); setCsvName('') }} className="text-xs text-red font-bold">বাতিল ({csvName})</button>
                  )}
                </div>
                {csvRows.length > 0 && (
                  <div className="space-y-2 pt-1 border-t border-[#0D5D20]/20">
                    <p className="text-xs font-bold text-ink">
                      মোট {csvRows.length.toLocaleString('bn-BD')}টি সার্টিফিকেট প্রস্তুত{bulkProg ? ` — তৈরি হচ্ছে ${bulkProg.done}/${bulkProg.total}…` : ''}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" disabled={bulkBusy !== null} onClick={() => downloadBulk('png')} className="btn text-[11px] py-1.5 font-bold disabled:opacity-60">
                        {bulkBusy === 'png' ? 'তৈরি হচ্ছে…' : 'সব PNG (ZIP)'}
                      </button>
                      <button type="button" disabled={bulkBusy !== null} onClick={() => downloadBulk('jpg')} className="btn2 bg-white text-[11px] py-1.5 font-bold disabled:opacity-60">
                        {bulkBusy === 'jpg' ? 'তৈরি হচ্ছে…' : 'সব JPG (ZIP)'}
                      </button>
                      <button type="button" disabled={bulkBusy !== null} onClick={() => downloadBulk('pdf-zip')} className="btn2 bg-white text-[11px] py-1.5 font-bold disabled:opacity-60">
                        {bulkBusy === 'pdf-zip' ? 'তৈরি হচ্ছে…' : 'সব PDF (ZIP)'}
                      </button>
                      <button type="button" disabled={bulkBusy !== null} onClick={() => downloadBulk('pdf-all')} className="btn2 bg-white text-[11px] py-1.5 font-bold disabled:opacity-60">
                        {bulkBusy === 'pdf-all' ? 'তৈরি হচ্ছে…' : '১টি PDF-এ সবগুলো'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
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
            {st.category === 'certificate' && (
              <div className="space-y-2 pt-1">
                <div className="border border-line p-2.5 bg-off space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">QR কোড অপশন ও অবস্থান (সেভ থাকবে)</span>
                    <span className="text-[10px] text-mute">চাইলে QR ব্যবহার বা বাদ দিন</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {([
                      ['auto', 'স্বয়ংক্রিয়'],
                      ['middle', 'মাঝখানে'],
                      ['side', 'ডান পাশে'],
                      ['off', 'QR বাদ দিন'],
                    ] as const).map(([val, label]) => {
                      const active = (st.qrPosition || 'auto') === val
                      const cls = active
                        ? (val === 'off' ? 'bg-red text-white border-red' : 'bg-[#0D5D20] text-white border-[#0D5D20]')
                        : 'bg-white text-ink border-line hover:bg-off'
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => set('qrPosition', val)}
                          className={'py-1.5 px-2 text-xs font-bold border ' + cls}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div className="text-[11px] bg-off border border-line px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span>{(st.qrPosition || 'auto') === 'off' ? 'সনদ নং (QR বন্ধ)' : 'QR যাচাই আইডি'}: <strong className="text-[#0D5D20]">{activeCertId}</strong></span>
                  <Link to={`/verify/${encodeURIComponent(activeCertId)}`} target="_blank" className="text-red font-bold hover:underline">যাচাই পেজ দেখুন</Link>
                </div>
              </div>
            )}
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
