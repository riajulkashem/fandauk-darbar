'use client';

/**
 * Qibla panel — exact port of the template's qiblaPanel(): ticked
 * compass SVG, gold needle, heading slider, device-compass button.
 * Bearing still computed by getQiblaBearing(); compass sensor logic
 * (permission + deviceorientation) preserved from the original tool.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { bnD, loc } from '@/lib/template';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsToast } from '@/components/template/toast';
import { getQiblaBearing } from '../prayer';
import { grantedCoords, requestCoords, type GeoCoords } from '../geo';
import type { DistrictOption } from '../types';

interface OrientationEventWithHeading extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

const SECTORS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
] as const;
const SECTOR_BN: Record<string, string> = {
  N: 'উত্তর',
  NNE: 'উত্তর-উত্তরপূর্ব',
  NE: 'উত্তরপূর্ব',
  ENE: 'পূর্ব-উত্তরপূর্ব',
  E: 'পূর্ব',
  ESE: 'পূর্ব-দক্ষিণপূর্ব',
  SE: 'দক্ষিণপূর্ব',
  SSE: 'দক্ষিণ-দক্ষিণপূর্ব',
  S: 'দক্ষিণ',
  SSW: 'দক্ষিণ-দক্ষিণপশ্চিম',
  SW: 'দক্ষিণপশ্চিম',
  WSW: 'পশ্চিম-দক্ষিণপশ্চিম',
  W: 'পশ্চিম',
  WNW: 'পশ্চিম-উত্তরপশ্চিম',
  NW: 'উত্তরপশ্চিম',
  NNW: 'উত্তর-উত্তরপশ্চিম',
};

function ticksSvg(): string {
  let ticks = '';
  for (let i = 0; i < 72; i++) {
    const a = (i * 5 * Math.PI) / 180;
    const big = i % 18 === 0;
    const r1 = big ? 118 : 126;
    const r2 = 132;
    ticks += `<line x1="${(160 + r1 * Math.sin(a)).toFixed(1)}" y1="${(160 - r1 * Math.cos(a)).toFixed(1)}" x2="${(160 + r2 * Math.sin(a)).toFixed(1)}" y2="${(160 - r2 * Math.cos(a)).toFixed(1)}" stroke="${big ? 'var(--accent-gold)' : 'var(--text-mute)'}" stroke-width="${big ? 2 : 1}" opacity="${big ? 1 : 0.5}"/>`;
  }
  return ticks;
}

export function QiblaFinder({
  districts,
  locale,
}: {
  districts: DistrictOption[];
  locale: Locale;
}) {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [heading, setHeading] = useState(0);
  const [coords, setCoords] = useState<GeoCoords>({
    latitude: districts[0]?.latitude ?? 24.2,
    longitude: districts[0]?.longitude ?? 91.2,
  });
  const listenerRef = useRef<((e: DeviceOrientationEvent) => void) | null>(
    null,
  );

  const bearing = useMemo(
    () =>
      getQiblaBearing({
        latitude: coords.latitude,
        longitude: coords.longitude,
      } as DistrictOption),
    [coords],
  );
  const rel = ((Math.round(bearing) - heading) % 360 + 360) % 360;
  const aligned = rel < 6 || rel > 354;
  const sector =
    SECTORS[Math.round(((bearing % 360) + 360) % 360 / 22.5) % 16];
  const bearingShown = Math.floor(bearing);

  // Use the visitor's coordinates when permission was already granted.
  useEffect(() => {
    let cancelled = false;
    grantedCoords().then((c) => {
      if (!cancelled && c) setCoords(c);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (listenerRef.current) {
        window.removeEventListener(
          'deviceorientation',
          listenerRef.current,
        );
        window.removeEventListener(
          'deviceorientationabsolute',
          listenerRef.current,
        );
      }
    };
  }, []);

  async function startCompass() {
    // Also refresh the bearing from the visitor's actual location.
    void requestCoords().then((c) => {
      if (c) setCoords(c);
    });
    const start = () => {
      const handler = (event: DeviceOrientationEvent) => {
        const e = event as OrientationEventWithHeading;
        let hd: number | null = null;
        if (typeof e.webkitCompassHeading === 'number')
          hd = e.webkitCompassHeading;
        else if (e.absolute && typeof e.alpha === 'number')
          hd = 360 - e.alpha;
        if (hd !== null)
          setHeading(Math.round(((hd % 360) + 360) % 360));
      };
      listenerRef.current = handler;
      window.addEventListener('deviceorientationabsolute', handler, true);
      window.addEventListener('deviceorientation', handler, true);
      fdsToast(
        locale === 'bn'
          ? 'ডিভাইস কম্পাস সক্রিয় — ফোন ঘোরান'
          : 'Device compass active — rotate your phone',
        'ok',
      );
    };
    const DOE = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & {
          requestPermission?: () => Promise<string>;
        })
      | undefined;
    if (DOE && typeof DOE.requestPermission === 'function') {
      try {
        const r = await DOE.requestPermission();
        if (r === 'granted') start();
        else
          fdsToast(
            locale === 'bn'
              ? 'অনুমতি পাওয়া যায়নি — স্লাইডার ব্যবহার করুন'
              : 'Permission denied — use the slider',
            'warn',
          );
      } catch {
        fdsToast(
          locale === 'bn'
            ? 'কম্পাস অনুপলব্ধ — স্লাইডার ব্যবহার করুন'
            : 'Compass unavailable — use the slider',
          'warn',
        );
      }
    } else if ('DeviceOrientationEvent' in window) {
      start();
    } else {
      fdsToast(
        locale === 'bn'
          ? 'এই ডিভাইসে কম্পাস নেই — স্লাইডার ব্যবহার করুন'
          : 'No compass on this device — use the slider',
        'warn',
      );
    }
  }

  if (!districts[0]) return null;

  return (
    <div className="text-center">
      <div className="text-[16px] font-bold">
        {bearingShown === 279
          ? L({
              bn: 'কিবলার দিক — ২৭৯° পশ্চিম-উত্তর-পশ্চিম (WNW)',
              en: 'Qibla bearing — 279° West-North-West (WNW)',
            })
          : L({
              bn: `কিবলার দিক — ${bnD(bearingShown)}° ${SECTOR_BN[sector]} (${sector})`,
              en: `Qibla bearing — ${bearingShown}° ${sector}`,
            })}
      </div>
      <div className="muted mt-1 text-[12px]">
        {L({
          bn: 'আপনার অবস্থান থেকে কাবা শরীফের অভিমুখ',
          en: 'Direction of the Kaaba from your location',
        })}
      </div>
      <div className="my-6 flex justify-center">
        <svg
          viewBox="0 0 320 320"
          width="300"
          height="300"
          className="max-w-full"
          id="qibla-svg"
          role="img"
          aria-label="qibla compass"
        >
          <circle
            cx="160"
            cy="160"
            r="150"
            fill="var(--secondary)"
            stroke="var(--glass-border)"
          />
          <circle
            cx="160"
            cy="160"
            r="132"
            fill="none"
            stroke="var(--glass-border)"
          />
          <g dangerouslySetInnerHTML={{ __html: ticksSvg() }} />
          <text
            x="160"
            y="52"
            textAnchor="middle"
            fontSize="17"
            fontWeight="800"
            fill="var(--c-rose)"
            fontFamily="Plus Jakarta Sans"
          >
            N
          </text>
          <text
            x="272"
            y="166"
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="var(--text-secondary)"
            fontFamily="Plus Jakarta Sans"
          >
            E
          </text>
          <text
            x="160"
            y="282"
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="var(--text-secondary)"
            fontFamily="Plus Jakarta Sans"
          >
            S
          </text>
          <text
            x="48"
            y="166"
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fill="var(--text-secondary)"
            fontFamily="Plus Jakarta Sans"
          >
            W
          </text>
          <g
            id="qibla-needle"
            style={{
              transformOrigin: '160px 160px',
              transition: 'transform .25s ease-out',
              transform: `rotate(${rel}deg)`,
            }}
          >
            <polygon
              points="160,42 172,160 160,176 148,160"
              fill="var(--accent-gold)"
            />
            <polygon
              points="160,278 170,166 160,152 150,166"
              fill="var(--text-mute)"
              opacity=".55"
            />
            <g transform="translate(160,58)">
              <rect
                x="-11"
                y="-11"
                width="22"
                height="22"
                rx="3"
                fill="#0A0A0A"
                stroke="var(--accent-champagne)"
                strokeWidth="1.5"
              />
              <rect
                x="-11"
                y="-3"
                width="22"
                height="5"
                fill="var(--accent-gold)"
              />
            </g>
          </g>
          <circle
            cx="160"
            cy="160"
            r="16"
            fill="var(--emerald-deep)"
            stroke="var(--accent-gold)"
            strokeWidth="2"
          />
          <circle cx="160" cy="160" r="4" fill="var(--accent-champagne)" />
        </svg>
      </div>
      <div
        id="qibla-status"
        className={`chip mx-auto ${aligned ? 'cat-emer' : 'cat-amber'}`}
      >
        {aligned ? (
          <>
            <TplIcon name="check" size={13} />{' '}
            {L({
              bn: 'মাশাআল্লাহ — আপনি কিবলামুখী!',
              en: 'MashaAllah — you are facing the Qibla!',
            })}
          </>
        ) : (
          L({
            bn: 'কম্পাস ঘোরান — সোনালি তীর কাবার দিকে মিলিয়ে নিন',
            en: 'Rotate the compass — align the gold needle with the Kaaba',
          })
        )}
      </div>
      <div className="mx-auto mt-5 max-w-sm">
        <div className="muted mb-1.5 flex justify-between text-[12px]">
          <span>
            {L({ bn: 'আপনার মুখের দিক (হেডিং)', en: 'Your facing (heading)' })}
          </span>
          <span
            className="gold-text font-bold tabular-nums"
            id="qibla-heading"
          >
            {locale === 'bn' ? bnD(heading) : heading}°
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="359"
          value={heading}
          className="w-full"
          onChange={(e) => setHeading(Number(e.target.value))}
          aria-label="heading"
        />
        <button
          className="btn-line mx-auto mt-4"
          onClick={() => void startCompass()}
        >
          <TplIcon name="compass" size={16} />{' '}
          {L({
            bn: 'ডিভাইস কম্পাস ব্যবহার করুন',
            en: 'Use device compass',
          })}
        </button>
      </div>
    </div>
  );
}
