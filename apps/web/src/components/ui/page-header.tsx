import Link from 'next/link';
import { Fragment } from 'react';
import { PatternDivider } from './pattern-divider';

export interface BreadcrumbItem {
  label: string;
  /** Omit for the current page (rendered as plain text). */
  href?: string;
}

interface PageHeaderProps {
  title: string;
  summary?: string;
  breadcrumbs?: BreadcrumbItem[];
}

/** Interior-page header pattern: breadcrumbs → serif title → one-line summary. */
export function PageHeader({ title, summary, breadcrumbs }: PageHeaderProps) {
  return (
    <header className="pb-8">
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-text/60">
          <ol className="flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((item, index) => (
              <Fragment key={item.label}>
                {index > 0 ? <li aria-hidden="true">/</li> : null}
                <li>
                  {item.href ? (
                    <Link href={item.href} className="hover:text-primary">
                      {item.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-primary">
                      {item.label}
                    </span>
                  )}
                </li>
              </Fragment>
            ))}
          </ol>
        </nav>
      ) : null}
      <h1 className="font-display text-4xl font-bold text-primary sm:text-5xl">
        {title}
      </h1>
      {summary ? (
        <p className="mt-4 max-w-2xl text-lg text-text/70">{summary}</p>
      ) : null}
      <PatternDivider className="mt-8 justify-start" />
    </header>
  );
}
