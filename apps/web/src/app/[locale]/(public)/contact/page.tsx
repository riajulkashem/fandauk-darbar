import { getTranslations } from 'next-intl/server';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { GeometricPattern } from '@/components/ui/geometric-pattern';
import { VerifyTag } from '@/components/ui/verify-tag';
import { ContactForm } from '@/features/content/components/contact-form';
import { contentRepository } from '@/features/content/repository';
import type { Locale } from '@/i18n/routing';
import { pickLocalized, withLocale } from '@/lib/utils';

/** Contact (final plan §5.12/D9): static map linking out — no iframe. */
export default async function ContactPage({ params }: PageProps<'/[locale]'>) {
  const locale = (await params).locale as Locale;
  const nav = await getTranslations({ locale, namespace: 'nav' });
  const page = await getTranslations({ locale, namespace: 'contactPage' });
  const contact = await contentRepository.contact();

  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.mapQuery)}`;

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
          <section>
            <h2 className="font-display text-xl font-semibold text-primary">
              {page('addressTitle')}
            </h2>
            <p className="mt-2 text-text/75">
              {pickLocalized(contact.address, locale)}
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-primary">
              {page('phoneTitle')}
              {contact.phonesNeedVerification ? (
                <VerifyTag locale={locale} />
              ) : null}
            </h2>
            <div className="mt-2 space-y-1 text-text/75">
              {contact.phones.map((phone) => (
                <p key={phone}>{phone}</p>
              ))}
              <p>{pickLocalized(contact.email, locale)}</p>
            </div>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-primary">
              {page('officeHoursTitle')}
              {contact.officeHoursNeedVerification ? (
                <VerifyTag locale={locale} />
              ) : null}
            </h2>
            <p className="mt-2 text-text/75">
              {pickLocalized(contact.officeHours, locale)}
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-semibold text-primary">
              {page('mapTitle')}
            </h2>
            <div className="relative mt-3 flex h-72 items-center justify-center overflow-hidden rounded-[20px] border border-sand bg-mint-soft text-primary/15">
              <div className="absolute inset-0">
                <GeometricPattern />
              </div>
              <div className="relative text-center">
                <p className="px-6 font-medium text-text/75">
                  {pickLocalized(contact.address, locale)}
                </p>
                <Button
                  href={mapUrl}
                  target="_blank"
                  variant="primary"
                  className="mt-4"
                >
                  {page('openMap')}
                </Button>
              </div>
            </div>
          </section>
        </div>

        <section>
          <h2 className="font-display text-2xl font-semibold text-primary">
            {page('formTitle')}
          </h2>
          <div className="mt-6 rounded-[20px] border border-sand bg-surface p-6">
            <ContactForm />
          </div>
        </section>
      </div>
    </div>
  );
}
