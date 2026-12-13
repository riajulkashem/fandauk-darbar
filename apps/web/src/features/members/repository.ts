import { getComplexProjects } from './mock';
import type { ComplexProject } from './types';

/** Data seam (final plan §7): pages import this repository, never mock.ts. */
export interface MembersRepository {
  complexProjects(): Promise<ComplexProject[]>;
}

export const membersRepository: MembersRepository = {
  complexProjects: getComplexProjects,
};
