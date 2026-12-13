import {
  getMahfilBySlotId,
  getMahfils,
  getNextMahfil,
  type MahfilListFilter,
} from './mock';
import type { Mahfil } from './types';

export type { MahfilListFilter };

/** Data seam (final plan §7): pages import this repository, never mock.ts. */
export interface MahfilRepository {
  next(): Promise<Mahfil | null>;
  list(filter?: MahfilListFilter): Promise<Mahfil[]>;
  bySlotId(slotId: string): Promise<Mahfil | null>;
}

export const mahfilRepository: MahfilRepository = {
  next: getNextMahfil,
  list: getMahfils,
  bySlotId: getMahfilBySlotId,
};
