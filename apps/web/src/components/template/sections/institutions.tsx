'use client';

/**
 * Institutions section — exact port of the template's institutionsSec()
 * + institution detail modal (instModal).
 */
import Link from 'next/link';
import { useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { FUNDS, INSTITUTIONS } from '@/lib/template-data';
import { bnD, loc, tNum } from '@/lib/template';
import { FUND_TO_PURPOSE } from '@/features/donations/fund-map';
import { withLocale } from '@/lib/utils';
import { Corners, SecHead, StatCell, TemplateModal } from '../primitives';
import { TplIcon } from '../tpl-icon';

type Inst = (typeof INSTITUTIONS)[number];

export function InstitutionModalContent({
  inst,
  locale,
  onSupportHref,
}: {
  inst: Inst;
  locale: Locale;
  onSupportHref?: string;
}) {
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <span
          className="flex h-14 w-14 flex-none items-center justify-center rounded-2xl"
          style={{
            background:
              'linear-gradient(135deg,var(--emerald-deep),var(--secondary))',
            border: '1px solid var(--accent-gold)',
            color: 'var(--accent-champagne)',
          }}
        >
          <TplIcon name={inst.icon} size={26} />
        </span>
        <div>
          <span className="chip cat-gold">
            {L({ bn: 'প্রতিষ্ঠা', en: 'Est.' })}{' '}
            {locale === 'bn' ? bnD(inst.est) : inst.est}
          </span>
          <h2 className="mt-1.5 text-xl leading-snug font-bold">
            {L(inst.t)}
          </h2>
        </div>
      </div>
      <p className="muted mt-4 text-[13.5px] leading-relaxed">
        {L(inst.long)}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {inst.stats.map((s, i) => (
          <div
            key={i}
            className="rounded-xl p-3 text-center"
            style={{
              background: 'var(--secondary)',
              border: '1px solid var(--glass-border)',
            }}
          >
            <div className="gold-grad font-enD text-xl font-bold">
              {tNum(locale, s.v)}
              {'s' in s ? (s.s ?? '') : ''}
            </div>
            <div className="muted mt-0.5 text-[10.5px] font-semibold">
              {L(s.l)}
            </div>
          </div>
        ))}
      </div>
      <div className="hairline my-5" />
      <div className="mb-2.5 text-[14px] font-bold">
        {L({ bn: 'কার্যক্রমসমূহ', en: 'Programmes' })}
      </div>
      <ul className="muted grid gap-2 text-[13px] sm:grid-cols-2">
        {(locale === 'bn' ? inst.prog.bn : inst.prog.en).map((p) => (
          <li key={p} className="flex gap-2">
            <span
              className="flex-none"
              style={{ color: 'var(--ok)' }}
            >
              <TplIcon name="check" size={14} className="mt-0.5" />
            </span>
            {p}
          </li>
        ))}
      </ul>
      {onSupportHref ? (
        <Link
          href={onSupportHref}
          className="btn-gold mt-6 w-full !py-3.5"
        >
          <TplIcon name="heart" size={17} />{' '}
          {L({
            bn: 'এই প্রতিষ্ঠানে দান করুন',
            en: 'Donate to this institution',
          })}{' '}
          — {L(FUNDS[inst.fund as keyof typeof FUNDS].name)}
        </Link>
      ) : null}
    </>
  );
}

export function InstitutionsSection({
  locale,
  standalone = false,
  institutions,
}: {
  locale: Locale;
  standalone?: boolean;
  /** API mode: repository institutions mapped to the template shape. */
  institutions?: Inst[];
}) {
  const instList = institutions ?? INSTITUTIONS;
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const [openInst, setOpenInst] = useState<Inst | null>(null);

  return (
    <section id="sec-institutions" className="sec-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={5}
          locale={locale}
          fullPageHref={
            standalone ? undefined : withLocale(locale, '/institutions')
          }
          title={L({
            bn: 'প্রতিষ্ঠান ও সমাজকল্যাণ',
            en: 'Institutions & Welfare',
          })}
          sub={L({
            bn: 'আল-মুজাহিদ ফাউন্ডেশনের ছাতার নিচে চারটি সেবা-প্রতিষ্ঠান — শিক্ষা, এতিম, চিকিৎসা ও মেহমানদারি।',
            en: 'Four serving institutions under the Al-Mujahid umbrella — education, orphans, medicine and hospitality.',
          })}
        />
        <div
          className="mb-8 grid grid-cols-2 gap-3.5 lg:grid-cols-4"
          data-reveal
        >
          <StatCell
            locale={locale}
            value={620}
            suffix="+"
            label={L({ bn: 'তালিবে ইলম', en: 'Students' })}
          />
          <StatCell
            locale={locale}
            value={180}
            label={L({ bn: 'আবাসিক এতিম', en: 'Resident Orphans' })}
          />
          <StatCell
            locale={locale}
            value={24500}
            suffix="+"
            label={L({
              bn: 'বার্ষিক রোগী সেবা',
              en: 'Patients / Year',
            })}
          />
          <StatCell
            locale={locale}
            value={32000}
            suffix="+"
            label={L({ bn: 'বার্ষিক মেহমান', en: 'Guests / Year' })}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {instList.map((it) => (
            <article
              key={it.slug}
              className="glass card-hover relative flex flex-col rounded-3xl p-6"
              data-reveal
            >
              <Corners />
              <div className="flex items-center justify-between">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{
                    background:
                      'linear-gradient(135deg,var(--emerald-deep),var(--secondary))',
                    border: '1px solid var(--accent-gold)',
                    color: 'var(--accent-champagne)',
                  }}
                >
                  <TplIcon name={it.icon} size={22} />
                </span>
                <span className="chip cat-gold">
                  {L({ bn: 'প্রতিষ্ঠা', en: 'Est.' })}{' '}
                  {locale === 'bn' ? bnD(it.est) : it.est}
                </span>
              </div>
              <h3 className="mt-4 text-[17px] leading-snug font-bold">
                {L(it.t)}
              </h3>
              <p className="muted mt-2 flex-1 text-[13px] leading-relaxed">
                {L(it.d)}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {it.stats.slice(0, 2).map((s, i) => (
                  <div
                    key={i}
                    className="rounded-xl p-3 text-center"
                    style={{ background: 'var(--secondary)' }}
                  >
                    <div className="gold-grad font-enD text-xl font-bold">
                      {tNum(locale, s.v)}
                      {'s' in s ? (s.s ?? '') : ''}
                    </div>
                    <div className="muted mt-0.5 text-[10.5px] font-semibold">
                      {L(s.l)}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex gap-2.5">
                <button
                  className="btn-line flex-1 !py-2.5 text-[13px]"
                  onClick={() => setOpenInst(it)}
                >
                  <TplIcon name="eye" size={15} />{' '}
                  {L({ bn: 'বিস্তারিত', en: 'Details' })}
                </button>
                <Link
                  href={withLocale(
                    locale,
                    `/donate?purpose=${FUND_TO_PURPOSE[it.fund as keyof typeof FUND_TO_PURPOSE]}`,
                  )}
                  className="btn-gold flex-1 !py-2.5 text-[13px]"
                >
                  <TplIcon name="heart" size={15} />{' '}
                  {L({ bn: 'সহায়তা', en: 'Support' })}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>

      <TemplateModal
        open={openInst !== null}
        onClose={() => setOpenInst(null)}
        size="lg"
      >
        {openInst ? (
          <InstitutionModalContent
            inst={openInst}
            locale={locale}
            onSupportHref={withLocale(
              locale,
              `/donate?purpose=${FUND_TO_PURPOSE[openInst.fund as keyof typeof FUND_TO_PURPOSE]}`,
            )}
          />
        ) : null}
      </TemplateModal>
    </section>
  );
}
