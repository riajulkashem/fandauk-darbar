import type { Locale } from '@/i18n/routing';
import {
  getAboutContent,
  getAllNotices,
  getContactInfo,
  getHistoryEntries,
  getHomeIntro,
  getLatestNotices,
  getNoticeBySlug,
  getNoticesByInstitution,
} from './mock';
import type {
  AboutContent,
  ContactInfo,
  HistoryEntry,
  Notice,
} from './types';

/**
 * Data seam (final plan §7): pages import this repository, never mock.ts.
 * Phase 3 replaces mock bodies with apiFetch — callers do not change.
 */
export interface NoticeRepository {
  list(): Promise<Notice[]>;
  latest(limit?: number): Promise<Notice[]>;
  byInstitution(slug: string): Promise<Notice[]>;
  bySlug(slug: string): Promise<Notice | null>;
}

export const noticeRepository: NoticeRepository = {
  list: getAllNotices,
  latest: getLatestNotices,
  byInstitution: getNoticesByInstitution,
  bySlug: getNoticeBySlug,
};

export interface ContentRepository {
  notices: NoticeRepository;
  about: () => Promise<AboutContent>;
  history: () => Promise<HistoryEntry[]>;
  contact: () => Promise<ContactInfo>;
  homeIntro: () => Promise<Record<Locale, string>>;
}

export const contentRepository: ContentRepository = {
  notices: noticeRepository,
  about: getAboutContent,
  history: getHistoryEntries,
  contact: getContactInfo,
  homeIntro: getHomeIntro,
};
