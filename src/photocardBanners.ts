import { ArtStyleId, CardState } from './photocardTypes'
import {
  FONT,
  drawCoverPhoto,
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

// Smooth Bezier concave 4-point sparkle star (no sharp jagged triangles)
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

function drawConfetti(ctx: CanvasRenderingContext2D, size: number, k: number, themeColor: string, accentColor: string) {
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

function drawTrophyArt(ctx: CanvasRenderingContext2D, cx: number, topY: number, scale: number, k: number) {
  const s = scale * k
  ctx.save()
  ctx.translate(cx, topY)

  // Symmetric ribbon tails behind trophy
  ctx.fillStyle = '#dc2626'
  ctx.beginPath()
  ctx.moveTo(-48 * s, 94 * s); ctx.lineTo(-92 * s, 184 * s); ctx.lineTo(-62 * s, 172 * s); ctx.lineTo(-36 * s, 192 * s); ctx.lineTo(-18 * s, 114 * s)
  ctx.closePath(); ctx.fill()

  ctx.beginPath()
  ctx.moveTo(48 * s, 94 * s); ctx.lineTo(92 * s, 184 * s); ctx.lineTo(62 * s, 172 * s); ctx.lineTo(36 * s, 192 * s); ctx.lineTo(18 * s, 114 * s)
  ctx.closePath(); ctx.fill()

  // Trophy handles
  ctx.strokeStyle = '#d97706'; ctx.lineWidth = 12 * s
  ctx.beginPath(); ctx.arc(-66 * s, 48 * s, 30 * s, Math.PI * 0.5, Math.PI * 1.52); ctx.stroke()
  ctx.beginPath(); ctx.arc(66 * s, 48 * s, 30 * s, -Math.PI * 0.52, Math.PI * 0.5); ctx.stroke()

  // Cup bowl gold gradient
  const cupGrad = ctx.createLinearGradient(-72 * s, 0, 72 * s, 126 * s)
  cupGrad.addColorStop(0, '#fde047'); cupGrad.addColorStop(0.5, '#f59e0b'); cupGrad.addColorStop(1, '#b45309')
  ctx.fillStyle = cupGrad
  ctx.beginPath()
  ctx.moveTo(-68 * s, 0); ctx.lineTo(68 * s, 0)
  ctx.quadraticCurveTo(64 * s, 114 * s, 0, 126 * s)
  ctx.quadraticCurveTo(-64 * s, 114 * s, -68 * s, 0)
  ctx.closePath(); ctx.fill()

  // Rim highlight
  roundRectPath(ctx, -74 * s, -8 * s, 148 * s, 18 * s, 9 * s)
  ctx.fillStyle = '#fef08a'; ctx.fill()

  drawSparkleStar(ctx, 0, 56 * s, 26 * s, '#fffbeb', 0.95)

  // Stem & Base pedestal
  ctx.fillStyle = '#d97706'; ctx.fillRect(-13 * s, 122 * s, 26 * s, 36 * s)
  roundRectPath(ctx, -44 * s, 156 * s, 88 * s, 20 * s, 6 * s); ctx.fillStyle = '#92400e'; ctx.fill()
  roundRectPath(ctx, -56 * s, 174 * s, 112 * s, 24 * s, 6 * s); ctx.fillStyle = '#78350f'; ctx.fill()
  ctx.restore()
}

function drawVectorArtwork(
  ctx: CanvasRenderingContext2D,
  art: ArtStyleId,
  cx: number, cy: number, r: number,
  k: number,
  themeColor: string,
  accentColor: string
) {
  ctx.save()
  ctx.translate(cx, cy)

  if (art === 'circuit-chip') {
    ctx.strokeStyle = accentColor; ctx.lineWidth = 6 * k
    for (let i = -2; i <= 2; i++) {
      const off = i * 42 * k
      ctx.beginPath(); ctx.moveTo(-98 * k, off); ctx.lineTo(-r * 0.92, off); ctx.stroke()
      ctx.beginPath(); ctx.arc(-r * 0.92, off, 8 * k, 0, Math.PI * 2); ctx.fillStyle = '#fde047'; ctx.fill()

      ctx.beginPath(); ctx.moveTo(98 * k, off); ctx.lineTo(r * 0.92, off); ctx.stroke()
      ctx.beginPath(); ctx.arc(r * 0.92, off, 8 * k, 0, Math.PI * 2); ctx.fillStyle = '#fde047'; ctx.fill()

      ctx.beginPath(); ctx.moveTo(off, -98 * k); ctx.lineTo(off, -r * 0.88); ctx.stroke()
      ctx.beginPath(); ctx.arc(off, -r * 0.88, 8 * k, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill()

      ctx.beginPath(); ctx.moveTo(off, 98 * k); ctx.lineTo(off, r * 0.88); ctx.stroke()
      ctx.beginPath(); ctx.arc(off, r * 0.88, 8 * k, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill()
    }
    roundRectPath(ctx, -104 * k, -104 * k, 208 * k, 208 * k, 28 * k)
    ctx.fillStyle = '#0f172a'; ctx.fill()
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4 * k; ctx.stroke()

    roundRectPath(ctx, -68 * k, -68 * k, 136 * k, 136 * k, 18 * k)
    ctx.fillStyle = accentColor; ctx.fill()

    ctx.fillStyle = '#ffffff'; ctx.font = FONT(700, 44 * k); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText('</>', 0, 2 * k)
  } else if (art === 'innovation-rocket') {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 4 * k; ctx.setLineDash([12 * k, 10 * k])
    ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([])

    drawSparkleStar(ctx, -135 * k, -105 * k, 22 * k, '#fde047')
    drawSparkleStar(ctx, 145 * k, -75 * k, 18 * k, '#ffffff')
    drawSparkleStar(ctx, -110 * k, 120 * k, 15 * k, '#ffffff', 0.85)

    ctx.fillStyle = '#f97316'
    ctx.beginPath(); ctx.moveTo(-26 * k, 94 * k); ctx.lineTo(0, 178 * k); ctx.lineTo(26 * k, 94 * k); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#fde047'
    ctx.beginPath(); ctx.moveTo(-14 * k, 94 * k); ctx.lineTo(0, 146 * k); ctx.lineTo(14 * k, 94 * k); ctx.closePath(); ctx.fill()

    ctx.fillStyle = '#ef4444'
    ctx.beginPath(); ctx.moveTo(-54 * k, 32 * k); ctx.lineTo(-96 * k, 98 * k); ctx.lineTo(-42 * k, 88 * k); ctx.closePath(); ctx.fill()
    ctx.beginPath(); ctx.moveTo(54 * k, 32 * k); ctx.lineTo(96 * k, 98 * k); ctx.lineTo(42 * k, 88 * k); ctx.closePath(); ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.beginPath(); ctx.moveTo(0, -162 * k); ctx.quadraticCurveTo(68 * k, -60 * k, 52 * k, 94 * k); ctx.lineTo(-52 * k, 94 * k); ctx.quadraticCurveTo(-68 * k, -60 * k, 0, -162 * k); ctx.closePath(); ctx.fill()

    ctx.fillStyle = accentColor
    ctx.beginPath(); ctx.moveTo(0, -162 * k); ctx.quadraticCurveTo(36 * k, -105 * k, 38 * k, -76 * k); ctx.lineTo(-38 * k, -76 * k); ctx.quadraticCurveTo(-36 * k, -105 * k, 0, -162 * k); ctx.closePath(); ctx.fill()

    ctx.beginPath(); ctx.arc(0, -16 * k, 30 * k, 0, Math.PI * 2); ctx.fillStyle = themeColor; ctx.fill()
    ctx.beginPath(); ctx.arc(0, -16 * k, 20 * k, 0, Math.PI * 2); ctx.fillStyle = '#7dd3fc'; ctx.fill()
  } else if (art === 'campus-books') {
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.fill()

    ctx.fillStyle = '#ffffff'
    roundRectPath(ctx, -168 * k, 36 * k, 162 * k, 108 * k, 14 * k); ctx.fill()
    roundRectPath(ctx, 6 * k, 36 * k, 162 * k, 108 * k, 14 * k); ctx.fill()
    ctx.strokeStyle = themeColor; ctx.lineWidth = 4 * k
    for (let i = 0; i < 3; i++) {
      const ly = (64 + i * 24) * k
      ctx.beginPath(); ctx.moveTo(-138 * k, ly); ctx.lineTo(-34 * k, ly); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(34 * k, ly); ctx.lineTo(138 * k, ly); ctx.stroke()
    }
    ctx.fillStyle = '#fde047'
    ctx.beginPath(); ctx.moveTo(0, -148 * k); ctx.lineTo(135 * k, -84 * k); ctx.lineTo(0, -20 * k); ctx.lineTo(-135 * k, -84 * k); ctx.closePath(); ctx.fill()
    ctx.fillStyle = accentColor
    roundRectPath(ctx, -64 * k, -42 * k, 128 * k, 46 * k, 10 * k); ctx.fill()
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5 * k
    ctx.beginPath(); ctx.moveTo(118 * k, -78 * k); ctx.lineTo(118 * k, -10 * k); ctx.stroke()
    ctx.beginPath(); ctx.arc(118 * k, -4 * k, 10 * k, 0, Math.PI * 2); ctx.fillStyle = '#fde047'; ctx.fill()
  } else if (art === 'bauhaus-geo') {
    // Strictly aligned 2x2 Bauhaus Grid (4 exact cells of 160x160 with 16px gutter)
    const c = 160 * k, g = 16 * k
    const lx = -c - g / 2, rx = g / 2, ty = -c - g / 2, by = g / 2

    // Top-left cell: Gold circle inside slate square
    roundRectPath(ctx, lx, ty, c, c, 20 * k); ctx.fillStyle = '#0f172a'; ctx.fill()
    ctx.beginPath(); ctx.arc(lx + c / 2, ty + c / 2, c * 0.36, 0, Math.PI * 2); ctx.fillStyle = '#fde047'; ctx.fill()

    // Top-right cell: Accent tile with clean inner white quarter-arch
    roundRectPath(ctx, rx, ty, c, c, 20 * k); ctx.fillStyle = accentColor; ctx.fill()
    ctx.save(); roundRectPath(ctx, rx, ty, c, c, 20 * k); ctx.clip()
    ctx.beginPath(); ctx.arc(rx, ty + c, c * 0.82, -Math.PI / 2, 0); ctx.lineTo(rx, ty + c); ctx.closePath()
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.restore()

    // Bottom-left cell: Clean diagonal split
    roundRectPath(ctx, lx, by, c, c, 20 * k); ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.save(); roundRectPath(ctx, lx, by, c, c, 20 * k); ctx.clip()
    ctx.beginPath(); ctx.moveTo(lx, by + c); ctx.lineTo(lx, by); ctx.lineTo(lx + c, by + c); ctx.closePath()
    ctx.fillStyle = '#38bdf8'; ctx.fill(); ctx.restore()

    // Bottom-right cell: Concentric pill & circle
    roundRectPath(ctx, rx, by, c, c, 20 * k); ctx.fillStyle = '#f97316'; ctx.fill()
    ctx.beginPath(); ctx.arc(rx + c / 2, by + c * 0.44, c * 0.25, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill()
    roundRectPath(ctx, rx + 26 * k, by + c * 0.74, c - 52 * k, 18 * k, 9 * k); ctx.fillStyle = '#fde047'; ctx.fill()
  } else {
    // Heritage Shaheed Minar
    ctx.fillStyle = '#ef4444'
    ctx.beginPath(); ctx.arc(0, -18 * k, 112 * k, 0, Math.PI * 2); ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-108 * k, -42 * k, 20 * k, 170 * k)
    ctx.fillRect(-74 * k, -76 * k, 22 * k, 204 * k)
    ctx.beginPath()
    ctx.moveTo(-34 * k, 128 * k); ctx.lineTo(-34 * k, -104 * k); ctx.lineTo(-8 * k, -142 * k); ctx.lineTo(8 * k, -142 * k); ctx.lineTo(34 * k, -104 * k); ctx.lineTo(34 * k, 128 * k)
    ctx.lineTo(14 * k, 128 * k); ctx.lineTo(14 * k, -88 * k); ctx.lineTo(-14 * k, -88 * k); ctx.lineTo(-14 * k, 128 * k)
    ctx.closePath(); ctx.fill()
    ctx.fillRect(52 * k, -76 * k, 22 * k, 204 * k)
    ctx.fillRect(88 * k, -42 * k, 20 * k, 170 * k)
    roundRectPath(ctx, -168 * k, 126 * k, 336 * k, 22 * k, 6 * k); ctx.fill()
  }

  ctx.restore()
}

export function isNewBannerTemplate(tpl: string): boolean {
  return [
    'birthday', 'birthday-card', 'milestone', 'congrats',
    'pin-note', 'envelope', 'event-spotlight', 'calendar-day',
    'winner', 'heritage-stamp', 'art-modules', 'vector-art',
  ].includes(tpl)
}

export function renderBannerTemplate(
  ctx: CanvasRenderingContext2D,
  size: number,
  st: CardState,
  logoImg: HTMLImageElement | null,
  photoImg: HTMLImageElement | null
): boolean {
  const k = size / 1080
  const tpl = st.template
  const hasBottom = Boolean(st.bottomBarText.trim())

  // 1. BIRTHDAY STUDIO (Clean Circular Portrait + Smooth Bezier Sparkles + Wave Blobs)
  if (tpl === 'birthday') {
    ctx.fillStyle = '#f7f8fb'
    ctx.fillRect(0, 0, size, size)

    // Smooth curved corner wave shapes (like studio birthday banner)
    ctx.save()
    ctx.fillStyle = hexAlpha(st.accentColor, 0.16)
    ctx.beginPath()
    ctx.moveTo(size, 0); ctx.lineTo(size, 260 * k)
    ctx.bezierCurveTo(size - 90 * k, 220 * k, size - 150 * k, 130 * k, size - 230 * k, 0)
    ctx.closePath(); ctx.fill()

    ctx.beginPath()
    ctx.moveTo(0, size); ctx.lineTo(0, size - 260 * k)
    ctx.bezierCurveTo(95 * k, size - 210 * k, 165 * k, size - 125 * k, 240 * k, size)
    ctx.closePath(); ctx.fill()
    ctx.restore()

    // Graceful smooth 4-point sparkles
    drawSparkleStar(ctx, size - 105 * k, 210 * k, 72 * k, st.accentColor, 0.72)
    drawSparkleStar(ctx, 102 * k, size - 205 * k, 58 * k, st.themeColor, 0.6)
    drawSparkleStar(ctx, 815 * k, 680 * k, 32 * k, st.accentColor, 0.45)

    drawLogoOrText(ctx, logoImg, st.logoText, 220 * k, 36 * k, size - 440 * k, 60 * k, k, '#18181b', 'center')

    drawFittedLine(ctx, st.ctaText.trim() || 'শুভ', size / 2, 116 * k, size - 200 * k, 30, 700, st.themeColor, 'center', 'top', k, 16)
    drawFittedLine(ctx, 'জন্মদিন', size / 2, 152 * k, size - 200 * k, 82, 700, '#0f172a', 'center', 'top', k, 36)

    const wmWord = (st.authorName.trim().split(/\s+/)[0] || 'BIRTHDAY').toUpperCase()
    drawFittedLine(ctx, wmWord, size / 2, 540 * k, size - 100 * k, 185, 700, hexAlpha(st.themeColor, 0.08), 'center', 'middle', k, 64)

    // Clean balanced Circular Studio Portrait with crisp white & accent halo ring
    const pr = 225 * k, pcx = size / 2, pcy = 535 * k
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 26 * k; ctx.shadowOffsetY = 8 * k
    ctx.beginPath(); ctx.arc(pcx, pcy, pr + 10 * k, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.restore()

    ctx.save()
    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, Math.PI * 2); ctx.clip()
    drawPortraitOrAvatar(ctx, photoImg, pcx - pr, pcy - pr, pr * 2, pr * 2, st, k)
    ctx.restore()

    ctx.beginPath(); ctx.arc(pcx, pcy, pr, 0, Math.PI * 2); ctx.strokeStyle = hexAlpha(st.themeColor, 0.28); ctx.lineWidth = 5 * k; ctx.stroke()

    drawFittedBoxText(ctx, st.authorName || 'প্রাপকের নাম', 34 * k, 390 * k, 256 * k, 290 * k, 32, 15, 700, '#0f172a', 'left', 'middle', k)
    drawFittedBoxText(ctx, st.authorRole || 'সদস্য, হাই-টেক ক্লাব', size - 290 * k, 390 * k, 256 * k, 290 * k, 24, 13, 700, st.themeColor, 'right', 'middle', k)

    renderHeadlineBlock(ctx, st, 76 * k, 815 * k, size - 152 * k, 155 * k, k, { align: 'center', onLightBg: true, maxFont: 28 })
    drawPillFooter(ctx, size, k, st, st.themeColor, '#ffffff')
    return true
  }

  // 2. BIRTHDAY PROFILE CARD (Draw Colored Card FIRST behind Portrait so Portrait never gets clipped!)
  if (tpl === 'birthday-card') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.strokeStyle = hexAlpha(st.themeColor, 0.08); ctx.lineWidth = 36 * k
    ctx.beginPath(); ctx.arc(size * 0.88, size * 0.12, 380 * k, 0, Math.PI * 2); ctx.stroke()
    ctx.beginPath(); ctx.arc(size * 0.10, size * 0.90, 340 * k, 0, Math.PI * 2); ctx.stroke()
    ctx.restore()

    drawLogoOrText(ctx, logoImg, st.logoText, 64 * k, 42 * k, 520 * k, 62 * k, k, '#18181b', 'left')
    if (st.dateText.trim()) {
      drawFittedLine(ctx, st.dateText, size - 64 * k, 73 * k, 380 * k, 22, 700, '#64748b', 'right', 'middle', k, 13)
    }

    drawFittedLine(ctx, 'শুভ', size / 2, 128 * k, size - 160 * k, 40, 700, st.accentColor, 'center', 'top', k, 20)
    drawFittedLine(ctx, 'জন্মদিন', size / 2, 174 * k, size - 160 * k, 82, 700, '#0f172a', 'center', 'top', k, 36)

    // Draw Colored Right Name Card FIRST (so photo card sits cleanly in front on the left!)
    const rx = 436 * k, ry = 415 * k, rw = 568 * k, rh = 248 * k
    ctx.save()
    ctx.shadowColor = hexAlpha(st.themeColor, 0.25); ctx.shadowBlur = 22 * k; ctx.shadowOffsetY = 8 * k
    roundRectPath(ctx, rx, ry, rw, rh, 22 * k)
    ctx.fillStyle = st.themeColor; ctx.fill()
    ctx.restore()

    // Photo Frame Left (drawn OVER green card edge with crisp white border frame)
    const fx = 76 * k, fy = 310 * k, fw = 396 * k, fh = 396 * k
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.16)'; ctx.shadowBlur = 20 * k; ctx.shadowOffsetY = 6 * k
    roundRectPath(ctx, fx, fy, fw, fh, 26 * k)
    ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.restore()

    ctx.save()
    roundRectPath(ctx, fx + 6 * k, fy + 6 * k, fw - 12 * k, fh - 12 * k, 22 * k)
    ctx.clip()
    drawPortraitOrAvatar(ctx, photoImg, fx + 6 * k, fy + 6 * k, fw - 12 * k, fh - 12 * k, st, k)
    ctx.restore()

    // Name & Designation cleanly inside right portion of colored card
    const textX = 502 * k
    const textW = rx + rw - textX - 32 * k
    const nameUsed = drawFittedBoxText(ctx, st.authorName || 'প্রাপকের নাম', textX, ry + 34 * k, textW, 108 * k, 42, 18, 700, '#ffffff', 'left', 'top', k)
    drawFittedBoxText(ctx, st.authorRole || 'সদস্য, সিপিআই হাই-টেক ক্লাব', textX, ry + 48 * k + nameUsed, textW, Math.max(48 * k, rh - 64 * k - nameUsed), 24, 13, 500, 'rgba(255,255,255,0.92)', 'left', 'top', k)

    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2 * k
    ctx.beginPath(); ctx.moveTo(76 * k, 748 * k); ctx.lineTo(size - 76 * k, 748 * k); ctx.stroke()

    renderHeadlineBlock(ctx, st, 76 * k, 770 * k, size - 152 * k, 205 * k, k, { align: 'center', onLightBg: true, maxFont: 30 })
    if (hasBottom) {
      drawFittedLine(ctx, st.bottomBarText.trim(), size - 68 * k, size - 36 * k, size - 136 * k, 21, 700, st.themeColor, 'right', 'bottom', k, 12)
    }
    return true
  }

  // 3. MILESTONE / ANNIVERSARY (Clean Horizontal Staggered Pastel Blocks + Symmetric Pixel Clusters)
  if (tpl === 'milestone') {
    const grad = ctx.createLinearGradient(0, 0, 0, size)
    grad.addColorStop(0, mixHex(st.accentColor, 0.9)); grad.addColorStop(1, '#ffffff')
    ctx.fillStyle = grad; ctx.fillRect(0, 0, size, size)

    // Symmetric pixel checker clusters top-left & mid-right (neat mosaic accents)
    ctx.fillStyle = st.accentColor
    ;[
      [0, 0], [36, 36], [0, 72], [36, 108],
      [size / k - 36, 560], [size / k - 72, 596], [size / k - 36, 632], [size / k - 72, 668],
    ].forEach(([bx, by]) => ctx.fillRect(bx * k, by * k, 36 * k, 36 * k))

    drawLogoOrText(ctx, logoImg, st.logoText, size - 540 * k, 34 * k, 480 * k, 64 * k, k, st.themeColor, 'left')

    drawFittedLine(ctx, st.ctaText.trim() || 'শুভ অভিনন্দন', size / 2, 120 * k, size - 140 * k, 40, 700, '#0f172a', 'center', 'top', k, 18)
    drawFittedLine(ctx, st.dateText.trim() || 'নতুন পথচলা ও সাফল্য', size / 2, 174 * k, size - 120 * k, 62, 700, st.themeColor, 'center', 'top', k, 22)

    renderHeadlineBlock(ctx, st, 96 * k, 260 * k, size - 192 * k, 134 * k, k, { align: 'center', onLightBg: true, maxFont: 28 })

    // Clean horizontal staggered rounded backdrop bars behind circular portrait (zero jagged sawtooth corners!)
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

  // 4. COMMITTEE ONBOARD / CONGRATULATIONS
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

    renderHeadlineBlock(ctx, st, 84 * k, 740 * k, size - 168 * k, 165 * k, k, { align: 'center', onLightBg: true, maxFont: 30 })
    drawLogoOrText(ctx, logoImg, st.logoText, 190 * k, size - 115 * k, size - 380 * k, 74 * k, k, '#0f172a', 'center')
    return true
  }

  // 5. PINNED ANNOUNCEMENT NOTE (True Ticket Cutout Shape + Realistic Glossy Pushpin)
  if (tpl === 'pin-note') {
    ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.strokeStyle = hexAlpha(st.themeColor, 0.2); ctx.lineWidth = 2 * k
    for (let x = 180 * k; x < size; x += 240 * k) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke() }
    for (let y = 180 * k; y < size; y += 240 * k) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke() }
    ctx.fillStyle = hexAlpha(st.themeColor, 0.14); ctx.font = FONT(700, 96 * k); ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    ctx.fillText('01', 210 * k, 200 * k); ctx.fillText('02', 930 * k, 200 * k)
    ctx.fillText('08', 210 * k, 680 * k); ctx.fillText('09', 930 * k, 680 * k)
    ctx.restore()

    drawLogoOrText(ctx, logoImg, st.logoText, 220 * k, 42 * k, size - 440 * k, 64 * k, k, st.themeColor, 'center')

    // Clean Ticket Path with true perforated edges (grid lines shine through holes cleanly!)
    ctx.save()
    ctx.translate(size / 2, 462 * k)
    ctx.rotate(-0.055)
    const nw = 680 * k, nh = 430 * k, rHole = 10 * k, step = 42 * k
    ctx.beginPath()
    ctx.moveTo(-nw / 2, -nh / 2)
    ctx.lineTo(nw / 2, -nh / 2)
    for (let sy = -nh / 2 + 34 * k; sy <= nh / 2 - 34 * k; sy += step) {
      ctx.lineTo(nw / 2, sy - rHole)
      ctx.arc(nw / 2, sy, rHole, -Math.PI / 2, Math.PI / 2, true)
    }
    ctx.lineTo(nw / 2, nh / 2)
    ctx.lineTo(-nw / 2, nh / 2)
    for (let sy = nh / 2 - 34 * k; sy >= -nh / 2 + 34 * k; sy -= step) {
      ctx.lineTo(-nw / 2, sy + rHole)
      ctx.arc(-nw / 2, sy, rHole, Math.PI / 2, -Math.PI / 2, true)
    }
    ctx.closePath()
    ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 26 * k; ctx.shadowOffsetY = 14 * k
    ctx.fillStyle = st.themeColor; ctx.fill()
    ctx.shadowColor = 'transparent'

    ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 2.4 * k; ctx.setLineDash([10 * k, 8 * k])
    ctx.beginPath(); ctx.moveTo(-nw / 2 + 64 * k, -nh / 2 + 36 * k); ctx.lineTo(-nw / 2 + 64 * k, nh / 2 - 36 * k); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(nw / 2 - 64 * k, -nh / 2 + 36 * k); ctx.lineTo(nw / 2 - 64 * k, nh / 2 - 36 * k); ctx.stroke()
    ctx.setLineDash([])

    renderHeadlineBlock(ctx, st, -nw / 2 + 84 * k, -nh / 2 + 64 * k, nw - 168 * k, nh - 160 * k, k, { align: 'center', onLightBg: false, maxFont: 48 })
    if (st.ctaText.trim()) {
      drawFittedLine(ctx, st.ctaText.trim(), 0, nh / 2 - 34 * k, nw - 160 * k, 25, 700, '#fde047', 'center', 'bottom', k, 13)
    }
    ctx.restore()

    // Realistic 3D Angled Metallic/Plastic Pushpin anchored cleanly at (542, 248)
    ctx.save()
    // Pin drop shadow on note
    ctx.fillStyle = 'rgba(0,0,0,0.24)'
    ctx.beginPath(); ctx.ellipse(576 * k, 276 * k, 30 * k, 11 * k, 0.45, 0, Math.PI * 2); ctx.fill()
    // Silver steel needle
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 5 * k; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(544 * k, 246 * k); ctx.lineTo(568 * k, 212 * k); ctx.stroke()
    // Lower base rim + collar + glossy top dome
    ctx.translate(580 * k, 196 * k); ctx.rotate(0.45)
    ctx.fillStyle = mixHex(st.accentColor, 0.15)
    ctx.beginPath(); ctx.ellipse(0, 12 * k, 28 * k, 12 * k, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = st.accentColor; ctx.fillRect(-13 * k, -10 * k, 26 * k, 22 * k)
    const domeG = ctx.createRadialGradient(-8 * k, -16 * k, 3 * k, 0, -10 * k, 32 * k)
    domeG.addColorStop(0, '#ffffff'); domeG.addColorStop(0.35, st.accentColor); domeG.addColorStop(1, '#0f172a')
    ctx.fillStyle = domeG
    ctx.beginPath(); ctx.ellipse(0, -10 * k, 24 * k, 11 * k, 0, 0, Math.PI * 2); ctx.fill()
    ctx.restore()

    drawFittedBoxText(ctx, st.authorName || st.dateText || '', 96 * k, 735 * k, size - 192 * k, 132 * k, 26, 14, 700, '#0f172a', 'center', 'middle', k)
    if (st.authorRole.trim()) {
      drawFittedLine(ctx, st.authorRole.trim(), size / 2, 882 * k, size - 160 * k, 22, 500, '#475569', 'center', 'top', k, 13)
    }

    drawPillFooter(ctx, size, k, st, st.themeColor, '#ffffff')
    return true
  }

  // 6. ENVELOPE / INVITATION CARD (Symmetric Open V-Flap Envelope!)
  if (tpl === 'envelope') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, size)
    bgGrad.addColorStop(0, st.themeColor); bgGrad.addColorStop(1, mixHex(st.accentColor, 0.12))
    ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 5 * k
    ctx.beginPath(); ctx.arc(size * 0.86, 200 * k, 280 * k, 0, Math.PI * 2); ctx.stroke()
    ctx.beginPath(); ctx.arc(size * 0.14, 240 * k, 220 * k, 0, Math.PI * 2); ctx.stroke()
    ctx.restore()

    drawLogoOrText(ctx, logoImg, st.logoText, 220 * k, 40 * k, size - 440 * k, 62 * k, k, '#ffffff', 'center')

    drawFittedLine(ctx, st.ctaText.trim() || 'বিশেষ আমন্ত্রণ ও ঘোষণা', size / 2, 120 * k, size - 140 * k, 52, 700, '#ffffff', 'center', 'top', k, 22)
    drawFittedLine(ctx, st.dateText.trim() || 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব', size / 2, 188 * k, size - 140 * k, 26, 500, 'rgba(255,255,255,0.9)', 'center', 'top', k, 14)

    // Back dark V flap of envelope behind card
    const envX = 90 * k, envW = size - 180 * k, envTop = 650 * k, envPeakY = 235 * k
    ctx.save()
    ctx.fillStyle = mixHex(st.themeColor, 0.08)
    ctx.beginPath()
    ctx.moveTo(envX, envTop); ctx.lineTo(size / 2, envPeakY); ctx.lineTo(envX + envW, envTop); ctx.closePath()
    ctx.fill()
    ctx.restore()

    // Crisp Upright White Invitation Card emerging cleanly from inside the symmetric envelope!
    const cw = 770 * k, ch = 480 * k, cx = (size - cw) / 2, cy = 278 * k
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 24 * k; ctx.shadowOffsetY = 6 * k
    roundRectPath(ctx, cx, cy, cw, ch, 18 * k); ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.strokeStyle = hexAlpha(st.themeColor, 0.28); ctx.lineWidth = 3 * k
    roundRectPath(ctx, cx + 18 * k, cy + 18 * k, cw - 36 * k, ch - 36 * k, 12 * k); ctx.stroke()

    renderHeadlineBlock(ctx, st, cx + 54 * k, cy + 42 * k, cw - 108 * k, 205 * k, k, { align: 'center', onLightBg: true, maxFont: 42 })

    const subInfo = [st.authorName.trim(), st.authorRole.trim()].filter(Boolean).join(' • ')
    if (subInfo) {
      drawFittedBoxText(ctx, subInfo, cx + 64 * k, cy + 258 * k, cw - 128 * k, 96 * k, 23, 14, 500, '#475569', 'center', 'top', k)
    }
    ctx.restore()

    // Symmetric Envelope Pocket Flaps (Left & Right fold cleanly down to center bottom seam)
    ctx.save()
    ctx.fillStyle = st.accentColor
    ctx.beginPath(); ctx.moveTo(0, 620 * k); ctx.lineTo(size / 2, 855 * k); ctx.lineTo(0, size); ctx.closePath(); ctx.fill()

    ctx.fillStyle = mixHex(st.accentColor, 0.16)
    ctx.beginPath(); ctx.moveTo(size, 620 * k); ctx.lineTo(size / 2, 855 * k); ctx.lineTo(size, size); ctx.closePath(); ctx.fill()

    // Crisp Bottom V Closure Flap
    ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = 18 * k; ctx.shadowOffsetY = -4 * k
    ctx.fillStyle = st.themeColor
    ctx.beginPath(); ctx.moveTo(0, size); ctx.lineTo(size / 2, 742 * k); ctx.lineTo(size, size); ctx.closePath(); ctx.fill()
    ctx.restore()

    drawPillFooter(ctx, size, k, st, '#ffffff', st.themeColor)
    return true
  }

  // 7. EVENT SPOTLIGHT / GRAND OPENING (Crisp Calendar & Location Badges + Layered Satin Ribbon)
  if (tpl === 'event-spotlight') {
    const bg = ctx.createRadialGradient(size / 2, 280 * k, 60 * k, size / 2, 460 * k, 760 * k)
    bg.addColorStop(0, mixHex(st.accentColor, 0.25)); bg.addColorStop(1, st.themeColor)
    ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.fillStyle = 'rgba(255,255,255,0.09)'
    ctx.beginPath(); ctx.arc(size / 2, 450 * k, 410 * k, 0, Math.PI * 2); ctx.fill()
    ctx.restore()

    drawLogoOrText(ctx, logoImg, st.logoText, 64 * k, 36 * k, 520 * k, 60 * k, k, '#ffffff', 'left')
    if (st.ctaText.trim()) {
      drawFittedLine(ctx, st.ctaText.trim(), size - 64 * k, 66 * k, 400 * k, 22, 700, '#fde047', 'right', 'middle', k, 13)
    }

    renderHeadlineBlock(ctx, st, 76 * k, 122 * k, size - 152 * k, 240 * k, k, { align: 'center', onLightBg: false, maxFont: 62 })

    const cx = 96 * k, cy = 388 * k, cw = size - 192 * k, ch = 362 * k
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.24)'; ctx.shadowBlur = 28 * k; ctx.shadowOffsetY = 10 * k
    roundRectPath(ctx, cx, cy, cw, ch, 28 * k); ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.restore()

    // Vector Calendar & Map-Pin Icons inside white card
    ctx.save()
    ctx.strokeStyle = st.themeColor; ctx.lineWidth = 3 * k
    roundRectPath(ctx, cx + 48 * k, cy + 38 * k, 26 * k, 24 * k, 4 * k); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(cx + 48 * k, cy + 47 * k); ctx.lineTo(cx + 74 * k, cy + 47 * k); ctx.stroke()

    ctx.fillStyle = st.themeColor; ctx.font = FONT(700, 23 * k); ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    ctx.fillText('তারিখ ও সময়', cx + 84 * k, cy + 38 * k)

    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2 * k
    ctx.beginPath(); ctx.moveTo(size / 2, cy + 36 * k); ctx.lineTo(size / 2, cy + 190 * k); ctx.stroke()

    // Pin icon right
    ctx.fillStyle = st.accentColor
    ctx.beginPath(); ctx.arc(size / 2 + 46 * k, cy + 47 * k, 10 * k, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(size / 2 + 46 * k, cy + 47 * k, 4 * k, 0, Math.PI * 2); ctx.fill()

    ctx.fillStyle = st.accentColor
    ctx.fillText('স্থান / ভেন্যু', size / 2 + 68 * k, cy + 38 * k)
    ctx.restore()

    drawFittedBoxText(ctx, st.dateText || 'আসন্ন তারিখ', cx + 48 * k, cy + 78 * k, cw / 2 - 72 * k, 110 * k, 28, 14, 700, '#0f172a', 'left', 'top', k)
    drawFittedBoxText(ctx, st.authorRole || 'ক্যাম্পাস অডিটোরিয়াম', size / 2 + 34 * k, cy + 78 * k, cw / 2 - 80 * k, 110 * k, 24, 14, 700, '#0f172a', 'left', 'top', k)
    if (st.authorName.trim()) {
      drawFittedBoxText(ctx, st.authorName.trim(), cx + 48 * k, cy + 206 * k, cw - 96 * k, 130 * k, 22, 13, 500, '#475569', 'center', 'middle', k)
    }

    // Layered satin ceremonial ribbon + crisp bow crest
    ctx.save()
    const ribGrad = ctx.createLinearGradient(0, 800 * k, size, 900 * k)
    ribGrad.addColorStop(0, st.accentColor); ribGrad.addColorStop(0.5, '#ffffff'); ribGrad.addColorStop(1, st.accentColor)
    ctx.strokeStyle = st.accentColor; ctx.lineWidth = 34 * k; ctx.lineCap = 'butt'
    ctx.beginPath(); ctx.moveTo(-20 * k, 845 * k); ctx.bezierCurveTo(280 * k, 780 * k, 520 * k, 910 * k, size + 20 * k, 815 * k); ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = 5 * k
    ctx.beginPath(); ctx.moveTo(-20 * k, 838 * k); ctx.bezierCurveTo(280 * k, 773 * k, 520 * k, 903 * k, size + 20 * k, 808 * k); ctx.stroke()
    // Center ceremonial gold rosette
    ctx.beginPath(); ctx.arc(size / 2, 842 * k, 28 * k, 0, Math.PI * 2); ctx.fillStyle = '#fde047'; ctx.fill()
    ctx.beginPath(); ctx.arc(size / 2, 842 * k, 18 * k, 0, Math.PI * 2); ctx.strokeStyle = st.themeColor; ctx.lineWidth = 4 * k; ctx.stroke()
    ctx.restore()

    drawPillFooter(ctx, size, k, st, '#fde047', '#0f172a')
    return true
  }

  // 8. CALENDAR DAY / QUOTE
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

  // 9. WINNER / TROPHY AWARD (Trophy anchored cleanly INSIDE the white spotlight card!)
  if (tpl === 'winner') {
    if (photoImg && photoImg.naturalWidth > 0) {
      ctx.save(); ctx.filter = `blur(${12 * k}px)`
      drawCoverPhoto(ctx, photoImg, -24 * k, -24 * k, size + 48 * k, size + 48 * k, 1.1, 50, 50, '', k)
      ctx.filter = 'none'; ctx.restore()
      ctx.fillStyle = hexAlpha(st.themeColor, 0.72); ctx.fillRect(0, 0, size, size)
    } else {
      const wg = ctx.createLinearGradient(0, 0, size, size)
      wg.addColorStop(0, st.themeColor); wg.addColorStop(1, '#0f172a')
      ctx.fillStyle = wg; ctx.fillRect(0, 0, size, size)
    }

    drawLogoOrText(ctx, logoImg, st.logoText, 64 * k, 40 * k, 520 * k, 62 * k, k, '#ffffff', 'left')
    if (st.dateText.trim()) {
      drawFittedLine(ctx, st.dateText, size - 64 * k, 71 * k, 380 * k, 22, 700, 'rgba(255,255,255,0.9)', 'right', 'middle', k, 13)
    }

    // Taller centered card (165..915) so Trophy sits solidly INSIDE it without dangling!
    const cw = 820 * k, ch = 750 * k, cx = (size - cw) / 2, cy = 165 * k
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.32)'; ctx.shadowBlur = 32 * k; ctx.shadowOffsetY = 12 * k
    roundRectPath(ctx, cx, cy, cw, ch, 26 * k); ctx.fillStyle = '#ffffff'; ctx.fill()
    ctx.restore()

    drawConfetti(ctx, size, k, st.themeColor, st.accentColor)
    renderHeadlineBlock(ctx, st, cx + 60 * k, cy + 36 * k, cw - 120 * k, 165 * k, k, { align: 'center', onLightBg: true, maxFont: 42 })

    ctx.save()
    roundRectPath(ctx, cx + 96 * k, cy + 216 * k, cw - 192 * k, 82 * k, 14 * k)
    ctx.fillStyle = '#f8fafc'; ctx.fill()
    ctx.strokeStyle = st.themeColor; ctx.lineWidth = 2.6 * k; ctx.stroke()
    ctx.restore()
    drawFittedLine(ctx, st.authorName.trim() || 'বিজয়ীর নাম', size / 2, cy + 257 * k, cw - 230 * k, 36, 700, '#0f172a', 'center', 'middle', k, 16)

    if (st.authorRole.trim()) {
      drawFittedLine(ctx, st.authorRole.trim(), size / 2, cy + 318 * k, cw - 120 * k, 24, 700, st.themeColor, 'center', 'top', k, 14)
    }

    // Trophy base ends at cy + 400 + 198*1.32 = cy + 661 = 826*k -> cleanly inside card bottom (915*k)!
    drawTrophyArt(ctx, size / 2, cy + 392 * k, 1.32, k)
    drawPillFooter(ctx, size, k, st, '#ffffff', st.themeColor)
    return true
  }

  // 10. HERITAGE STAMP & SKYLINE ART (Even corner perforations + full-width skyline!)
  if (tpl === 'heritage-stamp') {
    ctx.fillStyle = '#052e16'; ctx.fillRect(0, 0, size, size)

    const pad = 74 * k, sw = size - pad * 2, sh = size - pad * 2
    ctx.save()
    roundRectPath(ctx, pad, pad, sw, sh, 8 * k)
    ctx.fillStyle = mixHex(st.accentColor, 0.42); ctx.fill()
    ctx.clip()

    // Large watermark year inside stamp clip
    const badgeYear = st.dateText.match(/[0-9০-৯]{2,4}/)?.[0] || '৭১'
    drawFittedLine(ctx, badgeYear, size / 2, 650 * k, sw - 120 * k, 320, 700, hexAlpha(st.themeColor, 0.14), 'center', 'middle', k, 120)

    // Full-width Skyline Silhouettes anchored cleanly across entire bottom of stamp
    const baseY = size - pad
    ctx.fillStyle = '#052e16'
    ctx.fillRect(pad + 60 * k, baseY - 250 * k, 18 * k, 250 * k)
    ctx.strokeStyle = '#052e16'; ctx.lineWidth = 3.5 * k
    for (let c = 0; c < 5; c++) {
      ctx.beginPath(); ctx.moveTo(pad + 69 * k, baseY - 224 * k); ctx.lineTo(pad + (10 + c * 36) * k, baseY); ctx.stroke()
    }
    const bldgs: [number, number, number][] = [
      [180, 175, 118], [304, 265, 134], [444, 200, 108], [558, 295, 152], [716, 225, 124], [846, 180, 165],
    ]
    bldgs.forEach(([bx, bh, bw]) => {
      ctx.fillRect(bx * k, baseY - bh * k, bw * k, bh * k)
      ctx.fillStyle = mixHex(st.accentColor, 0.42)
      for (let wy = baseY - bh * k + 22 * k; wy < baseY - 28 * k; wy += 26 * k) {
        ctx.fillRect((bx + 18) * k, wy, (bw - 36) * k, 10 * k)
      }
      ctx.fillStyle = '#052e16'
    })
    ctx.restore()

    // Evenly-spaced symmetric postage-stamp holes along all 4 edges!
    const holeCount = 16
    ctx.save()
    ctx.fillStyle = '#052e16'
    for (let i = 1; i < holeCount; i++) {
      const px = pad + (sw * i) / holeCount
      const py = pad + (sh * i) / holeCount
      ctx.beginPath(); ctx.arc(px, pad, 15 * k, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(px, size - pad, 15 * k, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(pad, py, 15 * k, 0, Math.PI * 2); ctx.fill()
      ctx.beginPath(); ctx.arc(size - pad, py, 15 * k, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()

    drawLogoOrText(ctx, logoImg, st.logoText, pad + 140 * k, pad + 40 * k, sw - 280 * k, 58 * k, k, '#052e16', 'center')
    renderHeadlineBlock(ctx, st, pad + 64 * k, pad + 124 * k, sw - 128 * k, 240 * k, k, { align: 'center', onLightBg: true, baseOverride: '#052e16', maxFont: 54 })

    if (st.authorName.trim()) {
      drawFittedBoxText(ctx, st.authorName.trim(), pad + 80 * k, pad + 382 * k, sw - 160 * k, 180 * k, 26, 14, 500, '#064e3b', 'center', 'top', k)
    }
    return true
  }

  // 11. GEOMETRIC MODULES / COURSE ROADMAP (Crisp Full-Height Tile Grids on Right!)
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

      // Clean 2-row geometric mosaic aligned strictly to rowH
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
        // Quarter-circle mosaic grid aligned to 2x4 cells!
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
        // Staggered tilted Bauhaus parallelograms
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

  // 12. VECTOR ART SHOWCASE POSTER
  if (tpl === 'vector-art') {
    const bg = ctx.createRadialGradient(size / 2, 440 * k, 60 * k, size / 2, 480 * k, 760 * k)
    bg.addColorStop(0, mixHex(st.accentColor, 0.14)); bg.addColorStop(1, st.themeColor)
    ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size)

    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 2 * k
    ctx.beginPath(); ctx.arc(size / 2, 430 * k, 280 * k, 0, Math.PI * 2); ctx.stroke()
    ctx.beginPath(); ctx.arc(size / 2, 430 * k, 360 * k, 0, Math.PI * 2); ctx.stroke()
    ctx.restore()

    drawLogoOrText(ctx, logoImg, st.logoText, 64 * k, 40 * k, 500 * k, 64 * k, k, '#ffffff', 'left')
    if (st.ctaText.trim()) {
      const bw = 360 * k
      ctx.save()
      roundRectPath(ctx, size - 64 * k - bw, 48 * k, bw, 46 * k, 23 * k)
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill()
      ctx.restore()
      drawFittedLine(ctx, st.ctaText.trim(), size - 64 * k - bw / 2, 72 * k, bw - 36 * k, 20, 700, '#fde047', 'center', 'middle', k, 12)
    }

    drawVectorArtwork(ctx, st.artStyle || 'circuit-chip', size / 2, 430 * k, 215 * k, k, st.themeColor, st.accentColor)

    ctx.fillStyle = '#fde047'
    ctx.fillRect(size / 2 - 64 * k, 678 * k, 128 * k, 5 * k)

    renderHeadlineBlock(ctx, st, 76 * k, 700 * k, size - 152 * k, 215 * k, k, { align: 'center', onLightBg: false, maxFont: 48 })

    if (st.authorName.trim() || st.dateText.trim()) {
      const meta = [st.authorName.trim(), st.dateText.trim()].filter(Boolean).join('  •  ')
      drawFittedLine(ctx, meta, size / 2, 926 * k, size - 120 * k, 22, 500, 'rgba(255,255,255,0.88)', 'center', 'top', k, 12)
    }

    drawPillFooter(ctx, size, k, st, '#ffffff', st.themeColor)
    return true
  }

  return false
}
