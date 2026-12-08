import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Fi, useSEO } from './lib'
import { SITE_NAMES, ensureTextsTranslated, txStr, useLang } from './i18n'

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
  const { lang, tx } = useLang()
  const { id } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const activeId = (id || sp.get('id') || '').trim()
  useSEO({
    title: activeId ? `${tx('সনদ যাচাই', 'Verify Certificate')}: ${activeId}` : tx('সনদ যাচাই', 'Verify Certificate'),
    description: tx('কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের সনদপত্র ও সার্টিফিকেট অনলাইন যাচাই পোর্টাল।', 'Online certificate verification portal for Cumilla Polytechnic Institute High-Tech Club.'),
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
        if (!res.ok) throw new Error(data.error || tx('সনদ যাচাই করা যায়নি', 'Unable to verify certificate'))
        return data as VerifiedCert
      })
      .then(data => { if (ok) { setCert(data); setLoading(false) } })
      .catch(err => { if (ok) { setError(err?.message || tx('এই সনদ নং পাওয়া যায়নি', 'Certificate ID not found')); setLoading(false) } })
    return () => { ok = false }
  }, [activeId])

  useEffect(() => {
    if (lang !== 'en' || !cert) return
    ensureTextsTranslated([
      cert.recipient_name, cert.date_text, cert.course_title, cert.description,
      cert.signer1_name, cert.signer1_role, cert.signer2_name, cert.signer2_role,
    ])
  }, [lang, cert])

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = input.trim()
    if (!clean) return
    nav('/verify/' + encodeURIComponent(clean))
  }

  return (
    <div className="py-8 max-w-3xl mx-auto">
      <div className="border-b-2 border-ink pb-3 mb-6">
        <span className="inline-block bg-red text-white text-xs font-bold px-2.5 py-1 mb-2">{tx('অফিশিয়াল যাচাই', 'Official Verification')}</span>
        <h2 className="text-2xl sm:text-3xl font-bold !leading-[1.55]">{tx('সার্টিফিকেট / সনদ যাচাই', 'Certificate Verification')}</h2>
        <p className="text-sm sm:text-base text-mute mt-1">{tx('সনদের আইডি / স্মারক নং লিখে অথবা QR কোড স্ক্যান করে আসল সনদপত্র যাচাই করুন।', 'Enter the certificate ID or scan its QR code to verify authenticity.')}</p>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-2.5 mb-8">
        <input
          className="inp flex-1"
          placeholder={tx('সনদ আইডি লিখুন (যেমন: CPITHC-2026-001)…', 'Enter certificate ID (e.g. CPITHC-2026-001)…')}
          aria-label={tx('সনদ আইডি', 'Certificate ID')}
          value={input}
          onChange={e => setInput(e.target.value)}
        />
        <button className="btn inline-flex items-center justify-center gap-1.5 shrink-0">
          <Fi n="search" />{tx('যাচাই করুন', 'Verify')}
        </button>
      </form>

      {loading && (
        <div className="border border-line bg-off p-8 text-center text-mute">{tx('তথ্য যাচাই করা হচ্ছে…', 'Verifying certificate…')}</div>
      )}

      {!loading && error && (
        <div className="border-2 border-[#b91c1c] bg-[#fef2f2] p-6 text-center space-y-2">
          <div className="inline-flex items-center gap-2 text-[#b91c1c] font-bold text-lg">
            <Fi n="cross-small" />{tx('সনদপত্র পাওয়া যায়নি', 'Certificate Not Found')}
          </div>
          <p className="text-sm text-[#7f1d1d]">{txStr(error, lang)}</p>
          <p className="text-xs text-mute">{tx('অনুসন্ধানকৃত আইডি:', 'Queried ID:')} <code className="bg-white px-1.5 py-0.5 border border-line">{activeId}</code></p>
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
                  {cert.status === 'valid' ? tx('বৈধ ও যাচাইকৃত সনদপত্র', 'Valid & Verified Certificate') : tx('এই সনদপত্রটি বাতিল করা হয়েছে', 'This Certificate Has Been Revoked')}
                </p>
                <p className="text-xs text-mute">{SITE_NAMES[lang]}</p>
              </div>
            </div>
            <span className="text-xs font-bold bg-white border border-line px-3 py-1.5">
              ID: {cert.cert_id}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-mute">{tx('প্রাপকের নাম', 'Recipient Name')}</p>
              <p className="text-xl font-bold text-ink mt-0.5">{txStr(cert.recipient_name, lang)}</p>
            </div>
            {cert.date_text && (
              <div>
                <p className="text-xs text-mute">{tx('প্রদানের তারিখ', 'Issue Date')}</p>
                <p className="font-bold text-ink mt-0.5">{txStr(cert.date_text, lang)}</p>
              </div>
            )}
            {cert.course_title && (
              <div className="sm:col-span-2">
                <p className="text-xs text-mute">{tx('প্রোগ্রাম / অর্জন', 'Program / Achievement')}</p>
                <p className="font-bold text-base text-[#0D5D20] mt-0.5">{txStr(cert.course_title, lang)}</p>
              </div>
            )}
            {cert.description && (
              <div className="sm:col-span-2">
                <p className="text-xs text-mute">{tx('বিবরণ', 'Description')}</p>
                <p className="text-ink mt-0.5 leading-relaxed">{txStr(cert.description, lang)}</p>
              </div>
            )}
            {(cert.signer1_name || cert.signer2_name) && (
              <div className="sm:col-span-2 pt-2 border-t border-line flex flex-wrap gap-6">
                {cert.signer1_name && (
                  <div>
                    <p className="font-bold text-ink">{txStr(cert.signer1_name, lang)}</p>
                    {cert.signer1_role && <p className="text-xs text-mute">{txStr(cert.signer1_role, lang)}</p>}
                  </div>
                )}
                {cert.signer2_name && (
                  <div>
                    <p className="font-bold text-ink">{txStr(cert.signer2_name, lang)}</p>
                    {cert.signer2_role && <p className="text-xs text-mute">{txStr(cert.signer2_role, lang)}</p>}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-8 text-center">
        <Link to="/" className="text-sm text-red hover:underline inline-flex items-center gap-1">
          <Fi n="home" />{tx('মূল পোর্টালে ফিরে যান', 'Back to Portal Home')}
        </Link>
      </div>
    </div>
  )
}
