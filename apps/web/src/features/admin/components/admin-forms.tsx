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
import { API_ENABLED, apiFetch, apiJson } from '@/lib/api';
import type { Locale } from '@/i18n/routing';

function useAdminFormAction() {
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
}: {
  bnLabel: string;
  enLabel: string;
  prefix: string;
}) {
  return (
    <>
      <Field label={bnLabel}>
        <input name={`${prefix}_bn`} className="inp" required />
      </Field>
      <Field label={enLabel}>
        <input name={`${prefix}_en`} className="inp" dir="ltr" />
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
  const { submit, busy } = useAdminFormAction();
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
        const get = values(new FormData(e.currentTarget));
        const ok = await submit('/api/v1/accounts/ledger/', {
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
        });
        if (ok) setOpen(false);
      }}
    >
      <Field label={t('accounts.colFund')}>
        <select name="fund" className="inp" required>
          {funds.map((f) => (
            <option key={f.code} value={f.code}>
              {f.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('accounts.colType')}>
        <select name="kind" className="inp">
          <option value="income">{t('status.income')}</option>
          <option value="expense">{t('status.expense')}</option>
        </select>
      </Field>
      <Field label={t('accounts.colAmount')}>
        <input name="amount" type="number" min="1" step="1" className="inp" required dir="ltr" />
      </Field>
      <BnEnFields bnLabel={`${t('accounts.colCategory')} (বাংলা)`} enLabel={`${t('accounts.colCategory')} (English)`} prefix="category" />
      <BnEnFields bnLabel={`${t('accounts.colDescription')} (বাংলা)`} enLabel={`${t('accounts.colDescription')} (English)`} prefix="desc" />
      <Field label={t('accounts.colDate')}>
        <input name="date" type="date" className="inp" dir="ltr" />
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
        <select name="method_code" className="inp" defaultValue={methodCode}>
          <option value="KARACHI">Karachi (18°/18°)</option>
          <option value="MUSLIM_WORLD_LEAGUE">Muslim World League</option>
          <option value="EGYPTIAN">Egyptian</option>
          <option value="UMM_AL_QURA">Umm al-Qura</option>
          <option value="ISNA">ISNA</option>
        </select>
      </Field>
      <Field label="Madhab">
        <select name="madhab" className="inp" defaultValue={madhab}>
          <option value="HANAFI">Hanafi</option>
          <option value="SHAFI">Shafi</option>
        </select>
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

export function NoticeCreateForm() {
  const t = useTranslations('admin');
  const noticeT = useTranslations('noticesPage.categories');
  const { submit, busy } = useAdminFormAction();
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        await submit('/api/v1/content/notices/', {
          slug: get('slug'),
          category: get('category'),
          pinned: Boolean(get('pinned')),
          title_bn: get('title_bn'),
          title_en: get('title_en') || get('title_bn'),
          body_bn: get('body_bn'),
          body_en: get('body_en') || get('body_bn'),
          date_label_bn: get('date_bn'),
          date_label_en: get('date_en') || get('date_bn'),
          date: get('date') || null,
        });
        e.currentTarget.reset();
      }}
    >
      <Field label={t('content.colSlug')}>
        <input name="slug" className="inp" required dir="ltr" placeholder="my-notice-slug" />
      </Field>
      <Field label={t('content.colCategory')}>
        <select name="category" className="inp">
          <option value="general">{noticeT('general')}</option>
          <option value="mahfil">{noticeT('mahfil')}</option>
          <option value="madrasa">{noticeT('madrasa')}</option>
          <option value="meeting">{noticeT('meeting')}</option>
        </select>
      </Field>
      <BnEnFields bnLabel={`${t('content.colTitle')} (বাংলা)`} enLabel={`${t('content.colTitle')} (English)`} prefix="title" />
      <BnEnFields bnLabel="বিবরণ (বাংলা)" enLabel="Body (English)" prefix="body" />
      <BnEnFields bnLabel={`${t('content.colDate')} (বাংলা)`} enLabel={`${t('content.colDate')} (English)`} prefix="date" />
      <Field label={t('content.colDate')}>
        <input name="date" type="date" className="inp" dir="ltr" />
      </Field>
      <label className="inline-flex items-center gap-2 text-[13px] font-semibold">
        <input type="checkbox" name="pinned" value="1" className="h-4 w-4" />
        {t('content.pinned')}
      </label>
      <div>
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
      </div>
    </form>
  );
}

export function PageCreateForm() {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        await submit('/api/v1/content/pages/', {
          slug: get('slug'),
          status: get('status') || 'draft',
          title_bn: get('title_bn'),
          title_en: get('title_en') || get('title_bn'),
          body_bn: get('body_bn'),
          body_en: get('body_en') || get('body_bn'),
        });
        e.currentTarget.reset();
      }}
    >
      <Field label={t('content.colSlug')}>
        <input name="slug" className="inp" required dir="ltr" placeholder="custom-page" />
      </Field>
      <Field label={t('content.colStatus')}>
        <select name="status" className="inp">
          <option value="draft">{t('status.draft')}</option>
          <option value="published">{t('status.published')}</option>
        </select>
      </Field>
      <BnEnFields bnLabel={`${t('content.colTitle')} (বাংলা)`} enLabel={`${t('content.colTitle')} (English)`} prefix="title" />
      <BnEnFields bnLabel="বিবরণ (বাংলা)" enLabel="Body (English)" prefix="body" />
      <div>
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
      </div>
    </form>
  );
}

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
        <select name="status" className="inp">
          <option value="open">{tMahfil('status.open')}</option>
          <option value="requested">{tMahfil('status.requested')}</option>
          <option value="booked">{tMahfil('status.booked')}</option>
          <option value="completed">{tMahfil('status.completed')}</option>
        </select>
      </Field>
      <Field label={t('fields.type')}>
        <select name="type" className="inp">
          <option value="monthly">{tMahfil('types.monthly')}</option>
          <option value="annual">{tMahfil('types.annual')}</option>
          <option value="weekly">{tMahfil('types.weekly')}</option>
          <option value="other">{tMahfil('types.other')}</option>
        </select>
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
        <select name="channel" className="inp">
          <option value="sms">{t('messages.channel.sms')}</option>
          <option value="whatsapp">{t('messages.channel.whatsapp')}</option>
        </select>
      </Field>
      <Field label={t('messages.colBody')} className="sm:col-span-2">
        <textarea name="body" className="inp" rows={3} required />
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

  return (
    <form
      className="grid gap-3 sm:grid-cols-3"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!API_ENABLED) {
          fdsToast(t('actions.demoSubmitNote'), 'info');
          return;
        }
        const form = e.currentTarget;
        const fd = new FormData(form);
        const albumId = String(fd.get('album') ?? '');
        setBusy(true);
        try {
          const token = localStorage.getItem('darbar-api-token');
          const res = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'}/api/v1/content/gallery-albums/${encodeURIComponent(albumId)}/media/`,
            {
              method: 'POST',
              headers: token ? { Authorization: `Token ${token}` } : {},
              body: fd,
            },
          );
          if (!res.ok) throw new Error('upload failed');
          fdsToast(t('actions.saved'), 'ok');
          form.reset();
          router.refresh();
        } catch {
          fdsToast(t('actions.requestFailed'), 'err');
        } finally {
          setBusy(false);
        }
      }}
    >
      <Field label={t('content.galleryTitle')}>
        <select name="album" className="inp" required>
          {albums.map((a) => (
            <option key={a.albumId} value={a.albumId}>
              {a.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('fields.file')}>
        <input name="file" type="file" accept="image/*,video/*" className="inp" required />
      </Field>
      <div className="flex items-end gap-3">
        <label className="inline-flex items-center gap-2 pb-2 text-[13px] font-semibold">
          <input type="checkbox" name="guardian_consent" value="true" className="h-4 w-4" />
          {t('status.consentYes')}
        </label>
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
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
        <select name="person" className="inp" required>
          {persons.map((p) => (
            <option key={p.code} value={p.pk ?? ''}>
              {p.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('members.colMembership')}>
        <select name="kind" className="inp">
          <option value="donor">{t('members.kinds.donor')}</option>
          <option value="lifetime">{t('members.kinds.lifetime')}</option>
          <option value="complex">{t('members.kinds.complex')}</option>
        </select>
      </Field>
      <Field label={t('members.colProjects')}>
        <select name="project" className="inp">
          <option value="">—</option>
          {projects.map((p) => (
            <option key={p.code} value={p.pk ?? ''}>
              {p.label}
            </option>
          ))}
        </select>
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
        <select name="trip" className="inp" required>
          {trips.map((tr) => (
            <option key={tr.slug} value={tr.slug}>
              {tr.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('safar.colParticipant')}>
        <select name="person_code" className="inp" required>
          {persons.map((p) => (
            <option key={p.code} value={p.code}>
              {p.label}
            </option>
          ))}
        </select>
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

