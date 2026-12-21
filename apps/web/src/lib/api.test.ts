import { afterEach, describe, expect, it, vi } from 'vitest';

describe('withApiFallback', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('throws in production when API mode is enabled and remote fails', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_USE_API', '1');
    const { withApiFallback } = await import('./api');
    await expect(
      withApiFallback(
        async () => {
          throw new Error('api down');
        },
        async () => 'mock-data',
      ),
    ).rejects.toThrow('api down');
  });

  it('falls back to mock in development when remote fails', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('NEXT_PUBLIC_USE_API', '1');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { withApiFallback } = await import('./api');
    const value = await withApiFallback(
      async () => {
        throw new Error('api down');
      },
      async () => 'mock-data',
    );
    expect(value).toBe('mock-data');
    spy.mockRestore();
  });
});
