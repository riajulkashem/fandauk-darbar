'use client';

/**
 * Why client: admin create/edit forms. In API mode they POST/PATCH the
 * Django endpoints and refresh server data; in mock demo mode they show
 * the demo note. Zero backend changes ride on the CRUD viewsets that
 * already enforce roles server-side.
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { fdsToast } from '@/components/template/toast';
import { AppSelect } from '@/components/ui/app-select';
import { API_ENABLED, apiFetch, apiJson } from '@/lib/api';
import type { Locale } from '@/i18n/routing';

export function useAdminFormAction() {
  const t = useTranslations('admin');
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function submit(path: string, body: unknown, method: 'POST' | 'PATCH' = 'POST') {
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      return false;
    }
    setBusy(true);
    try {
      await apiJson(path, { method, body: JSON.stringify(body) });
      fdsToast(t('actions.saved'), 'ok');
      router.refresh();
      return true;
    } catch {
      fdsToast(t('actions.requestFailed'), 'err');
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { submit, busy };
}

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="lbl">{label}</label>
      {children}
    </div>
  );
}

function BnEnFields({
  bnLabel,
  enLabel,
  prefix,
  bn,
  en,
  multiline = false,
}: {
  bnLabel: string;
  enLabel: string;
  prefix: string;
  /** Prefill values (CMS edit forms). */
  bn?: string;
  en?: string;
  multiline?: boolean;
}) {
  return (
    <>
      <Field label={bnLabel}>
        {multiline ? (
          <textarea name={`${prefix}_bn`} className="inp" rows={3} required defaultValue={bn} />
        ) : (
          <input name={`${prefix}_bn`} className="inp" required defaultValue={bn} />
        )}
      </Field>
      <Field label={enLabel}>
        {multiline ? (
          <textarea name={`${prefix}_en`} className="inp" rows={3} dir="ltr" defaultValue={en} />
        ) : (
          <input name={`${prefix}_en`} className="inp" dir="ltr" defaultValue={en} />
        )}
      </Field>
    </>
  );
}

function values(fd: FormData) {
  const get = (k: string) => String(fd.get(k) ?? '').trim();
  return get;
}

/* ---------------- Ledger entry (accountant/super) ---------------- */

export function LedgerEntryForm({
  funds,
}: {
  funds: Array<{ code: string; label: string }>;
}) {
  const t = useTranslations('admin');
  const router = useRouter();
  const { busy } = useAdminFormAction();
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" className="btn-gold !px-4 !py-2 !text-[13px]" onClick={() => setOpen(true)}>
        {t('actions.addEntryDemo')}
      </button>
    );
  }

  return (
    <form
      className="grid gap-3 rounded-xl border border-[var(--adm-line)] bg-white p-4 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const get = values(fd);
        if (!API_ENABLED) {
          fdsToast(t('actions.demoSubmitNote'), 'info');
          setOpen(false);
          return;
        }
        try {
          const entry = await apiJson<{ id: number }>('/api/v1/accounts/ledger/', {
            method: 'POST',
            body: JSON.stringify({
              fund_code: get('fund'),
              kind: get('kind'),
              amount: get('amount'),
              category_bn: get('category_bn'),
              category_en: get('category_en') || get('category_bn'),
              description_bn: get('desc_bn'),
              description_en: get('desc_en') || get('desc_bn'),
              source_type: 'manual',
              source_ref: '',
              date: get('date') || undefined,
            }),
          });
          const file = fd.get('voucher');
          if (file instanceof File && file.size > 0) {
            const form = new FormData();
            form.append('file', file);
            await apiFetch(`/api/v1/accounts/ledger/${entry.id}/voucher/`, {
              method: 'POST',
              body: form,
            });
          }
          fdsToast(t('actions.saved'), 'ok');
          setOpen(false);
          router.refresh();
        } catch {
          fdsToast(t('actions.requestFailed'), 'err');
        }
      }}
    >
      <Field label={t('accounts.colFund')}>
        <AppSelect name="fund" options={funds.map((f) => ({ value: f.code, label: f.label }))} />
      </Field>
      <Field label={t('accounts.colType')}>
        <AppSelect
          name="kind"
          options={[
            { value: 'income', label: t('status.income') },
            { value: 'expense', label: t('status.expense') },
          ]}
        />
      </Field>
      <Field label={t('accounts.colAmount')}>
        <input name="amount" type="number" min="1" step="1" className="inp" required dir="ltr" />
      </Field>
      <BnEnFields bnLabel={`${t('accounts.colCategory')} (বাংলা)`} enLabel={`${t('accounts.colCategory')} (English)`} prefix="category" />
      <BnEnFields bnLabel={`${t('accounts.colDescription')} (বাংলা)`} enLabel={`${t('accounts.colDescription')} (English)`} prefix="desc" />
      <Field label={t('accounts.colDate')}>
        <input name="date" type="date" className="inp" dir="ltr" />
      </Field>
      <Field label={t('content.voucher')}>
        <input name="voucher" type="file" accept=".pdf,image/jpeg,image/png,image/webp" className="inp" />
      </Field>
      <div className="flex items-end gap-2">
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.addEntryDemo')}
        </button>
        <button type="button" className="btn-line !px-4 !py-2 !text-[13px]" onClick={() => setOpen(false)}>
          {t('actions.cancel')}
        </button>
      </div>
    </form>
  );
}

/* ---------------- Settings (super admin) ---------------- */

export function PrayerSettingsForm({
  methodBn,
  methodEn,
  methodCode = 'KARACHI',
  madhab = 'HANAFI',
  offset,
}: {
  methodBn: string;
  methodEn: string;
  methodCode?: string;
  madhab?: string;
  offset: number;
}) {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  return (
    <form
      className="grid gap-3 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        await submit('/api/v1/islamic-tools/settings/', {
          methodLabel: { bn: get('method_bn'), en: get('method_en') },
          methodCode: get('method_code') || 'KARACHI',
          madhab: get('madhab') || 'HANAFI',
          hijriOffsetDays: Number(get('offset') || 0),
        }, 'PATCH');
      }}
    >
      <Field label={`${t('settings.methodLabel')} (বাংলা)`}>
        <input name="method_bn" className="inp" defaultValue={methodBn} required />
      </Field>
      <Field label={`${t('settings.methodLabel')} (English)`}>
        <input name="method_en" className="inp" defaultValue={methodEn} dir="ltr" />
      </Field>
      <Field label={t('settings.hijriOffsetLabel')}>
        <input name="offset" type="number" step="1" className="inp" defaultValue={offset} dir="ltr" />
      </Field>
      <Field label="Method">
        <AppSelect
          name="method_code"
          defaultValue={methodCode}
          options={[
            { value: 'KARACHI', label: 'Karachi (18°/18°)' },
            { value: 'MUSLIM_WORLD_LEAGUE', label: 'Muslim World League' },
            { value: 'EGYPTIAN', label: 'Egyptian' },
            { value: 'UMM_AL_QURA', label: 'Umm al-Qura' },
            { value: 'ISNA', label: 'ISNA' },
          ]}
        />
      </Field>
      <Field label="Madhab">
        <AppSelect
          name="madhab"
          defaultValue={madhab}
          options={[
            { value: 'HANAFI', label: 'Hanafi' },
            { value: 'SHAFI', label: 'Shafi' },
          ]}
        />
      </Field>
      <div className="flex items-end">
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
      </div>
    </form>
  );
}

export function NisabForm() {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  return (
    <form
      className="grid gap-3 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        await submit('/api/v1/islamic-tools/nisab-rates/', {
          gold_per_gram: get('gold'),
          silver_per_gram: get('silver'),
          effective_date: new Date().toISOString().slice(0, 10),
          verify: true,
        });
      }}
    >
      <Field label={t('settings.goldPerGram')}>
        <input name="gold" type="number" min="1" step="1" className="inp" required dir="ltr" />
      </Field>
      <Field label={t('settings.silverPerGram')}>
        <input name="silver" type="number" min="1" step="1" className="inp" required dir="ltr" />
      </Field>
      <div className="flex items-end">
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
      </div>
    </form>
  );
}

export function PublishTotalsForm({ initial }: { initial: boolean }) {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  const [on, setOn] = useState(initial);
  return (
    <form
      className="flex flex-wrap items-center gap-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const ok = await submit('/api/v1/admin/settings/', { publishTotals: on }, 'PATCH');
        if (!ok) setOn(initial);
      }}
    >
      <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-semibold">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => setOn(e.target.checked)}
          className="h-4 w-4"
        />
        {t('settings.publishTotals')}
      </label>
      <button type="submit" className="btn-soft !px-3 !py-1.5 !text-[12px]" disabled={busy}>
        {t('actions.save')}
      </button>
    </form>
  );
}

/* ---------------- Content create (editor/super) ---------------- */

/* ---------------- Mahfil create (editor/super) ---------------- */

export function MahfilCreateForm() {
  const t = useTranslations('admin');
  const tMahfil = useTranslations('mahfilPage');
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button type="button" className="btn-gold !px-4 !py-2 !text-[13px]" onClick={() => setOpen(true)}>
        + {t('mahfilAdmin.scheduleTitle')}
      </button>
    );
  }

  return (
    <form
      className="mb-4 grid gap-3 rounded-xl border border-[var(--adm-line)] bg-white p-4 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        if (!API_ENABLED) {
          fdsToast(t('actions.demoSubmitNote'), 'info');
          return;
        }
        setBusy(true);
        try {
          const mahfil = await apiJson<{ id: number }>(
            '/api/v1/mahfil/mahfils/',
            {
              method: 'POST',
              body: JSON.stringify({
                code: get('code'),
                title_bn: get('title_bn'),
                title_en: get('title_en') || get('title_bn'),
                type: get('type'),
                district_code: get('district_code'),
                district_bn: get('district_bn'),
                district_en: get('district_en') || get('district_bn'),
                date: get('date'),
                venue_bn: get('venue_bn'),
                venue_en: get('venue_en') || get('venue_bn'),
                time_label: get('time_label'),
                status: get('status') || 'open',
                verify: false,
              }),
            },
          );
          const slotCode = get('slot_code');
          if (slotCode) {
            await apiJson('/api/v1/mahfil/slots/', {
              method: 'POST',
              body: JSON.stringify({ code: slotCode, mahfil: mahfil.id }),
            });
          }
          fdsToast(t('actions.saved'), 'ok');
          setOpen(false);
          router.refresh();
        } catch {
          fdsToast(t('actions.requestFailed'), 'err');
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label={t('fields.code')}>
        <input name="code" className="inp" required dir="ltr" placeholder="m-custom-2027" />
      </Field>
      <Field label={t('fields.slotCode')}>
        <input name="slot_code" className="inp" dir="ltr" placeholder="slot-custom" />
      </Field>
      <Field label={t('mahfilAdmin.colDate')}>
        <input name="date" type="date" className="inp" required dir="ltr" />
      </Field>
      <BnEnFields bnLabel={`${t('mahfilAdmin.colTitle')} (বাংলা)`} enLabel={`${t('mahfilAdmin.colTitle')} (English)`} prefix="title" />
      <BnEnFields bnLabel={`${t('mahfilAdmin.colVenue')} (বাংলা)`} enLabel={`${t('mahfilAdmin.colVenue')} (English)`} prefix="venue" />
      <BnEnFields bnLabel="জেলা (বাংলা)" enLabel="District (English)" prefix="district" />
      <Field label={t('fields.districtCode')}>
        <input name="district_code" className="inp" required dir="ltr" placeholder="brahmanbaria" />
      </Field>
      <Field label={t('mahfilAdmin.colSlot')}>
        <AppSelect
          name="status"
          options={(['open', 'requested', 'booked', 'completed'] as const).map((v) => ({
            value: v,
            label: tMahfil(`status.${v}` as 'status.open'),
          }))}
        />
      </Field>
      <Field label={t('fields.type')}>
        <AppSelect
          name="type"
          options={(['monthly', 'annual', 'weekly', 'other'] as const).map((v) => ({
            value: v,
            label: tMahfil(`types.${v}` as 'types.monthly'),
          }))}
        />
      </Field>
      <Field label={t('fields.time')}>
        <input name="time_label" className="inp" dir="ltr" placeholder="3:00 PM" />
      </Field>
      <div className="flex items-end gap-2">
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
        <button type="button" className="btn-line !px-4 !py-2 !text-[13px]" onClick={() => setOpen(false)}>
          {t('actions.cancel')}
        </button>
      </div>
    </form>
  );
}

/* ---------------- Campaign composer + gallery upload + export ---------------- */

export function CampaignComposer({
  consentedCount,
}: {
  consentedCount: number;
}) {
  const t = useTranslations('admin');
  const router = useRouter();
  const locale = useLocale() as Locale;
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        if (!API_ENABLED) {
          fdsToast(t('actions.demoSubmitNote'), 'info');
          return;
        }
        setBusy(true);
        try {
          const campaign = await apiJson<{ id: number }>(
            '/api/v1/messaging/campaigns/',
            {
              method: 'POST',
              body: JSON.stringify({
                title_bn: get('title'),
                title_en: get('title'),
                channel: get('channel') || 'sms',
                body: get('body'),
                audience_kind: get('audience') || 'all',
                audience_value: get('audience_value'),
                scheduled_at: get('scheduled_at') || null,
              }),
            },
          );
          await apiJson(`/api/v1/messaging/campaigns/${campaign.id}/send/`, {
            method: 'POST',
            body: '{}',
          });
          fdsToast(t('done.sent'), 'ok');
          router.refresh();
        } catch {
          fdsToast(t('actions.requestFailed'), 'err');
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label={t('messages.colCampaign')}>
        <input name="title" className="inp" required />
      </Field>
      <Field label={t('messages.colChannel')}>
        <AppSelect
          name="channel"
          options={[
            { value: 'sms', label: t('messages.channel.sms') },
            { value: 'whatsapp', label: t('messages.channel.whatsapp') },
          ]}
        />
      </Field>
      <Field label={t('messages.colBody')} className="sm:col-span-2">
        <textarea name="body" className="inp" rows={3} required />
      </Field>
      <Field label={t('content.messagesAudience')}>
        <AppSelect
          name="audience"
          options={[
            { value: 'all', label: locale === 'bn' ? 'সব সম্মতিপ্রাপ্ত' : 'All consented' },
            { value: 'members', label: locale === 'bn' ? 'সদস্যগণ' : 'Members' },
            { value: 'donors', label: locale === 'bn' ? 'দাতাগণ' : 'Donors' },
            { value: 'village', label: locale === 'bn' ? 'গ্রাম অনুযায়ী' : 'By village' },
          ]}
        />
      </Field>
      <Field label={t('content.messagesVillage')}>
        <input name="audience_value" className="inp" />
      </Field>
      <Field label={t('content.messagesSchedule')}>
        <input name="scheduled_at" type="datetime-local" className="inp" dir="ltr" />
      </Field>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.sendDemo')}
        </button>
        <span className="text-[12px]" style={{ color: 'var(--adm-mute)' }}>
          {locale === 'bn' ? 'সম্মতিপ্রাপ্ত প্রাপক' : 'Consented recipients'}: {consentedCount}
        </span>
      </div>
    </form>
  );
}

export function GalleryUploadForm({
  albums,
}: {
  albums: Array<{ albumId: string; label: string }>;
}) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [albumId, setAlbumId] = useState(albums[0]?.albumId ?? '');
  const [consent, setConsent] = useState(false);

  function addFiles(list: FileList | null) {
    if (!list) return;
    setFiles((prev) => [...prev, ...Array.from(list)]);
  }

  return (
    <form
      className="grid gap-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!API_ENABLED) {
          fdsToast(t('actions.demoSubmitNote'), 'info');
          return;
        }
        if (files.length === 0 || !albumId) {
          fdsToast(t('content.noFiles'), 'warn');
          return;
        }
        setBusy(true);
        try {
          const token = localStorage.getItem('darbar-api-token');
          for (const file of files) {
            const fd = new FormData();
            fd.set('file', file);
            fd.set('label_bn', file.name.replace(/\.[^.]+$/, ''));
            fd.set('label_en', file.name.replace(/\.[^.]+$/, ''));
            if (consent) fd.set('guardian_consent', 'true');
            const res = await fetch(
              `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'}/api/v1/content/gallery-albums/${encodeURIComponent(albumId)}/media/`,
              {
                method: 'POST',
                credentials: 'include',
                headers: token ? { Authorization: `Token ${token}` } : {},
                body: fd,
              },
            );
            if (!res.ok) throw new Error('upload failed');
          }
          fdsToast(t('actions.saved'), 'ok');
          setFiles([]);
          setConsent(false);
          router.refresh();
        } catch {
          fdsToast(t('actions.requestFailed'), 'err');
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <Field label={t('content.galleryTitle')} className="min-w-[220px] flex-1">
          <AppSelect
            name="album"
            value={albumId}
            onChange={setAlbumId}
            options={albums.map((a) => ({ value: a.albumId, label: a.label }))}
          />
        </Field>
        <label className="inline-flex items-center gap-2 pb-2 text-[13px] font-semibold">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          {t('status.consentYes')}
        </label>
      </div>

      <div
        role="button"
        tabIndex={0}
        aria-label={t('content.dropFiles')}
        onClick={() => document.getElementById('cms-gallery-files')?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            document.getElementById('cms-gallery-files')?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        className={
          'cms-dropzone cursor-pointer rounded-xl border-2 border-dashed px-5 py-8 text-center transition-colors ' +
          (dragOver
            ? 'border-[var(--adm-emerald)] bg-[#eaf5ef]'
            : 'border-[#cfd9d4] bg-[#f7f9f8] hover:border-[var(--adm-emerald)]')
        }
      >
        <p className="text-[15px] font-bold">{t('content.dropFiles')}</p>
        <p className="muted mx-auto mt-1 max-w-md text-[12.5px] leading-5">{t('content.dropHint')}</p>
        <span className="btn-soft mt-3 inline-block !px-4 !py-2 !text-[13px]">{t('content.browseFiles')}</span>
        <input
          id="cms-gallery-files"
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>

      {files.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {files.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--adm-line)] bg-white py-1 pr-2 pl-3 text-[12.5px] font-semibold"
            >
              <span className="max-w-[220px] truncate">{f.name}</span>
              <button
                type="button"
                aria-label={t('content.removeFile')}
                className="grid h-5 w-5 place-items-center rounded-full bg-[#f1f5f3] text-[12px] leading-none hover:bg-[#fdecea]"
                onClick={(e) => {
                  e.stopPropagation();
                  setFiles((prev) => prev.filter((_, j) => j !== i));
                }}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div>
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {busy ? t('content.uploading') : `${t('content.uploadFiles')} (${files.length})`}
        </button>
      </div>
    </form>
  );
}

export function ExportLedgerButton({ label }: { label: string }) {
  const t = useTranslations('admin');
  return (
    <button
      type="button"
      className="btn-soft !px-4 !py-2 !text-[13px]"
      onClick={async () => {
        if (!API_ENABLED) {
          fdsToast(t('actions.demoSubmitNote'), 'info');
          return;
        }
        try {
          const res = await apiFetch('/api/v1/accounts/ledger/export/');
          if (!res.ok) throw new Error('export failed');
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'ledger.csv';
          a.click();
          URL.revokeObjectURL(url);
        } catch {
          fdsToast(t('actions.requestFailed'), 'err');
        }
      }}
    >
      {label}
    </button>
  );
}

/* ---------------- Person / membership / participant (finance) ---------------- */

export function PersonCreateForm() {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  return (
    <form
      className="grid gap-3 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        const code =
          get('code') ||
          `p-${Date.now().toString(36)}`;
        await submit('/api/v1/persons/', {
          code,
          name_bn: get('name_bn'),
          name_en: get('name_en') || get('name_bn'),
          mobile: get('mobile'),
          village_bn: get('village_bn'),
          village_en: get('village_en') || get('village_bn'),
        });
        e.currentTarget.reset();
      }}
    >
      <BnEnFields bnLabel={`${t('members.colPerson')} (বাংলা)`} enLabel={`${t('members.colPerson')} (English)`} prefix="name" />
      <Field label={t('members.colMobile')}>
        <input name="mobile" className="inp" required dir="ltr" />
      </Field>
      <BnEnFields bnLabel={`${t('members.colVillage')} (বাংলা)`} enLabel={`${t('members.colVillage')} (English)`} prefix="village" />
      <Field label={t('fields.code')}>
        <input name="code" className="inp" dir="ltr" placeholder="p-newmember" />
      </Field>
      <div className="flex items-end">
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
      </div>
    </form>
  );
}

export function MembershipCreateForm({
  persons,
  projects,
}: {
  persons: Array<{ pk?: number; code: string; label: string }>;
  projects: Array<{ pk?: number; code: string; label: string }>;
}) {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  return (
    <form
      className="grid gap-3 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        await submit('/api/v1/members/memberships/', {
          person: get('person') ? Number(get('person')) : undefined,
          kind: get('kind'),
          project: get('project') ? Number(get('project')) : null,
          since_year: get('since_year') ? Number(get('since_year')) : null,
          since_bn: get('since_year') ? `${get('since_year')} থেকে` : '',
          since_en: get('since_year') ? `Since ${get('since_year')}` : '',
        });
        e.currentTarget.reset();
      }}
    >
      <Field label={t('members.colPerson')}>
        <AppSelect
          name="person"
          options={persons
            .filter((p) => p.pk != null)
            .map((p) => ({ value: String(p.pk), label: p.label }))}
        />
      </Field>
      <Field label={t('members.colMembership')}>
        <AppSelect
          name="kind"
          options={(['donor', 'lifetime', 'complex'] as const).map((v) => ({
            value: v,
            label: t(`members.kinds.${v}` as 'members.kinds.donor'),
          }))}
        />
      </Field>
      <Field label={t('members.colProjects')}>
        <AppSelect
          name="project"
          isClearable
          placeholder="—"
          defaultValue=""
          options={projects
            .filter((p) => p.pk != null)
            .map((p) => ({ value: String(p.pk), label: p.label }))}
        />
      </Field>
      <Field label={t('fields.sinceYear')}>
        <input name="since_year" type="number" min="1900" max="2100" className="inp" dir="ltr" />
      </Field>
      <div className="flex items-end">
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
      </div>
    </form>
  );
}

export function ParticipantCreateForm({
  trips,
  persons,
}: {
  trips: Array<{ slug: string; label: string }>;
  persons: Array<{ code: string; label: string }>;
}) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="grid gap-3 sm:grid-cols-4"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        if (!API_ENABLED) {
          fdsToast(t('actions.demoSubmitNote'), 'info');
          return;
        }
        setBusy(true);
        try {
          await apiJson(
            `/api/v1/safar/trips/${encodeURIComponent(get('trip'))}/participants/`,
            {
              method: 'POST',
              body: JSON.stringify({
                person_code: get('person_code'),
                due: get('due') || '0',
                paid: get('paid') || '0',
              }),
            },
          );
          fdsToast(t('actions.saved'), 'ok');
          router.refresh();
        } catch {
          fdsToast(t('actions.requestFailed'), 'err');
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label={t('safar.colTrip')}>
        <AppSelect
          name="trip"
          options={trips.map((tr) => ({ value: tr.slug, label: tr.label }))}
        />
      </Field>
      <Field label={t('safar.colParticipant')}>
        <AppSelect
          name="person_code"
          options={persons.map((p) => ({ value: p.code, label: p.label }))}
        />
      </Field>
      <Field label={t('safar.colDue')}>
        <input name="due" type="number" min="0" step="1" className="inp" dir="ltr" />
      </Field>
      <Field label={t('safar.colPaid')}>
        <input name="paid" type="number" min="0" step="1" className="inp" dir="ltr" />
      </Field>
      <div>
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
      </div>
    </form>
  );
}

/* ---------------- Monthly report PDF (finance) ---------------- */

export function MonthlyReportButton({ label }: { label: string }) {
  const t = useTranslations('admin');
  return (
    <button
      type="button"
      className="btn-soft !px-4 !py-2 !text-[13px]"
      onClick={async () => {
        if (!API_ENABLED) {
          fdsToast(t('actions.demoSubmitNote'), 'info');
          return;
        }
        try {
          const res = await apiFetch('/api/v1/accounts/funds/monthly-report/');
          if (!res.ok) throw new Error('report failed');
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'monthly-report.pdf';
          a.click();
          URL.revokeObjectURL(url);
        } catch {
          fdsToast(t('actions.requestFailed'), 'err');
        }
      }}
    >
      {label}
    </button>
  );
}



export function LedgerApproveButton({ entryId, label }: { entryId: string; label: string }) {
  const router = useRouter();
  const t = useTranslations('admin');
  const [busy, setBusy] = useState(false);
  if (!API_ENABLED) return null;
  return (
    <button
      type="button"
      className="btn-gold !px-2.5 !py-1 text-[11.5px]"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await apiJson(`/api/v1/accounts/ledger/${entryId}/approve/`, {
            method: 'POST',
            body: '{}',
          });
          fdsToast(t('actions.saved'), 'ok');
          router.refresh();
        } catch {
          fdsToast(t('actions.requestFailed'), 'err');
        } finally {
          setBusy(false);
        }
      }}
    >
      {label}
    </button>
  );
}

export function FundCreateForm() {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" className="btn-line !px-3 !py-1.5 !text-[12px]" onClick={() => setOpen(true)}>
        {t('content.newFund')}
      </button>
    );
  }
  return (
    <form
      className="mt-3 grid gap-3 rounded-xl border border-[var(--adm-line)] bg-white p-4 sm:grid-cols-4"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        const ok = await submit('/api/v1/accounts/funds/', {
          code: get('code'),
          name_bn: get('name_bn'),
          name_en: get('name_en') || get('name_bn'),
          sort_order: Number(get('sort_order') || 0),
        });
        if (ok) setOpen(false);
      }}
    >
      <Field label={t('content.fundCode')}>
        <input name="code" className="inp" required dir="ltr" />
      </Field>
      <Field label={`${t('content.newFund')} (বাংলা)`}>
        <input name="name_bn" className="inp" required />
      </Field>
      <Field label={`${t('content.newFund')} (English)`}>
        <input name="name_en" className="inp" dir="ltr" />
      </Field>
      <div className="flex items-end gap-2">
        <button type="submit" className="btn-gold !px-3 !py-2 !text-[12px]" disabled={busy}>
          {t('actions.save')}
        </button>
        <button type="button" className="btn-line !px-3 !py-2 !text-[12px]" onClick={() => setOpen(false)}>
          {t('actions.cancel')}
        </button>
      </div>
    </form>
  );
}

export function PeriodCloseForm() {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" className="btn-line !px-3 !py-1.5 !text-[12px]" onClick={() => setOpen(true)}>
        {t('content.closePeriod')}
      </button>
    );
  }
  return (
    <form
      className="mt-3 grid gap-3 rounded-xl border border-[var(--adm-line)] bg-white p-4 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        const ok = await submit('/api/v1/accounts/periods/', {
          year: Number(get('year')),
          month: Number(get('month')),
        });
        if (ok) setOpen(false);
      }}
    >
      <Field label={t('content.periodYear')}>
        <input name="year" type="number" className="inp" dir="ltr" required defaultValue={new Date().getFullYear()} />
      </Field>
      <Field label={t('content.periodMonth')}>
        <AppSelect
          name="month"
          options={Array.from({ length: 12 }, (_, i) => ({
            value: String(i + 1),
            label: String(i + 1).padStart(2, '0'),
          }))}
        />
      </Field>
      <div className="flex items-end gap-2">
        <button type="submit" className="btn-gold !px-3 !py-2 !text-[12px]" disabled={busy}>
          {t('content.closePeriod')}
        </button>
        <button type="button" className="btn-line !px-3 !py-2 !text-[12px]" onClick={() => setOpen(false)}>
          {t('actions.cancel')}
        </button>
      </div>
    </form>
  );
}
