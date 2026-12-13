import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { SectionHeading } from '@/components/ui/section-heading';
import { MembershipForm } from '@/features/members/components/membership-form';
import { membersRepository } from '@/features/members/repository';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/** Membership (final plan §5.11): two plain blocks + application form. */
export default async function MembershipPage({
  params,
}: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({
    locale,
    namespace: 'membershipPage',
  });
  const projects = await membersRepository.complexProjects();

  const blocks = [
    { title: page('lifetimeTitle'), text: page('lifetimeText') },
    { title: page('complexTitle'), text: page('complexText') },
  ];

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={nav('membership')}
        summary={page('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('membership') },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {blocks.map((block) => (
          <section
            key={block.title}
            className="rounded-[20px] border border-sand bg-surface p-6"
          >
            <h2 className="font-display text-xl font-semibold text-primary">
              {block.title}
            </h2>
            <p className="mt-2 text-text/75">{block.text}</p>
          </section>
        ))}
      </div>

      <p className="mt-6 max-w-3xl rounded-[20px] bg-marigold-soft px-5 py-4 font-medium text-text">
        {page('approvalNote')}
      </p>

      <section className="mt-12 max-w-3xl">
        <SectionHeading title={page('formTitle')} className="mb-6" />
        <MembershipForm projects={projects} locale={locale} />
      </section>
    </div>
  );
}
