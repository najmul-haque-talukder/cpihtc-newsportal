import { createContext, useContext, useEffect, useState } from 'react'
import { clearPubCache } from './lib'

export type Lang = 'bn' | 'en'

const LANG_STORAGE_KEY = 'cpithc_lang'
export const HAS_BN_RE = /[\u0980-\u09FF]/

export const SITE_NAMES: Record<Lang, string> = {
  bn: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব',
  en: 'Cumilla Polytechnic Institute High-Tech Club',
}

export const SITE_TAGLINES: Record<Lang, string> = {
  bn: 'প্রযুক্তি, দক্ষতা, উদ্ভাবন ও সৃজনশীলতায় আগামীর দিশা',
  en: 'Shaping the future through technology, skills, innovation & creativity',
}

const CAT_EN_BY_SLUG: Record<string, string> = {
  campus: 'Campus',
  national: 'National',
  education: 'Education',
  technology: 'Technology',
  sports: 'Sports',
  opinion: 'Opinion',
  'special-report': 'Special Report',
  alumni: 'Alumni',
  'talent-skills': 'Talent & Skills',
  poetry: 'Poetry',
  'student-writing': 'Student Writing',
  literature: 'Stories & Literature',
  others: 'Others',
}

const REL_EN_MAP: Record<string, string> = {
  'সদস্য': 'Member',
  'অ্যালামনাই': 'Alumni',
  'শিক্ষার্থী': 'Student',
  'প্রতিভাবান ও দক্ষ': 'Talented & Skilled',
  'শিক্ষক': 'Teacher',
  'সাংবাদিক': 'Journalist',
  'কর্মকর্তা': 'Official',
  'অতিথি': 'Guest',
  'অন্যান্য': 'Others',
}

type TrEntry = {
  title_en?: string
  excerpt_en?: string
  content_en?: string
  byline_en?: string
  photo_credit_en?: string
  tags_en?: string[]
}

const trStore = new Map<string, TrEntry>()
const textStore = new Map<string, string>()
const inflightCardIds = new Set<string>()
const inflightArticleIds = new Set<string>()
const inflightTexts = new Set<string>()
const trListeners = new Set<() => void>()
const notifyTr = () => trListeners.forEach(fn => fn())

export function getTranslatedEntry(id?: string): TrEntry | undefined {
  return id ? trStore.get(id) : undefined
}

export async function ensureCardsTranslated(items: any[]) {
  if (!Array.isArray(items) || !items.length) return
  const todo: string[] = []
  for (const item of items) {
    const id = item?.id
    if (!id || inflightCardIds.has(id)) continue
    const stored = trStore.get(id)
    const hasBn = (v?: string | null) => Boolean(v && HAS_BN_RE.test(v))
    const needsTitle = (!stored?.title_en && (!item.title_en || hasBn(item.title_en))) && HAS_BN_RE.test(item.title || '')
    const needsExcerpt = (!stored?.excerpt_en && (!item.excerpt_en || hasBn(item.excerpt_en))) && Boolean(item.excerpt && HAS_BN_RE.test(item.excerpt))
    const needsByline = (!stored?.byline_en && (!item.byline_en || hasBn(item.byline_en))) && Boolean(item.byline && HAS_BN_RE.test(item.byline))
    const needsTags = (!stored?.tags_en && (!item.tags_en?.length || item.tags_en.some(hasBn))) && Array.isArray(item.tags) && item.tags.some((t: string) => HAS_BN_RE.test(t || ''))
    if (needsTitle || needsExcerpt || needsByline || needsTags) {
      todo.push(id)
      inflightCardIds.add(id)
    }
  }
  if (!todo.length) return
  try {
    const res = await fetch('/api/translate-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: todo.slice(0, 30) }),
    })
    if (!res.ok) return
    const data = await res.json().catch(() => null)
    if (data && typeof data === 'object') {
      Object.entries(data).forEach(([id, val]: any) => {
        const prev = trStore.get(id) || {}
        trStore.set(id, { ...prev, ...val })
      })
      clearPubCache()
      notifyTr()
    }
  } catch {
  } finally {
    todo.forEach(id => inflightCardIds.delete(id))
  }
}

export async function ensureArticleTranslated(article: any): Promise<boolean> {
  const id = article?.id
  if (!id || inflightArticleIds.has(id)) return false
  const stored = trStore.get(id)
  const hasBn = (v?: string | null) => Boolean(v && HAS_BN_RE.test(v))
  const needs =
    (!stored?.title_en && (!article.title_en || hasBn(article.title_en)) && HAS_BN_RE.test(article.title || '')) ||
    (!stored?.content_en && (!article.content_en || hasBn(article.content_en)) && Boolean(article.content && HAS_BN_RE.test(article.content))) ||
    (!stored?.byline_en && (!article.byline_en || hasBn(article.byline_en)) && Boolean(article.byline && HAS_BN_RE.test(article.byline))) ||
    (!stored?.photo_credit_en && (!article.photo_credit_en || hasBn(article.photo_credit_en)) && Boolean(article.photo_credit && HAS_BN_RE.test(article.photo_credit))) ||
    (!stored?.tags_en && (!article.tags_en?.length || article.tags_en.some(hasBn)) && Array.isArray(article.tags) && article.tags.some((t: string) => HAS_BN_RE.test(t || '')))
  if (!needs) return false
  inflightArticleIds.add(id)
  try {
    const res = await fetch('/api/translate-article', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, slug: article.slug }),
    })
    if (!res.ok) return false
    const data = await res.json().catch(() => null)
    if (data?.id) {
      const prev = trStore.get(data.id) || {}
      trStore.set(data.id, {
        ...prev,
        title_en: data.title_en,
        excerpt_en: data.excerpt_en,
        content_en: data.content_en,
        byline_en: data.byline_en,
        photo_credit_en: data.photo_credit_en,
        tags_en: data.tags_en,
      })
      clearPubCache()
      notifyTr()
      return true
    }
    return false
  } catch {
    return false
  } finally {
    inflightArticleIds.delete(id)
  }
}

export async function ensureTextsTranslated(rawList: (string | null | undefined)[], opts?: { rich?: boolean }) {
  const rich = Boolean(opts?.rich)
  const todo: string[] = []
  for (const item of rawList) {
    const s = String(item || '').trim()
    const key = (rich ? 'R:' : 'P:') + s
    if (!s || !HAS_BN_RE.test(s) || textStore.has(key) || inflightTexts.has(key)) continue
    if (s.length > 20000) continue
    todo.push(s)
    inflightTexts.add(key)
  }
  if (!todo.length) return
  const chunkSize = rich ? 6 : 55
  try {
    for (let i = 0; i < todo.length; i += chunkSize) {
      const slice = todo.slice(i, i + chunkSize)
      const res = await fetch('/api/translate-texts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: slice, rich }),
      })
      if (!res.ok) continue
      const data = await res.json().catch(() => null)
      if (data && typeof data === 'object') {
        Object.entries(data).forEach(([src, en]) => {
          if (typeof en === 'string' && en.trim()) {
            textStore.set((rich ? 'R:' : 'P:') + src, en)
          }
        })
        notifyTr()
      }
    }
  } catch {
  } finally {
    todo.forEach(s => inflightTexts.delete((rich ? 'R:' : 'P:') + s))
  }
}

export function txStr(raw?: string | null, lang: Lang = 'bn', rich = false): string {
  if (!raw) return ''
  if (lang !== 'en') return raw
  const trimmed = raw.trim()
  if (!trimmed || !HAS_BN_RE.test(trimmed)) return raw
  return textStore.get((rich ? 'R:' : 'P:') + trimmed) || raw
}

type LangCtx = {
  lang: Lang
  setLang: (l: Lang) => void
  tx: <T = string>(bn: T, en: T) => T
  trTick: number
}

const Ctx = createContext<LangCtx>({
  lang: 'bn',
  setLang: () => { },
  tx: (bn) => bn,
  trTick: 0,
})

function readInitialLang(): Lang {
  try {
    const sp = new URLSearchParams(window.location.search).get('lang')
    if (sp === 'en' || sp === 'bn') {
      localStorage.setItem(LANG_STORAGE_KEY, sp)
      return sp
    }
    const saved = localStorage.getItem(LANG_STORAGE_KEY)
    if (saved === 'en' || saved === 'bn') return saved
  } catch { }
  return 'bn'
}

export function LangProvider({ children }: { children: any }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang)
  const [trTick, setTrTick] = useState(0)

  const setLang = (next: Lang) => {
    setLangState(next)
    try { localStorage.setItem(LANG_STORAGE_KEY, next) } catch { }
  }

  useEffect(() => {
    const bump = () => setTrTick(t => t + 1)
    trListeners.add(bump)
    return () => { trListeners.delete(bump) }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'bn'
    document.body.dataset.lang = lang
  }, [lang])

  return (
    <Ctx.Provider value={{ lang, setLang, tx: (bn, en) => (lang === 'en' ? en : bn), trTick }}>
      {children}
    </Ctx.Provider>
  )
}

export const useLang = () => useContext(Ctx)

export function dtLang(s?: string | null, lang: Lang = 'bn', opts?: Intl.DateTimeFormatOptions) {
  if (!s) return ''
  return new Date(s).toLocaleDateString(
    lang === 'en' ? 'en-US' : 'bn-BD',
    opts || { year: 'numeric', month: 'long', day: 'numeric' }
  )
}

export function fmtNum(n: number | string | null | undefined, lang: Lang = 'bn') {
  const v = Number(n ?? 0)
  return v.toLocaleString(lang === 'en' ? 'en-US' : 'bn-BD')
}

export function catLabel(cat: { name?: string; slug?: string } | null | undefined, lang: Lang, fallback?: string) {
  if (lang === 'en') {
    if (cat?.slug && CAT_EN_BY_SLUG[cat.slug]) return CAT_EN_BY_SLUG[cat.slug]
    if (cat?.name) return txStr(cat.name, 'en')
    return fallback || 'News'
  }
  return cat?.name || fallback || 'সংবাদ'
}

export function relLabel(rel?: string | null, lang: Lang = 'bn') {
  if (!rel) return ''
  return lang === 'en' ? (REL_EN_MAP[rel] || txStr(rel, 'en')) : rel
}

export function pickField(obj: any, field: string, lang: Lang): string {
  if (!obj) return ''
  if (lang === 'en') {
    const cached = obj.id ? trStore.get(obj.id)?.[`${field}_en` as keyof TrEntry] : undefined
    if (typeof cached === 'string' && cached.trim()) return cached
    const enVal = obj[`${field}_en`]
    if (typeof enVal === 'string' && enVal.trim()) return enVal
  }
  return obj[field] || ''
}

export function pickArr(obj: any, field: string, lang: Lang): string[] {
  const orig = Array.isArray(obj?.[field]) ? obj[field] : []
  if (lang !== 'en') return orig
  const cached = obj?.id ? trStore.get(obj.id)?.[`${field}_en` as keyof TrEntry] : undefined
  if (Array.isArray(cached) && cached.length) return cached
  const enArr = obj?.[`${field}_en`]
  if (Array.isArray(enArr) && enArr.length) return enArr
  return orig.map((s: string) => txStr(s, 'en'))
}
