import type { AdminModule, AdminRole, StaffUser } from './types';

/**
 * Role → module visibility (PRD "Users and access" + data-model roles).
 * Frontend demo gate only: phase 3 enforces the same matrix server-side
 * and scopes every query to the signed-in user.
 */
export const ADMIN_ROLES: AdminRole[] = [
  'super_admin',
  'accountant',
  'content_editor',
  'donor_member',
];

const MODULES_BY_ROLE: Record<AdminRole, AdminModule[]> = {
  super_admin: [
    'dashboard',
    'accounts',
    'donations',
    'mahfil',
    'members',
    'safar',
    'activities',
    'institutions',
    'content',
    'inbox',
    'messages',
    'users',
    'settings',
    'audit',
    'profile',
  ],
  accountant: [
    'dashboard',
    'accounts',
    'donations',
    'members',
    'safar',
    'institutions',
    'audit',
    'profile',
  ],
  content_editor: [
    'dashboard',
    'mahfil',
    'safar',
    'activities',
    'institutions',
    'content',
    'inbox',
    'messages',
    'profile',
  ],
  donor_member: ['dashboard', 'donations', 'members', 'safar'],
};

export function canViewModule(role: AdminRole, module: AdminModule): boolean {
  return MODULES_BY_ROLE[role].includes(module);
}

export function visibleModules(role: AdminRole): AdminModule[] {
  return MODULES_BY_ROLE[role];
}

/** Money figures (ledger, donation queues, institution finance) — staff finance roles only. */
export function canViewFinance(role: AdminRole): boolean {
  return role === 'super_admin' || role === 'accountant';
}

export function parseAdminRole(value: string | undefined): AdminRole {
  // Least privilege: a missing/unknown stored role is a donor, never
  // super_admin (the admin layout bounces donors to /account).
  return (ADMIN_ROLES as string[]).includes(value ?? '')
    ? (value as AdminRole)
    : 'donor_member';
}

/** Staff roles land on the admin dashboard; donors on their account area. */
export function isStaffRole(role: AdminRole): boolean {
  return role !== 'donor_member';
}

export function dashboardPathForRole(role: AdminRole): '/admin' | '/account' {
  return isStaffRole(role) ? '/admin' : '/account';
}

/**
 * Destination for a *stored* role string (cookie/localStorage), where a
 * missing/unknown value must mean the donor area — NOT the parser's
 * super-admin default used for the demo switcher.
 */
export function dashboardPathForStoredRole(
  stored: string | null | undefined,
): '/admin' | '/account' {
  return stored === 'super_admin' ||
    stored === 'accountant' ||
    stored === 'content_editor'
    ? '/admin'
    : '/account';
}

/** localStorage key remembering the signed-in role across redirects. */
export const ROLE_STORAGE_KEY = 'darbar-api-role';

/** Mock-mode demo logins: known staff demo emails map to their roles. */
export function roleForDemoEmail(email: string): AdminRole {
  const e = email.trim().toLowerCase();
  if (e.startsWith('super@')) return 'super_admin';
  if (e.startsWith('accountant@')) return 'accountant';
  if (e.startsWith('editor@')) return 'content_editor';
  return 'donor_member';
}

/** Demo staff accounts per role (also shown on the Users screen). */
export const DEMO_STAFF_BY_ROLE: Record<AdminRole, StaffUser> = {
  super_admin: {
    id: 'su-super',
    name: {
      bn: 'মোঃ আরিফুল ইসলাম (নমুনা)',
      en: 'Md. Ariful Islam (Demo)',
    },
    email: 'super@demo.fandauk.local',
    role: 'super_admin',
    status: 'active',
    lastLoginISO: '2026-12-12T09:30:00+06:00',
  },
  accountant: {
    id: 'su-accountant',
    name: {
      bn: 'মোঃ মিজানুর রহমান (নমুনা)',
      en: 'Md. Mizanur Rahman (Demo)',
    },
    email: 'accountant@demo.fandauk.local',
    role: 'accountant',
    status: 'active',
    lastLoginISO: '2026-12-12T11:05:00+06:00',
  },
  content_editor: {
    id: 'su-editor',
    personId: 'p-tanvir',
    name: {
      bn: 'মোঃ তানভীর হাসান (নমুনা)',
      en: 'Md. Tanvir Hasan (Demo)',
    },
    email: 'editor@demo.fandauk.local',
    role: 'content_editor',
    status: 'active',
    lastLoginISO: '2026-12-11T16:40:00+06:00',
  },
  donor_member: {
    id: 'su-donor',
    personId: 'demo-donor',
    name: { bn: 'মোঃ নমুনা উত্তম', en: 'Md. Nomuna Uttam' },
    email: 'donor@demo.fandauk.local',
    role: 'donor_member',
    status: 'active',
    lastLoginISO: '2026-12-10T08:15:00+06:00',
  },
};

/** Demo role cookie name (set client-side, read by server pages). */
export const ADMIN_ROLE_COOKIE = 'darbar-demo-role';

/** Person id acting as "me" for the limited donor_member preview. */
export const DEMO_CURRENT_PERSON_ID = 'demo-donor';
