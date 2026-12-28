'use client';

/**
 * Gallery section — exact port of the template's gallerySec() +
 * mediaHTML() (books/audio tabs), lightboxModal and excerptModal.
 */
import { useEffect, useMemo, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { GALLERY, GCAT, GCATCLS } from '@/lib/template-data';
import type {
  GalleryAudioTrack,
  GalleryBook,
  GalleryMediaContent,
} from '@/features/content/types';
import { bnD, loc } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import { BookCover, GalleryArt } from '../art';
import { SecHead, SectionEmpty, TemplateModal } from '../primitives';
import { TplIcon } from '../tpl-icon';

type GalleryItem = (typeof GALLERY)[number] & {
  fileUrl?: string;
  kind?: string;
  durationLabel?: string;
};

/** Real uploaded media when present; generated art only as fallback. */
function GalleryMediaArt({ item, large = false }: { item: GalleryItem; large?: boolean }) {
  if (item.fileUrl && item.kind === 'video') {
    return (
      <video
        src={item.fileUrl}
        className="h-full w-full object-cover"
        controls={large}
        muted={!large}
        playsInline
        preload="metadata"
      />
    );
  }
  if (item.fileUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- API/media-hosted upload
      <img src={item.fileUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
    );
  }
  return <GalleryArt kind={item.art} seed={large ? `${item.id}L` : item.id} />;
}

export function GallerySection({
  locale,
  standalone = false,
  items,
  heading,
  media,
}: {
  locale: Locale;
  standalone?: boolean;
  /** API mode: repository albums flattened to template tiles. */
  items?: GalleryItem[];
  /** CMS section heading (section_headings setting). */
  heading: Record<Locale, string>;
  /** CMS books & audio document (backend `gallery_media` setting). */
  media: GalleryMediaContent;
}) {
  const galleryList = items ?? GALLERY;
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const [filter, setFilter] = useState<string>('all');
  const [mediaTab, setMediaTab] = useState<'books' | 'audio'>('books');
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [excerptBook, setExcerptBook] = useState<GalleryBook | null>(null);
  const [excerptPage, setExcerptPage] = useState(0);
  const [playerState, setPlayerState] = useState({
    index: 0,
    playing: false,
  });

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (
        e as CustomEvent<{ index: number; playing: boolean }>
      ).detail;
      setPlayerState(detail);
    };
    window.addEventListener('fds:player-state', handler);
    return () => window.removeEventListener('fds:player-state', handler);
  }, []);

  const cats: Array<[string, { bn: string; en: string }]> = useMemo(
    () =>
      [
        ['all', { bn: 'সব', en: 'All' }] as [string, { bn: string; en: string }],
        ...(Object.keys(GCAT) as Array<keyof typeof GCAT>).map(
          (k) => [k, GCAT[k]] as [string, { bn: string; en: string }],
        ),
      ] as Array<[string, { bn: string; en: string }]>,
    [],
  );
  const list = galleryList.filter(
    (g) => filter === 'all' || g.cat === filter,
  );
  const lightboxItem: GalleryItem | undefined =
    list.length > 0 ? list[lightboxIndex % list.length] : undefined;

  const openLightbox = (id: string) => {
    const idx = list.findIndex((g) => g.id === id);
    setLightboxIndex(Math.max(0, idx));
    setLightboxOpen(true);
  };
  const navLightbox = (dir: number) => {
    if (!list.length) return;
    setLightboxIndex(
      (lightboxIndex + dir + list.length) % list.length,
    );
  };

  const excerptPages = excerptBook
    ? locale === 'bn'
      ? excerptBook.excerpts.map((p) => p.bn)
      : excerptBook.excerpts.map((p) => p.en)
    : [];
  const excerptP = excerptBook
    ? Math.min(excerptPage, excerptPages.length - 1)
    : 0;
  const hasSynthTrack = media.tracks.some((t) => !t.fileUrl);

  return (
    <section id="sec-gallery" className="sec-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={7}
          locale={locale}
          fullPageHref={standalone ? undefined : withLocale(locale, '/gallery')}
          title={L(heading)}
        />

        <div
          className="pill-scroll mb-5 flex gap-2 overflow-x-auto pb-2"
          data-reveal
        >
          {cats.map(([k, label]) => (
            <button
              key={k}
              className={`jump-pill${filter === k ? ' on' : ''}`}
              onClick={() => {
                setFilter(k);
                setLightboxIndex(0);
              }}
            >
              {L(label)}
            </button>
          ))}
        </div>

        {galleryList.length === 0 ? <SectionEmpty locale={locale} /> : null}
        <div
          id="gallery-grid"
          className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          {list.map((g) => (
            <button
              key={g.id}
              className="glass card-hover group overflow-hidden rounded-2xl text-left"
              onClick={() => openLightbox(g.id)}
              data-reveal
            >
              <div className="aspect-[400/280] overflow-hidden">
                <div className="h-full w-full transition-transform duration-500 group-hover:scale-105">
                  <GalleryMediaArt item={g} />
                </div>
              </div>
              <div className="p-3">
                <div className="text-[12.5px] leading-snug font-bold">
                  {L(g.t)}
                </div>
                <span
                  className={`chip ${GCATCLS[g.cat as keyof typeof GCATCLS]} mt-2`}
                >
                  {L(GCAT[g.cat as keyof typeof GCAT])}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Books & audio */}
        <div id="media-wrap">
          <div className="mb-5 flex gap-2" data-reveal>
            <button
              className={`jump-pill${mediaTab === 'books' ? ' on' : ''}`}
              onClick={() => setMediaTab('books')}
            >
              <TplIcon name="book" size={14} />{' '}
              {L(media.booksTab)}
            </button>
            <button
              className={`jump-pill${mediaTab === 'audio' ? ' on' : ''}`}
              onClick={() => setMediaTab('audio')}
            >
              <TplIcon name="music" size={14} />{' '}
              {L(media.audioTab)}
            </button>
          </div>

          {mediaTab === 'books' ? (
            <div
              id="media-body"
              className="grid grid-cols-2 gap-4 lg:grid-cols-4"
            >
              {media.books.map((b, i) => (
                <article
                  key={i}
                  className="glass card-hover flex flex-col overflow-hidden rounded-2xl"
                  data-reveal
                >
                  <div className="aspect-[160/220] overflow-hidden">
                    <BookCover title={L(b.title)} year={b.year} index={i} />
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <h4 className="text-[13.5px] leading-snug font-bold">
                      {L(b.title)}
                    </h4>
                    <div className="muted mt-1 flex-1 text-[10.5px] leading-snug">
                      {L(b.author)}
                    </div>
                    <div className="muted mt-2 flex items-center justify-between text-[10.5px]">
                      <span>
                        {locale === 'bn' ? bnD(b.year) : b.year} •{' '}
                        {locale === 'bn' ? bnD(b.pages) : b.pages}{' '}
                        {L({ bn: 'পৃ.', en: 'pp.' })}
                      </span>
                    </div>
                    <button
                      className="btn-line mt-2.5 w-full !py-2 text-[12px]"
                      onClick={() => {
                        setExcerptBook(b);
                        setExcerptPage(0);
                      }}
                    >
                      <TplIcon name="book" size={13} />{' '}
                      {L({ bn: 'অংশ পড়ুন', en: 'Read Excerpt' })}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div id="media-body" className="space-y-3">
              {media.tracks.map((t: GalleryAudioTrack, i) => {
                const active =
                  playerState.playing && playerState.index === i;
                const selected = playerState.index === i;
                return (
                  <div
                    key={i}
                    className="glass card-hover flex items-center gap-4 rounded-2xl p-4"
                    data-reveal
                  >
                    <button
                      className="btn-gold !p-0 !rounded-full flex h-12 w-12 flex-none"
                      style={{ borderRadius: 999 }}
                      onClick={() => {
                        if (selected && playerState.playing) {
                          window.dispatchEvent(
                            new CustomEvent('fds:pause-player'),
                          );
                        } else {
                          window.dispatchEvent(
                            new CustomEvent('fds:play-track', {
                              detail: { index: i },
                            }),
                          );
                        }
                      }}
                      aria-label="play"
                    >
                      <TplIcon
                        name={active ? 'pause' : 'play'}
                        size={18}
                      />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[14.5px] font-bold">
                        {L(t.title)}
                        {t.fileUrl ? (
                          <span className="chip cat-gold">
                            {L({ bn: 'রেকর্ডিং', en: 'Recording' })}
                          </span>
                        ) : null}
                        {selected ? (
                          <span className="chip cat-gold">
                            {playerState.playing
                              ? L({ bn: 'বাজছে', en: 'Playing' })
                              : L({ bn: 'নির্বাচিত', en: 'Selected' })}
                          </span>
                        ) : null}
                      </div>
                      <div className="muted mt-0.5 text-[12px]">
                        {L(t.desc)}
                      </div>
                    </div>
                    <div
                      className={`eq flex-none${active ? ' playing' : ''}`}
                      style={active ? undefined : { opacity: 0.35 }}
                    >
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                );
              })}
              {hasSynthTrack ? (
              <div className="glass-soft muted flex gap-2.5 rounded-2xl p-4 text-[12px]">
                <TplIcon
                  name="info"
                  size={16}
                  className="mt-0.5 flex-none"
                />
                <span>
                  {L({
                    bn: 'চিহ্নিত জিকির-অ্যাম্বিয়েন্স Web Audio API দিয়ে সরাসরি সংশ্লেষিত হয় — কোনো অডিও ফাইল লাগে না। নিচের প্লেয়ার বার থেকে যেকোনো সময় চালু/বন্ধ করুন।',
                    en: 'The zikr ambience tracks are synthesised live with the Web Audio API — no audio files needed. Start or stop them anytime from the bottom player bar.',
                  })}
                </span>
              </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      <TemplateModal
        open={lightboxOpen && !!lightboxItem}
        onClose={() => setLightboxOpen(false)}
        size="lg"
      >
        {lightboxItem ? (
          <>
            <div
              className="overflow-hidden rounded-2xl"
              style={{ border: '1px solid var(--glass-border)' }}
            >
              <div className="aspect-[400/280]">
                <GalleryMediaArt item={lightboxItem} large />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-[16px] font-bold">
                  {L(lightboxItem.t)}
                </div>
                <p className="muted mt-1 text-[13px]">
                  {L(lightboxItem.cap)}
                </p>
                <span className="chip cat-gold mt-2">
                  {L(GCAT[lightboxItem.cat as keyof typeof GCAT])}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="icon-btn"
                  onClick={() => navLightbox(-1)}
                  aria-label="previous"
                >
                  <TplIcon name="arrL" size={16} />
                </button>
                <span className="muted text-[12px] font-bold tabular-nums">
                  {locale === 'bn'
                    ? bnD(lightboxIndex + 1)
                    : lightboxIndex + 1}
                  /{locale === 'bn' ? bnD(list.length) : list.length}
                </span>
                <button
                  className="icon-btn"
                  onClick={() => navLightbox(1)}
                  aria-label="next"
                >
                  <TplIcon name="arrR" size={16} />
                </button>
              </div>
            </div>
          </>
        ) : null}
      </TemplateModal>

      {/* Book excerpt reader */}
      <TemplateModal
        open={excerptBook !== null}
        onClose={() => setExcerptBook(null)}
        size="md"
      >
        {excerptBook ? (
          <>
            <div className="flex items-start gap-4">
              <div
                className="hidden w-20 flex-none overflow-hidden rounded-lg sm:block"
                style={{ border: '1px solid var(--glass-border)' }}
              >
                <BookCover
                  title={L(excerptBook.title)}
                  year={excerptBook.year}
                  index={Math.max(0, media.books.indexOf(excerptBook))}
                />
              </div>
              <div>
                <h2 className="text-lg leading-snug font-bold">
                  {L(excerptBook.title)}
                </h2>
                <div className="muted mt-1 text-[12px]">
                  {L(excerptBook.author)} •{' '}
                  {locale === 'bn' ? bnD(excerptBook.year) : excerptBook.year}
                </div>
                <span className="chip cat-gold mt-2">
                  {L({ bn: 'নির্বাচিত অংশ', en: 'Excerpt' })}{' '}
                  {locale === 'bn' ? bnD(excerptP + 1) : excerptP + 1}/
                  {locale === 'bn'
                    ? bnD(excerptPages.length)
                    : excerptPages.length}
                </span>
              </div>
            </div>
            <div className="hairline my-5" />
            <div
              className={`space-y-4 text-[15.5px] leading-[1.95] ${locale === 'bn' ? 'font-bnD' : 'font-serifE'}`}
              id="excerpt-text"
            >
              {excerptPages[excerptP]?.map((par, i) => (
                <p key={i}>{par}</p>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between">
              <button
                className="btn-soft !py-2 text-[13px]"
                onClick={() =>
                  setExcerptPage(Math.max(0, excerptP - 1))
                }
                disabled={excerptP === 0}
                style={excerptP === 0 ? { opacity: 0.4 } : undefined}
              >
                <TplIcon name="arrL" size={14} />{' '}
                {L({ bn: 'পূর্ববর্তী', en: 'Previous' })}
              </button>
              <div className="flex gap-1.5">
                {excerptPages.map((_, i) => (
                  <span
                    key={i}
                    className="h-2 w-2 rounded-full"
                    style={{
                      background:
                        i === excerptP
                          ? 'var(--accent-gold)'
                          : 'var(--glass-border)',
                    }}
                  />
                ))}
              </div>
              <button
                className="btn-soft !py-2 text-[13px]"
                onClick={() =>
                  setExcerptPage(
                    Math.min(excerptPages.length - 1, excerptP + 1),
                  )
                }
                disabled={excerptP === excerptPages.length - 1}
                style={
                  excerptP === excerptPages.length - 1
                    ? { opacity: 0.4 }
                    : undefined
                }
              >
                {L({ bn: 'পরবর্তী', en: 'Next' })}
              </button>
            </div>
          </>
        ) : null}
      </TemplateModal>
    </section>
  );
}
