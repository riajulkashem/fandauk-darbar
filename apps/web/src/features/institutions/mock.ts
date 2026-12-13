import type { Institution } from './types';

/**
 * Sample data (UI phase) behind the institutions repository seam.
 * History lines follow final plan §5.3 (unconfirmed → VerifyTag in UI);
 * class lists are placeholders pending Darbar confirmation.
 */
const institutions: Institution[] = [
  {
    slug: 'hafizi-madrasa',
    name: { bn: 'হাফিজী মাদ্রাসা', en: 'Hafizi Madrasa' },
    summary: {
      bn: 'কুরআন হিফজ ও প্রাথমিক শিক্ষা — এতিম ও শিক্ষার্থীদের আবাসিক সুবিধাসহ।',
      en: 'Quran memorization and primary education, with residential facilities for orphans and students.',
    },
    details: [
      {
        bn: 'হাফিজী মাদ্রাসায় শিক্ষার্থীরা কুরআন হিফজের পাশাপাশি মৌলিক ইসলামি শিক্ষা ও প্রাথমিক সাধারণ শিক্ষা লাভ করে। এতিম শিক্ষার্থীদের জন্য আবাসন ও খাবারের ব্যবস্থা রয়েছে।',
        en: 'At the Hafizi Madrasa, students memorize the Quran alongside foundational Islamic studies and primary general education. Residential and meal facilities are arranged for orphan students.',
      },
      {
        bn: 'মাদ্রাসার আয়-ব্যয় দরবারের প্রধান হিসাবের সঙ্গে যুক্ত থাকে এবং দাতাদের দান এই কাজে সরাসরি সহায়তা করে।',
        en: 'The madrasa’s income and expenses are linked to the Darbar’s main accounts, and donors’ contributions directly support this work.',
      },
    ],
    historyLine: {
      bn: '১৯৮৬ সালে ফান্দাউক মদিনাতুল উলুম হাফিজিয়া মাদরাসা প্রতিষ্ঠিত হয়।',
      en: 'Fandauk Madinat-ul-Ulum Hafizia Madrasa was founded in 1986.',
    },
    classesList: [
      { bn: 'হিফজ বিভাগ', en: 'Hifz section' },
      { bn: 'নাজেরা বিভাগ', en: 'Nazera section' },
      { bn: 'মক্তব বিভাগ', en: 'Maktab section' },
      { bn: 'প্রাথমিক শিক্ষা', en: 'Primary education' },
    ],
    classesVerify: true,
    contactNote: {
      bn: 'বিস্তারিত তথ্যের জন্য দরবারের কেন্দ্রীয় অফিসে যোগাযোগ করুন।',
      en: 'For details, please contact the Darbar’s central office.',
    },
  },
  {
    slug: 'alia-madrasa',
    name: { bn: 'আলিয়া মাদ্রাসা', en: 'Alia Madrasa' },
    summary: {
      bn: 'সাধারণ শিক্ষার পাশাপাশি ইসলামি শিক্ষায় সুষম পাঠ্যক্রম।',
      en: 'A balanced curriculum combining general studies with Islamic education.',
    },
    details: [
      {
        bn: 'আলিয়া মাদ্রাসায় আরবি, বাংলা, ইংরেজি ও গণিতসহ সুষম পাঠ্যক্রম অনুসরণ করা হয়।',
        en: 'The Alia Madrasa follows a balanced curriculum including Arabic, Bangla, English and mathematics.',
      },
    ],
    historyLine: {
      bn: '১৯৫৯ সালে ফান্দাউক মদিনাতুল উলুম আলিয়া মাদরাসা প্রতিষ্ঠিত হয়।',
      en: 'Fandauk Madinat-ul-Ulum Alia Madrasa was founded in 1959.',
    },
    classesList: [
      { bn: 'প্রাথমিক স্তর', en: 'Primary level' },
      { bn: 'মাধ্যমিক স্তর', en: 'Secondary level' },
      { bn: 'উচ্চমাধ্যমিক স্তর', en: 'Higher secondary level' },
    ],
    classesVerify: true,
    contactNote: {
      bn: 'বিস্তারিত তথ্যের জন্য দরবারের কেন্দ্রীয় অফিসে যোগাযোগ করুন।',
      en: 'For details, please contact the Darbar’s central office.',
    },
  },
  {
    slug: 'other-institutions',
    name: { bn: 'অন্যান্য প্রতিষ্ঠান', en: 'Other Institutions' },
    summary: {
      bn: 'দরবারের অন্যান্য শিক্ষা ও সেবামূলক উদ্যোগের বিবরণ এখানে থাকবে।',
      en: 'Details of the Darbar’s other educational and service initiatives will appear here.',
    },
    details: [
      {
        bn: 'দরবারের অধীনে পরিচালিত অন্যান্য প্রতিষ্ঠানসমূহের তথ্য এই পৃষ্ঠায় ধারাবাহিকভাবে যুক্ত হবে।',
        en: 'Information about the Darbar’s other institutions will be added to this page in due course.',
      },
    ],
    historyLine: {
      bn: 'দরবারের অন্যান্য প্রতিষ্ঠানসমূহের ইতিহাস ধারাবাহিকভাবে যুক্ত হবে।',
      en: 'The history of the Darbar’s other institutions will be added in due course.',
    },
    classesList: [],
    classesVerify: true,
    contactNote: {
      bn: 'বিস্তারিত তথ্যের জন্য দরবারের কেন্দ্রীয় অফিসে যোগাযোগ করুন।',
      en: 'For details, please contact the Darbar’s central office.',
    },
  },
];

export async function getInstitutions(): Promise<Institution[]> {
  return institutions;
}

export async function getInstitutionBySlug(
  slug: string,
): Promise<Institution | null> {
  return institutions.find((i) => i.slug === slug) ?? null;
}
