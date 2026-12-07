import { BrowserRouter, Routes, Route, Link, NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Home, Journal, Writings, Talent, Alumni, CommitteePage, Article, People, Person, Memories, Memory, Search, About, NotFound } from './Public'
import { HeaderAd, readSiteCache } from './Ads'
import { Toasts, Fi, api, primeCache } from './lib'

class ErrBoundary extends Component<{ children: any }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() { return { err: true } }
  render() {
    return this.state.err
      ? <div className="text-center py-20 px-4"><h2 className="text-3xl font-bold text-red">কিছু একটা সমস্যা হয়েছে</h2><p className="text-mute my-3">দয়া করে পাতাটি রিলোড করুন অথবা প্রচ্ছদে ফিরে যান।</p><a href="/" className="btn inline-flex items-center gap-1.5"><Fi n="home" />প্রচ্ছদে ফিরুন</a></div>
      : this.props.children
  }
}

const Login = lazy(() => import('./Admin').then(m => ({ default: m.Login })))
const Admin = lazy(() => import('./Admin').then(m => ({ default: m.Admin })))
const Photocard = lazy(() => import('./Photocard').then(m => ({ default: m.Photocard })))
const Assets = lazy(() => import('./Assets').then(m => ({ default: m.Assets })))
const VerifyCertificate = lazy(() => import('./Verify').then(m => ({ default: m.VerifyCertificate })))
const SITE_NAME = 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব'
const SITE_TAGLINE = 'প্রযুক্তি, দক্ষতা, উদ্ভাবন ও সৃজনশীলতায় আগামীর দিশা'
const nav = [
  ['/', 'প্রচ্ছদ', 'home'],
  ['/news', 'সংবাদ', 'book-open-cover'],
  ['/writings', 'লেখালেখি ও কবিতা', 'feather'],
  ['/talent', 'ট্যালেন্ট ও দক্ষতা', 'award'],
  ['/alumni', 'অ্যালামনাই', 'graduation'],
  ['/people', 'সদস্য ও ব্যক্তিত্ব', 'users'],
  ['/gallery', 'ছবির গ্যালারি', 'picture'],
  ['/about', 'আমাদের সম্পর্কে', 'info'],
  ['/verify', 'সনদ যাচাই', 'shield-check'],
  ['/committee', 'কমিটি', 'shield']
]

function Layout() {
  const [o, setO] = useState(false); const [s, setS] = useState(false)
  const [site, setSite] = useState<any>(() => readSiteCache())
  const go = useNavigate()
  const { pathname } = useLocation()
  const lastTrackedRef = useRef('')

  useEffect(() => {
    if (!pathname || lastTrackedRef.current === pathname) return
    lastTrackedRef.current = pathname
    let vid = ''
    try {
      vid = localStorage.getItem('cpithc_vid') || ''
      if (!vid) {
        vid = (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`)
        localStorage.setItem('cpithc_vid', vid)
      }
    } catch { }
    fetch('/api/view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vid, path: pathname }),
      keepalive: true,
    }).catch(() => { })
  }, [pathname])

  useEffect(() => {
    const applySite = (d: any) => {
      const val = d || {}
      setSite(val)
      primeCache('/site', val)
      try { localStorage.setItem('tt_site', JSON.stringify(val)) } catch { }
      window.dispatchEvent(new Event('site-primed'))
    }
    const ld = (force = false) => api('/site', force ? { force: true } : {}).then(applySite).catch(() => setSite((prev: any) => prev ?? {}))
    if (location.pathname !== '/') ld(false)
    else if (!site) ld(false)
    const onPrimed = () => { const c = readSiteCache(); if (c) setSite(c) }
    const onUpdated = () => ld(true)
    window.addEventListener('site-primed', onPrimed)
    window.addEventListener('site-updated', onUpdated)
    return () => { window.removeEventListener('site-primed', onPrimed); window.removeEventListener('site-updated', onUpdated) }
  }, [])

  useEffect(() => {
    const fav = site?.favicon || site?.logo
    if (!fav) return
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link) }
    link.href = fav
  }, [site?.favicon, site?.logo])

  const d = new Date().toLocaleDateString('bn-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
  const lk = ({ isActive }: any) => 'inline-flex items-center gap-1.5 py-2 px-1 border-b-2 ' + (isActive ? 'border-red text-red' : 'border-transparent')

  return <div>
    <header className="max-w-6xl mx-auto px-4">
      <div className="flex flex-wrap justify-between items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-mute py-2 border-b border-line"><span className="inline-flex items-center gap-1.5"><Fi n="calendar-day" />{d}</span><Link to="/admin" className="hover:text-red inline-flex items-center gap-1.5"><Fi n="user-lock" />প্রশাসক প্রবেশ</Link></div>
      <div className="pt-6 sm:pt-8 pb-4 border-b-4 border-double border-ink flex flex-col md:flex-row md:items-start md:justify-between gap-3 md:gap-4">
        <div className="text-left min-w-0">
          {site?.logo ? (
            site.logo_mode === 'replace' ? (
              <Link to="/" className="block leading-none max-w-full">
                <h1 className="sr-only">{SITE_NAME}</h1>
                <img src={site.logo} alt={SITE_NAME} fetchPriority="high" decoding="async" className="block h-16 sm:h-24 md:h-28 w-auto max-w-full sm:max-w-[520px] object-contain object-left-top" />
              </Link>
            ) : (
              <Link to="/" className="inline-flex items-center gap-3 sm:gap-4 leading-none max-w-full">
                <img src={site.logo} alt="" fetchPriority="high" decoding="async" className="block h-12 sm:h-16 md:h-20 w-auto max-w-[110px] sm:max-w-[140px] object-contain shrink-0" />
                <h1 className="text-2xl sm:text-3xl md:text-[34px] font-bold text-red !leading-[1.55]">{SITE_NAME}</h1>
              </Link>
            )
          ) : (
            <Link to="/" className="block leading-none"><h1 className="text-2xl sm:text-3xl md:text-[34px] font-bold text-red !leading-[1.55]">{SITE_NAME}</h1></Link>
          )}
          <p className="text-mute leading-snug text-xs sm:text-sm md:text-base mt-2.5 sm:mt-3">{site?.subheading || SITE_TAGLINE}</p>
        </div>
        <div className="w-full md:w-[420px] lg:w-[500px] shrink-0">
          <HeaderAd site={site} />
        </div>
      </div>
      <div className="flex items-center justify-between border-b border-line">
        <nav className="hidden md:flex flex-wrap gap-x-4 lg:gap-x-5 gap-y-1 text-[15px] lg:text-base">{nav.map(([t, l, ic]) => <NavLink key={t} to={t} end={t === '/'} className={lk}><Fi n={ic} c="text-sm" />{l}</NavLink>)}</nav>
        <button className="md:hidden py-2 inline-flex items-center gap-1.5" aria-label="মেনু" onClick={() => setO(!o)}><Fi n={o ? 'cross-small' : 'menu-burger'} />মেনু</button>
        <button className="py-2 inline-flex items-center gap-1.5" aria-label="খুঁজুন" onClick={() => setS(!s)}><Fi n="search" />খুঁজুন</button>
      </div>
      {o && <nav className="md:hidden py-2 border-b border-line flex flex-col">{nav.map(([t, l, ic]) => <NavLink key={t} to={t} end={t === '/'} className={lk} onClick={() => setO(false)}><Fi n={ic} c="text-sm" />{l}</NavLink>)}</nav>}
      {s && <form className="py-3 flex gap-2" onSubmit={e => { e.preventDefault(); const v = (e.currentTarget.elements.namedItem('q') as HTMLInputElement).value; go('/search?q=' + encodeURIComponent(v)); setS(false) }}><input name="q" autoFocus className="inp min-w-0 flex-1" placeholder="সংবাদ, ব্যক্তিত্ব বা ছবি খুঁজুন…" /><button className="btn inline-flex items-center gap-1.5 shrink-0"><Fi n="search" />খুঁজুন</button></form>}
    </header>
    <main className="max-w-6xl mx-auto px-4 min-h-[60vh]"><Outlet /></main>
    <footer className="max-w-6xl mx-auto px-4 mt-16 py-6 border-t-2 border-ink text-sm text-mute flex flex-wrap justify-between gap-3">
      <span>© {SITE_NAME} — সর্বস্বত্ব সংরক্ষিত</span><span className="flex flex-wrap gap-x-4 gap-y-2">{nav.map(([t, l]) => <Link key={t} to={t}>{l}</Link>)}</span></footer>
  </div>
}
export default function App() {
  return <BrowserRouter><Toasts /><ErrBoundary><Suspense fallback={<div className="max-w-6xl mx-auto p-8"><div className="shimmer h-8 w-48 mb-4" /><div className="shimmer h-40 w-full" /></div>}><Routes>
    <Route element={<Layout />}><Route index element={<Home />} />
      <Route path="news" element={<Journal />} /><Route path="news/:slug" element={<Article />} />
      <Route path="committee" element={<CommitteePage />} />
      <Route path="writings" element={<Writings />} />
      <Route path="talent" element={<Talent />} />
      <Route path="alumni" element={<Alumni />} />
      <Route path="dinolipi" element={<Journal />} /><Route path="dinolipi/:slug" element={<Article />} />
      <Route path="people" element={<People />} /><Route path="people/:slug" element={<Person />} />
      <Route path="manush" element={<People />} /><Route path="manush/:slug" element={<Person />} />
      <Route path="gallery" element={<Memories />} /><Route path="gallery/:slug" element={<Memory />} />
      <Route path="smriti" element={<Memories />} /><Route path="smriti/:slug" element={<Memory />} />
      <Route path="search" element={<Search />} /><Route path="about" element={<About />} /><Route path="verify" element={<VerifyCertificate />} /><Route path="verify/:id" element={<VerifyCertificate />} /><Route path="*" element={<NotFound />} /></Route>
    <Route path="photocard" element={<Photocard />} />
    <Route path="assets" element={<Assets />} />
    <Route path="admin/login" element={<Login />} /><Route path="admin" element={<Admin />} /></Routes></Suspense></ErrBoundary></BrowserRouter>
}
