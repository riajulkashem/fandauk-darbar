import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { GeometricPattern } from '@/components/ui/geometric-pattern';
import { ContactForm } from '@/features/content/components/contact-form';
import { getContactInfo } from '@/features/content/data';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

export default async function ContactPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'contactPage' });
  const contact = await getContactInfo();

  const infoBlocks = [
    { title: page('addressTitle'), lines: [pickLocalized(contact.address, locale)] },
    { title: page('phoneTitle'), lines: contact.phones },
    { title: page('emailTitle'), lines: [contact.email] },
    {
      title: page('officeHoursTitle'),
      lines: [pickLocalized(contact.officeHours, locale)],
    },
  ];

  return (
    <div className="shell py-10 sm:py-14">
      <PageHeader
        title={nav('contact')}
        summary={page('summary')}
        breadcrumbs={[
          { label: nav('home'), href: withLocale(locale, '/') },
          { label: nav('contact') },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-2">
        <div className="space-y-8">
          {infoBlocks.map((block) => (
            <section key={block.title}>
              <h2 className="font-display text-xl font-semibold text-forest">
                {block.title}
              </h2>
              <div className="mt-2 space-y-1 text-ink/75">
                {block.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </section>
          ))}

          <section>
            <h2 className="font-display text-xl font-semibold text-forest">
              {page('mapTitle')}
            </h2>
            {contact.mapEmbedUrl ? (
              <iframe
                title={page('mapTitle')}
                src={contact.mapEmbedUrl}
                loading="lazy"
                className="mt-3 h-72 w-full rounded-3xl border border-sand"
              />
            ) : (
              <div className="relative mt-3 h-72 overflow-hidden rounded-3xl border border-sand bg-forest/5 text-forest/15">
                <GeometricPattern />
                <p className="absolute inset-x-0 bottom-4 text-center text-sm text-ink/60">
                  {page('mapComingSoon')}
                </p>
              </div>
            )}
          </section>
        </div>

        <section>
          <h2 className="font-display text-2xl font-semibold text-forest">
            {page('formTitle')}
          </h2>
          <div className="mt-6 rounded-3xl border border-sand bg-white/70 p-6">
            <ContactForm />
          </div>
        </section>
      </div>
    </div>
  );
}
