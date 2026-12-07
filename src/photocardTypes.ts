export type HighlightStyle = 'text' | 'bg'

export type TemplateId =
  | 'split'
  | 'quote'
  | 'overlay'
  | 'editorial'
  | 'side'
  | 'birthday'
  | 'birthday-card'
  | 'milestone'
  | 'congrats'
  | 'pin-note'
  | 'envelope'
  | 'event-spotlight'
  | 'calendar-day'
  | 'winner'
  | 'heritage-stamp'
  | 'art-modules'
  | 'vector-art'

export type ArtStyleId =
  | 'circuit-chip'
  | 'innovation-rocket'
  | 'campus-books'
  | 'bauhaus-geo'
  | 'monument-skyline'

export type TemplateGroup = 'all' | 'news' | 'celebration' | 'announcement' | 'art'

export type CardState = {
  template: TemplateId
  artStyle: ArtStyleId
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

  // Birthday, Milestone & Committee Onboarding
  { id: 'birthday', group: 'celebration', name: 'জন্মদিন স্টুডিও', desc: 'ওয়াটারমার্ক নাম ও পোর্ট্রেট শুভেচ্ছা' },
  { id: 'birthday-card', group: 'celebration', name: 'জন্মদিন প্রোফাইল', desc: 'ছবি + সবুজ/থিম নেম কার্ড লেআউট' },
  { id: 'milestone', group: 'celebration', name: 'বর্ষপূর্তি / অনবোর্ড', desc: 'ত্রিমাত্রিক ব্লক ও কেন্দ্রিক পোর্ট্রেট' },
  { id: 'congrats', group: 'celebration', name: 'কমিটি / অভিনন্দন', desc: 'রিবন ব্যাজ, গোল ছবি ও কনফেটি' },

  // Announcements, Events & Winners
  { id: 'pin-note', group: 'announcement', name: 'পিন্ড অ্যানাউন্সমেন্ট', desc: 'গ্রিড পেপারে পিন করা রঙিন নোট' },
  { id: 'envelope', group: 'announcement', name: 'খাম ও আমন্ত্রণ', desc: 'ইনভাইটেশন কার্ড ও ফোল্ডেড খাম' },
  { id: 'event-spotlight', group: 'announcement', name: 'গ্র্যান্ড ওপেনিং', desc: 'তারিখ-ভেন্যু ও ফিতা-কাঁচি আর্ট' },
  { id: 'calendar-day', group: 'announcement', name: 'দিবস / ডে কার্ড', desc: 'থ্রিডি ক্যালেন্ডার আইকন ও বার্তা' },
  { id: 'winner', group: 'announcement', name: 'বিজয়ী ও ট্রফি', desc: 'গোল্ডেন ট্রফি ও পুরস্কার ঘোষণা' },

  // Built-in Art & Special Days
  { id: 'heritage-stamp', group: 'art', name: 'দিবস / স্ট্যাম্প আর্ট', desc: 'ডাকটিকিট ফ্রেম ও ক্যাম্পাস স্কাইলাইন' },
  { id: 'art-modules', group: 'art', name: 'জিওমেট্রিক রোডম্যাপ', desc: 'স্লাইসড রঙিন পিল ও জ্যামিতিক আর্ট' },
  { id: 'vector-art', group: 'art', name: 'ভেক্টর আর্ট পোস্টার', desc: '৫টি রেডিমেড টেক ও ক্যাম্পাস আর্ট' },
]

export const BUILT_IN_ARTS: { id: ArtStyleId; name: string; desc: string }[] = [
  { id: 'circuit-chip', name: 'হাই-টেক চিপ ও সার্কিট', desc: 'মাইক্রোচিপ, নোড ও ডেটা সিগন্যাল' },
  { id: 'innovation-rocket', name: 'উদ্ভাবন রকেট ও তারা', desc: 'লঞ্চপ্যাড রকেট ও সৃজনশীলতা' },
  { id: 'campus-books', name: 'ক্যাম্পাস ও জ্ঞানের প্রদীপ', desc: 'ল্যাপটপ, বই ও একাডেমিক গম্বুজ' },
  { id: 'bauhaus-geo', name: 'বাউহাউস জিওমেট্রি', desc: 'আধুনিক জ্যামিতিক আর্ট প্যাটার্ন' },
  { id: 'monument-skyline', name: 'বাংলাদেশ ও ঐতিহ্য', desc: 'শহীদ মিনার অনুপ্রাণিত স্কাইলাইন' },
]

export const BANNER_PRESETS: {
  id: string
  label: string
  icon: string
  patch: Partial<CardState>
}[] = [
  {
    id: 'birthday',
    label: 'জন্মদিন',
    icon: 'award',
    patch: {
      template: 'birthday',
      headline: 'শুভ জন্মদিন! আপনার আগামী দিনগুলো হোক আনন্দ, সাফল্য ও সৃজনশীলতায় ভরপুর।',
      ctaText: 'শুভ জন্মদিন',
      authorName: 'নাজমুল হক',
      authorRole: 'সভাপতি • সিপিআই হাই-টেক ক্লাব',
      headlineColor: '#18181b',
      highlightColor: '#0D5D20',
      themeColor: '#0D5D20',
      accentColor: '#16a34a',
    },
  },
  {
    id: 'committee',
    label: 'নতুন কমিটি',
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
    id: 'announcement',
    label: 'ঘোষণা',
    icon: 'megaphone',
    patch: {
      template: 'pin-note',
      headline: 'নতুন [[সদস্য নিবন্ধন]] ও ওরিয়েন্টেশন শুরু!',
      ctaText: 'জরুরি ঘোষণা',
      authorName: 'টেক ওয়ার্কশপ, সেমিনার ও প্রজেক্ট টিমে যুক্ত হতে আজই আবেদন করুন।',
      authorRole: 'কোটবাড়ি ক্যাম্পাস • সিপিআই হাই-টেক ক্লাব',
      headlineColor: '#ffffff',
      highlightColor: '#fde047',
      themeColor: '#0D5D20',
      accentColor: '#16a34a',
    },
  },
  {
    id: 'event',
    label: 'অনুষ্ঠান ও আমন্ত্রণ',
    icon: 'calendar-day',
    patch: {
      template: 'event-spotlight',
      headline: 'গ্র্যান্ড ওপেনিং ও টেক ফেস্ট ২০২৬',
      ctaText: 'আপনি সাদরে আমন্ত্রিত',
      authorName: 'উদ্বোধনী অনুষ্ঠান ও প্রজেক্ট প্রদর্শনীতে আপনার সক্রিয় অংশগ্রহণ কামনা করছি।',
      authorRole: 'কেন্দ্রীয় অডিটোরিয়াম, কুমিল্লা পলিটেকনিক ইনস্টিটিউট',
      headlineColor: '#ffffff',
      highlightColor: '#fde047',
      themeColor: '#1d4ed8',
      accentColor: '#3b82f6',
    },
  },
  {
    id: 'winner',
    label: 'বিজয়ী',
    icon: 'award',
    patch: {
      template: 'winner',
      headline: 'আমাদের [[কুইজ ও প্রজেক্ট]] প্রতিযোগিতার বিজয়ীকে আন্তরিক অভিনন্দন!',
      ctaText: 'চ্যাম্পিয়ন',
      authorName: 'তানভীর আহমেদ',
      authorRole: 'কম্পিউটার টেকনোলজি • ১ম স্থান',
      headlineColor: '#0f172a',
      highlightColor: '#0D5D20',
      themeColor: '#0D5D20',
      accentColor: '#16a34a',
    },
  },
  {
    id: 'art',
    label: 'আর্ট পোস্টার',
    icon: 'feather',
    patch: {
      template: 'vector-art',
      artStyle: 'circuit-chip',
      headline: 'প্রযুক্তি, [[দক্ষতা ও উদ্ভাবনে]] গড়ি আগামীর স্মার্ট ক্যাম্পাস',
      ctaText: 'CPI HIGH-TECH CLUB',
      authorName: 'সৃজনশীল আর্ট সংস্করণ',
      authorRole: 'উদ্ভাবন ও প্রযুক্তি চর্চা',
      headlineColor: '#ffffff',
      highlightColor: '#fde047',
      themeColor: '#0D5D20',
      accentColor: '#22c55e',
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
