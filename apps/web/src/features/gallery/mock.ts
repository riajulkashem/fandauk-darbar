import type { Album } from './types';

/**
 * Sample gallery (UI phase). Tiles are pattern placeholders — real photos
 * replace them in the data layer later. Media of orphans/students is only
 * ever flagged guardianConsent=true with documented consent (PRD).
 */
const albums: Album[] = [
  {
    id: 'annual-mahfil-2026',
    year: '2026',
    category: 'mahfil',
    title: { bn: 'বার্ষিক মাহফিল ২০২৬', en: 'Annual Mahfil 2026' },
    media: [
      { id: 'm1', kind: 'image', tone: 'emerald', guardianConsent: false, label: { bn: 'মাহফিলের মঞ্চসজ্জা', en: 'Mahfil stage decoration' } },
      { id: 'm2', kind: 'video', tone: 'deep', guardianConsent: false, durationLabel: '12:40', label: { bn: 'প্রধান বক্তার বয়ান (সংক্ষিপ্ত)', en: 'Keynote address (excerpt)' } },
      { id: 'm3', kind: 'image', tone: 'sand', guardianConsent: false, label: { bn: 'মেহমানদের সমাগম', en: 'Guests gathering' } },
      { id: 'm4', kind: 'image', tone: 'accent', guardianConsent: true, label: { bn: 'শিক্ষার্থীদের প্যারেড (অনুমতিক্রমে)', en: 'Students’ parade (with consent)' } },
    ],
  },
  {
    id: 'safar-mushapur-2025',
    year: '2025',
    category: 'safar',
    title: { bn: 'সফর — মুছাপুর ২০২৫', en: 'Safar — Mushapur 2025' },
    media: [
      { id: 's1', kind: 'image', tone: 'paper', guardianConsent: false, label: { bn: 'যাত্রার প্রস্তুতি', en: 'Departure preparations' } },
      { id: 's2', kind: 'image', tone: 'emerald', guardianConsent: false, label: { bn: 'সফর দলের ছবি', en: 'The safar group' } },
      { id: 's3', kind: 'video', tone: 'deep', guardianConsent: false, durationLabel: '3:05', label: { bn: 'সফরের স্মৃতি', en: 'Safar memories' } },
    ],
  },
  {
    id: 'hafizi-madrasa-2026',
    year: '2026',
    category: 'institution',
    title: { bn: 'হাফিজী মাদ্রাসা ২০২৬', en: 'Hafizi Madrasa 2026' },
    media: [
      { id: 'h1', kind: 'image', tone: 'sand', guardianConsent: true, label: { bn: 'সকালের সবক (অনুমতিক্রমে)', en: 'Morning lesson (with consent)' } },
      { id: 'h2', kind: 'image', tone: 'emerald', guardianConsent: false, label: { bn: 'মাদ্রাসা ভবন', en: 'Madrasa building' } },
      { id: 'h3', kind: 'image', tone: 'accent', guardianConsent: true, label: { bn: 'হিফজ সমাপনী অনুষ্ঠান (অনুমতিক্রমে)', en: 'Hifz completion ceremony (with consent)' } },
    ],
  },
  {
    id: 'monthly-mahfil-2024',
    year: '2024',
    category: 'mahfil',
    title: { bn: 'মাসিক মাহফিল ২০২৪', en: 'Monthly Mahfils 2024' },
    media: [
      { id: 'mm1', kind: 'image', tone: 'deep', guardianConsent: false, label: { bn: 'জিকির মজলিস', en: 'Zikir majlis' } },
      { id: 'mm2', kind: 'video', tone: 'emerald', guardianConsent: false, durationLabel: '5:22', label: { bn: 'মোনাজাতের দৃশ্য', en: 'Closing prayer' } },
    ],
  },
  {
    id: 'weekly-milad-2026',
    year: '2026',
    category: 'mahfil',
    title: { bn: 'সাপ্তাহিক মিলাদ ২০২৬', en: 'Weekly Milad 2026' },
    media: [
      { id: 'w1', kind: 'image', tone: 'emerald', guardianConsent: false, label: { bn: 'মিলাদে উপস্থিতি', en: 'Gathering at the milad' } },
      { id: 'w2', kind: 'video', tone: 'deep', guardianConsent: false, durationLabel: '4:12', label: { bn: 'মিলাদ মাহফিলের অংশবিশেষ', en: 'Milad excerpt' } },
      { id: 'w3', kind: 'image', tone: 'sand', guardianConsent: false, label: { bn: 'দরবার প্রাঙ্গণ', en: 'Darbar premises' } },
      { id: 'w4', kind: 'image', tone: 'accent', guardianConsent: true, label: { bn: 'শিক্ষার্থীদের অংশগ্রহণ (অনুমতিক্রমে)', en: 'Students participating (with consent)' } },
    ],
  },
  {
    id: 'alia-madrasa-2025',
    year: '2025',
    category: 'institution',
    title: { bn: 'আলিয়া মাদ্রাসা ২০২৫', en: 'Alia Madrasa 2025' },
    media: [
      { id: 'a1', kind: 'image', tone: 'sand', guardianConsent: false, label: { bn: 'মাদ্রাসা ক্যাম্পাস', en: 'Madrasa campus' } },
      { id: 'a2', kind: 'image', tone: 'emerald', guardianConsent: true, label: { bn: 'বার্ষিক অনুষ্ঠান (অনুমতিক্রমে)', en: 'Annual program (with consent)' } },
      { id: 'a3', kind: 'video', tone: 'deep', guardianConsent: false, durationLabel: '2:48', label: { bn: 'সাংস্কৃতিক অনুষ্ঠান', en: 'Cultural program' } },
      { id: 'a4', kind: 'image', tone: 'paper', guardianConsent: false, label: { bn: 'শ্রেণিকক্ষ', en: 'Classroom' } },
    ],
  },
  {
    id: 'winter-help-2025',
    year: '2025',
    category: 'other',
    title: { bn: 'শীতকালীন সহায়তা ২০২৫', en: 'Winter assistance 2025' },
    media: [
      { id: 'wh1', kind: 'image', tone: 'accent', guardianConsent: false, label: { bn: 'সহায়তা সামগ্রী বিতরণ', en: 'Relief distribution' } },
      { id: 'wh2', kind: 'image', tone: 'emerald', guardianConsent: true, label: { bn: 'উপকারভোগী পরিবার (অনুমতিক্রমে)', en: 'Recipient families (with consent)' } },
      { id: 'wh3', kind: 'video', tone: 'sand', guardianConsent: false, durationLabel: '3:31', label: { bn: 'কার্যক্রমের স্মৃতি', en: 'Activity memories' } },
    ],
  },
  {
    id: 'safar-mushapur-2024',
    year: '2024',
    category: 'safar',
    title: { bn: 'সফর — মুছাপুর ২০২৪', en: 'Safar — Mushapur 2024' },
    media: [
      { id: 'sm1', kind: 'image', tone: 'paper', guardianConsent: false, label: { bn: 'সফরের যাত্রা', en: 'Journey begins' } },
      { id: 'sm2', kind: 'image', tone: 'deep', guardianConsent: false, label: { bn: 'গন্তব্যে পৌঁছা', en: 'Arriving at destination' } },
      { id: 'sm3', kind: 'image', tone: 'sand', guardianConsent: false, label: { bn: 'সফর স্মৃতি', en: 'Safar memories' } },
    ],
  },
];

export async function getAlbums(): Promise<Album[]> {
  return albums;
}

export async function getAlbumById(id: string): Promise<Album | null> {
  return albums.find((a) => a.id === id) ?? null;
}
