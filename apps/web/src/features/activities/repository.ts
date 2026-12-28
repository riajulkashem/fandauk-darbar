import { apiJson, asList, withApiFallback } from '@/lib/api';
import { getActivities, getSafarBySlug, getSafars } from './mock';
import type { Activity, SafarTrip } from './types';

/** Data seam: API when NEXT_PUBLIC_USE_API=1, mock demo data otherwise. */
export interface ActivitiesRepository {
  upcoming(): Promise<Activity[]>;
  safars(): Promise<SafarTrip[]>;
  safarBySlug(slug: string): Promise<SafarTrip | null>;
}

interface ApiActivity {
  code: string;
  category: Activity['category'];
  title_bn: string;
  title_en: string;
  date_label_bn: string;
  date_label_en: string;
  venue_bn: string;
  venue_en: string;
  recurrence_bn: string;
  recurrence_en: string;
  date?: string | null;
  description_bn?: string;
  description_en?: string;
  cover_url?: string | null;
  status?: Activity['status'];
}

interface ApiSafarTrip {
  id: number;
  slug: string;
  destination_bn: string;
  destination_en: string;
  date_label_bn: string;
  date_label_en: string;
  route_label_bn: string;
  route_label_en: string;
  cost_label_bn: string;
  cost_label_en: string;
  seats_label_bn: string;
  seats_label_en: string;
  note_bn: string;
  note_en: string;
  itinerary?: Array<{ d?: { bn?: string; en?: string }; t?: { bn?: string; en?: string } }>;
  status: SafarTrip['status'];
  verify: boolean;
  start_date?: string | null;
  end_date?: string | null;
  cost_amount?: string | null;
  capacity?: number | null;
  meeting_point_bn?: string;
  meeting_point_en?: string;
  cover_url?: string | null;
  registered_count?: number;
  collected?: string;
}

const mapActivity = (a: ApiActivity): Activity => ({
  id: a.code,
  category: a.category,
  title: { bn: a.title_bn, en: a.title_en },
  dateLabel: { bn: a.date_label_bn, en: a.date_label_en },
  venue: { bn: a.venue_bn, en: a.venue_en },
  recurrenceLabel: a.recurrence_bn ? { bn: a.recurrence_bn, en: a.recurrence_en } : undefined,
  dateISO: a.date ?? undefined,
  description: a.description_bn || a.description_en
    ? { bn: a.description_bn ?? '', en: a.description_en ?? '' }
    : undefined,
  coverImageUrl: a.cover_url ?? undefined,
  status: a.status,
});

const mapTrip = (t: ApiSafarTrip): SafarTrip => ({
  id: String(t.id),
  slug: t.slug,
  destination: { bn: t.destination_bn, en: t.destination_en },
  dateLabel: { bn: t.date_label_bn, en: t.date_label_en },
  routeLabel: { bn: t.route_label_bn, en: t.route_label_en },
  costLabel: { bn: t.cost_label_bn, en: t.cost_label_en },
  seatsLabel: { bn: t.seats_label_bn, en: t.seats_label_en },
  note: { bn: t.note_bn, en: t.note_en },
  itinerary: (t.itinerary ?? [])
    .filter((step) => step && (step.d?.bn || step.d?.en || step.t?.bn || step.t?.en))
    .map((step) => ({
      d: { bn: step.d?.bn ?? '', en: step.d?.en ?? '' },
      t: { bn: step.t?.bn ?? '', en: step.t?.en ?? '' },
    })),
  status: t.status,
  verify: t.verify || undefined,
  startDateISO: t.start_date ?? undefined,
  endDateISO: t.end_date ?? undefined,
  costAmount: t.cost_amount != null ? Number(t.cost_amount) : undefined,
  capacity: t.capacity ?? undefined,
  meetingPoint: t.meeting_point_bn || t.meeting_point_en
    ? { bn: t.meeting_point_bn ?? '', en: t.meeting_point_en ?? '' }
    : undefined,
  coverImageUrl: t.cover_url ?? undefined,
  registeredCount: t.registered_count,
  collected: t.collected != null ? Number(t.collected) : undefined,
});

export const activitiesRepository: ActivitiesRepository = {
  upcoming: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>('/api/v1/activities/activities/?page_size=200');
      return asList<ApiActivity>(data).map(mapActivity);
    }, getActivities),
  safars: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>('/api/v1/safar/trips/?page_size=200');
      return asList<ApiSafarTrip>(data).map(mapTrip);
    }, getSafars),
  safarBySlug: (slug) =>
    withApiFallback(async () => {
      const t = await apiJson<ApiSafarTrip>(`/api/v1/safar/trips/${encodeURIComponent(slug)}/`);
      return mapTrip(t);
    }, () => getSafarBySlug(slug)),
};
