import { apiJson, asList, withApiFallback } from '@/lib/api';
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
  CmsPage,
  ContactInfo,
  HistoryEntry,
  Notice,
} from './types';

/**
 * Data seam: API when NEXT_PUBLIC_USE_API=1, mock demo data otherwise.
 * Pages import this repository, never mock.ts.
 */
export interface NoticeRepository {
  list(): Promise<Notice[]>;
  latest(limit?: number): Promise<Notice[]>;
  byInstitution(slug: string): Promise<Notice[]>;
  bySlug(slug: string): Promise<Notice | null>;
}

interface ApiNotice {
  slug: string;
  date?: string | null;
  category: Notice['category'];
  title_bn: string;
  title_en: string;
  body_bn: string;
  body_en: string;
  date_label_bn: string;
  date_label_en: string;
  pinned: boolean;
  institution_slug: string | null;
  attachments?: Array<{ label: Record<Locale, string>; href: string }>;
}

function mapNotice(n: ApiNotice): Notice {
  return {
    id: n.slug,
    slug: n.slug,
    dateISO: n.date ?? undefined,
    category: n.category,
    title: { bn: n.title_bn, en: n.title_en },
    body: { bn: n.body_bn, en: n.body_en },
    dateLabel: { bn: n.date_label_bn, en: n.date_label_en },
    pinned: n.pinned,
    institutionSlug: n.institution_slug ?? undefined,
    attachments: n.attachments?.length ? n.attachments : undefined,
  };
}

async function noticesFromApi(): Promise<Notice[]> {
  const data = await apiJson<unknown>('/api/v1/content/notices/?page_size=200');
  return asList<ApiNotice>(data).map(mapNotice);
}

const noticeApi: NoticeRepository = {
  list: () => withApiFallback(noticesFromApi, getAllNotices),
  async latest(limit = 3) {
    return (await this.list()).slice(0, limit);
  },
  async byInstitution(slug) {
    return withApiFallback(
      async () => (await noticesFromApi()).filter((n) => n.institutionSlug === slug),
      () => getNoticesByInstitution(slug),
    );
  },
  bySlug: (slug) =>
    withApiFallback(async () => {
      try {
        const n = await apiJson<ApiNotice>(
          `/api/v1/content/notices/${encodeURIComponent(slug)}/`,
        );
        return mapNotice(n);
      } catch {
        const all = await noticesFromApi();
        return all.find((x) => x.slug === slug) ?? null;
      }
    }, () => getNoticeBySlug(slug)),
};

export interface ContentRepository {
  notices: NoticeRepository;
  about: () => Promise<AboutContent>;
  history: () => Promise<HistoryEntry[]>;
  contact: () => Promise<ContactInfo>;
  homeIntro: () => Promise<Record<Locale, string>>;
  /** Published CMS page by slug, or null (drafts/missing never leak). */
  pageBySlug: (slug: string) => Promise<CmsPage | null>;
}

export const contentRepository: ContentRepository = {
  notices: noticeApi,
  about: () =>
    withApiFallback(
      () => apiJson<AboutContent>('/api/v1/content/about/'),
      getAboutContent,
    ),
  history: () =>
    withApiFallback(
      () => apiJson<HistoryEntry[]>('/api/v1/content/history/'),
      getHistoryEntries,
    ),
  contact: () =>
    withApiFallback(
      () => apiJson<ContactInfo>('/api/v1/content/contact-info/'),
      getContactInfo,
    ),
  homeIntro: () =>
    withApiFallback(
      () => apiJson<Record<Locale, string>>('/api/v1/content/home-intro/'),
      getHomeIntro,
    ),
  pageBySlug: (slug) =>
    withApiFallback(async () => {
      try {
        const p = await apiJson<{
          slug: string;
          title_bn: string;
          title_en: string;
          body_bn: string;
          body_en: string;
          status: string;
          updated_at?: string;
        }>(`/api/v1/content/pages/${encodeURIComponent(slug)}/`);
        if (p.status !== 'published') return null;
        return {
          slug: p.slug,
          title: { bn: p.title_bn, en: p.title_en },
          body: { bn: p.body_bn, en: p.body_en },
          status: 'published' as const,
          updatedAt: p.updated_at,
        };
      } catch {
        return null;
      }
    }, async () => null),
};

// Retained for callers that imported the mock-shaped helpers directly.
export { getLatestNotices };
