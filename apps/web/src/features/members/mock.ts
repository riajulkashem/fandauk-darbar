import type { ComplexProject } from './types';

/**
 * Sample complex projects (UI phase) behind the members repository seam.
 * Names are placeholders flagged `verify` until the Darbar confirms the
 * real project list (final plan §5.11/§12).
 */
export async function getComplexProjects(): Promise<ComplexProject[]> {
  return [
    {
      id: 'complex-building',
      verify: true,
      name: {
        bn: 'কমপ্লেক্স ভবন প্রকল্প',
        en: 'Complex building project',
      },
    },
    {
      id: 'madrasa-development',
      verify: true,
      name: {
        bn: 'মাদ্রাসা উন্নয়ন প্রকল্প',
        en: 'Madrasa development project',
      },
    },
    {
      id: 'library-project',
      verify: true,
      name: {
        bn: 'পাঠাগার প্রকল্প',
        en: 'Library project',
      },
    },
    {
      id: 'orphan-fund-project',
      verify: true,
      name: {
        bn: 'এতিম তহবিল প্রকল্প',
        en: 'Orphan fund project',
      },
    },
  ];
}
