import { describe, expect, it } from 'vitest';
import { bookingSchema } from './schema';

const valid = {
  name: 'Test Person',
  mobile: '01700000000',
  village: 'Fandauk',
  district: 'Brahmanbaria',
  preferredDate: '2026-12-19',
  eventType: 'monthly',
};

describe('bookingSchema', () => {
  it('accepts a complete valid request', () => {
    expect(bookingSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects missing name with the required code', () => {
    const result = bookingSchema.safeParse({ ...valid, name: '' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('required');
    }
  });

  it('rejects a short mobile with the phone code', () => {
    const result = bookingSchema.safeParse({ ...valid, mobile: '123' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('phone');
    }
  });
});
