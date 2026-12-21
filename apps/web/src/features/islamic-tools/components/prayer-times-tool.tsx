'use client';

/**
 * Prayer panel — location-based, API-backed:
 * - Times come from the Aladhan API (api.aladhan.com/v1/timings,
 *   method=1 University of Islamic Sciences Karachi, school=1 Hanafi,
 *   iso8601) for the viewer's coordinates, cached per day+location.
 * - The visitor's browser geolocation is used when already granted,
 *   or via the "My location" button; otherwise the default district
 *   coordinates are used. The local `adhan` calculation renders
 *   instantly and remains as the offline fallback.
 * Rows keep the template's prayerPanel() markup exactly.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { bnD, loc, tFmtDate, tFmtTime } from '@/lib/template';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsToast } from '@/components/template/toast';
import {
  formatCoords,
  grantedCoords,
  requestCoords,
  type GeoCoords,
} from '../geo';
import {
  ALADHAN_METHOD_MAP,
  aladhanSchoolNumber,
  calculateTimes,
  parseISODate,
  pickNextPrayer,
} from '../prayer';
import type {
  DistrictOption,
  PrayerName,
  PrayerSettings,
} from '../types';

const ROWS: Array<{
  k: string;
  icon: string;
  name: { bn: string; en: string };
}> = [
  { k: 'fajr', icon: 'moon', name: { bn: 'ফজর', en: 'Fajr' } },
  { k: 'sunrise', icon: 'sun', name: { bn: 'শুরুক', en: 'Sunrise' } },
  { k: 'ishraq', icon: 'sun', name: { bn: 'ইশরাক', en: 'Ishraq' } },
  { k: 'dhuhr', icon: 'sun', name: { bn: 'যোহর', en: 'Dhuhr' } },
  { k: 'asr', icon: 'clock', name: { bn: 'আসর (হানাফি)', en: 'Asr (Hanafi)' } },
  { k: 'maghrib', icon: 'moon', name: { bn: 'মাগরিব', en: 'Maghrib' } },
  { k: 'isha', icon: 'moon', name: { bn: 'এশা', en: 'Isha' } },
];

const API_NAMES: Record<string, PrayerName> = {
  Fajr: 'fajr',
  Sunrise: 'sunrise',
  Dhuhr: 'dhuhr',
  Asr: 'asr',
  Maghrib: 'maghrib',
  Isha: 'isha',
};

type ApiTimes = Partial<Record<PrayerName, Date>>;

export function PrayerTimesTool({
  districts,
  settings,
  locale,
  todayISO,
}: {
  districts: DistrictOption[];
  settings?: PrayerSettings;
  locale: Locale;
  todayISO: string;
}) {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const methodCode = settings?.methodCode ?? 'KARACHI';
  const madhab = settings?.madhab ?? 'HANAFI';
  const fallback = districts[0];
  const [coords, setCoords] = useState<GeoCoords>({
    latitude: fallback?.latitude ?? 24.2,
    longitude: fallback?.longitude ?? 91.2,
  });
  const [apiTimes, setApiTimes] = useState<ApiTimes>({});
  // Null until mount so SSR and first client render agree (the
  // next-prayer chip/highlight fill in after hydration).
  const [now, setNow] = useState<Date | null>(null);
  const fetchedFor = useRef<string>('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- live clock sync on mount
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Use the visitor's location when permission was already granted.
  useEffect(() => {
    let cancelled = false;
    grantedCoords().then((c) => {
      if (!cancelled && c) setCoords(c);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Aladhan API (configured method/madhab) for the active coordinates, cached daily.
  useEffect(() => {
    const { latitude: lat, longitude: lng } = coords;
    const aladhanMethod = ALADHAN_METHOD_MAP[methodCode] ?? 1;
    const aladhanSchool = aladhanSchoolNumber(madhab);
    const key = `${todayISO}|${lat.toFixed(3)}|${lng.toFixed(3)}|${aladhanMethod}|${aladhanSchool}`;
    if (fetchedFor.current === key) return;
    fetchedFor.current = key;
    let cancelled = false;

    const cacheKey = `fds-prayer-api-${key}`;
    const apply = (map: ApiTimes) => {
      if (!cancelled) setApiTimes(map);
    };
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        const map: ApiTimes = {};
        (Object.entries(parsed) as Array<[string, string]>).forEach(
          ([name, iso]) => {
            map[name as PrayerName] = new Date(iso);
          },
        );
        apply(map);
        return;
      }
    } catch {
      // cache unavailable — fetch below
    }

    const [yyyy, mm, dd] = todayISO.split('-');
    const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lng}&method=${aladhanMethod}&school=${aladhanSchool}&iso8601=true`;
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('bad')))
        )
      .then((json) => {
        const timings = (
          json as { data?: { timings?: Record<string, string> } }
        ).data?.timings;
        if (!timings) return;
        const map: ApiTimes = {};
        const stored: Record<string, string> = {};
        Object.entries(API_NAMES).forEach(([apiKey, name]) => {
          const iso = timings[apiKey];
          if (iso) {
            map[name] = new Date(iso);
            stored[name] = iso;
          }
        });
        try {
          localStorage.setItem(cacheKey, JSON.stringify(stored));
        } catch {
          // cache is best-effort
        }
        apply(map);
      })
      .catch(() => {
        fetchedFor.current = '';
        // offline/API failure — local adhan calculation stays on screen
      });
    return () => {
      cancelled = true;
    };
  }, [coords, todayISO, methodCode, madhab]);

  const baseTimes = useMemo(
    () =>
      calculateTimes(
        {
          latitude: coords.latitude,
          longitude: coords.longitude,
        } as DistrictOption,
        parseISODate(todayISO),
        methodCode,
        madhab,
      ),
    [coords, todayISO, methodCode, madhab],
  );
  const merged = useMemo(
    () =>
      baseTimes.map((t) => ({
        name: t.name,
        date: apiTimes[t.name] ?? t.date,
      })),
    [baseTimes, apiTimes],
  );
  const nextPrayer = useMemo(
    () => (now ? pickNextPrayer(merged, now) : ''),
    [merged, now],
  );

  const byName = new Map(merged.map((t) => [t.name, t.date]));
  const sunrise = byName.get('sunrise');
  const values: Record<string, Date | undefined> = {
    fajr: byName.get('fajr'),
    sunrise,
    ishraq: sunrise ? new Date(sunrise.getTime() + 20 * 60_000) : undefined,
    dhuhr: byName.get('dhuhr'),
    asr: byName.get('asr'),
    maghrib: byName.get('maghrib'),
    isha: byName.get('isha'),
  };

  const nextDate = values[nextPrayer];
  const diffMs = now && nextDate ? nextDate.getTime() - now.getTime() : 0;
  const diffH = Math.floor(diffMs / 3_600_000);
  const diffM = Math.floor((diffMs % 3_600_000) / 60_000);
  const nextName =
    ROWS.find((r) => r.k === nextPrayer)?.name ?? { bn: '', en: '' };
  const chipText = nextDate
    ? `${L(nextName)} — ${
        locale === 'bn'
          ? `${bnD(diffH)}${L({ bn: 'ঘ ', en: 'h ' })}${bnD(diffM)}${L({ bn: 'মি বাকি', en: 'm left' })}`
          : `${diffH}h ${diffM}m left`
      }`
    : '';

  async function locate() {
    const c = await requestCoords();
    if (c) {
      setCoords(c);
    } else {
      fdsToast(
        locale === 'bn'
          ? 'অবস্থান পাওয়া যায়নি — অনুমতি যাচাই করুন'
          : 'Location unavailable — check permission',
        'warn',
      );
    }
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[16px] font-bold">
            {tFmtDate(locale, todayISO)}
          </div>
          <div className="muted mt-0.5 text-[12px]">
            {formatCoords(coords, locale)} •{' '}
            {L({
              bn: 'হানাফি আসর • ১৮°/১৮° • করাচি পদ্ধতি',
              en: 'Hanafi Asr • 18°/18° • Karachi method',
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="btn-soft !px-3 !py-1.5 text-[12px]"
            onClick={() => void locate()}
          >
            <TplIcon name="pin" size={13} />{' '}
            {L({
              bn: 'আমার অবস্থান',
              en: 'My location',
            })}
          </button>
          <span className="chip cat-emer">
            <span className="pulse-dot" />
            <span id="next-prayer-chip">{chipText}</span>
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {ROWS.map((r) => {
          const date = values[r.k];
          if (!date) return null;
          const h = date.getHours() + date.getMinutes() / 60;
          const ft = tFmtTime(locale, h);
          const isNext = nextPrayer === r.k;
          return (
            <div
              key={r.k}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 transition-all${isNext ? ' sel-ring' : ''}`}
              style={{
                background: 'var(--secondary)',
                border: '1px solid var(--glass-border)',
              }}
              data-prayer-row={r.k}
            >
              <span className="gold-text flex-none">
                <TplIcon name={r.icon} size={17} />
              </span>
              <span className="flex-1 text-[14px] font-bold">
                {L(r.name)}
              </span>
              {isNext ? (
                <span className="chip cat-gold hidden sm:inline-flex">
                  {L({ bn: 'পরবর্তী', en: 'Next' })}
                </span>
              ) : null}
              <span
                className={`font-enD text-lg font-bold tabular-nums${isNext ? ' gold-text' : ''}`}
              >
                {ft.hm}
              </span>
              <span className="muted w-10 text-right text-[11px]">
                {ft.per}
              </span>
            </div>
          );
        })}
      </div>

      <div className="muted mt-4 flex gap-2 text-[11.5px]">
        <TplIcon name="info" size={14} className="mt-0.5 flex-none" />
        <span>
          {L({
            bn: 'সময়গুলো জ্যোতির্বৈজ্ঞানিক পদ্ধতিতে গণনা করা (ইসলামিক ফাউন্ডেশন ১৮° মান); যোহরে ২ ও মাগরিবে ১ মিনিট ইহতিয়াত যুক্ত। স্থানীয় মসজিদের জামাতের সময় অনুসরণ করুন।',
            en: 'Times are computed astronomically (Islamic Foundation 18° convention) with 2-min Dhuhr and 1-min Maghrib precaution. Follow your local mosque’s jamaat.',
          })}
        </span>
      </div>
    </div>
  );
}
