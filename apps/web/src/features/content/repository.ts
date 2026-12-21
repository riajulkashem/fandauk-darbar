import { apiJson, asList, withApiFallback } from '@/lib/api';
import type { Locale } from '@/i18n/routing';
import {
  getAboutContent,
  getAllArticles,
  getAllNotices,
  getArticleBySlug,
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
  LeadershipEntry,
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
  kind?: Notice['kind'];
  status?: Notice['status'];
  date?: string | null;
  category: Notice['category'];
  title_bn: string;
  title_en: string;
  body_bn: string;
  body_en: string;
  excerpt_bn?: string;
  excerpt_en?: string;
  date_label_bn: string;
  date_label_en: string;
  pinned: boolean;
  institution_slug: string | null;
  attachments?: Array<{ label: Record<Locale, string>; href: string }>;
  cover_image?: number | null;
  cover_url?: string | null;
  author_name?: string;
  published_at?: string | null;
  expires_at?: string | null;
  seo_title_bn?: string;
  seo_title_en?: string;
  seo_description_bn?: string;
  seo_description_en?: string;
  seo_image_url?: string | null;
  tags?: Array<{ slug: string; name_bn: string; name_en: string }>;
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
    kind: n.kind,
    status: n.status,
    excerpt: n.excerpt_bn || n.excerpt_en
      ? { bn: n.excerpt_bn ?? '', en: n.excerpt_en ?? '' }
      : undefined,
    coverImageId: n.cover_image ?? undefined,
    coverImageUrl: n.cover_url ?? undefined,
    authorName: n.author_name || undefined,
    publishedAt: n.published_at ?? undefined,
    expiresAt: n.expires_at ?? undefined,
    seoTitle:
      n.seo_title_bn || n.seo_title_en
        ? { bn: n.seo_title_bn ?? '', en: n.seo_title_en ?? '' }
        : undefined,
    seoDescription:
      n.seo_description_bn || n.seo_description_en
        ? { bn: n.seo_description_bn ?? '', en: n.seo_description_en ?? '' }
        : undefined,
    seoImageUrl: n.seo_image_url ?? undefined,
    tags: n.tags?.length
      ? n.tags.map((tg) => ({
          slug: tg.slug,
          name: { bn: tg.name_bn || tg.slug, en: tg.name_en || tg.slug },
        }))
      : undefined,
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

export interface ArticleRepository {
  list: (kind?: Notice['kind']) => Promise<Notice[]>;
  bySlug: (slug: string) => Promise<Notice | null>;
}

async function articlesFromApi(kind?: Notice['kind']): Promise<Notice[]> {
  const qs = kind ? `?kind=${encodeURIComponent(kind)}&page_size=200` : '?page_size=200';
  const data = await apiJson<unknown>(`/api/v1/content/articles/${qs}`);
  return asList<ApiNotice>(data).map(mapNotice);
}

const articleApi: ArticleRepository = {
  list: (kind = 'blog') =>
    withApiFallback(() => articlesFromApi(kind), getAllArticles),
  bySlug: (slug) =>
    withApiFallback(async () => {
      try {
        return mapNotice(
          await apiJson<ApiNotice>(
            `/api/v1/content/articles/${encodeURIComponent(slug)}/`,
          ),
        );
      } catch {
        return null;
      }
    }, () => getArticleBySlug(slug)),
};

interface ApiPage {
  slug: string;
  title_bn: string;
  title_en: string;
  body_bn: string;
  body_en: string;
  excerpt_bn?: string;
  excerpt_en?: string;
  status: string;
  template?: string;
  cover_image?: number | null;
  cover_url?: string | null;
  author_name?: string;
  published_at?: string | null;
  expires_at?: string | null;
  seo_title_bn?: string;
  seo_title_en?: string;
  seo_description_bn?: string;
  seo_description_en?: string;
  seo_image_url?: string | null;
  updated_at?: string;
}

function mapPage(p: ApiPage): CmsPage {
  return {
    slug: p.slug,
    title: { bn: p.title_bn, en: p.title_en },
    body: { bn: p.body_bn, en: p.body_en },
    excerpt: p.excerpt_bn || p.excerpt_en
      ? { bn: p.excerpt_bn ?? '', en: p.excerpt_en ?? '' }
      : undefined,
    status: p.status === 'published' ? 'published' : 'draft',
    updatedAt: p.updated_at,
    template: p.template,
    coverImageId: p.cover_image ?? undefined,
    coverImageUrl: p.cover_url ?? undefined,
    authorName: p.author_name || undefined,
    publishedAt: p.published_at ?? undefined,
    expiresAt: p.expires_at ?? undefined,
    seoTitle:
      p.seo_title_bn || p.seo_title_en
        ? { bn: p.seo_title_bn ?? '', en: p.seo_title_en ?? '' }
        : undefined,
    seoDescription:
      p.seo_description_bn || p.seo_description_en
        ? { bn: p.seo_description_bn ?? '', en: p.seo_description_en ?? '' }
        : undefined,
    seoImageUrl: p.seo_image_url ?? undefined,
  };
}

export interface ContentRepository {
  notices: NoticeRepository;
  articles: ArticleRepository;
  /** Published CMS pages (sitemap/discovery). API-gated server-side. */
  pages: () => Promise<CmsPage[]>;
  about: () => Promise<AboutContent>;
  /** Typed leadership rows (API) with composite-JSON fallback. */
  leadership: () => Promise<LeadershipEntry[]>;
  history: () => Promise<HistoryEntry[]>;
  contact: () => Promise<ContactInfo>;
  homeIntro: () => Promise<Record<Locale, string>>;
  /** Published CMS page by slug, or null (drafts/missing never leak). */
  pageBySlug: (slug: string) => Promise<CmsPage | null>;
}

export const contentRepository: ContentRepository = {
  notices: noticeApi,
  articles: articleApi,
  pages: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>('/api/v1/content/pages/?page_size=200');
      return asList<ApiPage>(data).map(mapPage);
    }, async () => []),
  about: () =>
    withApiFallback(
      () => apiJson<AboutContent>('/api/v1/content/about/'),
      getAboutContent,
    ),
  leadership: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>(
        '/api/v1/content/leadership/?page_size=100',
      );
      const rows = asList<{
        name_bn: string; name_en: string; role_bn: string; role_en: string;
        photo_url?: string | null; bio_bn?: string; bio_en?: string;
        quote_bn?: string; quote_en?: string; verify?: boolean;
      }>(data);
      if (rows.length) {
        return rows.map((r) => ({
          name: { bn: r.name_bn, en: r.name_en },
          role: { bn: r.role_bn, en: r.role_en },
          verify: Boolean(r.verify),
          photoUrl: r.photo_url ?? undefined,
          bio: r.bio_bn || r.bio_en ? { bn: r.bio_bn ?? '', en: r.bio_en ?? '' } : undefined,
          quote: r.quote_bn || r.quote_en ? { bn: r.quote_bn ?? '', en: r.quote_en ?? '' } : undefined,
        }));
      }
      const about = await apiJson<AboutContent>('/api/v1/content/about/');
      return about.leadership;
    }, async () => (await getAboutContent()).leadership),
  history: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>(
        '/api/v1/content/history-entries/?page_size=100',
      );
      const rows = asList<{
        date_label_bn: string; date_label_en: string;
        title_bn: string; title_en: string; body_bn: string; body_en: string;
        verify?: boolean;
      }>(data);
      if (rows.length) {
        return rows.map((r, i) => ({
          id: `history-${i}`,
          dateLabel: { bn: r.date_label_bn, en: r.date_label_en },
          title: { bn: r.title_bn, en: r.title_en },
          body: { bn: r.body_bn, en: r.body_en },
          verify: r.verify || undefined,
        }));
      }
      return apiJson<HistoryEntry[]>('/api/v1/content/history/');
    }, getHistoryEntries),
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
        const p = await apiJson<ApiPage>(
          `/api/v1/content/pages/${encodeURIComponent(slug)}/`,
        );
        // Server now gates drafts, but keep the client-side guard too.
        if (p.status !== 'published') return null;
        const page = mapPage(p);
        page.status = 'published';
        return page;
      } catch {
        return null;
      }
    }, async () => null),
};

// Retained for callers that imported the mock-shaped helpers directly.
export { getLatestNotices };
