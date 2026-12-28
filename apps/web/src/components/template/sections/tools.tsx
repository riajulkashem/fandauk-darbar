'use client';

/**
 * Tools section — exact port of the template's toolsSec(): left rail
 * of tool-tabs + glass panel with corner accents, client-switched
 * panels (prayer/qibla/zakat/tasbih/hijri/duas).
 */
import { useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { todayDhakaISO } from '@/features/islamic-tools/prayer';
import type {
  DistrictOption,
  DuaCategory,
  PrayerSettings,
  TasbihDhikr,
} from '@/features/islamic-tools/types';
import { DuasPanel } from '@/features/islamic-tools/components/duas-panel';
import { HijriCalendar } from '@/features/islamic-tools/components/hijri-calendar';
import { PrayerTimesTool } from '@/features/islamic-tools/components/prayer-times-tool';
import { QiblaFinder } from '@/features/islamic-tools/components/qibla-finder';
import { TasbihCounter } from '@/features/islamic-tools/components/tasbih-counter';
import { ZakatCalculator } from '@/features/islamic-tools/components/zakat-calculator';
import { loc } from '@/lib/template';
import { withLocale } from '@/lib/utils';
import { Corners, SecHead } from '../primitives';
import { TplIcon } from '../tpl-icon';

export type ToolKey = 'prayer' | 'qibla' | 'zakat' | 'tasbih' | 'hijri' | 'duas';

const TOOLS: Array<[ToolKey, string, { bn: string; en: string }]> = [
  ['zakat', 'calc', { bn: 'যাকাত ক্যালকুলেটর', en: 'Zakat Calculator' }],
  ['hijri', 'cal', { bn: 'হিজরি পঞ্জিকা', en: 'Hijri Calendar' }],
  ['prayer', 'clock', { bn: 'নামাজের সময়', en: 'Prayer Times' }],
  ['qibla', 'compass', { bn: 'কিবলা ফাইন্ডার', en: 'Qibla Finder' }],
  ['tasbih', 'beads', { bn: 'ডিজিটাল তসবিহ', en: 'Digital Tasbih' }],
  ['duas', 'hands', { bn: 'দুআ ও ওজিফা', en: 'Duas & Wazaif' }],
];

export function ToolsSection({
  locale,
  standalone = false,
  initialTool = 'zakat',
  heading,
  districts,
  settings,
  dhikrs,
  duas,
}: {
  locale: Locale;
  standalone?: boolean;
  initialTool?: ToolKey;
  /** CMS section heading (section_headings setting). */
  heading: Record<Locale, string>;
  districts: DistrictOption[];
  settings: PrayerSettings;
  /** API mode only: repository dhikrs/duas (template data in mock mode). */
  dhikrs?: TasbihDhikr[];
  duas?: DuaCategory[];
}) {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [tool, setTool] = useState<ToolKey>(initialTool);
  const todayISO = todayDhakaISO();

  const panel =
    tool === 'prayer' ? (
      <PrayerTimesTool
        districts={districts}
        settings={settings}
        locale={locale}
        todayISO={todayISO}
      />
    ) : tool === 'qibla' ? (
      <QiblaFinder districts={districts} locale={locale} />
    ) : tool === 'zakat' ? (
      <ZakatCalculator locale={locale} silverRate={settings.nisab.silverPerGram ?? undefined} />
    ) : tool === 'tasbih' ? (
      <TasbihCounter locale={locale} dhikrs={dhikrs} />
    ) : tool === 'hijri' ? (
      <HijriCalendar
        locale={locale}
        offsetDays={settings.hijriOffsetDays}
        todayISO={todayISO}
      />
    ) : (
      <DuasPanel locale={locale} duas={duas} />
    );

  return (
    <section id="sec-tools" className="sec-pad">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={9}
          locale={locale}
          fullPageHref={standalone ? undefined : withLocale(locale, '/tools')}
          title={L(heading)}
        />
        <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
          <div
            className="pill-scroll flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:pb-0"
            data-reveal
          >
            {TOOLS.map(([key, icon, label]) => (
              <button
                key={key}
                className={`tool-tab${tool === key ? ' on' : ''}`}
                onClick={() => setTool(key)}
              >
                <TplIcon name={icon} size={17} /> {L(label)}
              </button>
            ))}
          </div>
          <div
            className="glass relative rounded-3xl p-5 sm:p-7"
            data-reveal
          >
            <Corners />
            <div id="tool-panel">{panel}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
