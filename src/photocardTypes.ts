export type HighlightStyle = 'text' | 'bg'

export type TemplateId =
  | 'split'
  | 'quote'
  | 'overlay'
  | 'editorial'
  | 'side'
  | 'milestone'
  | 'congrats'
  | 'calendar-day'
  | 'heritage-stamp'
  | 'art-modules'

export type TemplateGroup = 'all' | 'news' | 'celebration' | 'art'

export type CardState = {
  template: TemplateId
  dateText: string
  logoUrl: string
  logoText: string
  photoUrl: string
  photoZoom: number
  photoX: number
  photoY: number
  headline: string
  headlineSize: number
  headlineColor: string
  highlightColor: string
  highlightStyle: HighlightStyle
  highlightBg: string
  authorName: string
  authorRole: string
  ctaText: string
  bottomBarText: string
  bottomBarColor: string
  themeColor: string
  accentColor: string
}

export const TEMPLATES: { id: TemplateId; group: Exclude<TemplateGroup, 'all'>; name: string; desc: string }[] = [
  // News
  { id: 'split', group: 'news', name: 'ক্লাসিক স্প্লিট', desc: 'সাদা ও থিম রঙের ২-স্তর কার্ড' },
  { id: 'quote', group: 'news', name: 'উক্তি / বাণী কার্ড', desc: 'সাদা কোট কার্ড ও গোল পোর্ট্রেট' },
  { id: 'overlay', group: 'news', name: 'ব্রেকিং ফুল-ফটো', desc: 'পুরো ছবিজুড়ে গ্রেডিয়েন্ট শিরোনাম' },
  { id: 'editorial', group: 'news', name: 'পত্রিকা মিনিমাল', desc: 'পরিচ্ছন্ন সাদা কাগজের সংবাদ কার্ড' },
  { id: 'side', group: 'news', name: 'সাইড স্প্লিট', desc: 'বামে ছবি ও ডানে গাঢ় প্যানেল' },

  // Committee & Anniversary
  { id: 'congrats', group: 'celebration', name: 'নতুন কমিটি অভিনন্দন', desc: 'রিবন ব্যাজ, গোল ছবি ও কনফেটি' },
  { id: 'milestone', group: 'celebration', name: 'বর্ষপূর্তি / অনবোর্ড', desc: 'ত্রিমাত্রিক ব্লক ও কেন্দ্রিক পোর্ট্রেট' },

  // Special Days & Geometric Roadmap
  { id: 'calendar-day', group: 'art', name: 'দিবস / ডে কার্ড', desc: 'থ্রিডি ক্যালেন্ডার আইকন ও বার্তা' },
  { id: 'heritage-stamp', group: 'art', name: 'দিবস স্ট্যাম্প কার্ড', desc: 'ডাকটিকিট ফ্রেম ও ক্যাম্পাস স্কাইলাইন' },
  { id: 'art-modules', group: 'art', name: 'জিওমেট্রিক রোডম্যাপ', desc: 'স্লাইসড রঙিন পিল ও জ্যামিতিক আর্ট' },
]

export const BANNER_PRESETS: {
  id: string
  label: string
  icon: string
  patch: Partial<CardState>
}[] = [
  {
    id: 'committee',
    label: 'নতুন কমিটি অভিনন্দন',
    icon: 'users',
    patch: {
      template: 'congrats',
      headline: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের নবনির্বাচিত [[কার্যনির্বাহী কমিটিতে]] স্বাগতম ও শুভেচ্ছা!',
      ctaText: 'অভিনন্দন!',
      authorName: 'নাজমুল হক তালুকদার',
      authorRole: 'সাধারণ সম্পাদক • ২০২৬–২০২৭',
      headlineColor: '#18181b',
      highlightColor: '#0D5D20',
      themeColor: '#0D5D20',
      accentColor: '#15803d',
    },
  },
  {
    id: 'milestone',
    label: 'বর্ষপূর্তি',
    icon: 'award',
    patch: {
      template: 'milestone',
      dateText: 'গৌরবময় বর্ষপূর্তি',
      headline: 'প্রযুক্তি, [[দক্ষতা ও উদ্ভাবনে]] সফলতার আরেকটি বছর পূর্ণ হলো!',
      ctaText: 'শুভ বর্ষপূর্তি',
      authorName: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাব',
      authorRole: 'সকল সদস্য ও শুভানুধ্যায়ীদের আন্তরিক শুভেচ্ছা',
      headlineColor: '#18181b',
      highlightColor: '#0D5D20',
      themeColor: '#0D5D20',
      accentColor: '#16a34a',
    },
  },
  {
    id: 'calendar-day',
    label: 'দিবস / ডে কার্ড',
    icon: 'calendar-day',
    patch: {
      template: 'calendar-day',
      headline: 'ইতিহাস, চেতনা ও [[প্রযুক্তির আলোয়]] আলোকিত হোক প্রতিটি দিন',
      ctaText: 'বিশেষ দিবস',
      headlineColor: '#ffffff',
      highlightColor: '#fde047',
      themeColor: '#0D5D20',
      accentColor: '#16a34a',
    },
  },
  {
    id: 'heritage-stamp',
    label: 'দিবস স্ট্যাম্প কার্ড',
    icon: 'bookmark',
    patch: {
      template: 'heritage-stamp',
      headline: 'গৌরবময় [[ইতিহাস ও ঐতিহ্যের]] স্মরণে বিনম্র শ্রদ্ধা',
      authorName: 'কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের পক্ষ থেকে শ্রদ্ধাঞ্জলি।',
      ctaText: '',
      headlineColor: '#0f172a',
      highlightColor: '#990f15',
      themeColor: '#0D5D20',
      accentColor: '#15803d',
    },
  },
  {
    id: 'art-modules',
    label: 'জিওমেট্রিক রোডম্যাপ',
    icon: 'apps',
    patch: {
      template: 'art-modules',
      headline: 'প্রোগ্রামিং ও সফটওয়্যার ক্লাব\nওয়েব, AI ও সাইবার সিকিউরিটি\nরোবটিক্স ও হার্ডওয়্যার ল্যাব\nকর্মশালা ও হ্যাকাথন প্রস্তুতি\nস্মার্ট ক্যাম্পাস গড়ার লক্ষ্যে',
      ctaText: 'রেজিস্ট্রেশন চলছে',
      headlineColor: '#0f172a',
      highlightColor: '#0D5D20',
      themeColor: '#0D5D20',
      accentColor: '#16a34a',
    },
  },
  {
    id: 'news',
    label: 'সংবাদ কার্ড',
    icon: 'book-open-cover',
    patch: {
      template: 'split',
      headline: 'ক্যাম্পাস সংবাদের জন্য [[কুমিল্লা পলিটেকনিক ইনস্টিটিউট হাই-টেক ক্লাবের]] সাথেই থাকুন',
      ctaText: 'নিউজ লিংক কমেন্টে',
      headlineColor: '#fde047',
      highlightColor: '#ffffff',
      themeColor: '#0D5D20',
      accentColor: '#15803d',
    },
  },
]

export const THEMES = [
  { name: 'হাই-টেক ক্লাব সবুজ', theme: '#0D5D20', accent: '#15803d' },
  { name: 'রয়েল নীল', theme: '#1d4ed8', accent: '#3b82f6' },
  { name: 'সবুজ', theme: '#065f46', accent: '#10b981' },
  { name: 'গাঢ় নীল', theme: '#0f294a', accent: '#1d4ed8' },
  { name: 'লাল', theme: '#990f15', accent: '#dc2626' },
  { name: 'কালো', theme: '#18181b', accent: '#0D5D20' },
]
