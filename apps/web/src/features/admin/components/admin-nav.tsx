'use client';

/**
 * Why client: active-link highlighting from the current pathname.
 * Server layout passes only the links this role may see, grouped the
 * traditional dashboard way (Overview / Management / Content / System).
 */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { TplIcon } from '@/components/template/tpl-icon';
import { cn } from '@/lib/utils';

export interface AdminNavItem {
  module: string;
  href: string;
  label: string;
  icon: string;
  badge?: number;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

function stripLocale(p: string): string {
  return p === '/en' || p.startsWith('/en/') ? p.slice(3) || '/' : p;
}

function isActive(pathname: string, item: AdminNavItem): boolean {
  const href = item.href.replace(/^\/en/, '');
  return item.module === 'dashboard'
    ? pathname === '/admin'
    : pathname.startsWith(href);
}

export function AdminNav({
  groups,
  orientation = 'vertical',
}: {
  groups: AdminNavGroup[];
  orientation?: 'vertical' | 'horizontal';
}) {
  const pathname = stripLocale(usePathname() ?? '');

  if (orientation === 'horizontal') {
    const items = groups.flatMap((g) => g.items);
    return (
      <nav
        aria-label="Admin"
        className="pill-scroll flex gap-1.5 overflow-x-auto border-b border-[var(--adm-line)] bg-white px-4 py-2.5 lg:hidden"
      >
        {items.map((item) => {
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.module}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] font-semibold whitespace-nowrap',
                active
                  ? 'border-transparent bg-[var(--adm-emerald)] text-white'
                  : 'border-[var(--adm-line)] bg-white text-[var(--adm-ink)] hover:border-[var(--adm-emerald)]',
              )}
            >
              <TplIcon name={item.icon} size={15} />
              {item.label}
              {item.badge ? (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#d4af37] px-1 text-[11px] font-bold text-[#1a1208]">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Admin">
      {groups.map((group, gi) => (
        <div key={group.label}>
          <p
            className={cn(
              'px-3 pb-1.5 text-[10.5px] font-bold tracking-[0.14em] text-white/40 uppercase',
              gi === 0 ? 'pt-1' : 'pt-5',
            )}
          >
            {group.label}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item);
              return (
                <Link
                  key={item.module}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium text-white/65 transition-colors hover:bg-white/10 hover:text-white',
                    active &&
                      'bg-white/10 font-semibold text-white shadow-[inset_3px_0_0_#d4af37]',
                  )}
                >
                  <TplIcon name={item.icon} size={17} />
                  <span className="truncate">{item.label}</span>
                  {item.badge ? (
                    <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-[#d4af37] px-1 text-[11px] font-bold text-[#1a1208]">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
