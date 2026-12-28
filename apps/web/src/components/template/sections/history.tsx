import type { Locale } from '@/i18n/routing';
import { TIMELINE } from '@/lib/template-data';
import { loc } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import type { TplTimelineCard } from '@/lib/template-adapters';
import type { HistorySectionContent } from '@/features/content/types';
import { VerifyTag } from '@/components/ui/verify-tag';
import { RichText } from '@/components/ui/rich-text';
import { Corners, SecHead, SectionEmpty } from '../primitives';

/**
 * History section — timeline of typed HistoryEntry rows. Section
 * heading comes from the history-section CMS document; the repository
 * seeds it with the template literal until first saved.
 */
export function HistorySection({
  locale,
  standalone = false,
  entries,
  section,
}: {
  locale: Locale;
  standalone?: boolean;
  /** API mode: history entries from the content repository. */
  entries?: TplTimelineCard[];
  /** CMS history-section document (backend `history_section` setting). */
  section: HistorySectionContent;
}) {
  const timeline: TplTimelineCard[] = entries ?? TIMELINE;
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  return (
    <section
      id="sec-history"
      className="sec-pad"
      style={{
        background:
          'linear-gradient(180deg,transparent,rgba(212,175,55,.03),transparent)',
      }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SecHead
          n={2}
          locale={locale}
          fullPageHref={
            standalone ? undefined : withLocale(locale, '/history')
          }
          title={L(section.heading)}
        />
        {timeline.length === 0 ? <SectionEmpty locale={locale} /> : null}
        <div className="relative">
          <div
            className="absolute top-0 bottom-0 left-4 w-px sm:left-1/2"
            style={{
              background:
                'linear-gradient(180deg,transparent,var(--accent-gold) 8%,var(--accent-gold) 92%,transparent)',
            }}
          />
          {timeline.map((t, i) => (
            <div
              key={i}
              className={`relative mb-8 flex items-start gap-6${i % 2 ? ' sm:flex-row-reverse' : ''}`}
              data-reveal
            >
              <div
                className="absolute left-4 mt-2 h-4 w-4 -translate-x-1/2 rotate-45 sm:left-1/2"
                style={{
                  background: 'var(--accent-gold)',
                  boxShadow: '0 0 14px rgba(212,175,55,.7)',
                }}
              />
              <div className="hidden sm:block sm:w-1/2" />
              <div
                className={`w-full pl-12 sm:w-1/2 sm:pl-0${i % 2 ? ' sm:pr-10' : ' sm:pl-10'}`}
              >
                <div className="glass card-hover relative rounded-2xl p-5">
                  <Corners />
                  {t.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- API media asset
                    <img
                      src={t.imageUrl}
                      alt=""
                      className="mb-3 h-28 w-full rounded-xl object-cover"
                      loading="lazy"
                    />
                  ) : null}
                  <div className="gold-grad font-enD text-2xl font-bold">
                    {locale === 'bn' ? t.y : t.ye}
                  </div>
                  <h3 className="mt-1 text-[15.5px] font-bold">
                    {L(t.t)}
                    {t.verify ? <VerifyTag locale={locale} /> : null}
                  </h3>
                  <RichText
                    html={L(t.d)}
                    className="muted mt-1.5 text-[13px] leading-relaxed"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
