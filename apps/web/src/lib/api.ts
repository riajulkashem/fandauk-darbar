/**
 * Base URL of the Django API. Public (read-only) server-side fetches use this
 * too. Secrets (shurjoPay keys etc.) must NEVER live here — the backend owns
 * all payment initiation/verification.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

export async function apiFetch(path: string, init?: RequestInit) {
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...init?.headers },
  });
}
