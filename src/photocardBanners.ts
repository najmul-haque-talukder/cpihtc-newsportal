import { CardState } from './photocardTypes'
import {
  FONT,
  darkenHex,
  drawFittedBoxText,
  drawFittedLine,
  drawLogoOrText,
  drawPillFooter,
  drawPortraitOrAvatar,
  hexAlpha,
  mixHex,
  renderHeadlineBlock,
  roundRectPath,
} from './photocardShared'

// Smooth Bezier concave 4-point sparkle star
function drawSparkleStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, alpha = 1) {
  ctx.save()
  ctx.fillStyle = color
  ctx.globalAlpha = alpha
  ctx.beginPath()
  ctx.moveTo(cx, cy - r)
  ctx.quadraticCurveTo(cx, cy, cx + r, cy)
  ctx.quadraticCurveTo(cx, cy, cx, cy + r)
  ctx.quadraticCurveTo(cx, cy, cx - r, cy)
  ctx.quadraticCurveTo(cx, cy, cx, cy - r)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawConfetti(ctx: CanvasRenderingContext2D, _size: number, k: number, themeColor: string, accentColor: string) {
  const cols = [themeColor, accentColor, '#facc15', '#38bdf8', '#f43f5e']
  const items: [number, number, number, number, number, number][] = [
    [95, 165, 22, 8, -0.5, 0], [160, 420, 18, 8, 0.7, 2], [960, 190, 24, 9, 0.6, 1],
    [990, 470, 20, 8, -0.4, 2], [115, 760, 26, 9, 0.35, 3], [930, 740, 22, 8, -0.6, 0],
    [220, 910, 18, 7, 0.8, 2], [870, 920, 20, 7, -0.35, 1], [310, 140, 14, 7, 0.9, 3],
    [790, 130, 16, 7, -0.7, 4],
  ]
  ctx.save()
  items.forEach(([x, y, w, h, rot, ci]) => {
    ctx.save()
    ctx.translate(x * k, y * k)
    ctx.rotate(rot)
    ctx.fillStyle = cols[ci % cols.length]
    ctx.globalAlpha = 0.82
    roundRectPath(ctx, -w * k / 2, -h * k / 2, w * k, h * k, 4 * k)
    ctx.fill()
    ctx.restore()
  })
  ctx.restore()
}

export function isNewBannerTemplate(tpl: string): boolean {
  return ['milestone', 'congrats', 'calendar-day', 'heritage-stamp', 'art-modules'].includes(tpl)
}

export function renderBannerTemplate(
  ctx: CanvasRenderingContext2D,
  size: number,
  st: CardState,
  logoImg: HTMLImageElement | null,
  photoImg: HTMLImageElement | null,
  cpiLogoImg: HTMLImageElement | null = null
): boolean {
  const k = size / 1080
  const tpl = st.template
  const hasBottom = Boolean(st.bottomBarText.trim())

  // 1. MILESTONE / ANNIVERSARY (বর্ষপূর্তি)
  if (tpl === 'milestone') {
    const grad = ctx.createLinearGradient(0, 0, 0, size)
    grad.addColorStop(0, mixHex(st.accentColor, 0.9)); grad.addColorStop(1, '#ffffff')
    ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size)

    ctx.fillStyle = st.accentColor
    ;[
      [0, 0], [36, 36], [0, 72], [36, 108],
      [size / k - 36, 560], [size / k - 72, 596], [size / k - 36, 632], [size / k - 72, 668],
    ].forEach(([bx, by]) => ctx.fillRect(bx * k, by * k, 36 * k, 36 * k))

    if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
      const maxW = 160 * k, maxH = 82 * k
      const sc = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight)
      const dw = logoImg.naturalWidth * sc, dh = logoImg.naturalHeight * sc
      ctx.drawImage(logoImg, size - 72 * k - dw, 36 * k + (maxH - dh) / 2, dw, dh)
    }

    drawFittedLine(ctx, st.ctaText.trim() || 'শুভ অভিনন্দন', size / 2, 120 * k, size - 140 * k, 40, 700, '#0f172a', 'center', 'top', k, 18)
    drawFittedLine(ctx, st.dateText.trim() || 'নতুন পথচলা ও সাফল্য', size / 2, 174 * k, size - 120 * k, 62, 700, st.themeColor, 'center', 'top', k, 22)

    renderHeadlineBlock(ctx, st, 96 * k, 260 * k, size - 192 * k, 134 * k, k, { align: 'center', onLightBg: true, maxFont: 28 })

    ctx.save()
    const bars: [number, number, number, number][] = [
      [230, 446, 560, 104],
      [285, 562, 570, 108],
      [245, 682, 550, 100],
    ]
    bars.forEach(([bx, by, bw, bh], bi) => {
      roundRectPath(ctx, bx * k, by * k, bw * k, bh * k, 16 * k)
      ctx.fillStyle = bi === 1 ? mixHex(st.accentColor, 0.56) : mixHex(st.accentColor, 0.72)
      ctx.fill()
    })
    ctx.restore()

    const pr = 185 * k, pcx = size / 2, pcy = 610 * k
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.14)'; ctx.shadowBlur = 20 * k; ctx.shadowOffsetY = 6 * k
    ctx.beginPath(); ctx.arc(pcx, pcy, pr + 8 * k, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, Math.PI * 2); ctx.clip()
    drawPortraitOrAvatar(ctx, photoImg, pcx - pr, pcy - pr, pr * 2, pr * 2, st, k)
    ctx.restore()

    drawFittedLine(ctx, st.authorName || 'সদস্যের নাম', size / 2, 822 * k, size - 120 * k, 38, 700, '#0f172a', 'center', 'top', k, 18)
    drawFittedLine(ctx, st.authorRole || 'কার্যনির্বাহী সদস্য, সিপিআই হাই-টেক ক্লাব', size / 2, 876 * k, size - 140 * k, 25, 500, '#475569', 'center', 'top', k, 14)

    if (hasBottom) {
      drawPillFooter(ctx, size, k, st, st.themeColor, '#ffffff')
    }
    return true
  }

  // 2. COMMITTEE ONBOARD / CONGRATULATIONS (নতুন কমিটি অভিনন্দন)
  if (tpl === 'congrats') {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.fillStyle = hexAlpha(st.themeColor, 0.12)
    for (let gx = 48 * k; gx < size; gx += 44 * k) {
      for (let gy = 48 * k; gy < size; gy += 44 * k) {
        ctx.beginPath(); ctx.arc(gx, gy, 2.2 * k, 0, Math.PI * 2); ctx.fill()
      }
    }
    ctx.restore()

    drawConfetti(ctx, size, k, st.themeColor, st.accentColor)

    const colW = 460 * k
    ctx.fillStyle = st.themeColor
    roundRectPath(ctx, (size - colW) / 2, -20 * k, colW, 405 * k, 32 * k)
    ctx.fill()

    // Top-left corner: Cumilla Polytechnic Institute logo
    if (cpiLogoImg && cpiLogoImg.naturalWidth > 0 && cpiLogoImg.naturalHeight > 0) {
      const maxW = 114 * k, maxH = 114 * k
      const sc = Math.min(maxW / cpiLogoImg.naturalWidth, maxH / cpiLogoImg.naturalHeight)
      const dw = cpiLogoImg.naturalWidth * sc, dh = cpiLogoImg.naturalHeight * sc
      ctx.drawImage(cpiLogoImg, 44 * k + (maxW - dw) / 2, 32 * k + (maxH - dh) / 2, dw, dh)
    }
    // Top-right corner: CPIHTC logo only (no text)
    if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
      const maxW = 150 * k, maxH = 104 * k
      const sc = Math.min(maxW / logoImg.naturalWidth, maxH / logoImg.naturalHeight)
      const dw = logoImg.naturalWidth * sc, dh = logoImg.naturalHeight * sc
      ctx.drawImage(logoImg, size - 44 * k - dw, 36 * k + (maxH - dh) / 2, dw, dh)
    }

    const pr = 192 * k, pcx = size / 2, pcy = 365 * k
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 22 * k; ctx.shadowOffsetY = 6 * k
    ctx.beginPath(); ctx.arc(pcx, pcy, pr + 10 * k, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, Math.PI * 2); ctx.clip()
    drawPortraitOrAvatar(ctx, photoImg, pcx - pr, pcy - pr, pr * 2, pr * 2, st, k)
    ctx.restore()
    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, Math.PI * 2); ctx.strokeStyle = st.accentColor; ctx.lineWidth = 6 * k; ctx.stroke()

    ctx.save()
    const bx = pcx + pr * 0.78, by = pcy + pr * 0.72
    ctx.shadowColor = 'rgba(0,0,0,0.16)'; ctx.shadowBlur = 12 * k; ctx.shadowOffsetY = 4 * k
    roundRectPath(ctx, bx - 44 * k, by - 32 * k, 88 * k, 58 * k, 16 * k)
    ctx.fillStyle = st.accentColor; ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.beginPath(); ctx.moveTo(bx - 16 * k, by + 24 * k); ctx.lineTo(bx - 28 * k, by + 40 * k); ctx.lineTo(bx + 2 * k, by + 24 * k); ctx.closePath(); ctx.fill()
    drawSparkleStar(ctx, bx, by - 3 * k, 18 * k, '#ffffff', 0.96)
    ctx.restore()

    const ribTxt = st.ctaText.trim() || 'অভিনন্দন!'
    ctx.save()
    ctx.translate(size / 2, 568 * k)
    ctx.rotate(-0.065)
    let rf = 46 * k
    ctx.font = FONT(700, rf)
    while (ctx.measureText(ribTxt).width > size - 260 * k && rf > 20 * k) {
      rf -= 2 * k; ctx.font = FONT(700, rf)
    }
    const rw = Math.max(400 * k, Math.min(size - 150 * k, ctx.measureText(ribTxt).width + 100 * k))
    const rh = 82 * k
    ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 14 * k; ctx.shadowOffsetY = 5 * k
    roundRectPath(ctx, -rw / 2, -rh / 2, rw, rh, 41 * k); ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.shadowColor = 'transparent'
    roundRectPath(ctx, -rw / 2 + 8 * k, -rh / 2 + 8 * k, rw - 16 * k, rh - 16 * k, 34 * k); ctx.fillStyle = st.accentColor; ctx.fill()
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(ribTxt, 0, 2 * k, rw - 44 * k)
    ctx.restore()

    drawFittedLine(ctx, st.authorName || 'নবনির্বাচিত সদস্যের নাম', size / 2, 640 * k, size - 120 * k, 42, 700, '#0f172a', 'center', 'top', k, 18)
    if (st.authorRole.trim()) {
      drawFittedLine(ctx, st.authorRole.trim(), size / 2, 696 * k, size - 140 * k, 25, 700, st.themeColor, 'center', 'top', k, 14)
    }

    renderHeadlineBlock(ctx, st, 84 * k, 740 * k, size - 168 * k, 232 * k, k, { align: 'center', onLightBg: true, maxFont: 30 })

    // Bottom solid brand color bar with slogan text
    const barH = 74 * k
    const barY = size - barH
    ctx.fillStyle = st.themeColor
    ctx.fillRect(0, barY, size, barH)
    ctx.fillStyle = st.accentColor
    ctx.fillRect(0, barY, size, 4 * k)
    const slogan = (st.bottomBarText || 'প্রযুক্তি, দক্ষতা, উদ্ভাবন ও সৃজনশীলতায় আগামীর দিশা • কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব').trim()
    drawFittedLine(ctx, slogan, size / 2, barY + barH / 2 + 2 * k, size - 80 * k, 23, 700, '#ffffff', 'center', 'middle', k, 12)
    return true
  }

  // 3. CALENDAR DAY / SPECIAL DAY (দিবস / ডে কার্ড)
  if (tpl === 'calendar-day') {
    const bg = ctx.createRadialGradient(size / 2, size * 0.38, 40 * k, size / 2, size / 2, 760 * k)
    bg.addColorStop(0, mixHex(st.accentColor, 0.14)); bg.addColorStop(1, st.themeColor)
    ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 28 * k
    ctx.beginPath(); ctx.arc(90 * k, 120 * k, 220 * k, 0, Math.PI * 2); ctx.stroke()
    ctx.beginPath(); ctx.arc(90 * k, 120 * k, 340 * k, 0, Math.PI * 2); ctx.stroke()
    ctx.restore()

    drawLogoOrText(ctx, logoImg, st.logoText, 220 * k, 52 * k, size - 440 * k, 64 * k, k, '#ffffff', 'center')

    const cw = 300 * k, ch = 310 * k, cx = (size - cw) / 2, cy = 215 * k
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.34)'; ctx.shadowBlur = 28 * k; ctx.shadowOffsetY = 14 * k
    roundRectPath(ctx, cx, cy, cw, ch, 34 * k); ctx.fillStyle = st.accentColor; ctx.fill()
    ctx.restore()
    roundRectPath(ctx, cx, cy, cw, ch, 34 * k)
    ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 3 * k; ctx.stroke()

    for (let i = 0; i < 6; i++) {
      const rx = cx + 44 * k + i * 42 * k
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(rx, cy + 28 * k, 10 * k, 0, Math.PI * 2); ctx.fill()
      roundRectPath(ctx, rx - 5 * k, cy - 22 * k, 10 * k, 52 * k, 5 * k)
      ctx.fillStyle = '#e2e8f0'; ctx.fill()
    }

    const parts = st.dateText.trim().split(/\s+/)
    const dayTok = parts.find(p => /^[0-9০-৯]{1,2}$/.test(p)) || parts[0] || '০৬'
    const restTok = parts.filter(p => p !== dayTok).join(' ') || 'ডিসেম্বর'
    drawFittedLine(ctx, dayTok, size / 2, cy + 160 * k, cw - 48 * k, 112, 700, '#ffffff', 'center', 'middle', k, 32)
    drawFittedLine(ctx, restTok, size / 2, cy + 250 * k, cw - 40 * k, 30, 700, 'rgba(255,255,255,0.92)', 'center', 'middle', k, 14)

    if (st.ctaText.trim()) {
      drawFittedLine(ctx, st.ctaText.trim(), size / 2, 566 * k, size - 140 * k, 34, 700, '#fde047', 'center', 'top', k, 16)
    }

    renderHeadlineBlock(ctx, st, 96 * k, 628 * k, size - 192 * k, 225 * k, k, { align: 'center', onLightBg: false, maxFont: 42 })

    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2 * k
    ctx.beginPath(); ctx.moveTo(200 * k, 892 * k); ctx.lineTo(size - 200 * k, 892 * k); ctx.stroke()
    if (hasBottom) {
      drawFittedLine(ctx, st.bottomBarText.trim(), size / 2, 922 * k, size - 140 * k, 23, 500, '#ffffff', 'center', 'top', k, 12)
    }
    return true
  }

  // 4. HERITAGE STAMP & SKYLINE ART (দিবস স্ট্যাম্প কার্ড)
  if (tpl === 'heritage-stamp') {
    const deepFrame = darkenHex(st.themeColor, 0.45)
    const stampFill = mixHex(st.accentColor, 0.48)
    ctx.fillStyle = deepFrame; ctx.fillRect(0, 0, size, size)

    const pad = 74 * k, sw = size - pad * 2, sh = size - pad * 2
    ctx.save()
    roundRectPath(ctx, pad, pad, sw, sh, 8 * k)
    ctx.fillStyle = stampFill; ctx.fill()
    ctx.clip()

    const badgeYear = st.dateText.match(/[0-9০-৯]{2,4}/)?.[0] || '৭১'
    drawFittedLine(ctx, badgeYear, size / 2, 650 * k, sw - 120 * k, 320, 700, hexAlpha(st.themeColor, 0.14), 'center', 'middle', k, 120)

    const baseY = size - pad
    ctx.fillStyle = deepFrame
    ctx.fillRect(pad + 60 * k, baseY - 250 * k, 18 * k, 250 * k)
    ctx.strokeStyle = deepFrame; ctx.lineWidth = 3.5 * k
    for (let c = 0; c < 5; c++) {
      ctx.beginPath(); ctx.moveTo(pad + 69 * k, baseY - 224 * k); ctx.lineTo(pad + (10 + c * 36) * k, baseY); ctx.stroke()
    }
    const bldgs: [number, number, number][] = [
      [180, 175, 118], [304, 265, 134], [444, 200, 108], [558, 295, 152], [716, 225, 124], [846, 180, 165],
    ]
    bldgs.forEach(([bx, bh, bw]) => {
      ctx.fillRect(bx * k, baseY - bh * k, bw * k, bh * k)
      ctx.fillStyle = stampFill
      for (let wy = baseY - bh * k + 22 * k; wy < baseY - 28 * k; wy += 26 * k) {
        ctx.fillRect((bx + 18) * k, wy, (bw - 36) * k, 10 * k)
      }
      ctx.fillStyle = deepFrame
    })
    ctx.restore()

    const holeCount = 16
    ctx.save()
    ctx.fillStyle = deepFrame
    for (let i = 1; i < holeCount; i++) {
      const px = pad + (sw * i) / holeCount
      const py = pad + (sh * i) / holeCount
      ctx.beginPath(); ctx.arc(px, pad, 15 * k, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(px, size - pad, 15 * k, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(pad, py, 15 * k, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(size - pad, py, 15 * k, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()

    drawLogoOrText(ctx, logoImg, st.logoText, pad + 140 * k, pad + 40 * k, sw - 280 * k, 58 * k, k, deepFrame, 'center')
    renderHeadlineBlock(ctx, st, pad + 64 * k, pad + 124 * k, sw - 128 * k, 240 * k, k, { align: 'center', onLightBg: true, maxFont: 54 })

    if (st.authorName.trim()) {
      drawFittedBoxText(ctx, st.authorName.trim(), pad + 80 * k, pad + 382 * k, sw - 160 * k, 180 * k, 26, 14, 500, deepFrame, 'center', 'top', k)
    }
    return true
  }

  // 5. GEOMETRIC MODULES / ROADMAP (জিওমেট্রিক রোডম্যাপ)
  if (tpl === 'art-modules') {
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, size, size)

    drawLogoOrText(ctx, logoImg, st.logoText, 54 * k, 26 * k, size - 108 * k, 58 * k, k, '#0f172a', 'left')

    const rawLines = st.headline
      .replace(/\[\[([\s\S]*?)\]\]/g, '$1')
      .split(/\r?\n|[•|]/)
      .map(s => s.trim())
      .filter(Boolean)
    const items = rawLines.length >= 2
      ? rawLines.slice(0, 5)
      : [
          st.headline.replace(/\[\[([\s\S]*?)\]\]/g, '$1').trim() || 'ক্যাম্পাস প্রযুক্তি ও উদ্ভাবন',
          st.authorName.trim() || 'প্রোগ্রামিং ও সফটওয়্যার ক্লাব',
          st.authorRole.trim() || 'ওয়েব, AI ও সাইবার সিকিউরিটি',
          st.dateText.trim() || 'কর্মশালা, হ্যাকাথন ও সেমিনার',
          st.bottomBarText.trim() || 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব',
        ]

    const palettes: [string, string][] = [
      ['#fecaca', '#1d4ed8'],
      ['#ddd6fe', '#ea580c'],
      ['#d9f99d', '#365314'],
      ['#1e293b', '#c4b5fd'],
      ['#ea580c', '#fed7aa'],
    ]
    const topStart = 104 * k, rowH = 152 * k, gap = 16 * k

    items.forEach((label, idx) => {
      const [bgC, fgC] = palettes[idx % palettes.length]
      const ry = topStart + idx * (rowH + gap)
      const rx = 50 * k, rw = size - 100 * k

      ctx.save()
      roundRectPath(ctx, rx, ry, rw, rowH, 22 * k)
      ctx.fillStyle = bgC; ctx.fill()
      ctx.clip()

      ctx.fillStyle = fgC; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = FONT(700, 17 * k)
      ctx.fillText(`মডিউল ০${idx + 1}`, rx + 34 * k, ry + 22 * k)
      drawFittedBoxText(ctx, label, rx + 34 * k, ry + 50 * k, rw * 0.56, rowH - 64 * k, 28, 13, 700, fgC, 'left', 'top', k)

      const px = rx + rw * 0.62, pw = rw * 0.38
      const cols = 4, cw = pw / cols, ch = rowH / 2
      ctx.fillStyle = fgC
      if (idx % 5 === 0) {
        ctx.fillRect(px, ry, pw, rowH)
        ctx.strokeStyle = bgC; ctx.lineWidth = 6 * k
        for (let c = 0; c < 3; c++) {
          const sx = px + 66 * k + c * 116 * k, sy = ry + rowH / 2
          for (let a = 0; a < 8; a++) {
            const rad = (a * Math.PI) / 4
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(rad) * 44 * k, sy + Math.sin(rad) * 44 * k); ctx.stroke()
          }
        }
      } else if (idx % 5 === 1) {
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < cols; c++) {
            const cxTile = px + c * cw, cyTile = ry + r * ch
            const corner = (r + c) % 4
            ctx.beginPath()
            if (corner === 0) { ctx.moveTo(cxTile, cyTile); ctx.arc(cxTile, cyTile, Math.min(cw, ch), 0, Math.PI / 2) }
            else if (corner === 1) { ctx.moveTo(cxTile + cw, cyTile); ctx.arc(cxTile + cw, cyTile, Math.min(cw, ch), Math.PI / 2, Math.PI) }
            else if (corner === 2) { ctx.moveTo(cxTile + cw, cyTile + ch); ctx.arc(cxTile + cw, cyTile + ch, Math.min(cw, ch), Math.PI, Math.PI * 1.5) }
            else { ctx.moveTo(cxTile, cyTile + ch); ctx.arc(cxTile, cyTile + ch, Math.min(cw, ch), -Math.PI / 2, 0) }
            ctx.closePath(); ctx.fill()
          }
        }
      } else if (idx % 5 === 2) {
        ctx.fillStyle = fgC
        for (let c = 0; c < cols; c++) {
          const bx = px + c * cw
          ctx.beginPath()
          ctx.moveTo(bx + 12 * k, ry); ctx.lineTo(bx + cw, ry); ctx.lineTo(bx + cw - 12 * k, ry + ch); ctx.lineTo(bx, ry + ch); ctx.closePath(); ctx.fill()
          ctx.beginPath()
          ctx.moveTo(bx + cw * 0.4, ry + ch); ctx.lineTo(bx + cw, ry + ch); ctx.lineTo(bx + cw - 12 * k, ry + rowH); ctx.lineTo(bx + cw * 0.4 - 12 * k, ry + rowH); ctx.closePath(); ctx.fill()
        }
      } else if (idx % 5 === 3) {
        ctx.fillRect(px, ry, pw, rowH); ctx.fillStyle = bgC
        for (let c = 0; c < 4; c++) { roundRectPath(ctx, px + 18 * k + c * cw, ry + 24 * k, cw - 30 * k, rowH - 48 * k, 18 * k); ctx.fill() }
      } else {
        for (let c = 0; c < 4; c++) {
          ctx.beginPath(); ctx.arc(px + cw / 2 + c * cw, ry + rowH / 2, 36 * k, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = bgC; ctx.beginPath(); ctx.arc(px + cw / 2 + c * cw, ry + rowH / 2, 16 * k, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = fgC
        }
      }
      ctx.restore()
    })

    const ctaTxt = st.ctaText.trim() || st.dateText.trim() || 'বিস্তারিত কমেন্টে'
    const bw = Math.min(size - 140 * k, Math.max(360 * k, 560 * k))
    ctx.save()
    roundRectPath(ctx, (size - bw) / 2, size - 94 * k, bw, 60 * k, 30 * k)
    ctx.fillStyle = '#0f172a'; ctx.fill()
    drawFittedLine(ctx, ctaTxt, size / 2, size - 64 * k, bw - 56 * k, 26, 700, '#ffffff', 'center', 'middle', k, 13)
    ctx.restore()
    return true
  }

  return false
}
