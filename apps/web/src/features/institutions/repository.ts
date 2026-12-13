import { getInstitutionBySlug, getInstitutions } from './mock';
import type { Institution } from './types';

/** Data seam (final plan §7): pages import this repository, never mock.ts. */
export interface InstitutionRepository {
  list(): Promise<Institution[]>;
  bySlug(slug: string): Promise<Institution | null>;
}

export const institutionRepository: InstitutionRepository = {
  list: getInstitutions,
  bySlug: getInstitutionBySlug,
};
