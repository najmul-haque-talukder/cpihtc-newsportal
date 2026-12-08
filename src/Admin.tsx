import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, useQ, slugify, up, toast, dt, Fi, renderRichText, clearPubCache, primeCache, useSEO } from './lib'
const SITE_NAME = 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব'
const SITE_TAGLINE = 'প্রযুক্তি, দক্ষতা, উদ্ভাবন ও সৃজনশীলতায় আগামীর দিশা'
const VIS: any = [['public', 'সর্বজনীন'], ['private', 'ব্যক্তিগত']], ST: any = [['draft', 'খসড়া'], ['published', 'প্রকাশিত']]
const REL = ['সদস্য', 'অ্যালামনাই', 'শিক্ষার্থী', 'প্রতিভাবান ও দক্ষ', 'শিক্ষক', 'সাংবাদিক', 'কর্মকর্তা', 'অতিথি', 'অন্যান্য'].map(x => [x, x])
const GRP = [['executive', 'কার্যনির্বাহী কমিটি'], ['advisory', 'উপদেষ্টা পরিষদ'], ['past', 'সাবেক কমিটি']]
const C: any = {
  journal_entries: {
    l: 'সংবাদ ও পোস্ট', title: 'title', link: 'journal_people', k: 'journal_entry_id', blank: { visibility: 'public', status: 'published' }, f: [
      { k: 'title', l: 'শিরোনাম', t: 'text' }, { k: 'byline', l: 'প্রতিবেদক / লেখক / শিক্ষার্থীর নাম (ঐচ্ছিক)', t: 'text' }, { k: 'excerpt', l: 'বাম কলামের সবুজ উদ্ধৃতি / সারাংশ', t: 'area' }, { k: 'content', l: 'মূল লেখা (পত্রিকার কলাম আকারে সাজানো হবে)', t: 'html' }, { k: 'cover_image', l: 'প্রচ্ছদ ছবি — পূর্ণ প্রস্থ (PNG বা ছবি)', t: 'img', accept: 'image/png,image/*' }, { k: 'author_image', l: 'লেখক / কবির ছবি (নিচে দেখানো হবে — ঐচ্ছিক)', t: 'img', accept: 'image/png,image/*' },
      { k: 'photo_credit', l: 'ছবির সৌজন্য / ক্যাপশন (ঐচ্ছিক)', t: 'text' }, { k: 'category_id', l: 'বিভাগ', t: 'sel' }, { k: 'tags', l: 'ট্যাগ / দক্ষতা / বিষয় (কমা দিয়ে লিখুন — ঐচ্ছিক)', t: 'tags' }, { k: 'published_at', l: 'প্রকাশের তারিখ', t: 'date' }, { k: 'visibility', l: 'দৃশ্যমানতা', t: 'sel', o: VIS }, { k: 'status', l: 'অবস্থা', t: 'sel', o: ST }]
  },
  people: {
    l: 'সদস্য ও ব্যক্তিত্ব', title: 'name', gal: 'person_gallery', k: 'person_id', blank: { visibility: 'public' }, f: [
      { k: 'name', l: 'নাম', t: 'text' }, { k: 'headline', l: 'ফিচার শিরোনাম (যেমন: \'ক্যাম্পাস ও প্রযুক্তিতে আমাদের পথচলা\')', t: 'text' }, { k: 'nickname', l: 'পদবি / পরিচিতি', t: 'text' }, { k: 'batch', l: 'ব্যাচ ও বিভাগ (ঐচ্ছিক — যেমন: কম্পিউটার, ২০১৯-২০)', t: 'text' }, { k: 'achievement', l: 'বর্তমান অবস্থান / বিশেষ অর্জন (ঐচ্ছিক)', t: 'text' }, { k: 'skills', l: 'দক্ষতা / ট্যালেন্ট (কমা দিয়ে লিখুন — যেমন: ওয়েব ডেভেলপমেন্ট, রোবটিক্স)', t: 'tags' }, { k: 'relationship', l: 'শ্রেণি / ভূমিকা (ব্যাজে দেখাবে)', t: 'sel', o: REL }, { k: 'byline', l: 'প্রতিবেদক / লেখকের নাম (ঐচ্ছিক)', t: 'text' }, { k: 'introduction', l: 'বাম কলামের সবুজ উদ্ধৃতি / সংক্ষিপ্ত পরিচিতি', t: 'area' },
      { k: 'biography', l: 'মূল ফিচার / বিস্তারিত (পত্রিকার কলাম আকারে সাজানো হবে)', t: 'html' }, { k: 'profile_image', l: 'প্রোফাইল ছবি (ব্যাকগ্রাউন্ড-মুক্ত PNG বা ছবি)', t: 'img', accept: 'image/png,image/*' }, { k: 'photo_credit', l: 'ছবির সৌজন্য / ক্যাপশন (ঐচ্ছিক)', t: 'text' }, { k: 'first_met_date', l: 'যুক্ত হওয়ার তারিখ', t: 'date' }, { k: 'visibility', l: 'দৃশ্যমানতা', t: 'sel', o: VIS }]
  },
  memories: {
    l: 'ছবির গ্যালারি', title: 'title', link: 'memory_people', gal: 'memory_gallery', k: 'memory_id', blank: { visibility: 'public' }, f: [
      { k: 'title', l: 'অ্যালবামের শিরোনাম', t: 'text' }, { k: 'byline', l: 'প্রতিবেদক / আলোকচিত্রীর নাম (ঐচ্ছিক)', t: 'text' }, { k: 'excerpt', l: 'বাম কলামের সবুজ উদ্ধৃতি / সারাংশ (ঐচ্ছিক)', t: 'area' }, { k: 'description', l: 'বিবরণ (পত্রিকার কলাম আকারে সাজানো হবে)', t: 'html' }, { k: 'photo_credit', l: 'ছবির সৌজন্য / ক্যাপশন (ঐচ্ছিক)', t: 'text' }, { k: 'event_date', l: 'তারিখ', t: 'date' }, { k: 'visibility', l: 'দৃশ্যমানতা', t: 'sel', o: VIS }]
  },
  committee: {
    l: 'কমিটি ও নেতৃত্ব', title: 'name', blank: { visibility: 'public', group: 'executive', committee_name: 'কার্যনির্বাহী কমিটি', order: 10 }, f: [
      { k: 'name', l: 'নাম', t: 'text', req: true }, { k: 'designation', l: 'পদবি / দায়িত্ব (যেমন: সভাপতি, সাধারণ সম্পাদক, সাংগঠনিক সম্পাদক)', t: 'text', req: true }, { k: 'committee_name', l: 'কমিটির নাম / সেশন (যেমন: কার্যনির্বাহী কমিটি ২০২৬)', t: 'text' }, { k: 'group', l: 'কমিটির ধরন', t: 'sel', o: GRP }, { k: 'order', l: 'পদক্রম (সংখ্যা — ১ মানে সবার আগে)', t: 'number' }, { k: 'batch', l: 'ব্যাচ ও বিভাগ (ঐচ্ছিক — যেমন: কম্পিউটার, ২০২২-২৩)', t: 'text' }, { k: 'photo', l: 'ছবি (PNG বা ছবি)', t: 'img', accept: 'image/png,image/*' }, { k: 'bio', l: 'সংক্ষিপ্ত পরিচিতি / বার্তা (ঐচ্ছিক)', t: 'area' }, { k: 'person_id', l: 'সদস্য প্রোফাইলের সাথে যুক্ত করুন (ঐচ্ছিক)', t: 'sel' }, { k: 'visibility', l: 'দৃশ্যমানতা', t: 'sel', o: VIS }]
  }
}

export function Login() {
  useSEO({ title: 'প্রশাসক প্রবেশ', noindex: true })
  const go = useNavigate(); const [err, setErr] = useState(''); const [b, setB] = useState(false); const [sh, setSh] = useState(false)
  const sub = async (e: any) => {
    e.preventDefault(); setB(true); setErr(''); const d = new FormData(e.target)
    try { const r = await api('/auth/login', { method: 'POST', body: { email: String(d.get('email')), password: String(d.get('password')) } }); localStorage.setItem('tk', r.token); setB(false); go('/admin') } catch (er: any) { setB(false); const msg = er?.message; setErr(msg && msg !== 'ত্রুটি হয়েছে' ? msg : 'সার্ভারের সাথে সংযোগ করা যাচ্ছে না। ব্যাকএন্ড সার্ভার (port 5000) চালু আছে কি না দেখুন।') }
  }
  return <div className="min-h-screen grid place-items-center px-4"><form onSubmit={sub} className="w-full max-w-sm border-t-4 border-red border-x border-b border-line p-6 space-y-4">
    <Link to="/" className="block text-center text-xl font-bold text-red leading-snug">{SITE_NAME}</Link><h1 className="text-center text-xl flex items-center justify-center gap-2"><Fi n="lock" c="text-red" />প্রশাসক প্রবেশ</h1>
    <label className="block">ইমেইল<input name="email" type="email" required className="inp" autoComplete="email" /></label>
    <label className="block">পাসওয়ার্ড<div className="relative"><input name="password" type={sh ? 'text' : 'password'} required className="inp pr-10" autoComplete="current-password" /><button type="button" aria-label={sh ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'} onClick={() => setSh(!sh)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mute hover:text-ink"><Fi n={sh ? 'eye-crossed' : 'eye'} /></button></div></label>
    {err && <p role="alert" className="text-red">{err}</p>}<button className="btn w-full inline-flex items-center justify-center gap-1.5" disabled={b}><Fi n="arrow-right-to-bracket" />{b ? 'অপেক্ষা করুন…' : 'প্রবেশ করুন'}</button></form></div>
}

export function Admin() {
  useSEO({ title: 'প্রশাসক প্যানেল', noindex: true })
  const go = useNavigate(); const [st, setSt] = useState('load'); const [tab, setTab] = useState('home')
  useEffect(() => {
    (async () => {
      const me = localStorage.getItem('tk') ? await api('/auth/me').catch(() => null) : null; if (!me) return go('/admin/login')
      setSt(me.role === 'admin' ? 'ok' : 'no')
    })()
  }, [])
  if (st === 'load') return <p className="p-10">লোড হচ্ছে…</p>
  const out = async () => { localStorage.removeItem('tk'); go('/admin/login') }
  if (st === 'no') return <div className="p-10 text-center"><p className="mb-3">আপনার এই প্যানেলে প্রবেশের অনুমতি নেই।</p><button className="btn" onClick={out}>বের হোন</button></div>
  const tabs = [
    ['home', 'সারসংক্ষেপ', 'apps'],
    ['journal_entries', 'সংবাদ ও পোস্ট', 'book-open-cover'],
    ['writings', 'লেখালেখি ও কবিতা', 'feather'],
    ['talents', 'ট্যালেন্ট ও দক্ষতা', 'award'],
    ['alumni', 'অ্যালামনাই', 'graduation'],
    ['people', 'সদস্য ও ব্যক্তিত্ব', 'users'],
    ['memories', 'ছবির গ্যালারি', 'picture'],
    ['cats', 'বিভাগ', 'folder'],
    ['about', 'আমাদের সম্পর্কে', 'info'],
    ['ad', 'লোগো ও বিজ্ঞাপন', 'megaphone'],
    ['certificates', 'সনদ ও বৈধতা', 'shield-check'],
    ['committee', 'কমিটি', 'shield']
  ]
  return <div className="max-w-6xl mx-auto px-4 py-4"><div className="flex flex-wrap justify-between items-center gap-3 border-b-2 border-ink pb-3 mb-4"><h1 className="text-2xl sm:text-3xl font-bold text-red">প্রশাসনিক প্যানেল</h1>
    <span className="flex flex-wrap gap-2 sm:gap-3"><Link className="btn2 text-sm inline-flex items-center gap-1.5" to="/"><Fi n="globe" />সাইট দেখুন</Link><button className="btn2 text-sm inline-flex items-center gap-1.5" onClick={out}><Fi n="sign-out-alt" />বের হোন</button></span></div>
    <div className="flex gap-1.5 sm:gap-2 flex-wrap mb-6">{tabs.map(([k, l, ic]) => <button key={k} onClick={() => setTab(k)} className={'px-2.5 sm:px-3 py-1.5 sm:py-1 text-sm sm:text-base border inline-flex items-center gap-1.5 ' + (tab === k ? 'bg-red text-white border-red' : 'border-line')}><Fi n={ic} />{l}</button>)}</div>
    {tab === 'home' ? <Stats go={setTab} /> : tab === 'cats' ? <Cats /> : tab === 'about' ? <AboutEditor /> : tab === 'ad' ? <AdEditor /> : tab === 'certificates' ? <CertificateManager /> : <Manager key={tab} t={tab} />}</div>
}

function Stats({ go }: any) {
  const [c, setC] = useState<number[]>([]); const [vw, setVw] = useState<any>(null); const [nr, setNr] = useState<any[] | null>(null); const [showAllReads, setShowAllReads] = useState(false); const rec = useQ(() => api('/admin/recent'), [])
  useEffect(() => {
    api('/admin/stats').then(setC).catch(() => { })
    api('/admin/viewers').then(setVw).catch(() => { })
    api('/admin/news-reads').then(setNr).catch(() => setNr([]))
  }, [])
  const VL = [['মোট ভিজিটর (ইউনিক)', vw?.totalUnique], ['মোট পেজ ভিউ', vw?.totalViews], ['আজকের ভিজিটর', vw?.todayUnique], ['আজকের পেজ ভিউ', vw?.todayViews]]
  const L = [['মোট সংবাদ ও লেখা', c[0]], ['মোট সদস্য/ব্যক্তিত্ব', c[1]], ['মোট গ্যালারি', c[2]], ['মোট ছবি', (c[3] || 0) + (c[4] || 0)], ['প্রকাশিত পোস্ট', c[5]], ['ব্যক্তিগত লেখা', c[6]]]
  const shownReads = showAllReads ? (nr || []) : (nr || []).slice(0, 10)
  return <div>
    <h2 className="text-xl font-bold mb-2 border-b border-line flex items-center gap-2"><Fi n="eye" c="text-red" />ভিজিটর ও ভিউ পরিসংখ্যান <span className="text-xs font-normal text-mute">(শুধু অ্যাডমিন)</span></h2>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4">{VL.map(([l, v]: any) => <div key={l} className="border border-[#0D5D20]/30 bg-[#f0fdf4]/60 p-3 sm:p-4"><p className="text-2xl sm:text-4xl font-bold text-[#0D5D20]">{(v ?? 0).toLocaleString('bn-BD')}</p><p className="text-xs sm:text-sm text-ink/80 mt-0.5">{l}</p></div>)}</div>
    {!!vw?.recentDays?.length && (
      <div className="mb-7 flex flex-wrap gap-2 text-xs">
        {vw.recentDays.map((d: any) => (
          <span key={d.day} className="border border-line bg-off px-2.5 py-1">
            <strong>{new Date(d.day + 'T00:00:00').toLocaleDateString('bn-BD', { month: 'short', day: 'numeric' })}:</strong> {(d.unique_visitors ?? 0).toLocaleString('bn-BD')} জন ({(d.views ?? 0).toLocaleString('bn-BD')} ভিউ)
          </span>
        ))}
      </div>
    )}
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">{L.map(([l, v]: any) => <div key={l} className="border border-line p-3 sm:p-4"><p className="text-2xl sm:text-4xl font-bold text-red">{(v ?? 0).toLocaleString('bn-BD')}</p><p className="text-sm sm:text-base text-mute">{l}</p></div>)}</div>

    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-1 mb-3">
        <h2 className="text-xl font-bold flex items-center gap-2"><Fi n="book-open-cover" c="text-[#0D5D20]" />কোন নিউজ কতজন পড়লো <span className="text-xs font-normal text-mute">(শুধু অ্যাডমিন)</span></h2>
        {(nr?.length || 0) > 10 && (
          <button type="button" onClick={() => setShowAllReads(!showAllReads)} className="text-xs font-bold text-red hover:underline">
            {showAllReads ? 'কম দেখুন' : `সব দেখুন (${nr!.length.toLocaleString('bn-BD')}টি)`}
          </button>
        )}
      </div>
      {nr === null ? <p className="text-sm text-mute py-2">লোড হচ্ছে…</p> : !nr.length ? <p className="text-sm text-mute py-2">এখনো কোনো সংবাদ যোগ করা হয়নি।</p> : (
        <div className="border border-line divide-y divide-line bg-white">
          {shownReads.map((item: any, idx: number) => (
            <div key={item.id} className="px-3 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
              <div className="min-w-0">
                <span className="text-xs font-bold text-mute mr-2">{(idx + 1).toLocaleString('bn-BD')}.</span>
                {item.visibility === 'public' && item.status === 'published' ? (
                  <Link to={'/news/' + encodeURIComponent(item.slug)} target="_blank" className="font-semibold text-ink hover:text-red">{item.title}</Link>
                ) : (
                  <span className="font-semibold text-ink">{item.title}</span>
                )}
                <span className="text-xs text-mute ml-2">
                  {item.category ? `(${item.category}` : '('}{item.status === 'published' ? (item.visibility === 'public' ? ' • প্রকাশিত' : ' • ব্যক্তিগত') : ' • খসড়া'})
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-xs">
                <span className="bg-[#f0fdf4] border border-[#0D5D20]/30 text-[#0D5D20] font-bold px-2.5 py-0.5 inline-flex items-center gap-1">
                  <Fi n="users" />{(item.unique_readers ?? 0).toLocaleString('bn-BD')} জন পড়েছেন
                </span>
                <span className="bg-off border border-line text-mute px-2 py-0.5">
                  মোট {(item.views ?? 0).toLocaleString('bn-BD')} বার
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>

    <h2 className="text-xl font-bold mt-8 mb-2 border-b border-line">দ্রুত কাজ</h2><div className="flex gap-2.5 flex-wrap"><button className="btn inline-flex items-center gap-1.5" onClick={() => go('journal_entries')}><Fi n="plus" />নতুন সংবাদ</button><button className="btn inline-flex items-center gap-1.5" onClick={() => go('writings')}><Fi n="feather" />নতুন লেখালেখি / কবিতা</button><button className="btn inline-flex items-center gap-1.5" onClick={() => go('talents')}><Fi n="award" />নতুন ট্যালেন্ট / দক্ষতা</button><button className="btn inline-flex items-center gap-1.5" onClick={() => go('alumni')}><Fi n="graduation" />নতুন অ্যালামনাই</button><button className="btn2 inline-flex items-center gap-1.5" onClick={() => go('people')}><Fi n="plus" />নতুন সদস্য/ব্যক্তিত্ব</button><button className="btn2 inline-flex items-center gap-1.5" onClick={() => go('memories')}><Fi n="plus" />নতুন গ্যালারি</button><button className="btn2 inline-flex items-center gap-1.5" onClick={() => go('certificates')}><Fi n="shield-check" />সনদ ও বৈধতা</button><button className="btn2 inline-flex items-center gap-1.5" onClick={() => go('committee')}><Fi n="shield" />নতুন কমিটি সদস্য</button></div>
    <h2 className="text-xl font-bold mt-8 mb-2 border-b border-line">সাম্প্রতিক কার্যকলাপ</h2>{rec?.map((r: any) => <p key={r.id}>{r.title} <span className="text-mute text-sm">— {dt(r.updated_at)}</span></p>)}</div>
}

function CertificateManager() {
  const [rows, setRows] = useState<any[] | null>(null)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | 'valid' | 'revoked'>('all')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [delConfirm, setDelConfirm] = useState<{ row: any; step: 1 | 2 } | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState({ cert_id: '', recipient_name: '', course_title: '', date_text: '', description: '' })

  const load = () => {
    setRows(null)
    api('/admin/certificates').then(setRows).catch((e: any) => toast('ত্রুটি: ' + e.message))
  }
  useEffect(() => { load() }, [])

  const toggleStatus = async (r: any) => {
    const next = r.status === 'revoked' ? 'valid' : 'revoked'
    setBusyId(r.id)
    try {
      const updated = await api(`/admin/certificates/${r.id}/status`, { method: 'PATCH', body: { status: next } })
      setRows(prev => (prev || []).map(x => (x.id === r.id ? updated : x)))
      toast(next === 'valid' ? 'সনদটি বৈধ করা হয়েছে' : 'সনদটি বাতিল (Revoked) করা হয়েছে')
    } catch (e: any) { toast('ত্রুটি: ' + e.message) } finally { setBusyId(null) }
  }

  const removeNow = async () => {
    if (!delConfirm || delConfirm.step !== 2) return
    const r = delConfirm.row
    setBusyId(r.id)
    try {
      await api(`/admin/certificates/${r.id}`, { method: 'DELETE' })
      setRows(prev => (prev || []).filter(x => x.id !== r.id))
      setDelConfirm(null)
      toast('সনদটি স্থায়ীভাবে মুছে ফেলা হয়েছে')
    } catch (e: any) { toast('ত্রুটি: ' + e.message) } finally { setBusyId(null) }
  }

  const issueNew = async (e: any) => {
    e.preventDefault()
    if (!form.cert_id.trim() || !form.recipient_name.trim()) return
    setBusyId('new')
    try {
      await api('/admin/certificates/issue', { method: 'POST', body: { item: { ...form, status: 'valid' } } })
      setForm({ cert_id: '', recipient_name: '', course_title: '', date_text: '', description: '' })
      setAddOpen(false)
      toast('নতুন সনদ তালিকাভুক্ত হয়েছে')
      load()
    } catch (er: any) { toast('ত্রুটি: ' + er.message) } finally { setBusyId(null) }
  }

  const list = rows || []
  const validCount = list.filter(x => x.status !== 'revoked').length
  const revokedCount = list.filter(x => x.status === 'revoked').length
  const shown = list.filter(x => {
    if (filter === 'valid' && x.status === 'revoked') return false
    if (filter === 'revoked' && x.status !== 'revoked') return false
    const needle = q.trim().toLowerCase()
    if (!needle) return true
    return [x.cert_id, x.recipient_name, x.course_title, x.date_text].some(v => String(v || '').toLowerCase().includes(needle))
  })

  return <div className="space-y-4">
    <div className="flex flex-wrap justify-between items-center gap-3">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2"><Fi n="shield-check" c="text-[#0D5D20]" />সনদ ও বৈধতা তালিকা</h2>
        <p className="text-xs sm:text-sm text-mute">ইস্যুকৃত প্রতিটি সার্টিফিকেটের বৈধতা এখান থেকেই চালু, বাতিল বা অপসারণ করতে পারবেন।</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/assets" className="btn2 text-sm inline-flex items-center gap-1.5"><Fi n="award" />অ্যাসেট মেকার</Link>
        <button type="button" onClick={() => setAddOpen(!addOpen)} className="btn text-sm inline-flex items-center gap-1.5"><Fi n="plus" />{addOpen ? 'বন্ধ করুন' : 'নতুন সনদ যোগ'}</button>
      </div>
    </div>

    <div className="grid grid-cols-3 gap-3">
      <div className="border border-line bg-off/60 p-3"><p className="text-2xl font-bold text-ink">{list.length.toLocaleString('bn-BD')}</p><p className="text-xs text-mute">মোট নিবন্ধিত সনদ</p></div>
      <div className="border border-[#0D5D20]/30 bg-[#f0fdf4]/70 p-3"><p className="text-2xl font-bold text-[#0D5D20]">{validCount.toLocaleString('bn-BD')}</p><p className="text-xs text-[#0D5D20]">বৈধ (Valid)</p></div>
      <div className="border border-red/30 bg-[#fef2f2]/70 p-3"><p className="text-2xl font-bold text-red">{revokedCount.toLocaleString('bn-BD')}</p><p className="text-xs text-red">বাতিল (Revoked)</p></div>
    </div>

    {addOpen && (
      <form onSubmit={issueNew} className="border border-[#0D5D20]/30 bg-[#f0fdf4]/40 p-4 space-y-3">
        <h3 className="font-bold text-sm text-[#0D5D20]">নতুন সনদ ম্যানুয়ালি নিবন্ধন</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-xs"><span className="text-mute">সনদ নং (আবশ্যিক)</span><input required className="inp mt-1" value={form.cert_id} onChange={e => setForm({ ...form, cert_id: e.target.value })} placeholder="যেমন: CPITHC-2026-001" /></label>
          <label className="block text-xs"><span className="text-mute">প্রাপকের নাম (আবশ্যিক)</span><input required className="inp mt-1" value={form.recipient_name} onChange={e => setForm({ ...form, recipient_name: e.target.value })} placeholder="পূর্ণ নাম" /></label>
          <label className="block text-xs"><span className="text-mute">প্রোগ্রাম / অর্জন</span><input className="inp mt-1" value={form.course_title} onChange={e => setForm({ ...form, course_title: e.target.value })} placeholder="প্রোগ্রামের নাম" /></label>
          <label className="block text-xs"><span className="text-mute">প্রদানের তারিখ</span><input className="inp mt-1" value={form.date_text} onChange={e => setForm({ ...form, date_text: e.target.value })} placeholder="যেমন: ৬ ডিসেম্বর ২০২৬" /></label>
        </div>
        <label className="block text-xs"><span className="text-mute">বিবরণ (ঐচ্ছিক)</span><textarea rows={2} className="inp mt-1" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
        <div className="flex gap-2">
          <button disabled={busyId === 'new'} className="btn text-sm inline-flex items-center gap-1.5"><Fi n="check" />তালিকায় যোগ করুন</button>
          <button type="button" onClick={() => setAddOpen(false)} className="btn2 text-sm">বাতিল</button>
        </div>
      </form>
    )}

    <div className="flex flex-wrap items-center gap-2 justify-between bg-off p-2.5 border border-line">
      <input className="inp bg-white min-w-[220px] flex-1 text-sm" value={q} onChange={e => setQ(e.target.value)} placeholder="সনদ নং, নাম বা প্রোগ্রাম লিখে খুঁজুন…" />
      <div className="flex gap-1.5 text-xs">
        {([['all', 'সবগুলো'], ['valid', 'শুধু বৈধ'], ['revoked', 'শুধু বাতিল']] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={'px-2.5 py-1.5 border font-bold ' + (filter === k ? 'bg-red text-white border-red' : 'bg-white border-line text-ink')}>
            {l}
          </button>
        ))}
      </div>
    </div>

    {rows === null ? <p className="py-6 text-mute">লোড হচ্ছে…</p> : !shown.length ? (
      <p className="text-mute py-8 border border-line text-center">কোনো সনদ পাওয়া যায়নি। অ্যাসেট মেকার থেকে সার্টিফিকেট ডাউনলোড করলে বা উপরে যোগ করলে এখানে দেখাবে।</p>
    ) : (
      <div className="divide-y divide-line border border-line bg-white">
        {shown.map(r => {
          const isValid = r.status !== 'revoked'
          const busy = busyId === r.id
          return (
            <div key={r.id} className="p-3 sm:p-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={'text-[11px] font-bold px-2 py-0.5 border ' + (isValid ? 'bg-[#f0fdf4] text-[#0D5D20] border-[#0D5D20]/40' : 'bg-[#fef2f2] text-red border-red/40')}>
                    {isValid ? 'বৈধ (Valid)' : 'বাতিল (Revoked)'}
                  </span>
                  <code className="text-xs font-bold bg-off border border-line px-2 py-0.5 text-ink">{r.cert_id}</code>
                  {r.date_text && <span className="text-xs text-mute">• {r.date_text}</span>}
                </div>
                <p className="font-bold text-base text-ink">{r.recipient_name}</p>
                {r.course_title && <p className="text-xs sm:text-sm text-mute">{r.course_title}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link to={`/verify/${encodeURIComponent(r.cert_id)}`} target="_blank" className="btn2 text-xs py-1.5 px-2.5 inline-flex items-center gap-1 text-[#1668b2]">
                  <Fi n="eye" />যাচাই পেজ
                </Link>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => toggleStatus(r)}
                  className={'text-xs font-bold py-1.5 px-2.5 border inline-flex items-center gap-1 disabled:opacity-60 ' + (isValid ? 'border-amber-600 text-amber-700 bg-amber-50 hover:bg-amber-100' : 'border-[#0D5D20] text-[#0D5D20] bg-[#f0fdf4] hover:bg-emerald-100')}
                >
                  <Fi n={isValid ? 'cross-small' : 'check'} />{isValid ? 'বাতিল করুন' : 'পুনরায় বৈধ করুন'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDelConfirm({ row: r, step: 1 })}
                  className="text-xs font-bold py-1.5 px-2.5 border border-red text-red bg-white hover:bg-[#fef2f2] inline-flex items-center gap-1 disabled:opacity-60"
                >
                  <Fi n="trash" />মুছুন
                </button>
              </div>
            </div>
          )
        })}
      </div>
    )}

    {delConfirm && (
      <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4" role="dialog" aria-modal="true">
        <div className="bg-white border-2 border-ink max-w-md w-full p-5 space-y-4 shadow-lg">
          {delConfirm.step === 1 ? (
            <>
              <h3 className="text-lg font-bold text-ink flex items-center gap-2"><Fi n="trash" c="text-red" />সার্টিফিকেট মুছবেন? (ধাপ ১/২)</h3>
              <p className="text-sm text-ink leading-relaxed">
                আপনি কি <strong className="text-red">{delConfirm.row.recipient_name}</strong> (সনদ নং: <code className="bg-off px-1 border border-line">{delConfirm.row.cert_id}</code>)-কে বৈধতার তালিকা থেকে মুছে ফেলতে চান?
              </p>
              <p className="text-xs text-mute">শুধু সাময়িক বাতিল করতে চাইলে “বাতিল করুন” ব্যবহার করুন — তাতে রেকর্ড থাকবে কিন্তু যাচাইয়ে বাতিল দেখাবে।</p>
              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-line">
                <button type="button" onClick={() => setDelConfirm(null)} className="btn2 text-sm">না, ফিরে যান</button>
                <button type="button" onClick={() => setDelConfirm({ ...delConfirm, step: 2 })} className="btn text-sm">হ্যাঁ, মুছে ফেলতে চাই →</button>
              </div>
            </>
          ) : (
            <>
              <h3 className="text-lg font-bold text-red flex items-center gap-2"><Fi n="shield" c="text-red" />শেষ সতর্কবার্তা — ২য় কনফার্মেশন (ধাপ ২/২)</h3>
              <p className="text-sm text-ink leading-relaxed bg-[#fef2f2] border border-red/30 p-3">
                নিশ্চিত হোন: <strong>{delConfirm.row.recipient_name}</strong> (<code className="font-bold">{delConfirm.row.cert_id}</code>) সনদটি তালিকা থেকে <strong>স্থায়ীভাবে ডিলিট</strong> করা হবে এবং আর কখনো অনলাইনে যাচাই করা যাবে না!
              </p>
              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-line">
                <button type="button" disabled={busyId === delConfirm.row.id} onClick={() => setDelConfirm(null)} className="btn2 text-sm">বাতিল করুন</button>
                <button type="button" disabled={busyId === delConfirm.row.id} onClick={removeNow} className="btn text-sm inline-flex items-center gap-1.5">
                  <Fi n="trash" />{busyId === delConfirm.row.id ? 'মুছে ফেলা হচ্ছে…' : 'চূড়ান্ত নিশ্চিত: স্থায়ীভাবে মুছুন'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    )}
  </div>
}

function Cats() {
  const [n, setN] = useState(''); const [k, setK] = useState(0); const cats = useQ(() => api('/categories'), [k])
  const add = async () => { if (!n.trim()) return; try { await api('/admin/categories', { method: 'POST', body: { name: n.trim(), slug: slugify(n), type: 'journal' } }) } catch (e: any) { return toast('ত্রুটি: ' + e.message) }; setN(''); setK(k + 1); toast('বিভাগ যোগ হয়েছে') }
  const ren = async (c: any) => { const v = prompt('নতুন নাম', c.name); if (v?.trim()) { try { await api('/admin/categories/' + c.id, { method: 'PUT', body: { name: v.trim() } }); setK(k + 1); toast('হালনাগাদ হয়েছে') } catch (e: any) { toast('ত্রুটি: ' + e.message) } } }
  const del = async (c: any) => { if (confirm(`“${c.name}” বিভাগটি মুছে ফেলবেন?`)) { try { await api('/admin/categories/' + c.id, { method: 'DELETE' }); setK(k + 1); toast('বিভাগ মুছে ফেলা হয়েছে') } catch (e: any) { toast('ত্রুটি: ' + e.message) } } }
  return <div className="max-w-lg"><div className="flex gap-2 mb-4"><input className="inp min-w-0 flex-1" aria-label="নতুন বিভাগ" placeholder="নতুন বিভাগের নাম" value={n} onChange={e => setN(e.target.value)} /><button className="btn inline-flex items-center gap-1.5 shrink-0" onClick={add}><Fi n="plus" />যোগ করুন</button></div>
    {cats?.map((c: any) => <div key={c.id} className="flex flex-wrap justify-between items-center gap-2 border-b border-line py-2"><span>{c.name}</span><span className="flex gap-3"><button className="inline-flex items-center gap-1" onClick={() => ren(c)}><Fi n="pencil" />সম্পাদনা</button><button className="text-red inline-flex items-center gap-1" onClick={() => del(c)}><Fi n="trash" />মুছুন</button></span></div>)}</div>
}

function HtmlEditor({ val, onChange, rows = 14, placeholder }: { val: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [pv, setPv] = useState(false)
  const [busy, setBusy] = useState(false)
  const insert = (snippet: string) => {
    const el = ref.current
    const s = el ? el.selectionStart : val.length
    const e = el ? el.selectionEnd : val.length
    const next = val.slice(0, s) + snippet + val.slice(e)
    onChange(next)
    requestAnimationFrame(() => { if (el) { el.focus(); const pos = s + snippet.length; el.setSelectionRange(pos, pos) } })
  }
  const wrapSel = (pre: string, post: string, fallback: string) => {
    const el = ref.current
    const s = el ? el.selectionStart : val.length
    const e = el ? el.selectionEnd : val.length
    const sel = val.slice(s, e)
    insert(pre + (sel || fallback) + post)
  }
  const addImg = async (el: HTMLInputElement) => {
    const fs = el.files ? [...el.files] : []; el.value = ''; if (!fs.length) return
    setBusy(true)
    try {
      const url = await up(fs[0])
      const cap = prompt('ছবির ক্যাপশন লিখুন (খালি রাখলেও চলবে)')?.trim() || ''
      const tag = cap ? `\n<figure><img src="${url}" alt="${cap.replace(/"/g, '')}"/><figcaption>${cap}</figcaption></figure>\n` : `\n<img src="${url}" alt=""/>\n`
      insert(tag)
      toast('ছবি WebP-তে রূপান্তর হয়ে যোগ হয়েছে')
    } catch (e: any) { toast('আপলোড ব্যর্থ: ' + e.message) } finally { setBusy(false) }
  }
  const addSub = () => {
    const el = ref.current
    const sel = el ? val.slice(el.selectionStart, el.selectionEnd).trim() : ''
    insert(`\n### ${sel || 'উপ-শিরোনাম'}\n`)
  }
  return <div className="space-y-2">
    <div className="sticky top-0 z-20 bg-off/95 backdrop-blur-sm border border-line p-1.5 flex items-center gap-1.5 overflow-x-auto sm:flex-wrap text-sm">
      <button type="button" onMouseDown={e => e.preventDefault()} className="btn2 shrink-0 min-h-[36px] px-2.5 text-xs font-bold bg-white" title="বোল্ড (**লেখা**)" onClick={() => wrapSel('**', '**', 'বোল্ড লেখা')}>B</button>
      <button type="button" onMouseDown={e => e.preventDefault()} className="btn2 shrink-0 min-h-[36px] px-2.5 text-xs italic bg-white" title="ইটালিক (*লেখা*)" onClick={() => wrapSel('*', '*', 'ইটালিক লেখা')}>I</button>
      <button type="button" onMouseDown={e => e.preventDefault()} className="btn2 shrink-0 min-h-[36px] px-2.5 text-xs underline bg-white" title="আন্ডারলাইন (__লেখা__)" onClick={() => wrapSel('__', '__', 'দাগ দেওয়া লেখা')}>U</button>
      <button type="button" onMouseDown={e => e.preventDefault()} className="btn2 shrink-0 min-h-[36px] px-2.5 text-xs bg-[#fef08a]" title="মার্ক (==লেখা==)" onClick={() => wrapSel('==', '==', 'চিহ্নিত লেখা')}>Mark</button>
      <button type="button" onMouseDown={e => e.preventDefault()} className="btn2 shrink-0 min-h-[36px] px-2.5 inline-flex items-center gap-1 text-xs bg-white" onClick={addSub}><Fi n="plus" />শিরোনাম</button>
      <label className="btn2 shrink-0 min-h-[36px] px-2.5 cursor-pointer inline-flex items-center gap-1.5 text-xs bg-white"><Fi n="picture" />{busy ? 'আপলোড…' : 'ছবি'}<input type="file" accept="image/*" className="hidden" disabled={busy} onChange={e => addImg(e.target)} /></label>
      <button type="button" onMouseDown={e => e.preventDefault()} className="btn2 shrink-0 min-h-[36px] px-2.5 inline-flex items-center gap-1 text-xs border-red text-red bg-white" title="লেখার মাঝখানে বিজ্ঞাপন বসান" onClick={() => insert('\n[[AD]]\n')}><Fi n="megaphone" />বিজ্ঞাপন</button>
      <button type="button" onMouseDown={e => e.preventDefault()} className={'btn2 shrink-0 min-h-[36px] px-2.5 inline-flex items-center gap-1.5 text-xs ' + (pv ? 'bg-red text-white border-red' : 'bg-white')} onClick={() => setPv(!pv)}><Fi n={pv ? 'eye-crossed' : 'eye'} />{pv ? 'সম্পাদনা' : 'প্রিভিউ'}</button>
    </div>
    {pv ? (
      <div className="prose-bn news-cols columns-1 sm:columns-2 gap-6 border border-line p-3 sm:p-4 bg-white min-h-[220px]" dangerouslySetInnerHTML={{ __html: renderRichText(val).replace(/(?:<p>\s*)?\[\[(?:AD|বিজ্ঞাপন)\]\](?:\s*<\/p>)?/gi, '<div style="column-span:all;margin:1rem 0;padding:.75rem;border:1px dashed #0D5D20;background:#f0fdf4;color:#0D5D20;text-align:center;font-size:.85rem;">[ এখানে বিজ্ঞাপন দেখাবে ]</div>') }} />
    ) : (
      <textarea ref={ref} className="inp text-base leading-relaxed min-h-[220px] sm:min-h-[300px]" rows={rows} value={val} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
    )}
    <p className="text-[11px] sm:text-xs text-mute">ফরম্যাটিং: <code>**বোল্ড**</code> • <code>*ইটালিক*</code> • <code>__আন্ডারলাইন__</code> • <code>==মার্ক==</code> • <code>### শিরোনাম</code> • <code>[[AD]]</code> বিজ্ঞাপন</p>
  </div>
}

function AboutEditor() {
  const [f, setF] = useState<any>(null)
  useEffect(() => { api('/about').then(d => setF(d || {})).catch(() => setF({})) }, [])
  if (!f) return <p>লোড হচ্ছে…</p>
  const set = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }))
  const upl = async (el: HTMLInputElement, fn: (u: string) => void) => { const fs = el.files ? [...el.files] : []; el.value = ''; if (!fs.length) return; try { fn(await up(fs[0])); toast('ছবি আপলোড হয়েছে') } catch (e: any) { toast('আপলোড ব্যর্থ: ' + e.message) } }
  const save = async (e: any) => { e.preventDefault(); const { name, tagline, photo, location, email, bio } = f; try { await api('/admin/about', { method: 'PUT', body: { name, tagline, photo, location, email, bio } }); toast('আমাদের সম্পর্কে হালনাগাদ হয়েছে') } catch (er: any) { toast('ত্রুটি: ' + er.message) } }
  return <form onSubmit={save} className="max-w-3xl space-y-4"><h2 className="text-2xl font-bold">আমাদের সম্পর্কে</h2>
    <label className="block"><span className="text-mute text-sm">প্রতিষ্ঠান / পোর্টালের নাম</span><input className="inp" value={f.name || ''} onChange={e => set('name', e.target.value)} placeholder={SITE_NAME} /></label>
    <label className="block"><span className="text-mute text-sm">উপ-শিরোনাম / পরিচিতি</span><input className="inp" value={f.tagline || ''} onChange={e => set('tagline', e.target.value)} placeholder={SITE_TAGLINE} /></label>
    <div className="grid md:grid-cols-2 gap-3">
      <label className="block"><span className="text-mute text-sm">ঠিকানা / অবস্থান</span><input className="inp" value={f.location || ''} onChange={e => set('location', e.target.value)} placeholder="যেমন: কুমিল্লা, বাংলাদেশ" /></label>
      <label className="block"><span className="text-mute text-sm">যোগাযোগের ইমেইল</span><input className="inp" type="email" value={f.email || ''} onChange={e => set('email', e.target.value)} placeholder="example@gmail.com" /></label>
    </div>
    <label className="block"><span className="text-mute text-sm">লোগো / প্রোফাইল ছবি</span><input type="file" accept="image/*" className="block w-full max-w-full text-sm" onChange={e => upl(e.target, u => set('photo', u))} />{f.photo && <img src={f.photo} alt="" className="h-28 mt-2 object-cover border border-line" />}</label>
    <div><span className="text-mute text-sm block mb-1">আমাদের সম্পর্কে বিস্তারিত</span><HtmlEditor rows={10} val={f.bio || ''} onChange={v => set('bio', v)} placeholder="ক্লাব ও এই নিউজ পোর্টাল সম্পর্কে বিস্তারিত লিখুন…" /></div>
    <div className="flex gap-3"><button className="btn inline-flex items-center gap-1.5"><Fi n="check" />সংরক্ষণ করুন</button><Link className="btn2 inline-flex items-center gap-1.5" to="/about" target="_blank"><Fi n="eye" />পাতা দেখুন</Link></div></form>
}

function AdPositionPreview({ image, pos, onChange, heightClass = 'h-[64px] sm:h-[84px] md:h-[96px]' }: { image: string; pos: number; onChange: (p: number) => void; heightClass?: string }) {
  const drag = useRef<{ y: number; p: number } | null>(null)
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)))
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, p: pos }
  }
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    const dy = e.clientY - drag.current.y
    onChange(clamp(drag.current.p - dy * 0.7))
  }
  const onUp = () => { drag.current = null }
  return <div className="space-y-2">
    <div
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      title="উপর-নিচ টেনে ছবি সেট করুন"
      className={`relative border border-line bg-white overflow-hidden ${heightClass} max-w-[500px] select-none touch-none cursor-ns-resize`}
    >
      <img src={image} alt="বিজ্ঞাপন প্রিভিউ" draggable={false} style={{ objectPosition: `50% ${pos}%` }} className="w-full h-full object-cover pointer-events-none" />
      <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 pointer-events-none">উপর-নিচ টেনে সেট করুন ({pos.toLocaleString('bn-BD')}%)</span>
    </div>
    <div className="flex flex-wrap items-center gap-2 max-w-[500px] text-xs">
      <button type="button" onClick={() => onChange(clamp(pos - 10))} className="px-2 py-1 border border-line bg-white hover:border-red inline-flex items-center gap-0.5" title="আরও উপর"><Fi n="angle-small-up" />উপর</button>
      <input type="range" min={0} max={100} value={pos} onChange={e => onChange(Number(e.target.value))} aria-label="ছবির উপর-নিচ পজিশন" className="flex-1 min-w-[120px] accent-red" />
      <button type="button" onClick={() => onChange(clamp(pos + 10))} className="px-2 py-1 border border-line bg-white hover:border-red inline-flex items-center gap-0.5" title="আরও নিচ"><Fi n="angle-small-down" />নিচ</button>
      <button type="button" onClick={() => onChange(0)} className={'px-2 py-1 border ' + (pos === 0 ? 'border-red text-red bg-white' : 'border-line bg-white')}>শীর্ষ</button>
      <button type="button" onClick={() => onChange(50)} className={'px-2 py-1 border ' + (pos === 50 ? 'border-red text-red bg-white' : 'border-line bg-white')}>মাঝে</button>
      <button type="button" onClick={() => onChange(100)} className={'px-2 py-1 border ' + (pos === 100 ? 'border-red text-red bg-white' : 'border-line bg-white')}>নিচে</button>
    </div>
  </div>
}

type AdItem = { image: string; link: string; pos: number }
function AdListEditor({
  title, desc, emptyText, list, onChange, busy, setBusy, heightClass
}: {
  title: string; desc: string; emptyText: string; list: AdItem[]; onChange: (next: AdItem[]) => void; busy: boolean; setBusy: (b: boolean) => void; heightClass?: string
}) {
  const setAd = (i: number, patch: any) => onChange(list.map((a, j) => j === i ? { ...a, ...patch } : a))
  const moveAd = (i: number, dir: number) => {
    const j = i + dir; if (j < 0 || j >= list.length) return
    const next = [...list];[next[i], next[j]] = [next[j], next[i]]; onChange(next)
  }
  const delAd = (i: number) => onChange(list.filter((_, j) => j !== i))
  const uplOne = async (el: HTMLInputElement, i: number) => {
    const fs = el.files ? [...el.files] : []; el.value = ''; if (!fs.length) return
    setBusy(true)
    try { setAd(i, { image: await up(fs[0], { max: 1000, quality: 0.85 }) }); toast('বিজ্ঞাপনের ছবি আপলোড হয়েছে — নিচে উপর-নিচ সেট করুন') }
    catch (e: any) { toast('আপলোড ব্যর্থ: ' + e.message) }
    finally { setBusy(false) }
  }
  const uplMany = async (el: HTMLInputElement) => {
    const fs = el.files ? [...el.files] : []; el.value = ''; if (!fs.length) return
    setBusy(true)
    try {
      const urls = await Promise.all(fs.map(file => up(file, { max: 1000, quality: 0.85 })))
      onChange([...list, ...urls.map(image => ({ image, link: '', pos: 50 }))])
      toast(`${urls.length.toLocaleString('bn-BD')}টি বিজ্ঞাপন যোগ হয়েছে`)
    } catch (e: any) { toast('আপলোড ব্যর্থ: ' + e.message) }
    finally { setBusy(false) }
  }
  return <div className="border border-line p-4 space-y-4 bg-white">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 className="font-bold text-lg">{title}</h3>
        <p className="text-xs text-mute">{desc}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="btn text-sm inline-flex items-center gap-1.5 cursor-pointer"><Fi n="plus" />{busy ? 'আপলোড হচ্ছে…' : 'একসাথে একাধিক ছবি যোগ'}<input type="file" multiple accept="image/*" disabled={busy} className="hidden" onChange={e => uplMany(e.target)} /></label>
        <button type="button" className="btn2 text-sm inline-flex items-center gap-1.5" onClick={() => onChange([...list, { image: '', link: '', pos: 50 }])}><Fi n="plus" />খালি স্লট</button>
      </div>
    </div>

    {!list.length && <p className="text-sm text-mute py-4 text-center border border-dashed border-line">{emptyText}</p>}

    <div className="space-y-3">
      {list.map((ad, i) => <div key={i} className="border border-line p-3 bg-off/40 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-sm">বিজ্ঞাপন #{(i + 1).toLocaleString('bn-BD')}</span>
          <span className="flex items-center gap-2 text-sm">
            <button type="button" disabled={i === 0} aria-label="উপরে নিন" onClick={() => moveAd(i, -1)} className="p-1 border border-line bg-white disabled:opacity-40"><Fi n="angle-small-up" /></button>
            <button type="button" disabled={i === list.length - 1} aria-label="নিচে নিন" onClick={() => moveAd(i, 1)} className="p-1 border border-line bg-white disabled:opacity-40"><Fi n="angle-small-down" /></button>
            <button type="button" onClick={() => delAd(i)} className="text-red inline-flex items-center gap-1 text-xs"><Fi n="trash" />সরান</button>
          </span>
        </div>
        <input type="file" accept="image/*" disabled={busy} className="block w-full max-w-full text-xs" onChange={e => uplOne(e.target, i)} />
        {ad.image && <AdPositionPreview image={ad.image} pos={ad.pos ?? 50} onChange={pos => setAd(i, { pos })} heightClass={heightClass} />}
        <input className="inp text-sm" type="url" value={ad.link || ''} onChange={e => setAd(i, { link: e.target.value })} placeholder="বিজ্ঞাপনের লিংক (ঐচ্ছিক — https://example.com)" />
      </div>)}
    </div>
  </div>
}

const normAdsInput = (raw: any[], fbImg?: string, fbLink?: string): AdItem[] => {
  const src = Array.isArray(raw) && raw.length ? raw : (fbImg ? [{ image: fbImg, link: fbLink || '', pos: 50 }] : [])
  return src.map((a: any) => ({ image: a.image || '', link: a.link || '', pos: typeof a.pos === 'number' ? a.pos : 50 }))
}

function AdEditor() {
  const [f, setF] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api('/about').then(d => {
      const x = d || {}
      setF({
        ...x,
        logo_mode: x.logo_mode || 'beside',
        ads: normAdsInput(x.ads, x.ad_image, x.ad_link),
        inline_ads: normAdsInput(x.inline_ads),
        auto_inline_ad: Boolean(x.auto_inline_ad)
      })
    }).catch(() => setF({ logo_mode: 'beside', ads: [], inline_ads: [], auto_inline_ad: false }))
  }, [])
  if (!f) return <p>লোড হচ্ছে…</p>
  const set = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }))

  const uplFile = async (el: HTMLInputElement, key: string, opts: { max: number; quality: number }, msg: string) => {
    const fs = el.files ? [...el.files] : []; el.value = ''; if (!fs.length) return
    setBusy(true)
    try { set(key, await up(fs[0], opts)); toast(msg) }
    catch (e: any) { toast('আপলোড ব্যর্থ: ' + e.message) }
    finally { setBusy(false) }
  }
  const cleanList = (arr: AdItem[]) => (arr || []).filter(a => a.image?.trim()).map(a => ({ image: a.image.trim(), link: (a.link || '').trim(), pos: typeof a.pos === 'number' ? a.pos : 50 }))

  const save = async (e: any) => {
    e.preventDefault()
    const cleanAds = cleanList(f.ads)
    const cleanInline = cleanList(f.inline_ads)
    const body = {
      subheading: f.subheading || '',
      logo: f.logo || '',
      logo_mode: f.logo_mode || 'beside',
      favicon: f.favicon || '',
      ads: cleanAds,
      inline_ads: cleanInline,
      auto_inline_ad: Boolean(f.auto_inline_ad)
    }
    try {
      const saved = await api('/admin/about', { method: 'PUT', body })
      clearPubCache()
      const siteVal = {
        subheading: saved.subheading || '',
        logo: saved.logo || '',
        logo_mode: saved.logo_mode || 'beside',
        favicon: saved.favicon || '',
        ad_image: saved.ad_image || '',
        ad_link: saved.ad_link || '',
        ads: saved.ads || cleanAds,
        inline_ads: saved.inline_ads || cleanInline,
        auto_inline_ad: Boolean(saved.auto_inline_ad)
      }
      primeCache('/site', siteVal)
      try { localStorage.setItem('tt_site', JSON.stringify(siteVal)) } catch { }
      window.dispatchEvent(new Event('site-updated'))
      toast('লোগো, ফ্যাভিকন ও বিজ্ঞাপন হালনাগাদ হয়েছে')
    } catch (er: any) { toast('ত্রুটি: ' + er.message) }
  }
  return <form onSubmit={save} className="max-w-3xl space-y-6">
    <div>
      <h2 className="text-2xl font-bold">লোগো, ফ্যাভিকন, উপ-শিরোনাম ও বিজ্ঞাপন</h2>
      <p className="text-sm text-mute">সাইটের লোগো, ব্রাউজার ট্যাব আইকন (ফ্যাভিকন), হেডার বিজ্ঞাপন এবং লেখার মাঝের বিজ্ঞাপন এখান থেকে নিয়ন্ত্রণ করুন।</p>
    </div>

    <div className="grid md:grid-cols-2 gap-4">
      <div className="border border-line p-4 space-y-3 bg-white">
        <h3 className="font-bold text-lg">সাইটের লোগো</h3>
        <input type="file" accept="image/*" disabled={busy} className="block w-full max-w-full text-sm" onChange={e => uplFile(e.target, 'logo', { max: 600, quality: 0.9 }, 'লোগো আপলোড হয়েছে')} />
        {f.logo && <div className="space-y-3 pt-1">
          <div className="inline-block border border-line bg-off p-3"><img src={f.logo} alt="লোগো প্রিভিউ" className="h-16 w-auto object-contain" /></div>
          <div className="flex flex-col gap-1.5 text-sm">
            <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="radio" name="logo_mode" checked={f.logo_mode !== 'replace'} onChange={() => set('logo_mode', 'beside')} />শিরোনামের পাশে দেখাবে</label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="radio" name="logo_mode" checked={f.logo_mode === 'replace'} onChange={() => set('logo_mode', 'replace')} />শুধু লোগো দেখাবে (শিরোনামের বদলে)</label>
          </div>
          <button type="button" className="text-red text-sm inline-flex items-center gap-1" onClick={() => set('logo', '')}><Fi n="trash" />লোগো সরান</button>
        </div>}
      </div>

      <div className="border border-line p-4 space-y-3 bg-white">
        <h3 className="font-bold text-lg">ফ্যাভিকন (ট্যাব আইকন)</h3>
        <p className="text-xs text-mute">বর্গাকার PNG/WebP বা ICO (যেমন ৬৪×৬৪ বা ১২৮×১২৮)। না দিলে লোগোই ফ্যাভিকন হিসেবে ব্যবহৃত হবে।</p>
        <input type="file" accept="image/*,.ico" disabled={busy} className="block w-full max-w-full text-sm" onChange={e => uplFile(e.target, 'favicon', { max: 256, quality: 0.92 }, 'ফ্যাভিকন আপলোড হয়েছে')} />
        {f.favicon && <div className="space-y-2 pt-1">
          <div className="inline-flex items-center gap-2 border border-line bg-off px-3 py-1.5 rounded-t text-xs">
            <img src={f.favicon} alt="ফ্যাভিকন প্রিভিউ" className="h-5 w-5 object-contain" />
            <span>{SITE_NAME}</span>
          </div>
          <div><button type="button" className="text-red text-sm inline-flex items-center gap-1" onClick={() => set('favicon', '')}><Fi n="trash" />ফ্যাভিকন সরান</button></div>
        </div>}
      </div>
    </div>

    <label className="block"><span className="text-mute text-sm">সাইটের উপ-শিরোনাম (বাম পাশে দেখাবে)</span><input className="inp" value={f.subheading || ''} onChange={e => set('subheading', e.target.value)} placeholder={SITE_TAGLINE} /></label>

    <AdListEditor
      title="হেডার বিজ্ঞাপন স্লাইডার (৩-৪টি বা তার বেশি — Fade In-Out)"
      desc="প্রস্তাবিত মাপ ~৫০০×৯৬। ছবি আপলোডের পর প্রিভিউ বক্সে টেনে বা স্লাইডার দিয়ে উপর-নিচ অবস্থান ঠিক করুন।"
      emptyText="এখনো কোনো হেডার বিজ্ঞাপন যোগ করা হয়নি। উপরের বাটন থেকে ৩-৪টি বা তার বেশি ছবি যোগ করুন।"
      list={f.ads || []}
      onChange={v => set('ads', v)}
      busy={busy}
      setBusy={setBusy}
    />

    <div className="space-y-3">
      <label className="flex items-center gap-2 border border-line bg-white p-3 cursor-pointer text-sm">
        <input type="checkbox" checked={Boolean(f.auto_inline_ad)} onChange={e => set('auto_inline_ad', e.target.checked)} />
        <span><strong>সব লেখার মাঝখানে স্বয়ংক্রিয়ভাবে বিজ্ঞাপন দেখাবে</strong> (ম্যানুয়ালি বসাতে চাইলে লেখার এডিটরে “বিজ্ঞাপন বসান” বাটন চাপুন)</span>
      </label>

      <AdListEditor
        title="লেখার মাঝখানের বিজ্ঞাপন (In-Article Ads — ঐচ্ছিক)"
        desc="সংবাদ, ব্যক্তিত্ব বা গ্যালারির লেখার মাঝে [[AD]] বসালে বা স্বয়ংক্রিয় মোড চালু থাকলে এগুলো Fade In-Out হয়ে দেখাবে। খালি রাখলে হেডারের বিজ্ঞাপনগুলোই ব্যবহার হবে।"
        emptyText="আলাদা লেখার মাঝখানের বিজ্ঞাপন যোগ করা হয়নি (হেডারের বিজ্ঞাপনগুলোই লেখার মাঝখানে দেখাবে)।"
        list={f.inline_ads || []}
        onChange={v => set('inline_ads', v)}
        busy={busy}
        setBusy={setBusy}
        heightClass="h-[78px] sm:h-[104px] md:h-[120px]"
      />
    </div>

    <div className="flex gap-3"><button disabled={busy} className="btn inline-flex items-center gap-1.5 disabled:opacity-60"><Fi n="check" />সংরক্ষণ করুন</button><Link className="btn2 inline-flex items-center gap-1.5" to="/" target="_blank"><Fi n="globe" />সাইট দেখুন</Link></div>
  </form>
}

const TAB_CFG: Record<string, { res: string; title: string; slugs?: string[]; defSlug?: string; rel?: string; tip?: string }> = {
  writings: {
    res: 'journal_entries',
    title: 'শিক্ষার্থীদের লেখালেখি ও কবিতা',
    slugs: ['student-writing', 'poetry', 'literature', 'opinion'],
    defSlug: 'student-writing',
    tip: 'কবিতা, গল্প, সাহিত্য বা শিক্ষার্থীদের লেখা যোগ করতে “বিভাগ” থেকে কবিতা / শিক্ষার্থীদের লেখালেখি / গল্প ও সাহিত্য নির্বাচন করুন এবং লেখক/শিক্ষার্থীর নাম লিখুন। কবিতার লাইন ভেঙে লিখলে একইভাবে সুন্দরভাবে দেখাবে।'
  },
  talents: {
    res: 'journal_entries',
    title: 'ট্যালেন্ট ও দক্ষতা পোস্ট',
    slugs: ['talent-skills'],
    defSlug: 'talent-skills',
    tip: 'শিক্ষার্থীদের প্রজেক্ট, পুরস্কার, প্রতিভা ও দক্ষতার গল্প এখানে পোস্ট করুন। এছাড়াও “সদস্য ও ব্যক্তিত্ব” বা “অ্যালামনাই” প্রোফাইলে সরাসরি দক্ষতা/ট্যালেন্ট ট্যাগ যোগ করা যায়।'
  },
  alumni: {
    res: 'people',
    title: 'অ্যালামনাই প্রোফাইল',
    rel: 'অ্যালামনাই',
    tip: 'প্রাক্তন শিক্ষার্থীদের প্রোফাইল (ব্যাচ, বিভাগ, বর্তমান অবস্থান, দক্ষতা ও বিবরণ) এখান থেকে যোগ করুন। অ্যালামনাই বিষয়ক কোনো আলাদা গল্প/সংবাদ পোস্ট করতে চাইলে “সংবাদ ও পোস্ট” থেকে বিভাগ “অ্যালামনাই” নির্বাচন করুন।'
  }
}

function Manager({ t }: { t: string }) {
  const cfg = TAB_CFG[t]
  const res = cfg ? cfg.res : t
  const c = C[res]; const [rows, setRows] = useState<any[] | null>(null); const [f, setF] = useState<any>(null); const [enOpen, setEnOpen] = useState(false)
  const people = useQ(() => api('/admin/people'), []); const cats = useQ(() => api('/categories'), [])
  const load = () => api('/admin/' + res).then((r: any) => setRows(r || [])).catch((e: any) => { setRows([]); toast('ত্রুটি: ' + e.message) })
  useEffect(() => { load() }, [])
  const set = (k: string, v: any) => setF((x: any) => ({ ...x, [k]: v }))
  const catById = Object.fromEntries((cats || []).map((x: any) => [x.id, x]))
  const catIdBySlug = (slug?: string) => (cats || []).find((x: any) => x.slug === slug)?.id || ''
  const edit = async (r: any) => {
    try {
      let x: any = { ...r, _p: [], _g: [] }
      if (r.id) x = await api(`/admin/${res}/${r.id}`)
      else {
        if (cfg?.defSlug && !x.category_id) x.category_id = catIdBySlug(cfg.defSlug)
        if (cfg?.rel && !x.relationship) x.relationship = cfg.rel
      }
      setF(x)
    } catch (e: any) { toast('ত্রুটি: ' + e.message) }
  }
  const upl = async (el: HTMLInputElement, fn: (u: string[]) => void) => { const files = el.files ? [...el.files] : []; el.value = ''; if (!files.length) return; try { fn(await Promise.all(files.map(file => up(file)))); toast('ছবি আপলোড হয়েছে') } catch (e: any) { toast('আপলোড ব্যর্থ: ' + e.message) } }
  const save = async (e: any) => {
    e.preventDefault(); const { _p, _g, categories, views, unique_readers, ...row } = f
    c.f.forEach((d: any) => {
      if ((d.t === 'date' || d.k === 'category_id' || d.k === 'person_id') && !row[d.k]) row[d.k] = null
      if (d.t === 'number') row[d.k] = row[d.k] === '' || row[d.k] === undefined ? 10 : Number(row[d.k])
      if (d.t === 'tags') {
        const raw = row[d.k]
        row[d.k] = (Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : []).map((s: any) => String(s || '').trim()).filter(Boolean)
      }
    })
    if (res === 'journal_entries' && row.status === 'published' && !row.published_at) row.published_at = new Date().toISOString()
    if (res !== 'committee' && !row.slug) row.slug = slugify(row[c.title]); row.updated_at = new Date().toISOString()
    try { await api(`/admin/${res}` + (f.id ? '/' + f.id : ''), { method: f.id ? 'PUT' : 'POST', body: { ...row, _p, _g } }) } catch (er: any) { return toast('ত্রুটি: ' + er.message) }
    toast('সংরক্ষণ করা হয়েছে'); setF(null); load()
  }
  const del = async (r: any) => { if (!confirm(`“${r[c.title]}” মুছে ফেলবেন? এটি আর ফেরানো যাবে না।`)) return; try { await api(`/admin/${res}/${r.id}`, { method: 'DELETE' }) } catch (e: any) { return toast('ত্রুটি: ' + e.message) }; toast('মুছে ফেলা হয়েছে'); load() }
  if (f) {
    const opts = (d: any) => d.k === 'category_id' ? (cats || []).map((x: any) => [x.id, x.name]) : d.k === 'person_id' ? (people || []).map((x: any) => [x.id, x.name]) : d.o
    return <form onSubmit={save} className="max-w-3xl space-y-4 pb-20 sm:pb-6"><h2 className="text-xl sm:text-2xl font-bold">{f.id ? 'সম্পাদনা' : 'নতুন'} — {cfg?.title || c.l}</h2>
      {cfg?.tip && <p className="text-xs sm:text-sm bg-off border-l-4 border-red px-3 py-2 text-ink">{cfg.tip}</p>}
      {res === 'people' && !cfg?.tip && <p className="text-xs sm:text-sm bg-off border-l-4 border-red px-3 py-2 text-ink">টিপস: এখানে ব্যাকগ্রাউন্ড-মুক্ত PNG বা পরিষ্কার ছবি আপলোড করে লিখলে “সদস্য ও ব্যক্তিত্ব” পাতায় সাদা ব্যাকগ্রাউন্ডে পত্রিকার ফিচার ডিজাইনে সাজানো হবে এবং সেখান থেকে JPG ও PDF হিসেবে ডাউনলোড করা যাবে।</p>}
      {c.f.map((d: any) => <div key={d.k}><span className="text-mute text-xs sm:text-sm block mb-1">{d.l}</span>
        {d.t === 'text' ? <input className="inp text-base" required={d.k === c.title || d.req} value={f[d.k] || ''} onChange={e => set(d.k, e.target.value)} />
          : d.t === 'number' ? <input type="number" className="inp text-base" value={f[d.k] ?? 10} onChange={e => set(d.k, e.target.value)} />
          : d.t === 'tags' ? <input className="inp text-base" value={Array.isArray(f[d.k]) ? f[d.k].join(', ') : (f[d.k] || '')} onChange={e => set(d.k, e.target.value)} placeholder="কমা (,) দিয়ে আলাদা করে লিখুন…" />
          : d.t === 'area' ? <textarea className="inp text-base leading-relaxed" rows={3} value={f[d.k] || ''} onChange={e => set(d.k, e.target.value)} />
            : d.t === 'html' ? <HtmlEditor val={f[d.k] || ''} onChange={v => set(d.k, v)} rows={10} />
              : d.t === 'date' ? <input type="date" className="inp text-base" value={(f[d.k] || '').slice(0, 10)} onChange={e => set(d.k, e.target.value)} />
                : d.t === 'img' ? <span className="block"><input type="file" className="w-full max-w-full text-sm" accept={d.accept || 'image/*'} onChange={e => upl(e.target, u => set(d.k, u[0]))} />{f[d.k] && <span className="inline-block mt-2 p-2 bg-white border border-line"><img src={f[d.k]} alt="" className="h-28 object-contain" /></span>}</span>
                  : <select className="inp text-base" value={f[d.k] || ''} onChange={e => set(d.k, e.target.value)}><option value="">— নির্বাচন করুন —</option>{opts(d)?.map(([v, l]: any) => <option key={v} value={v}>{l}</option>)}</select>}</div>)}
      {res === 'journal_entries' && (
        <div className="border border-line bg-off/40 p-3 space-y-3">
          <button type="button" onClick={() => setEnOpen(!enOpen)} className="w-full flex items-center justify-between text-left text-sm font-bold text-[#0D5D20]">
            <span>ইংরেজি সংস্করণ (ঐচ্ছিক — English Version)</span>
            <Fi n={enOpen ? 'angle-small-up' : 'angle-small-down'} />
          </button>
          {enOpen && (
            <div className="space-y-3 pt-2 border-t border-line">
              <div><span className="text-mute text-xs sm:text-sm block mb-1">English Headline (title_en)</span><input className="inp text-base" value={f.title_en || ''} onChange={e => set('title_en', e.target.value)} placeholder="Optional English headline…" /></div>
              <div><span className="text-mute text-xs sm:text-sm block mb-1">English Excerpt / Quote (excerpt_en)</span><textarea className="inp text-base leading-relaxed" rows={2} value={f.excerpt_en || ''} onChange={e => set('excerpt_en', e.target.value)} placeholder="Optional English summary…" /></div>
              <div><span className="text-mute text-xs sm:text-sm block mb-1">English Content (content_en)</span><HtmlEditor val={f.content_en || ''} onChange={v => set('content_en', v)} rows={8} placeholder="Optional English article content…" /></div>
            </div>
          )}
        </div>
      )}
      {c.gal && <div><span className="text-mute text-sm">গ্যালারির ছবি (একাধিক)</span><input type="file" multiple accept="image/*" className="block w-full max-w-full text-sm" onChange={e => upl(e.target, u => set('_g', [...f._g, ...u]))} />
        <div className="flex flex-wrap gap-2 mt-2">{f._g.map((u: string, i: number) => <span key={u + i} className="relative"><img src={u} alt="" className="h-20" /><button type="button" aria-label="সরান" className="absolute top-0 right-0 bg-red text-white p-1" onClick={() => set('_g', f._g.filter((_: string, j: number) => j !== i))}><Fi n="cross-small" /></button></span>)}</div></div>}
      {c.link && <fieldset><legend className="text-mute text-sm">সম্পর্কিত সদস্য / ব্যক্তিত্ব</legend><div className="flex flex-wrap gap-3">{people?.map((p: any) => <label key={p.id}><input type="checkbox" checked={f._p.includes(p.id)} onChange={e => set('_p', e.target.checked ? [...f._p, p.id] : f._p.filter((x: string) => x !== p.id))} /> {p.name}</label>)}</div></fieldset>}
      <div className="sticky bottom-0 z-20 bg-white/95 backdrop-blur-sm py-3 border-t border-line flex flex-wrap gap-2.5"><button className="btn flex-1 sm:flex-initial py-2.5 inline-flex items-center justify-center gap-1.5 font-bold"><Fi n="check" />সংরক্ষণ করুন</button><button type="button" className="btn2 flex-1 sm:flex-initial py-2.5" onClick={() => setF(null)}>বাতিল</button></div></form>
  }
  const filteredRows = (rows || []).filter(r => {
    if (cfg?.slugs) return cfg.slugs.includes(catById[r.category_id]?.slug)
    if (cfg?.rel) return r.relationship === cfg.rel
    return true
  })
  return <div><div className="flex flex-wrap justify-between items-center gap-2 mb-3"><h2 className="text-2xl font-bold">{cfg?.title || c.l}</h2><button className="btn inline-flex items-center gap-1.5" onClick={() => edit({ ...c.blank })}><Fi n="plus" />নতুন যোগ করুন</button></div>
    {cfg?.tip && <p className="text-xs sm:text-sm text-mute mb-4">{cfg.tip}</p>}
    {rows === null ? <p>লোড হচ্ছে…</p> : !filteredRows.length ? <p className="text-mute py-8">এখনো কিছু যোগ করা হয়নি।</p> : filteredRows.map(r => <div key={r.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-line py-2.5"><span>{res === 'committee' ? <span className="text-xs font-bold text-red mr-2">#{(r.order ?? 10).toLocaleString('bn-BD')}</span> : null}{r[c.title]} <span className="text-sm text-mute">({r.designation ? `${r.designation} • ` : ''}{r.committee_name ? `${r.committee_name} • ` : ''}{catById[r.category_id]?.name ? `${catById[r.category_id].name} • ` : ''}{r.relationship ? `${r.relationship} • ` : ''}{r.visibility === 'public' ? 'সর্বজনীন' : 'ব্যক্তিগত'}{r.status ? ` • ${r.status === 'published' ? 'প্রকাশিত' : 'খসড়া'}` : ''})</span>{res === 'journal_entries' && <span className="ml-2 inline-flex items-center gap-1 text-xs font-bold text-[#0D5D20] bg-[#f0fdf4] border border-[#0D5D20]/30 px-2 py-0.5"><Fi n="users" />{(r.unique_readers ?? 0).toLocaleString('bn-BD')} জন ({(r.views ?? 0).toLocaleString('bn-BD')} বার)</span>}</span>
      <span className="flex flex-wrap gap-3 shrink-0">{r.visibility === 'public' && (res === 'committee' ? <Link className="text-[#1668b2] inline-flex items-center gap-1" to="/committee" target="_blank"><Fi n="eye" />দেখুন</Link> : ({ journal_entries: '/news/', people: '/people/', memories: '/gallery/' }[res]) && <Link className="text-[#1668b2] inline-flex items-center gap-1" to={({ journal_entries: '/news/', people: '/people/', memories: '/gallery/' }[res]) + encodeURIComponent(r.slug)} target="_blank"><Fi n="eye" />দেখুন</Link>)}<button className="inline-flex items-center gap-1" onClick={() => edit(r)}><Fi n="pencil" />সম্পাদনা</button><button className="text-red inline-flex items-center gap-1" onClick={() => del(r)}><Fi n="trash" />মুছুন</button></span></div>)}</div>
}
