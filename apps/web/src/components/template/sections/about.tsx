'use client';

/**
 * Lineage section — exact port of the template's aboutSec() + the
 * Shajrah-e-Tayyibah modal (shajrahModal). Content (heading,
 * calligraphy, intro, stats, shajrah) comes from the lineage CMS
 * document; the repository seeds it with the template literals.
 */
import { useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { PIRS } from '@/lib/template-data';
import { bnD, loc, tNum } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import type { LineageContent } from '@/features/content/types';
import {
  Corners,
  SecHead,
  TemplateModal,
  dispCls,
} from '../primitives';
import { TplIcon } from '../tpl-icon';
import { VerifyTagClient } from '@/components/ui/verify-tag-client';

export function AboutSection({
  locale,
  standalone = false,
  pirs,
  lineage,
}: {
  locale: Locale;
  standalone?: boolean;
  /** API mode: leadership from the content repository. */
  pirs?: Array<(typeof PIRS)[number] & { photoUrl?: string; verify?: boolean }>;
  /** CMS lineage document (backend `lineage_content` setting). */
  lineage: LineageContent;
}) {
  const pirList: Array<
    (typeof PIRS)[number] & { photoUrl?: string; verify?: boolean }
  > = pirs ?? PIRS;
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const [shajrahOpen, setShajrahOpen] = useState(false);
  const chain = lineage.shajrah.chain;

  return (
    <section id="sec-about" className="sec-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={1}
          locale={locale}
          fullPageHref={standalone ? undefined : withLocale(locale, '/about')}
          title={L(lineage.heading)}
        />
        <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
          <div
            className="glass relative h-fit rounded-3xl p-7"
            data-reveal
          >
            <Corners />
            {lineage.calligraphy.trim() ? (
              <div className="gold-text font-ar mb-3 text-xl" dir="rtl">
                {lineage.calligraphy}
              </div>
            ) : null}
            <p className="muted text-[14.5px] leading-relaxed">
              {L(lineage.intro)}
            </p>
            <div className="hairline my-5" />
            <div className="grid grid-cols-2 gap-3 text-center">
              {lineage.stats.map((s, i) => (
                <div
                  key={i}
                  className="rounded-xl p-3"
                  style={{ background: 'var(--secondary)' }}
                >
                  <div className="gold-grad font-enD text-2xl font-bold">
                    {tNum(locale, s.value)}
                    {s.suffix ?? ''}
                  </div>
                  <div className="muted text-[11.5px] font-semibold">
                    {L(s.label)}
                  </div>
                </div>
              ))}
            </div>
            <button
              className="btn-gold mt-5 w-full"
              onClick={() => setShajrahOpen(true)}
            >
              <TplIcon name="star" size={17} />{' '}
              {L(lineage.shajrah.button)}
            </button>
          </div>

          <div className="space-y-4">
            {pirList.map((p, i) => (
              <article
                key={i}
                className="glass card-hover relative rounded-2xl p-5 sm:p-6"
                data-reveal
              >
                <div className="flex items-start gap-4">
                  <div
                    className="gold-grad font-enD flex h-14 w-14 flex-none items-center justify-center overflow-hidden rounded-2xl text-xl font-bold"
                    style={{
                      background:
                        'linear-gradient(135deg,var(--emerald-deep),var(--secondary))',
                      border: '1px solid var(--accent-gold)',
                      color: 'var(--accent-champagne)',
                      WebkitTextFillColor: 'var(--accent-champagne)',
                    }}
                  >
                    {p.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- API media asset
                      <img src={p.photoUrl} alt="" className="h-full w-full rounded-2xl object-cover" />
                    ) : (
                      <span>{locale === 'bn' ? bnD(i + 1) : i + 1}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="gold-text text-[11px] font-bold">
                      {L(p.gen)}
                    </div>
                    <h3 className="mt-1 text-[16px] leading-snug font-bold">
                      {L(p.name)}
                      {p.verify ? <VerifyTagClient locale={locale} /> : null}
                    </h3>
                    {L(p.era).trim() ? (
                      <div className="muted mt-0.5 text-[11.5px]">
                        {L(p.era)}
                      </div>
                    ) : null}
                  </div>
                </div>
                {L(p.bio).trim() ? (
                  <p className="muted mt-3 text-[13.5px] leading-relaxed">
                    {L(p.bio)}
                  </p>
                ) : null}
                {L(p.quote).trim() ? (
                  <blockquote
                    className={`mt-3 pl-4 text-[13.5px] italic ${locale === 'bn' ? 'font-bnD' : 'font-serifE'}`}
                    style={{
                      borderLeft: '2px solid var(--accent-gold)',
                      color: 'var(--accent-champagne)',
                    }}
                  >
                    {L(p.quote)}
                  </blockquote>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      </div>

      <TemplateModal
        open={shajrahOpen}
        onClose={() => setShajrahOpen(false)}
        size="md"
      >
        <div className="mb-6 text-center">
          <span className="gold-text">
            <TplIcon name="star" size={30} className="mx-auto" />
          </span>
          <h2 className={`${dispCls(locale)} mt-2 text-2xl font-bold`}>
            {L(lineage.shajrah.title)}
          </h2>
          <p className="muted mt-1 text-[13px]">
            {L(lineage.shajrah.subtitle)}
          </p>
        </div>
        <div className="space-y-0">
          {chain.map((c, i) => (
            <div key={i} className="text-center">
              <div
                className={`glass-soft relative rounded-2xl px-5 py-4${i === chain.length - 1 ? ' sel-ring' : ''}`}
              >
                <span
                  className="font-enD absolute -top-2 -left-2 flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold"
                  style={{
                    background: 'var(--accent-gold)',
                    color: 'var(--gold-ink)',
                  }}
                >
                  {locale === 'bn' ? bnD(i + 1) : i + 1}
                </span>
                <div className="text-[14px] leading-relaxed font-bold">
                  {L(c)}
                </div>
              </div>
              {i < chain.length - 1 ? (
                <div className="gold-text py-1.5 text-xl">↓</div>
              ) : null}
            </div>
          ))}
        </div>
        <p className="muted mt-5 text-center text-[11.5px] italic">
          {L(lineage.shajrah.footnote)}
        </p>
      </TemplateModal>
    </section>
  );
}
