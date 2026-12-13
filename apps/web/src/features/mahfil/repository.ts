import { getNextMahfil } from './mock';
import type { Mahfil } from './types';

/** Data seam (final plan §7): pages import this repository, never mock.ts. */
export interface MahfilRepository {
  next(): Promise<Mahfil | null>;
}

export const mahfilRepository: MahfilRepository = {
  next: getNextMahfil,
};
