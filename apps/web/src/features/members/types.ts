import type { Locale } from '@/i18n/routing';

export type MembershipType = 'lifetime' | 'complex';

export interface ComplexProject {
  id: string;
  /** API mode: backend primary key. */
  pk?: number;
  name: Record<Locale, string>;
  /** Project list is a placeholder until the Darbar confirms projects. */
  verify: boolean;
}

/** Membership application payload (final plan §5.11). */
export interface MembershipApplication {
  type: MembershipType;
  /** Selected complex projects — one person may belong to several. */
  projects?: string[];
  name: string;
  mobile: string;
  village?: string;
  note?: string;
  consent: boolean;
}
