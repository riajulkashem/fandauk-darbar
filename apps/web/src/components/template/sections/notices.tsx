'use client';

/**
 * Notices section — exact port of the template's noticesSec()/
 * noticeRows() + noticeModal().
 */
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { NCAT, NOTICES } from '@/lib/template-data';
import { loc, tFmtDate } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import { RichText } from '@/components/ui/rich-text';
import { SecHead, SectionEmpty, TemplateModal } from '../primitives';
import { TplIcon } from '../tpl-icon';

type Notice = (typeof NOTICES)[number] & {
  attachments?: Array<{ label: Record<Locale, string>; href: string }>;
};
type NcatKey = keyof typeof NCAT;

export function NoticeModalContent({
  notice,
  locale,
  onClose,
}: {
  notice: Notice;
  locale: Locale;
  onClose?: () => void;
}) {
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const c = NCAT[notice.cat as NcatKey];
  const paras = locale === 'bn' ? notice.b.bn : notice.b.en;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`chip ${c.cls}`}>{L(c)}</span>
        <span className="muted text-[12px]">
          {tFmtDate(locale, notice.date)}
        </span>
      </div>
      <h2 className="mt-3 text-xl leading-snug font-bold">{L(notice.t)}</h2>
      <div className="hairline my-4" />
      <div className="muted space-y-3.5 text-[14px] leading-relaxed">
        {paras.map((p, i) => (
          <RichText key={i} html={p} />
        ))}
      </div>
      {notice.attachments?.length ? (
        <div className="mt-5 space-y-2">
          <div className="lbl !mb-0 !text-[12px]">
            {L({ bn: 'সংযুক্ত ফাইল', en: 'Attachments' })}
          </div>
          {notice.attachments.map((a, i) => (
            <a
              key={i}
              href={a.href}
              target="_blank"
              rel="noreferrer"
              className="btn-soft !py-2 !text-[12.5px]"
              download
            >
              <TplIcon name="file" size={14} /> {L(a.label)}
            </a>
          ))}
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-2.5">
        {notice.cat === 'admission' ? (
          <Link
            href={withLocale(locale, '/contact')}
            className="btn-gold"
          >
            <TplIcon name="send" size={15} />{' '}
            {L({
              bn: 'যোগাযোগ ফর্মে আবেদন',
              en: 'Apply via contact form',
            })}
          </Link>
        ) : null}
        {notice.cat === 'welfare' ? (
          <Link
            href={withLocale(locale, '/donate?purpose=general')}
            className="btn-gold"
          >
            <TplIcon name="heart" size={15} />{' '}
            {L({
              bn: 'ত্রাণ তহবিলে দান',
              en: 'Give to relief fund',
            })}
          </Link>
        ) : null}
        {notice.cat === 'mahfil' ? (
          <Link
            href={withLocale(locale, '/mahfil')}
            className="btn-gold"
          >
            <TplIcon name="cal" size={15} />{' '}
            {L({
              bn: 'মাহফিল ক্যালেন্ডার',
              en: 'Mahfil calendar',
            })}
          </Link>
        ) : null}
        {onClose ? (
          <button className="btn-soft" onClick={onClose}>
            {L({ bn: 'বন্ধ করুন', en: 'Close' })}
          </button>
        ) : null}
      </div>
    </>
  );
}

export function NoticesSection({
  locale,
  standalone = false,
  notices,
  heading,
}: {
  locale: Locale;
  standalone?: boolean;
  /** API mode: repository notices mapped to the template shape. */
  notices?: Notice[];
  /** CMS section heading (section_headings setting). */
  heading: Record<Locale, string>;
}) {
  const noticeList = notices ?? NOTICES;
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const [filter, setFilter] = useState<string>('all');
  const [openNotice, setOpenNotice] = useState<Notice | null>(null);

  const cats: Array<[string, { bn: string; en: string }]> = useMemo(
    () =>
      [
        ['all', { bn: 'সব', en: 'All' }] as [string, { bn: string; en: string }],
        ...(Object.keys(NCAT) as NcatKey[]).map(
          (k) => [k, NCAT[k]] as [string, { bn: string; en: string }],
        ),
      ] as Array<[string, { bn: string; en: string }]>,
    [],
  );
  const list = noticeList.filter(
    (n) => filter === 'all' || n.cat === filter,
  );

  return (
    <section
      id="sec-notices"
      className="sec-pad"
      style={{
        background:
          'linear-gradient(180deg,transparent,rgba(31,107,74,.05),transparent)',
      }}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SecHead
          n={8}
          locale={locale}
          fullPageHref={standalone ? undefined : withLocale(locale, '/notices')}
          title={L(heading)}
        />
        {noticeList.length === 0 ? (
          <SectionEmpty locale={locale} />
        ) : (
        <div className="mb-5 flex gap-2" data-reveal>
          {cats.map(([k, label]) => (
            <button
              key={k}
              className={`jump-pill${filter === k ? ' on' : ''}`}
              onClick={() => setFilter(k)}
            >
              {L(label)}
            </button>
          ))}
        </div>
        )}
        <div id="notice-list" className="space-y-3">
          {list.map((n) => {
            const c = NCAT[n.cat as NcatKey];
            const ic =
              n.cat === 'mahfil'
                ? 'star'
                : n.cat === 'admission'
                  ? 'book'
                  : 'heart';
            return (
              <button
                key={n.slug}
                className="glass card-hover flex w-full items-center gap-4 rounded-2xl p-4 text-left sm:p-5"
                onClick={() => setOpenNotice(n)}
                data-reveal
              >
                <div
                  className="flex h-12 w-12 flex-none items-center justify-center rounded-xl"
                  style={{
                    background: 'var(--secondary)',
                    border: '1px solid var(--glass-border)',
                    color: 'var(--accent-champagne)',
                  }}
                >
                  <TplIcon name={ic} size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`chip ${c.cls}`}>{L(c)}</span>
                    <span className="muted text-[11px]">
                      {tFmtDate(locale, n.date)}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[14.5px] leading-snug font-bold">
                    {L(n.t)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <TemplateModal
        open={openNotice !== null}
        onClose={() => setOpenNotice(null)}
        size="md"
      >
        {openNotice ? (
          <NoticeModalContent
            notice={openNotice}
            locale={locale}
            onClose={() => setOpenNotice(null)}
          />
        ) : null}
      </TemplateModal>
    </section>
  );
}
