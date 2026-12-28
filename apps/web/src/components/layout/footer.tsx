'use client';

/**
 * Site footer (redesigned) — template glass/gold language, grouped by
 * the navbar's merged categories: brand + verse, About (lineage,
 * history, institutions, membership), Events (mahfil, activities,
 * notices, booking), Services & Tools (donate, tools, gallery,
 * account), and a contact column. Theme/language settings live in
 * the bottom bar.
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';
import { bnD, loc } from '@/lib/template';
import { SESSION_KEY } from '@/features/donor-area/session';
import {
  ROLE_STORAGE_KEY,
  dashboardPathForStoredRole,
} from '@/features/admin/access';
import { TplIcon } from '../template/tpl-icon';
import { useTheme } from '../template/use-theme';
import type { ContactInfo } from '@/features/content/types';

function clean(v: string): string {
  return v.replace(/^\[/, '').replace(/\]$/, '');
}

/** Bracketed seed placeholders are status notes, not values — never render them. */
function visible(v?: string): string {
  const t = (v ?? '').trim();
  return t.startsWith('[') ? '' : t;
}

interface FooterGroup {
  title: { bn: string; en: string };
  links: Array<[string, { bn: string; en: string }]>;
}

function buildGroups(accountPath: string): FooterGroup[] {
  const isStaff = accountPath === '/admin';
  const isSignedIn = accountPath !== '/login';
  return [
    {
      title: { bn: 'পরিচিতি', en: 'About' },
      links: [
        ['/about', { bn: 'সিলসিলা ও মাশায়েখ', en: 'Lineage & Mashayekh' }],
        ['/history', { bn: 'ইতিহাস ও ঐতিহ্য', en: 'History & Heritage' }],
        ['/institutions', { bn: 'প্রতিষ্ঠান', en: 'Institutions' }],
        ['/membership', { bn: 'সদস্যপদ', en: 'Membership' }],
      ],
    },
    {
      title: { bn: 'অনুষ্ঠান ও কার্যক্রম', en: 'Events & Activities' },
      links: [
        ['/mahfil', { bn: 'মাহফিল ক্যালেন্ডার', en: 'Mahfil Calendar' }],
        ['/activities', { bn: 'কার্যক্রম ও সফর', en: 'Activities & Safar' }],
        ['/notices', { bn: 'নোটিশ ও সংবাদ', en: 'Notices & News' }],
        ['/mahfil/book', { bn: 'বুকিং রিকোয়েস্ট', en: 'Booking Request' }],
      ],
    },
    {
      title: { bn: 'সেবা ও টুলস', en: 'Services & Tools' },
      links: [
        ['/donate', { bn: 'দান করুন', en: 'Donate' }],
        ['/tools', { bn: 'ইসলামী টুলস', en: 'Islamic Tools' }],
        ['/gallery', { bn: 'গ্যালারি ও বয়ান', en: 'Gallery & Bayan' }],
        [
          accountPath,
          !isSignedIn
            ? { bn: 'লগইন', en: 'Sign In' }
            : isStaff
              ? { bn: 'ড্যাশবোর্ড', en: 'Dashboard' }
              : { bn: 'আমার দান', en: 'My Donations' },
        ],
      ],
    },
  ];
}

export function Footer({ locale, contact }: { locale: Locale; contact?: ContactInfo }) {
  const { theme, toggle: toggleTheme } = useTheme();
  const pathname = usePathname() ?? '/';
  const [accountPath, setAccountPath] = useState('/login');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync signed-in state on navigation
      setAccountPath(
        raw
          ? dashboardPathForStoredRole(localStorage.getItem(ROLE_STORAGE_KEY))
          : '/login',
      );
    } catch {
      setAccountPath('/login');
    }
  }, [pathname]);

  const GROUPS = buildGroups(accountPath);
  const cleanPath = pathname.replace(/^\/en(?=\/|$)/, '') || '/';
  const langHref =
    locale === 'bn'
      ? `/en${cleanPath === '/' ? '' : cleanPath}`
      : cleanPath;

  const linkCls =
    'group flex items-center gap-1.5 py-1.5 text-[12.5px] muted transition-all duration-200 hover:translate-x-1 hover:text-[var(--accent-champagne)]';

  return (
    <footer id="site-footer" className="print:hidden">
      <div
        className="glass-soft mt-10 border-t"
        style={{ borderColor: 'var(--glass-border)' }}
      >
        <div className="hairline" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.55fr_1fr_1fr_1fr_1.35fr]">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{
                  background:
                    'linear-gradient(135deg,var(--emerald-deep),var(--secondary))',
                  border: '1px solid var(--accent-gold)',
                  boxShadow: 'inset 0 1px 0 rgba(243,217,139,0.24)',
                  color: 'var(--accent-champagne)',
                }}
              >
                <TplIcon name="star" size={20} />
              </span>
              <div className={`text-[15.5px] font-bold tracking-tight ${locale === 'bn' ? 'font-bnD' : ''}`}>
                {loc(
                  {
                    bn: 'ফান্দাউক দরবার শরীফ',
                    en: 'Fandauk Darbar Sharif',
                  },
                  locale,
                )}
              </div>
            </div>
            <p className="muted mt-3.5 text-[12.5px] leading-relaxed">
              {loc(
                {
                  bn: 'ফান্দাউক, নাসিরনগর, ব্রাহ্মণবাড়িয়া, বাংলাদেশ। শরীয়ত, মারেফত ও মানবতার সেবায় নিবেদিত ঐতিহ্যবাহী মারকায।',
                  en: 'Fandauk, Nasirnagar, Brahmanbaria, Bangladesh. A historic sanctuary of Shariah, Ma’rifah & service.',
                },
                locale,
              )}
            </p>
            <div
              className="gold-text font-ar mt-5 rounded-xl border-r-2 px-3.5 py-2.5 text-lg leading-loose"
              dir="rtl"
              style={{
                background: 'var(--secondary)',
                borderColor: 'var(--accent-gold)',
              }}
            >
              أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ
            </div>
          </div>

          {/* Grouped links (merged navbar categories) */}
          {GROUPS.map((group) => (
            <nav key={group.title.en} aria-label={loc(group.title, locale)}>
              <h2 className={`gold-text mb-4 flex items-center gap-2 text-[12px] font-bold ${locale === 'en' ? 'uppercase tracking-wider' : ''}`}>
                <TplIcon name="star" size={11} />
                {loc(group.title, locale)}
              </h2>
              {group.links.map(([path, label]) => (
                <Link
                  key={path}
                  href={withLocale(locale, path)}
                  className={linkCls}
                >
                  <span
                    className="h-1 w-1 rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                    style={{ background: 'var(--accent-gold)' }}
                  />
                  {loc(label, locale)}
                </Link>
              ))}
            </nav>
          ))}

          {/* Contact */}
          <div>
            <h2 className={`gold-text mb-4 flex items-center gap-2 text-[12px] font-bold ${locale === 'en' ? 'uppercase tracking-wider' : ''}`}>
              <TplIcon name="pin" size={11} />
              {loc({ bn: 'যোগাযোগ', en: 'Contact' }, locale)}
            </h2>
            <div className="space-y-3 text-[12.5px]">
              <p className="muted flex items-start gap-2.5 leading-relaxed">
                <span
                  className="gold-text mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-lg border"
                  style={{
                    background: 'var(--secondary)',
                    borderColor: 'var(--glass-border)',
                  }}
                >
                  <TplIcon name="pin" size={13} />
                </span>
                <span>
                  {visible(loc(contact?.address, locale)) ||
                    loc(
                      {
                        bn: 'ফান্দাউক দরবার শরীফ, ফান্দাউক গ্রাম, নাসিরনগর উপজেলা, ব্রাহ্মণবাড়িয়া-৩৪৬০',
                        en: 'Fandauk Darbar Sharif, Fandauk Village, Nasirnagar Upazila, Brahmanbaria-3460',
                      },
                      locale,
                    )}
                </span>
              </p>
              {(contact?.phones ?? []).map(visible).filter(Boolean).map((phone) => (
                <p key={phone} className="flex items-center gap-2.5">
                  <span
                    className="gold-text flex h-7 w-7 flex-none items-center justify-center rounded-lg border"
                    style={{
                      background: 'var(--secondary)',
                      borderColor: 'var(--glass-border)',
                    }}
                  >
                    <TplIcon name="phone" size={13} />
                  </span>
                  <span className="font-bold" dir="ltr">
                    {clean(phone)}
                  </span>
                </p>
              ))}
              {visible(loc(contact?.email, locale)) ? (
                <p className="flex items-center gap-2.5">
                  <span
                    className="gold-text flex h-7 w-7 flex-none items-center justify-center rounded-lg border"
                    style={{
                      background: 'var(--secondary)',
                      borderColor: 'var(--glass-border)',
                    }}
                  >
                    <TplIcon name="mail" size={13} />
                  </span>
                  <span className="font-bold">
                    {visible(loc(contact?.email, locale))}
                  </span>
                </p>
              ) : null}
              <p className="muted flex items-center gap-2.5">
                <span
                  className="gold-text flex h-7 w-7 flex-none items-center justify-center rounded-lg border"
                  style={{
                    background: 'var(--secondary)',
                    borderColor: 'var(--glass-border)',
                  }}
                >
                  <TplIcon name="clock" size={13} />
                </span>
                <span>
                  {visible(loc(contact?.officeHours, locale)) ||
                    loc(
                      {
                        bn: 'অফিস: সকাল ৯টা – বাদ আছর • মুসাফিরখানা ২৪ ঘণ্টা',
                        en: 'Office: 9 AM – after Asr • Musafirkhana 24h',
                      },
                      locale,
                    )}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar: copyright + settings */}
        <div
          className="border-t"
          style={{ borderColor: 'var(--glass-border)' }}
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <span className="muted text-[11.5px]">
              © {locale === 'bn' ? bnD(new Date().getFullYear()) : new Date().getFullYear()}{' '}
              {loc(
                {
                  bn: 'ফান্দাউক দরবার শরীফ, নাসিরনগর, ব্রাহ্মণবাড়িয়া। সর্বস্বত্ব সংরক্ষিত।',
                  en: 'Fandauk Darbar Sharif, Nasirnagar, Brahmanbaria. All rights reserved.',
                },
                locale,
              )}
            </span>
            <div className="flex gap-2">
              <button
                className="btn-soft !px-3 !py-1.5 text-[11.5px]"
                onClick={toggleTheme}
                aria-label={loc(
                  {
                    bn: 'থিম পরিবর্তন (আলো / রাত)',
                    en: 'Toggle Light / Dark Theme',
                  },
                  locale,
                )}
              >
                <TplIcon
                  name={theme === 'dark' ? 'sun' : 'moon'}
                  size={13}
                />{' '}
                {theme === 'dark'
                  ? loc({ bn: 'আলো', en: 'Light' }, locale)
                  : loc({ bn: 'রাত', en: 'Dark' }, locale)}
              </button>
              <Link
                href={langHref}
                className="btn-soft !px-3 !py-1.5 text-[11.5px]"
              >
                <TplIcon name="globe" size={13} />{' '}
                {locale === 'bn' ? 'English' : 'বাংলা'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
