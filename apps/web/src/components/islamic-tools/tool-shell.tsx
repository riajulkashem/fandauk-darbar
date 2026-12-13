import type { ReactNode } from 'react';
import { PageHeader, type BreadcrumbItem } from '../ui/page-header';

interface ToolShellProps {
  title: string;
  summary: string;
  breadcrumbs: BreadcrumbItem[];
  children: ReactNode;
}

/** Shared frame for every Islamic tool page (final plan §6). */
export function ToolShell({ title, summary, breadcrumbs, children }: ToolShellProps) {
  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader title={title} summary={summary} breadcrumbs={breadcrumbs} />
      {children}
    </div>
  );
}
