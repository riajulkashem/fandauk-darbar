import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { SectionHeading } from '@/components/ui/section-heading';
import { ShareButton } from '@/features/content/components/share-button';
import { contentRepository } from '@/features/content/repository';
import { routing, type Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

/** Notice detail (final plan §5.10/D2): date, full body, attachments, share. */
export async function generateStaticParams() {
  const notices = await contentRepository.notices.list();
  return routing.locales.flatMap((locale) =>
    notices.map((notice) => ({ locale, slug: notice.slug })),
  );
}

export default async function NoticeDetailPage({
  params,
}: PageProps<'/[locale]/notices/[slug]'>) {
  const { slug } = await params;
  const locale = (await params).locale as Locale;
  const notice = await contentRepository.notices.bySlug(slug);
  if (!notice) notFound();

  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'noticesPage' });

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={pickLocalized(notice.title, locale)}
        summary={pickLocalized(notice.dateLabel, locale)}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('notices'), href: withLocale(locale, '/notices') },
          { label: pickLocalized(notice.title, locale) },
        ]}
      />

      <div className="max-w-3xl space-y-5">
        <p>{pickLocalized(notice.body, locale)}</p>
      </div>

      {notice.attachments && notice.attachments.length > 0 ? (
        <section className="mt-12 max-w-3xl">
          <SectionHeading title={page('attachmentsTitle')} className="mb-4" />
          <ul className="space-y-2">
            {notice.attachments.map((attachment) => (
              <li key={attachment.href}>
                <a
                  href={attachment.href}
                  className="inline-flex min-h-11 items-center font-medium text-primary underline decoration-sand underline-offset-4 hover:decoration-accent"
                >
                  {pickLocalized(attachment.label, locale)}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-12">
        <ShareButton />
      </div>
    </div>
  );
}
