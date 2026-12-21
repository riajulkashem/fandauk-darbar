/**
 * Adapters from the feature repositories (API mode) to the template
 * section shapes in lib/template-data.ts. Template sections accept
 * these as props; in mock mode pages pass nothing and the sections
 * render the exact template constants, unchanged.
 */
import type { Activity, SafarTrip } from '@/features/activities/types';
import type { AboutContent, HistoryEntry } from '@/features/content/types';
import type { Album } from '@/features/gallery/types';
import type { Institution } from '@/features/institutions/types';
import type { Mahfil } from '@/features/mahfil/types';
import type { Notice as FeatureNotice } from '@/features/content/types';
import type {
  ACTIVITIES,
  EVENTS,
  GALLERY,
  INSTITUTIONS,
  NOTICES,
  PIRS,
  TIMELINE,
} from './template-data';

export type TplPir = (typeof PIRS)[number] & { photoUrl?: string };
export type TplTimeline = (typeof TIMELINE)[number];
export type TplEvent = (typeof EVENTS)[number];
export type TplNotice = (typeof NOTICES)[number];
export type TplInstitution = (typeof INSTITUTIONS)[number];
export type TplGalleryItem = (typeof GALLERY)[number];
export type TplActivity = (typeof ACTIVITIES)[number];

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
  news: 'mahfil',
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

const GALLERY_CAT: Record<Album['category'], TplGalleryItem['cat']> = {
  mahfil: 'mahfil',
  institution: 'madrasah',
  safar: 'heritage',
  other: 'welfare',
};

const GALLERY_ART: Record<string, TplGalleryItem['art']> = {
  emerald: 'mahfil',
  deep: 'dome',
  sand: 'madrasah',
  accent: 'zikr',
  paper: 'gate',
};

export function albumsToGallery(albums: Album[]): TplGalleryItem[] {
  return albums.flatMap((a) =>
    a.media.map((m) => ({
      id: `${a.id}:${m.id}`,
      cat: GALLERY_CAT[a.category],
      art: GALLERY_ART[m.tone] ?? 'mahfil',
      t: m.label,
      cap: { bn: '', en: '' },
    })),
  );
}

export function leadershipToPirs(
  about: AboutContent | { leadership: AboutContent['leadership'] },
): TplPir[] {
  return about.leadership.map((l) => ({
    gen: l.role,
    name: l.name,
    era: { bn: '', en: '' },
    bio: l.bio ?? { bn: '', en: '' },
    quote: l.quote ?? { bn: '', en: '' },
    photoUrl: l.photoUrl,
  }));
}

export function historyToTimeline(entries: HistoryEntry[]): TplTimeline[] {
  return entries.map((e) => ({
    y: e.dateLabel.bn,
    ye: e.dateLabel.en,
    t: e.title,
    d: e.body,
  }));
}

export function activitiesToTpl(
  activities: Activity[],
  safars: SafarTrip[],
): TplActivity[] {
  const fromSafars: TplActivity[] = safars.map((s) => ({
    slug: s.slug,
    type: 'safar',
    t: s.destination,
    when: s.dateLabel,
    region: s.routeLabel,
    seats: s.seatsLabel,
    d: s.note,
    it: [],
  }));
  const fromActivities: TplActivity[] = activities.map((a) => ({
    slug: a.id,
    type: a.category === 'recurring' ? 'camp' : 'dawah',
    t: a.title,
    when: a.dateLabel,
    region: a.venue,
    seats: { bn: '', en: '' },
    d: a.recurrenceLabel ?? { bn: '', en: '' },
    it: [],
  }));
  return [...fromSafars, ...fromActivities];
}
