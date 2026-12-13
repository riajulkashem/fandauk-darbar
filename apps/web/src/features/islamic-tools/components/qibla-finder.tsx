'use client';

/**
 * Why client: device compass (sensor + permission) is inherently
 * browser-only. Denied/unsupported devices fall back to the static
 * bearing + map link — the degree value is always visible (plan §6).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormField, fieldInputClass } from '@/components/ui/form-field';
import type { Locale } from '@/i18n/routing';
import { formatNumber } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';
import { getQiblaBearing } from '../prayer';
import type { DistrictOption } from '../types';

type CompassStatus = 'idle' | 'listening' | 'denied' | 'unsupported';

interface OrientationEventWithHeading extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

export function QiblaFinder({
  districts,
  locale,
}: {
  districts: DistrictOption[];
  locale: Locale;
}) {
  const t = useTranslations('qiblaPage');
  const [districtId, setDistrictId] = useState(districts[0]?.id ?? '');
  const [heading, setHeading] = useState<number | null>(null);
  const [status, setStatus] = useState<CompassStatus>('idle');
  const listenerRef = useRef<((e: DeviceOrientationEvent) => void) | null>(
    null,
  );

  const district =
    districts.find((d) => d.id === districtId) ?? districts[0];
  const bearing = useMemo(
    () => (district ? getQiblaBearing(district) : 0),
    [district],
  );
  const relativeAngle =
    heading === null ? bearing : (bearing - heading + 360) % 360;

  useEffect(() => {
    return () => {
      if (listenerRef.current) {
        window.removeEventListener(
          'deviceorientation',
          listenerRef.current,
        );
      }
    };
  }, []);

  async function startCompass() {
    if (!('DeviceOrientationEvent' in window)) {
      setStatus('unsupported');
      return;
    }
    const requestPermission = (
      window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<string>;
      }
    ).requestPermission;
    if (requestPermission) {
      const result = await requestPermission();
      if (result !== 'granted') {
        setStatus('denied');
        return;
      }
    }
    if (listenerRef.current) {
      window.removeEventListener('deviceorientation', listenerRef.current);
    }
    const handler = (event: DeviceOrientationEvent) => {
      const e = event as OrientationEventWithHeading;
      const value =
        typeof e.webkitCompassHeading === 'number'
          ? e.webkitCompassHeading
          : e.alpha !== null
            ? (360 - e.alpha) % 360
            : null;
      if (value !== null) setHeading(value);
    };
    listenerRef.current = handler;
    window.addEventListener('deviceorientation', handler);
    setStatus('listening');
  }

  if (!district) return null;

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${district.latitude},${district.longitude}`;

  return (
    <>
      <div className="max-w-xs">
        <FormField label={t('degreeLabel')} htmlFor="qibla-district">
          <select
            id="qibla-district"
            value={districtId}
            onChange={(e) => setDistrictId(e.target.value)}
            className={fieldInputClass}
          >
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {pickLocalized(d.name, locale)}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <div
        aria-hidden="true"
        className="relative mx-auto mt-8 h-72 w-72 rounded-full border-2 border-sand bg-surface shadow-sm"
      >
        <span className="absolute left-1/2 top-2 -translate-x-1/2 font-semibold text-accent-ink">N</span>
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-sm text-text/50">S</span>
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-text/50">E</span>
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text/50">W</span>
        <div
          className="absolute inset-0"
          style={{ transform: `rotate(${relativeAngle}deg)` }}
        >
          <Navigation className="absolute left-1/2 top-8 h-10 w-10 -translate-x-1/2 fill-marigold text-accent-ink" />
        </div>
        <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
      </div>

      <p className="mt-6 text-center">
        <span className="font-display text-4xl font-bold tabular-nums text-primary">
          {formatNumber(locale, Math.round(bearing))}°
        </span>
        <span className="mt-1 block text-text/60">
          {t('degreeLabel')} · {pickLocalized(district.name, locale)}
        </span>
      </p>

      <p className="mx-auto mt-4 max-w-md text-center text-text/70">
        {t('hint')}
      </p>

      {status === 'denied' || status === 'unsupported' ? (
        <p role="alert" className="mx-auto mt-4 max-w-md text-center font-medium text-danger">
          {t('deniedText')}
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button variant="primary" onClick={() => void startCompass()}>
          {t('findButton')}
        </Button>
        <Button href={mapsUrl} target="_blank" variant="outline">
          {t('openMaps')}
        </Button>
      </div>
    </>
  );
}
