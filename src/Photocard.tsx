import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './assets.css'
import { api, Fi, toast, useSEO, primeCache, loadDraft, saveDraft, clearDraft } from './lib'
import { readSiteCache } from './Ads'
import {
  BANNER_PRESETS,
  CardState,
  TEMPLATES,
  THEMES,
  TemplateGroup,
} from './photocardTypes'
import {
  FONT,
  drawCoverPhoto,
  drawFittedBoxText,
  drawFittedLine,
  drawLogoOrText,
  ensureNoirritFonts,
  isLightHex,
  renderHeadlineBlock,
  roundRectPath,
} from './photocardShared'
import { isNewBannerTemplate, renderBannerTemplate } from './photocardBanners'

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

function renderPhotocard(
  canvas: HTMLCanvasElement,
  size: number,
  st: CardState,
  logoImg: HTMLImageElement | null,
  photoImg: HTMLImageElement | null,
  cpiLogoImg: HTMLImageElement | null = null
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size
    canvas.height = size
  }
  if (isNewBannerTemplate(st.template) && renderBannerTemplate(ctx, size, st, logoImg, photoImg, cpiLogoImg)) {
    return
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
      roundRectPath(ctx, 76 * k, 52 * k, 500 * k, 76 * k, 16 * k)
      ctx.fillStyle = 'rgba(255,255,255,0.95)'
      ctx.fill()
      drawLogoOrText(ctx, logoImg, st.logoText, 94 * k, 60 * k, 464 * k, 60 * k, k, st.themeColor, 'left')
      ctx.restore()
    }
    if (st.dateText.trim()) {
      ctx.save()
      ctx.font = FONT(700, 22 * k)
      const dw = Math.min(340 * k, ctx.measureText(st.dateText).width + 44 * k)
      roundRectPath(ctx, size - 76 * k - dw, 66 * k, dw, 48 * k, 24 * k)
      ctx.fillStyle = 'rgba(255,255,255,0.14)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 1.5 * k
      ctx.stroke()
      drawFittedLine(ctx, st.dateText, size - 76 * k - dw / 2, 91 * k, dw - 28 * k, 22, 700, '#ffffff', 'center', 'middle', k, 12)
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
    ctx.fillText('“', cardX + 46 * k, cardY + 54 * k)
    ctx.restore()

    // Quote text inside white card (kept clear of right-side circular portrait at x = 550*k!)
    const safeQuoteW = Math.min(cardW - 116 * k, 412 * k)
    renderHeadlineBlock(ctx, { ...st, headlineSize: Math.min(st.headlineSize, 42) }, cardX + 52 * k, cardY + 150 * k, safeQuoteW, 380 * k, k, { align: 'left', onLightBg: true, shadow: false })

    // Author / Speaker block kept safely left of portrait circle
    const authY = cardY + cardH - 165 * k
    if (st.authorName.trim()) {
      drawFittedLine(ctx, st.authorName.trim(), cardX + 52 * k, authY, safeQuoteW, 30, 700, st.themeColor, 'left', 'top', k, 16)
      if (st.authorRole.trim()) {
        drawFittedBoxText(ctx, st.authorRole.trim(), cardX + 52 * k, authY + 42 * k, safeQuoteW, 88 * k, 21, 13, 400, '#52525b', 'left', 'top', k)
      }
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
    drawCoverPhoto(ctx, photoImg, px, py, pw, ph, st.photoZoom, st.photoX, st.photoY, 'পোর্ট্রেট ছবি', k)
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

    drawFittedLine(ctx, (st.ctaText || st.logoText).trim(), 76 * k + leftBarW / 2, barY + barH / 2 + 1 * k, leftBarW - 28 * k, 23, 700, '#ffffff', 'center', 'middle', k, 12)
    drawFittedLine(ctx, (st.bottomBarText || st.logoText).trim(), 76 * k + leftBarW + (barW - leftBarW) / 2, barY + barH / 2 + 1 * k, barW - leftBarW - 32 * k, 21, 700, st.themeColor, 'center', 'middle', k, 11)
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
      ctx.font = FONT(700, 24 * k)
      const bw = Math.min(370 * k, ctx.measureText(st.dateText).width + 48 * k)
      roundRectPath(ctx, 56 * k, 48 * k, bw, 56 * k, 28 * k)
      ctx.fillStyle = st.accentColor
      ctx.fill()
      drawFittedLine(ctx, st.dateText, 56 * k + bw / 2, 77 * k, bw - 28 * k, 23, 700, '#ffffff', 'center', 'middle', k, 12)
      ctx.restore()
    }
    if (logoImg || st.logoText.trim()) {
      ctx.save()
      roundRectPath(ctx, size - 526 * k, 42 * k, 470 * k, 72 * k, 36 * k)
      ctx.fillStyle = 'rgba(255,255,255,0.94)'
      ctx.fill()
      drawLogoOrText(ctx, logoImg, st.logoText, size - 504 * k, 49 * k, 426 * k, 58 * k, k, st.themeColor, 'left')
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
    drawLogoOrText(ctx, logoImg, st.logoText, 64 * k, 33 * k, 580 * k, 70 * k, k, st.themeColor, 'left')
    if (st.dateText.trim()) {
      drawFittedLine(ctx, st.dateText, size - 64 * k, 68 * k, 340 * k, 24, 700, '#52525b', 'right', 'middle', k, 13)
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
    drawCoverPhoto(ctx, photoImg, fx, fy, fw, fh, st.photoZoom, st.photoX, st.photoY, 'এখানে সংবাদের মূল ছবি বসবে', k)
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
    drawCoverPhoto(ctx, photoImg, 0, 0, splitX, cardBottom, st.photoZoom, st.photoX, st.photoY, 'সংবাদের ছবি', k)
    ctx.restore()

    // Date pill on photo top-left
    if (st.dateText.trim()) {
      ctx.save()
      ctx.font = FONT(700, 22 * k)
      const bw = Math.min(splitX - 56 * k, ctx.measureText(st.dateText).width + 40 * k)
      roundRectPath(ctx, 28 * k, 32 * k, bw, 48 * k, 24 * k)
      ctx.fillStyle = st.themeColor
      ctx.fill()
      drawFittedLine(ctx, st.dateText, 28 * k + bw / 2, 57 * k, bw - 26 * k, 21, 700, '#ffffff', 'center', 'middle', k, 12)
      ctx.restore()
    }

    // Logo pill top-right
    if (logoImg || st.logoText.trim()) {
      ctx.save()
      roundRectPath(ctx, splitX + 40 * k, 44 * k, size - splitX - 80 * k, 80 * k, 16 * k)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      drawLogoOrText(ctx, logoImg, st.logoText, splitX + 58 * k, 52 * k, size - splitX - 116 * k, 64 * k, k, st.themeColor, 'left')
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
      ctx.font = FONT(700, 24 * k)
      const tw = ctx.measureText(st.ctaText.trim()).width
      const bw = Math.min(size - splitX - 88 * k, Math.max(240 * k, tw + 64 * k))
      roundRectPath(ctx, splitX + 44 * k, ctaY, bw, 48 * k, 24 * k)
      ctx.fillStyle = st.accentColor
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.lineWidth = 2 * k
      ctx.stroke()
      drawFittedLine(ctx, st.ctaText.trim(), splitX + 44 * k + bw / 2, ctaY + 25 * k, bw - 34 * k, 23, 700, '#ffffff', 'center', 'middle', k, 12)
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
    const pillW = 860 * k, pillH = 88 * k, pillX = (size - pillW) / 2, pillY = 64 * k
    ctx.save()
    roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.strokeStyle = st.accentColor
    ctx.lineWidth = 1.8 * k
    ctx.stroke()

    const hasDate = Boolean(st.dateText.trim())
    const hasLogo = Boolean(logoImg || st.logoText.trim())
    const divX = pillX + pillW * 0.36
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
      ctx.font = FONT(700, dFont)
      while (ctx.measureText(st.dateText).width > leftW && dFont > 16 * k) {
        dFont -= 1.5 * k
        ctx.font = FONT(700, dFont)
      }
      ctx.fillStyle = st.themeColor
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(st.dateText, leftX + leftW / 2, pillY + pillH / 2 + 1 * k)
    }
    if (hasLogo) {
      const rightX = hasDate ? divX + 20 * k : pillX + 36 * k
      const rightW = hasDate ? pillX + pillW - divX - 44 * k : pillW - 72 * k
      drawLogoOrText(ctx, logoImg, st.logoText, rightX, pillY + 10 * k, rightW, pillH - 20 * k, k, '#18181b', 'left')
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
    drawCoverPhoto(ctx, photoImg, fx, fy, fw, fh, st.photoZoom, st.photoX, st.photoY, 'এখানে সংবাদের মূল ছবি বসবে', k)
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
    ctx.font = FONT(700, 26 * k)
    const tw = ctx.measureText(st.ctaText.trim()).width
    const bw = Math.max(310 * k, Math.min(780 * k, tw + 80 * k))
    const bx = (size - bw) / 2
    roundRectPath(ctx, bx, ctaY, bw, ctaH, ctaH / 2)
    ctx.fillStyle = st.accentColor
    ctx.fill()
    ctx.strokeStyle = st.template === 'editorial' ? st.themeColor : 'rgba(255,255,255,0.9)'
    ctx.lineWidth = 2.2 * k
    ctx.stroke()
    drawFittedLine(ctx, st.ctaText.trim(), size / 2, ctaY + ctaH / 2 + 1 * k, bw - 42 * k, 24, 700, '#ffffff', 'center', 'middle', k, 12)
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
    ctx.font = FONT(700, bFont)
    while (ctx.measureText(bText).width > maxBW && bFont > 13 * k) {
      bFont -= 1.2 * k
      ctx.font = FONT(700, bFont)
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

const DEFAULT_WEB_LOGO = '/default-logo.webp'
const PHOTOCARD_DRAFT_KEY = 'cpithc_photocard_draft_v1'

export function Photocard() {
  useSEO({ title: 'ফটোকার্ড মেকার', description: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের ফটোকার্ড মেকার।', noindex: true })
  const cachedSite = readSiteCache()
  const initialWebLogo = cachedSite?.logo || cachedSite?.favicon || DEFAULT_WEB_LOGO
  const todayBn = new Date().toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' })

  const createDefaultState = (logo = initialWebLogo): CardState => ({
    template: 'split',
    dateText: todayBn,
    logoUrl: logo,
    logoText: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট\nহাই-টেক ক্লাব',
    photoUrl: '',
    photoZoom: 1,
    photoX: 50,
    photoY: 35,
    headline: 'ক্যাম্পাস সংবাদের জন্য [[কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের]] সাথেই থাকুন',
    headlineSize: 52,
    headlineColor: '#fde047',
    highlightColor: '#ffffff',
    highlightStyle: 'text',
    highlightBg: '#0D5D20',
    authorName: 'সভাপতি / অতিথি বক্তা',
    authorRole: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব',
    ctaText: 'নিউজ লিংক কমেন্টে',
    bottomBarText: 'প্রযুক্তি, দক্ষতা, উদ্ভাবন ও সৃজনশীলতায় আগামীর দিশা • কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব',
    bottomBarColor: '#0D5D20',
    themeColor: '#0D5D20',
    accentColor: '#15803d',
  })

  const LIGHT_BG_TEMPLATES = new Set(['quote', 'editorial', 'milestone', 'congrats', 'heritage-stamp'])
  const normalizeDraftColors = (draft: CardState): CardState => {
    const validTpl = TEMPLATES.some(t => t.id === draft.template) ? draft.template : 'split'
    const isLight = LIGHT_BG_TEMPLATES.has(validTpl)
    let { headlineColor, highlightColor } = draft
    if (isLight && headlineColor.toLowerCase() === '#fde047' && highlightColor.toLowerCase() === '#ffffff') {
      headlineColor = '#0f172a'
      highlightColor = draft.themeColor || '#0D5D20'
    }
    return { ...draft, template: validTpl, headlineColor, highlightColor }
  }

  const [st, setSt] = useState<CardState>(() => normalizeDraftColors(loadDraft(PHOTOCARD_DRAFT_KEY, createDefaultState())))

  const previewRef = useRef<HTMLCanvasElement>(null)
  const headlineRef = useRef<HTMLTextAreaElement>(null)
  const userEditedLogo = useRef(Boolean(st.logoUrl && st.logoUrl !== initialWebLogo))
  const [webLogo, setWebLogo] = useState<string>(initialWebLogo)
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null)
  const [cpiLogoImg, setCpiLogoImg] = useState<HTMLImageElement | null>(null)
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null)
  const [tplGroup, setTplGroup] = useState<TemplateGroup>('all')
  const [fontsReady, setFontsReady] = useState(false)
  const [busy, setBusy] = useState<'png' | 'jpg' | null>(null)

  const set = <K extends keyof CardState>(k: K, v: CardState[K]) => setSt(prev => ({ ...prev, [k]: v }))
  const selectTemplate = (tplId: CardState['template']) => {
    setSt(prev => {
      const toLight = LIGHT_BG_TEMPLATES.has(tplId)
      const next: CardState = { ...prev, template: tplId }
      if (toLight && isLightHex(prev.headlineColor)) {
        next.headlineColor = '#0f172a'
      } else if (!toLight && !isLightHex(prev.headlineColor)) {
        next.headlineColor = '#fde047'
      }
      if (prev.highlightStyle === 'text') {
        if (toLight && isLightHex(prev.highlightColor)) {
          next.highlightColor = prev.themeColor || '#0D5D20'
        } else if (!toLight && !isLightHex(prev.highlightColor)) {
          next.highlightColor = '#ffffff'
        }
      }
      return next
    })
  }

  useEffect(() => {
    ensureNoirritFonts().then(() => setFontsReady(true)).catch(() => setFontsReady(true))
    api('/site', { force: true }).then(d => {
      if (!d) return
      primeCache('/site', d)
      try { localStorage.setItem('tt_site', JSON.stringify(d)) } catch { }
      const liveLogo = d.logo || d.favicon || DEFAULT_WEB_LOGO
      setWebLogo(liveLogo)
      if (!userEditedLogo.current) {
        setSt(prev => (prev.logoUrl === liveLogo ? prev : { ...prev, logoUrl: liveLogo }))
      }
    }).catch(() => { })
  }, [])

  useEffect(() => {
    let ok = true
    loadImage(st.logoUrl).then(img => {
      if (!ok) return
      if (!img && st.logoUrl && st.logoUrl !== DEFAULT_WEB_LOGO && !userEditedLogo.current) {
        setSt(prev => ({ ...prev, logoUrl: DEFAULT_WEB_LOGO }))
        return
      }
      setLogoImg(img)
    })
    return () => { ok = false }
  }, [st.logoUrl])

  useEffect(() => {
    let ok = true
    loadImage(st.photoUrl).then(img => { if (ok) setPhotoImg(img) })
    return () => { ok = false }
  }, [st.photoUrl])

  useEffect(() => {
    const t = setTimeout(() => saveDraft(PHOTOCARD_DRAFT_KEY, st, ['photoUrl', 'logoUrl']), 250)
    return () => clearTimeout(t)
  }, [st])

  const resetDesign = () => {
    clearDraft(PHOTOCARD_DRAFT_KEY)
    userEditedLogo.current = false
    setSt(createDefaultState(webLogo))
    toast('ডিফল্ট ডিজাইন ফিরিয়ে আনা হয়েছে')
  }

  useEffect(() => {
    let ok = true
    loadImage('/cpi-logo.png').then(img => { if (ok) setCpiLogoImg(img) })
    return () => { ok = false }
  }, [])

  useEffect(() => {
    if (!previewRef.current) return
    renderPhotocard(previewRef.current, 1080, st, logoImg, photoImg, cpiLogoImg)
  }, [st, logoImg, photoImg, cpiLogoImg, fontsReady])

  const pickFile = async (e: React.ChangeEvent<HTMLInputElement>, key: 'logoUrl' | 'photoUrl', msg: string) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const url = await readAsDataUrl(file)
      if (key === 'logoUrl') userEditedLogo.current = true
      set(key, url)
      toast(msg)
    } catch {
      toast('ছবি লোড করা যায়নি')
    }
  }

  const toggleHighlightSelection = () => {
    const el = headlineRef.current
    const v = st.headline
    if (!el) return
    const s = el.selectionStart ?? v.length
    const e = el.selectionEnd ?? v.length
    if (s === e) {
      const snippet = '[[হাইলাইট]]'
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
      await ensureNoirritFonts()
      const [freshLogo, freshPhoto, freshCpi] = await Promise.all([
        logoImg ? Promise.resolve(logoImg) : loadImage(st.logoUrl),
        photoImg ? Promise.resolve(photoImg) : loadImage(st.photoUrl),
        cpiLogoImg ? Promise.resolve(cpiLogoImg) : loadImage('/cpi-logo.png'),
      ])
      const cv = document.createElement('canvas')
      renderPhotocard(cv, 3840, st, freshLogo, freshPhoto, freshCpi)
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
      toast(`4K ${fmt.toUpperCase()} (3840×3840) ডাউনলোড শুরু হয়েছে`)
    } catch (err) {
      console.error(err)
      toast('4K ডাউনলোড তৈরি করা যায়নি')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="min-h-screen bg-off/60 overflow-x-clip" style={{ fontFamily: '"Li Ador Noirrit", "IBM Plex Sans Condensed", sans-serif' }}>
      <header className="bg-white border-b-2 border-ink">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold text-red leading-snug">ফটোকার্ড মেকার (4K UHD)</h1>
            <p className="text-xs sm:text-sm text-mute leading-snug">কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব — লগইন ছাড়াই তাৎক্ষণিক নিউজ ফটোকার্ড তৈরি ও 4K ডাউনলোড</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
            <button type="button" onClick={resetDesign} className="btn2 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 bg-white">
              <Fi n="trash" />রিসেট ডিজাইন
            </button>
            <Link to="/" className="btn2 text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 bg-white flex-1 sm:flex-initial">
              <Fi n="home" />মূল পোর্টালে ফিরুন
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 py-4 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        <section className="lg:col-span-6 lg:sticky lg:top-4 self-start space-y-3 min-w-0">
          <div className="bg-white border border-line p-2 sm:p-3 shadow-sm max-w-[440px] lg:max-w-[min(100%,calc(100vh-145px))] mx-auto">
            <canvas ref={previewRef} className="w-full h-auto aspect-square block border border-line bg-white" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 max-w-[440px] lg:max-w-[min(100%,calc(100vh-145px))] mx-auto">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => download4k('png')}
              className="btn w-full text-sm inline-flex items-center justify-center gap-2 font-bold disabled:opacity-60"
            >
              <Fi n="picture" />{busy === 'png' ? '4K তৈরি হচ্ছে…' : '4K PNG ডাউনলোড'}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => download4k('jpg')}
              className="btn2 bg-white w-full text-sm inline-flex items-center justify-center gap-2 font-bold disabled:opacity-60"
            >
              <Fi n="picture" />{busy === 'jpg' ? '4K তৈরি হচ্ছে…' : '4K JPG ডাউনলোড'}
            </button>
          </div>
          <p className="text-[11px] text-mute text-center">আউটপুট রেজোলিউশন: 3840 × 3840 পিক্সেল (Full 4K UHD)</p>
        </section>

        <section className="lg:col-span-6 space-y-4 min-w-0">
          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-1.5">
              <h2 className="font-bold text-base sm:text-lg">০. ব্যানার, ইভেন্ট ও আর্ট ডিজাইন ({TEMPLATES.length}টি)</h2>
              <span className="text-[11px] text-mute">দ্রুত প্রিসেট বা ডিজাইন বেছে নিন</span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-[#0D5D20]">এক-ক্লিকে রেডি প্রিসেট:</p>
              <div className="flex flex-wrap gap-1.5">
                {BANNER_PRESETS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSt(prev => ({ ...prev, ...p.patch }))
                      toast(`“${p.label}” প্রিসেট সেট হয়েছে`)
                    }}
                    className={'px-2.5 py-1 text-xs font-bold border inline-flex items-center gap-1 ' + (st.template === p.patch.template ? 'bg-[#0D5D20] text-white border-[#0D5D20]' : 'bg-off/70 text-ink border-line hover:border-[#0D5D20]')}
                  >
                    <Fi n={p.icon} c="text-[11px]" />{p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {([
                ['all', 'সবগুলো'],
                ['news', 'সংবাদ'],
                ['celebration', 'কমিটি ও বর্ষপূর্তি'],
                ['art', 'দিবস ও রোডম্যাপ'],
              ] as const).map(([gid, gname]) => (
                <button
                  key={gid}
                  type="button"
                  onClick={() => setTplGroup(gid)}
                  className={'px-2 py-1 text-[11px] font-bold border ' + (tplGroup === gid ? 'bg-red text-white border-red' : 'bg-white text-mute border-line hover:text-ink')}
                >
                  {gname}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[290px] overflow-y-auto pr-0.5">
              {TEMPLATES.filter(t => tplGroup === 'all' || t.group === tplGroup).map(tpl => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => selectTemplate(tpl.id)}
                  className={'text-left p-2.5 border transition-colors ' + (st.template === tpl.id ? 'border-red bg-[#f0fdf4]' : 'border-line bg-white hover:border-red/60')}
                >
                  <p className={'text-xs font-bold ' + (st.template === tpl.id ? 'text-red' : 'text-ink')}>{tpl.name}</p>
                  <p className="text-[11px] text-mute leading-tight mt-0.5">{tpl.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base sm:text-lg border-b border-line pb-1.5">১. উপরের তারিখ ও লোগো</h2>
            <label className="block">
              <span className="text-xs text-mute">তারিখ (খালি রাখলে দেখাবে না)</span>
              <input className="inp mt-1 text-sm" value={st.dateText} onChange={e => set('dateText', e.target.value)} placeholder="২৩ মার্চ ২০২৬" />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <label className="block min-w-0">
                <span className="text-xs text-mute block mb-1">লোগো ছবি আপলোড (PNG/JPG)</span>
                <input type="file" accept="image/*" className="block w-full max-w-full text-xs" onChange={e => pickFile(e, 'logoUrl', 'লোগো যোগ হয়েছে')} />
              </label>
              <label className="block min-w-0">
                <span className="text-xs text-mute">লোগোর পাশের লেখা / ক্লাবের নাম (২ লাইনের জন্য এন্টার দিন)</span>
                <textarea rows={2} className="inp mt-1 text-sm leading-snug" value={st.logoText} onChange={e => set('logoText', e.target.value)} placeholder={'কুমিল্লা পলিটেকনিক ইনস্টিটিউট\nহাই-টেক ক্লাব'} />
              </label>
            </div>
            {(st.logoUrl || webLogo) && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-off border border-line px-3 py-2">
                {st.logoUrl ? <img src={st.logoUrl} alt="লোগো" className="h-8 w-auto max-w-[160px] object-contain" /> : <span className="text-xs text-mute">লোগো সরানো হয়েছে</span>}
                <div className="flex items-center gap-3 shrink-0">
                  {st.logoUrl !== webLogo && (
                    <button type="button" onClick={() => { userEditedLogo.current = false; set('logoUrl', webLogo) }} className="text-xs text-[#0D5D20] font-bold hover:underline">
                      ওয়েব লোগো বসান
                    </button>
                  )}
                  {st.logoUrl && (
                    <button type="button" onClick={() => { userEditedLogo.current = true; set('logoUrl', '') }} className="text-red text-xs inline-flex items-center gap-1">
                      <Fi n="trash" />লোগো সরান
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base sm:text-lg border-b border-line pb-1.5">২. মূল ছবি</h2>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="btn cursor-pointer inline-flex items-center justify-center gap-1.5 text-sm w-full sm:w-auto">
                <Fi n="picture" />{st.photoUrl ? 'অন্য ছবি নির্বাচন করুন' : 'ছবি আপলোড করুন'}
                <input type="file" accept="image/*" className="hidden" onChange={e => pickFile(e, 'photoUrl', 'ছবি যোগ হয়েছে')} />
              </label>
              {st.photoUrl && (
                <button type="button" onClick={() => set('photoUrl', '')} className="text-red text-xs inline-flex items-center gap-1">
                  <Fi n="trash" />ছবি সরান
                </button>
              )}
            </div>
            {st.photoUrl && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                <label className="block">
                  <span className="text-mute">জুম ({st.photoZoom.toFixed(1)}x)</span>
                  <input type="range" min={1} max={2.5} step={0.05} value={st.photoZoom} onChange={e => set('photoZoom', Number(e.target.value))} className="w-full accent-red" />
                </label>
                <label className="block">
                  <span className="text-mute">ডানে-বামে ({st.photoX}%)</span>
                  <input type="range" min={0} max={100} value={st.photoX} onChange={e => set('photoX', Number(e.target.value))} className="w-full accent-red" />
                </label>
                <label className="block">
                  <span className="text-mute">উপর-নিচ ({st.photoY}%)</span>
                  <input type="range" min={0} max={100} value={st.photoY} onChange={e => set('photoY', Number(e.target.value))} className="w-full accent-red" />
                </label>
              </div>
            )}
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base sm:text-lg border-b border-line pb-1.5">৩. শিরোনাম, হাইলাইট ও নিচের ব্যাজ</h2>
            <label className="block">
              <span className="text-xs text-mute">মূল শিরোনাম / উদ্ধৃতি (যেকোনো অংশ রঙিন করতে `[[লেখা]]` ব্যবহার করুন)</span>
              <textarea ref={headlineRef} rows={3} className="inp mt-1 text-sm" value={st.headline} onChange={e => set('headline', e.target.value)} placeholder="সংবাদের শিরোনাম লিখুন…" />
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleHighlightSelection}
                className="btn2 text-xs px-2.5 py-1.5 inline-flex items-center gap-1 border-red text-red bg-white"
                title="আগে লেখা সিলেক্ট করে এই বাটনে চাপুন"
              >
                <Fi n="pencil" />সিলেক্ট করা লেখা হাইলাইট (`[[ ]]`)
              </button>
              {/\[\[[\s\S]*?\]\]/.test(st.headline) && (
                <button type="button" onClick={clearHighlights} className="btn2 text-xs px-2.5 py-1.5 bg-white">
                  হাইলাইট সরান
                </button>
              )}
            </div>

            <div className="border border-line bg-off/50 p-3 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-ink">হাইলাইট করা অংশের ধরন (`[[...]]`):</span>
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => set('highlightStyle', 'text')} className={'px-2.5 py-1 border ' + (st.highlightStyle === 'text' ? 'bg-red text-white border-red' : 'bg-white border-line')}>
                    শুধু লেখার রঙ
                  </button>
                  <button type="button" onClick={() => set('highlightStyle', 'bg')} className={'px-2.5 py-1 border ' + (st.highlightStyle === 'bg' ? 'bg-red text-white border-red' : 'bg-white border-line')}>
                    ব্যাকগ্রাউন্ড বক্সসহ
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-mute">হাইলাইট লেখার রঙ:</span>
                {[['#ffffff', 'সাদা'], ['#fde047', 'হলুদ'], ['#7dd3fc', 'আকাশি'], ['#86efac', 'হালকা সবুজ'], ['#18181b', 'কালো']].map(([c, l]) => (
                  <button key={c} type="button" onClick={() => set('highlightColor', c)} className={'px-2 py-1 border ' + (st.highlightColor === c ? 'border-red font-bold bg-white' : 'border-line bg-white')}>
                    {l}
                  </button>
                ))}
                <input type="color" aria-label="হাইলাইট লেখার কাস্টম রঙ" value={st.highlightColor} onChange={e => set('highlightColor', e.target.value)} className="h-7 w-9 border border-line cursor-pointer" />
              </div>
              {st.highlightStyle === 'bg' && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-mute">হাইলাইট বক্সের রঙ:</span>
                  {[['#0D5D20', 'সবুজ'], ['#18181b', 'কালো'], ['#facc15', 'হলুদ'], ['#1d4ed8', 'নীল'], ['#dc2626', 'লাল'], ['#ffffff', 'সাদা']].map(([c, l]) => (
                    <button key={c} type="button" onClick={() => set('highlightBg', c)} className={'px-2 py-1 border ' + (st.highlightBg === c ? 'border-red font-bold bg-white' : 'border-line bg-white')}>
                      {l}
                    </button>
                  ))}
                  <input type="color" aria-label="হাইলাইট বক্সের কাস্টম রঙ" value={st.highlightBg} onChange={e => set('highlightBg', e.target.value)} className="h-7 w-9 border border-line cursor-pointer" />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <label className="block text-xs">
                <span className="text-mute">লেখার আকার ({st.headlineSize}px)</span>
                <input type="range" min={34} max={76} value={st.headlineSize} onChange={e => set('headlineSize', Number(e.target.value))} className="w-full accent-red mt-1" />
              </label>
              <div className="text-xs">
                <span className="text-mute block mb-1">মূল লেখার রঙ</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[['#fde047', 'হলুদ'], ['#ffffff', 'সাদা'], ['#18181b', 'কালো'], ['#0D5D20', 'সবুজ'], ['#dc2626', 'লাল']].map(([c, l]) => (
                    <button key={c} type="button" onClick={() => set('headlineColor', c)} className={'px-2.5 py-1 border ' + (st.headlineColor === c ? 'border-red font-bold bg-off' : 'border-line')}>
                      {l}
                    </button>
                  ))}
                  <input type="color" aria-label="কাস্টম লেখার রঙ" value={st.headlineColor} onChange={e => set('headlineColor', e.target.value)} className="h-7 w-9 border border-line cursor-pointer" />
                </div>
              </div>
            </div>
            {st.template !== 'split' && st.template !== 'overlay' && st.template !== 'editorial' && st.template !== 'side' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="block">
                  <span className="text-xs text-mute">
                    {st.template === 'art-modules'
                      ? 'অতিরিক্ত তথ্য / ২য় মডিউল'
                      : 'নাম / বক্তা / ব্যক্তির নাম'}
                  </span>
                  <input className="inp mt-1 text-sm" value={st.authorName} onChange={e => set('authorName', e.target.value)} placeholder="নাম বা সংক্ষিপ্ত বার্তা লিখুন" />
                </label>
                <label className="block">
                  <span className="text-xs text-mute">
                    {st.template === 'art-modules'
                      ? '৩য় মডিউল / বিভাগ'
                      : 'পদবি / পরিচিতি / ব্যাচ'}
                  </span>
                  <input className="inp mt-1 text-sm" value={st.authorRole} onChange={e => set('authorRole', e.target.value)} placeholder="পদবি বা পরিচিতি লিখুন" />
                </label>
              </div>
            )}
            <label className="block">
              <span className="text-xs text-mute">
                {st.template === 'quote'
                  ? 'বাম নিচের ট্যাগ / হ্যাশট্যাগ'
                  : st.template === 'congrats' || st.template === 'milestone'
                    ? 'উপরের/রিবনের ছোট শিরোনাম (যেমন: অভিনন্দন!, শুভ বর্ষপূর্তি)'
                    : 'ব্যাজ / হাইলাইট টেক্সট (খালি রাখলে লুকানো থাকবে)'}
              </span>
              <input className="inp mt-1 text-sm" value={st.ctaText} onChange={e => set('ctaText', e.target.value)} placeholder="নিউজ লিংক কমেন্টে / অভিনন্দন!" />
            </label>
            <div className="border-t border-line pt-3 space-y-2">
              <label className="block">
                <span className="text-xs font-bold text-ink">একদম নিচের সাদা অংশ — লিংক বা বাণী (খালি রাখলে লুকানো থাকবে)</span>
                <input className="inp mt-1 text-sm" value={st.bottomBarText} onChange={e => set('bottomBarText', e.target.value)} placeholder="যেমন: কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব অথবা একটি বাণী" />
              </label>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-mute">সাদা অংশের লেখার রঙ:</span>
                {[['#0D5D20', 'ক্লাব সবুজ'], ['#18181b', 'কালো'], ['#0f294a', 'গাঢ় নীল'], ['#990f15', 'গাঢ় লাল']].map(([c, l]) => (
                  <button key={c} type="button" onClick={() => set('bottomBarColor', c)} className={'px-2 py-1 border ' + (st.bottomBarColor === c ? 'border-red font-bold bg-off' : 'border-line bg-white')}>
                    {l}
                  </button>
                ))}
                <input type="color" aria-label="সাদা অংশের কাস্টম লেখার রঙ" value={st.bottomBarColor} onChange={e => set('bottomBarColor', e.target.value)} className="h-7 w-9 border border-line cursor-pointer" />
              </div>
            </div>
          </div>

          <div className="bg-white border border-line p-3.5 sm:p-4 space-y-3">
            <h2 className="font-bold text-base sm:text-lg border-b border-line pb-1.5">৪. কার্ডের থিম ও রঙ</h2>
            <div className="flex flex-wrap gap-2">
              {THEMES.map(t => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setSt(prev => ({
                    ...prev,
                    themeColor: t.theme,
                    accentColor: t.accent,
                    ...(LIGHT_BG_TEMPLATES.has(prev.template) && prev.highlightColor === prev.themeColor ? { highlightColor: t.theme } : {}),
                    ...(prev.bottomBarColor === prev.themeColor ? { bottomBarColor: t.theme } : {}),
                  }))}
                  className={'px-3 py-1.5 text-xs border inline-flex items-center gap-1.5 ' + (st.themeColor === t.theme ? 'border-ink font-bold bg-off' : 'border-line')}
                >
                  <span className="w-3 h-3 rounded-full inline-block" style={{ background: t.theme }} />
                  {t.name}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-4 text-xs pt-1">
              <label className="inline-flex items-center gap-2">
                <span className="text-mute">নিচের মূল রঙ:</span>
                <input type="color" value={st.themeColor} onChange={e => set('themeColor', e.target.value)} className="h-7 w-10 border border-line cursor-pointer" />
              </label>
              <label className="inline-flex items-center gap-2">
                <span className="text-mute">অ্যাক্সেন্ট / বর্ডার রঙ:</span>
                <input type="color" value={st.accentColor} onChange={e => set('accentColor', e.target.value)} className="h-7 w-10 border border-line cursor-pointer" />
              </label>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
