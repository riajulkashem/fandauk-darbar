'use client';

/**
 * Activities section — exact port of the template's activitiesSec()
 * + safar itinerary modal (safarModal).
 */
import Link from 'next/link';
import { useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { ACTIVITIES, ATYPE } from '@/lib/template-data';
import { bnD, loc } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import { SecHead, TemplateModal } from '../primitives';
import { TplIcon } from '../tpl-icon';

type Activity = (typeof ACTIVITIES)[number];

export function SafarModalContent({
  activity,
  locale,
}: {
  activity: Activity;
  locale: Locale;
}) {
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const ty = ATYPE[activity.type as keyof typeof ATYPE];
  return (
    <>
      <span className={`chip ${ty.cls}`}>{L(ty)}</span>
      <h2 className="mt-3 text-xl leading-snug font-bold">
        {L(activity.t)}
      </h2>
      <div className="muted mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px]">
        <span className="inline-flex items-center gap-1.5">
          <TplIcon name="cal" size={14} /> {L(activity.when)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <TplIcon name="pin" size={14} /> {L(activity.region)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <TplIcon name="users" size={14} /> {L(activity.seats)}
        </span>
      </div>
      <p className="muted mt-3 text-[13.5px] leading-relaxed">
        {L(activity.d)}
      </p>
      <div className="hairline my-5" />
      <div className="mb-3 text-[14px] font-bold">
        {L({ bn: 'সফরসূচি', en: 'Itinerary' })}
      </div>
      <div className="space-y-0">
        {activity.it.map((s, i) => (
          <div key={i} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span
                className="font-enD flex h-8 w-8 flex-none items-center justify-center rounded-full text-[12px] font-bold"
                style={{
                  background: 'var(--accent-gold)',
                  color: 'var(--gold-ink)',
                }}
              >
                {locale === 'bn' ? bnD(i + 1) : i + 1}
              </span>
              {i < activity.it.length - 1 ? (
                <span
                  className="my-1 w-px flex-1"
                  style={{ background: 'var(--glass-border)' }}
                />
              ) : null}
            </div>
            <div className="pb-5">
              <div className="gold-text text-[11px] font-bold tracking-wider uppercase">
                {L(s.d)}
              </div>
              <div className="mt-0.5 text-[13.5px] leading-relaxed font-semibold">
                {L(s.t)}
              </div>
            </div>
          </div>
        ))}
      </div>
      <Link
        href={withLocale(locale, '/contact')}
        className="btn-gold mt-2 w-full !py-3"
      >
        <TplIcon name="send" size={16} />{' '}
        {L({
          bn: 'যুক্ত হতে যোগাযোগ করুন',
          en: 'Contact us to join',
        })}
      </Link>
    </>
  );
}

export function ActivitiesSection({
  locale,
  standalone = false,
  activities,
}: {
  locale: Locale;
  standalone?: boolean;
  /** API mode: repository activities + safars mapped to template shape. */
  activities?: Activity[];
}) {
  const activityList = activities ?? ACTIVITIES;
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const [openActivity, setOpenActivity] = useState<Activity | null>(null);

  return (
    <section
      id="sec-activities"
      className="sec-pad"
      style={{
        background:
          'linear-gradient(180deg,transparent,rgba(212,175,55,.03),transparent)',
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={6}
          locale={locale}
          fullPageHref={
            standalone ? undefined : withLocale(locale, '/activities')
          }
          title={L({
            bn: 'কার্যক্রম ও ইসলাহী সফর',
            en: 'Activities & Islahi Safar',
          })}
          sub={L({
            bn: 'পীর সাহেব কেবলার সঙ্গে সংশোধনী সফর, সাপ্তাহিক দাওয়াহ ও হাওর মেডিকেল ক্যাম্প।',
            en: 'Reforming journeys with the Pir Sahib, weekly dawah and haor medical camps.',
          })}
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {activityList.map((a) => {
            const ty = ATYPE[a.type as keyof typeof ATYPE];
            return (
              <article
                key={a.slug}
                className="glass card-hover relative flex flex-col rounded-2xl p-5"
                data-reveal
              >
                <div className="flex items-center justify-between">
                  <span className={`chip ${ty.cls}`}>{L(ty)}</span>
                  <span className="muted text-[11px] font-bold">
                    {L(a.seats)}
                  </span>
                </div>
                <h3 className="mt-3 text-[15.5px] leading-snug font-bold">
                  {L(a.t)}
                </h3>
                <div className="muted mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px]">
                  <span className="inline-flex items-center gap-1">
                    <TplIcon name="cal" size={12} /> {L(a.when)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <TplIcon name="pin" size={12} /> {L(a.region)}
                  </span>
                </div>
                <p className="muted mt-2.5 flex-1 text-[12.5px] leading-relaxed">
                  {L(a.d)}
                </p>
                <button
                  className="btn-line mt-4 w-full !py-2.5 text-[13px]"
                  onClick={() => setOpenActivity(a)}
                >
                  <TplIcon name="road" size={15} />{' '}
                  {L({
                    bn: 'সফরসূচি দেখুন',
                    en: 'View Itinerary',
                  })}
                </button>
              </article>
            );
          })}
        </div>
      </div>

      <TemplateModal
        open={openActivity !== null}
        onClose={() => setOpenActivity(null)}
        size="md"
      >
        {openActivity ? (
          <SafarModalContent activity={openActivity} locale={locale} />
        ) : null}
      </TemplateModal>
    </section>
  );
}
