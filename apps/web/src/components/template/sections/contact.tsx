'use client';

/**
 * Visitor guide & contact section — exact port of the template's
 * contactSec(): address/road/rail cards, sanctuary map, etiquette
 * list and the dua/inquiry form.
 */
import type { Locale } from '@/i18n/routing';
import { bnD, loc } from '@/lib/template';
import { ContactForm } from '@/features/content/components/contact-form';
import type {
  ContactInfo,
  ContactSectionContent,
} from '@/features/content/types';

/** Bracketed seed placeholders are status notes, not values — show the text without brackets. */
function clean(v: string): string {
  return v.replace(/^\[/, '').replace(/\]$/, '');
}
import { withLocale } from '@/lib/utils';
import { SanctuaryMap } from '../art';
import { Corners, SecHead } from '../primitives';
import { TplIcon } from '../tpl-icon';
import { VerifyTagClient } from '@/components/ui/verify-tag-client';

export function ContactSection({
  locale,
  standalone = false,
  contact,
  section,
}: {
  locale: Locale;
  standalone?: boolean;
  /** Repository contact data (both modes); falls back to template copy. */
  contact?: ContactInfo;
  /** CMS contact-section document (contact_section setting). */
  section: ContactSectionContent;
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
          title={L(section.heading)}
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
              {contact?.mapQuery ? (
                <div className="mt-1.5">
                  <a
                    className="gold-text font-bold"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.mapQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {L({ bn: 'মানচিত্রে দেখুন', en: 'Open in maps' })}
                  </a>
                </div>
              ) : null}
            </div>
            <div className="mt-3 space-y-2 text-[13px]">
              {(contact?.phones ?? []).filter((ph) => !ph.trim().startsWith('[')).map((phone) => (
                <div key={phone} className="flex items-center gap-2">
                  <TplIcon name="phone" size={14} className="gold-text" />{' '}
                  <span className="font-bold" dir="ltr">
                    {clean(phone)}
                  </span>
                  {contact?.phonesNeedVerification ? <VerifyTagClient locale={locale} /> : null}
                </div>
              ))}
              <div className="flex items-center gap-2">
                <TplIcon name="mail" size={14} className="gold-text" />{' '}
                <span className="font-bold">
                  {contact && !L(contact.email).trim().startsWith('[') ? clean(L(contact.email)) : ''}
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
              {steps(section.road)}
            </ol>
          </div>

          <div className="glass card-hover rounded-2xl p-5" data-reveal>
            <div className="flex items-center gap-2 text-[15px] font-bold">
              <TplIcon name="train" size={17} className="gold-text" />{' '}
              {L({ bn: 'রেলপথে', en: 'By Rail' })}
            </div>
            <ol className="muted mt-3 list-none space-y-2 text-[13px]">
              {steps(section.rail)}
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
                {section.etiquette.map((s, i) => (
                  <li key={i} className="flex gap-2">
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
