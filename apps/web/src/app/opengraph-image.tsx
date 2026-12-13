import { ImageResponse } from 'next/og';

/** Static pattern-based OG image (final plan §9) — one design, both locales. */
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Fandauk Darbar Sharif';

function Stars() {
  const stars = Array.from({ length: 5 }, (_, i) => ({
    left: 90 + i * 255,
    top: 70 + (i % 2) * 420,
    size: i % 2 === 0 ? 90 : 60,
  }));
  return (
    <>
      {stars.map((star, i) => (
        <svg
          key={i}
          width={star.size}
          height={star.size}
          viewBox="0 0 100 100"
          style={{
            position: 'absolute',
            left: star.left,
            top: star.top,
            opacity: 0.35,
          }}
        >
          <g fill="none" stroke="#C9A24B" strokeWidth="4">
            <path d="M50 5 L61 39 L95 50 L61 61 L50 95 L39 61 L5 50 L39 39 Z" />
            <path d="M50 22 L57 43 L78 50 L57 57 L50 78 L43 57 L22 50 L43 43 Z" />
          </g>
        </svg>
      ))}
    </>
  );
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#072A21',
          color: '#FAF6EC',
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        <Stars />
        <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: 1 }}>
          Fandauk Darbar Sharif
        </div>
        <div style={{ fontSize: 34, color: '#C9A24B', marginTop: 22 }}>
          Mahfil · Donate · Islamic Tools
        </div>
        <div style={{ fontSize: 26, color: '#FAF6EC', opacity: 0.65, marginTop: 14 }}>
          Fandauk, Nasirnagar, Brahmanbaria
        </div>
      </div>
    ),
    { ...size },
  );
}
