import { describe, expect, it } from 'vitest';
import { donorRepository } from './repository';

describe('donorRepository (mock phase)', () => {
  it('returns the obviously-fictional demo donor', async () => {
    const me = await donorRepository.me();
    expect(me.id).toBe('demo-donor');
    expect(me.name.en).toContain('Nomuna');
  });

  it('returns sample history newest-first (no stored orders in node)', async () => {
    const records = await donorRepository.donations();
    expect(records.length).toBeGreaterThanOrEqual(5);
    const stamps = records.map((r) => r.dateISO);
    expect([...stamps].sort().reverse()).toEqual(stamps);
    expect(records.every((r) => r.status === 'success')).toBe(true);
  });

  it('returns both membership kinds', async () => {
    const memberships = await donorRepository.memberships();
    expect(memberships.map((m) => m.type)).toContain('lifetime');
    expect(memberships.map((m) => m.type)).toContain('complex');
  });
});
