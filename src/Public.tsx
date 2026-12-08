import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Fragment, useEffect, useRef, useState } from 'react'
import { api, useQ, L, cl, Fi, toast, renderRichText, prefetch, primeCache, useSEO } from './lib'
import { InlineAdBanner, readSiteCache } from './Ads'
import { SITE_NAMES, SITE_TAGLINES, catLabel, dtLang, ensureArticleTranslated, ensureCardsTranslated, ensureTextsTranslated, fmtNum, pickArr, pickField, relLabel, txStr, useLang } from './i18n'

const REL = ['সদস্য', 'অ্যালামনাই', 'শিক্ষার্থী', 'প্রতিভাবান ও দক্ষ', 'শিক্ষক', 'সাংবাদিক', 'কর্মকর্তা', 'অতিথি', 'অন্যান্য']

function FadeImg({ s, c = '', alt = '', eager = false }: any) {
  const [ok, setOk] = useState(false)
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => { setOk(Boolean(ref.current?.complete && ref.current?.naturalWidth > 0)) }, [s])
  return <div className={'relative overflow-hidden ' + c}>
    {!ok && <div className="shimmer absolute inset-0" />}
    <img ref={ref} src={s} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" alt={alt} onLoad={() => setOk(true)} onError={() => setOk(true)} className={'w-full h-full object-cover object-center transition-opacity duration-300 ' + (ok ? 'opacity-100' : 'opacity-0')} />
  </div>
}

const Img = ({ s, c = '', alt = '', eager = false }: any) => {
  const { tx } = useLang()
  return s ? <FadeImg s={s} c={c} alt={alt} eager={eager} /> : <div className={'bg-off border border-line grid place-items-center text-mute ' + c}><span className="flex flex-col items-center gap-1"><Fi n="picture" c="text-2xl" /><span>{tx('ছবি নেই', 'No Photo')}</span></span></div>
}

const Sk = () => <div className="space-y-4 py-8"><div className="shimmer h-7 w-2/3" /><div className="shimmer h-52 w-full" /><div className="grid grid-cols-3 gap-4"><div className="shimmer h-4" /><div className="shimmer h-4" /><div className="shimmer h-4" /></div></div>
const Empty = ({ m }: any) => <p className="py-16 text-center text-mute">{m}</p>

const H = ({ t, to }: any) => {
  const { tx } = useLang()
  return <div className="flex items-end justify-between border-t-2 border-ink mt-10 mb-4 pt-2"><h2 className="text-2xl font-bold !leading-[1.58] border-b-2 border-red">{t}</h2>{to && <Link to={to} className="text-red text-sm inline-flex items-center gap-0.5">{tx('সব দেখুন', 'View all')}<Fi n="angle-small-right" /></Link>}</div>
}

const collectPeopleTexts = (list: any[]) =>
  (list || []).flatMap(p => [p?.name, p?.batch, p?.achievement, p?.introduction, ...(p?.skills || [])])
const collectMemoryTexts = (list: any[]) => (list || []).map(m => m?.title)
const collectCommitteeTexts = (list: any[]) =>
  (list || []).flatMap(c => [c?.name, c?.designation, c?.committee_name, c?.batch, c?.bio])

const JCard = ({ e, big, noImg }: any) => {
  const { lang, tx, trTick: _ } = useLang()
  void _
  const title = pickField(e, 'title', lang)
  const excerpt = pickField(e, 'excerpt', lang)
  const byline = pickField(e, 'byline', lang)
  const tags = pickArr(e, 'tags', lang)
  return <Link to={L('/news', e.slug)} onMouseEnter={() => prefetch('/journal/' + encodeURIComponent(e.slug))} onFocus={() => prefetch('/journal/' + encodeURIComponent(e.slug))} className="block group">{!noImg && <div className="overflow-hidden"><Img s={e.cover_image} alt={title} eager={big} c={big ? 'h-48 sm:h-auto sm:aspect-[16/9]' : 'h-40 sm:h-auto sm:aspect-[16/10]'} /></div>}
    <p className={'text-red text-sm ' + (noImg ? '' : 'mt-2')}>{catLabel(e.categories, lang, tx('সংবাদ', 'News'))} <span className="text-mute">• {dtLang(e.published_at, lang)}{byline ? ` • ${byline}` : ''}</span></p>
    <h3 className={'font-bold group-hover:text-red ' + (big ? 'text-2xl sm:text-3xl md:text-4xl !leading-[1.55]' : 'text-xl !leading-[1.58]')}>{title}</h3><p className="text-mute line-clamp-3">{excerpt}</p>
    {!!tags.length && <div className="flex flex-wrap gap-1.5 mt-2">{tags.slice(0, 3).map((t: string) => <span key={t} className="text-[11px] bg-off border border-line px-2 py-0.5 text-ink">{t}</span>)}</div>}</Link>
}

const PCard = ({ p }: any) => {
  const { lang, trTick: _ } = useLang()
  void _
  const name = txStr(p.name, lang)
  const batch = txStr(p.batch, lang)
  const achievement = txStr(p.achievement, lang)
  const intro = txStr(p.introduction, lang)
  const skills = (p.skills || []).map((s: string) => txStr(s, lang))
  return <Link to={L('/people', p.slug)} onMouseEnter={() => prefetch('/people/' + encodeURIComponent(p.slug))} onFocus={() => prefetch('/people/' + encodeURIComponent(p.slug))} className="block group"><div className="h-52 sm:h-auto sm:aspect-[4/5] overflow-hidden">{p.profile_image ? <img src={p.profile_image} loading="lazy" decoding="async" alt={name} className={'w-full h-full ' + (/\.png(\?|$)/i.test(p.profile_image) ? 'object-contain object-bottom' : 'object-cover object-top')} /> : <Img s={null} c="h-full" />}</div>
    <h3 className="font-bold text-lg !leading-[1.58] mt-2 group-hover:text-red">{name}</h3><p className="text-red text-sm">{relLabel(p.relationship, lang)}{batch ? <span className="text-mute"> • {batch}</span> : p.first_met_date ? <span className="text-mute"> • {dtLang(p.first_met_date, lang)}</span> : null}</p>
    {achievement && <p className="text-xs font-medium text-ink line-clamp-1">{achievement}</p>}
    <p className="text-mute text-sm line-clamp-2">{intro}</p>
    {!!skills.length && <div className="flex flex-wrap gap-1 mt-1.5">{skills.slice(0, 3).map((s: string) => <span key={s} className="text-[11px] bg-off border border-line px-1.5 py-0.5 text-ink">{s}</span>)}</div>}</Link>
}

const MCard = ({ m }: any) => {
  const { lang, trTick: _ } = useLang()
  void _
  const title = txStr(m.title, lang)
  return <Link to={L('/gallery', m.slug)} onMouseEnter={() => prefetch('/memories/' + encodeURIComponent(m.slug))} onFocus={() => prefetch('/memories/' + encodeURIComponent(m.slug))} className="block group"><div className="overflow-hidden"><Img s={m.memory_gallery?.[0]?.image_url} alt={title} c="h-44 sm:h-auto sm:aspect-[4/3]" /></div>
    <h3 className="font-bold text-lg !leading-[1.58] mt-2 group-hover:text-red">{title}</h3><p className="text-mute text-sm">{dtLang(m.event_date, lang)}</p></Link>
}

const CCard = ({ c }: any) => {
  const { lang, trTick: _ } = useLang()
  void _
  const name = txStr(c.name, lang)
  const desig = txStr(c.designation, lang)
  const batch = txStr(c.batch, lang)
  const bio = txStr(c.bio, lang)
  const card = <div className="border border-line bg-white p-3 flex flex-col h-full group">
    <div className="h-52 sm:h-auto sm:aspect-[4/5] overflow-hidden mb-3">
      {c.photo ? <img src={c.photo} loading="lazy" decoding="async" alt={name} className={'w-full h-full ' + (/\.png(\?|$)/i.test(c.photo) ? 'object-contain object-bottom bg-off' : 'object-cover object-top')} /> : <Img s={null} c="h-full" />}
    </div>
    <div>
      <span className="inline-block bg-red text-white text-xs font-bold px-2 py-0.5 mb-1.5">{desig}</span>
      <h3 className="font-bold text-lg !leading-[1.58] group-hover:text-red">{name}</h3>
      {batch && <p className="text-xs text-mute mt-0.5">{batch}</p>}
      {bio && <p className="text-mute text-sm mt-1.5 line-clamp-2">{bio}</p>}
    </div>
  </div>
  return c.person?.slug
    ? <Link to={L('/people', c.person.slug)} onMouseEnter={() => prefetch('/people/' + encodeURIComponent(c.person.slug))} className="block h-full">{card}</Link>
    : card
}

const Grid = ({ c, children }: any) => <div className={'grid gap-6 grid-cols-1 sm:grid-cols-2 ' + c}>{children}</div>

export function Home() {
  const { lang, tx } = useLang()
  const home = useQ(() => api('/home').then(d => {
    if (d) {
      if (d.site) {
        primeCache('/site', d.site)
        try { localStorage.setItem('tt_site', JSON.stringify(d.site)) } catch { }
        window.dispatchEvent(new Event('site-primed'))
      }
      if (d.journal) primeCache('/journal?limit=9', d.journal)
      if (d.people) primeCache('/people?limit=4', d.people)
      if (d.memories) primeCache('/memories?limit=4', d.memories)
    }
    return d
  }), [], '/home')
  useSEO({
    description: lang === 'en' ? `${SITE_NAMES.en} — Digital portal for campus news, technology, skills & student achievements` : (home?.site?.tagline || `${SITE_NAMES.bn} — ক্যাম্পাস, প্রযুক্তি, দক্ষতা ও সাম্প্রতিক সংবাদের ডিজিটাল পোর্টাল`),
    image: home?.site?.logo,
    path: '/'
  })
  useEffect(() => {
    if (lang !== 'en' || !home) return
    const jAll = [...(home.journal || []), ...(home.writings || []), ...(home.talents || []), ...(home.alumniPosts || [])]
    ensureCardsTranslated(jAll)
    ensureTextsTranslated([
      ...jAll.map((x: any) => x?.categories?.name),
      ...collectPeopleTexts([...(home.people || []), ...(home.skilledPeople || []), ...(home.alumni || [])]),
      ...collectMemoryTexts(home.memories || []),
      ...collectCommitteeTexts(home.committee || []),
    ])
  }, [lang, home])
  if (home === undefined) return <Sk />
  const j = home?.journal || []
  const p = home?.people || []
  const m = home?.memories || []
  const w = home?.writings || []
  const tl = home?.talents || []
  const sp = home?.skilledPeople || []
  const al = home?.alumni || []
  const ap = home?.alumniPosts || []
  const cm = home?.committee || []
  const [f, ...r] = j
  const side = r.slice(0, 4)
  return <div>
    {f ? (side.length ? <section className="grid lg:grid-cols-3 gap-8 py-6"><div className="lg:col-span-2"><JCard e={f} big /></div>
      <aside className="lg:border-l lg:border-line lg:pl-6"><div className="flex items-center justify-between border-b-2 border-red pb-1.5 mb-3"><h2 className="text-lg font-bold !leading-[1.55] text-red">{tx('সাম্প্রতিক সংবাদ', 'Latest News')}</h2><Link to="/news" className="text-xs text-red inline-flex items-center gap-0.5">{tx('সব দেখুন', 'View all')}<Fi n="angle-small-right" /></Link></div><div className="divide-y divide-line">{side.map((e: any) => <div key={e.id} className="py-3 first:pt-0"><JCard e={e} noImg /></div>)}</div></aside></section>
      : <section className="py-6"><JCard e={f} big /></section>)
      : <Empty m={tx('এখনো কোনো সংবাদ প্রকাশিত হয়নি। প্রশাসক প্যানেল থেকে প্রথম সংবাদটি যোগ করুন।', 'No news published yet. Add your first post from the Admin panel.')} />}
    {r.length > 4 && <><H t={tx('আরও সাম্প্রতিক সংবাদ', 'More Recent News')} to="/news" /><Grid c="md:grid-cols-3">{r.slice(4).map((e: any) => <JCard key={e.id} e={e} />)}</Grid></>}
    <H t={tx('শিক্ষার্থীদের লেখালেখি ও কবিতা', 'Student Writings & Poetry')} to="/writings" />{w.length ? <Grid c="md:grid-cols-3">{w.map((e: any) => <JCard key={e.id} e={e} />)}</Grid> : <Empty m={tx('এখনো কোনো কবিতা বা লেখা প্রকাশিত হয়নি।', 'No poetry or writings published yet.')} />}
    <H t={tx('ট্যালেন্ট ও দক্ষতা', 'Talent & Skills')} to="/talent" />{(tl.length || sp.length) ? <div className="space-y-6">{!!sp.length && <Grid c="md:grid-cols-3 lg:grid-cols-4">{sp.map((x: any) => <PCard key={x.id} p={x} />)}</Grid>}{!!tl.length && <Grid c="md:grid-cols-3">{tl.map((e: any) => <JCard key={e.id} e={e} />)}</Grid>}</div> : <Empty m={tx('এখনো কোনো ট্যালেন্ট বা দক্ষতা প্রোফাইল যোগ করা হয়নি।', 'No talent or skill profiles added yet.')} />}
    <H t={tx('অ্যালামনাই', 'Alumni')} to="/alumni" />{(al.length || ap.length) ? <div className="space-y-6">{!!al.length && <Grid c="md:grid-cols-3 lg:grid-cols-4">{al.map((x: any) => <PCard key={x.id} p={x} />)}</Grid>}{!!ap.length && <Grid c="md:grid-cols-3">{ap.map((e: any) => <JCard key={e.id} e={e} />)}</Grid>}</div> : <Empty m={tx('এখনো কোনো অ্যালামনাই তথ্য যোগ করা হয়নি।', 'No alumni profiles added yet.')} />}
    <H t={tx('সদস্য ও ব্যক্তিত্ব', 'Members & People')} to="/people" />{p?.length ? <Grid c="md:grid-cols-3 lg:grid-cols-4">{p.map((x: any) => <PCard key={x.id} p={x} />)}</Grid> : <Empty m={tx('এখনো কোনো প্রোফাইল যোগ করা হয়নি।', 'No profiles added yet.')} />}
    <H t={tx('ছবির গ্যালারি', 'Photo Gallery')} to="/gallery" />{m?.length ? <Grid c="lg:grid-cols-4">{m.map((x: any) => <MCard key={x.id} m={x} />)}</Grid> : <Empty m={tx('এখনো কোনো ছবি যোগ করা হয়নি।', 'No gallery albums added yet.')} />}
    <H t={tx('কার্যনির্বাহী কমিটি', 'Executive Committee')} to="/committee" />{cm.length ? <Grid c="md:grid-cols-3 lg:grid-cols-4">{cm.map((c: any) => <CCard key={c.id} c={c} />)}</Grid> : <Empty m={tx('এখনো কোনো কমিটির তথ্য যোগ করা হয়নি।', 'No committee members added yet.')} />}
  </div>
}

export function Journal() {
  const { lang, tx } = useLang()
  useSEO({
    title: tx('সাম্প্রতিক সংবাদ', 'Latest News'),
    description: tx('কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের সাম্প্রতিক ক্যাম্পাস, প্রযুক্তি ও শিক্ষা বিষয়ক সংবাদ।', 'Latest campus, technology, and education news from Cumilla Polytechnic Institute High-Tech Club.'),
    path: '/news'
  })
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [yr, setYr] = useState(''); const [lim, setLim] = useState(9)
  const cats = useQ(() => api('/categories'), [], '/categories')
  const y = new Date().getFullYear()
  const jUrl = `/journal?limit=${lim + 1}&q=${encodeURIComponent(q)}&cat=${cat}&year=${yr}`
  const rows = useQ(() => api(jUrl), [q, cat, yr, lim], jUrl)
  useEffect(() => {
    if (lang !== 'en') return
    if (Array.isArray(rows) && rows.length) ensureCardsTranslated(rows)
    if (Array.isArray(cats) && cats.length) ensureTextsTranslated(cats.map((c: any) => c.name))
  }, [lang, rows, cats])
  return <div className="py-6"><h2 className="text-2xl sm:text-3xl md:text-4xl font-bold !leading-[1.55] mb-4">{tx('সাম্প্রতিক সংবাদ', 'Latest News')}</h2>
    <div className="grid md:grid-cols-3 gap-3 mb-6 pb-4 border-b border-line">
      <input className="inp" placeholder={tx('শিরোনাম বা সংবাদে খুঁজুন…', 'Search headlines or news…')} aria-label={tx('অনুসন্ধান', 'Search')} value={q} onChange={e => { setQ(e.target.value); setLim(9) }} />
      <select className="inp" aria-label={tx('বিভাগ', 'Category')} value={cat} onChange={e => setCat(e.target.value)}><option value="">{tx('সব বিভাগ', 'All Categories')}</option>{cats?.map((c: any) => <option key={c.id} value={c.id}>{catLabel(c, lang)}</option>)}</select>
      <select className="inp" aria-label={tx('বছর', 'Year')} value={yr} onChange={e => setYr(e.target.value)}><option value="">{tx('সব বছর', 'All Years')}</option>{Array.from({ length: 10 }, (_, i) => y - i).map(v => <option key={v} value={v}>{new Date(v, 5).toLocaleDateString(lang === 'en' ? 'en-US' : 'bn-BD', { year: 'numeric' })}</option>)}</select></div>
    {rows === undefined ? <Sk /> : rows === null ? <Empty m={tx('সংবাদ লোড করা যায়নি। সার্ভার চালু আছে কি না দেখুন।', 'Unable to load news. Please check if the server is running.')} /> : !rows.length ? <Empty m={tx('কোনো সংবাদ পাওয়া যায়নি।', 'No news found.')} /> : <><Grid c="md:grid-cols-3">{rows.slice(0, lim).map((e: any) => <JCard key={e.id} e={e} />)}</Grid>
      {rows.length > lim && <div className="text-center mt-8"><button className="btn2" onClick={() => setLim(lim + 9)}>{tx('আরও দেখুন', 'Load More')}</button></div>}</>}</div>
}

const WRITING_TABS: [string, string, string][] = [
  ['student-writing,poetry,literature,opinion', 'সব লেখা', 'All Writings'],
  ['student-writing', 'শিক্ষার্থীদের লেখালেখি', 'Student Writing'],
  ['poetry', 'কবিতা', 'Poetry'],
  ['literature', 'গল্প ও সাহিত্য', 'Stories & Literature'],
  ['opinion', 'মতামত', 'Opinion']
]

export function Writings() {
  const { lang, tx } = useLang()
  useSEO({
    title: tx('শিক্ষার্থীদের লেখালেখি ও কবিতা', 'Student Writings & Poetry'),
    description: tx('শিক্ষার্থীদের কবিতা, গল্প, সাহিত্য, মতামত ও সৃজনশীল লেখা।', 'Student poetry, stories, literature, opinions, and creative writings.'),
    path: '/writings'
  })
  const [q, setQ] = useState(''); const [tab, setTab] = useState(WRITING_TABS[0][0]); const [yr, setYr] = useState(''); const [lim, setLim] = useState(9)
  const y = new Date().getFullYear()
  const wUrl = `/journal?limit=${lim + 1}&catSlug=${encodeURIComponent(tab)}&q=${encodeURIComponent(q)}&year=${yr}`
  const rows = useQ(() => api(wUrl), [q, tab, yr, lim], wUrl)
  useEffect(() => {
    if (lang === 'en' && Array.isArray(rows) && rows.length) {
      ensureCardsTranslated(rows)
      ensureTextsTranslated(rows.map((x: any) => x?.categories?.name))
    }
  }, [lang, rows])
  return <div className="py-6">
    <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold !leading-[1.55]">{tx('শিক্ষার্থীদের লেখালেখি ও কবিতা', 'Student Writings & Poetry')}</h2>
    <p className="text-mute text-base sm:text-lg mb-4">{tx('শিক্ষার্থীদের কবিতা, গল্প, সাহিত্য, মতামত ও সৃজনশীল লেখা।', 'Student poetry, stories, literature, opinions, and creative writings.')}</p>
    <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-4">
      {WRITING_TABS.map(([slug, bn, en]) => (
        <button key={slug} onClick={() => { setTab(slug); setLim(9) }} className={'px-2.5 sm:px-3 py-1 text-sm sm:text-base border ' + (tab === slug ? 'bg-red text-white border-red' : 'border-line')}>{tx(bn, en)}</button>
      ))}
    </div>
    <div className="grid md:grid-cols-[2fr_1fr] gap-3 mb-6 pb-4 border-b border-line">
      <input className="inp" placeholder={tx('শিরোনাম, লেখক বা লেখায় খুঁজুন…', 'Search titles, authors, or writings…')} aria-label={tx('অনুসন্ধান', 'Search')} value={q} onChange={e => { setQ(e.target.value); setLim(9) }} />
      <select className="inp" aria-label={tx('বছর', 'Year')} value={yr} onChange={e => setYr(e.target.value)}><option value="">{tx('সব বছর', 'All Years')}</option>{Array.from({ length: 10 }, (_, i) => y - i).map(v => <option key={v} value={v}>{new Date(v, 5).toLocaleDateString(lang === 'en' ? 'en-US' : 'bn-BD', { year: 'numeric' })}</option>)}</select>
    </div>
    {rows === undefined ? <Sk /> : rows === null ? <Empty m={tx('তথ্য লোড করা যায়নি। সার্ভার চালু আছে কি না দেখুন।', 'Unable to load writings. Check server connection.')} /> : !rows.length ? <Empty m={tx('এখনো কোনো লেখা বা কবিতা পাওয়া যায়নি।', 'No writings or poetry found yet.')} /> : <><Grid c="md:grid-cols-3">{rows.slice(0, lim).map((e: any) => <JCard key={e.id} e={e} />)}</Grid>
      {rows.length > lim && <div className="text-center mt-8"><button className="btn2" onClick={() => setLim(lim + 9)}>{tx('আরও দেখুন', 'Load More')}</button></div>}</>}
  </div>
}

export function Talent() {
  const { lang, tx } = useLang()
  useSEO({
    title: tx('ট্যালেন্ট ও দক্ষতা', 'Talent & Skills'),
    description: tx('শিক্ষার্থীদের কারিগরি দক্ষতা, উদ্ভাবন, প্রজেক্ট, পুরস্কার ও সৃজনশীল প্রতিভার প্রদর্শনী।', 'Showcase of student technical skills, innovation, projects, awards, and creative talent.'),
    path: '/talent'
  })
  const [q, setQ] = useState('')
  const pUrl = `/people?skilled=1&q=${encodeURIComponent(q)}`
  const jUrl = `/journal?limit=12&catSlug=talent-skills&q=${encodeURIComponent(q)}`
  const people = useQ(() => api(pUrl), [q], pUrl)
  const posts = useQ(() => api(jUrl), [q], jUrl)
  useEffect(() => {
    if (lang !== 'en') return
    if (Array.isArray(posts) && posts.length) {
      ensureCardsTranslated(posts)
      ensureTextsTranslated(posts.map((x: any) => x?.categories?.name))
    }
    if (Array.isArray(people) && people.length) ensureTextsTranslated(collectPeopleTexts(people))
  }, [lang, posts, people])
  const allSkills = Array.from(new Set((people || []).flatMap((p: any) => p.skills || []))).slice(0, 12) as string[]
  const { trTick: _ } = useLang(); void _
  return <div className="py-6">
    <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold !leading-[1.55]">{tx('ট্যালেন্ট ও দক্ষতা', 'Talent & Skills')}</h2>
    <p className="text-mute text-base sm:text-lg mb-4">{tx('শিক্ষার্থীদের কারিগরি দক্ষতা, উদ্ভাবন, প্রজেক্ট, পুরস্কার ও সৃজনশীল প্রতিভার প্রদর্শনী।', 'Showcase of student technical skills, innovation, projects, awards, and creative talent.')}</p>
    <div className="mb-4 pb-4 border-b border-line space-y-3">
      <input className="inp max-w-xl" placeholder={tx('নাম, দক্ষতা (যেমন: ওয়েব, রোবটিক্স, ডিজাইন) বা শিরোনামে খুঁজুন…', 'Search by name, skill (e.g. Web, Robotics, Design), or headline…')} aria-label={tx('অনুসন্ধান', 'Search')} value={q} onChange={e => setQ(e.target.value)} />
      {!!allSkills.length && <div className="flex flex-wrap gap-1.5 items-center text-xs">
        <span className="text-mute mr-1">{tx('দক্ষতা:', 'Skills:')}</span>
        {q && <button onClick={() => setQ('')} className="px-2 py-0.5 border border-red text-red">{tx('সব দেখুন', 'Show All')}</button>}
        {allSkills.map(s => <button key={s} onClick={() => setQ(s)} className={'px-2 py-0.5 border ' + (q === s ? 'bg-red text-white border-red' : 'border-line bg-off hover:border-red')}>{txStr(s, lang)}</button>)}
      </div>}
    </div>
    <H t={tx('দক্ষ ও প্রতিভাবান শিক্ষার্থী ও সদস্য', 'Skilled & Talented Students and Members')} />
    {people === undefined ? <Sk /> : !people?.length ? <Empty m={tx('কোনো দক্ষতা বা ট্যালেন্ট প্রোফাইল পাওয়া যায়নি।', 'No talent or skill profiles found.')} /> : <Grid c="md:grid-cols-3 lg:grid-cols-4">{people.map((p: any) => <PCard key={p.id} p={p} />)}</Grid>}
    <H t={tx('ট্যালেন্ট ও দক্ষতা বিষয়ক লেখা ও অর্জন', 'Talent Stories & Achievements')} />
    {posts === undefined ? <Sk /> : !posts?.length ? <Empty m={tx('এখনো কোনো ট্যালেন্ট ও দক্ষতা বিষয়ক পোস্ট প্রকাশিত হয়নি।', 'No talent & skill stories published yet.')} /> : <Grid c="md:grid-cols-3">{posts.map((e: any) => <JCard key={e.id} e={e} />)}</Grid>}
  </div>
}

const COMMITTEE_GROUPS: [string, string, string][] = [
  ['executive', 'কার্যনির্বাহী কমিটি', 'Executive Committee'],
  ['advisory', 'উপদেষ্টা পরিষদ', 'Advisory Panel'],
  ['past', 'সাবেক কমিটি', 'Past Committees'],
  ['', 'সকল', 'All']
]

export function CommitteePage() {
  const { lang, tx, trTick: _ } = useLang()
  void _
  useSEO({
    title: tx('কমিটি ও নেতৃত্ব', 'Committee & Leadership'),
    description: tx('কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের কার্যনির্বাহী কমিটি, উপদেষ্টা পরিষদ ও পূর্ববর্তী নেতৃত্ব।', 'Executive committee, advisory panel, and past leadership of Cumilla Polytechnic Institute High-Tech Club.'),
    path: '/committee'
  })
  const [grp, setGrp] = useState('executive')
  const [q, setQ] = useState('')
  const cUrl = `/committee?group=${grp}&q=${encodeURIComponent(q)}`
  const rows = useQ(() => api(cUrl), [grp, q], cUrl)
  useEffect(() => {
    if (lang === 'en' && Array.isArray(rows) && rows.length) ensureTextsTranslated(collectCommitteeTexts(rows))
  }, [lang, rows])
  const grouped: Record<string, any[]> = {}
  ;(rows || []).forEach((item: any) => {
    const key = txStr(item.committee_name?.trim(), lang) || tx('কার্যনির্বাহী কমিটি', 'Executive Committee')
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(item)
  })
  const entries = Object.entries(grouped)
  return <div className="py-6">
    <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold !leading-[1.55]">{tx('কমিটি ও নেতৃত্ব', 'Committee & Leadership')}</h2>
    <p className="text-mute text-base sm:text-lg mb-4">{tx('কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের কার্যনির্বাহী কমিটি, উপদেষ্টা পরিষদ ও পূর্ববর্তী নেতৃত্ব।', 'Executive committee, advisory panel, and past leadership of Cumilla Polytechnic Institute High-Tech Club.')}</p>
    <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-4">
      {COMMITTEE_GROUPS.map(([k, bn, en]) => (
        <button key={k} onClick={() => setGrp(k)} className={'px-2.5 sm:px-3 py-1 text-sm sm:text-base border ' + (grp === k ? 'bg-red text-white border-red' : 'border-line')}>{tx(bn, en)}</button>
      ))}
    </div>
    <div className="mb-6 pb-4 border-b border-line">
      <input className="inp max-w-xl" placeholder={tx('নাম, পদবি, কমিটির নাম বা ব্যাচে খুঁজুন…', 'Search by name, role, committee, or batch…')} aria-label={tx('অনুসন্ধান', 'Search')} value={q} onChange={e => setQ(e.target.value)} />
    </div>
    {rows === undefined ? <Sk /> : rows === null ? <Empty m={tx('তথ্য লোড করা যায়নি। সার্ভার চালু আছে কি না দেখুন।', 'Unable to load committee data.')} /> : !entries.length ? <Empty m={tx('এই বিভাগে এখনো কোনো কমিটির সদস্য যোগ করা হয়নি।', 'No committee members added in this group yet.')} /> : <div className="space-y-8">
      {entries.map(([title, list]) => (
        <section key={title}>
          <div className="flex items-end justify-between border-t-2 border-ink mb-4 pt-2">
            <h3 className="text-xl sm:text-2xl font-bold !leading-[1.55] border-b-2 border-red">{title}</h3>
            <span className="text-xs text-mute">{fmtNum(list.length, lang)} {tx('জন', 'members')}</span>
          </div>
          <Grid c="md:grid-cols-3 lg:grid-cols-4">{list.map((c: any) => <CCard key={c.id} c={c} />)}</Grid>
        </section>
      ))}
    </div>}
  </div>
}

export function Alumni() {
  const { lang, tx } = useLang()
  useSEO({
    title: tx('অ্যালামনাই', 'Alumni'),
    description: tx('কুমিল্লা পলিটেকনিক ইনস্টিটিউট ও হাই-টেক ক্লাবের প্রাক্তন শিক্ষার্থীদের পরিচিতি, অর্জন ও অনুপ্রেরণামূলক গল্প।', 'Profiles, achievements, and inspiring stories of Cumilla Polytechnic Institute & High-Tech Club alumni.'),
    path: '/alumni'
  })
  const [q, setQ] = useState('')
  const pUrl = `/people?rel=${encodeURIComponent('অ্যালামনাই')}&q=${encodeURIComponent(q)}`
  const jUrl = `/journal?limit=12&catSlug=alumni&q=${encodeURIComponent(q)}`
  const people = useQ(() => api(pUrl), [q], pUrl)
  const posts = useQ(() => api(jUrl), [q], jUrl)
  useEffect(() => {
    if (lang !== 'en') return
    if (Array.isArray(posts) && posts.length) {
      ensureCardsTranslated(posts)
      ensureTextsTranslated(posts.map((x: any) => x?.categories?.name))
    }
    if (Array.isArray(people) && people.length) ensureTextsTranslated(collectPeopleTexts(people))
  }, [lang, posts, people])
  return <div className="py-6">
    <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold !leading-[1.55]">{tx('অ্যালামনাই', 'Alumni')}</h2>
    <p className="text-mute text-base sm:text-lg mb-4">{tx('কুমিল্লা পলিটেকনিক ইনস্টিটিউট ও হাই-টেক ক্লাবের প্রাক্তন শিক্ষার্থীদের পরিচিতি, অর্জন ও অনুপ্রেরণামূলক গল্প।', 'Profiles, achievements, and inspiring stories of Cumilla Polytechnic Institute & High-Tech Club alumni.')}</p>
    <div className="mb-6 pb-4 border-b border-line">
      <input className="inp max-w-xl" placeholder={tx('অ্যালামনাইয়ের নাম, ব্যাচ, বর্তমান অবস্থান বা দক্ষতায় খুঁজুন…', 'Search alumni by name, batch, current role, or skill…')} aria-label={tx('অনুসন্ধান', 'Search')} value={q} onChange={e => setQ(e.target.value)} />
    </div>
    <H t={tx('অ্যালামনাই প্রোফাইল', 'Alumni Profiles')} />
    {people === undefined ? <Sk /> : !people?.length ? <Empty m={tx('কোনো অ্যালামনাই প্রোফাইল পাওয়া যায়নি।', 'No alumni profiles found.')} /> : <Grid c="md:grid-cols-3 lg:grid-cols-4">{people.map((p: any) => <PCard key={p.id} p={p} />)}</Grid>}
    <H t={tx('অ্যালামনাই গল্প ও সংবাদ', 'Alumni Stories & News')} />
    {posts === undefined ? <Sk /> : !posts?.length ? <Empty m={tx('এখনো কোনো অ্যালামনাই বিষয়ক লেখা প্রকাশিত হয়নি।', 'No alumni stories published yet.')} /> : <Grid c="md:grid-cols-3">{posts.map((e: any) => <JCard key={e.id} e={e} />)}</Grid>}
  </div>
}

function isPoemPost(a: any) {
  const slug = a?.categories?.slug || ''
  const name = (a?.categories?.name || '').trim()
  if (slug === 'poetry' || /কবিতা|poem|poetry/i.test(name)) return true
  if (slug === 'student-writing' || slug === 'literature') {
    const raw = (a?.content || '').replace(/<[^>]+>/g, '\n').replace(/\r\n/g, '\n')
    const lines = raw.split('\n').map((s: string) => s.trim()).filter(Boolean)
    if (lines.length >= 4) {
      const avg = lines.reduce((sum: number, l: string) => sum + l.length, 0) / lines.length
      const max = Math.max(...lines.map((l: string) => l.length))
      if (avg <= 72 && max <= 130) return true
    }
  }
  return false
}

export function Article() {
  const { lang, tx, trTick: _ } = useLang()
  void _
  const { slug } = useParams()
  const aUrl = '/journal/' + encodeURIComponent(slug || '')
  const a = useQ(() => api(aUrl), [slug], aUrl)
  const [translating, setTranslating] = useState(false)
  const relUrl = a ? `/journal?limit=3&cat=${a.category_id || ''}&exclude=${a.id}` : ''
  const rel = useQ(() => a ? api(relUrl) : [], [a?.id], relUrl || undefined)
  useEffect(() => {
    let ok = true
    if (lang !== 'en' || !a) { setTranslating(false); return }
    const hasBn = (v?: string | null) => Boolean(v && /[\u0980-\u09FF]/.test(v))
    const needsArt = (!a.content_en || hasBn(a.content_en)) && hasBn(a.content)
      || (!a.title_en || hasBn(a.title_en)) && hasBn(a.title)
      || (!a.excerpt_en || hasBn(a.excerpt_en)) && hasBn(a.excerpt)
      || (!a.byline_en || hasBn(a.byline_en)) && hasBn(a.byline)
      || (!a.photo_credit_en || hasBn(a.photo_credit_en)) && hasBn(a.photo_credit)
      || ((!a.tags_en?.length || a.tags_en.some(hasBn)) && Array.isArray(a.tags) && a.tags.some(hasBn))
    if (needsArt) {
      setTranslating(true)
      ensureArticleTranslated(a).finally(() => { if (ok) setTranslating(false) })
    }
    const extra = [
      a?.categories?.name,
      ...(a.journal_people || []).map((x: any) => x?.people?.name),
    ].filter(Boolean)
    if (extra.length) ensureTextsTranslated(extra)
    return () => { ok = false }
  }, [lang, a])
  useEffect(() => {
    if (lang === 'en' && Array.isArray(rel) && rel.length) {
      ensureCardsTranslated(rel)
      ensureTextsTranslated(rel.map((x: any) => x?.categories?.name))
    }
  }, [lang, rel])
  const title = a ? pickField(a, 'title', lang) : tx('সংবাদ', 'News')
  const excerpt = a ? pickField(a, 'excerpt', lang) : ''
  const content = a ? pickField(a, 'content', lang) : ''
  const byline = a ? pickField(a, 'byline', lang) : ''
  const photoCredit = a ? pickField(a, 'photo_credit', lang) : ''
  const tags = a ? pickArr(a, 'tags', lang) : []
  useSEO({ title, description: excerpt || content || '', image: a?.cover_image, type: 'article', path: `/news/${slug || ''}` })
  if (a === undefined) return <Sk />; if (!a) return <NotFound />
  const poem = isPoemPost(a)
  const cLabel = catLabel(a.categories, lang, poem ? tx('কবিতা', 'Poetry') : tx('সংবাদ', 'News'))
  const badge = poem
    ? (a.categories?.slug && a.categories.slug !== 'poetry' ? `${tx('কবিতা', 'Poetry')} • ${cLabel}` : tx('কবিতা', 'Poetry'))
    : (a.categories ? `${tx('সংবাদ', 'News')} • ${cLabel}` : tx('সংবাদ', 'News'))
  return <EditorialSheet
    breadcrumb={<><Link to="/">{tx('প্রচ্ছদ', 'Home')}</Link> / {poem ? <Link to="/writings">{tx('লেখালেখি ও কবিতা', 'Writings & Poetry')}</Link> : <Link to="/news">{tx('সাম্প্রতিক সংবাদ', 'Latest News')}</Link>}{a.categories && <> / {cLabel}</>}</>}
    badge={badge}
    translating={translating}
    dateText={dtLang(a.published_at, lang)}
    headline={title}
    quote={excerpt}
    byline={byline}
    body={content || ''}
    image={a.cover_image}
    authorImage={a.author_image || a.journal_people?.find((x: any) => x.people?.profile_image)?.people?.profile_image}
    captionTitle={cLabel}
    captionSub={photoCredit}
    captionMeta={dtLang(a.published_at, lang)}
    tags={tags}
    isPoem={poem}
    fileSlug={a.slug || 'cpi-htc-news'}
    footerLabel={poem ? tx('কবিতা', 'Poetry') : cLabel}
  >
    {!!a.journal_people?.filter((x: any) => x.people).length && <p className="mt-8 pt-3 border-t border-line">{tx('এই সংবাদে যাঁরা:', 'Featured in this post:')} {a.journal_people.filter((x: any) => x.people).map((x: any) => <Link key={x.people.slug} className="text-red mr-3" to={L('/people', x.people.slug)}>{txStr(x.people.name, lang)}</Link>)}</p>}
    {!!rel?.length && <><H t={tx('আরও সংবাদ', 'Related News')} /><Grid c="md:grid-cols-3">{rel.map((e: any) => <JCard key={e.id} e={e} />)}</Grid></>}
  </EditorialSheet>
}

export function People() {
  const { lang, tx } = useLang()
  useSEO({
    title: tx('সদস্য ও ব্যক্তিত্ব', 'Members & People'),
    description: tx('কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের সদস্য, শিক্ষক ও ক্যাম্পাসের বিশিষ্ট ব্যক্তিবর্গ।', 'Club members, teachers, and distinguished personalities of Cumilla Polytechnic Institute High-Tech Club.'),
    path: '/people'
  })
  const [q, setQ] = useState(''); const [rl, setRl] = useState(''); const [so, setSo] = useState('created_at')
  const pUrl = `/people?q=${encodeURIComponent(q)}&rel=${encodeURIComponent(rl)}&sort=${so}`
  const rows = useQ(() => api(pUrl), [q, rl, so], pUrl)
  useEffect(() => {
    if (lang === 'en' && Array.isArray(rows) && rows.length) ensureTextsTranslated(collectPeopleTexts(rows))
  }, [lang, rows])
  return <div className="py-6"><h2 className="text-2xl sm:text-3xl md:text-4xl font-bold !leading-[1.55]">{tx('সদস্য ও ব্যক্তিত্ব', 'Members & People')}</h2><p className="text-mute text-base sm:text-lg mb-4">{tx('ক্লাব সদস্য, শিক্ষক ও ক্যাম্পাসের বিশিষ্ট ব্যক্তিবর্গ।', 'Club members, faculty, and distinguished campus personalities.')}</p>
    <div className="grid md:grid-cols-[2fr_1fr] gap-3 mb-3"><input className="inp" aria-label={tx('অনুসন্ধান', 'Search')} placeholder={tx('নাম, পদবি বা বিবরণে খুঁজুন…', 'Search by name, role, or bio…')} value={q} onChange={e => setQ(e.target.value)} />
      <select className="inp" aria-label={tx('সাজান', 'Sort by')} value={so} onChange={e => setSo(e.target.value)}><option value="created_at">{tx('সম্প্রতি যোগ করা', 'Recently Added')}</option><option value="name">{tx('বর্ণানুক্রমে', 'Alphabetical')}</option><option value="first_met_date">{tx('যুক্ত হওয়ার তারিখ', 'Date Joined')}</option></select></div>
    <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-6 pb-4 border-b border-line">{['', ...REL].map(r => <button key={r} onClick={() => setRl(r)} className={'px-2.5 sm:px-3 py-1 text-sm sm:text-base border ' + (rl === r ? 'bg-red text-white border-red' : 'border-line')}>{r ? relLabel(r, lang) : tx('সবাই', 'All')}</button>)}</div>
    {rows === undefined ? <Sk /> : rows === null ? <Empty m={tx('তথ্য লোড করা যায়নি। সার্ভার চালু আছে কি না দেখুন।', 'Unable to load profiles. Check server connection.')} /> : !rows.length ? <Empty m={tx('কাউকে পাওয়া যায়নি।', 'No matching profiles found.')} /> : <Grid c="md:grid-cols-3 lg:grid-cols-4">{rows.map((p: any) => <PCard key={p.id} p={p} />)}</Grid>}</div>
}

function splitBodySegments(rawBody: string, autoInline: boolean) {
  if (!rawBody) return []
  const marker = /\n?\[\[(?:AD|বিজ্ঞাপন)\]\]\n?/gi
  if (marker.test(rawBody)) {
    return rawBody.split(marker).map(s => s.trim())
  }
  if (autoInline) {
    const paras = rawBody.trim().split(/\n\s*\n/)
    if (paras.length >= 3) {
      const mid = Math.floor(paras.length / 2)
      return [paras.slice(0, mid).join('\n\n'), paras.slice(mid).join('\n\n')]
    }
  }
  return [rawBody]
}

function BroadsheetCard({
  sheetRef, desktop, badge, dateText, headline, subtitle, quote, byline, rawBody, image, authorImage,
  captionTitle, captionSub, captionMeta, footerLabel, tags, isPoem
}: any) {
  const { lang, tx } = useLang()
  const siteName = SITE_NAMES[lang]
  const [site, setSite] = useState<any>(() => readSiteCache())
  useEffect(() => {
    const sync = () => { const c = readSiteCache(); if (c) setSite(c) }
    window.addEventListener('site-primed', sync)
    window.addEventListener('site-updated', sync)
    return () => { window.removeEventListener('site-primed', sync); window.removeEventListener('site-updated', sync) }
  }, [])
  const segments = splitBodySegments(rawBody || '', isPoem ? false : Boolean(site?.auto_inline_ad))
  const colCls = 'prose-bn news-cols !text-[0.98rem] !leading-[1.85] gap-7 text-left ' + (desktop ? 'columns-3' : 'sm:columns-2 lg:columns-3')

  const masthead = (
    <div className={'text-center pt-4 pb-2 border-b-4 border-double border-ink flex items-center justify-center gap-3 ' + (desktop ? 'px-5' : 'px-4 sm:px-5')}>
      {site?.logo ? (
        site.logo_mode === 'replace' ? (
          <img src={site.logo} alt={siteName} className={(desktop ? 'h-12' : 'h-10 md:h-12') + ' w-auto object-contain'} />
        ) : (
          <><img src={site.logo} alt="" className={(desktop ? 'h-9' : 'h-7 md:h-9') + ' w-auto object-contain'} /><span className={(desktop ? 'text-2xl' : 'text-lg sm:text-xl md:text-2xl') + ' font-bold tracking-wide text-red'}>{siteName}</span></>
        )
      ) : (
        <span className={(desktop ? 'text-2xl' : 'text-lg sm:text-xl md:text-2xl') + ' font-bold tracking-wide text-red'}>{siteName}</span>
      )}
    </div>
  )

  const sheetFooter = (
    <div className={'bg-ink text-white text-xs py-2 flex flex-wrap justify-between items-center gap-2 ' + (desktop ? 'px-8' : 'px-4 sm:px-5 md:px-8')}>
      <span>{dateText || siteName}</span>
      <span>{siteName} • {footerLabel}</span>
    </div>
  )

  if (isPoem) {
    const authorLabel = byline || siteName
    const authorInitial = authorLabel.trim().charAt(0) || 'C'
    return <div ref={sheetRef} className={'bg-white border-2 border-ink text-[#111827] shadow-sm overflow-hidden ' + (desktop ? 'w-[1120px]' : '')}>
      {masthead}
      <div className={'border-b border-[#d9e5dd] bg-[#eef5f0] flex flex-wrap items-center justify-between gap-2 ' + (desktop ? 'px-8' : 'px-4 sm:px-5 md:px-8')}>
        <span className={'inline-block bg-red text-white font-bold px-3 py-1 ' + (desktop ? 'text-sm' : 'text-xs md:text-sm')}>{badge}</span>
        {dateText && <span className="text-xs text-[#3b5242] font-medium py-1">{dateText}</span>}
      </div>

      <div className={desktop ? 'px-8 py-7 bg-gradient-to-b from-[#f6faf7] via-white to-white' : 'px-4 sm:px-5 md:px-8 py-6 md:py-7 bg-gradient-to-b from-[#f6faf7] via-white to-white'}>
        <div className="border-b-2 border-[#0D5D20]/20 pb-5 mb-6 text-left">
          <h1 className={(desktop ? 'text-4xl' : 'text-2xl sm:text-3xl md:text-4xl') + ' font-bold !leading-[1.55] text-[#0f1c14]'}>{headline}</h1>
          {subtitle && <p className="text-sm text-mute mt-1">{subtitle}</p>}
          {byline && <p className="text-sm sm:text-base font-semibold text-[#3b5242] mt-2">{tx('কলমে:', 'By:')} <strong className="text-[#0D5D20]">{byline}</strong></p>}
          <div className="w-16 border-t-2 border-red my-3" />
          {quote && <p className="mt-3 text-[#1f3b28] bg-[#f1f7f3] border-l-4 border-[#0D5D20] px-4 py-2.5 text-sm sm:text-base leading-relaxed">{quote}</p>}
        </div>

        {image && (
          <figure className="mb-6">
            <div className="w-full border border-[#cfe0d5] bg-white p-1.5 shadow-sm overflow-hidden">
              <img
                src={image}
                decoding="async"
                alt={headline}
                className={'w-full block ' + (desktop ? 'max-h-[360px] ' : 'max-h-[220px] sm:max-h-[300px] md:max-h-[360px] ') + (/\.png(\?|$)/i.test(image) ? 'object-contain bg-[#f8fbf9]' : 'object-cover object-center')}
              />
            </div>
            {captionSub && (
              <figcaption className="text-xs text-[#4b6352] mt-1.5 text-left">{tx('ছবি:', 'Photo:')} {captionSub}</figcaption>
            )}
          </figure>
        )}

        {!!segments.length && (
          <div className="bg-[#fafcfa] border border-[#e3ede6] p-5 sm:p-7">
            <div className={'poem-sheet poem-cols prose-bn text-left ' + (desktop ? 'columns-2 gap-12' : 'columns-1 sm:columns-2 gap-8 md:gap-12')}>
              {segments.map((seg, i) => seg ? <div key={i} dangerouslySetInnerHTML={{ __html: renderRichText(seg, { preserveLineBreaks: true }) }} /> : null)}
            </div>
          </div>
        )}

        <div className="mt-6 bg-gradient-to-r from-[#f2f8f4] via-[#f8fbf9] to-white border border-[#cfe0d5] border-l-4 border-l-[#0D5D20] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            {authorImage ? (
              <img
                src={authorImage}
                decoding="async"
                alt={authorLabel}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover object-top border-2 border-[#0D5D20] bg-white shadow-sm shrink-0"
              />
            ) : (
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#0D5D20] text-white font-bold text-lg sm:text-xl flex items-center justify-center shadow-sm shrink-0">
                {authorInitial}
              </div>
            )}
            <div className="min-w-0 text-left">
              <p className="text-[11px] font-bold tracking-wider text-[#0D5D20] uppercase">{tx('কবি ও লেখক পরিচিতি', 'Poet & Author')}</p>
              <p className="text-base sm:text-lg font-bold text-[#0f1c14] leading-snug">{authorLabel}</p>
              {dateText && <p className="text-xs text-[#4b6352] mt-0.5">{tx('প্রকাশকাল:', 'Published:')} {dateText}</p>}
            </div>
          </div>
          {!!tags?.length && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t: string) => <span key={t} className="bg-white border border-[#cde0d3] px-2.5 py-0.5 text-xs text-[#0D5D20] font-medium">{t}</span>)}
            </div>
          )}
        </div>
      </div>

      {sheetFooter}
    </div>
  }

  return <div ref={sheetRef} className={'bg-white border-2 border-ink text-[#1a1a1a] shadow-sm overflow-hidden ' + (desktop ? 'w-[1120px]' : '')}>
    {masthead}
    <div className={'border-b border-line bg-off flex flex-wrap items-center justify-between gap-2 ' + (desktop ? 'px-8' : 'px-4 sm:px-5 md:px-8')}>
      <span className={'inline-block bg-red text-white font-bold px-3 py-1 ' + (desktop ? 'text-sm' : 'text-xs md:text-sm')}>{badge}</span>
      {dateText && <span className="text-xs text-mute py-1">{dateText}</span>}
    </div>

    <div className={'grid ' + (desktop ? 'grid-cols-12 gap-6 px-8 pt-6 pb-2' : 'grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 px-4 sm:px-5 md:px-8 pt-5 md:pt-6 pb-2')}>
      <aside className={'flex flex-col justify-between pb-4 ' + (desktop ? 'col-span-3 border-r border-line pr-5' : 'md:col-span-3 border-b md:border-b-0 md:border-r border-line md:pr-5')}>
        <div>
          <h1 className={(desktop ? 'text-4xl' : 'text-2xl sm:text-3xl md:text-4xl') + ' font-bold !leading-[1.55] text-[#111]'}>{headline}</h1>
          {subtitle && <p className="text-sm text-mute mt-1">{subtitle}</p>}
          <div className={'w-14 border-t-2 border-red ' + (desktop ? 'my-4' : 'my-3 md:my-4')} />
          {quote && <p className={'text-[#0D5D20] leading-[1.7] font-medium ' + (desktop ? 'text-[1.14rem]' : 'text-base sm:text-lg md:text-[1.14rem]')}>{quote}</p>}
        </div>
        {(captionTitle || captionSub || captionMeta) && <div className={(desktop ? 'mt-8' : 'mt-4 md:mt-8') + ' pt-3 border-t border-line text-sm text-[#1e293b]'}>
          {captionTitle && <p className="font-bold">{captionTitle}</p>}
          {captionSub && <p className="text-xs text-mute">{captionSub}</p>}
          {captionMeta && <p className="text-xs text-mute mt-0.5">{captionMeta}</p>}
        </div>}
      </aside>

      <div className={(desktop ? 'col-span-9' : 'md:col-span-9') + ' flex flex-col pb-6'}>
        {image && <figure className="mb-4 sm:mb-5">
          <img src={image} decoding="async" alt={headline} className={'w-full ' + (desktop ? 'max-h-[460px] ' : 'max-h-[210px] sm:max-h-[340px] md:max-h-[460px] ') + (/\.png(\?|$)/i.test(image) ? 'object-contain' : 'object-cover object-top')} />
          {captionSub && <figcaption className="text-xs text-mute mt-1.5">{captionSub}</figcaption>}
        </figure>}
        {byline && <div className="mb-3"><span className="inline-block font-bold text-sm text-[#111] border-b border-ink pb-0.5">{byline}</span></div>}
        {!!tags?.length && <div className="flex flex-wrap gap-1.5 mb-3">{tags.map((t: string) => <span key={t} className="text-xs bg-off border border-line px-2 py-0.5 text-ink">{t}</span>)}</div>}
        {!!segments.length && <div>
          {segments.map((seg, i) => (
            <Fragment key={i}>
              {seg && <div className={colCls} dangerouslySetInnerHTML={{ __html: renderRichText(seg, { preserveLineBreaks: isPoem }) }} />}
              {i < segments.length - 1 && <InlineAdBanner offset={i} staticMode={desktop} />}
            </Fragment>
          ))}
        </div>}
        {authorImage && (
          <div className="mt-5 pt-4 border-t border-line flex items-center gap-3.5">
            <img src={authorImage} decoding="async" alt={byline || siteName} className="w-12 h-12 rounded-full object-cover object-top border border-[#0D5D20] shrink-0" />
            <div>
              <p className="text-[11px] font-bold text-[#0D5D20]">{tx('প্রতিবেদক / লেখক', 'Reporter / Author')}</p>
              <p className="text-sm font-bold text-[#111]">{byline || siteName}</p>
            </div>
          </div>
        )}
      </div>
    </div>

    {sheetFooter}
  </div>
}

const BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(',')
  const mime = head.match(/:(.*?);/)?.[1] || 'image/jpeg'
  const bin = atob(b64)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return new Blob([arr], { type: mime })
}
function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 15000)
}

function EditorialSheet({
  breadcrumb, badge, translating, dateText, headline, subtitle, quote, byline, body, image, authorImage,
  captionTitle, captionSub, captionMeta, fileSlug, footerLabel, tags, isPoem, children
}: any) {
  const { tx } = useLang()
  const sheetRef = useRef<HTMLDivElement>(null)
  const exportRef = useRef<HTMLDivElement>(null)
  const [dl, setDl] = useState<'jpg' | 'pdf' | null>(null)
  const needsOffscreen = dl !== null && typeof window !== 'undefined' && window.innerWidth < 1024

  useEffect(() => {
    if (!dl) return
    let cancelled = false
    const run = async () => {
      try {
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
        if (cancelled) return
        const el = exportRef.current || sheetRef.current
        if (!el) return
        if (document.fonts?.ready) await document.fonts.ready
        const imgs = [...el.querySelectorAll('img')]
        await Promise.all(imgs.map(async im => {
          if (!im.complete) await new Promise(res => { im.onload = res; im.onerror = res })
          if (im.decode) await im.decode().catch(() => { })
        }))
        if (cancelled) return
        const w = Math.max(1, el.offsetWidth), h = Math.max(1, el.offsetHeight)
        const pixelRatio = Math.max(1, Math.min(2, Math.sqrt(10_000_000 / (w * h))))
        const [{ toJpeg }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')])
        const opts = { pixelRatio, quality: 0.9, backgroundColor: '#ffffff', width: w, height: h, imagePlaceholder: BLANK_IMG }
        let dataUrl = ''
        try {
          dataUrl = await toJpeg(el, opts)
        } catch {
          dataUrl = await toJpeg(el, { ...opts, skipFonts: true })
        }
        if (!dataUrl || dataUrl === 'data:,') throw new Error('empty')
        const base = (fileSlug || 'cpi-htc').replace(/[\\/:*?"<>|]/g, '-')
        if (dl === 'jpg') {
          triggerBlobDownload(dataUrlToBlob(dataUrl), base + '.jpg')
        } else {
          const pdf = new jsPDF({ orientation: w > h ? 'landscape' : 'portrait', unit: 'pt', format: [w, h] })
          pdf.addImage(dataUrl, 'JPEG', 0, 0, w, h)
          triggerBlobDownload(pdf.output('blob'), base + '.pdf')
        }
        toast(dl === 'jpg' ? tx('JPG ডাউনলোড শুরু হয়েছে', 'JPG download started') : tx('PDF ডাউনলোড শুরু হয়েছে', 'PDF download started'))
      } catch (err) {
        console.error('Export failed:', err)
        toast(tx('ডাউনলোড তৈরি করা যায়নি', 'Unable to generate download'))
      } finally { if (!cancelled) setDl(null) }
    }
    run()
    return () => { cancelled = true }
  }, [dl])

  const cardProps = { badge, dateText, headline, subtitle, quote, byline, rawBody: body || '', image, authorImage, captionTitle, captionSub, captionMeta, footerLabel, tags, isPoem }
  return <article className="py-6">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <nav className="text-sm text-mute">{breadcrumb}</nav>
      <div className="flex flex-wrap items-center gap-2">
        {translating && <span className="text-xs text-[#0D5D20] bg-[#f0fdf4] border border-[#0D5D20]/30 px-2.5 py-1">Translating to English…</span>}
        <button type="button" disabled={dl !== null} onClick={() => setDl('jpg')} className="btn2 text-sm inline-flex items-center gap-1.5 bg-white hover:bg-off disabled:opacity-60"><Fi n="picture" />{dl === 'jpg' ? tx('তৈরি হচ্ছে…', 'Generating…') : tx('JPG ডাউনলোড', 'Download JPG')}</button>
        <button type="button" disabled={dl !== null} onClick={() => setDl('pdf')} className="btn text-sm inline-flex items-center gap-1.5 disabled:opacity-60"><Fi n="file-pdf" />{dl === 'pdf' ? tx('তৈরি হচ্ছে…', 'Generating…') : tx('PDF ডাউনলোড', 'Download PDF')}</button>
      </div>
    </div>

    <BroadsheetCard sheetRef={sheetRef} desktop={false} {...cardProps} />
    {needsOffscreen && <div aria-hidden="true" style={{ position: 'fixed', left: '-10000px', top: 0, width: '1120px', pointerEvents: 'none' }}>
      <BroadsheetCard sheetRef={exportRef} desktop={true} {...cardProps} />
    </div>}
    {children}
  </article>
}

export function Person() {
  const { lang, tx, trTick: _ } = useLang()
  void _
  const { slug } = useParams()
  const pUrl = '/people/' + encodeURIComponent(slug || '')
  const p = useQ(() => api(pUrl), [slug], pUrl)
  useEffect(() => {
    if (lang !== 'en' || !p) return
    ensureTextsTranslated([
      p.name, p.headline, p.nickname, p.batch, p.achievement, p.introduction, p.byline, p.photo_credit,
      ...(p.skills || []),
      ...(p.person_gallery || []).map((g: any) => g.caption),
      ...(p.memory_people || []).map((x: any) => x.memories?.title),
      ...(p.journal_people || []).map((x: any) => x.journal_entries?.title),
    ])
    if (p.biography) ensureTextsTranslated([p.biography], { rich: true })
  }, [lang, p])
  const pName = txStr(p?.name, lang)
  const pHeadline = txStr(p?.headline || p?.name, lang)
  const pIntro = txStr(p?.introduction, lang)
  const pBio = txStr(p?.biography, lang, true)
  useSEO({ title: p ? pName : tx('সদস্য ও ব্যক্তিত্ব', 'Members & People'), description: pIntro || pBio || pHeadline || '', image: p?.profile_image, type: 'profile', path: `/people/${slug || ''}` })
  if (p === undefined) return <Sk />; if (!p) return <NotFound />
  const ms = (p.memory_people || []).map((x: any) => x.memories).filter((x: any) => x), js = (p.journal_people || []).map((x: any) => x.journal_entries).filter((x: any) => x)
  const rLabel = relLabel(p.relationship, lang)
  const pNick = txStr(p.nickname, lang), pBatch = txStr(p.batch, lang), pAch = txStr(p.achievement, lang)
  return <EditorialSheet
    breadcrumb={<><Link to="/">{tx('প্রচ্ছদ', 'Home')}</Link> / <Link to="/people">{tx('সদস্য ও ব্যক্তিত্ব', 'Members & People')}</Link> / {pName}</>}
    badge={`${tx('সদস্য ও ব্যক্তিত্ব', 'Members & People')}${rLabel ? ` • ${rLabel}` : ''}`}
    dateText={dtLang(p.first_met_date, lang)}
    headline={pHeadline}
    subtitle={[pNick ? `${tx('পদবি / পরিচিতি:', 'Role:')} ${pNick}` : '', pBatch ? `${tx('ব্যাচ ও বিভাগ:', 'Batch & Dept:')} ${pBatch}` : '', pAch || ''].filter(Boolean).join(' • ')}
    quote={pIntro}
    byline={txStr(p.byline, lang)}
    body={pBio}
    image={p.profile_image}
    captionTitle={pName}
    captionSub={txStr(p.photo_credit, lang) || rLabel}
    captionMeta={[pBatch, p.first_met_date ? `${tx('যুক্ত হওয়ার তারিখ:', 'Joined:')} ${dtLang(p.first_met_date, lang)}` : ''].filter(Boolean).join(' • ')}
    tags={(p.skills || []).map((s: string) => txStr(s, lang))}
    fileSlug={p.slug || p.name || 'cpi-htc-member'}
    footerLabel={tx('সদস্য ও ব্যক্তিত্ব', 'Members & People')}
  >
    {!!p.person_gallery?.length && <><H t={tx('আলোকচিত্র', 'Photos')} /><Grid c="md:grid-cols-3">{p.person_gallery.map((g: any) => <figure key={g.id}><Img s={g.image_url} alt={txStr(g.caption, lang) || pName} c="h-44 sm:h-auto sm:aspect-[4/3]" />{g.caption && <figcaption className="text-sm text-mute pt-1.5">{txStr(g.caption, lang)}</figcaption>}</figure>)}</Grid></>}
    {!!ms.length && <><H t={tx('সম্পর্কিত গ্যালারি', 'Related Gallery')} /><ul>{ms.map((m: any) => <li key={m.slug}><Link className="text-red" to={L('/gallery', m.slug)}>{txStr(m.title, lang)}</Link></li>)}</ul></>}
    {!!js.length && <><H t={tx('যে সংবাদে এঁর কথা আছে', 'Mentioned in News')} /><ul>{js.map((m: any) => <li key={m.slug}><Link className="text-red" to={L('/news', m.slug)}>{txStr(m.title, lang)}</Link></li>)}</ul></>}
  </EditorialSheet>
}

export function Memories() {
  const { lang, tx } = useLang()
  useSEO({
    title: tx('ছবির গ্যালারি', 'Photo Gallery'),
    description: tx('ক্যাম্পাসের অনুষ্ঠান, সেমিনার, সাংস্কৃতিক আয়োজন ও বিশেষ মুহূর্তের ছবির গ্যালারি।', 'Photo gallery of campus events, seminars, cultural programs, and memorable moments.'),
    path: '/gallery'
  })
  const [yr, setYr] = useState(''); const [q, setQ] = useState(''); const y = new Date().getFullYear()
  const mUrl = `/memories?q=${encodeURIComponent(q)}&year=${yr}`
  const rows = useQ(() => api(mUrl), [yr, q], mUrl)
  useEffect(() => {
    if (lang === 'en' && Array.isArray(rows) && rows.length) ensureTextsTranslated(collectMemoryTexts(rows))
  }, [lang, rows])
  return <div className="py-6"><h2 className="text-2xl sm:text-3xl md:text-4xl font-bold !leading-[1.55] mb-4">{tx('ছবির গ্যালারি', 'Photo Gallery')}</h2><div className="grid md:grid-cols-[2fr_1fr] gap-3 mb-6 pb-4 border-b border-line">
    <input className="inp" aria-label={tx('অনুসন্ধান', 'Search')} placeholder={tx('ছবির অ্যালবাম খুঁজুন…', 'Search photo albums…')} value={q} onChange={e => setQ(e.target.value)} />
    <select className="inp" aria-label={tx('বছর', 'Year')} value={yr} onChange={e => setYr(e.target.value)}><option value="">{tx('সব বছর', 'All Years')}</option>{Array.from({ length: 30 }, (_, i) => y - i).map(v => <option key={v} value={v}>{new Date(v, 5).toLocaleDateString(lang === 'en' ? 'en-US' : 'bn-BD', { year: 'numeric' })}</option>)}</select></div>
    {rows === undefined ? <Sk /> : rows === null ? <Empty m={tx('গ্যালারি লোড করা যায়নি। সার্ভার চালু আছে কি না দেখুন।', 'Unable to load gallery. Check server connection.')} /> : !rows.length ? <Empty m={tx('কোনো ছবি বা অ্যালবাম পাওয়া যায়নি।', 'No photos or albums found.')} /> : <Grid c="md:grid-cols-3">{rows.map((m: any) => <MCard key={m.id} m={m} />)}</Grid>}</div>
}

export function Memory() {
  const { lang, tx, trTick: _ } = useLang()
  void _
  const { slug } = useParams()
  const mUrl = '/memories/' + encodeURIComponent(slug || '')
  const m = useQ(() => api(mUrl), [slug], mUrl)
  const lead = m?.memory_gallery?.[0]
  useEffect(() => {
    if (lang !== 'en' || !m) return
    ensureTextsTranslated([
      m.title, m.excerpt, m.byline, m.photo_credit,
      ...(m.memory_gallery || []).map((g: any) => g.caption),
      ...(m.memory_people || []).map((x: any) => x.people?.name),
    ])
    if (m.description) ensureTextsTranslated([m.description], { rich: true })
  }, [lang, m])
  const mTitle = txStr(m?.title, lang)
  const mExcerpt = txStr(m?.excerpt, lang)
  const mDesc = txStr(m?.description, lang, true)
  useSEO({ title: m ? mTitle : tx('ছবির গ্যালারি', 'Photo Gallery'), description: mExcerpt || mDesc || '', image: lead?.image_url, type: 'article', path: `/gallery/${slug || ''}` })
  if (m === undefined) return <Sk />; if (!m) return <NotFound />
  const mCap = txStr(m.photo_credit || lead?.caption, lang)
  return <EditorialSheet
    breadcrumb={<><Link to="/">{tx('প্রচ্ছদ', 'Home')}</Link> / <Link to="/gallery">{tx('ছবির গ্যালারি', 'Photo Gallery')}</Link> / {mTitle}</>}
    badge={tx('ছবির গ্যালারি', 'Photo Gallery')}
    dateText={dtLang(m.event_date, lang)}
    headline={mTitle}
    quote={mExcerpt}
    byline={txStr(m.byline, lang)}
    body={mDesc}
    image={lead?.image_url}
    captionTitle={mTitle}
    captionSub={mCap}
    captionMeta={dtLang(m.event_date, lang)}
    fileSlug={m.slug || 'gallery'}
    footerLabel={tx('ছবির গ্যালারি', 'Photo Gallery')}
  >
    {!!(m.memory_people || []).filter((x: any) => x.people).length && <p className="mt-6 pt-3 border-t border-line">{tx('সংশ্লিষ্ট ব্যক্তিবর্গ:', 'People tagged:')} {m.memory_people.filter((x: any) => x.people).map((x: any) => <Link key={x.people.slug} className="text-red mr-3" to={L('/people', x.people.slug)}>{txStr(x.people.name, lang)}</Link>)}</p>}
    {!!m.memory_gallery?.length && <><H t={tx('গ্যালারির ছবি', 'Gallery Photos')} /><div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4">{m.memory_gallery.map((g: any) => <figure key={g.id}><Img s={g.image_url} alt={txStr(g.caption, lang) || mTitle} c="h-44 sm:h-auto sm:aspect-[4/3]" />{g.caption && <figcaption className="text-sm text-mute pt-1.5">{txStr(g.caption, lang)}</figcaption>}</figure>)}</div></>}
  </EditorialSheet>
}

export function Search() {
  const { lang, tx } = useLang()
  const [sp] = useSearchParams(); const q = cl(sp.get('q') || '')
  useSEO({ title: q ? `“${q}” — ${tx('অনুসন্ধান', 'Search')}` : tx('অনুসন্ধান', 'Search'), noindex: true })
  const r = useQ(() => api('/search?q=' + encodeURIComponent(q)), [q])
  useEffect(() => {
    if (lang !== 'en' || !r) return
    if (Array.isArray(r.j) && r.j.length) ensureCardsTranslated(r.j)
    ensureTextsTranslated([
      ...(r.j || []).map((x: any) => x?.categories?.name),
      ...collectPeopleTexts(r.p || []),
      ...collectMemoryTexts(r.m || []),
      ...collectCommitteeTexts(r.c || []),
    ])
  }, [lang, r])
  return <div className="py-6"><h2 className="text-2xl sm:text-3xl md:text-4xl font-bold !leading-[1.55]">“{q}” — {tx('অনুসন্ধানের ফলাফল', 'Search Results')}</h2>{r === undefined ? <Sk /> : !r || !((r.j?.length || 0) + (r.p?.length || 0) + (r.m?.length || 0) + (r.c?.length || 0)) ? <Empty m={tx('কিছু পাওয়া যায়নি। অন্য শব্দে চেষ্টা করুন।', 'Nothing found. Try a different keyword.')} /> : <>
    {!!r.j?.length && <><H t={tx('সংবাদ ও লেখা', 'News & Writings')} /><Grid c="md:grid-cols-3">{r.j.map((e: any) => <JCard key={e.id} e={e} />)}</Grid></>}
    {!!r.c?.length && <><H t={tx('কমিটি', 'Committee')} /><Grid c="md:grid-cols-3 lg:grid-cols-4">{r.c.map((c: any) => <CCard key={c.id} c={c} />)}</Grid></>}
    {!!r.p?.length && <><H t={tx('সদস্য ও ব্যক্তিত্ব', 'Members & People')} /><Grid c="md:grid-cols-3 lg:grid-cols-4">{r.p.map((e: any) => <PCard key={e.id} p={e} />)}</Grid></>}
    {!!r.m?.length && <><H t={tx('ছবির গ্যালারি', 'Photo Gallery')} /><Grid c="md:grid-cols-3">{r.m.map((e: any) => <MCard key={e.id} m={e} />)}</Grid></>}</>}</div>
}

const DEFAULT_ABOUT_BIO_BN = `কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব একটি ডিজিটাল ক্যাম্পাস সংবাদপত্র ও প্রযুক্তি-সাংবাদিকতা প্ল্যাটফর্ম। ক্যাম্পাসের সাম্প্রতিক ঘটনা, শিক্ষা ও প্রযুক্তিবিষয়ক সংবাদ, শিক্ষার্থীদের অর্জন এবং গুরুত্বপূর্ণ তথ্যসমূহ ঐতিহ্যবাহী বাংলা সংবাদপত্রের আদলে পাঠকদের সামনে তুলে ধরাই আমাদের মূল লক্ষ্য।

<h4>সংবাদ, লেখালেখি ও কবিতা</h4>
এই বিভাগে ক্যাম্পাস সংবাদ, প্রযুক্তি, মতামত এবং শিক্ষার্থীদের কবিতা, গল্প ও সৃজনশীল লেখালেখি বিভাগ অনুযায়ী প্রকাশিত হয়। প্রতিটি লেখা পত্রিকার কলামের মতো সাজানো থাকে এবং লেখার মাঝে ছবি ও উপ-শিরোনাম যুক্ত করা যায়।

<h4>ট্যালেন্ট, দক্ষতা ও অ্যালামনাই</h4>
শিক্ষার্থীদের কারিগরি ও সৃজনশীল দক্ষতা, অর্জন, প্রতিভা প্রদর্শনী এবং প্রাক্তন শিক্ষার্থীদের (অ্যালামনাই) পরিচিতি ও গল্প আলাদাভাবে এই পোর্টালে সংরক্ষিত থাকে।

<h4>সদস্য ও ব্যক্তিত্ব</h4>
কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের সদস্য, সংবাদকর্মী, শিক্ষক, কৃতি শিক্ষার্থী ও ক্যাম্পাসের বিশিষ্ট ব্যক্তিবর্গের পরিচিতি, সাক্ষাৎকার ও বিশেষ ফিচার এই অংশে সংরক্ষিত থাকে।

<h4>ছবির গ্যালারি</h4>
ক্যাম্পাসের বিশেষ অনুষ্ঠান, সেমিনার, সাংস্কৃতিক আয়োজন ও গুরুত্বপূর্ণ মুহূর্তের আলোকচিত্র এবং প্রতিবেদন তারিখ অনুযায়ী ছবির গ্যালারিতে সংরক্ষণ করা হয়।

<h4>সংরক্ষণ ও ডাউনলোড</h4>
এই পোর্টালের প্রতিটি সংবাদ, ফিচার, গ্যালারি এবং পরিচিতি পাতা মোবাইল বা ডেস্কটপ থেকে সরাসরি পত্রিকার পাতার আদলে JPG ছবি ও PDF ফাইল হিসেবে ডাউনলোড ও সংরক্ষণ করা যায়।`

const DEFAULT_ABOUT_BIO_EN = `Cumilla Polytechnic Institute High-Tech Club is a digital campus news portal and technology-journalism platform. Our mission is to highlight campus events, education and technology news, student achievements, and important updates in an authentic newspaper editorial layout.

<h4>News, Writings & Poetry</h4>
This section publishes campus news, technology stories, opinions, and students' poetry, fiction, and creative writings by category with multi-column broadsheet formatting.

<h4>Talent, Skills & Alumni</h4>
Technical and creative skills, project showcases, awards, and profiles & inspiring stories of alumni are preserved in dedicated sections of this portal.

<h4>Members & People</h4>
Profiles, interviews, and special features on High-Tech Club members, reporters, faculty, achievers, and distinguished personalities are archived here.

<h4>Photo Gallery</h4>
Photographs and event reports from campus programs, seminars, cultural festivals, and milestones are organized chronologically in the Photo Gallery.

<h4>Save & Download</h4>
Every news article, feature, gallery album, and member profile can be exported directly from mobile or desktop as crisp broadsheet JPG images and PDF files.`

export function About() {
  const { lang, tx, trTick: _ } = useLang()
  void _
  const a = useQ(() => api('/about'), [], '/about')
  useEffect(() => {
    if (lang === 'en' && a?.location) ensureTextsTranslated([a.location])
  }, [lang, a])
  useSEO({
    title: tx('আমাদের সম্পর্কে', 'About Us'),
    description: lang === 'en' ? 'Learn about Cumilla Polytechnic Institute High-Tech Club news and technology portal.' : (a?.tagline || 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের ক্যাম্পাস সংবাদ ও প্রযুক্তি প্ল্যাটফর্ম সম্পর্কে জানুন।'),
    image: a?.photo,
    path: '/about'
  })
  if (a === undefined) return <Sk />
  const name = lang === 'en' ? SITE_NAMES.en : (a?.name || SITE_NAMES.bn)
  const quote = lang === 'en' ? SITE_TAGLINES.en : (a?.tagline || 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের ক্যাম্পাস সংবাদ, শিক্ষার্থীদের কণ্ঠস্বর ও বস্তুনিষ্ঠ সাংবাদিকতার বিশ্বস্ত ডিজিটাল মাধ্যম।')
  const bio = lang === 'en' ? DEFAULT_ABOUT_BIO_EN : (a?.bio || DEFAULT_ABOUT_BIO_BN)
  const loc = txStr(a?.location, lang)
  return <EditorialSheet
    breadcrumb={<><Link to="/">{tx('প্রচ্ছদ', 'Home')}</Link> / {tx('আমাদের সম্পর্কে', 'About Us')}</>}
    badge={tx('আমাদের সম্পর্কে', 'About Us')}
    dateText={loc}
    headline={name}
    quote={quote}
    body={bio}
    image={a?.photo}
    captionTitle={name}
    captionSub={loc}
    captionMeta={a?.email}
    fileSlug="amader-shomporke"
    footerLabel={tx('আমাদের সম্পর্কে', 'About Us')}
  />
}

export function NotFound() {
  const { lang, tx } = useLang()
  useSEO({ title: tx('৪০৪ — পাতাটি পাওয়া যায়নি', '404 — Page Not Found'), noindex: true })
  return <div className="text-center py-24"><h2 className="text-7xl font-bold text-red">{lang === 'en' ? '404' : '৪০৪'}</h2><p className="text-xl my-3">{tx('দুঃখিত, এই পাতাটি খুঁজে পাওয়া যায়নি।', 'Sorry, the page you are looking for could not be found.')}</p><Link to="/" className="btn inline-flex items-center gap-1.5"><Fi n="home" />{tx('প্রচ্ছদে ফিরুন', 'Return Home')}</Link></div>
}
