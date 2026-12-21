import { apiJson, asList, withApiFallback } from '@/lib/api';
import type { Locale } from '@/i18n/routing';
import { getInstitutionBySlug, getInstitutions } from './mock';
import type { Institution } from './types';

/** Data seam: API when NEXT_PUBLIC_USE_API=1, mock demo data otherwise. */
export interface InstitutionRepository {
  list(): Promise<Institution[]>;
  bySlug(slug: string): Promise<Institution | null>;
}

interface ApiInstitution {
  id?: number;
  slug: string;
  name_bn: string;
  name_en: string;
  summary_bn: string;
  summary_en: string;
  details: Array<Record<Locale, string>>;
  history_line_bn: string;
  history_line_en: string;
  classes_list: Array<Record<Locale, string>>;
  classes_verify: boolean;
  contact_note_bn: string;
  contact_note_en: string;
}

const mapInstitution = (i: ApiInstitution): Institution => ({
  slug: i.slug,
  pk: i.id,
  name: { bn: i.name_bn, en: i.name_en },
  summary: { bn: i.summary_bn, en: i.summary_en },
  details: i.details ?? [],
  historyLine: { bn: i.history_line_bn, en: i.history_line_en },
  classesList: i.classes_list ?? [],
  classesVerify: i.classes_verify,
  contactNote: { bn: i.contact_note_bn, en: i.contact_note_en },
});

async function listFromApi(): Promise<Institution[]> {
  const data = await apiJson<unknown>('/api/v1/institutions/institutions/?page_size=200');
  return asList<ApiInstitution>(data).map(mapInstitution);
}

export const institutionRepository: InstitutionRepository = {
  list: () => withApiFallback(listFromApi, getInstitutions),
  bySlug: (slug) =>
    withApiFallback(async () => {
      const row = await apiJson<ApiInstitution>(
        `/api/v1/institutions/institutions/${encodeURIComponent(slug)}/`,
      );
      return mapInstitution(row);
    }, () => getInstitutionBySlug(slug)),
};
