import type { Institution } from './types';

/** Sample data (UI phase). Phase 3: swap bodies for API fetches. [VERIFY] profiles. */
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
        bn: 'আলিয়া মাদ্রাসায় আরবি, বাংলা, ইংরেজি ও গণিতসহ সুষম পাঠ্যক্রম অনুসরণ করা হয়। [VERIFY — শ্রেণি ও পাঠক্রমের বিবরণ যুক্ত হবে।]',
        en: 'The Alia Madrasa follows a balanced curriculum including Arabic, Bangla, English and mathematics. [VERIFY — class and curriculum details to be added.]',
      },
    ],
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
