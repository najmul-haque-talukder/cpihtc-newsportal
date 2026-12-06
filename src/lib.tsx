import { useEffect, useState } from 'react'
import DOMPurify from 'dompurify'

const mem = new Map<string, { v: any; t: number }>(), inflight = new Map<string, Promise<any>>()
const MEM_TTL = 15_000
const LS = 'tt2:', LS_TTL = 300_000 // 5m stale-while-revalidate instant cache

function lsGet(k: string) {
    try { const r = localStorage.getItem(LS + k); if (!r) return undefined; const { v, t } = JSON.parse(r); return (Date.now() - t < LS_TTL) ? v : undefined } catch { return undefined }
}
function lsSet(k: string, v: any) { try { localStorage.setItem(LS + k, JSON.stringify({ v, t: Date.now() })) } catch { } }
export function clearPubCache() {
    mem.clear()
    try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const k = localStorage.key(i)
            if (k?.startsWith(LS)) localStorage.removeItem(k)
        }
    } catch { }
}
export function primeCache(p: string, v: any) { mem.set(p, { v, t: Date.now() }); lsSet(p, v) }
export const peekCache = (p: string) => mem.get(p)?.v ?? lsGet(p)

export async function api(p: string, o: any = {}) {
    const m = (o.method || 'GET').toUpperCase(), isPubGet = m === 'GET' && !p.startsWith('/admin') && !p.startsWith('/auth')
    if (!isPubGet && m !== 'GET') clearPubCache()
    if (isPubGet && !o.force) {
        const hit = mem.get(p)
        if (hit && Date.now() - hit.t < MEM_TTL) return hit.v
        if (inflight.has(p)) return inflight.get(p)
    }
    const t = localStorage.getItem('tk'), fd = o.body instanceof FormData
    const req = fetch('/api' + p, { method: m, headers: { ...(o.body && !fd ? { 'Content-Type': 'application/json' } : {}), ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: o.body ? (fd ? o.body : JSON.stringify(o.body)) : undefined })
        .then(async r => {
            if (r.status === 404) { if (isPubGet) { mem.set(p, { v: null, t: Date.now() }); lsSet(p, null) } return null }
            const j = await r.json().catch(() => null)
            if (!r.ok) throw new Error(j?.error || 'ত্রুটি হয়েছে')
            if (isPubGet) { mem.set(p, { v: j, t: Date.now() }); lsSet(p, j) }
            return j
        })
        .finally(() => { if (isPubGet) inflight.delete(p) })
    if (isPubGet) inflight.set(p, req)
    return req
}
export const prefetch = (p: string) => { const h = mem.get(p); if (!h || Date.now() - h.t >= MEM_TTL) api(p).catch(() => { }) }
export const dt = (s?: string | null) => s ? new Date(s).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' }) : ''
export const L = (p: string, s: string) => `${p}/${encodeURIComponent(s)}`
export const cl = (s: string) => s.replace(/[,()%*]/g, ' ').trim()
export const slugify = (s: string) => (s.trim().replace(/\s+/g, '-').replace(/[^\p{L}\p{M}\p{N}-]/gu, '').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'x') + '-' + Date.now().toString(36)

async function toWebp(file: File, max = 1200, quality = 0.82): Promise<File> {
    if (!file.type.startsWith('image/') || file.type === 'image/gif' || /icon/i.test(file.type) || /\.ico$/i.test(file.name)) return file
    try {
        const url = URL.createObjectURL(file)
        const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url })
        URL.revokeObjectURL(url)
        const scale = Math.min(1, max / Math.max(img.width || 1, img.height || 1))
        const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale))
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h
        const ctx = cv.getContext('2d'); if (!ctx) return file
        ctx.drawImage(img, 0, 0, w, h)
        const blob = await new Promise<Blob | null>(res => cv.toBlob(res, 'image/webp', quality))
        if (!blob || (file.type === 'image/webp' && blob.size >= file.size)) return file
        const name = file.name.replace(/\.[^.]+$/, '') + '.webp'
        return new File([blob], name, { type: 'image/webp' })
    } catch { return file }
}
export async function up(f: File, opts?: { max?: number; quality?: number }) {
    const wf = await toWebp(f, opts?.max, opts?.quality)
    const fd = new FormData(); fd.append('file', wf)
    return (await api('/admin/upload', { method: 'POST', body: fd })).url
}
export function renderRichText(raw?: string | null, opts?: { preserveLineBreaks?: boolean }) {
    const tags: string[] = []
    let s = (raw || '').replace(/\r\n/g, '\n').replace(/<[^>]+>/g, m => `\u0000T${tags.push(m) - 1}\u0000`)
    s = s.replace(/^###[ \t]+(.+)$/gm, '<h3>$1</h3>')
        .replace(/^##[ \t]+(.+)$/gm, '<h2>$1</h2>')
        .replace(/^#[ \t]+(.+)$/gm, '<h1>$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/==(.+?)==/g, '<mark>$1</mark>')
        .replace(/__(.+?)__/g, '<u>$1</u>')
        .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>')
    s = s.replace(/\u0000T(\d+)\u0000/g, (_, i) => tags[Number(i)])
    if (!opts?.preserveLineBreaks) s = s.replace(/<br\s*\/?>/gi, '\n')

    const blockRe = /(<(?:figure|h[1-6]|ul|ol|blockquote)\b[^>]*>[\s\S]*?<\/(?:figure|h[1-6]|ul|ol|blockquote)>|<img\b[^>]*>|<p\b[^>]*>[\s\S]*?<\/p>)/gi
    const splitRe = opts?.preserveLineBreaks ? /\n{2,}/ : /\n+/
    const pushParas = (txt: string, out: string[]) => {
        for (const chunk of txt.split(splitRe)) {
            const clean = chunk.replace(/^\n+|\n+$/g, '').trim()
            if (clean && clean !== '&nbsp;') out.push(`<p>${clean}</p>`)
        }
    }
    const out: string[] = []
    for (const part of s.split(blockRe)) {
        if (!part) continue
        if (/^<(?:figure|h[1-6]|ul|ol|blockquote|img|p)\b/i.test(part)) {
            const pm = part.match(/^<p\b[^>]*>([\s\S]*?)<\/p>$/i)
            if (pm) pushParas(pm[1], out)
            else out.push(part.trim())
        } else {
            pushParas(part, out)
        }
    }
    return DOMPurify.sanitize(out.join(''))
}
export function useQ(f: () => any, d: any[], key?: string) {
    const [v, s] = useState<any>(() => (key ? peekCache(key) : undefined))
    useEffect(() => {
        let ok = true
        const cached = key ? peekCache(key) : undefined
        if (cached !== undefined) s(cached)
        else s(undefined)
        Promise.resolve(f()).then((r: any) => { if (ok) s(r) }).catch(() => ok && s((prev: any) => (prev !== undefined ? prev : null)))
        return () => { ok = false }
    }, d)
    return v
}
export const toast = (m: string) => window.dispatchEvent(new CustomEvent('t', { detail: m }))

const ICONS: Record<string, string> = {
    'home': 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    'book-open-cover': 'M2 5.5A2.5 2.5 0 0 1 4.5 3H11v17H4.5A2.5 2.5 0 0 1 2 17.5zm20 0A2.5 2.5 0 0 0 19.5 3H13v17h6.5a2.5 2.5 0 0 0 2.5-2.5z',
    'users': 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8m13 10v-2a4 4 0 0 0-3-3.87m-3-12a4 4 0 0 1 0 7.75',
    'picture': 'M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm4.5 6.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 16l-5-5-6 6-2.5-2.5L3 19',
    'info': 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-11v5m0-8h.01',
    'calendar-day': 'M3 8h18M7 3v3m10-3v3M5 5h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm3 8h4v4H8z',
    'user-lock': 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 10v-1a5 5 0 0 1 6-4.9M15 17h6v4h-6zm1.5 0v-1.5a1.5 1.5 0 0 1 3 0V17',
    'megaphone': 'M3 11v2a1 1 0 0 0 1 1h2l4 5h2l-2-5h4l6 3V5l-6 3H4a1 1 0 0 0-1 1z',
    'search': 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2-4.35-4.35',
    'menu-burger': 'M3 6h18M3 12h18M3 18h18',
    'cross-small': 'M6 6l12 12M18 6l-12 12',
    'angle-small-right': 'M9 6l6 6-6 6',
    'angle-small-up': 'M6 15l6-6 6 6',
    'angle-small-down': 'M6 9l6 6 6-6',
    'file-pdf': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6M8 15h8M8 18h5',
    'lock': 'M5 11h14v10H5zm3 0V7a4 4 0 0 1 8 0v4',
    'eye': 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    'eye-crossed': 'M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M6.5 6.5C4.2 8.2 2 12 2 12s4 7 10 7c2 0 3.8-.6 5.3-1.5M9.9 5.2A10.7 10.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-2.6 3.6',
    'arrow-right-to-bracket': 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3',
    'apps': 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
    'folder': 'M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    'globe': 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-20a15 15 0 0 1 0 20 15 15 0 0 1 0-20zM2 12h20',
    'sign-out-alt': 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14l5-5-5-5m5 5H9',
    'plus': 'M12 5v14M5 12h14',
    'pencil': 'M14.5 4.5l5 5L7 22H2v-5z',
    'trash': 'M3 6h18M8 6V4h8v2m-1 0v14a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1V6',
    'check': 'M5 13l4 4L19 7',
    'feather': 'M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5zM16 8L2 22M17.5 15H9',
    'award': 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zm-3.8-1.1L7 22l5-3 5 3-1.2-8.1',
    'graduation': 'M22 10L12 5 2 10l10 5 10-5zM6 12.5v5.5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5.5M22 10v6',
    'shield': 'M12 3l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V7z',
    'shield-check': 'M12 3l8 4v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V7z M9 12l2 2 4-4'
}
export const Fi = ({ n, c = '' }: { n: string; c?: string }) => (
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`fi inline-block shrink-0 ${c}`} aria-hidden="true">
        <path d={ICONS[n] || ICONS['info']} />
    </svg>
)

export function Toasts() { const [m, s] = useState(''); useEffect(() => { let tm: any; const h = (e: any) => { s(e.detail); clearTimeout(tm); tm = setTimeout(() => s(''), 3500) }; window.addEventListener('t', h); return () => { clearTimeout(tm); window.removeEventListener('t', h) } }, []); return m ? <div role="status" className="fixed bottom-4 right-4 bg-ink text-white px-4 py-2 z-50">{m}</div> : null }

const SEO_SITE = 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব'
const SEO_DESC = 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব — ক্যাম্পাস, প্রযুক্তি, দক্ষতা ও সাম্প্রতিক সংবাদের ডিজিটাল পোর্টাল'
function upsertMeta(attr: 'name' | 'property', key: string, val: string) {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null
    if (!val) { el?.remove(); return }
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el) }
    el.content = val
}
export function useSEO(opts: { title?: string; description?: string; image?: string; type?: string; noindex?: boolean; path?: string }) {
    useEffect(() => {
        const cleanDesc = (opts.description || SEO_DESC).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)
        const fullTitle = opts.title ? `${opts.title} — ${SEO_SITE}` : SEO_SITE
        const origin = typeof window !== 'undefined' ? window.location.origin : ''
        const canonPath = opts.path ?? (typeof window !== 'undefined' ? window.location.pathname : '/')
        const canonUrl = origin + canonPath
        const absImg = opts.image ? (opts.image.startsWith('http') ? opts.image : origin + (opts.image.startsWith('/') ? opts.image : '/' + opts.image)) : ''
        document.title = fullTitle
        upsertMeta('name', 'description', cleanDesc)
        upsertMeta('name', 'robots', opts.noindex ? 'noindex, nofollow' : 'index, follow')
        upsertMeta('property', 'og:title', fullTitle)
        upsertMeta('property', 'og:description', cleanDesc)
        upsertMeta('property', 'og:type', opts.type || 'website')
        upsertMeta('property', 'og:url', canonUrl)
        upsertMeta('property', 'og:image', absImg)
        upsertMeta('name', 'twitter:card', absImg ? 'summary_large_image' : 'summary')
        let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
        if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link) }
        link.href = canonUrl
    }, [opts.title, opts.description, opts.image, opts.type, opts.noindex, opts.path])
}

export function loadDraft<T extends Record<string, any>>(key: string, defaults: T): T {
    try {
        const raw = localStorage.getItem(key)
        if (!raw) return defaults
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object') return defaults
        return { ...defaults, ...parsed }
    } catch {
        return defaults
    }
}

export function saveDraft<T extends Record<string, any>>(key: string, data: T, mediaKeys: (keyof T)[] = []) {
    try {
        localStorage.setItem(key, JSON.stringify(data))
    } catch {
        try {
            const compact: any = { ...data }
            for (const k of mediaKeys) {
                const v = compact[k]
                if (typeof v === 'string' && v.startsWith('data:') && v.length > 180_000) compact[k] = ''
            }
            localStorage.setItem(key, JSON.stringify(compact))
        } catch { }
    }
}

export function clearDraft(key: string) {
    try { localStorage.removeItem(key) } catch { }
}
