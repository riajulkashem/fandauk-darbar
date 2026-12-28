'use client';

/**
 * Booking request — exact port of the template's bookingView():
 * glass form with corner accents, selected-event side card, perks,
 * previous-requests list, and the success panel with reference QR.
 */
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/routing';
import { EVENTS } from '@/lib/template-data';
import { loc, tFmtDate } from '@/lib/template';
import { QrSvg } from '@/components/template/art';
import {
  Corners,
  RouteHeader,
  dispCls,
} from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsCopyText, fdsToast } from '@/components/template/toast';
import { withLocale } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { AppSelect } from '@/components/ui/app-select';
import { API_ENABLED, apiJson } from '@/lib/api';

type TplEvent = (typeof EVENTS)[number];

interface Booking {
  id: string;
  event: string;
  eventId: string;
  name: string;
  phone: string;
  district: string;
  group: string;
  date: string;
  nights: string;
  musa: string;
}

const BOOKINGS_KEY = 'fds-bookings';
const GROUPS = [
  { bn: '১ জন', en: '1 person' },
  { bn: '২–৫ জন', en: '2–5 people' },
  { bn: '৫–১৫ জন (কাফেলা)', en: '5–15 (kafela)' },
  { bn: '১৫+ জন', en: '15+ people' },
];
const NIGHTS = [
  { bn: 'দিনে ফিরে যাব', en: 'Day visit' },
  { bn: '১ রাত', en: '1 night' },
  { bn: '২ রাত', en: '2 nights' },
  { bn: '৩+ রাত', en: '3+ nights' },
];

function loadBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_KEY);
    return raw ? (JSON.parse(raw) as Booking[]) : [];
  } catch {
    return [];
  }
}

export function BookingView({
  locale,
  initialEventId,
  events,
}: {
  locale: Locale;
  initialEventId?: string;
  /** API mode: repository mahfils mapped to the template event shape. */
  events?: TplEvent[];
}) {
  const eventList = events ?? EVENTS;
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [submitted, setSubmitted] = useState<Booking | null>(null);
  const [errorFields, setErrorFields] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string>(
    eventList.some((e) => e.id === initialEventId)
      ? (initialEventId as string)
      : (eventList[0]?.id ?? ''),
  );
  const ev: TplEvent | undefined =
    eventList.find((e) => e.id === selectedId) ?? eventList[0];

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- external store sync on mount
    setBookings(loadBookings());
  }, []);

  const homeHref = withLocale(locale, '/');

  if (!ev) {
    return (
      <>
        <RouteHeader
          locale={locale}
          homeHref={homeHref}
          kicker={L({ bn: 'মাহফিল', en: 'Mahfil' })}
          title={L({ bn: 'বুকিং রিকোয়েস্ট', en: 'Booking Request' })}
        />
        <div className="mx-auto max-w-xl px-4 pb-20">
          <div className="glass relative rounded-3xl p-10 text-center">
            <Corners />
            <p className="muted">
              {L({
                bn: 'এখন কোনো আসন খোলা নেই। নতুন মাহফিলের তারিখ প্রকাশ হলে এখানে দেখতে পাবেন।',
                en: 'No mahfil dates are open for booking right now. New dates will appear here once published.',
              })}
            </p>
          </div>
        </div>
      </>
    );
  }

  const perks = [
    {
      bn: 'আবাসন ও লঙ্গর সম্পূর্ণ বিনামূল্যে',
      en: 'Lodging & langar are completely free',
    },
    {
      bn: 'নারী ও পরিবারের জন্য পৃথক ব্লক',
      en: 'Separate blocks for women & families',
    },
    {
      bn: 'রেফারেন্স কোড দেখিয়ে মুসাফিরখানায় চেক-ইন',
      en: 'Check in at musafirkhana with your reference code',
    },
  ];

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('bname') ?? '').trim();
    const phone = String(fd.get('bphone') ?? '').trim();
    const district = String(fd.get('bdistrict') ?? '').trim();
    const missing = [
      ...(!name ? ['bname'] : []),
      ...(!phone ? ['bphone'] : []),
      ...(!district ? ['bdistrict'] : []),
    ];
    if (missing.length) {
      setErrorFields(missing);
      fdsToast(
        locale === 'bn'
          ? 'প্রয়োজনীয় ঘর পূরণ করুন'
          : 'Please fill the required fields',
        'warn',
      );
      return;
    }
    setErrorFields([]);
    const eventObj =
      eventList.find((x) => x.id === String(fd.get('bevent') ?? '')) ??
      eventList[0];
    const b: Booking = {
      id: `FDS-BK-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      event: L(eventObj.t),
      eventId: eventObj.id,
      name,
      phone,
      district,
      group: String(fd.get('bgroup') ?? ''),
      date: String(fd.get('bdate') ?? '') || eventObj.date,
      nights: String(fd.get('bnights') ?? ''),
      musa: fd.get('bmusa') ? 'yes' : 'no',
    };
    if (API_ENABLED) {
      try {
        const created = await apiJson<{ code?: string }>(
          '/api/v1/mahfil/bookings/',
          {
            method: 'POST',
            body: JSON.stringify({
              name,
              mobile: phone,
              district,
              preferred_date: b.date,
              event_type_bn: b.group,
              event_type_en: b.group,
              expected_attendance: b.group,
              slot_code: b.eventId,
              // Collected-but-unmodelled fields ride the note so the
              // committee still sees them; schema fields come later.
              note: [
                b.nights ? `Nights: ${b.nights}` : '',
                b.musa === 'yes' ? 'Needs musafirkhana lodging' : '',
              ]
                .filter(Boolean)
                .join(', '),
            }),
          },
        );
        if (created.code) b.id = created.code;
      } catch {
        fdsToast(
          locale === 'bn'
            ? 'বুকিং পাঠানো যায়নি — আবার চেষ্টা করুন'
            : 'Could not send the booking — please try again',
          'err',
        );
        return;
      }
    }
    const next = [b, ...bookings];
    setBookings(next);
    if (!API_ENABLED) {
      try {
        localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable — success panel still shows
      }
    }
    setSubmitted(b);
  };

  const err = (name: string) =>
    cn('inp', errorFields.includes(name) && 'err');

  const successPanel = submitted ? (
    <div className="glass relative rounded-3xl p-8 text-center lg:col-span-2">
      <Corners />
      <div
        className="inline-flex h-16 w-16 items-center justify-center rounded-full"
        style={{
          background:
            'linear-gradient(135deg,var(--accent-champagne),var(--accent-gold))',
          color: 'var(--gold-ink)',
        }}
      >
        <TplIcon name="check" size={30} />
      </div>
      <h2 className={`${dispCls(locale)} mt-4 text-2xl font-bold`}>
        {L({
          bn: 'বুকিং রিকোয়েস্ট গৃহীত হয়েছে!',
          en: 'Booking Request Received!',
        })}
      </h2>
      <p className="muted mt-2 text-[13.5px]">
        {L({
          bn: 'খেদমত কমিটি যাচাই করে যোগাযোগ করবে ইনশাআল্লাহ।',
          en: 'The seva committee will review your request and get in touch, inshaAllah.',
        })}
      </p>
      <div className="gold-grad font-enD mt-5 text-3xl font-bold">
        {submitted.id}
      </div>
      <div className="mt-4 flex justify-center">
        <span className="qr-wrap">
          <QrSvg seed={submitted.id} size={100} />
        </span>
      </div>
      <div className="mx-auto mt-6 grid max-w-lg gap-3 text-left text-[13px] sm:grid-cols-2">
        <div
          className="rounded-xl p-3"
          style={{ background: 'var(--secondary)' }}
        >
          <div className="lbl !mb-1">
            {L({ bn: 'আয়োজন', en: 'Event' })}
          </div>
          <div className="font-bold">{submitted.event}</div>
        </div>
        <div
          className="rounded-xl p-3"
          style={{ background: 'var(--secondary)' }}
        >
          <div className="lbl !mb-1">
            {L({ bn: 'আগমন', en: 'Arrival' })}
          </div>
          <div className="font-bold">
            {tFmtDate(locale, submitted.date)}
          </div>
        </div>
        <div
          className="rounded-xl p-3"
          style={{ background: 'var(--secondary)' }}
        >
          <div className="lbl !mb-1">
            {L({ bn: 'নাম', en: 'Name' })}
          </div>
          <div className="font-bold">
            {submitted.name} • {submitted.district}
          </div>
        </div>
        <div
          className="rounded-xl p-3"
          style={{ background: 'var(--secondary)' }}
        >
          <div className="lbl !mb-1">
            {L({ bn: 'আবাসন', en: 'Lodging' })}
          </div>
          <div className="font-bold">
            {submitted.musa === 'yes'
              ? L({
                  bn: 'মুসাফিরখানা ✓',
                  en: 'Musafirkhana ✓',
                })
              : L({ bn: 'প্রয়োজন নেই', en: 'Not needed' })}{' '}
            • {submitted.nights}
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <button
          className="btn-gold !py-2.5"
          onClick={() => fdsCopyText(submitted.id, locale)}
        >
          <TplIcon name="copy" size={15} />{' '}
          {L({ bn: 'রেফারেন্স কপি', en: 'Copy reference' })}
        </button>
        <button
          className="btn-line !py-2.5"
          onClick={() => setSubmitted(null)}
        >
          <TplIcon name="reset" size={15} />{' '}
          {L({ bn: 'নতুন বুকিং', en: 'New booking' })}
        </button>
        <Link
          href={withLocale(locale, '/contact')}
          className="btn-soft !py-2.5"
        >
          <TplIcon name="phone" size={15} />{' '}
          {L({ bn: 'যোগাযোগ', en: 'Contact' })}
        </Link>
      </div>
    </div>
  ) : null;

  return (
    <>
      <RouteHeader
        locale={locale}
        homeHref={homeHref}
        kicker={L({ bn: 'মাহফিল ও মজলিস', en: 'Mahfil & Majlis' })}
        title={L({ bn: 'বুকিং রিকোয়েস্ট', en: 'Booking Request' })}
        sub={L({
          bn: 'মুসাফিরখানা ও মেহমানদারির সুব্যবস্থার জন্য আপনার আগমনের তথ্য দিন — রেফারেন্স কোডসহ নিশ্চিতকরণ পাবেন।',
          en: 'Share your arrival details for musafirkhana hospitality — you will receive a confirmation with a reference code.',
        })}
      />
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <div
          id="book-area"
          className="grid gap-6 lg:grid-cols-[1.1fr_.9fr]"
        >
          {submitted ? (
            successPanel
          ) : (
            <>
              <form
                className="glass relative rounded-3xl p-6 sm:p-7"
                data-form="book"
                onSubmit={submit}
              >
                <Corners />
                <div className="space-y-4">
                  <div>
                    <label className="lbl" htmlFor="book-event">
                      {L({ bn: 'আয়োজন *', en: 'Event *' })}
                    </label>
                    <AppSelect
                      name="bevent"
                      id="book-event"
                      value={selectedId}
                      onChange={setSelectedId}
                      options={eventList.map((e) => ({
                        value: e.id,
                        label: `${L(e.t)} — ${tFmtDate(locale, e.date)}`,
                      }))}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="lbl" htmlFor="book-name">
                        {L({ bn: 'নাম *', en: 'Name *' })}
                      </label>
                      <input id="book-name" className={err('bname')} name="bname" required />
                    </div>
                    <div>
                      <label className="lbl" htmlFor="book-phone">
                        {L({ bn: 'মোবাইল *', en: 'Mobile *' })}
                      </label>
                      <input
                        id="book-phone"
                        className={err('bphone')}
                        name="bphone"
                        required
                        inputMode="tel"
                      />
                    </div>
                    <div>
                      <label className="lbl" htmlFor="book-district">
                        {L({ bn: 'জেলা / শহর *', en: 'District / City *' })}
                      </label>
                      <input id="book-district" className={err('bdistrict')} name="bdistrict" required />
                    </div>
                    <div>
                      <label className="lbl" htmlFor="book-group">
                        {L({
                          bn: 'সফরসঙ্গী সংখ্যা',
                          en: 'Group size',
                        })}
                      </label>
                      <AppSelect
                        name="bgroup"
                        id="book-group"
                        options={GROUPS.map((g) => ({ value: L(g), label: L(g) }))}
                      />
                    </div>
                    <div>
                      <label className="lbl" htmlFor="book-date">
                        {L({ bn: 'আগমনের তারিখ', en: 'Arrival date' })}
                      </label>
                      <input
                        className="inp"
                        type="date"
                        name="bdate"
                        id="book-date"
                        key={ev.id}
                        defaultValue={ev.date}
                      />
                    </div>
                    <div>
                      <label className="lbl" htmlFor="book-nights">
                        {L({ bn: 'রাত্রিযাপন', en: 'Nights' })}
                      </label>
                      <AppSelect
                        name="bnights"
                        id="book-nights"
                        options={NIGHTS.map((n) => ({ value: L(n), label: L(n) }))}
                      />
                    </div>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold">
                    <input
                      type="checkbox"
                      name="bmusa"
                      defaultChecked
                      className="h-4 w-4"
                      style={{ accentColor: 'var(--accent-gold)' }}
                    />{' '}
                    {L({
                      bn: 'মুসাফিরখানায় আবাসন প্রয়োজন (বিনামূল্যে)',
                      en: 'Lodging needed at musafirkhana (free)',
                    })}
                  </label>
                  <div>
                    <label className="lbl" htmlFor="book-note">
                      {L({
                        bn: 'বিশেষ প্রয়োজন / মন্তব্য',
                        en: 'Special needs / note',
                      })}
                    </label>
                    <textarea className="inp" rows={2} name="bnote" id="book-note" />
                  </div>
                </div>
                <button className="btn-gold mt-5 w-full !py-3.5" type="submit">
                  <TplIcon name="ticket" size={16} />{' '}
                  {L({
                    bn: 'বুকিং রিকোয়েস্ট পাঠান',
                    en: 'Send Booking Request',
                  })}
                </button>
              </form>

              <div className="glass relative h-fit rounded-3xl p-6">
                <Corners />
                <div className="muted text-[11px] font-bold">
                  {L({
                    bn: 'নির্বাচিত আয়োজন',
                    en: 'Selected Event',
                  })}
                </div>
                <h3 className="mt-2 text-[17px] font-bold">{L(ev.t)}</h3>
                <div className="muted mt-2 space-y-1.5 text-[12.5px]">
                  <div className="flex items-center gap-2">
                    <TplIcon name="cal" size={13} />{' '}
                    {tFmtDate(locale, ev.date)}
                  </div>
                  <div className="flex items-center gap-2">
                    <TplIcon name="clock" size={13} /> {L(ev.time)}
                  </div>
                  <div className="flex items-center gap-2">
                    <TplIcon name="pin" size={13} /> {L(ev.venue)}
                  </div>
                </div>
                <div className="hairline my-4" />
                <ul className="muted space-y-2 text-[12.5px]">
                  {perks.map((s) => (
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
                {bookings.length ? (
                  <>
                    <div className="hairline my-4" />
                    <div className="muted mb-2 text-[11px] font-bold">
                      {L({
                        bn: 'আপনার রিকোয়েস্ট',
                        en: 'Your requests',
                      })}
                    </div>
                    {bookings.map((b) => (
                      <div
                        key={b.id}
                        className="flex justify-between gap-2 py-1.5 text-[12px]"
                        style={{
                          borderBottom:
                            '1px dashed var(--glass-border)',
                        }}
                      >
                        <span className="gold-text font-bold">{b.id}</span>
                        <span className="muted truncate">{b.event}</span>
                      </div>
                    ))}
                  </>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
