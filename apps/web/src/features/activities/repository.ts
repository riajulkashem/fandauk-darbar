import { getActivities, getSafarBySlug, getSafars } from './mock';
import type { Activity, SafarTrip } from './types';

/** Data seam (final plan §7): pages import this repository, never mock.ts. */
export interface ActivitiesRepository {
  upcoming(): Promise<Activity[]>;
  safars(): Promise<SafarTrip[]>;
  safarBySlug(slug: string): Promise<SafarTrip | null>;
}

export const activitiesRepository: ActivitiesRepository = {
  upcoming: getActivities,
  safars: getSafars,
  safarBySlug: getSafarBySlug,
};
