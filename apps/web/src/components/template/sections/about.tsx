'use client';

/**
 * Lineage section — exact port of the template's aboutSec() + the
 * Shajrah-e-Tayyibah modal (shajrahModal).
 */
import { useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { PIRS } from '@/lib/template-data';
import { bnD, loc, tNum } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import {
  Corners,
  SecHead,
  TemplateModal,
  dispCls,
} from '../primitives';
import { TplIcon } from '../tpl-icon';

const CHAIN: Array<{ bn: string; en: string }> = [
  {
    bn: 'সায়্যিদুল মুরসালীন হযরত মুহাম্মদ মুস্তফা ﷺ',
    en: 'Sayyidul Mursalin Hazrat Muhammad Mustafa ﷺ',
  },
  {
    bn: 'আমীরুল মু’মিনীন হযরত আলী ইবনে আবী তালিব (রা.) ও হযরত আবু বকর সিদ্দীক (রা.)',
    en: 'Amirul Mu’minin Hazrat Ali ibn Abi Talib (RA) & Hazrat Abu Bakr Siddiq (RA)',
  },
  {
    bn: 'সুলতানুল আউলিয়া হযরত শায়খ আবদুল কাদির জিলানী (রহ.) • খাজা মুঈনুদ্দীন চিশতী (রহ.) • ইমামে রব্বানী মুজাদ্দিদে আলফে সানী (রহ.)',
    en: 'Sultanul Awliya Shaykh Abdul Qadir Jilani (RA) • Khwaja Moinuddin Chishti (RA) • Imam Rabbani Mujaddid Alf Thani (RA)',
  },
  {
    bn: 'কুতুবুল আউয়াল হযরত মাওলানা শাহ সূফী সৈয়দ আবদুস সাত্তার (রহ.) — প্রতিষ্ঠাতা, ফান্দাউক দরবার শরীফ',
    en: 'Qutubul Awwal Hazrat Maulana Shah Sufi Syed Abdus Sattar (RA) — Founder, Fandauk Darbar Sharif',
  },
  {
    bn: 'হযরত মাওলানা শাহ সূফী সৈয়দ আবুল খায়ের (রহ.) ও হযরত মাওলানা শাহ সূফী সৈয়দ নাছিরুল হক (রহ.)',
    en: 'Hazrat Maulana Shah Sufi Syed Abul Khayer (RA) & Hazrat Maulana Shah Sufi Syed Nasirul Haq (RA)',
  },
  {
    bn: 'বর্তমান পীর সাহেব কেবলা হযরত মাওলানা মুফতি শাহ সূফী সৈয়দ সালেহ আহমাদ মামুন আল-হোসাইনী (মা.জি.আ.)',
    en: 'Current Pir Sahib Qibla Hazrat Maulana Mufti Shah Sufi Syed Saleh Ahmad Mamun Al-Hosaini (MJ)',
  },
];

export function AboutSection({
  locale,
  standalone = false,
  pirs,
}: {
  locale: Locale;
  standalone?: boolean;
  /** API mode: leadership from the content repository. */
  pirs?: Array<(typeof PIRS)[number] & { photoUrl?: string }>;
}) {
  const pirList: Array<(typeof PIRS)[number] & { photoUrl?: string }> = pirs ?? PIRS;
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const [shajrahOpen, setShajrahOpen] = useState(false);

  return (
    <section id="sec-about" className="sec-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={1}
          locale={locale}
          fullPageHref={standalone ? undefined : withLocale(locale, '/about')}
          title={L({
            bn: 'সিলসিলা ও মাশায়েখ',
            en: 'Lineage & Mashayekh',
          })}
        />
        <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
          <div
            className="glass relative h-fit rounded-3xl p-7"
            data-reveal
          >
            <Corners />
            <div className="gold-text font-ar mb-3 text-xl" dir="rtl">
              وَالسَّابِقُونَ السَّابِقُونَ
            </div>
            <p className="muted text-[14.5px] leading-relaxed">
              {L({
                bn: '১৮৭৫ সালে হযরত শাহ সূফী সৈয়দ আবদুস সাত্তার (রহ.)-এর হাতে প্রতিষ্ঠিত ফান্দাউক দরবার শরীফ দেড় শতাব্দী ধরে তিতাস-মেঘনার হাওর জনপদে কুরআন-সুন্নাহর আলো, তাজকিয়ায়ে নফস ও খেদমতে খলকের মশাল জ্বালিয়ে রেখেছে। প্রতিদিন পাঁচ ওয়াক্তের জিকির হালকা, মাসিক খতমে খাজায়েগান এবং বার্ষিক ইছালে ছওয়াব মাহফিলে লক্ষাধিক হৃদয় সিক্ত হয়।',
                en: 'Founded in 1875 by Hazrat Shah Sufi Syed Abdus Sattar (RA), Fandauk Darbar Sharif has kept the lamp of Quran-Sunnah, tazkiya and service burning across the Titas-Meghna haor for 150 years. Daily zikr circles, the monthly Khwajegan khatm and the annual Isal-e-Sawab Mahfil moisten a hundred thousand hearts.',
              })}
            </p>
            <div className="hairline my-5" />
            <div className="grid grid-cols-2 gap-3 text-center">
              <div
                className="rounded-xl p-3"
                style={{ background: 'var(--secondary)' }}
              >
                <div className="gold-grad font-enD text-2xl font-bold">
                  {tNum(locale, 4)}
                </div>
                <div className="muted text-[11.5px] font-semibold">
                  {L({
                    bn: 'প্রজন্মের পরম্পরা',
                    en: 'Generations',
                  })}
                </div>
              </div>
              <div
                className="rounded-xl p-3"
                style={{ background: 'var(--secondary)' }}
              >
                <div className="gold-grad font-enD text-2xl font-bold">
                  {tNum(locale, 12)}+
                </div>
                <div className="muted text-[11.5px] font-semibold">
                  {L({
                    bn: 'শাখা খানকাহ',
                    en: 'Branch Khanqahs',
                  })}
                </div>
              </div>
            </div>
            <button
              className="btn-gold mt-5 w-full"
              onClick={() => setShajrahOpen(true)}
            >
              <TplIcon name="star" size={17} />{' '}
              {L({
                bn: 'পূর্ণ শাজরায়ে তাইয়্যিবা দেখুন',
                en: 'View Full Shajrah-e-Tayyibah',
              })}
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
            {L({ bn: 'শাজরায়ে তাইয়্যিবা', en: 'Shajrah-e-Tayyibah' })}
          </h2>
          <p className="muted mt-1 text-[13px]">
            {L({
              bn: 'সিলসিলায়ে আলিয়া ফান্দাউকিয়ার আধ্যাত্মিক পরম্পরা',
              en: 'Sacred spiritual chain of the Fandaukia Alia order',
            })}
          </p>
        </div>
        <div className="space-y-0">
          {CHAIN.map((c, i) => (
            <div key={i} className="text-center">
              <div
                className={`glass-soft relative rounded-2xl px-5 py-4${i === CHAIN.length - 1 ? ' sel-ring' : ''}`}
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
              {i < CHAIN.length - 1 ? (
                <div className="gold-text py-1.5 text-xl">↓</div>
              ) : null}
            </div>
          ))}
        </div>
        <p className="muted mt-5 text-center text-[11.5px] italic">
          {L({
            bn: '“সিলসিলা হলো নূরের সেই স্রোত, যা হৃদয় থেকে হৃদয়ে প্রবাহিত হয়।”',
            en: '“The silsila is that current of light which flows from heart to heart.”',
          })}
        </p>
      </TemplateModal>
    </section>
  );
}
