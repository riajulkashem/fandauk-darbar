'use client';

/**
 * Mahfil section — exact port of the template's mahfilSec()/eventCard()
 * plus the guest-pass modals (passFormModal/passCardModal/downloadPass
 * canvas rendering).
 */
import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/routing';
import { ECAT, EVENTS } from '@/lib/template-data';
import type { TplEventCard } from '@/lib/template-adapters';
import type { MahfilSectionContent } from '@/features/content/types';
import { VerifyTagClient } from '@/components/ui/verify-tag-client';
import {
  MBN,
  MEN,
  bnD,
  loc,
  tFmtDate,
  todayISO,
} from '@/lib/template';
import { withLocale } from '@/lib/utils';
import { AppSelect } from '@/components/ui/app-select';
import { API_ENABLED, apiJson } from '@/lib/api';
import { ShamsaSvg, QrSvg, hashStr, mulberry } from '../art';
import { Corners, SecHead, SectionEmpty, TemplateModal, dispCls } from '../primitives';
import { TplIcon } from '../tpl-icon';
import { fdsCopyText, fdsToast } from '../toast';



type EcatKey = keyof typeof ECAT;

interface GuestPass {
  id: string;
  event: string;
  name: string;
  district: string;
  group: string;
  date: string;
}

const PASS_GROUPS = [
  { bn: '১ জন (একক)', en: '1 (Individual)' },
  { bn: '২–৫ জন (ছোট দল)', en: '2–5 (Small Group)' },
  { bn: '৫–১৫ জন (কাফেলা)', en: '5–15 (Kafela / Delegation)' },
];

function uid(prefix: string): string {
  return `${prefix}-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function useCountdown(targetTs: number) {
  const [parts, setParts] = useState({ d: 0, h: 0, m: 0, s: 0 });
  useEffect(() => {
    const update = () => {
      let ms = targetTs - Date.now();
      if (ms < 0) ms = 0;
      setParts({
        d: Math.floor(ms / 864e5),
        h: Math.floor(ms / 36e5) % 24,
        m: Math.floor(ms / 6e4) % 60,
        s: Math.floor(ms / 1e3) % 60,
      });
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [targetTs]);
  return parts;
}

function downloadPass(p: GuestPass, locale: Locale, eventList: TplEventCard[] = EVENTS) {
  const ev = eventList.find((e) => e.id === p.event) ?? eventList[0];
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const ready =
    document.fonts && document.fonts.ready
      ? document.fonts.ready
      : Promise.resolve();
  Promise.resolve(ready)
    .catch(() => undefined)
    .then(() => {
      const cv = document.createElement('canvas');
      cv.width = 1000;
      cv.height = 560;
      const x = cv.getContext('2d')!;
      const g = x.createLinearGradient(0, 0, 1000, 560);
      g.addColorStop(0, '#04130D');
      g.addColorStop(1, '#0B3B28');
      x.fillStyle = g;
      x.fillRect(0, 0, 1000, 560);
      x.strokeStyle = '#D4AF37';
      x.lineWidth = 3;
      x.strokeRect(18, 18, 964, 524);
      x.lineWidth = 1;
      x.strokeStyle = 'rgba(212,175,55,.4)';
      x.strokeRect(28, 28, 944, 504);
      x.save();
      x.translate(88, 86);
      x.strokeStyle = '#F3D98B';
      x.lineWidth = 2;
      [0, 45].forEach((r) => {
        x.save();
        x.rotate((r * Math.PI) / 180);
        x.strokeRect(-24, -24, 48, 48);
        x.restore();
      });
      x.fillStyle = '#F3D98B';
      x.beginPath();
      x.arc(0, 0, 5, 0, 7);
      x.fill();
      x.restore();
      x.fillStyle = '#F3D98B';
      x.font = '700 30px "Hind Siliguri", sans-serif';
      x.fillText(
        L({ bn: 'ফান্দাউক দরবার শরীফ', en: 'Fandauk Darbar Sharif' }),
        146,
        80,
      );
      x.fillStyle = '#C9BFA3';
      x.font = '400 17px "Hind Siliguri", sans-serif';
      x.fillText(
        L({
          bn: 'নাসিরনগর, ব্রাহ্মণবাড়িয়া • ডিজিটাল মেহমান পাস',
          en: 'Nasirnagar, Brahmanbaria • Digital Guest Pass',
        }),
        146,
        108,
      );
      x.fillStyle = '#F7F3E8';
      x.font = '600 24px "Hind Siliguri", sans-serif';
      x.fillText(`${L(ev.t)}  •  ${tFmtDate(locale, ev.date)}`, 60, 182);
      x.fillStyle = '#F3D98B';
      x.font = '700 46px "Hind Siliguri", sans-serif';
      x.fillText(p.name, 60, 252);
      x.fillStyle = '#F7F3E8';
      x.font = '400 21px "Hind Siliguri", sans-serif';
      x.fillText(
        `${L({ bn: 'জেলা', en: 'District' })}: ${p.district}   •   ${L({ bn: 'সঙ্গী', en: 'Group' })}: ${p.group}`,
        60,
        298,
      );
      x.fillStyle = '#D4AF37';
      x.font = '700 40px "Cinzel Decorative", serif';
      x.fillText(p.id, 60, 376);
      x.fillStyle = '#C9BFA3';
      x.font = '400 17px "Hind Siliguri", sans-serif';
      x.fillText(
        L({
          bn: 'স্থান: ফান্দাউক দরবার শরীফ ময়দান, নাসিরনগর',
          en: 'Venue: Fandauk Darbar Sharif Maidan, Nasirnagar',
        }),
        60,
        424,
      );
      x.fillText(
        L({
          bn: 'মুসাফিরখানায় এই কোড দেখিয়ে চেক-ইন করুন • জাযাকাল্লাহু খাইরান',
          en: 'Show this code at musafirkhana check-in • Jazakallahu khairan',
        }),
        60,
        462,
      );
      const rnd = mulberry(hashStr(p.id));
      const q = 7;
      const qx = 742;
      const qy = 250;
      x.fillStyle = '#F7F3E8';
      x.fillRect(qx - 14, qy - 14, 21 * q + 28, 21 * q + 28);
      x.fillStyle = '#04130D';
      for (let yy = 0; yy < 21; yy++)
        for (let xx = 0; xx < 21; xx++) {
          const f =
            (xx < 8 && yy < 8) || (xx > 12 && yy < 8) || (xx < 8 && yy > 12);
          if (!f && rnd() < 0.44) x.fillRect(qx + xx * q, qy + yy * q, q, q);
        }
      const fin = (fx: number, fy: number) => {
        x.fillStyle = '#04130D';
        x.fillRect(qx + fx * q, qy + fy * q, 7 * q, 7 * q);
        x.fillStyle = '#F7F3E8';
        x.fillRect(qx + (fx + 1) * q, qy + (fy + 1) * q, 5 * q, 5 * q);
        x.fillStyle = '#04130D';
        x.fillRect(qx + (fx + 2) * q, qy + (fy + 2) * q, 3 * q, 3 * q);
      };
      fin(0, 0);
      fin(14, 0);
      fin(0, 14);
      const a = document.createElement('a');
      a.download = p.id + '.png';
      a.href = cv.toDataURL('image/png');
      a.click();
      fdsToast(
        locale === 'bn'
          ? 'মেহমান পাস ডাউনলোড হয়েছে'
          : 'Guest pass downloaded',
        'ok',
      );
    });
}

export function MahfilSection({
  locale,
  standalone = false,
  events,
  section,
}: {
  locale: Locale;
  standalone?: boolean;
  /** API mode: repository mahfils mapped to the template event shape. */
  events?: TplEventCard[];
  /** CMS mahfil-section document (backend `mahfil_section` setting). */
  section: MahfilSectionContent;
}) {
  const eventList: TplEventCard[] = events ?? EVENTS;
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);
  const [filter, setFilter] = useState<string>('all');
  // Hero tile + countdown follow the actual next major gathering: the
  // next upcoming annual event when one exists, else the next upcoming
  // event, else the earliest listed.
  const sorted = [...eventList].sort((a, b) => a.date.localeCompare(b.date));
  const today = todayISO();
  const upcoming = sorted.filter((e) => e.date >= today);
  const nextEvent =
    upcoming.find((e) => e.cat === 'annual') ?? upcoming[0] ?? sorted[0];
  const cd = useCountdown(
    nextEvent ? Date.parse(`${nextEvent.date}T09:00:00+06:00`) : 0,
  );
  const [passEvent, setPassEvent] = useState<TplEventCard | null>(null);
  const [passData, setPassData] = useState<GuestPass | null>(null);
  const [formError, setFormError] = useState(false);

  const cats: Array<[string, { bn: string; en: string }]> = useMemo(
    () =>
      [
        ['all', { bn: 'সব', en: 'All' }] as [string, { bn: string; en: string }],
        ...(Object.keys(ECAT) as EcatKey[]).map(
          (k) => [k, ECAT[k]] as [string, { bn: string; en: string }],
        ),
      ] as Array<[string, { bn: string; en: string }]>,
    [],
  );
  const list = eventList.filter(
    (e) => filter === 'all' || e.cat === filter,
  );

  const tiles: Array<[string, number, { bn: string; en: string }]> = [
    ['cd-d', cd.d, { bn: 'দিন', en: 'Days' }],
    ['cd-h', cd.h, { bn: 'ঘণ্টা', en: 'Hrs' }],
    ['cd-m', cd.m, { bn: 'মিনিট', en: 'Min' }],
    ['cd-s', cd.s, { bn: 'সেকেন্ড', en: 'Sec' }],
  ];

  const submitPass = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('pname') ?? '').trim();
    const mobile = String(fd.get('pmobile') ?? '').trim();
    const district = String(fd.get('pdistrict') ?? '').trim();
    if (!name || !mobile || !district || !passEvent) {
      setFormError(true);
      fdsToast(
        locale === 'bn'
          ? 'প্রয়োজনীয় ঘর পূরণ করুন'
          : 'Please fill the required fields',
        'warn',
      );
      return;
    }
    setFormError(false);
    let passId = uid('FDS');
    if (API_ENABLED) {
      // Dynamic mode: register the booking request with the backend and
      // use its reference code on the pass; failures show an error and
      // no pass is generated.
      try {
        const created = await apiJson<{ code?: string }>(
          '/api/v1/mahfil/bookings/',
          {
            method: 'POST',
            body: JSON.stringify({
              name,
              mobile,
              district,
              preferred_date: passEvent.date,
              event_type_bn: String(fd.get('pgroup') ?? ''),
              event_type_en: String(fd.get('pgroup') ?? ''),
              slot_code: passEvent.id,
            }),
          },
        );
        if (created.code) passId = created.code;
      } catch {
        fdsToast(
          locale === 'bn'
            ? 'পাস তৈরি করা যায়নি — আবার চেষ্টা করুন'
            : 'Could not generate the pass — please try again',
          'err',
        );
        return;
      }
    }
    setPassData({
      id: passId,
      event: passEvent.id,
      name,
      district,
      group: String(fd.get('pgroup') ?? ''),
      date: todayISO(),
    });
    setPassEvent(null);
  };

  const passEv = passData
    ? (eventList.find((e) => e.id === passData.event) ?? eventList[0])
    : null;

  return (
    <section id="sec-mahfil" className="sec-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={3}
          locale={locale}
          fullPageHref={standalone ? undefined : withLocale(locale, '/mahfil')}
          title={L(section.heading)}
        />

        <div
          className="glass relative mb-8 overflow-hidden rounded-3xl p-6 sm:p-8"
          data-reveal
        >
          <Corners />
          <div className="pointer-events-none absolute -top-10 -right-10 opacity-20">
            <ShamsaSvg size={220} />
          </div>
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div>
              <span className="chip cat-gold mb-2">
                <TplIcon name="star" size={13} />{' '}
                {L(section.nextChip)}
              </span>
              <h3
                className={`${dispCls(locale)} text-2xl font-bold sm:text-3xl`}
              >
                {nextEvent ? L(nextEvent.t) : ''}
              </h3>
              <p className="muted mt-1.5 text-[13.5px]">
                {nextEvent ? tFmtDate(locale, nextEvent.date) : ''} •{' '}
                {nextEvent ? L(nextEvent.venue) : ''} •{' '}
                {nextEvent ? L(nextEvent.time) : ''}
              </p>
            </div>
            <div className="flex gap-2.5" id="countdown" aria-live="polite">
              {tiles.map(([id, v, label]) => (
                <div
                  key={id}
                  className="min-w-[70px] rounded-2xl px-3.5 py-3 text-center"
                  style={{
                    background: 'var(--secondary)',
                    border: '1px solid var(--glass-border)',
                  }}
                >
                  <div
                    id={id}
                    className="gold-grad font-enD text-2xl font-bold tabular-nums sm:text-3xl"
                  >
                    {locale === 'bn'
                      ? bnD(String(v).padStart(2, '0'))
                      : String(v).padStart(2, '0')}
                  </div>
                  <div className="muted mt-0.5 text-[10.5px] font-bold">
                    {L(label)}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative mt-6 flex flex-wrap gap-2.5">
            <button
              className="btn-gold"
              onClick={() => setPassEvent(nextEvent ?? eventList[0])}
            >
              <TplIcon name="ticket" size={16} />{' '}
              {L(section.passButton)}
            </button>
            <Link
              href={withLocale(locale, '/mahfil/book')}
              className="btn-line"
            >
              <TplIcon name="cal" size={16} />{' '}
              {L(section.bookButton)}
            </Link>
          </div>
        </div>

        <div
          className="pill-scroll mb-5 flex gap-2 overflow-x-auto pb-2"
          data-reveal
        >
          {cats.map(([k, label]) => {
            const count =
              k === 'all'
                ? eventList.length
                : eventList.filter((e) => e.cat === k).length;
            return (
              <button
                key={k}
                className={`jump-pill${filter === k ? ' on' : ''}`}
                onClick={() => setFilter(k)}
              >
                {L(label)}{' '}
                <span className="mute2">
                  ({locale === 'bn' ? bnD(count) : count})
                </span>
              </button>
            );
          })}
        </div>

        {eventList.length === 0 ? <SectionEmpty locale={locale} /> : null}
        <div
          id="event-grid"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {list.map((e) => {
            const d = new Date(`${e.date}T00:00:00`);
            const cat = ECAT[e.cat as EcatKey];
            return (
              <article
                key={e.id}
                className="glass card-hover flex flex-col overflow-hidden rounded-2xl"
                data-reveal
              >
                <div className="flex items-stretch">
                  <div
                    className="flex w-20 flex-none flex-col items-center justify-center py-4"
                    style={{
                      background:
                        'linear-gradient(160deg,var(--emerald-deep),var(--secondary))',
                      borderRight: '1px solid var(--glass-border)',
                    }}
                  >
                    <span className="gold-text font-enD text-3xl font-bold">
                      {locale === 'bn' ? bnD(d.getDate()) : d.getDate()}
                    </span>
                    <span className="muted text-[11px] font-bold">
                      {locale === 'bn'
                        ? MBN[d.getMonth()].slice(0, 4)
                        : MEN[d.getMonth()]}
                    </span>
                    <span className="mute2 text-[10px]">
                      {locale === 'bn'
                        ? bnD(d.getFullYear())
                        : d.getFullYear()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 p-4">
                    <span className={`chip ${cat.cls}`}>{L(cat)}</span>
                    <h3 className="mt-2 text-[15px] leading-snug font-bold">
                      {L(e.t)}
                      {e.verify ? <VerifyTagClient locale={locale} /> : null}
                    </h3>
                    <div className="muted mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px]">
                      <span className="inline-flex items-center gap-1">
                        <TplIcon name="pin" size={12} /> {L(e.venue)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <TplIcon name="clock" size={12} /> {L(e.time)}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="muted flex-1 px-4 pb-3 text-[12.5px] leading-relaxed">
                  {L(e.d)}
                </p>
                <div className="flex gap-2 p-4 pt-0">
                  <button
                    className="btn-line flex-1 !py-2 text-[12.5px]"
                    onClick={() => setPassEvent(e)}
                  >
                    <TplIcon name="ticket" size={14} />{' '}
                    {L(section.cardPassButton)}
                  </button>
                  <Link
                    href={withLocale(locale, `/mahfil/book?event=${e.id}`)}
                    className="btn-gold flex-1 !py-2 text-[12.5px]"
                  >
                    {L(section.cardBookButton)}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Guest pass form modal */}
      <TemplateModal
        open={passEvent !== null}
        onClose={() => setPassEvent(null)}
        size="sm"
      >
        {passEvent ? (
          <>
            <div className="mb-5 text-center">
              <span className="gold-text">
                <TplIcon name="ticket" size={30} className="mx-auto" />
              </span>
              <h2
                className={`${dispCls(locale)} mt-2 text-xl font-bold`}
              >
                {L({
                  bn: 'ডিজিটাল মেহমান পাস',
                  en: 'Digital Guest Pass',
                })}
              </h2>
              <div className="chip cat-gold mt-2">{L(passEvent.t)}</div>
              <p className="muted mx-auto mt-3 max-w-md text-[12.5px]">
                {L({
                  bn: 'মুসাফিরখানা ও মেহমানদারির সুব্যবস্থার জন্য আপনার উপস্থিতির নিবন্ধন কার্ড তৈরি করুন।',
                  en: 'Generate your Musafir & Visitor Attendance Pass for smooth hospitality arrangements.',
                })}
              </p>
            </div>
            <form data-form="pass" className="space-y-4" onSubmit={submitPass}>
              <input type="hidden" name="pevent" value={passEvent.id} />
              <div>
                <label className="lbl" htmlFor="pass-name">
                  {L({
                    bn: 'মুসাফির / জায়েরীনের নাম *',
                    en: 'Visitor full name *',
                  })}
                </label>
                <input
                  className={formError ? 'inp err' : 'inp'}
                  id="pass-name"
                  name="pname"
                  required
                />
              </div>
              <div>
                <label className="lbl" htmlFor="pass-mobile">
                  {L({
                    bn: 'মোবাইল নম্বর *',
                    en: 'Mobile number *',
                  })}
                </label>
                <input
                  className={formError ? 'inp err' : 'inp'}
                  id="pass-mobile"
                  name="pmobile"
                  inputMode="tel"
                  placeholder="01XXXXXXXXX"
                  required
                />
              </div>
              <div>
                <label className="lbl" htmlFor="pass-district">
                  {L({
                    bn: 'জেলা / শহর *',
                    en: 'District / City *',
                  })}
                </label>
                <input
                  className={formError ? 'inp err' : 'inp'}
                  id="pass-district"
                  name="pdistrict"
                  required
                />
              </div>
              <div>
                <label className="lbl" htmlFor="pass-group">
                  {L({
                    bn: 'সফরসঙ্গী সংখ্যা',
                    en: 'Group size',
                  })}
                </label>
                <AppSelect
                  id="pass-group"
                  name="pgroup"
                  options={PASS_GROUPS.map((g) => ({ value: L(g), label: L(g) }))}
                />
              </div>
              <button className="btn-gold w-full !py-3.5" type="submit">
                <TplIcon name="ticket" size={16} />{' '}
                {L({
                  bn: 'ডিজিটাল মেহমান পাস তৈরি করুন',
                  en: 'Generate Digital Guest Pass',
                })}
              </button>
            </form>
          </>
        ) : null}
      </TemplateModal>

      {/* Guest pass card modal */}
      <TemplateModal
        open={passData !== null}
        onClose={() => setPassData(null)}
        size="sm"
      >
        {passData && passEv ? (
          <>
            <div
              className="relative overflow-hidden rounded-3xl"
              style={{
                background:
                  'linear-gradient(150deg,#04130D,#0B3B28)',
                border: '1px solid rgba(212,175,55,.5)',
              }}
            >
              <div
                className="pointer-events-none absolute inset-2 rounded-2xl"
                style={{ border: '1px solid rgba(212,175,55,.25)' }}
              />
              <div className="relative p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span style={{ color: '#F3D98B' }}>
                      <TplIcon name="star" size={24} />
                    </span>
                    <div>
                      <div
                        className="text-[14px] font-bold"
                        style={{ color: '#F7F3E8' }}
                      >
                        {L({
                          bn: 'ফান্দাউক দরবার শরীফ',
                          en: 'Fandauk Darbar Sharif',
                        })}
                      </div>
                      <div
                        className="text-[10.5px]"
                        style={{ color: '#C9BFA3' }}
                      >
                        {L({
                          bn: 'ডিজিটাল মেহমান পাস',
                          en: 'Digital Guest Pass',
                        })}
                      </div>
                    </div>
                  </div>
                  <span
                    className="chip"
                    style={{
                      background: 'rgba(212,175,55,.15)',
                      color: '#F3D98B',
                      borderColor: 'rgba(212,175,55,.4)',
                    }}
                  >
                    {L({ bn: 'মেহমান পাস', en: 'Guest pass' })}
                  </span>
                </div>
                <div
                  className="mt-4 text-[12.5px] font-semibold"
                  style={{ color: '#C9BFA3' }}
                >
                  {L(passEv.t)} • {tFmtDate(locale, passEv.date)}
                </div>
                <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div
                      className="text-2xl font-bold"
                      style={{ color: '#F3D98B' }}
                    >
                      {passData.name}
                    </div>
                    <div
                      className="mt-1 text-[13px]"
                      style={{ color: '#F7F3E8' }}
                    >
                      {L({ bn: 'জেলা', en: 'District' })}: {passData.district}{' '}
                      • {L({ bn: 'সঙ্গী', en: 'Group' })}: {passData.group}
                    </div>
                    <div
                      className="font-enD mt-3 text-xl font-bold"
                      style={{ color: '#D4AF37' }}
                    >
                      {passData.id}
                    </div>
                  </div>
                  <span
                    className="qr-wrap"
                    style={{ background: '#F7F3E8', color: '#04130D' }}
                  >
                    <QrSvg seed={passData.id} size={92} />
                  </span>
                </div>
                <div
                  className="ticket-perf mt-5 pt-4 text-[11px]"
                  style={{
                    color: '#C9BFA3',
                    borderColor: 'rgba(212,175,55,.35)',
                  }}
                >
                  {L({
                    bn: 'স্থান: ফান্দাউক দরবার শরীফ ময়দান, নাসিরনগর • মুসাফিরখানায় এই কোড দেখিয়ে চেক-ইন করুন।',
                    en: 'Venue: Fandauk Darbar Sharif Maidan, Nasirnagar • Show this code at musafirkhana check-in.',
                  })}
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                className="btn-gold flex-1 !py-3"
                onClick={() => downloadPass(passData, locale, eventList)}
              >
                <TplIcon name="dl" size={16} />{' '}
                {L({
                  bn: 'পাস ডাউনলোড (PNG)',
                  en: 'Download Pass (PNG)',
                })}
              </button>
              <button
                className="btn-line !py-3"
                onClick={() => fdsCopyText(passData.id, locale)}
              >
                <TplIcon name="copy" size={15} />{' '}
                {L({ bn: 'কোড কপি', en: 'Copy code' })}
              </button>
            </div>
          </>
        ) : null}
      </TemplateModal>
    </section>
  );
}
