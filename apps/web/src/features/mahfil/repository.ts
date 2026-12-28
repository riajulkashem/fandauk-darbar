import { apiJson, asList, withApiFallback } from '@/lib/api';
import {
  getMahfilBySlotId,
  getMahfils,
  getNextMahfil,
  type MahfilListFilter,
} from './mock';
import type { Mahfil } from './types';

export type { MahfilListFilter };

/** Data seam: API when NEXT_PUBLIC_USE_API=1, mock demo data otherwise. */
export interface MahfilRepository {
  next(): Promise<Mahfil | null>;
  list(filter?: MahfilListFilter): Promise<Mahfil[]>;
  bySlotId(slotId: string): Promise<Mahfil | null>;
}

interface ApiMahfil {
  code: string;
  slot_code: string | null;
  title_bn: string;
  title_en: string;
  type: Mahfil['type'];
  district_code: string;
  district_bn: string;
  district_en: string;
  date: string;
  venue_bn: string;
  venue_en: string;
  time_label: string;
  desc_bn?: string;
  desc_en?: string;
  status: Mahfil['status'];
  verify: boolean;
}

function mapMahfil(m: ApiMahfil): Mahfil {
  return {
    id: m.code,
    slotId: m.slot_code ?? undefined,
    title: { bn: m.title_bn, en: m.title_en },
    type: m.type,
    districtId: m.district_code,
    districtLabel: { bn: m.district_bn, en: m.district_en },
    dateISO: m.date,
    venue: { bn: m.venue_bn, en: m.venue_en },
    timeLabel: m.time_label,
    description:
      m.desc_bn || m.desc_en
        ? { bn: m.desc_bn ?? '', en: m.desc_en ?? '' }
        : undefined,
    status: m.status,
    verify: m.verify || undefined,
  };
}

async function listFromApi(filter: MahfilListFilter = {}): Promise<Mahfil[]> {
  const data = await apiJson<unknown>('/api/v1/mahfil/mahfils/?page_size=200');
  return asList<ApiMahfil>(data)
    .map(mapMahfil)
    .filter((m) => !filter.type || m.type === filter.type)
    .filter((m) => !filter.districtId || m.districtId === filter.districtId)
    .filter((m) => !filter.year || m.dateISO.startsWith(filter.year))
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO));
}

export const mahfilRepository: MahfilRepository = {
  list: (filter) =>
    withApiFallback(() => listFromApi(filter), () => getMahfils(filter)),
  async next() {
    const all = await this.list();
    return (
      all.find((m) => m.status === 'open') ??
      all.find((m) => m.status !== 'completed') ??
      (await getNextMahfil())
    );
  },
  async bySlotId(slotId) {
    return withApiFallback(async () => {
      const all = await listFromApi();
      return all.find((m) => m.slotId === slotId) ?? null;
    }, () => getMahfilBySlotId(slotId));
  },
};
