import fs from 'fs'
import path from 'path'
import { Journal, Person, Memory, About, Committee } from './models.js'

const SITE_NAME = 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব'
const DEFAULT_DESC = 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব — ক্যাম্পাস, প্রযুক্তি, দক্ষতা ও সাম্প্রতিক সংবাদের ডিজিটাল পোর্টাল'
const PJ = { visibility: 'public', status: 'published' }
const PV = { visibility: 'public' }

const STATIC_PAGES = {
  '/news': {
    title: 'সাম্প্রতিক সংবাদ',
    desc: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের সাম্প্রতিক ক্যাম্পাস, প্রযুক্তি ও শিক্ষা বিষয়ক সংবাদ।',
  },
  '/writings': {
    title: 'শিক্ষার্থীদের লেখালেখি ও কবিতা',
    desc: 'শিক্ষার্থীদের কবিতা, গল্প, সাহিত্য, মতামত ও সৃজনশীল লেখা।',
  },
  '/talent': {
    title: 'ট্যালেন্ট ও দক্ষতা',
    desc: 'শিক্ষার্থীদের কারিগরি দক্ষতা, উদ্ভাবন, প্রজেক্ট, পুরস্কার ও সৃজনশীল প্রতিভার প্রদর্শনী।',
  },
  '/alumni': {
    title: 'অ্যালামনাই',
    desc: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট ও হাই-টেক ক্লাবের প্রাক্তন শিক্ষার্থীদের পরিচিতি, অর্জন ও গল্প।',
  },
  '/people': {
    title: 'সদস্য ও ব্যক্তিত্ব',
    desc: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের সদস্য, শিক্ষক ও বিশিষ্ট ব্যক্তিবর্গ।',
  },
  '/gallery': {
    title: 'ছবির গ্যালারি',
    desc: 'ক্যাম্পাসের অনুষ্ঠান, সেমিনার, সাংস্কৃতিক আয়োজন ও বিশেষ মুহূর্তের ছবির গ্যালারি।',
  },
  '/committee': {
    title: 'কমিটি ও নেতৃত্ব',
    desc: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের কার্যনির্বাহী কমিটি, উপদেষ্টা পরিষদ ও পূর্ববর্তী নেতৃত্ব।',
  },
  '/about': {
    title: 'আমাদের সম্পর্কে',
    desc: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের ক্যাম্পাস সংবাদ ও প্রযুক্তি প্ল্যাটফর্ম সম্পর্কে বিস্তারিত।',
  },
  '/verify': {
    title: 'সনদ যাচাই',
    desc: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের ডিজিটাল সনদপত্র ও সার্টিফিকেট অনলাইনে যাচাই করুন।',
  },
}

let cachedHtml = { mtime: 0, html: '' }

function readTemplateHtml(rootDir) {
  const candidates = [
    path.join(rootDir, 'dist', 'index.html'),
    path.join(rootDir, 'api', '_template.html'),
    path.join(rootDir, 'index.html'),
  ]
  const file = candidates.find(f => fs.existsSync(f))
  if (!file) throw new Error('HTML template not found')
  const stat = fs.statSync(file)
  if (!cachedHtml.html || cachedHtml.mtime !== stat.mtimeMs) {
    cachedHtml = { mtime: stat.mtimeMs, html: fs.readFileSync(file, 'utf8') }
  }
  return cachedHtml.html
}

function getBaseUrl(req) {
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim()
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'cpihtc-newsportal.vercel.app').split(',')[0].trim()
  return `${proto}://${host}`
}

function safeDecode(s = '') {
  try { return decodeURIComponent(s) } catch { return s }
}

function escHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function escAttr(s = '') {
  return escHtml(s).replace(/'/g, '&#39;')
}

function stripTags(s = '') {
  return String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function truncateDesc(s = '', max = 160) {
  const clean = stripTags(s)
  return clean ? clean.slice(0, max) : DEFAULT_DESC
}

function absUrl(base, url) {
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) return url
  if (url.startsWith('data:')) return ''
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`
}

function safeJsonLd(obj) {
  if (!obj) return ''
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`
}

function navLinksHtml() {
  const items = [
    ['/', 'প্রচ্ছদ'],
    ['/news', 'সাম্প্রতিক সংবাদ'],
    ['/writings', 'লেখালেখি ও কবিতা'],
    ['/talent', 'ট্যালেন্ট ও দক্ষতা'],
    ['/alumni', 'অ্যালামনাই'],
    ['/people', 'সদস্য ও ব্যক্তিত্ব'],
    ['/gallery', 'ছবির গ্যালারি'],
    ['/about', 'আমাদের সম্পর্কে'],
    ['/committee', 'কমিটি'],
  ]
  return `<header><p>${escHtml(SITE_NAME)}</p><nav>${items.map(([u, l]) => `<a href="${u}">${escHtml(l)}</a>`).join(' ')}</nav></header>`
}

function renderListLinks(items, prefix, titleKey = 'title', descKey = 'excerpt') {
  if (!items?.length) return ''
  return `<ul>${items.map(it => {
    const t = it[titleKey] || it.name || ''
    const d = truncateDesc(it[descKey] || it.introduction || '', 140)
    return `<li><a href="${prefix}/${encodeURIComponent(it.slug)}">${escHtml(t)}</a>${d ? `<p>${escHtml(d)}</p>` : ''}</li>`
  }).join('')}</ul>`
}

async function resolvePageMeta(pathname, base) {
  const site = await About.findOne().select('name tagline bio photo logo').lean().catch(() => null)
  const siteName = site?.name || SITE_NAME
  const siteDesc = truncateDesc(site?.tagline || DEFAULT_DESC)
  const siteLogo = absUrl(base, site?.logo || site?.photo || '')

  if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname === '/assets' || pathname === '/photocard') {
    return {
      status: 200,
      title: `${pathname.startsWith('/admin') ? 'প্রশাসক প্যানেল' : pathname === '/photocard' ? 'ফটোকার্ড মেকার' : 'ডকুমেন্ট স্টুডিও'} — ${siteName}`,
      desc: siteDesc,
      robots: 'noindex, nofollow',
      canonical: `${base}${pathname}`,
      type: 'website',
      image: siteLogo,
      bodyHtml: '',
      jsonLd: null,
      isPrivate: true,
    }
  }

  if (pathname === '/search') {
    return {
      status: 200,
      title: `অনুসন্ধান — ${siteName}`,
      desc: siteDesc,
      robots: 'noindex, follow',
      canonical: `${base}/search`,
      type: 'website',
      image: siteLogo,
      bodyHtml: `${navLinksHtml()}<main><h1>অনুসন্ধান</h1></main>`,
      jsonLd: null,
    }
  }

  if (pathname.startsWith('/verify/')) {
    return {
      status: 200,
      title: `সনদ যাচাই — ${siteName}`,
      desc: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের ডিজিটাল সনদপত্র অনলাইনে যাচাই করুন।',
      robots: 'noindex, nofollow',
      canonical: `${base}${pathname}`,
      type: 'website',
      image: siteLogo,
      bodyHtml: `${navLinksHtml()}<main><h1>সনদ যাচাই</h1></main>`,
      jsonLd: null,
    }
  }

  if (pathname === '/') {
    const [posts, people, memories, committee] = await Promise.all([
      Journal.find(PJ).select('title slug excerpt published_at').sort({ published_at: -1 }).limit(12).lean().catch(() => []),
      Person.find(PV).select('name slug introduction').sort({ created_at: -1 }).limit(8).lean().catch(() => []),
      Memory.find(PV).select('title slug excerpt').sort({ event_date: -1 }).limit(6).lean().catch(() => []),
      Committee.find(PV).select('name designation committee_name').sort({ order: 1 }).limit(8).lean().catch(() => []),
    ])
    const bodyHtml = `${navLinksHtml()}<main><h1>${escHtml(siteName)}</h1><p>${escHtml(siteDesc)}</p>${renderListLinks(posts, '/news')}${renderListLinks(people, '/people', 'name', 'introduction')}${renderListLinks(memories, '/gallery')}${committee.length ? `<ul>${committee.map(c => `<li>${escHtml(c.name)} — ${escHtml(c.designation)}</li>`).join('')}</ul>` : ''}</main>`
    return {
      status: 200,
      title: siteName,
      desc: siteDesc,
      robots: 'index, follow',
      canonical: `${base}/`,
      type: 'website',
      image: siteLogo,
      bodyHtml,
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: siteName,
          url: `${base}/`,
          ...(siteLogo ? { logo: siteLogo } : {}),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: siteName,
          url: `${base}/`,
          inLanguage: 'bn',
        },
      ],
    }
  }

  if (STATIC_PAGES[pathname]) {
    const meta = STATIC_PAGES[pathname]
    let listHtml = ''
    if (pathname === '/news' || pathname === '/writings' || pathname === '/talent' || pathname === '/alumni') {
      const posts = await Journal.find(PJ).select('title slug excerpt').sort({ published_at: -1 }).limit(24).lean().catch(() => [])
      listHtml += renderListLinks(posts, '/news')
    }
    if (pathname === '/people' || pathname === '/talent' || pathname === '/alumni') {
      const people = await Person.find(PV).select('name slug introduction').sort({ created_at: -1 }).limit(24).lean().catch(() => [])
      listHtml += renderListLinks(people, '/people', 'name', 'introduction')
    }
    if (pathname === '/gallery') {
      const memories = await Memory.find(PV).select('title slug excerpt').sort({ event_date: -1 }).limit(24).lean().catch(() => [])
      listHtml += renderListLinks(memories, '/gallery')
    }
    if (pathname === '/committee') {
      const members = await Committee.find(PV).select('name designation committee_name bio').sort({ order: 1 }).limit(50).lean().catch(() => [])
      if (members.length) {
        listHtml += `<ul>${members.map(c => `<li>${escHtml(c.name)} (${escHtml(c.designation)})</li>`).join('')}</ul>`
      }
    }
    if (pathname === '/about' && site?.bio) {
      listHtml += `<article>${escHtml(stripTags(site.bio))}</article>`
    }
    return {
      status: 200,
      title: `${meta.title} — ${siteName}`,
      desc: pathname === '/about' ? truncateDesc(site?.tagline || site?.bio || meta.desc) : meta.desc,
      robots: 'index, follow',
      canonical: `${base}${pathname}`,
      type: 'website',
      image: absUrl(base, pathname === '/about' ? (site?.photo || site?.logo) : siteLogo),
      bodyHtml: `${navLinksHtml()}<main><h1>${escHtml(meta.title)}</h1><p>${escHtml(meta.desc)}</p>${listHtml}</main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: meta.title,
        description: meta.desc,
        url: `${base}${pathname}`,
        inLanguage: 'bn',
      },
    }
  }

  if (pathname.startsWith('/news/')) {
    const slug = safeDecode(pathname.slice('/news/'.length))
    const a = await Journal.findOne({ slug, ...PJ }).populate('category_id', 'name slug').lean().catch(() => null)
    if (!a) return notFoundMeta(siteName, base, pathname)
    const desc = truncateDesc(a.excerpt || a.content || siteDesc)
    const img = absUrl(base, a.cover_image) || siteLogo
    const url = `${base}/news/${encodeURIComponent(a.slug)}`
    const bodyText = stripTags(a.content || '')
    return {
      status: 200,
      title: `${a.title} — ${siteName}`,
      desc,
      robots: 'index, follow',
      canonical: url,
      type: 'article',
      image: img,
      publishedTime: a.published_at ? new Date(a.published_at).toISOString() : undefined,
      modifiedTime: a.updated_at ? new Date(a.updated_at).toISOString() : undefined,
      bodyHtml: `${navLinksHtml()}<main><article><h1>${escHtml(a.title)}</h1>${a.excerpt ? `<p>${escHtml(stripTags(a.excerpt))}</p>` : ''}${bodyText ? `<div>${escHtml(bodyText.slice(0, 4000))}</div>` : ''}</article></main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: a.title,
        description: desc,
        url,
        ...(img ? { image: [img] } : {}),
        ...(a.published_at ? { datePublished: new Date(a.published_at).toISOString() } : {}),
        ...(a.updated_at ? { dateModified: new Date(a.updated_at).toISOString() } : {}),
        author: { '@type': a.byline ? 'Person' : 'Organization', name: a.byline || siteName },
        publisher: { '@type': 'Organization', name: siteName, ...(siteLogo ? { logo: { '@type': 'ImageObject', url: siteLogo } } : {}) },
        inLanguage: 'bn',
      },
    }
  }

  if (pathname.startsWith('/people/')) {
    const slug = safeDecode(pathname.slice('/people/'.length))
    const p = await Person.findOne({ slug, ...PV }).lean().catch(() => null)
    if (!p) return notFoundMeta(siteName, base, pathname)
    const desc = truncateDesc(p.introduction || p.biography || p.headline || siteDesc)
    const img = absUrl(base, p.profile_image) || siteLogo
    const url = `${base}/people/${encodeURIComponent(p.slug)}`
    const bodyText = stripTags(p.biography || '')
    return {
      status: 200,
      title: `${p.name} — ${siteName}`,
      desc,
      robots: 'index, follow',
      canonical: url,
      type: 'profile',
      image: img,
      bodyHtml: `${navLinksHtml()}<main><article><h1>${escHtml(p.headline || p.name)}</h1>${p.introduction ? `<p>${escHtml(stripTags(p.introduction))}</p>` : ''}${bodyText ? `<div>${escHtml(bodyText.slice(0, 3000))}</div>` : ''}</article></main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: p.name,
        description: desc,
        url,
        ...(img ? { image: img } : {}),
      },
    }
  }

  if (pathname.startsWith('/gallery/')) {
    const slug = safeDecode(pathname.slice('/gallery/'.length))
    const m = await Memory.findOne({ slug, ...PV }).lean().catch(() => null)
    if (!m) return notFoundMeta(siteName, base, pathname)
    const lead = m.gallery?.[0]?.image_url
    const desc = truncateDesc(m.excerpt || m.description || siteDesc)
    const img = absUrl(base, lead) || siteLogo
    const url = `${base}/gallery/${encodeURIComponent(m.slug)}`
    const bodyText = stripTags(m.description || '')
    return {
      status: 200,
      title: `${m.title} — ${siteName}`,
      desc,
      robots: 'index, follow',
      canonical: url,
      type: 'article',
      image: img,
      bodyHtml: `${navLinksHtml()}<main><article><h1>${escHtml(m.title)}</h1>${m.excerpt ? `<p>${escHtml(stripTags(m.excerpt))}</p>` : ''}${bodyText ? `<div>${escHtml(bodyText.slice(0, 3000))}</div>` : ''}</article></main>`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ImageGallery',
        name: m.title,
        description: desc,
        url,
        ...(img ? { image: img } : {}),
      },
    }
  }

  return notFoundMeta(siteName, base, pathname)
}

function notFoundMeta(siteName, base, pathname) {
  return {
    status: 404,
    title: `৪০৪ — পাতাটি পাওয়া যায়নি — ${siteName}`,
    desc: DEFAULT_DESC,
    robots: 'noindex, nofollow',
    canonical: `${base}${pathname}`,
    type: 'website',
    image: '',
    bodyHtml: `${navLinksHtml()}<main><h1>৪০৪ — পাতাটি পাওয়া যায়নি</h1><p>দুঃখিত, এই পাতাটি খুঁজে পাওয়া যায়নি।</p></main>`,
    jsonLd: null,
  }
}

export function registerSeoRoutes(app, rootDir) {
  app.get('/google5045eab71e2e7a09.html', (req, res) => {
    res.set('Content-Type', 'text/html; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send('google-site-verification: google5045eab71e2e7a09.html')
  })

  app.get('/robots.txt', (req, res) => {
    const base = getBaseUrl(req)
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /admin/',
      'Disallow: /assets',
      'Disallow: /photocard',
      'Disallow: /api/',
      '',
      `Sitemap: ${base}/sitemap.xml`,
      '',
    ].join('\n')
    res.set('Content-Type', 'text/plain; charset=utf-8').set('Cache-Control', 'public, max-age=3600').send(body)
  })

  app.get('/sitemap.xml', async (req, res, next) => {
    try {
      const base = getBaseUrl(req)
      const [journals, people, memories] = await Promise.all([
        Journal.find(PJ).select('slug updated_at published_at').sort({ published_at: -1 }).lean(),
        Person.find(PV).select('slug updated_at created_at').sort({ created_at: -1 }).lean(),
        Memory.find(PV).select('slug updated_at event_date').sort({ event_date: -1 }).lean(),
      ])

      const urls = [
        { loc: `${base}/`, changefreq: 'daily', priority: '1.0' },
        ...Object.keys(STATIC_PAGES).map(p => ({ loc: `${base}${p}`, changefreq: 'daily', priority: '0.8' })),
        ...journals.map(j => ({
          loc: `${base}/news/${encodeURIComponent(j.slug)}`,
          lastmod: (j.updated_at || j.published_at) ? new Date(j.updated_at || j.published_at).toISOString() : undefined,
          changefreq: 'weekly',
          priority: '0.8',
        })),
        ...people.map(p => ({
          loc: `${base}/people/${encodeURIComponent(p.slug)}`,
          lastmod: (p.updated_at || p.created_at) ? new Date(p.updated_at || p.created_at).toISOString() : undefined,
          changefreq: 'monthly',
          priority: '0.7',
        })),
        ...memories.map(m => ({
          loc: `${base}/gallery/${encodeURIComponent(m.slug)}`,
          lastmod: (m.updated_at || m.event_date) ? new Date(m.updated_at || m.event_date).toISOString() : undefined,
          changefreq: 'monthly',
          priority: '0.7',
        })),
      ]

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map(u => `  <url><loc>${escHtml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`)
        .join('\n')}\n</urlset>`

      res.set('Content-Type', 'application/xml; charset=utf-8').set('Cache-Control', 'public, max-age=300, s-maxage=300').send(xml)
    } catch (e) {
      next(e)
    }
  })

  app.get('*', async (req, res, next) => {
    try {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/static/') || req.path.startsWith('/fonts/')) {
        return next()
      }
      if (/\.(?:js|css|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|otf|map|json|txt|xml|pdf|zip|mp4|webm)$/i.test(req.path)) {
        return next()
      }
      const pathname = (req.path || '/').replace(/\/+$/, '') || '/'
      const base = getBaseUrl(req)
      const [template, meta] = await Promise.all([
        Promise.resolve(readTemplateHtml(rootDir)),
        resolvePageMeta(pathname, base),
      ])

      const headTags = [
        `<title>${escHtml(meta.title)}</title>`,
        `<meta name="description" content="${escAttr(meta.desc)}"/>`,
        `<meta name="robots" content="${escAttr(meta.robots)}"/>`,
        `<link rel="canonical" href="${escAttr(meta.canonical)}"/>`,
        `<meta property="og:site_name" content="${escAttr(SITE_NAME)}"/>`,
        `<meta property="og:locale" content="bn_BD"/>`,
        `<meta property="og:type" content="${escAttr(meta.type)}"/>`,
        `<meta property="og:title" content="${escAttr(meta.title)}"/>`,
        `<meta property="og:description" content="${escAttr(meta.desc)}"/>`,
        `<meta property="og:url" content="${escAttr(meta.canonical)}"/>`,
        ...(meta.image ? [`<meta property="og:image" content="${escAttr(meta.image)}"/>`] : []),
        ...(meta.publishedTime ? [`<meta property="article:published_time" content="${escAttr(meta.publishedTime)}"/>`] : []),
        ...(meta.modifiedTime ? [`<meta property="article:modified_time" content="${escAttr(meta.modifiedTime)}"/>`] : []),
        `<meta name="twitter:card" content="${meta.image ? 'summary_large_image' : 'summary'}"/>`,
        safeJsonLd(meta.jsonLd),
      ].filter(Boolean).join('')

      let html = template
        .replace(/<title>[\s\S]*?<\/title>/i, '')
        .replace(/<meta\s+name="description"[^>]*>/gi, '')
        .replace(/<meta\s+name="robots"[^>]*>/gi, '')
        .replace(/<meta\s+property="og:[^"]+"[^>]*>/gi, '')
        .replace(/<link\s+rel="canonical"[^>]*>/gi, '')
        .replace('</head>', `${headTags}</head>`)

      if (meta.bodyHtml) {
        html = html.replace('<div id="root"></div>', `<div id="root">${meta.bodyHtml}</div>`)
      }

      res
        .status(meta.status)
        .set('Content-Type', 'text/html; charset=utf-8')
        .set('Cache-Control', meta.isPrivate ? 'private, no-store' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=300')
        .send(html)
    } catch (e) {
      next(e)
    }
  })
}
