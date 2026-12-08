import { Link } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { Fi, peekCache } from './lib'
import { useLang } from './i18n'

export type AdItem = { image: string; link?: string; pos?: number }
const safeUrl = (u?: string) => u && /^(https?:\/\/|\/)/i.test(u.trim()) ? u.trim() : ''

export function readSiteCache() {
  const c = peekCache('/site'); if (c) return c
  try { const raw = localStorage.getItem('tt_site'); return raw ? JSON.parse(raw) : undefined } catch { return undefined }
}

export const normalizeAds = (site: any, key: 'ads' | 'inline_ads' = 'ads'): AdItem[] => {
  const arr = site?.[key]
  if (Array.isArray(arr) && arr.length) return arr.filter((x: any) => x?.image)
  if (key === 'ads' && site?.ad_image) return [{ image: site.ad_image, link: site.ad_link || '', pos: 50 }]
  return []
}

export function AdSlider({
  ads,
  heightClass = 'h-[64px] sm:h-[84px] md:h-[96px]',
  initialIdx = 0,
  intervalMs = 4800,
  staticMode = false
}: {
  ads: AdItem[]
  heightClass?: string
  initialIdx?: number
  intervalMs?: number
  staticMode?: boolean
}) {
  const { tx } = useLang()
  const safeStart = ads.length ? initialIdx % ads.length : 0
  const [idx, setIdx] = useState(safeStart)
  const [prev, setPrev] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const [loaded, setLoaded] = useState<Record<string, boolean>>({})
  const idxRef = useRef(safeStart)
  const timerRef = useRef<any>(null)

  const goTo = (nextRaw: number) => {
    if (!ads.length) return
    const next = ((nextRaw % ads.length) + ads.length) % ads.length
    if (next === idxRef.current) return
    setPrev(idxRef.current)
    idxRef.current = next
    setIdx(next)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setPrev(null), 1250)
  }

  useEffect(() => {
    setIdx(safeStart)
    idxRef.current = safeStart
    setPrev(null)
    ads.forEach(a => {
      if (!a.image) return
      const im = new Image()
      im.onload = () => setLoaded(p => (p[a.image] ? p : { ...p, [a.image]: true }))
      im.src = a.image
      if (im.complete && im.naturalWidth > 0) setLoaded(p => (p[a.image] ? p : { ...p, [a.image]: true }))
    })
    return () => clearTimeout(timerRef.current)
  }, [JSON.stringify(ads)])

  useEffect(() => {
    if (staticMode || ads.length <= 1 || paused) return
    const id = setInterval(() => goTo(idxRef.current + 1), intervalMs)
    return () => clearInterval(id)
  }, [ads.length, paused, staticMode, intervalMs])

  if (!ads.length) return null

  if (staticMode) {
    const ad = ads[safeStart] || ads[0]
    return (
      <div className={`relative border border-line bg-off overflow-hidden ${heightClass}`}>
        <img src={ad.image} alt={tx('বিজ্ঞাপন', 'Advertisement')} style={{ objectPosition: `50% ${typeof ad.pos === 'number' ? ad.pos : 50}%` }} className="w-full h-full object-cover" />
        <span className="absolute top-1 right-1 bg-white/85 text-[10px] text-mute px-1.5 py-0.5 leading-none">{tx('বিজ্ঞাপন', 'Ad')}</span>
      </div>
    )
  }

  const cur = ads[idx % ads.length]
  const curLoaded = cur ? Boolean(loaded[cur.image]) : true

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`relative border border-line bg-off overflow-hidden ${heightClass}`}
    >
      {!curLoaded && <div className="shimmer absolute inset-0" />}
      {ads.map((ad, i) => {
        const active = i === (idx % ads.length)
        const outgoing = i === prev && !active
        const href = safeUrl(ad.link)
        const img = (
          <img
            src={ad.image}
            alt={tx(`বিজ্ঞাপন ${i + 1}`, `Ad ${i + 1}`)}
            fetchPriority={i === 0 ? 'high' : 'auto'}
            decoding="async"
            onLoad={() => setLoaded(p => (p[ad.image] ? p : { ...p, [ad.image]: true }))}
            onError={() => setLoaded(p => (p[ad.image] ? p : { ...p, [ad.image]: true }))}
            style={{
              objectPosition: `50% ${typeof ad.pos === 'number' ? ad.pos : 50}%`,
              transition: 'opacity 1150ms cubic-bezier(0.22, 1, 0.36, 1), transform 1500ms cubic-bezier(0.22, 1, 0.36, 1)'
            }}
            className={'w-full h-full object-cover will-change-[opacity,transform] ' + (active ? 'scale-100' : 'scale-[1.035]')}
          />
        )
        const stateCls = active && loaded[ad.image] !== false
          ? 'opacity-100 z-10 pointer-events-auto'
          : outgoing
            ? 'opacity-100 z-[5] pointer-events-none'
            : 'opacity-0 z-0 pointer-events-none'
        const cls = 'absolute inset-0 will-change-opacity ' + stateCls
        return href
          ? <a key={ad.image + i} href={href} target="_blank" rel="noopener noreferrer" aria-hidden={!active} tabIndex={active ? 0 : -1} style={{ transition: 'opacity 1150ms cubic-bezier(0.22, 1, 0.36, 1)' }} className={cls}>{img}</a>
          : <div key={ad.image + i} aria-hidden={!active} style={{ transition: 'opacity 1150ms cubic-bezier(0.22, 1, 0.36, 1)' }} className={cls}>{img}</div>
      })}
      <span className="absolute top-1 right-1 z-20 pointer-events-none bg-white/85 text-[10px] text-mute px-1.5 py-0.5 leading-none">{tx('বিজ্ঞাপন', 'Ad')}</span>
      {ads.length > 1 && (
        <div className="absolute bottom-1.5 right-1.5 z-20 flex items-center gap-1 bg-black/35 px-1.5 py-1 rounded-full backdrop-blur-[2px]">
          {ads.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={tx(`বিজ্ঞাপন ${i + 1}`, `Ad ${i + 1}`)}
              onClick={() => goTo(i)}
              className={'h-1.5 rounded-full transition-all duration-500 ' + (i === (idx % ads.length) ? 'w-3.5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/85')}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function InlineAdBanner({ offset = 0, staticMode = false }: { offset?: number; staticMode?: boolean }) {
  const [site, setSite] = useState<any>(() => readSiteCache())
  useEffect(() => {
    const sync = () => { const c = readSiteCache(); if (c) setSite(c) }
    window.addEventListener('site-primed', sync)
    window.addEventListener('site-updated', sync)
    return () => { window.removeEventListener('site-primed', sync); window.removeEventListener('site-updated', sync) }
  }, [])
  const inAds = normalizeAds(site, 'inline_ads')
  const ads = inAds.length ? inAds : normalizeAds(site, 'ads')
  if (!ads.length) return null
  return (
    <div className="my-5" style={{ columnSpan: 'all' }}>
      <AdSlider ads={ads} heightClass="h-[78px] sm:h-[104px] md:h-[120px]" initialIdx={offset} intervalMs={5000} staticMode={staticMode} />
    </div>
  )
}

export function HeaderAd({ site }: { site: any }) {
  const { tx } = useLang()
  const ads = normalizeAds(site, 'ads')
  if (site === undefined) return <div className="shimmer border border-line h-[64px] sm:h-[84px] md:h-[96px]" aria-label={tx('বিজ্ঞাপন লোড হচ্ছে', 'Loading advertisement')} />
  if (!ads.length) {
    return <Link to="/admin" className="border border-dashed border-line bg-off h-[64px] sm:h-[84px] md:h-[96px] px-3 text-center flex items-center justify-center gap-2 text-xs text-mute hover:border-red hover:text-red transition-colors"><Fi n="megaphone" /><span>{tx('বিজ্ঞাপনের স্থান — অ্যাডমিন থেকে ছবি যোগ করুন', 'Ad Space — Add banner from Admin')}</span></Link>
  }
  return <AdSlider ads={ads} heightClass="h-[64px] sm:h-[84px] md:h-[96px]" />
}
