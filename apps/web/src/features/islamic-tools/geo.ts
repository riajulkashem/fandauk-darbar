/**
 * Browser geolocation helpers (location-based prayer times + qibla).
 * `requestCoords` prompts the user; `grantedCoords` only resolves when
 * permission was already granted, so pages can silently use a known
 * location without nagging first-time visitors.
 */
export interface GeoCoords {
  latitude: number;
  longitude: number;
}

export function requestCoords(): Promise<GeoCoords | null> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        }),
      () => resolve(null),
      { timeout: 8000 },
    );
  });
}

export async function grantedCoords(): Promise<GeoCoords | null> {
  try {
    const status = await navigator.permissions.query({
      name: 'geolocation',
    } as PermissionDescriptor);
    if (status.state !== 'granted') return null;
    return requestCoords();
  } catch {
    return null;
  }
}

/** "24.20°N 91.20°E" display (Bengali digits in Bangla UI). */
export function formatCoords(
  coords: GeoCoords,
  locale: 'bn' | 'en',
): string {
  const fmt = (n: number) => {
    const fixed = Math.abs(n).toFixed(2);
    return locale === 'bn'
      ? fixed.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])
      : fixed;
  };
  const latHemi = coords.latitude >= 0 ? 'N' : 'S';
  const lngHemi = coords.longitude >= 0 ? 'E' : 'W';
  return `${fmt(coords.latitude)}°${latHemi} ${fmt(coords.longitude)}°${lngHemi}`;
}
