'use client';

/**
 * CMS drawer editors (Page / Notice / History entry / Gallery album).
 * Mounted by the workspace only while open, so local state initializes
 * from `initial` once — no prop-sync effects. Language tabs show one
 * locale at a time; bodies use the TipTap rich-text editor; slug is
 * auto-generated from the English title until manually edited.
 *
 * API mode writes via useAdminFormAction (toast + router.refresh);
 * mock mode keeps the change locally in the parent list (demo note).
 */
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { AppSelect } from '@/components/ui/app-select';
import { API_ENABLED, apiJson } from '@/lib/api';
import { fdsToast } from '@/components/template/toast';
import { cn } from '@/lib/utils';
import type { HistoryEntry, Notice } from '@/features/content/types';
import { useAdminFormAction } from './admin-forms';
import { CmsDrawer, DrawerFooter, LangTabs } from './cms-drawer';
import { RichTextEditor } from './rich-text-editor';
import { CoverField } from './media-picker';
import type { ContentPageRow } from '../types';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70)
    .replace(/-+$/g, '');
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="lbl">{label}</label>
      {children}
      {hint ? <p className="muted mt-1 text-[11.5px] leading-4">{hint}</p> : null}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-6 w-11 flex-none rounded-full transition-colors',
        checked ? 'bg-[var(--adm-emerald)]' : 'bg-[#cfd9d4]',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform',
          checked && 'translate-x-5',
        )}
      />
    </button>
  );
}

function SwitchRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-2.5">
      <Switch checked={checked} onChange={onChange} label={label} />
      <span className="text-[13px] font-semibold">{label}</span>
    </div>
  );
}

/** Collapsible drawer form section — keeps long editors scannable;
 *  advanced groups (SEO) start collapsed. */
function FormSection({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-lg border border-[var(--adm-line)]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[13px] font-bold"
      >
        <ChevronDown
          size={15}
          aria-hidden="true"
          className={cn('transition-transform', !open && '-rotate-90')}
        />
        {title}
      </button>
      {open ? (
        <div className="space-y-4 border-t border-[var(--adm-line)] p-3">{children}</div>
      ) : null}
    </section>
  );
}

type Lang = 'bn' | 'en';
const pick = (v: Record<Lang, string>, lang: Lang) => v[lang];
const setLangField = (v: Record<Lang, string>, lang: Lang, val: string) => ({ ...v, [lang]: val });

/** ISO timestamp -> datetime-local input value (local wall time). */
function toLocalInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
function parseTags(text: string): string[] {
  return text.split(',').map((s) => slugify(s.trim())).filter(Boolean).slice(0, 12);
}

/* --------------------------------- Page --------------------------------- */

export function PageEditorForm({
  initial,
  onClose,
  onSaved,
}: {
  initial?: ContentPageRow | null;
  onClose: () => void;
  onSaved: (page: ContentPageRow) => void;
}) {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  const [lang, setLang] = useState<Lang>('bn');
  const [title, setTitle] = useState<Record<Lang, string>>(initial?.title ?? { bn: '', en: '' });
  const [body, setBody] = useState<Record<Lang, string>>(initial?.body ?? { bn: '', en: '' });
  const [slug, setSlug] = useState(initial ? initial.slug.replace(/^\//, '') : '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [published, setPublished] = useState(initial?.status === 'published');
  const [excerpt, setExcerpt] = useState<Record<Lang, string>>(initial?.excerpt ?? { bn: '', en: '' });
  const [seoTitle, setSeoTitle] = useState<Record<Lang, string>>(initial?.seoTitle ?? { bn: '', en: '' });
  const [seoDescription, setSeoDescription] = useState<Record<Lang, string>>(initial?.seoDescription ?? { bn: '', en: '' });
  const [coverId, setCoverId] = useState<number | null>(initial?.coverImageId ?? null);
  const [coverUrl, setCoverUrl] = useState(initial?.coverImageUrl ?? '');
  const [publishedAtLocal, setPublishedAtLocal] = useState(toLocalInput(initial?.publishedAt));
  const [expiresAtLocal, setExpiresAtLocal] = useState(toLocalInput(initial?.expiresAt));

  const snapshot = JSON.stringify({ title, body, slug, published, excerpt, seoTitle, seoDescription, coverId, coverUrl, publishedAtLocal, expiresAtLocal });
  const initialSnapshot = useMemo(
    () =>
      JSON.stringify({
        title: initial?.title ?? { bn: '', en: '' },
        body: initial?.body ?? { bn: '', en: '' },
        slug: initial ? initial.slug.replace(/^\//, '') : '',
        published: initial?.status === 'published',
        excerpt: initial?.excerpt ?? { bn: '', en: '' },
        seoTitle: initial?.seoTitle ?? { bn: '', en: '' },
        seoDescription: initial?.seoDescription ?? { bn: '', en: '' },
        coverId: initial?.coverImageId ?? null,
        coverUrl: initial?.coverImageUrl ?? '',
        publishedAtLocal: toLocalInput(initial?.publishedAt),
        expiresAtLocal: toLocalInput(initial?.expiresAt),
      }),
    [initial],
  );
  const dirty = snapshot !== initialSnapshot;

  function onTitleChange(val: string) {
    const next = setLangField(title, lang, val);
    setTitle(next);
    if (!slugTouched) setSlug(slugify(next.en) || slugify(next.bn));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload = {
      slug,
      status: published ? 'published' : 'draft',
      title_bn: title.bn,
      title_en: title.en || title.bn,
      body_bn: body.bn,
      body_en: body.en || body.bn,
      excerpt_bn: excerpt.bn,
      excerpt_en: excerpt.en,
      seo_title_bn: seoTitle.bn,
      seo_title_en: seoTitle.en,
      seo_description_bn: seoDescription.bn,
      seo_description_en: seoDescription.en,
      cover_image: coverId,
      published_at: fromLocalInput(publishedAtLocal),
      expires_at: fromLocalInput(expiresAtLocal),
    };
    const saved: ContentPageRow = {
      id: slug,
      title: { bn: title.bn, en: title.en || title.bn },
      slug: `/${slug}`,
      status: published ? 'published' : 'draft',
      body: { bn: body.bn, en: body.en || body.bn },
      verify: initial?.verify,
      updatedAt: new Date().toISOString(),
      coverImageId: coverId,
      coverImageUrl: coverUrl || undefined,
      excerpt: { bn: excerpt.bn, en: excerpt.en },
      publishedAt: fromLocalInput(publishedAtLocal) ?? undefined,
      expiresAt: fromLocalInput(expiresAtLocal),
      seoTitle: { bn: seoTitle.bn, en: seoTitle.en },
      seoDescription: { bn: seoDescription.bn, en: seoDescription.en },
      authorName: initial?.authorName,
    };
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      onSaved(saved);
      onClose();
      return;
    }
    const ok = initial
      ? await submit(`/api/v1/content/pages/${encodeURIComponent(slug)}/`, payload, 'PATCH')
      : await submit('/api/v1/content/pages/', payload);
    if (ok) {
      onSaved(saved);
      onClose();
    }
  }

  return (
    <CmsDrawer
      open
      title={initial ? t('content.editPage') : t('content.newPage')}
      subtitle={slug ? `/${slug}` : undefined}
      dirty={dirty}
      onClose={onClose}
    >
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LangTabs lang={lang} onChange={setLang} />
            <SwitchRow
              label={published ? t('status.published') : t('status.draft')}
              checked={published}
              onChange={setPublished}
            />
          </div>
          <FormSection title={t('content.formContent')}>
          <Field label={`${t('content.colTitle')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <input
              className="inp"
              required={lang === 'bn'}
              dir={lang === 'en' ? 'ltr' : undefined}
              value={pick(title, lang)}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder={lang === 'bn' ? 'পেজের শিরোনাম' : 'Page title'}
            />
          </Field>
          <Field label={t('content.colSlug')} hint={t('content.slugHint')}>
            <div className="relative">
              <span className="muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[14px]">/</span>
              <input
                className="inp !pl-7"
                required
                dir="ltr"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                  setSlugTouched(true);
                }}
                placeholder="my-page"
              />
            </div>
          </Field>
          <Field label={`${t('content.body')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <RichTextEditor
              key={lang}
              value={pick(body, lang)}
              onChange={(html) => setBody((b) => setLangField(b, lang, html))}
              placeholder={lang === 'bn' ? 'পেজের লেখা লিখুন…' : 'Write the page content…'}
              minHeight={220}
            />
          </Field>
          <CoverField
            label={t('content.cover')}
            mediaUrl={coverUrl}
            onChange={(id, url) => { setCoverId(id); setCoverUrl(url); }}
          />
          <Field label={`${t('content.excerpt')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <textarea
              className="inp"
              rows={2}
              dir={lang === 'en' ? 'ltr' : undefined}
              value={pick(excerpt, lang)}
              onChange={(e) => setExcerpt((v) => setLangField(v, lang, e.target.value))}
            />
          </Field>
          </FormSection>
          <FormSection title={t('content.formSettings')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('content.publishedAt')}>
              <input className="inp" type="datetime-local" dir="ltr" value={publishedAtLocal} onChange={(e) => setPublishedAtLocal(e.target.value)} />
            </Field>
            <Field label={t('content.expiresAt')}>
              <input className="inp" type="datetime-local" dir="ltr" value={expiresAtLocal} onChange={(e) => setExpiresAtLocal(e.target.value)} />
            </Field>
          </div>
          </FormSection>
          <FormSection title={t('content.formSeo')} defaultOpen={false}>
          <Field label={`${t('content.seoTitle')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <input className="inp" dir={lang === 'en' ? 'ltr' : undefined} value={pick(seoTitle, lang)} onChange={(e) => setSeoTitle((v) => setLangField(v, lang, e.target.value))} />
          </Field>
          <Field label={`${t('content.seoDescription')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <textarea className="inp" rows={2} maxLength={320} dir={lang === 'en' ? 'ltr' : undefined} value={pick(seoDescription, lang)} onChange={(e) => setSeoDescription((v) => setLangField(v, lang, e.target.value))} />
          </Field>
          </FormSection>
        </div>
        <DrawerFooter busy={busy} onCancel={onClose} saveLabel={t('actions.save')} />
      </form>
    </CmsDrawer>
  );
}

/* -------------------------------- Notice -------------------------------- */

interface AttachmentRow {
  bn: string;
  en: string;
  url: string;
}

export function NoticeEditorForm({
  initial,
  institutions,
  onClose,
  onSaved,
}: {
  initial?: Notice | null;
  institutions: Array<{ pk?: number; slug: string; label: string }>;
  onClose: () => void;
  onSaved: (notice: Notice) => void;
}) {
  const t = useTranslations('admin');
  const noticeT = useTranslations('noticesPage.categories');
  const { submit, busy } = useAdminFormAction();
  const [lang, setLang] = useState<Lang>('bn');
  const [title, setTitle] = useState<Record<Lang, string>>(initial?.title ?? { bn: '', en: '' });
  const [body, setBody] = useState<Record<Lang, string>>(initial?.body ?? { bn: '', en: '' });
  const [dateLabel, setDateLabel] = useState<Record<Lang, string>>(initial?.dateLabel ?? { bn: '', en: '' });
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [category, setCategory] = useState<Notice['category']>(initial?.category ?? 'general');
  const [dateISO, setDateISO] = useState(initial?.dateISO ?? '');
  const [pinned, setPinned] = useState(initial?.pinned ?? false);
  const [institutionSlug, setInstitutionSlug] = useState(initial?.institutionSlug ?? '');
  const [attachments, setAttachments] = useState<AttachmentRow[]>(
    (initial?.attachments ?? []).map((a) => ({ bn: a.label.bn, en: a.label.en, url: a.href })),
  );
  const [kind, setKind] = useState<Notice['kind']>(initial?.kind ?? 'notice');
  const [status, setStatus] = useState<string>(initial?.status ?? 'published');
  const [excerpt, setExcerpt] = useState<Record<Lang, string>>(initial?.excerpt ?? { bn: '', en: '' });
  const [seoTitle, setSeoTitle] = useState<Record<Lang, string>>(initial?.seoTitle ?? { bn: '', en: '' });
  const [seoDescription, setSeoDescription] = useState<Record<Lang, string>>(initial?.seoDescription ?? { bn: '', en: '' });
  const [coverId, setCoverId] = useState<number | null>(initial?.coverImageId ?? null);
  const [coverUrl, setCoverUrl] = useState(initial?.coverImageUrl ?? '');
  const [publishedAtLocal, setPublishedAtLocal] = useState(toLocalInput(initial?.publishedAt));
  const [expiresAtLocal, setExpiresAtLocal] = useState(toLocalInput(initial?.expiresAt));
  const [tagsText, setTagsText] = useState((initial?.tags ?? []).map((tg) => tg.slug).join(', '));

  const snapshot = JSON.stringify({ title, body, dateLabel, slug, category, dateISO, pinned, institutionSlug, attachments, kind, status, excerpt, seoTitle, seoDescription, coverId, coverUrl, publishedAtLocal, expiresAtLocal, tagsText });
  const initialSnapshot = useMemo(
    () =>
      JSON.stringify({
        title: initial?.title ?? { bn: '', en: '' },
        body: initial?.body ?? { bn: '', en: '' },
        dateLabel: initial?.dateLabel ?? { bn: '', en: '' },
        slug: initial?.slug ?? '',
        category: initial?.category ?? 'general',
        dateISO: initial?.dateISO ?? '',
        pinned: initial?.pinned ?? false,
        institutionSlug: initial?.institutionSlug ?? '',
        attachments: (initial?.attachments ?? []).map((a) => ({ bn: a.label.bn, en: a.label.en, url: a.href })),
        kind: initial?.kind ?? 'notice',
        status: initial?.status ?? 'published',
        excerpt: initial?.excerpt ?? { bn: '', en: '' },
        seoTitle: initial?.seoTitle ?? { bn: '', en: '' },
        seoDescription: initial?.seoDescription ?? { bn: '', en: '' },
        coverId: initial?.coverImageId ?? null,
        coverUrl: initial?.coverImageUrl ?? '',
        publishedAtLocal: toLocalInput(initial?.publishedAt),
        expiresAtLocal: toLocalInput(initial?.expiresAt),
        tagsText: (initial?.tags ?? []).map((tg) => tg.slug).join(', '),
      }),
    [initial],
  );
  const dirty = snapshot !== initialSnapshot;
  const institutionPk = institutions.find((i) => i.slug === institutionSlug)?.pk;

  function onTitleChange(val: string) {
    const next = setLangField(title, lang, val);
    setTitle(next);
    if (!slugTouched) setSlug(slugify(next.en) || slugify(next.bn));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanAttachments = attachments.filter((a) => a.url.trim() !== '');
    const tagSlugs = parseTags(tagsText);
    const payload = {
      slug,
      kind,
      status,
      tag_slugs: tagSlugs,
      cover_image: coverId,
      excerpt_bn: excerpt.bn,
      excerpt_en: excerpt.en,
      seo_title_bn: seoTitle.bn,
      seo_title_en: seoTitle.en,
      seo_description_bn: seoDescription.bn,
      seo_description_en: seoDescription.en,
      published_at: fromLocalInput(publishedAtLocal),
      expires_at: fromLocalInput(expiresAtLocal),
      category,
      pinned,
      title_bn: title.bn,
      title_en: title.en || title.bn,
      body_bn: body.bn,
      body_en: body.en || body.bn,
      date_label_bn: dateLabel.bn || dateISO,
      date_label_en: dateLabel.en || dateLabel.bn || dateISO,
      date: dateISO || null,
      institution: institutionPk ?? null,
      attachments: cleanAttachments.map((a) => ({
        label: { bn: a.bn || a.en, en: a.en || a.bn },
        href: a.url.trim(),
      })),
    };
    const saved: Notice = {
      id: slug,
      slug,
      category,
      title: { bn: title.bn, en: title.en || title.bn },
      body: { bn: body.bn, en: body.en || body.bn },
      dateLabel: { bn: dateLabel.bn || dateISO, en: dateLabel.en || dateLabel.bn || dateISO },
      dateISO: dateISO || undefined,
      pinned,
      institutionSlug: institutionSlug || undefined,
      attachments: cleanAttachments.length
        ? cleanAttachments.map((a) => ({ label: { bn: a.bn || a.en, en: a.en || a.bn }, href: a.url.trim() }))
        : undefined,
      kind,
      status: status as Notice['status'],
      excerpt: { bn: excerpt.bn, en: excerpt.en },
      coverImageId: coverId,
      coverImageUrl: coverUrl || undefined,
      publishedAt: fromLocalInput(publishedAtLocal) ?? undefined,
      expiresAt: fromLocalInput(expiresAtLocal),
      seoTitle: { bn: seoTitle.bn, en: seoTitle.en },
      seoDescription: { bn: seoDescription.bn, en: seoDescription.en },
      tags: tagSlugs.length
        ? tagSlugs.map((s) => ({ slug: s, name: { bn: s, en: s } }))
        : undefined,
      authorName: initial?.authorName,
    };
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      onSaved(saved);
      onClose();
      return;
    }
    const base = kind === 'notice' ? 'notices' : 'articles';
    const ok = initial
      ? await submit(`/api/v1/content/${base}/${encodeURIComponent(initial.slug)}/`, payload, 'PATCH')
      : await submit(`/api/v1/content/${base}/`, payload);
    if (ok) {
      onSaved(saved);
      onClose();
    }
  }

  return (
    <CmsDrawer
      open
      title={initial ? t('content.editNotice') : t('content.newNotice')}
      subtitle={slug ? `/${kind === 'blog' ? 'blog' : 'notices'}/${slug}` : undefined}
      dirty={dirty}
      onClose={onClose}
    >
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LangTabs lang={lang} onChange={setLang} />
            <SwitchRow label={t('content.pinned')} checked={pinned} onChange={setPinned} />
          </div>
          <FormSection title={t('content.formContent')}>
          <Field label={`${t('content.colTitle')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <input
              className="inp"
              required={lang === 'bn'}
              dir={lang === 'en' ? 'ltr' : undefined}
              value={pick(title, lang)}
              onChange={(e) => onTitleChange(e.target.value)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('content.colSlug')} hint={t('content.slugHint')}>
              <div className="relative">
                <span className="muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[14px]">/{kind === 'blog' ? 'blog' : 'notices'}/</span>
                <input
                  className="inp !pl-[4.7rem]"
                  required
                  dir="ltr"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'));
                    setSlugTouched(true);
                  }}
                  placeholder="my-notice"
                />
              </div>
            </Field>
            <Field label={t('content.colCategory')}>
              <AppSelect
                value={category}
                onChange={(v) => setCategory(v as Notice['category'])}
                options={(['general', 'mahfil', 'madrasa', 'meeting', 'news'] as const).map((c) => ({
                  value: c,
                  label: noticeT(c),
                }))}
              />
            </Field>
            <Field label={t('content.kind')}>
              <AppSelect
                value={kind ?? 'notice'}
                onChange={(v) => setKind(v as Notice['kind'])}
                options={[
                  { value: 'notice', label: t('content.newNotice') },
                  { value: 'blog', label: t('content.newBlogPost') },
                ]}
              />
            </Field>
            <Field label={t('content.status')}>
              <AppSelect
                value={status}
                onChange={setStatus}
                options={(['draft', 'published', 'scheduled', 'archived'] as const).map((s) => ({
                  value: s,
                  label: s === 'published' ? t('status.published') : s === 'draft' ? t('status.draft') : s,
                }))}
              />
            </Field>
            <Field label={t('content.publishedAt')}>
              <input className="inp" type="datetime-local" dir="ltr" value={publishedAtLocal} onChange={(e) => setPublishedAtLocal(e.target.value)} />
            </Field>
            <Field label={t('content.expiresAt')}>
              <input className="inp" type="datetime-local" dir="ltr" value={expiresAtLocal} onChange={(e) => setExpiresAtLocal(e.target.value)} />
            </Field>
            <Field label={t('content.colDate')}>
              <input className="inp" type="date" dir="ltr" value={dateISO} onChange={(e) => setDateISO(e.target.value)} />
            </Field>
            <Field label={`${t('content.colDate')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
              <input
                className="inp"
                dir={lang === 'en' ? 'ltr' : undefined}
                value={pick(dateLabel, lang)}
                onChange={(e) => setDateLabel((d) => setLangField(d, lang, e.target.value))}
                placeholder="১২ ডিসেম্বর ২০২৬"
              />
            </Field>
            <Field label={t('content.institution')}>
              <AppSelect
                value={institutionSlug}
                onChange={setInstitutionSlug}
                isClearable
                placeholder="—"
                options={institutions.map((i) => ({ value: i.slug, label: i.label }))}
              />
            </Field>
          </div>
          <Field label={`${t('content.body')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <RichTextEditor
              key={lang}
              value={pick(body, lang)}
              onChange={(html) => setBody((b) => setLangField(b, lang, html))}
              placeholder={lang === 'bn' ? 'নোটিশের লেখা লিখুন…' : 'Write the notice…'}
              minHeight={190}
            />
          </Field>
          <CoverField
            label={t('content.cover')}
            mediaUrl={coverUrl}
            onChange={(id, url) => { setCoverId(id); setCoverUrl(url); }}
          />
          <Field label={`${t('content.excerpt')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <textarea className="inp" rows={2} dir={lang === 'en' ? 'ltr' : undefined} value={pick(excerpt, lang)} onChange={(e) => setExcerpt((v) => setLangField(v, lang, e.target.value))} />
          </Field>
          <Field label={t('content.tags')}>
            <input className="inp" dir="ltr" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="winter, relief" />
          </Field>
          </FormSection>
          <FormSection title={t('content.formSeo')} defaultOpen={false}>
          <Field label={`${t('content.seoTitle')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <input className="inp" dir={lang === 'en' ? 'ltr' : undefined} value={pick(seoTitle, lang)} onChange={(e) => setSeoTitle((v) => setLangField(v, lang, e.target.value))} />
          </Field>
          <Field label={`${t('content.seoDescription')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <textarea className="inp" rows={2} maxLength={320} dir={lang === 'en' ? 'ltr' : undefined} value={pick(seoDescription, lang)} onChange={(e) => setSeoDescription((v) => setLangField(v, lang, e.target.value))} />
          </Field>
          </FormSection>

          <div>
            <p className="lbl">{t('content.attachments')}</p>
            <div className="space-y-2">
              {attachments.map((a, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    className="inp flex-1"
                    aria-label={`${t('content.attachmentLabel')} (বাংলা)`}
                    placeholder="লেবেল (বাংলা)"
                    value={a.bn}
                    onChange={(e) => setAttachments((list) => list.map((x, j) => (j === i ? { ...x, bn: e.target.value } : x)))}
                  />
                  <input
                    className="inp flex-1"
                    dir="ltr"
                    aria-label={t('content.attachmentUrl')}
                    placeholder="https://…"
                    value={a.url}
                    onChange={(e) => setAttachments((list) => list.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
                  />
                  <button
                    type="button"
                    aria-label={t('content.removeItem')}
                    className="icon-btn grid h-9 w-9 flex-none place-items-center hover:!border-[#b23a28] hover:!text-[#b23a28]"
                    onClick={() => setAttachments((list) => list.filter((_, j) => j !== i))}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="btn-soft mt-2 !px-3 !py-1.5 !text-[12.5px]"
              onClick={() => setAttachments((list) => [...list, { bn: '', en: '', url: '' }])}
            >
              <Plus size={14} aria-hidden="true" className="mr-1 inline" />
              {t('content.addAttachment')}
            </button>
          </div>
        </div>
        <DrawerFooter busy={busy} onCancel={onClose} saveLabel={t('actions.save')} />
      </form>
    </CmsDrawer>
  );
}

/* -------------------------------- History -------------------------------- */

export function HistoryEntryEditor({
  initial,
  onClose,
  onSaved,
}: {
  initial?: HistoryEntry | null;
  onClose: () => void;
  onSaved: (entry: HistoryEntry) => void;
}) {
  const t = useTranslations('admin');
  const [lang, setLang] = useState<Lang>('bn');
  const [dateLabel, setDateLabel] = useState<Record<Lang, string>>(initial?.dateLabel ?? { bn: '', en: '' });
  const [title, setTitle] = useState<Record<Lang, string>>(initial?.title ?? { bn: '', en: '' });
  const [body, setBody] = useState<Record<Lang, string>>(initial?.body ?? { bn: '', en: '' });
  const [verify, setVerify] = useState(initial?.verify ?? false);
  const [imageId, setImageId] = useState<number | null>(initial?.imageId ?? null);
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '');
  const [busy, setBusy] = useState(false);

  const snapshot = JSON.stringify({ dateLabel, title, body, verify, imageId, imageUrl });
  const initialSnapshot = useMemo(
    () =>
      JSON.stringify({
        dateLabel: initial?.dateLabel ?? { bn: '', en: '' },
        title: initial?.title ?? { bn: '', en: '' },
        body: initial?.body ?? { bn: '', en: '' },
        verify: initial?.verify ?? false,
        imageId: initial?.imageId ?? null,
        imageUrl: initial?.imageUrl ?? '',
      }),
    [initial],
  );

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const entry: HistoryEntry = {
      id: initial?.id ?? `history-${Date.now().toString(36)}`,
      pk: initial?.pk,
      dateLabel,
      title,
      body,
      imageId: imageId ?? undefined,
      imageUrl: imageUrl || undefined,
      verify: verify || undefined,
    };
    // Typed-row writes (POST new / PATCH by pk) with returned pk
    // adoption; the old composite-blob write was invisible on DBs
    // seeded with typed rows.
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      onSaved(entry);
      onClose();
      return;
    }
    setBusy(true);
    const payload = JSON.stringify({
      date_label_bn: dateLabel.bn,
      date_label_en: dateLabel.en,
      title_bn: title.bn,
      title_en: title.en,
      body_bn: body.bn,
      body_en: body.en,
      verify,
      image: imageId,
    });
    try {
      const saved = initial?.pk
        ? await apiJson<{ id: number }>(`/api/v1/content/history-entries/${initial.pk}/`, {
            method: 'PATCH',
            body: payload,
          })
        : await apiJson<{ id: number }>('/api/v1/content/history-entries/', {
            method: 'POST',
            body: payload,
          });
      fdsToast(t('actions.saved'), 'ok');
      onSaved({ ...entry, pk: saved.id, id: initial?.id ?? `history-${saved.id}` });
      onClose();
    } catch {
      fdsToast(t('actions.requestFailed'), 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <CmsDrawer
      open
      title={initial ? t('content.editEntry') : t('content.addEntry')}
      dirty={snapshot !== initialSnapshot}
      onClose={onClose}
    >
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LangTabs lang={lang} onChange={setLang} />
            <SwitchRow label={t('content.needsVerification')} checked={verify} onChange={setVerify} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`${t('content.dateLabel')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
              <input
                className="inp"
                dir={lang === 'en' ? 'ltr' : undefined}
                value={pick(dateLabel, lang)}
                onChange={(e) => setDateLabel((d) => setLangField(d, lang, e.target.value))}
              />
            </Field>
            <Field label={`${t('content.colTitle')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
              <input
                className="inp"
                dir={lang === 'en' ? 'ltr' : undefined}
                value={pick(title, lang)}
                onChange={(e) => setTitle((d) => setLangField(d, lang, e.target.value))}
              />
            </Field>
          </div>
          <Field label={`${t('content.body')} (${lang === 'bn' ? 'বাংলা' : 'English'})`}>
            <RichTextEditor
              key={lang}
              value={pick(body, lang)}
              onChange={(html) => setBody((b) => setLangField(b, lang, html))}
              minHeight={190}
            />
          </Field>
          <CoverField
            label={t('content.entryImage')}
            mediaUrl={imageUrl || undefined}
            onChange={(id, url) => {
              setImageId(id);
              setImageUrl(url);
            }}
          />
        </div>
        <DrawerFooter busy={busy} onCancel={onClose} saveLabel={t('actions.save')} />
      </form>
    </CmsDrawer>
  );
}

/* --------------------------------- Album --------------------------------- */

export function AlbumCreateForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const t = useTranslations('admin');
  const galleryT = useTranslations('galleryPage.categories');
  const { submit, busy } = useAdminFormAction();
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [category, setCategory] = useState('mahfil');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const ok = await submit('/api/v1/content/gallery-albums/', {
      album_id: `${slugify(titleEn) || slugify(titleBn) || 'album'}-${Date.now().toString(36)}`,
      title_bn: titleBn,
      title_en: titleEn || titleBn,
      year,
      category,
    });
    if (ok) {
      onSaved();
      onClose();
    }
  }

  const dirty = titleBn !== '' || titleEn !== '';

  return (
    <CmsDrawer open title={t('content.createAlbum')} dirty={dirty} onClose={onClose}>
      <form className="flex min-h-0 flex-1 flex-col" onSubmit={onSubmit}>
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <Field label={`${t('content.colTitle')} (বাংলা)`}>
            <input className="inp" required value={titleBn} onChange={(e) => setTitleBn(e.target.value)} />
          </Field>
          <Field label={`${t('content.colTitle')} (English)`}>
            <input className="inp" dir="ltr" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('content.albumYear')}>
              <input className="inp" required dir="ltr" value={year} onChange={(e) => setYear(e.target.value)} />
            </Field>
            <Field label={t('content.colCategory')}>
              <AppSelect
                value={category}
                onChange={setCategory}
                options={(['mahfil', 'safar', 'institution', 'other'] as const).map((c) => ({
                  value: c,
                  label: galleryT(c),
                }))}
              />
            </Field>
          </div>
        </div>
        <DrawerFooter busy={busy} onCancel={onClose} saveLabel={t('actions.save')} />
      </form>
    </CmsDrawer>
  );
}
