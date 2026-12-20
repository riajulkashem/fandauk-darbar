import { describe, expect, it } from 'vitest';
import { csvCell } from './account-dashboard';

describe('csvCell', () => {
  it('leaves normal values quoted cleanly', () => {
    expect(csvCell('DRB-2026-000001')).toBe('"DRB-2026-000001"');
    expect(csvCell('Say "hi"')).toBe('"Say ""hi"""');
  });

  it('neutralizes formula injection prefixes', () => {
    expect(csvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(csvCell('+cmd|x')).toBe('"\'+cmd|x"');
    expect(csvCell('-1+2')).toBe('"\'-1+2"');
    expect(csvCell('@evil')).toBe('"\'@evil"');
    expect(csvCell('\t=1+1')).toBe('"\'\t=1+1"');
    expect(csvCell('\r=1+1')).toBe('"\'\r=1+1"');
  });
});
