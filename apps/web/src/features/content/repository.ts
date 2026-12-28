import { cache } from 'react';
import { apiJson, asList, withApiFallback } from '@/lib/api';
import type { Locale } from '@/i18n/routing';
import {
  getAboutContent,
  getAllArticles,
  getAllNotices,
  getArticleBySlug,
  getContactInfo,
  getHeroContent,
  getHistoryEntries,
  getHistorySectionContent,
  getHomeIntro,
  getLatestNotices,
  getContactSectionContent,
  getDonateSectionContent,
  getGalleryMediaContent,
  getLineageContent,
  getMahfilSectionContent,
  getMembershipSectionContent,
  getNoticeBySlug,
  getNoticesByInstitution,
  getSectionHeadingsContent,
} from './mock';
import type {
  AboutContent,
  CmsPage,
  ContactInfo,
  ContactSectionContent,
  GalleryMediaContent,
  HeroContent,
  HistoryEntry,
  HistorySectionContent,
  LeadershipEntry,
  LineageContent,
  MahfilSectionContent,
  MembershipSectionContent,
  Notice,
  SectionHeadingsContent,
} from './types';
import {
  DONATION_PURPOSE_IDS,
  type DonateSectionContent,
} from '@/features/donations/types';
import { HERO_CTA_HREFS } from './types';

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

/** Empty DB: contact-info returns {} — fill every field so consumers
 *  (Footer) never see undefined localized values. */
function mapContactInfo(c: Partial<ContactInfo>): ContactInfo {
  const localized = (v?: Record<Locale, string>) => ({
    bn: v?.bn ?? '',
    en: v?.en ?? '',
  });
  return {
    address: localized(c.address),
    phones: Array.isArray(c.phones) ? c.phones : [],
    phonesNeedVerification: Boolean(c.phonesNeedVerification),
    email: localized(c.email),
    officeHours: localized(c.officeHours),
    officeHoursNeedVerification: Boolean(c.officeHoursNeedVerification),
    mapQuery: c.mapQuery ?? '',
  };
}

/** Empty DB: hero returns {} — normalize to the full HeroContent shape
 *  (empty strings/lists; invalid CTA hrefs, stats, and routine times
 *  are dropped) so the Hero component never sees undefined. */
function mapHero(raw: Partial<HeroContent> | null | undefined): HeroContent {
  const pair = (v?: { bn?: string; en?: string } | null) => ({
    bn: typeof v?.bn === 'string' ? v.bn : '',
    en: typeof v?.en === 'string' ? v.en : '',
  });
  const hasPair = (v?: { bn?: string; en?: string } | null) =>
    Boolean(v?.bn?.trim() || v?.en?.trim());
  const allowedHrefs: readonly string[] = HERO_CTA_HREFS;
  const badges = raw?.badges ?? {};
  return {
    badges: {
      ...(hasPair(badges.location) ? { location: pair(badges.location) } : {}),
      ...(hasPair(badges.established)
        ? { established: pair(badges.established) }
        : {}),
    },
    title: pair(raw?.title),
    titleAccent: pair(raw?.titleAccent),
    subtitle: pair(raw?.subtitle),
    ctas: (Array.isArray(raw?.ctas) ? raw.ctas : [])
      .filter((c) => c && allowedHrefs.includes(c.href) && hasPair(c.label))
      .map((c) => ({
        label: pair(c.label),
        href: c.href,
        ...(c.primary ? { primary: true } : {}),
      })),
    stats: (Array.isArray(raw?.stats) ? raw.stats : [])
      .filter(
        (s) => s && Number.isFinite(Number(s.value)) && hasPair(s.label),
      )
      .map((s) => ({
        value: Number(s.value),
        ...(typeof s.suffix === 'string' && s.suffix ? { suffix: s.suffix } : {}),
        label: pair(s.label),
      })),
    routine: {
      title: pair(raw?.routine?.title),
      note: pair(raw?.routine?.note),
      items: (Array.isArray(raw?.routine?.items) ? raw.routine.items : [])
        .filter(
          (i) => i && /^\d{2}:\d{2}$/.test(i.time) && hasPair(i.name),
        )
        .map((i) => ({
          time: i.time,
          name: pair(i.name),
          desc: pair(i.desc),
          ...(hasPair(i.timeLabel) ? { timeLabel: pair(i.timeLabel) } : {}),
        })),
    },
    quotes: (Array.isArray(raw?.quotes) ? raw.quotes : [])
      .filter((q) => q && hasPair(q.text))
      .map((q) => ({ text: pair(q.text), author: pair(q.author) })),
  };
}

/** Empty DB: lineage returns {} — normalize to the full LineageContent
 *  shape (empty strings/lists; invalid stats and blank chain rows are
 *  dropped) so the About section never sees undefined. */
function mapLineage(raw: Partial<LineageContent> | null | undefined): LineageContent {
  const pair = (v?: { bn?: string; en?: string } | null) => ({
    bn: typeof v?.bn === 'string' ? v.bn : '',
    en: typeof v?.en === 'string' ? v.en : '',
  });
  const hasPair = (v?: { bn?: string; en?: string } | null) =>
    Boolean(v?.bn?.trim() || v?.en?.trim());
  return {
    heading: pair(raw?.heading),
    calligraphy: typeof raw?.calligraphy === 'string' ? raw.calligraphy : '',
    intro: pair(raw?.intro),
    stats: (Array.isArray(raw?.stats) ? raw.stats : [])
      .filter((s) => s && Number.isFinite(Number(s.value)) && hasPair(s.label))
      .map((s) => ({
        value: Number(s.value),
        ...(typeof s.suffix === 'string' && s.suffix ? { suffix: s.suffix } : {}),
        label: pair(s.label),
      })),
    shajrah: {
      button: pair(raw?.shajrah?.button),
      title: pair(raw?.shajrah?.title),
      subtitle: pair(raw?.shajrah?.subtitle),
      chain: (Array.isArray(raw?.shajrah?.chain) ? raw.shajrah.chain : [])
        .filter(hasPair)
        .map(pair),
      footnote: pair(raw?.shajrah?.footnote),
    },
  };
}

/** Empty DB: history-section returns {} — normalize the heading pair. */
function mapHistorySection(
  raw: Partial<HistorySectionContent> | null | undefined,
): HistorySectionContent {
  return {
    heading: {
      bn: typeof raw?.heading?.bn === 'string' ? raw.heading.bn : '',
      en: typeof raw?.heading?.en === 'string' ? raw.heading.en : '',
    },
  };
}

/** Empty DB: mahfil-section returns {} — normalize every label pair. */
function mapMahfilSection(
  raw: Partial<MahfilSectionContent> | null | undefined,
): MahfilSectionContent {
  const pair = (v?: { bn?: string; en?: string } | null) => ({
    bn: typeof v?.bn === 'string' ? v.bn : '',
    en: typeof v?.en === 'string' ? v.en : '',
  });
  return {
    heading: pair(raw?.heading),
    nextChip: pair(raw?.nextChip),
    passButton: pair(raw?.passButton),
    bookButton: pair(raw?.bookButton),
    cardPassButton: pair(raw?.cardPassButton),
    cardBookButton: pair(raw?.cardBookButton),
  };
}

/** Empty DB: donate-section returns {} — normalize (drop blank rows,
 *  invalid purposes and unknown art keys; `raised` is stripped so real
 *  progress always comes from public-totals). */
function mapDonateSection(
  raw: Partial<DonateSectionContent> | null | undefined,
): DonateSectionContent {  const pair = (v?: { bn?: string; en?: string } | null) => ({
    bn: typeof v?.bn === 'string' ? v.bn : '',
    en: typeof v?.en === 'string' ? v.en : '',
  });
  const hasPair = (v?: { bn?: string; en?: string } | null) =>
    Boolean(v?.bn?.trim() || v?.en?.trim());
  const art = (v: unknown): DonateSectionContent['funds'][number]['art'] =>
    v === 'book' || v === 'med' || v === 'users' ? v : 'heart';
  return {
    heading: pair(raw?.heading),
    funds: (Array.isArray(raw?.funds) ? raw.funds : [])
      .filter(
        (f) =>
          f &&
          DONATION_PURPOSE_IDS.includes(f.purpose) &&
          hasPair(f.name) &&
          Number.isFinite(Number(f.goal)),
      )
      .map((f) => ({
        purpose: f.purpose,
        fundCode: typeof f.fundCode === 'string' ? f.fundCode : '',
        name: pair(f.name),
        desc: pair(f.desc),
        goal: Number(f.goal),
        art: art(f.art),
      })),
    methods: (Array.isArray(raw?.methods) ? raw.methods : [])
      .filter(
        (m) =>
          m && typeof m.id === 'string' && m.id.trim() && typeof m.acct === 'string',
      )
      .map((m) => ({
        id: m.id,
        dot: typeof m.dot === 'string' ? m.dot : '#E2136E',
        acct: m.acct,
        label: pair(m.label),
      })),
  };
}

/** Shared pair helpers for the remaining section docs. */
function normPair(v?: { bn?: string; en?: string } | null): Record<Locale, string> {
  return {
    bn: typeof v?.bn === 'string' ? v.bn : '',
    en: typeof v?.en === 'string' ? v.en : '',
  };
}

function normPairHas(v?: { bn?: string; en?: string } | null): boolean {
  return Boolean(v?.bn?.trim() || v?.en?.trim());
}

function normPairList(
  list: Array<{ bn?: string; en?: string } | null> | null | undefined,
): Array<Record<Locale, string>> {
  return (Array.isArray(list) ? list : []).filter(normPairHas).map(normPair);
}

/** Empty DB: section-headings returns {} — normalize the five parts
 *  (institutions strip stats keep the hero-stat shape). */
function mapSectionHeadings(
  raw: Partial<SectionHeadingsContent> | null | undefined,
): SectionHeadingsContent {
  const stripStats = (Array.isArray(raw?.institutions?.stripStats)
    ? raw.institutions.stripStats
    : []
  )
    .filter((s) => s && Number.isFinite(Number(s.value)) && normPairHas(s.label))
    .map((s) => ({
      value: Number(s.value),
      ...(typeof s.suffix === 'string' && s.suffix ? { suffix: s.suffix } : {}),
      label: normPair(s.label),
    }));
  return {
    institutions: {
      heading: normPair(raw?.institutions?.heading),
      stripStats,
    },
    activities: { heading: normPair(raw?.activities?.heading) },
    gallery: { heading: normPair(raw?.gallery?.heading) },
    notices: { heading: normPair(raw?.notices?.heading) },
    tools: { heading: normPair(raw?.tools?.heading) },
  };
}
/** Empty DB: membership-section returns {} — normalize. */
function mapMembershipSection(
  raw: Partial<MembershipSectionContent> | null | undefined,
): MembershipSectionContent {
  return {
    heading: normPair(raw?.heading),
    intro: normPair(raw?.intro),
    duties: normPairList(raw?.duties),
    quotes: (Array.isArray(raw?.quotes) ? raw.quotes : [])
      .filter((q) => q && normPairHas(q.text))
      .map((q) => ({ text: normPair(q.text), author: normPair(q.author) })),
    chips: normPairList(raw?.chips),
    freeNote: normPair(raw?.freeNote),
  };
}
/** Empty DB: contact-section returns {} — normalize. */
function mapContactSection(
  raw: Partial<ContactSectionContent> | null | undefined,
): ContactSectionContent {
  return {
    heading: normPair(raw?.heading),
    road: normPairList(raw?.road),
    rail: normPairList(raw?.rail),
    etiquette: normPairList(raw?.etiquette),
  };
}
/** Empty DB: gallery-media returns {} — normalize (drop blank books
 *  and tracks; excerpt paragraphs keep their page structure). */
function mapGalleryMedia(
  raw: Partial<GalleryMediaContent> | null | undefined,
): GalleryMediaContent {
  const synth = (v: unknown): GalleryMediaContent['tracks'][number]['synth'] =>
    v === 'khwajegan' || v === 'noor' ? v : 'muraqaba';
  const strList = (v: unknown): string[] =>
    (Array.isArray(v) ? v : []).filter((p) => typeof p === 'string' && p.trim());
  return {
    booksTab: normPair(raw?.booksTab),
    audioTab: normPair(raw?.audioTab),
    books: (Array.isArray(raw?.books) ? raw.books : [])
      .filter((b) => b && normPairHas(b.title))
      .map((b) => ({
        title: normPair(b.title),
        author: normPair(b.author),
        year: typeof b.year === 'string' ? b.year : '',
        pages: Number.isFinite(Number(b.pages)) ? Number(b.pages) : 0,
        excerpts: (Array.isArray(b.excerpts) ? b.excerpts : [])
          .filter((ex) => ex && (strList(ex.bn).length || strList(ex.en).length))
          .map((ex) => ({ bn: strList(ex.bn), en: strList(ex.en) })),
      })),
    tracks: (Array.isArray(raw?.tracks) ? raw.tracks : [])
      .filter((tr) => tr && normPairHas(tr.title))
      .map((tr) => ({
        title: normPair(tr.title),
        desc: normPair(tr.desc),
        ...(typeof tr.fileUrl === 'string' && tr.fileUrl ? { fileUrl: tr.fileUrl } : {}),
        synth: synth(tr.synth),
      })),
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
  /** History section heading; empty-DB falls back to template defaults. */
  historySection: () => Promise<HistorySectionContent>;
  /** Mahfil section copy; empty-DB falls back to template defaults. */
  mahfilSection: () => Promise<MahfilSectionContent>;
  /** Donate section copy (fund cards, chips); raised never lives here. */
  donateSection: () => Promise<DonateSectionContent>;
  /** Headings for institutions/activities/gallery/notices/tools. */
  sectionHeadings: () => Promise<SectionHeadingsContent>;
  /** Membership section editorial column. */
  membershipSection: () => Promise<MembershipSectionContent>;
  /** Contact section travel/etiquette lists. */
  contactSection: () => Promise<ContactSectionContent>;
  /** Gallery books & audio (excerpts, tracks with recording URLs). */
  galleryMedia: () => Promise<GalleryMediaContent>;
  contact: () => Promise<ContactInfo>;
  homeIntro: () => Promise<Record<Locale, string>>;
  hero: () => Promise<HeroContent>;
  /** Lineage section doc; empty-DB falls back to template defaults. */
  lineage: () => Promise<LineageContent>;
  /** Published CMS page by slug, or null (drafts/missing never leak). */
  pageBySlug: (slug: string) => Promise<CmsPage | null>;
}

const rawContentRepository: ContentRepository = {
  notices: noticeApi,
  articles: articleApi,
  pages: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>('/api/v1/content/pages/?page_size=200');
      return asList<ApiPage>(data).map(mapPage);
    }, async () => []),
  about: () =>
    withApiFallback(
      async () => {
        // Empty DB: about returns {} — every section is an empty list.
        const a = await apiJson<Partial<AboutContent>>('/api/v1/content/about/');
        return {
          intro: a.intro ?? [],
          location: a.location ?? [],
          leadership: a.leadership ?? [],
          aims: a.aims ?? [],
          organisations: a.organisations ?? [],
        };
      },
      getAboutContent,
    ),
  leadership: () =>
    withApiFallback(async () => {
      const data = await apiJson<unknown>(
        '/api/v1/content/leadership/?page_size=100',
      );
      const rows = asList<{
        id?: number;
        name_bn: string; name_en: string; role_bn: string; role_en: string;
        era_bn?: string; era_en?: string;
        photo?: number | null; photo_url?: string | null;
        bio_bn?: string; bio_en?: string;
        quote_bn?: string; quote_en?: string; verify?: boolean;
      }>(data);
      if (rows.length) {
        return rows.map((r) => ({
          id: r.id,
          name: { bn: r.name_bn, en: r.name_en },
          role: { bn: r.role_bn, en: r.role_en },
          era:
            r.era_bn || r.era_en
              ? { bn: r.era_bn ?? '', en: r.era_en ?? '' }
              : undefined,
          verify: Boolean(r.verify),
          photoId: r.photo ?? undefined,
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
        id?: number;
        date_label_bn: string; date_label_en: string;
        title_bn: string; title_en: string; body_bn: string; body_en: string;
        image?: number | null; image_url?: string | null;
        verify?: boolean;
      }>(data);
      if (rows.length) {
        return rows.map((r, i) => ({
          id: `history-${i}`,
          pk: r.id,
          dateLabel: { bn: r.date_label_bn, en: r.date_label_en },
          title: { bn: r.title_bn, en: r.title_en },
          body: { bn: r.body_bn, en: r.body_en },
          imageId: r.image ?? undefined,
          imageUrl: r.image_url ?? undefined,
          verify: r.verify || undefined,
        }));
      }
      return apiJson<HistoryEntry[]>('/api/v1/content/history/');
    }, getHistoryEntries),
  historySection: () =>
    withApiFallback(
      async () =>
        // DB content only: the deploy step (manage.py seed_editorial,
        // wired into the api container CMD) provisions the approved
        // baseline; a cleared/unseeded doc renders empty, never
        // invented template copy.
        mapHistorySection(
          await apiJson<Partial<HistorySectionContent>>(
            '/api/v1/content/history-section/',
          ),
        ),
      getHistorySectionContent,
    ),
  mahfilSection: () =>
    withApiFallback(
      async () =>
        mapMahfilSection(
          await apiJson<Partial<MahfilSectionContent>>(
            '/api/v1/content/mahfil-section/',
          ),
        ),
      getMahfilSectionContent,
    ),
  donateSection: () =>
    withApiFallback(
      async () =>
        // Fund progress comes only from public-totals; the doc carries
        // editorial goals. seed_editorial provisions the baseline.
        mapDonateSection(
          await apiJson<Partial<DonateSectionContent>>(
            '/api/v1/content/donate-section/',
          ),
        ),
      getDonateSectionContent,
    ),
  sectionHeadings: () =>
    withApiFallback(
      async () =>
        mapSectionHeadings(
          await apiJson<Partial<SectionHeadingsContent>>(
            '/api/v1/content/section-headings/',
          ),
        ),
      getSectionHeadingsContent,
    ),
  membershipSection: () =>
    withApiFallback(
      async () =>
        mapMembershipSection(
          await apiJson<Partial<MembershipSectionContent>>(
            '/api/v1/content/membership-section/',
          ),
        ),
      getMembershipSectionContent,
    ),
  contactSection: () =>
    withApiFallback(
      async () =>
        mapContactSection(
          await apiJson<Partial<ContactSectionContent>>(
            '/api/v1/content/contact-section/',
          ),
        ),
      getContactSectionContent,
    ),
  galleryMedia: () =>
    withApiFallback(
      async () =>
        mapGalleryMedia(
          await apiJson<Partial<GalleryMediaContent>>(
            '/api/v1/content/gallery-media/',
          ),
        ),
      getGalleryMediaContent,
    ),
  contact: () =>
    withApiFallback(
      async () =>
        mapContactInfo(
          await apiJson<Partial<ContactInfo>>('/api/v1/content/contact-info/'),
        ),
      getContactInfo,
    ),
  homeIntro: () =>
    withApiFallback(
      () => apiJson<Record<Locale, string>>('/api/v1/content/home-intro/'),
      getHomeIntro,
    ),
  hero: () =>
    withApiFallback(
      async () =>
        mapHero(await apiJson<Partial<HeroContent>>('/api/v1/content/hero/')),
      getHeroContent,
    ),
  lineage: () =>
    withApiFallback(
      async () =>
        mapLineage(
          await apiJson<Partial<LineageContent>>('/api/v1/content/lineage/'),
        ),
      getLineageContent,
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

/**
 * Per-request memoisation: an SSR render reads the same section docs from
 * several places (SiteShell + page + sections). React cache() dedupes
 * those API round-trips within one server request; it is a pass-through
 * outside a server render, so behaviour is unchanged elsewhere.
 */
export const contentRepository: ContentRepository = {
  ...rawContentRepository,
  pages: cache(rawContentRepository.pages),
  about: cache(rawContentRepository.about),
  leadership: cache(rawContentRepository.leadership),
  history: cache(rawContentRepository.history),
  historySection: cache(rawContentRepository.historySection),
  mahfilSection: cache(rawContentRepository.mahfilSection),
  donateSection: cache(rawContentRepository.donateSection),
  sectionHeadings: cache(rawContentRepository.sectionHeadings),
  membershipSection: cache(rawContentRepository.membershipSection),
  contactSection: cache(rawContentRepository.contactSection),
  galleryMedia: cache(rawContentRepository.galleryMedia),
  contact: cache(rawContentRepository.contact),
  homeIntro: cache(rawContentRepository.homeIntro),
  hero: cache(rawContentRepository.hero),
  lineage: cache(rawContentRepository.lineage),
  pageBySlug: cache(rawContentRepository.pageBySlug),
  notices: {
    ...rawContentRepository.notices,
    list: cache(rawContentRepository.notices.list),
  },
};
