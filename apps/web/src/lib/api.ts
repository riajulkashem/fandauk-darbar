/**
 * Django API access (phase 3). Dual-mode: when NEXT_PUBLIC_USE_API=1 the
 * feature repositories read/write the API; otherwise they keep the mock
 * demo data (default — E2E and offline demos unchanged).
 *
 * Auth token resolution: localStorage on the client, the
 * `darbar-api-token` cookie during SSR (set by the API login flow).
 * Secrets (shurjoPay keys etc.) must NEVER live here — the backend owns
 * all payment initiation/verification.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

/** true when repositories should talk to the Django API. */
export const API_ENABLED = process.env.NEXT_PUBLIC_USE_API === '1';

export const API_TOKEN_KEY = 'darbar-api-token';
export const API_TOKEN_COOKIE = 'darbar-api-token';

async function resolveToken(): Promise<string | null> {
  if (typeof window !== 'undefined') {
    try {
      return localStorage.getItem(API_TOKEN_KEY);
    } catch {
      return null;
    }
  }
  try {
    const { cookies } = await import('next/headers');
    return (await cookies()).get(API_TOKEN_COOKIE)?.value ?? null;
  } catch {
    return null;
  }
}

export async function apiFetch(path: string, init?: RequestInit) {
  const token = await resolveToken();
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    // Browser: let the API's httpOnly token cookie ride along so SSR-style
    // cookie auth also works from client calls (needs credentials on CORS).
    ...(typeof window !== 'undefined' ? { credentials: 'include' as const } : {}),
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Token ${token}` } : {}),
      ...init?.headers,
    },
  });
}

/** JSON request helper: throws on non-2xx so repositories can fall back. */
export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await apiFetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    throw new Error(`API ${init?.method ?? 'GET'} ${path} -> ${res.status}`);
  }
  return (await res.json()) as T;
}

/** DRF list payloads: either a bare array or {results: [...]}. */
export function asList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && 'results' in data) {
    const results = (data as { results: unknown }).results;
    if (Array.isArray(results)) return results as T[];
  }
  return [];
}

/**
 * Run the remote (API) producer when enabled; on any failure fall back
 * to the mock producer so demos/E2E stay robust without a backend.
 */
export async function withApiFallback<T>(
  remote: () => Promise<T>,
  fallback: () => Promise<T>,
): Promise<T> {
  if (!API_ENABLED) return fallback();
  try {
    return await remote();
  } catch (error) {
    // Production must NEVER silently substitute demo/template data for a
    // failed API call — bubble the error to the nearest error.tsx boundary.
    if (process.env.NODE_ENV === 'production') {
      throw error;
    }
    console.error(
      '[withApiFallback] API producer failed — falling back to mock data:',
      error,
    );
    return fallback();
  }
}
