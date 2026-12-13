import { getUpcomingActivities, getUpcomingSafars } from './mock';
import type { Activity, SafarTrip } from './types';

/** Data seam (final plan §7): pages import this repository, never mock.ts. */
export interface ActivitiesRepository {
  upcoming(): Promise<Activity[]>;
  safars(): Promise<SafarTrip[]>;
}

export const activitiesRepository: ActivitiesRepository = {
  upcoming: getUpcomingActivities,
  safars: getUpcomingSafars,
};
