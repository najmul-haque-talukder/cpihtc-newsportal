import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Fi, useSEO } from './lib'

type VerifiedCert = {
  id: string
  cert_id: string
  recipient_name: string
  course_title: string
  description: string
  date_text: string
  signer1_name: string
  signer1_role: string
  signer2_name: string
  signer2_role: string
  status: 'valid' | 'revoked'
}

export function VerifyCertificate() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const activeId = (id || sp.get('id') || '').trim()
  useSEO({
    title: activeId ? `সনদ যাচাই: ${activeId}` : 'সনদ যাচাই',
    description: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের সনদপত্র ও সার্টিফিকেট অনলাইন যাচাই পোর্টাল।',
    noindex: Boolean(activeId),
    path: activeId ? `/verify/${encodeURIComponent(activeId)}` : '/verify',
  })

  const [input, setInput] = useState(activeId)
  const [loading, setLoading] = useState(false)
  const [cert, setCert] = useState<VerifiedCert | null>(null)
  const [error, setError] = useState('')

  useEffect(() => { setInput(activeId) }, [activeId])

  useEffect(() => {
    if (!activeId) {
      setCert(null)
      setError('')
      setLoading(false)
      return
    }
    let ok = true
    setLoading(true)
    setError('')
    setCert(null)
    fetch('/api/certificates/verify/' + encodeURIComponent(activeId), { cache: 'no-store' })
      .then(async res => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'সনদ যাচাই করা যায়নি')
        return data as VerifiedCert
      })
      .then(data => { if (ok) { setCert(data); setLoading(false) } })
      .catch(err => { if (ok) { setError(err?.message || 'এই সনদ নং পাওয়া যায়নি'); setLoading(false) } })
    return () => { ok = false }
  }, [activeId])

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = input.trim()
    if (!clean) return
    nav('/verify/' + encodeURIComponent(clean))
  }

  return (
    <div className="py-8 max-w-3xl mx-auto">
      <div className="border-b-2 border-ink pb-3 mb-6">
        <span className="inline-block bg-red text-white text-xs font-bold px-2.5 py-1 mb-2">অফিশিয়াল যাচাই</span>
        <h2 className="text-2xl sm:text-3xl font-bold">সার্টিফিকেট / সনদ যাচাই</h2>
        <p className="text-sm sm:text-base text-mute mt-1">সনদের আইডি / স্মারক নং লিখে অথবা QR কোড স্ক্যান করে আসল সনদপত্র যাচাই করুন।</p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-2.5 mb-8">
        <input
          className="inp flex-1"
          placeholder="সনদ আইডি লিখুন (যেমন: CPITHC-2026-001)…"
          aria-label="সনদ আইডি"
          value={input}
          onChange={e => setInput(e.target.value)}
        />
        <button className="btn inline-flex items-center justify-center gap-1.5 shrink-0">
          <Fi n="search" />যাচাই করুন
        </button>
      </form>

      {loading && (
        <div className="border border-line bg-off p-8 text-center text-mute">তথ্য যাচাই করা হচ্ছে…</div>
      )}

      {!loading && error && (
        <div className="border-2 border-[#b91c1c] bg-[#fef2f2] p-6 text-center space-y-2">
          <div className="inline-flex items-center gap-2 text-[#b91c1c] font-bold text-lg">
            <Fi n="cross-small" />সনদপত্র পাওয়া যায়নি
          </div>
          <p className="text-sm text-[#7f1d1d]">{error}</p>
          <p className="text-xs text-mute">অনুসন্ধানকৃত আইডি: <code className="bg-white px-1.5 py-0.5 border border-line">{activeId}</code></p>
        </div>
      )}

      {!loading && cert && (
        <div className={`border-2 p-5 sm:p-7 space-y-5 ${cert.status === 'valid' ? 'border-[#0D5D20] bg-[#f0fdf4]/70' : 'border-[#b91c1c] bg-[#fef2f2]'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-2.5">
              <span className={`w-9 h-9 rounded-full grid place-items-center text-white ${cert.status === 'valid' ? 'bg-[#0D5D20]' : 'bg-[#b91c1c]'}`}>
                <Fi n={cert.status === 'valid' ? 'check' : 'cross-small'} />
              </span>
              <div>
                <p className={`text-lg font-bold ${cert.status === 'valid' ? 'text-[#0D5D20]' : 'text-[#b91c1c]'}`}>
                  {cert.status === 'valid' ? 'বৈধ ও যাচাইকৃত সনদপত্র' : 'এই সনদপত্রটি বাতিল করা হয়েছে'}
                </p>
                <p className="text-xs text-mute">কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব</p>
              </div>
            </div>
            <span className="text-xs font-bold bg-white border border-line px-3 py-1.5">
              ID: {cert.cert_id}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-mute">প্রাপকের নাম</p>
              <p className="text-xl font-bold text-ink mt-0.5">{cert.recipient_name}</p>
            </div>
            {cert.date_text && (
              <div>
                <p className="text-xs text-mute">প্রদানের তারিখ</p>
                <p className="font-bold text-ink mt-0.5">{cert.date_text}</p>
              </div>
            )}
            {cert.course_title && (
              <div className="sm:col-span-2">
                <p className="text-xs text-mute">প্রোগ্রাম / অর্জন</p>
                <p className="font-bold text-base text-[#0D5D20] mt-0.5">{cert.course_title}</p>
              </div>
            )}
            {cert.description && (
              <div className="sm:col-span-2">
                <p className="text-xs text-mute">বিবরণ</p>
                <p className="text-ink mt-0.5 leading-relaxed">{cert.description}</p>
              </div>
            )}
            {(cert.signer1_name || cert.signer2_name) && (
              <div className="sm:col-span-2 pt-2 border-t border-line flex flex-wrap gap-6">
                {cert.signer1_name && (
                  <div>
                    <p className="font-bold text-ink">{cert.signer1_name}</p>
                    {cert.signer1_role && <p className="text-xs text-mute">{cert.signer1_role}</p>}
                  </div>
                )}
                {cert.signer2_name && (
                  <div>
                    <p className="font-bold text-ink">{cert.signer2_name}</p>
                    {cert.signer2_role && <p className="text-xs text-mute">{cert.signer2_role}</p>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-8 text-center">
        <Link to="/" className="text-sm text-red hover:underline inline-flex items-center gap-1">
          <Fi n="home" />মূল পোর্টালে ফিরে যান
        </Link>
      </div>
    </div>
  )
}
