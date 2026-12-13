import type { Institution } from './types';

/** Sample data (UI phase). Phase 3: swap body for an API fetch. [VERIFY] profiles. */
export async function getInstitutions(): Promise<Institution[]> {
  return [
    {
      slug: 'hafizi-madrasa',
      name: { bn: 'হাফিজী মাদ্রাসা', en: 'Hafizi Madrasa' },
      summary: {
        bn: 'কুরআন হিফজ ও প্রাথমিক শিক্ষা — এতিম ও শিক্ষার্থীদের আবাসিক সুবিধাসহ।',
        en: 'Quran memorization and primary education, with residential facilities for orphans and students.',
      },
    },
    {
      slug: 'alia-madrasa',
      name: { bn: 'আলিয়া মাদ্রাসা', en: 'Alia Madrasa' },
      summary: {
        bn: 'সাধারণ শিক্ষার পাশাপাশি ইসলামি শিক্ষায় সুষম পাঠ্যক্রম।',
        en: 'A balanced curriculum combining general studies with Islamic education.',
      },
    },
    {
      slug: 'other-institutions',
      name: { bn: 'অন্যান্য প্রতিষ্ঠান', en: 'Other Institutions' },
      summary: {
        bn: 'দরবারের অন্যান্য শিক্ষা ও সেবামূলক উদ্যোগের বিবরণ এখানে থাকবে।',
        en: 'Details of the Darbar’s other educational and service initiatives will appear here.',
      },
    },
  ];
}
