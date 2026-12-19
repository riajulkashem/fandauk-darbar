'use client';

/**
 * Visitor guide & contact section — exact port of the template's
 * contactSec(): address/road/rail cards, sanctuary map, etiquette
 * list and the dua/inquiry form.
 */
import type { Locale } from '@/i18n/routing';
import { bnD, loc } from '@/lib/template';
import { ContactForm } from '@/features/content/components/contact-form';
import type { ContactInfo } from '@/features/content/types';

/** Bracketed seed placeholders are status notes, not values — show the text without brackets. */
function clean(v: string): string {
  return v.replace(/^\[/, '').replace(/\]$/, '');
}
import { withLocale } from '@/lib/utils';
import { SanctuaryMap } from '../art';
import { Corners, SecHead } from '../primitives';
import { TplIcon } from '../tpl-icon';

const ROAD: Array<{ bn: string; en: string }> = [
  {
    bn: 'ঢাকা → বায়েজিদ/সায়েদাবাদ থেকে বাস → ভৈরব বাজার (২.৫ ঘণ্টা)',
    en: 'Dhaka → Bayezid/Sayedabad bus → Bhairab Bazar (2.5 hrs)',
  },
  {
    bn: 'ভৈরব → ব্রাহ্মণবাড়িয়া সদর (৩০ মি.) → নাসিরনগর (১ ঘণ্টা)',
    en: 'Bhairab → Brahmanbaria Sadar (30 min) → Nasirnagar (1 hr)',
  },
  {
    bn: 'নাসিরনগর বাজার → সিএনজি/অটোতে ফান্দাউক (৯ কিমি, ২০ মি.)',
    en: 'Nasirnagar Bazar → CNG/auto to Fandauk (9 km, 20 min)',
  },
];
const RAIL: Array<{ bn: string; en: string }> = [
  {
    bn: 'ঢাকা কমলাপুর → আখাউড়া জংশন (আন্তঃনগর, ~২ ঘণ্টা)',
    en: 'Dhaka Kamalapur → Akhaura Jn (intercity, ~2 hrs)',
  },
  {
    bn: 'আখাউড়া → ব্রাহ্মণবাড়িয়া সদর (১৫ মি.) → বাসে নাসিরনগর',
    en: 'Akhaura → Brahmanbaria Sadar (15 min) → bus to Nasirnagar',
  },
  {
    bn: 'মাহফিলের দিনে আখাউড়া থেকে বিশেষ শাটল সার্ভিস চলে',
    en: 'Special shuttle runs from Akhaura on Mahfil day',
  },
];
const ETIQUETTE: Array<{ bn: string; en: string }> = [
  {
    bn: 'অজুসহ পবিত্র অবস্থায় প্রবেশ করুন; তোরণে দুআ পড়ুন',
    en: 'Enter in wudu; recite the entry dua at the gate',
  },
  {
    bn: 'মাজারে সালাম পেশ করে কিবলামুখী হয়ে দুআ করুন',
    en: 'Offer salam at the mazar, then face qibla for dua',
  },
  {
    bn: 'জিকির হালকায় মোবাইল সাইলেন্ট রাখুন',
    en: 'Silence phones during zikr circles',
  },
  {
    bn: 'নারী-পুরুষ পৃথক ব্লক ও কাতার মেনে চলুন',
    en: 'Observe separate blocks and rows',
  },
  {
    bn: 'লঙ্গরে অপচয় করবেন না; আগে মেহমানদের সুযোগ দিন',
    en: 'Avoid waste at langar; let guests go first',
  },
  {
    bn: 'অসুস্থ ও বয়স্কদের আসনে অগ্রাধিকার দিন',
    en: 'Give seating priority to the elderly and unwell',
  },
];

export function ContactSection({
  locale,
  standalone = false,
  contact,
}: {
  locale: Locale;
  standalone?: boolean;
  /** Repository contact data (both modes); falls back to template copy. */
  contact?: ContactInfo;
}) {
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const steps = (arr: Array<{ bn: string; en: string }>) =>
    arr.map((s, i) => (
      <li key={i} className="flex gap-2.5">
        <span
          className="flex h-5 w-5 flex-none items-center justify-center rounded-full text-[10px] font-bold"
          style={{
            background: 'var(--secondary)',
            border: '1px solid var(--accent-gold)',
            color: 'var(--accent-champagne)',
          }}
        >
          {locale === 'bn' ? bnD(i + 1) : i + 1}
        </span>
        {L(s)}
      </li>
    ));

  return (
    <section id="sec-contact" className="sec-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={11}
          locale={locale}
          fullPageHref={
            standalone ? undefined : withLocale(locale, '/contact')
          }
          title={L({
            bn: 'জিয়ারত গাইড ও যোগাযোগ',
            en: 'Visitor Guide & Contact',
          })}
        />

        <div className="mb-6 grid gap-5 lg:grid-cols-3">
          <div className="glass card-hover rounded-2xl p-5" data-reveal>
            <div className="flex items-center gap-2 text-[15px] font-bold">
              <TplIcon name="pin" size={17} className="gold-text" />{' '}
              {L({
                bn: 'ঠিকানা ও যোগাযোগ',
                en: 'Address & Contact',
              })}
            </div>
            <div className="muted mt-3 text-[13px] leading-relaxed">
              {contact
                ? L(contact.address)
                : L({
                    bn: 'ফান্দাউক দরবার শরীফ, ফান্দাউক গ্রাম, নাসিরনগর উপজেলা, ব্রাহ্মণবাড়িয়া-৩৪৬০, বাংলাদেশ।',
                    en: 'Fandauk Darbar Sharif, Fandauk Village, Nasirnagar Upazila, Brahmanbaria-3460, Bangladesh.',
                  })}
            </div>
            <div className="mt-3 space-y-2 text-[13px]">
              {(contact?.phones ?? ['+880 1711-234567']).map((phone) => (
                <div key={phone} className="flex items-center gap-2">
                  <TplIcon name="phone" size={14} className="gold-text" />{' '}
                  <span className="font-bold" dir="ltr">
                    {clean(phone)}
                  </span>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <TplIcon name="mail" size={14} className="gold-text" />{' '}
                <span className="font-bold">
                  {contact ? clean(L(contact.email)) : 'info@fandaukdarbar.org'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <TplIcon name="clock" size={14} className="gold-text" />{' '}
                <span className="muted">
                  {contact
                    ? clean(L(contact.officeHours))
                    : L({
                        bn: 'অফিস: সকাল ৯টা – বাদ আছর • মুসাফিরখানা ২৪ ঘণ্টা',
                        en: 'Office: 9 AM – after Asr • Musafirkhana 24h',
                      })}
                </span>
              </div>
            </div>
          </div>

          <div className="glass card-hover rounded-2xl p-5" data-reveal>
            <div className="flex items-center gap-2 text-[15px] font-bold">
              <TplIcon name="road" size={17} className="gold-text" />{' '}
              {L({ bn: 'সড়কপথে', en: 'By Road' })}
            </div>
            <ol className="muted mt-3 list-none space-y-2 text-[13px]">
              {steps(ROAD)}
            </ol>
          </div>

          <div className="glass card-hover rounded-2xl p-5" data-reveal>
            <div className="flex items-center gap-2 text-[15px] font-bold">
              <TplIcon name="train" size={17} className="gold-text" />{' '}
              {L({ bn: 'রেলপথে', en: 'By Rail' })}
            </div>
            <ol className="muted mt-3 list-none space-y-2 text-[13px]">
              {steps(RAIL)}
            </ol>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
          <div data-reveal>
            <div className="glass relative rounded-3xl p-5">
              <Corners />
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[15px] font-bold">
                  <TplIcon name="pin" size={17} className="gold-text" />{' '}
                  {L({
                    bn: 'স্যাংচুয়ারি মানচিত্র',
                    en: 'Sanctuary Map',
                  })}
                </div>
                <span className="muted text-[11px]">
                  {L({
                    bn: 'ভবনে ট্যাপ করলে নাম দেখা যাবে',
                    en: 'Tap a building to identify it',
                  })}
                </span>
              </div>
              <SanctuaryMap locale={locale} />
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="chip cat-gold">
                  {L({ bn: 'মসজিদ ও দরবার', en: 'Mosque & Darbar' })}
                </span>
                <span className="chip cat-sky">
                  {L({ bn: 'মাদরাসা', en: 'Madrasah' })}
                </span>
                <span className="chip cat-rose">
                  {L({ bn: 'এতিমখানা', en: 'Orphanage' })}
                </span>
                <span className="chip cat-emer">
                  {L({ bn: 'মেডিকেল', en: 'Medical' })}
                </span>
                <span className="chip">
                  {L({ bn: 'মুসাফিরখানা', en: 'Musafirkhana' })}
                </span>
              </div>
            </div>
            <div className="glass-soft mt-4 rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2 text-[14px] font-bold">
                <TplIcon name="leaf" size={16} className="gold-text" />{' '}
                {L({
                  bn: 'জিয়ারত ও মুসাফিরখানার আদব',
                  en: 'Ziyarat & Musafirkhana Etiquette',
                })}
              </div>
              <ul className="muted grid gap-x-5 gap-y-2 text-[12.5px] sm:grid-cols-2">
                {ETIQUETTE.map((s) => (
                  <li key={s.en} className="flex gap-2">
                    <span
                      className="flex-none"
                      style={{ color: 'var(--ok)' }}
                    >
                      <TplIcon
                        name="check"
                        size={13}
                        className="mt-0.5"
                      />
                    </span>
                    {L(s)}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div id="contact-area" data-reveal>
            <ContactForm locale={locale} />
          </div>
        </div>
      </div>
    </section>
  );
}
