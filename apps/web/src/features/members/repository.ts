import { apiJson, asList, withApiFallback } from '@/lib/api';
import { getComplexProjects } from './mock';
import type { ComplexProject } from './types';

/** Data seam: API when NEXT_PUBLIC_USE_API=1, mock demo data otherwise. */
export interface MembersRepository {
  complexProjects(): Promise<ComplexProject[]>;
}

interface ApiProject {
  id: number;
  code: string;
  name_bn: string;
  name_en: string;
  verify: boolean;
}

export const membersRepository: MembersRepository = {
  complexProjects: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>('/api/v1/members/projects/?page_size=200');
      return asList<ApiProject>(data).map((p) => ({
        id: p.code,
        pk: p.id,
        name: { bn: p.name_bn, en: p.name_en },
        verify: p.verify,
      }));
    }, getComplexProjects),
};
