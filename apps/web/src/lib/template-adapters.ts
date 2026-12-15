/**
 * Adapters from the feature repositories (API mode) to the template
 * section shapes in lib/template-data.ts. Template sections accept
 * these as props; in mock mode pages pass nothing and the sections
 * render the exact template constants, unchanged.
 */
import type { Institution } from '@/features/institutions/types';
import type { Mahfil } from '@/features/mahfil/types';
import type { Notice as FeatureNotice } from '@/features/content/types';
import type { EVENTS, INSTITUTIONS, NOTICES } from './template-data';

export type TplEvent = (typeof EVENTS)[number];
export type TplNotice = (typeof NOTICES)[number];
export type TplInstitution = (typeof INSTITUTIONS)[number];

const EVENT_CAT: Record<Mahfil['type'], TplEvent['cat']> = {
  annual: 'annual',
  monthly: 'monthly',
  weekly: 'urs',
  other: 'seminar',
};

export function mahfilsToEvents(mahfils: Mahfil[]): TplEvent[] {
  return mahfils
    .filter((m) => m.status !== 'completed')
    .map((m) => ({
      id: m.id,
      cat: EVENT_CAT[m.type],
      date: m.dateISO,
      t: m.title,
      venue: m.venue,
      time: { bn: m.timeLabel, en: m.timeLabel },
      d: { bn: '', en: '' },
    }));
}

const NOTICE_CAT: Record<FeatureNotice['category'], TplNotice['cat']> = {
  mahfil: 'mahfil',
  madrasa: 'admission',
  meeting: 'welfare',
  general: 'welfare',
};

export function noticesToTpl(notices: FeatureNotice[]): TplNotice[] {
  return notices.map((n) => ({
    slug: n.slug,
    cat: NOTICE_CAT[n.category],
    date: n.dateISO ?? '',
    t: n.title,
    b: { bn: [n.body.bn], en: [n.body.en] },
  }));
}

export function noticeToTpl(n: FeatureNotice): TplNotice {
  return noticesToTpl([n])[0];
}

const INSTITUTION_FUND: Record<string, TplInstitution['fund']> = {
  'hafizi-madrasa': 'madrasah',
  'alia-madrasa': 'madrasah',
  'other-institutions': 'medical',
};

const INSTITUTION_ICON: Record<string, string> = {
  'hafizi-madrasa': 'book',
  'alia-madrasa': 'book',
  'other-institutions': 'heart',
};

export function institutionsToTpl(items: Institution[]): TplInstitution[] {
  return items.map((i) => {
    const year = i.historyLine.en.match(/\d{4}/)?.[0] ?? '';
    return {
      slug: i.slug,
      fund: INSTITUTION_FUND[i.slug] ?? 'madrasah',
      icon: INSTITUTION_ICON[i.slug] ?? 'book',
      est: year,
      t: i.name,
      d: i.summary,
      long: i.details[0] ?? i.summary,
      stats: [],
      prog: {
        bn: i.classesList.map((c) => c.bn),
        en: i.classesList.map((c) => c.en),
      },
    };
  });
}

export function institutionToTpl(i: Institution): TplInstitution {
  return institutionsToTpl([i])[0];
}
