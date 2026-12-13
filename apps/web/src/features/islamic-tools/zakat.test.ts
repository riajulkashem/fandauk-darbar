import { describe, expect, it } from 'vitest';
import { calculateZakat } from './zakat';

const RATES = { goldPerGram: 15000, silverPerGram: 170 };

describe('calculateZakat', () => {
  it('computes 2.5% of net assets above nisab', () => {
    const result = calculateZakat(
      {
        cash: 100_000,
        goldGrams: 100,
        silverGrams: 0,
        otherAssets: 0,
        liabilities: 100_000,
      },
      RATES,
    );
    expect(result.goldValue).toBe(1_500_000);
    expect(result.grossAssets).toBe(1_600_000);
    expect(result.netAssets).toBe(1_500_000);
    expect(result.meetsNisab).toBe(true);
    expect(result.zakatDue).toBe(37_500);
  });

  it('returns zero below the silver nisab threshold', () => {
    const result = calculateZakat(
      { cash: 50_000, goldGrams: 0, silverGrams: 0, otherAssets: 0, liabilities: 0 },
      RATES,
    );
    expect(result.meetsNisab).toBe(false);
    expect(result.zakatDue).toBe(0);
    expect(result.silverThreshold).toBeCloseTo(612.36 * 170);
    expect(result.goldThreshold).toBeCloseTo(87.48 * 15000);
  });

  it('never goes negative after liabilities', () => {
    const result = calculateZakat(
      { cash: 10_000, goldGrams: 0, silverGrams: 0, otherAssets: 0, liabilities: 999_999 },
      RATES,
    );
    expect(result.netAssets).toBe(0);
    expect(result.zakatDue).toBe(0);
  });
});
