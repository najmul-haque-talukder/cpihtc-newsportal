import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import path from 'path'
import fs from 'fs'
import crypto from 'crypto'
import { fileURLToPath } from 'url'
import { User, Cat, Journal, Person, Memory, About, Committee, Certificate, Visitor, ViewerStat, ArticleRead, Translation, Upload, DEFAULT_CATS } from './models.js'
import { registerSeoRoutes } from './seo.js'
import { translateRichBnToEn, translateTextBnToEn } from './translate.js'
const __d = path.dirname(fileURLToPath(import.meta.url))
const { MONGODB_URI, JWT_SECRET, PORT = 5000, VERCEL } = process.env
if (!VERCEL && (!MONGODB_URI || !JWT_SECRET)) { console.error('.env-এ MONGODB_URI ও JWT_SECRET দিন'); process.exit(1) }
const UP = process.env.UPLOAD_DIR || path.join(__d, 'uploads')
if (!VERCEL) fs.mkdirSync(UP, { recursive: true })
let conn = null
export async function connectDB() {
    if (mongoose.connection.readyState === 1) return
    if (!MONGODB_URI || !JWT_SECRET) throw new Error('MONGODB_URI ও JWT_SECRET সেট করুন')
    if (!conn) conn = mongoose.connect(MONGODB_URI, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        socketTimeoutMS: 30000,
        family: 4
    }).catch(e => { conn = null; throw e })
    await conn
    await ensureDefaultCats()
}
let catsPromise = null
function ensureDefaultCats() {
    if (!catsPromise) {
        catsPromise = Cat.bulkWrite(
            DEFAULT_CATS.map(([name, slug]) => ({
                updateOne: { filter: { slug }, update: { $setOnInsert: { name, slug, type: 'journal' } }, upsert: true }
            }))
        ).then(() => { clearCm() }).catch(() => { catsPromise = null })
    }
    return catsPromise
}
const PJ = { visibility: 'public', status: 'published' }, PV = { visibility: 'public' }
const Q = (r, k) => typeof r.query[k] === 'string' ? r.query[k] : ''
const rx = q => new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
const out = d => { const { _id, __v, gallery, people, password_hash, ...r } = d; return { ...r, id: String(_id) } }
const gal = g => (g || []).map((x, i) => ({ id: String(i), image_url: x.image_url, caption: x.caption }))
let cmCache = null
const clearCm = () => { cmCache = null }
const cmap = async () => {
    if (cmCache && Date.now() - cmCache.t < 60_000) return cmCache.v
    const v = Object.fromEntries((await Cat.find().lean()).map(c => [String(c._id), { name: c.name, slug: c.slug }]))
    cmCache = { v, t: Date.now() }
    return v
}
const jOut = (d, cm) => {
    const { views, unique_readers, ...r } = out(d)
    return { ...r, category_id: d.category_id ? String(d.category_id) : null, categories: d.category_id && cm[String(d.category_id)] ? cm[String(d.category_id)] : null }
}
const mOut = d => ({ ...out(d), memory_gallery: gal(d.gallery).slice(0, 1) })
const cOut = d => { const { _id, __v, person_id, ...r } = d; return { ...r, id: String(_id), person: person_id && typeof person_id === 'object' ? { name: person_id.name, slug: person_id.slug } : null, person_id: person_id && typeof person_id === 'object' ? String(person_id._id) : (person_id ? String(person_id) : null) } }
const clampPos = v => Math.max(0, Math.min(100, Number.isFinite(Number(v)) ? Math.round(Number(v)) : 50))
const cleanAds = arr => Array.isArray(arr) ? arr.filter(x => x && typeof x.image === 'string' && x.image.trim()).map(x => ({ image: x.image.trim(), link: typeof x.link === 'string' ? x.link.trim() : '', pos: clampPos(x.pos) })) : []
const siteOut = d => {
    if (!d) return { subheading: '', logo: '', logo_mode: 'beside', favicon: '', ad_image: '', ad_link: '', ads: [], inline_ads: [], auto_inline_ad: false }
    const ads = cleanAds(d.ads)
    if (!ads.length && d.ad_image) ads.push({ image: d.ad_image, link: d.ad_link || '', pos: 50 })
    const inline_ads = cleanAds(d.inline_ads)
    return {
        id: String(d._id),
        subheading: d.subheading || '',
        logo: d.logo || '',
        logo_mode: d.logo_mode || 'beside',
        favicon: d.favicon || '',
        ad_image: ads[0]?.image || '',
        ad_link: ads[0]?.link || '',
        ads,
        inline_ads,
        auto_inline_ad: Boolean(d.auto_inline_ad)
    }
}
const wrap = f => (a, b, c) => f(a, b, c).catch(c)
const lim = (r, d) => Math.max(1, Math.min(parseInt(Q(r, 'limit')) || d, 200))
const api = express.Router()

// ---- auth (নিবন্ধন নেই; অ্যাডমিন শুধু create-admin স্ক্রিপ্টে তৈরি হয়)
api.post('/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 }), wrap(async (req, res) => {
    const u = await User.findOne({ email: String(req.body?.email || '').trim().toLowerCase() })
    if (!u || !await bcrypt.compare(String(req.body?.password || ''), u.password_hash)) return res.status(401).json({ error: 'ইমেইল বা পাসওয়ার্ড সঠিক নয়' })
    res.json({ token: jwt.sign({ id: u.id, role: u.role }, JWT_SECRET, { expiresIn: '7d' }) })
}))
const auth = (req, res, next) => { try { req.u = jwt.verify((req.headers.authorization || '').slice(7), JWT_SECRET); next() } catch { res.status(401).json({ error: 'অনুমতি নেই' }) } }
api.get('/auth/me', auth, wrap(async (req, res) => { const u = await User.findById(req.u.id).lean(); u ? res.json({ email: u.email, role: u.role }) : res.status(401).json({ error: 'অনুমতি নেই' }) }))

// ---- সর্বজনীন (শুধু public/published ডেটা)
api.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/admin') && !req.path.startsWith('/auth')) {
        res.set('Cache-Control', 'public, max-age=15, s-maxage=120, stale-while-revalidate=86400')
    }
    next()
})
const J_CARD = 'title title_en slug excerpt excerpt_en cover_image published_at category_id byline byline_en tags tags_en'
const P_CARD = 'name nickname slug profile_image relationship introduction first_met_date batch skills achievement'
const M_CARD = 'title slug event_date gallery'
const SITE_FIELDS = 'subheading logo logo_mode favicon ad_image ad_link ads inline_ads auto_inline_ad'
const catIdsBySlugs = (cm, slugs) => {
    const set = new Set(slugs)
    return Object.entries(cm).filter(([, v]) => set.has(v.slug)).map(([id]) => id)
}
api.get('/site', wrap(async (req, res) => {
    const d = await About.findOne().select(SITE_FIELDS).lean()
    res.json(siteOut(d))
}))
api.get('/home', wrap(async (req, res) => {
    const cm = await cmap()
    const writingIds = catIdsBySlugs(cm, ['student-writing', 'poetry', 'literature', 'opinion'])
    const talentIds = catIdsBySlugs(cm, ['talent-skills'])
    const alumniCatIds = catIdsBySlugs(cm, ['alumni'])
    const [siteDoc, jRows, pRows, mRows, wRows, tRows, aPeople, sPeople, aPosts, cRows] = await Promise.all([
        About.findOne().select(SITE_FIELDS).lean(),
        Journal.find(PJ).select(J_CARD).sort('-published_at').limit(9).lean(),
        Person.find(PV).select(P_CARD).sort('-created_at').limit(4).lean(),
        Memory.find(PV).select(M_CARD).sort('-event_date').limit(4).lean(),
        writingIds.length ? Journal.find({ ...PJ, category_id: { $in: writingIds } }).select(J_CARD).sort('-published_at').limit(6).lean() : [],
        talentIds.length ? Journal.find({ ...PJ, category_id: { $in: talentIds } }).select(J_CARD).sort('-published_at').limit(4).lean() : [],
        Person.find({ ...PV, relationship: 'অ্যালামনাই' }).select(P_CARD).sort('-created_at').limit(4).lean(),
        Person.find({ ...PV, $or: [{ 'skills.0': { $exists: true } }, { relationship: 'প্রতিভাবান ও দক্ষ' }] }).select(P_CARD).sort('-created_at').limit(4).lean(),
        alumniCatIds.length ? Journal.find({ ...PJ, category_id: { $in: alumniCatIds } }).select(J_CARD).sort('-published_at').limit(4).lean() : [],
        Committee.find({ ...PV, group: 'executive' }).populate({ path: 'person_id', match: PV, select: 'name slug' }).sort({ order: 1, created_at: 1 }).limit(8).lean()
    ])
    res.json({
        site: siteOut(siteDoc),
        journal: jRows.map(d => jOut(d, cm)),
        people: pRows.map(out),
        memories: mRows.map(mOut),
        writings: wRows.map(d => jOut(d, cm)),
        talents: tRows.map(d => jOut(d, cm)),
        alumni: aPeople.map(out),
        alumniPosts: aPosts.map(d => jOut(d, cm)),
        skilledPeople: sPeople.map(out),
        committee: cRows.map(cOut)
    })
}))
api.get('/categories', wrap(async (q, r) => r.json((await Cat.find({ type: 'journal' }).sort('name').lean()).map(out))))
api.get('/journal', wrap(async (req, res) => {
    const q = Q(req, 'q'), cat = Q(req, 'cat'), catSlug = Q(req, 'catSlug'), tag = Q(req, 'tag'), ex = Q(req, 'exclude'), yr = Q(req, 'year'), f = { ...PJ }
    if (q) f.$or = [{ title: rx(q) }, { content: rx(q) }, { excerpt: rx(q) }, { byline: rx(q) }, { tags: rx(q) }]
    if (mongoose.isValidObjectId(cat)) f.category_id = cat
    if (tag) f.tags = rx(tag)
    if (mongoose.isValidObjectId(ex)) f._id = { $ne: ex }
    if (/^\d{4}$/.test(yr)) f.published_at = { $gte: new Date(yr + '-01-01T00:00:00.000Z'), $lte: new Date(yr + '-12-31T23:59:59.999Z') }
    const cm = await cmap()
    if (!f.category_id && catSlug) {
        const ids = catIdsBySlugs(cm, catSlug.split(',').map(s => s.trim()).filter(Boolean))
        if (!ids.length) return res.json([])
        f.category_id = { $in: ids }
    }
    const rows = await Journal.find(f).select(J_CARD).sort('-published_at').limit(lim(req, 9)).lean()
    res.json(rows.map(d => jOut(d, cm)))
}))
api.get('/journal/:slug', wrap(async (req, res) => {
    const [d, cm] = await Promise.all([
        Journal.findOne({ ...PJ, slug: req.params.slug }).populate({ path: 'people', match: PV, select: 'name slug profile_image' }).lean(),
        cmap()
    ])
    if (!d) return res.status(404).end()
    res.json({ ...jOut(d, cm), journal_people: (d.people || []).filter(Boolean).map(p => ({ people: { name: p.name, slug: p.slug, profile_image: p.profile_image } })) })
}))
api.get('/people', wrap(async (req, res) => {
    const q = Q(req, 'q'), rel = Q(req, 'rel'), skill = Q(req, 'skill'), skilled = Q(req, 'skilled'), f = { ...PV }
    const ors = []
    if (q) ors.push({ $or: ['name', 'nickname', 'introduction', 'relationship', 'batch', 'achievement'].map(k => ({ [k]: rx(q) })).concat([{ tags: rx(q) }, { skills: rx(q) }]) })
    if (skilled === '1') ors.push({ $or: [{ 'skills.0': { $exists: true } }, { relationship: 'প্রতিভাবান ও দক্ষ' }] })
    if (ors.length === 1) Object.assign(f, ors[0])
    else if (ors.length > 1) f.$and = ors
    if (rel) f.relationship = rel
    if (skill) f.skills = rx(skill)
    const s = { name: 'name', first_met_date: 'first_met_date' }[Q(req, 'sort')] || '-created_at'
    res.json((await Person.find(f).select(P_CARD).collation({ locale: 'bn' }).sort(s).limit(lim(req, 100)).lean()).map(out))
}))
api.get('/people/:slug', wrap(async (req, res) => {
    const d = await Person.findOne({ ...PV, slug: req.params.slug }).lean(); if (!d) return res.status(404).end()
    const [ms, js] = await Promise.all([Memory.find({ ...PV, people: d._id }).select('title slug').lean(), Journal.find({ ...PJ, people: d._id }).select('title slug').lean()])
    res.json({ ...out(d), person_gallery: gal(d.gallery), memory_people: ms.map(m => ({ memories: { title: m.title, slug: m.slug } })), journal_people: js.map(j => ({ journal_entries: { title: j.title, slug: j.slug } })) })
}))
api.get('/memories', wrap(async (req, res) => {
    const q = Q(req, 'q'), yr = Q(req, 'year'), f = { ...PV }
    if (q) f.$or = [{ title: rx(q) }, { description: rx(q) }]
    if (/^\d{4}$/.test(yr)) f.event_date = { $gte: new Date(yr + '-01-01T00:00:00.000Z'), $lte: new Date(yr + '-12-31T23:59:59.999Z') }
    res.json((await Memory.find(f).select(M_CARD).sort('-event_date').limit(lim(req, 60)).lean()).map(mOut))
}))
api.get('/memories/:slug', wrap(async (req, res) => {
    const d = await Memory.findOne({ ...PV, slug: req.params.slug }).populate({ path: 'people', match: PV, select: 'name slug' }).lean(); if (!d) return res.status(404).end()
    res.json({ ...out(d), memory_gallery: gal(d.gallery), memory_people: (d.people || []).filter(Boolean).map(p => ({ people: { name: p.name, slug: p.slug } })) })
}))
api.get('/committee', wrap(async (req, res) => {
    const q = Q(req, 'q'), grp = Q(req, 'group'), f = { ...PV }
    if (grp && ['executive', 'advisory', 'past'].includes(grp)) f.group = grp
    if (q) f.$or = ['name', 'designation', 'committee_name', 'batch', 'bio'].map(k => ({ [k]: rx(q) }))
    const rows = await Committee.find(f).populate({ path: 'person_id', match: PV, select: 'name slug' }).sort({ order: 1, created_at: 1 }).limit(lim(req, 200)).lean()
    res.json(rows.map(cOut))
}))
api.get('/search', wrap(async (req, res) => {
    const q = Q(req, 'q').trim(); if (!q) return res.json({ j: [], p: [], m: [], c: [] }); const r = rx(q)
    const [cm, j, p, m, c] = await Promise.all([
        cmap(),
        Journal.find({ ...PJ, $or: [{ title: r }, { title_en: r }, { content: r }, { content_en: r }, { excerpt: r }, { excerpt_en: r }, { byline: r }, { tags: r }] }).select(J_CARD).limit(20).lean(),
        Person.find({ ...PV, $or: [{ name: r }, { nickname: r }, { introduction: r }, { relationship: r }, { batch: r }, { achievement: r }, { skills: r }, { tags: r }] }).select(P_CARD).limit(20).lean(),
        Memory.find({ ...PV, $or: [{ title: r }, { description: r }] }).select(M_CARD).limit(20).lean(),
        Committee.find({ ...PV, $or: [{ name: r }, { designation: r }, { committee_name: r }, { batch: r }, { bio: r }] }).populate({ path: 'person_id', match: PV, select: 'name slug' }).sort({ order: 1 }).limit(20).lean()
    ])
    res.json({ j: j.map(d => jOut(d, cm)), p: p.map(out), m: m.map(mOut), c: c.map(cOut) })
}))
api.get('/about', wrap(async (req, res) => { const d = await About.findOne().lean(); res.json(d ? { ...out(d), ...siteOut(d) } : {}) }))
const certOut = d => d && { id: String(d._id), cert_id: d.cert_id, recipient_name: d.recipient_name, course_title: d.course_title || '', description: d.description || '', date_text: d.date_text || '', design: d.design || 'geometric', signer1_name: d.signer1_name || '', signer1_role: d.signer1_role || '', signer2_name: d.signer2_name || '', signer2_role: d.signer2_role || '', status: d.status || 'valid', created_at: d.created_at }
api.get('/certificates/verify', wrap(async (req, res) => {
    const id = Q(req, 'id').trim(); if (!id) return res.status(400).json({ error: 'সনদ নং দিন' })
    res.set('Cache-Control', 'no-store')
    const d = await Certificate.findOne({ cert_id_lc: id.toLowerCase() }).lean()
    d ? res.json(certOut(d)) : res.status(404).json({ error: 'এই সনদ নং খুঁজে পাওয়া যায়নি' })
}))
api.get('/certificates/verify/:id', wrap(async (req, res) => {
    const id = String(req.params.id || '').trim(); if (!id) return res.status(400).json({ error: 'সনদ নং দিন' })
    res.set('Cache-Control', 'no-store')
    const d = await Certificate.findOne({ cert_id_lc: id.toLowerCase() }).lean()
    d ? res.json(certOut(d)) : res.status(404).json({ error: 'এই সনদ নং খুঁজে পাওয়া যায়নি' })
}))
const bdDayKey = (offsetDays = 0) => new Date(Date.now() + 6 * 3600_000 + offsetDays * 86400_000).toISOString().slice(0, 10)
api.post('/view', wrap(async (req, res) => {
    const ua = String(req.headers['user-agent'] || '')
    if (/bot|crawl|spider|slurp|bingpreview|lighthouse|headless/i.test(ua)) return res.status(204).end()
    const p = String(req.body?.path || '/')
    if (p.startsWith('/admin') || p.startsWith('/assets') || p.startsWith('/photocard')) return res.status(204).end()
    const rawVid = String(req.body?.vid || '').trim().slice(0, 64)
    const vid = rawVid || crypto.createHash('sha256').update(`${req.ip || ''}|${ua}`).digest('hex').slice(0, 24)
    const today = bdDayKey(0)
    let isNewAll = false
    let isNewDay = false
    try {
        const prev = await Visitor.findOneAndUpdate(
            { vid },
            { $set: { last_seen: new Date(), last_day: today }, $setOnInsert: { first_seen: new Date() }, $inc: { views: 1 } },
            { new: false, upsert: true }
        ).lean()
        isNewAll = !prev
        isNewDay = !prev || prev.last_day !== today
    } catch (e) {
        if (e?.code !== 11000) throw e
        await Visitor.updateOne({ vid }, { $set: { last_seen: new Date(), last_day: today }, $inc: { views: 1 } }).catch(() => { })
    }
    const incStat = async (key, uniq) => {
        const inc = uniq ? { views: 1, unique_visitors: 1 } : { views: 1 }
        try {
            await ViewerStat.updateOne({ key }, { $inc: inc }, { upsert: true })
        } catch (e) {
            if (e?.code !== 11000) throw e
            await ViewerStat.updateOne({ key }, { $inc: { views: 1 } }).catch(() => { })
        }
    }
    await Promise.all([incStat('total', isNewAll), incStat(`day:${today}`, isNewDay)])
    const newsMatch = p.match(/^\/news\/([^/?#]+)/)
    if (newsMatch) {
        let slug = newsMatch[1]
        try { slug = decodeURIComponent(slug) } catch { }
        const jDoc = slug ? await Journal.findOne({ ...PJ, slug }).select('_id').lean() : null
        if (jDoc) {
            let isUniqueReader = false
            try {
                await ArticleRead.create({ vid, journal_id: jDoc._id })
                isUniqueReader = true
            } catch (e) {
                if (e?.code !== 11000) throw e
            }
            await Journal.updateOne(
                { _id: jDoc._id },
                { $inc: isUniqueReader ? { views: 1, unique_readers: 1 } : { views: 1 } }
            ).catch(() => { })
        }
    }
    res.status(204).end()
}))

const HAS_BN_TEXT = /[\u0980-\u09FF]/
const translateLimiter = rateLimit({ windowMs: 5 * 60 * 1000, limit: 150 })
const textHash = (s, rich) => crypto.createHash('sha256').update((rich ? 'R:' : 'P:') + s).digest('hex')

async function translateTagsList(tags) {
    if (!Array.isArray(tags) || !tags.length) return []
    const clean = tags.map(t => String(t || '').trim()).filter(Boolean)
    if (!clean.some(t => HAS_BN_TEXT.test(t))) return clean
    const joined = await translateTextBnToEn(clean.join('\n'))
    const parts = joined.split('\n').map(s => s.trim())
    return clean.map((orig, i) => (parts[i] && parts[i] !== orig ? parts[i] : orig))
}

api.post('/translate-cards', translateLimiter, wrap(async (req, res) => {
    const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : []
    const ids = [...new Set(rawIds.map(String).filter(id => mongoose.isValidObjectId(id)))].slice(0, 30)
    if (!ids.length) return res.json({})
    const docs = await Journal.find({ ...PJ, _id: { $in: ids } }).select('title title_en excerpt excerpt_en byline byline_en tags tags_en').lean()
    const outMap = {}
    await Promise.all(docs.map(async d => {
        const id = String(d._id)
        const patch = {}
        let title_en = d.title_en || ''
        let excerpt_en = d.excerpt_en || ''
        let byline_en = d.byline_en || ''
        let tags_en = Array.isArray(d.tags_en) && d.tags_en.length ? d.tags_en : null
        const jobs = []
        if ((!title_en.trim() || HAS_BN_TEXT.test(title_en)) && HAS_BN_TEXT.test(d.title || '')) {
            jobs.push(translateTextBnToEn(d.title).then(tr => { if (tr && tr !== d.title) { title_en = tr; patch.title_en = tr } }))
        }
        if ((!excerpt_en.trim() || HAS_BN_TEXT.test(excerpt_en)) && d.excerpt && HAS_BN_TEXT.test(d.excerpt)) {
            jobs.push(translateTextBnToEn(d.excerpt).then(tr => { if (tr && tr !== d.excerpt) { excerpt_en = tr; patch.excerpt_en = tr } }))
        }
        if ((!byline_en.trim() || HAS_BN_TEXT.test(byline_en)) && d.byline && HAS_BN_TEXT.test(d.byline)) {
            jobs.push(translateTextBnToEn(d.byline).then(tr => { if (tr && tr !== d.byline) { byline_en = tr; patch.byline_en = tr } }))
        }
        if ((!tags_en || tags_en.some(t => HAS_BN_TEXT.test(t || ''))) && Array.isArray(d.tags) && d.tags.some(t => HAS_BN_TEXT.test(t || ''))) {
            jobs.push(translateTagsList(d.tags).then(trArr => {
                if (trArr.some((t, i) => t !== d.tags[i])) { tags_en = trArr; patch.tags_en = trArr }
            }))
        }
        if (jobs.length) await Promise.all(jobs)
        if (Object.keys(patch).length) {
            await Journal.updateOne({ _id: d._id }, { $set: patch }).catch(() => { })
        }
        outMap[id] = {
            title_en: title_en || d.title || '',
            excerpt_en: excerpt_en || d.excerpt || '',
            byline_en: byline_en || d.byline || '',
            tags_en: tags_en || d.tags || [],
        }
    }))
    res.json(outMap)
}))

api.post('/translate-article', translateLimiter, wrap(async (req, res) => {
    const id = typeof req.body?.id === 'string' && mongoose.isValidObjectId(req.body.id) ? req.body.id : ''
    const slug = typeof req.body?.slug === 'string' ? req.body.slug.trim() : ''
    if (!id && !slug) return res.status(400).json({ error: 'id or slug required' })
    const filter = id ? { ...PJ, _id: id } : { ...PJ, slug }
    const d = await Journal.findOne(filter).select('title title_en excerpt excerpt_en content content_en byline byline_en photo_credit photo_credit_en tags tags_en').lean()
    if (!d) return res.status(404).end()
    const patch = {}
    let title_en = d.title_en || ''
    let excerpt_en = d.excerpt_en || ''
    let content_en = d.content_en || ''
    let byline_en = d.byline_en || ''
    let photo_credit_en = d.photo_credit_en || ''
    let tags_en = Array.isArray(d.tags_en) && d.tags_en.length ? d.tags_en : null
    const tasks = []
    if ((!title_en.trim() || HAS_BN_TEXT.test(title_en)) && HAS_BN_TEXT.test(d.title || '')) {
        tasks.push(translateTextBnToEn(d.title).then(tr => { if (tr && tr !== d.title) { title_en = tr; patch.title_en = tr } }))
    }
    if ((!excerpt_en.trim() || HAS_BN_TEXT.test(excerpt_en)) && d.excerpt && HAS_BN_TEXT.test(d.excerpt)) {
        tasks.push(translateTextBnToEn(d.excerpt).then(tr => { if (tr && tr !== d.excerpt) { excerpt_en = tr; patch.excerpt_en = tr } }))
    }
    if ((!content_en.trim() || HAS_BN_TEXT.test(content_en)) && d.content && HAS_BN_TEXT.test(d.content)) {
        tasks.push(translateRichBnToEn(d.content).then(tr => { if (tr && tr !== d.content) { content_en = tr; patch.content_en = tr } }))
    }
    if ((!byline_en.trim() || HAS_BN_TEXT.test(byline_en)) && d.byline && HAS_BN_TEXT.test(d.byline)) {
        tasks.push(translateTextBnToEn(d.byline).then(tr => { if (tr && tr !== d.byline) { byline_en = tr; patch.byline_en = tr } }))
    }
    if ((!photo_credit_en.trim() || HAS_BN_TEXT.test(photo_credit_en)) && d.photo_credit && HAS_BN_TEXT.test(d.photo_credit)) {
        tasks.push(translateTextBnToEn(d.photo_credit).then(tr => { if (tr && tr !== d.photo_credit) { photo_credit_en = tr; patch.photo_credit_en = tr } }))
    }
    if ((!tags_en || tags_en.some(t => HAS_BN_TEXT.test(t || ''))) && Array.isArray(d.tags) && d.tags.some(t => HAS_BN_TEXT.test(t || ''))) {
        tasks.push(translateTagsList(d.tags).then(trArr => {
            if (trArr.some((t, i) => t !== d.tags[i])) { tags_en = trArr; patch.tags_en = trArr }
        }))
    }
    if (tasks.length) await Promise.all(tasks)
    if (Object.keys(patch).length) {
        await Journal.updateOne({ _id: d._id }, { $set: patch }).catch(() => { })
    }
    res.json({
        id: String(d._id),
        title_en: title_en || d.title || '',
        excerpt_en: excerpt_en || d.excerpt || '',
        content_en: content_en || d.content || '',
        byline_en: byline_en || d.byline || '',
        photo_credit_en: photo_credit_en || d.photo_credit || '',
        tags_en: tags_en || d.tags || [],
    })
}))

api.post('/translate-texts', translateLimiter, wrap(async (req, res) => {
    const rich = Boolean(req.body?.rich)
    const raw = Array.isArray(req.body?.texts) ? req.body.texts : []
    const texts = [...new Set(raw.map(x => String(x || '').trim()).filter(s => s && HAS_BN_TEXT.test(s) && s.length <= 20000))].slice(0, rich ? 6 : 60)
    if (!texts.length) return res.json({})
    const hashes = texts.map(s => textHash(s, rich))
    const cachedDocs = await Translation.find({ hash: { $in: hashes } }).select('hash en').lean()
    const byHash = Object.fromEntries(cachedDocs.map(d => [d.hash, d.en]))
    const outMap = {}
    const toInsert = []
    await Promise.all(texts.map(async (src, idx) => {
        const h = hashes[idx]
        if (byHash[h]) {
            outMap[src] = byHash[h]
            return
        }
        const tr = rich ? await translateRichBnToEn(src) : await translateTextBnToEn(src)
        outMap[src] = tr || src
        if (tr && tr !== src) {
            toInsert.push({ hash: h, src: src.slice(0, 500), en: tr })
        }
    }))
    if (toInsert.length) {
        await Translation.insertMany(toInsert, { ordered: false }).catch(() => { })
    }
    res.json(outMap)
}))

// ---- অ্যাডমিন (JWT + admin role বাধ্যতামূলক)
const M = { journal_entries: Journal, people: Person, memories: Memory, categories: Cat, committee: Committee }
api.use('/admin', auth, (req, res, next) => req.u.role === 'admin' ? next() : res.status(403).json({ error: 'অনুমতি নেই' }))
api.get('/admin/stats', wrap(async (req, res) => {
    const n = (m) => m.aggregate([{ $group: { _id: null, n: { $sum: { $size: { $ifNull: ['$gallery', []] } } } } }])
    const [a, b, c, pg, mg, pub, priv] = await Promise.all([Journal.countDocuments(), Person.countDocuments(), Memory.countDocuments(), n(Person), n(Memory), Journal.countDocuments(PJ), Journal.countDocuments({ visibility: 'private' })])
    res.json([a, b, c, pg[0]?.n || 0, mg[0]?.n || 0, pub, priv])
}))
api.get('/admin/viewers', wrap(async (req, res) => {
    const days = Array.from({ length: 7 }, (_, i) => bdDayKey(-i))
    const keys = ['total', ...days.map(d => `day:${d}`)]
    const docs = await ViewerStat.find({ key: { $in: keys } }).lean()
    const byKey = Object.fromEntries(docs.map(d => [d.key, d]))
    const tot = byKey.total || { views: 0, unique_visitors: 0 }
    const todayDoc = byKey[`day:${days[0]}`] || { views: 0, unique_visitors: 0 }
    res.json({
        totalUnique: tot.unique_visitors || 0,
        totalViews: tot.views || 0,
        todayUnique: todayDoc.unique_visitors || 0,
        todayViews: todayDoc.views || 0,
        recentDays: days.map(day => ({
            day,
            unique_visitors: byKey[`day:${day}`]?.unique_visitors || 0,
            views: byKey[`day:${day}`]?.views || 0,
        })),
    })
}))
api.get('/admin/news-reads', wrap(async (req, res) => {
    const cm = await cmap()
    const rows = await Journal.find()
        .select('title slug status visibility published_at category_id views unique_readers')
        .sort({ unique_readers: -1, views: -1, published_at: -1 })
        .limit(100)
        .lean()
    res.json(rows.map(d => ({
        id: String(d._id),
        title: d.title,
        slug: d.slug,
        status: d.status,
        visibility: d.visibility,
        published_at: d.published_at,
        category: d.category_id && cm[String(d.category_id)] ? cm[String(d.category_id)].name : '',
        unique_readers: d.unique_readers || 0,
        views: d.views || 0,
    })))
}))
api.get('/admin/recent', wrap(async (q, r) => r.json((await Journal.find().select('title updated_at').sort('-updated_at').limit(5).lean()).map(out))))
api.post('/admin/certificates/issue', wrap(async (req, res) => {
    const raw = Array.isArray(req.body?.items) ? req.body.items : req.body?.item ? [req.body.item] : req.body?.cert_id ? [req.body] : []
    const ops = raw
        .map(it => {
            const cert_id = String(it?.cert_id || '').trim()
            const recipient_name = String(it?.recipient_name || '').trim()
            if (!cert_id || !recipient_name) return null
            return {
                updateOne: {
                    filter: { cert_id_lc: cert_id.toLowerCase() },
                    update: {
                        $set: {
                            cert_id,
                            cert_id_lc: cert_id.toLowerCase(),
                            recipient_name,
                            course_title: String(it?.course_title || ''),
                            description: String(it?.description || ''),
                            date_text: String(it?.date_text || ''),
                            design: String(it?.design || 'geometric'),
                            signer1_name: String(it?.signer1_name || ''),
                            signer1_role: String(it?.signer1_role || ''),
                            signer2_name: String(it?.signer2_name || ''),
                            signer2_role: String(it?.signer2_role || ''),
                            status: it?.status === 'revoked' ? 'revoked' : 'valid',
                        }
                    },
                    upsert: true,
                }
            }
        })
        .filter(Boolean)
    if (!ops.length) return res.status(400).json({ error: 'সঠিক সনদ তথ্য পাওয়া যায়নি' })
    await Certificate.bulkWrite(ops)
    res.json({ ok: true, count: ops.length })
}))
api.get('/admin/certificates', wrap(async (req, res) => {
    const rows = await Certificate.find().sort({ created_at: -1 }).limit(500).lean()
    res.json(rows.map(certOut))
}))
api.patch('/admin/certificates/:id/status', wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end()
    const status = req.body?.status === 'revoked' ? 'revoked' : 'valid'
    const d = await Certificate.findByIdAndUpdate(req.params.id, { $set: { status } }, { new: true }).lean()
    d ? res.json(certOut(d)) : res.status(404).end()
}))
api.delete('/admin/certificates/:id', wrap(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end()
    const d = await Certificate.findByIdAndDelete(req.params.id)
    d ? res.json({ ok: true }) : res.status(404).end()
}))
api.put('/admin/about', wrap(async (req, res) => {
    const u = {}
    for (const k of ['name', 'tagline', 'photo', 'location', 'email', 'bio', 'subheading', 'logo', 'logo_mode', 'favicon', 'ad_image', 'ad_link']) {
        if (req.body && k in req.body) u[k] = req.body[k]
    }
    if (req.body && 'auto_inline_ad' in req.body) u.auto_inline_ad = Boolean(req.body.auto_inline_ad)
    if (req.body && 'ads' in req.body) {
        const ads = cleanAds(req.body.ads)
        u.ads = ads
        u.ad_image = ads[0]?.image || ''
        u.ad_link = ads[0]?.link || ''
    }
    if (req.body && 'inline_ads' in req.body) {
        u.inline_ads = cleanAds(req.body.inline_ads)
    }
    const d = await About.findOneAndUpdate({}, { $set: u }, { upsert: true, new: true }).lean()
    res.json({ ...out(d), ...siteOut(d) })
}))
const upl = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 4 * 1024 * 1024 }, fileFilter: (q, f, cb) => cb(null, /^image\/(jpeg|png|webp|gif|x-icon|vnd\.microsoft\.icon)$/.test(f.mimetype))
})
api.post('/admin/upload', upl.single('file'), wrap(async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'শুধু ছবি (সর্বোচ্চ ৪ MB) আপলোড করা যাবে' })
    const doc = await Upload.create({ data: req.file.buffer, type: req.file.mimetype }); res.json({ url: '/uploads/' + doc._id })
}))
const normArr = v => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : []).map(x => String(x || '').trim()).filter(Boolean)
const body = (t, b) => { const { _p, _g, id, _id, created_at, updated_at, __v, person, views, unique_readers, ...r } = b; if (t !== 'categories') { if (Array.isArray(_p)) r.people = _p; if (Array.isArray(_g)) r.gallery = _g.map(u => ({ image_url: u })); if ('tags' in r) r.tags = normArr(r.tags); if ('skills' in r) r.skills = normArr(r.skills); if ('person_id' in r && !r.person_id) r.person_id = null; if ('order' in r) r.order = Number.isFinite(Number(r.order)) ? Number(r.order) : 10 }; return r }
const mdl = (req, res, next) => { req.m = M[req.params.t]; req.m ? next() : res.status(404).end() }
api.get('/admin/:t', mdl, wrap(async (req, res) => res.json((await req.m.find().select('-content -biography -gallery').sort(req.params.t === 'committee' ? { order: 1, created_at: 1 } : '-created_at').lean()).map(out))))
api.get('/admin/:t/:id', mdl, wrap(async (req, res) => {
    const d = mongoose.isValidObjectId(req.params.id) && await req.m.findById(req.params.id).lean(); if (!d) return res.status(404).end()
    res.json({ ...out(d), ...(d.person_id ? { person_id: String(d.person_id) } : {}), _p: (d.people || []).map(String), _g: (d.gallery || []).map(g => g.image_url) })
}))
api.post('/admin/:t', mdl, wrap(async (req, res) => { if (req.params.t === 'categories') clearCm(); res.json(out((await req.m.create(body(req.params.t, req.body))).toObject())) }))
api.put('/admin/:t/:id', mdl, wrap(async (req, res) => { if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end(); if (req.params.t === 'categories') clearCm(); const d = await req.m.findByIdAndUpdate(req.params.id, body(req.params.t, req.body), { new: true, runValidators: true }).lean(); d ? res.json(out(d)) : res.status(404).end() }))
api.delete('/admin/:t/:id', mdl, wrap(async (req, res) => { if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end(); if (req.params.t === 'categories') clearCm(); const d = await req.m.findByIdAndDelete(req.params.id); d ? res.json({ ok: true }) : res.status(404).end() }))

const app = express(); app.set('trust proxy', 1); app.disable('x-powered-by'); app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' }, contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], imgSrc: ["'self'", "data:", "blob:", "https:", "http:"], fontSrc: ["'self'", "data:"], connectSrc: ["'self'", "data:", "blob:", "https:", "http:"], styleSrc: ["'self'", "'unsafe-inline'"], scriptSrc: ["'self'"], upgradeInsecureRequests: null } } })); app.use(express.json({ limit: '1mb' }))
app.use((req, res, next) => connectDB().then(() => next()).catch(next))
app.use('/api', api); app.use('/api', (q, r) => r.status(404).end())
app.get('/uploads/:id', wrap(async (req, res, next) => {
    if (!mongoose.isValidObjectId(req.params.id)) return next()
    const d = await Upload.findById(req.params.id).lean(); if (!d) return next()
    const buf = Buffer.isBuffer(d.data) ? d.data : Buffer.from(d.data.buffer || d.data)
    res.set('Content-Type', d.type || 'image/webp').set('Cache-Control', 'public, max-age=31536000, immutable').send(buf)
}))
if (!VERCEL) {
    app.use('/uploads', express.static(UP, { maxAge: '7d' })); app.use(express.static(path.join(__d, '../dist'), { redirect: false, index: false }))
}
registerSeoRoutes(app, path.join(__d, '..'))
app.use((e, req, res, next) => res.status(e.code === 11000 ? 409 : 400).json({ error: e.code === 11000 ? 'এই স্লাগ আগে থেকেই আছে' : e.message }))
if (!VERCEL) {
    await connectDB()
    const srv = app.listen(PORT, () => console.log('চালু: http://localhost:' + PORT))
    srv.on('error', err => {
        if (err?.code === 'EADDRINUSE') {
            console.error(`পোর্ট ${PORT} আগে থেকেই চালু আছে (সম্ভবত সার্ভারটি ইতিমধ্যেই চলছে)।`)
            process.exit(1)
        }
        throw err
    })
}
export default app
