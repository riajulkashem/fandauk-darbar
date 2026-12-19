import { redirect } from 'next/navigation';
import type { Locale } from '@/i18n/routing';
import { withLocale } from '@/lib/utils';

/**
 * Legacy album URLs land on the gallery (the template has no album
 * detail route — items open in the lightbox instead).
 */
export default async function AlbumPage({ params }: PageProps<'/[locale]/gallery/[albumId]'>) {
  const locale = (await params).locale as Locale;
  redirect(withLocale(locale, '/gallery'));
}
