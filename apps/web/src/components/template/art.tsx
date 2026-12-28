'use client';

/**
 * Template SVG art — string builders copied from
 * docs/design/reference-template.html (starPts, hashStr/mulberry, qrSVG,
 * shamsaSVG, galleryArt, bookCover, mapSVG) and rendered verbatim.
 */
import QRCode from 'qrcode';

import type { Locale } from '@/i18n/routing';
import { loc } from '@/lib/template';
import { fdsToast } from './toast';

export function starPts(
  cx: number,
  cy: number,
  rO: number,
  rI: number,
  n = 8,
): string {
  const p: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? rI : rO;
    const a = (Math.PI * i) / n - Math.PI / 2;
    p.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return p.join(' ');
}

export function hashStr(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry(a: number): () => number {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function qrSvgString(seed: string, size = 92): string {
  // Real QR encoding the credential reference (scannable), rendered
  // from the qrcode module matrix — not decorative random squares.
  const { modules } = QRCode.create(seed || '—', { errorCorrectionLevel: 'M' });
  const n = modules.size;
  let d = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (modules.data[y * n + x]) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return `<svg width="${size}" height="${size}" viewBox="-2 -2 ${n + 4} ${n + 4}" aria-hidden="true"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#000" fill-rule="evenodd"/></svg>`;
}

export function QrSvg({ seed, size = 92 }: { seed: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: qrSvgString(seed, size) }}
    />
  );
}

export function shamsaSvgString(size = 300): string {
  let dots = '';
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4;
    dots += `<circle cx="${(160 + 146 * Math.cos(a)).toFixed(1)}" cy="${(160 + 146 * Math.sin(a)).toFixed(1)}" r="3.5" fill="var(--accent-champagne)"/>`;
  }
  return (
    `<svg viewBox="0 0 320 320" width="${size}" height="${size}" class="max-w-full" aria-hidden="true">` +
    `<defs><radialGradient id="sh-g" cx="50%" cy="42%"><stop offset="0%" stop-color="var(--accent-champagne)" stop-opacity=".28"/><stop offset="70%" stop-color="var(--accent-gold)" stop-opacity=".06"/><stop offset="100%" stop-color="var(--accent-gold)" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="160" cy="160" r="150" fill="url(#sh-g)"/>` +
    `<g class="spin-slow"><circle cx="160" cy="160" r="146" fill="none" stroke="var(--accent-gold)" stroke-opacity=".4" stroke-dasharray="3 7"/>${dots}</g>` +
    `<g class="spin-rev"><polygon points="${starPts(160, 160, 128, 128 * 0.765)}" fill="none" stroke="var(--accent-gold)" stroke-width="1.6" stroke-opacity=".8"/>` +
    `<rect x="82" y="82" width="156" height="156" fill="none" stroke="var(--accent-gold)" stroke-opacity=".45"/>` +
    `<rect x="82" y="82" width="156" height="156" fill="none" stroke="var(--accent-gold)" stroke-opacity=".45" transform="rotate(45 160 160)"/></g>` +
    `<polygon points="${starPts(160, 160, 86, 86 * 0.765)}" fill="var(--emerald-deep)" fill-opacity=".55" stroke="var(--accent-champagne)" stroke-width="1.4"/>` +
    `<circle cx="160" cy="160" r="58" fill="none" stroke="var(--accent-gold)" stroke-opacity=".6"/>` +
    `<text x="160" y="182" text-anchor="middle" font-family="Amiri,serif" font-size="64" fill="var(--accent-champagne)">الله</text>` +
    `<text x="160" y="252" text-anchor="middle" font-family="Amiri,serif" font-size="17" fill="var(--accent-gold)" opacity=".85">يَا حَيُّ يَا قَيُّومُ</text></svg>`
  );
}

export function ShamsaSvg({ size = 300 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block"
      dangerouslySetInnerHTML={{ __html: shamsaSvgString(size) }}
    />
  );
}

export function galleryArtString(kind: string, seed: string): string {
  const u = seed;
  const sky =
    `<defs><linearGradient id="sky${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06231A"/><stop offset="1" stop-color="#0B3B28"/></linearGradient>` +
    `<linearGradient id="gd${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3D98B"/><stop offset="1" stop-color="#D4AF37"/></linearGradient>` +
    `<radialGradient id="gl${u}" cx=".5" cy=".35"><stop offset="0" stop-color="#F3D98B" stop-opacity=".5"/><stop offset="1" stop-color="#F3D98B" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="400" height="280" fill="url(#sky${u})"/><circle cx="200" cy="100" r="130" fill="url(#gl${u})"/>`;
  let stars = '';
  for (let i = 0; i < 14; i++) {
    const r = mulberry(hashStr(seed + i));
    stars += `<circle cx="${(r() * 400).toFixed(0)}" cy="${(r() * 110).toFixed(0)}" r="${(r() * 1.4 + 0.4).toFixed(1)}" fill="#F3D98B" opacity="${(r() * 0.7 + 0.2).toFixed(2)}"/>`;
  }
  const scenes: Record<string, string> = {
    dome:
      stars +
      `<path d="M60 280V190h30v-24h220v24h30v90z" fill="#071B13"/><path d="M200 60c-52 34-72 62-72 106h144c0-44-20-72-72-106z" fill="url(#gd${u})"/><rect x="196" y="34" width="8" height="30" fill="url(#gd${u})"/><circle cx="200" cy="30" r="6" fill="#F3D98B"/><rect x="96" y="120" width="14" height="160" fill="#0E3527"/><rect x="290" y="120" width="14" height="160" fill="#0E3527"/><circle cx="103" cy="114" r="10" fill="url(#gd${u})"/><circle cx="297" cy="114" r="10" fill="url(#gd${u})"/><path d="M170 280v-52a30 30 0 0 1 60 0v52z" fill="#04130D"/><path d="M320 44a16 16 0 1 0 10 28a13 13 0 1 1-10-28z" fill="#F3D98B"/>`,
    mahfil:
      stars +
      `<rect y="200" width="400" height="80" fill="#071B13"/><path d="M120 200h160l-14-58H134z" fill="#0E3527"/><path d="M140 142h120l-8-30h-104z" fill="url(#gd${u})" opacity=".9"/><circle cx="200" cy="98" r="9" fill="#F3D98B"/>` +
      Array.from({ length: 9 }, (_, i) => i)
        .map(
          (i) =>
            `<line x1="${40 + i * 40}" y1="200" x2="${60 + i * 35}" y2="120" stroke="#F3D98B" stroke-opacity=".25"/>`,
        )
        .join('') +
      Array.from({ length: 24 }, (_, i) => i)
        .map((i) => {
          const r = mulberry(hashStr(seed + 'p' + i));
          return `<circle cx="${(20 + r() * 360).toFixed(0)}" cy="${(212 + r() * 58).toFixed(0)}" r="${(3 + r() * 3).toFixed(1)}" fill="#0B3B28" stroke="#D4AF37" stroke-opacity=".3"/>`;
        })
        .join(''),
    madrasah:
      stars +
      `<rect y="210" width="400" height="70" fill="#071B13"/><rect x="40" y="110" width="320" height="100" fill="#0E3527"/><rect x="40" y="96" width="320" height="16" fill="url(#gd${u})" opacity=".85"/>` +
      Array.from({ length: 5 }, (_, i) => i)
        .map(
          (i) =>
            `<path d="M${62 + i * 60} 210v-56a22 22 0 0 1 44 0v56z" fill="#04130D"/><path d="M${62 + i * 60} 154a22 22 0 0 1 44 0" fill="none" stroke="#D4AF37" stroke-opacity=".6"/>`,
        )
        .join('') +
      `<rect x="180" y="60" width="40" height="36" fill="#0E3527"/><path d="M200 34c-14 10-20 18-20 30h40c0-12-6-20-20-30z" fill="url(#gd${u})"/>`,
    welfare:
      stars +
      `<rect y="216" width="400" height="64" fill="#071B13"/><path d="M80 216l60-84 60 84z" fill="#0E3527"/><path d="M200 216l60-84 60 84z" fill="#0E3527"/><path d="M140 132l60 84h-40l-40-56z" fill="url(#gd${u})" opacity=".5"/><rect x="286" y="160" width="52" height="56" rx="6" fill="#0E3527" stroke="#D4AF37" stroke-opacity=".5"/><path d="M312 172v32M296 188h32" stroke="#F3D98B" stroke-width="5"/><circle cx="112" cy="196" r="8" fill="#F3D98B"/><circle cx="140" cy="200" r="7" fill="#F3D98B" opacity=".8"/><circle cx="166" cy="196" r="8" fill="#F3D98B" opacity=".9"/>`,
    gate:
      stars +
      `<rect y="220" width="400" height="60" fill="#071B13"/><rect x="90" y="120" width="34" height="100" fill="#0E3527"/><rect x="276" y="120" width="34" height="100" fill="#0E3527"/><rect x="84" y="104" width="46" height="18" fill="url(#gd${u})"/><rect x="270" y="104" width="46" height="18" fill="url(#gd${u})"/><path d="M124 220v-64a76 76 0 0 1 152 0v64z" fill="#0E3527"/><path d="M148 220v-48a52 52 0 0 1 104 0v48z" fill="#04130D"/><path d="M148 172a52 52 0 0 1 104 0" fill="none" stroke="#D4AF37" stroke-width="2"/><polygon points="${starPts(200, 120, 16, 12)}" fill="url(#gd${u})"/>`,
    haor:
      stars +
      `<circle cx="310" cy="70" r="26" fill="url(#gd${u})"/><path d="M0 190q50-14 100 0t100 0t100 0t100 0v90H0z" fill="#123B4A"/><path d="M0 205q50-12 100 0t100 0t100 0t100 0" fill="none" stroke="#5BA8DC" stroke-opacity=".5"/><path d="M0 225q50-12 100 0t100 0t100 0t100 0" fill="none" stroke="#5BA8DC" stroke-opacity=".3"/><path d="M120 190q40 26 130 0l-14 22h-102z" fill="#0E3527"/><rect x="168" y="150" width="6" height="42" fill="#0E3527"/><path d="M174 150l40 12-40 12z" fill="url(#gd${u})"/><rect x="196" y="168" width="34" height="20" rx="4" fill="#0B3B28" stroke="#F3D98B" stroke-opacity=".6"/><path d="M213 172v12M207 178h12" stroke="#F3D98B" stroke-width="2.5"/>`,
    zikr:
      stars +
      `<circle cx="200" cy="150" r="86" fill="none" stroke="url(#gd${u})" stroke-width="3" stroke-dasharray="4 9"/>` +
      Array.from({ length: 18 }, (_, i) => i)
        .map((i) => {
          const a = (Math.PI * 2 * i) / 18;
          return `<circle cx="${(200 + 86 * Math.cos(a)).toFixed(0)}" cy="${(150 + 86 * Math.sin(a)).toFixed(0)}" r="5.5" fill="${i % 3 ? '#0E3527' : '#F3D98B'}" stroke="#D4AF37"/>`;
        })
        .join('') +
      `<text x="200" y="168" text-anchor="middle" font-family="Amiri,serif" font-size="52" fill="#F3D98B">هُوَ</text><path d="M200 236v26" stroke="#D4AF37" stroke-width="3"/><circle cx="200" cy="268" r="7" fill="url(#gd${u})"/>`,
    morning:
      stars +
      `<circle cx="90" cy="80" r="22" fill="#F3D98B" opacity=".9"/><path d="M0 210h400v70H0z" fill="#071B13"/><rect x="60" y="130" width="280" height="80" fill="#0E3527"/>` +
      Array.from({ length: 4 }, (_, i) => i)
        .map(
          (i) =>
            `<path d="M${84 + i * 66} 210v-44a20 20 0 0 1 40 0v44z" fill="#F3D98B" opacity="${i === 1 ? '.85' : '.28'}"/>`,
        )
        .join('') +
      `<path d="M40 130h320l-20-24H60z" fill="url(#gd${u})" opacity=".8"/>`,
  };
  return `<svg viewBox="0 0 400 280" class="w-full h-full" preserveAspectRatio="xMidYMid slice" role="img">${sky}${scenes[kind] ?? scenes.dome}</svg>`;
}

export function GalleryArt({ kind, seed }: { kind: string; seed: string }) {
  return (
    <span
      aria-hidden="true"
      className="block h-full w-full"
      dangerouslySetInnerHTML={{ __html: galleryArtString(kind, seed) }}
    />
  );
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

export function bookCoverString(title: string, year: string, i: number): string {
  const cols = ['#0B3B28', '#123B4A', '#3B2A10', '#2A1030'];
  return (
    `<svg viewBox="0 0 160 220" class="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs><linearGradient id="bc${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cols[i % 4]}"/><stop offset="1" stop-color="#04130D"/></linearGradient></defs>` +
    `<rect width="160" height="220" fill="url(#bc${i})"/><rect x="8" y="8" width="144" height="204" fill="none" stroke="#D4AF37" stroke-opacity=".7"/>` +
    `<rect x="14" y="14" width="132" height="192" fill="none" stroke="#D4AF37" stroke-opacity=".3"/>` +
    `<polygon points="${starPts(80, 74, 34, 26)}" fill="none" stroke="#F3D98B" stroke-width="1.5"/>` +
    `<circle cx="80" cy="74" r="15" fill="#D4AF37" fill-opacity=".2" stroke="#F3D98B"/>` +
    `<text x="80" y="81" text-anchor="middle" font-family="Amiri,serif" font-size="17" fill="#F3D98B">كتاب</text>` +
    `<text x="80" y="140" text-anchor="middle" font-family="Hind Siliguri,sans-serif" font-size="12.5" font-weight="700" fill="#F7F3E8">${esc(title.slice(0, 18))}</text>` +
    `<text x="80" y="158" text-anchor="middle" font-family="Hind Siliguri,sans-serif" font-size="10" fill="#C9BFA3">${esc(title.slice(18, 36))}</text>` +
    `<line x1="40" y1="176" x2="120" y2="176" stroke="#D4AF37" stroke-opacity=".6"/>` +
    `<text x="80" y="194" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif" font-size="9" fill="#D4AF37">${year}</text></svg>`
  );
}

export function BookCover({
  title,
  year,
  index,
}: {
  title: string;
  year: string;
  index: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="block h-full w-full"
      dangerouslySetInnerHTML={{
        __html: bookCoverString(title, year, index),
      }}
    />
  );
}

/** Template mapSVG() — sanctuary map, string-for-string. */
export function mapSvgString(locale: Locale): string {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const lb = (x: number, y: number, txt: string) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="12.5" font-weight="600" fill="var(--text-primary)" font-family="Hind Siliguri,sans-serif">${txt}</text>`;
  let arches = '';
  for (let i = 0; i < 3; i++)
    arches += `<path d="M${584 + i * 56} 194v-40a17 17 0 0 1 34 0v40z" fill="var(--primary)"/>`;
  let beds = '';
  for (let j = 0; j < 4; j++)
    beds += `<rect x="${88 + j * 42}" y="112" width="28" height="14" rx="3" fill="var(--primary)" stroke="var(--accent-gold)" stroke-opacity=".5"/>`;
  const trees = [
    [286, 120],
    [300, 342],
    [540, 330],
    [262, 236],
  ]
    .map(
      (p) =>
        `<circle cx="${p[0]}" cy="${p[1]}" r="14" fill="var(--emerald-glow)" opacity=".55"/><circle cx="${p[0]}" cy="${p[1]}" r="14" fill="none" stroke="var(--c-emer)" opacity=".5"/><rect x="${p[0] - 2}" y="${p[1] + 10}" width="4" height="12" fill="var(--text-mute)" opacity=".6"/>`,
    )
    .join('');
  return (
    `<svg viewBox="0 0 820 480" class="w-full h-auto rounded-2xl" style="background:var(--secondary);border:1px solid var(--glass-border)" role="img" aria-label="${L({ bn: 'দরবার প্রাঙ্গণের মানচিত্র', en: 'sanctuary map' })}">` +
    `<defs><linearGradient id="mapdome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3D98B"/><stop offset="1" stop-color="#D4AF37"/></linearGradient></defs>` +
    `<path d="M0 470 Q120 430 200 452 T420 470 L0 480z" fill="var(--water)" opacity=".35"/>` +
    `<ellipse cx="165" cy="392" rx="105" ry="30" fill="var(--water)" opacity=".5"/><ellipse cx="165" cy="392" rx="105" ry="30" fill="none" stroke="var(--water)"/>${lb(165, 396, L({ bn: 'পুকুর ঘাট', en: 'Pond Ghat' }))}` +
    `<rect x="40" y="36" width="740" height="384" rx="26" fill="none" stroke="var(--accent-gold)" stroke-dasharray="7 6" opacity=".65"/>` +
    `<path d="M410 424v50" stroke="var(--text-mute)" stroke-width="14" opacity=".4"/><path d="M410 424v50" stroke="var(--accent-gold)" stroke-dasharray="6 8" opacity=".8"/>` +
    lb(500, 462, L({ bn: '← নাসিরনগর সড়ক', en: '← Nasirnagar Road' })) +
    `<g class="map-spot" data-name="${L({ bn: 'প্রধান তোরণ (১৯০৪)', en: 'Main Gateway (1904)' })}"><rect x="378" y="404" width="64" height="20" rx="4" fill="var(--emerald-deep)" stroke="var(--accent-gold)"/><polygon points="${starPts(410, 404, 10, 7.6)}" fill="url(#mapdome)"/>${lb(410, 388, L({ bn: 'প্রধান তোরণ', en: 'Main Gate' }))}</g>` +
    `<path d="M410 404V300M410 300H250M410 300H560M250 300V190M560 300V210" stroke="var(--text-mute)" stroke-dasharray="3 6" opacity=".5" fill="none"/>` +
    `<g class="map-spot" data-name="${L({ bn: 'কেন্দ্রীয় মসজিদ ও দরবার শরীফ', en: 'Central Mosque & Darbar Sharif' })}">` +
    `<rect x="330" y="186" width="160" height="104" rx="6" fill="var(--emerald-deep)" stroke="var(--accent-gold)" stroke-width="1.5"/>` +
    `<path d="M410 88c-46 30-64 54-64 92h128c0-38-18-62-64-92z" fill="url(#mapdome)"/>` +
    `<rect x="406" y="66" width="8" height="24" fill="url(#mapdome)"/><circle cx="410" cy="62" r="5" fill="#F3D98B"/>` +
    `<rect x="316" y="150" width="11" height="140" fill="var(--tertiary)" stroke="var(--accent-gold)" stroke-opacity=".6"/><circle cx="321.5" cy="145" r="8" fill="url(#mapdome)"/>` +
    `<rect x="493" y="150" width="11" height="140" fill="var(--tertiary)" stroke="var(--accent-gold)" stroke-opacity=".6"/><circle cx="498.5" cy="145" r="8" fill="url(#mapdome)"/>` +
    `<path d="M388 290v-40a22 22 0 0 1 44 0v40z" fill="var(--primary)"/>${lb(410, 320, L({ bn: 'কেন্দ্রীয় মসজিদ ও দরবার', en: 'Central Mosque & Darbar' }))}</g>` +
    `<g class="map-spot" data-name="${L({ bn: 'কামিল আলিয়া মাদরাসা (১৯৩৮)', en: 'Kamil Alia Madrasah (1938)' })}">` +
    `<rect x="560" y="84" width="190" height="110" rx="6" fill="var(--tertiary)" stroke="var(--accent-gold)"/>${arches}` +
    `<rect x="560" y="72" width="190" height="12" fill="url(#mapdome)" opacity=".85"/>${lb(655, 214, L({ bn: 'কামিল মাদরাসা', en: 'Kamil Madrasah' }))}</g>` +
    `<g class="map-spot" data-name="${L({ bn: 'কেন্দ্রীয় মুসাফিরখানা', en: 'Central Musafirkhana' })}">` +
    `<rect x="70" y="84" width="180" height="96" rx="6" fill="var(--tertiary)" stroke="var(--accent-gold)"/>${beds}${lb(160, 200, L({ bn: 'মুসাফিরখানা', en: 'Musafirkhana' }))}</g>` +
    `<g class="map-spot" data-name="${L({ bn: 'ফ্রি মেডিকেল ইউনিট', en: 'Free Medical Unit' })}">` +
    `<rect x="70" y="248" width="160" height="88" rx="6" fill="var(--tertiary)" stroke="var(--c-emer)"/>` +
    `<rect x="136" y="266" width="28" height="52" rx="4" fill="var(--c-emer)" opacity=".8"/><rect x="124" y="278" width="52" height="28" rx="4" fill="var(--c-emer)" opacity=".8"/>${lb(150, 352, L({ bn: 'ফ্রি মেডিকেল', en: 'Free Medical' }))}</g>` +
    `<g class="map-spot" data-name="${L({ bn: 'আল-মুজাহিদ এতিমখানা ও লিল্লাহ বোর্ডিং', en: 'Al-Mujahid Orphanage & Lillah Boarding' })}">` +
    `<rect x="560" y="256" width="190" height="104" rx="6" fill="var(--tertiary)" stroke="var(--c-rose)"/>` +
    `<path d="M655 292c-8-12-26-8-26 6 0 12 16 20 26 28 10-8 26-16 26-28 0-14-18-18-26-6z" fill="var(--c-rose)" opacity=".85"/>${lb(655, 380, L({ bn: 'এতিমখানা ও লিল্লাহ বোর্ডিং', en: 'Orphanage & Lillah Boarding' }))}</g>${trees}` +
    `<g transform="translate(756,64)"><circle r="20" fill="var(--primary)" stroke="var(--glass-border)"/><polygon points="0,-13 4,4 0,1 -4,4" fill="var(--c-rose)"/><text y="-24" text-anchor="middle" font-size="10" font-weight="800" fill="var(--text-secondary)" font-family="Plus Jakarta Sans">N</text></g></svg>`
  );
}

/** Sanctuary map with template tap-to-identify behaviour (toast). */
export function SanctuaryMap({ locale }: { locale: Locale }) {
  return (
    <div
      onClick={(e) => {
        const spot = (e.target as HTMLElement).closest('[data-name]');
        const name = spot?.getAttribute('data-name');
        if (name) fdsToast(name, 'info');
      }}
      dangerouslySetInnerHTML={{ __html: mapSvgString(locale) }}
    />
  );
}
