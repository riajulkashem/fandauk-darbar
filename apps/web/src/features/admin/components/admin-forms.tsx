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
import { Music } from 'lucide-react';
import { fdsToast } from '@/components/template/toast';
import { AppSelect } from '@/components/ui/app-select';
import { API_ENABLED, apiFetch, apiJson } from '@/lib/api';
import type {
  DonateFundCard,
  DonateSectionContent,
} from '@/features/donations/types';
import { DONATION_PURPOSE_IDS } from '@/features/donations/types';
import type {
  GalleryAudioTrack,
  GalleryBook,
  GalleryMediaContent,
  GallerySynthKey,
  MahfilSectionContent,
  MembershipSectionContent,
} from '@/features/content/types';
import { MediaPickerModal } from './media-picker';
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
  required = true,
}: {
  bnLabel: string;
  enLabel: string;
  prefix: string;
  /** Prefill values (CMS edit forms). */
  bn?: string;
  en?: string;
  multiline?: boolean;
  /** Bengali field required by default; pass false for optional copy. */
  required?: boolean;
}) {
  return (
    <>
      <Field label={bnLabel}>
        {multiline ? (
          <textarea name={`${prefix}_bn`} className="inp" rows={3} required={required} defaultValue={bn} />
        ) : (
          <input name={`${prefix}_bn`} className="inp" required={required} defaultValue={bn} />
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
      className="grid gap-3 sm:grid-cols-4"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = values(new FormData(e.currentTarget));
        await submit('/api/v1/islamic-tools/nisab-rates/', {
          gold_per_gram: get('gold'),
          silver_per_gram: get('silver'),
          effective_date: new Date().toISOString().slice(0, 10),
          // Explicit confirmation only — a save must not clear the
          // "unverified" flag by itself.
          verify: Boolean(get('confirmed')),
        });
      }}
    >
      <Field label={t('settings.goldPerGram')}>
        <input name="gold" type="number" min="1" step="1" className="inp" required dir="ltr" />
      </Field>
      <Field label={t('settings.silverPerGram')}>
        <input name="silver" type="number" min="1" step="1" className="inp" required dir="ltr" />
      </Field>
      <Field label={t('settings.nisabConfirmed')}>
        <label className="flex items-center gap-2 text-[13px] font-semibold">
          <input type="checkbox" name="confirmed" className="h-4 w-4" />
          {t('settings.nisabConfirmedHint')}
        </label>
      </Field>
      <div className="flex items-end">
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
      </div>
    </form>
  );
}

/** Bank transfer details (admin/settings composite `bankDetails`).
 *  Super-admin writes via PATCH /admin/settings/; blank values mean
 *  "not published" — the public site then hides the bank section
 *  instead of showing placeholders. */
export function BankDetailsForm({
  initial,
}: {
  initial: {
    bankName: Record<'bn' | 'en', string>;
    accountName: Record<'bn' | 'en', string>;
    accountNo: string;
    branch: Record<'bn' | 'en', string>;
  };
}) {
  const t = useTranslations('admin');
  const { submit, busy } = useAdminFormAction();
  return (
    <form
      className="mt-5 grid gap-3 border-t border-[var(--adm-line)] pt-4 sm:grid-cols-2"
      onSubmit={async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const get = (k: string) => String(new FormData(e.currentTarget).get(k) ?? '').trim();
        await submit(
          '/api/v1/admin/settings/',
          {
            bankDetails: {
              bankName: { bn: get('bank_bn'), en: get('bank_en') },
              accountName: { bn: get('acctname_bn'), en: get('acctname_en') },
              accountNo: get('acctno'),
              branch: { bn: get('branch_bn'), en: get('branch_en') },
              verify: false,
            },
          },
          'PATCH',
        );
      }}
    >
      <Field label={`${t('settings.bankName')} (বাংলা)`}>
        <input name="bank_bn" className="inp" defaultValue={initial.bankName.bn} />
      </Field>
      <Field label={`${t('settings.bankName')} (English)`}>
        <input name="bank_en" className="inp" dir="ltr" defaultValue={initial.bankName.en} />
      </Field>
      <Field label={`${t('settings.accountName')} (বাংলা)`}>
        <input name="acctname_bn" className="inp" defaultValue={initial.accountName.bn} />
      </Field>
      <Field label={`${t('settings.accountName')} (English)`}>
        <input name="acctname_en" className="inp" dir="ltr" defaultValue={initial.accountName.en} />
      </Field>
      <Field label={t('settings.accountNo')}>
        <input name="acctno" className="inp" dir="ltr" defaultValue={initial.accountNo} />
      </Field>
      <Field label={`${t('settings.branch')} (বাংলা)`}>
        <input name="branch_bn" className="inp" defaultValue={initial.branch.bn} />
      </Field>
      <Field label={`${t('settings.branch')} (English)`}>
        <input name="branch_en" className="inp" dir="ltr" defaultValue={initial.branch.en} />
      </Field>
      <div className="flex items-end">
        <button type="submit" className="btn-gold !px-4 !py-2 !text-[13px]" disabled={busy}>
          {t('actions.save')}
        </button>
      </div>
    </form>
  );
}

export function PublishTotalsForm({ initial }: { initial: boolean }) {  const t = useTranslations('admin');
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
                desc_bn: get('desc_bn'),
                desc_en: get('desc_en') || get('desc_bn'),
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
      <BnEnFields
        bnLabel={`${t('mahfilAdmin.colDesc')} (বাংলা)`}
        enLabel={`${t('mahfilAdmin.colDesc')} (English)`}
        prefix="desc"
        multiline
        required={false}
      />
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

/* ------------- Mahfil section copy (mahfil_section setting) ------------- */

/** Section copy for the public mahfil calendar: heading, chip and
 *  button labels shown on the home page and /mahfil. Collapsible;
 *  saves the whole document with an immediate editor PATCH. */
export function MahfilSectionCopyForm({ initial }: { initial: MahfilSectionContent }) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copy, setCopy] = useState<MahfilSectionContent>(() => initial);
  const dirty = JSON.stringify(copy) !== JSON.stringify(initial);

  const fields: Array<[keyof MahfilSectionContent, string]> = [
    ['heading', t('mahfilAdmin.copyHeading')],
    ['nextChip', t('mahfilAdmin.copyNextChip')],
    ['passButton', t('mahfilAdmin.copyPassButton')],
    ['bookButton', t('mahfilAdmin.copyBookButton')],
    ['cardPassButton', t('mahfilAdmin.copyCardPassButton')],
    ['cardBookButton', t('mahfilAdmin.copyCardBookButton')],
  ];

  async function save() {
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      return;
    }
    setBusy(true);
    try {
      await apiJson('/api/v1/content/mahfil-section/', {
        method: 'PATCH',
        body: JSON.stringify(copy),
      });
      fdsToast(t('actions.saved'), 'ok');
      router.refresh();
    } catch {
      fdsToast(t('actions.requestFailed'), 'err');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn-line !px-4 !py-2 !text-[13px]"
        onClick={() => setOpen(true)}
      >
        ✎ {t('mahfilAdmin.copyTitle')}
      </button>
    );
  }

  return (
    <div className="mb-4 space-y-3 rounded-xl border border-[var(--adm-line)] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="muted text-[12.5px]">{t('mahfilAdmin.copyNote')}</p>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-line !px-4 !py-2 !text-[13px]"
            onClick={() => {
              setCopy(initial);
              setOpen(false);
            }}
          >
            {t('actions.cancel')}
          </button>
          <button
            type="button"
            className="btn-gold !px-4 !py-2 !text-[13px]"
            disabled={!dirty || busy}
            onClick={() => void save()}
          >
            {t('actions.save')}
          </button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map(([key, label]) => (
          <div key={key}>
            <label className="lbl">{label}</label>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              <input
                className="inp"
                aria-label={`${label} (বাংলা)`}
                value={copy[key].bn}
                onChange={(e) =>
                  setCopy((c) => ({ ...c, [key]: { ...c[key], bn: e.target.value } }))
                }
              />
              <input
                className="inp"
                dir="ltr"
                aria-label={`${label} (English)`}
                value={copy[key].en}
                onChange={(e) =>
                  setCopy((c) => ({ ...c, [key]: { ...c[key], en: e.target.value } }))
                }
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------- Donate section copy (donate_section setting) ------------- */

/** Section copy for the public donate form: heading, fund cards and
 *  payment chips. Collapsible; saves the whole document with an
 *  immediate editor PATCH. Fund-card progress (raised figures) is
 *  never edited here — it comes from published accounts totals. */
export function DonateSectionCopyForm({ initial }: { initial: DonateSectionContent }) {
  const t = useTranslations('admin');
  const tDon = useTranslations('donations.purposes');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [heading, setHeading] = useState<Record<'bn' | 'en', string>>(
    () => initial.heading,
  );
  const [funds, setFunds] = useState<DonateFundCard[]>(() => initial.funds);
  // `methods` is deliberately not editable: payment always runs through
  // the single shurjoPay gateway (bKash/Nagad/Rocket/card are chosen
  // inside its checkout). Legacy docs keep their stored list but it is
  // ignored by the public form.
  const doc = { heading, funds, methods: [] };
  const dirty = JSON.stringify(doc) !== JSON.stringify(initial);

  const purposeOptions = DONATION_PURPOSE_IDS.map((p) => ({
    value: p,
    label: tDon(p),
  }));
  const artOptions = (['heart', 'book', 'med', 'users'] as const).map((a) => ({
    value: a,
    label: t(`donations.art_${a}` as 'donations.art_heart'),
  }));

  async function save() {
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      return;
    }
    setBusy(true);
    try {
      await apiJson('/api/v1/content/donate-section/', {
        method: 'PATCH',
        body: JSON.stringify(doc),
      });
      fdsToast(t('actions.saved'), 'ok');
      router.refresh();
    } catch {
      fdsToast(t('actions.requestFailed'), 'err');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn-line !px-4 !py-2 !text-[13px]"
        onClick={() => setOpen(true)}
      >
        ✎ {t('donations.copyTitle')}
      </button>
    );
  }

  return (
    <div className="mb-6 space-y-4 rounded-xl border border-[var(--adm-line)] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="muted text-[12.5px]">{t('donations.copyNote')}</p>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-line !px-4 !py-2 !text-[13px]"
            onClick={() => {
              setHeading(initial.heading);
              setFunds(initial.funds);
              setOpen(false);
            }}
          >
            {t('actions.cancel')}
          </button>
          <button
            type="button"
            className="btn-gold !px-4 !py-2 !text-[13px]"
            disabled={!dirty || busy}
            onClick={() => void save()}
          >
            {t('actions.save')}
          </button>
        </div>
      </div>

      <div>
        <label className="lbl">{t('donations.copyHeading')}</label>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          <input
            className="inp"
            aria-label={`${t('donations.copyHeading')} (বাংলা)`}
            value={heading.bn}
            onChange={(e) => setHeading((h) => ({ ...h, bn: e.target.value }))}
          />
          <input
            className="inp"
            dir="ltr"
            aria-label={`${t('donations.copyHeading')} (English)`}
            value={heading.en}
            onChange={(e) => setHeading((h) => ({ ...h, en: e.target.value }))}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="lbl">{t('donations.copyFunds')}</label>
        {funds.map((f, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-2.5">
            <div className="grid gap-2 sm:grid-cols-[1fr_130px_120px_110px_auto]">
              <AppSelect
                ariaLabel={t('donations.copyFundPurpose')}
                value={f.purpose}
                options={purposeOptions}
                onChange={(v) =>
                  setFunds((list) =>
                    list.map((x, j) =>
                      j === i ? { ...x, purpose: v as DonateFundCard['purpose'] } : x,
                    ),
                  )
                }
              />
              <input
                className="inp"
                dir="ltr"
                aria-label={t('donations.copyFundCode')}
                placeholder={t('donations.copyFundCode')}
                value={f.fundCode}
                onChange={(e) =>
                  setFunds((list) => list.map((x, j) => (j === i ? { ...x, fundCode: e.target.value } : x)))
                }
              />
              <AppSelect
                ariaLabel={t('donations.copyArt')}
                value={f.art}
                options={artOptions}
                onChange={(v) =>
                  setFunds((list) =>
                    list.map((x, j) =>
                      j === i ? { ...x, art: v as DonateFundCard['art'] } : x,
                    ),
                  )
                }
              />
              <input
                className="inp"
                type="number"
                dir="ltr"
                aria-label={t('donations.copyGoal')}
                placeholder={t('donations.copyGoal')}
                value={f.goal}
                onChange={(e) =>
                  setFunds((list) =>
                    list.map((x, j) => (j === i ? { ...x, goal: Number(e.target.value) } : x)),
                  )
                }
              />
              <button
                type="button"
                className="icon-btn grid place-items-center"
                aria-label={t('actions.delete')}
                onClick={() => setFunds((list) => list.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                className="inp"
                aria-label={`${t('donations.copyFundName')} (বাংলা)`}
                placeholder={t('donations.copyFundName')}
                value={f.name.bn}
                onChange={(e) =>
                  setFunds((list) =>
                    list.map((x, j) => (j === i ? { ...x, name: { ...x.name, bn: e.target.value } } : x)),
                  )
                }
              />
              <input
                className="inp"
                dir="ltr"
                aria-label={`${t('donations.copyFundName')} (English)`}
                placeholder={t('donations.copyFundName')}
                value={f.name.en}
                onChange={(e) =>
                  setFunds((list) =>
                    list.map((x, j) => (j === i ? { ...x, name: { ...x.name, en: e.target.value } } : x)),
                  )
                }
              />
              <input
                className="inp"
                aria-label={`${t('donations.copyFundDesc')} (বাংলা)`}
                placeholder={t('donations.copyFundDesc')}
                value={f.desc.bn}
                onChange={(e) =>
                  setFunds((list) =>
                    list.map((x, j) => (j === i ? { ...x, desc: { ...x.desc, bn: e.target.value } } : x)),
                  )
                }
              />
              <input
                className="inp"
                dir="ltr"
                aria-label={`${t('donations.copyFundDesc')} (English)`}
                placeholder={t('donations.copyFundDesc')}
                value={f.desc.en}
                onChange={(e) =>
                  setFunds((list) =>
                    list.map((x, j) => (j === i ? { ...x, desc: { ...x.desc, en: e.target.value } } : x)),
                  )
                }
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn-soft !px-3 !py-1.5 !text-[12.5px]"
          onClick={() =>
            setFunds((list) => [
              ...list,
              {
                purpose: 'general',
                fundCode: '',
                name: { bn: '', en: '' },
                desc: { bn: '', en: '' },
                goal: 0,
                art: 'heart',
              },
            ])
          }
        >
          + {t('donations.addFund')}
        </button>
      </div>

      <div className="glass-soft rounded-lg p-3 text-[12px]" style={{ color: 'var(--adm-mute)' }}>
        {t('donations.singleGatewayNote')}
      </div>
    </div>
  );
}

/* --------- Membership section copy (membership_section setting) --------- */

/** Controlled বাংলা/English pair editor used by the section-copy forms. */
function DocPair({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
}: {
  label?: string;
  value: Record<'bn' | 'en', string>;
  onChange: (v: Record<'bn' | 'en', string>) => void;
  multiline?: boolean;
  rows?: number;
}) {
  const set = (lang: 'bn' | 'en', v: string) => onChange({ ...value, [lang]: v });
  return (
    <div>
      {label ? <label className="lbl">{label}</label> : null}
      <div className={label ? 'mt-1 grid gap-2 sm:grid-cols-2' : 'grid gap-2 sm:grid-cols-2'}>
        {multiline ? (
          <textarea
            className="inp"
            rows={rows}
            aria-label={`${label ?? ''} (বাংলা)`.trim()}
            value={value.bn}
            onChange={(e) => set('bn', e.target.value)}
          />
        ) : (
          <input
            className="inp"
            aria-label={`${label ?? ''} (বাংলা)`.trim()}
            value={value.bn}
            onChange={(e) => set('bn', e.target.value)}
          />
        )}
        {multiline ? (
          <textarea
            className="inp"
            rows={rows}
            dir="ltr"
            aria-label={`${label ?? ''} (English)`.trim()}
            value={value.en}
            onChange={(e) => set('en', e.target.value)}
          />
        ) : (
          <input
            className="inp"
            dir="ltr"
            aria-label={`${label ?? ''} (English)`.trim()}
            value={value.en}
            onChange={(e) => set('en', e.target.value)}
          />
        )}
      </div>
    </div>
  );
}

/** Repeatable bilingual rows (duties, chips, itinerary steps…). */
function DocList({
  label,
  addLabel,
  items,
  setItems,
  multiline = false,
}: {
  label: string;
  addLabel: string;
  items: Array<Record<'bn' | 'en', string>>;
  setItems: (items: Array<Record<'bn' | 'en', string>>) => void;
  multiline?: boolean;
}) {
  const t = useTranslations('admin');
  return (
    <div>
      <label className="lbl">{label}</label>
      <div className="mt-1 space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <DocPair
                value={item}
                multiline={multiline}
                onChange={(v) => setItems(items.map((x, j) => (j === i ? v : x)))}
              />
            </div>
            <button
              type="button"
              className="icon-btn mt-0.5 grid h-8 w-8 flex-none place-items-center"
              aria-label={t('content.removeItem')}
              onClick={() => setItems(items.filter((_, j) => j !== i))}
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn-soft mt-2 !px-3 !py-1.5 !text-[12.5px]"
        onClick={() => setItems([...items, { bn: '', en: '' }])}
      >
        + {addLabel}
      </button>
    </div>
  );
}

/** Section copy for the public membership column: heading, intro,
 *  duties, mashayekh quotes, chips and the free-membership note.
 *  Collapsible; saves the whole document with an immediate editor
 *  PATCH. */
export function MembershipSectionCopyForm({ initial }: { initial: MembershipSectionContent }) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [heading, setHeading] = useState(initial.heading);
  const [intro, setIntro] = useState(initial.intro);
  const [duties, setDuties] = useState(initial.duties);
  const [quotes, setQuotes] = useState(initial.quotes);
  const [chips, setChips] = useState(initial.chips);
  const [freeNote, setFreeNote] = useState(initial.freeNote);
  const doc = { heading, intro, duties, quotes, chips, freeNote };
  const dirty = JSON.stringify(doc) !== JSON.stringify(initial);

  async function save() {
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      return;
    }
    setBusy(true);
    try {
      await apiJson('/api/v1/content/membership-section/', {
        method: 'PATCH',
        body: JSON.stringify(doc),
      });
      fdsToast(t('actions.saved'), 'ok');
      router.refresh();
    } catch {
      fdsToast(t('actions.requestFailed'), 'err');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn-line !px-4 !py-2 !text-[13px]"
        onClick={() => setOpen(true)}
      >
        ✎ {t('members.copyTitle')}
      </button>
    );
  }

  return (
    <div className="mb-6 space-y-4 rounded-xl border border-[var(--adm-line)] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="muted text-[12.5px]">{t('members.copyNote')}</p>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-line !px-4 !py-2 !text-[13px]"
            onClick={() => {
              setHeading(initial.heading);
              setIntro(initial.intro);
              setDuties(initial.duties);
              setQuotes(initial.quotes);
              setChips(initial.chips);
              setFreeNote(initial.freeNote);
              setOpen(false);
            }}
          >
            {t('actions.cancel')}
          </button>
          <button
            type="button"
            className="btn-gold !px-4 !py-2 !text-[13px]"
            disabled={!dirty || busy}
            onClick={() => void save()}
          >
            {t('actions.save')}
          </button>
        </div>
      </div>

      <DocPair label={t('content.headingLabel')} value={heading} onChange={setHeading} />
      <DocPair label={t('members.copyIntro')} value={intro} onChange={setIntro} multiline />
      <DocList
        label={t('members.copyDuties')}
        addLabel={t('members.addDuty')}
        items={duties}
        setItems={setDuties}
      />
      <div className="space-y-2">
        <label className="lbl">{t('members.copyQuotes')}</label>
        {quotes.map((q, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-2.5">
            <div className="flex items-center justify-between">
              <span className="muted text-[11px] font-bold tabular-nums">#{i + 1}</span>
              <button
                type="button"
                className="icon-btn grid h-8 w-8 place-items-center"
                aria-label={t('content.removeItem')}
                onClick={() => setQuotes(quotes.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </div>
            <DocPair
              label={t('members.copyQuoteText')}
              value={q.text}
              multiline
              rows={2}
              onChange={(v) => setQuotes(quotes.map((x, j) => (j === i ? { ...x, text: v } : x)))}
            />
            <DocPair
              label={t('members.copyQuoteAuthor')}
              value={q.author}
              onChange={(v) => setQuotes(quotes.map((x, j) => (j === i ? { ...x, author: v } : x)))}
            />
          </div>
        ))}
        <button
          type="button"
          className="btn-soft !px-3 !py-1.5 !text-[12.5px]"
          onClick={() => setQuotes([...quotes, { text: { bn: '', en: '' }, author: { bn: '', en: '' } }])}
        >
          + {t('members.addQuote')}
        </button>
      </div>
      <DocList
        label={t('members.copyChips')}
        addLabel={t('members.addChip')}
        items={chips}
        setItems={setChips}
      />
      <DocPair label={t('members.copyFreeNote')} value={freeNote} onChange={setFreeNote} multiline rows={2} />
    </div>
  );
}

/* ---------------- Safar itinerary (SafarTrip.itinerary) ---------------- */

/** Per-trip itinerary editor: day label + stop description rows with
 *  an immediate editor PATCH (slug detail route). */
export function SafarItineraryForm({
  slug,
  initial,
}: {
  slug: string;
  initial: Array<{ d: Record<'bn' | 'en', string>; t: Record<'bn' | 'en', string> }>;
}) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [steps, setSteps] = useState(initial);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(steps) !== JSON.stringify(initial);

  async function save() {
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      return;
    }
    setBusy(true);
    try {
      await apiJson(`/api/v1/safar/trips/${encodeURIComponent(slug)}/`, {
        method: 'PATCH',
        body: JSON.stringify({ itinerary: steps }),
      });
      fdsToast(t('actions.saved'), 'ok');
      router.refresh();
    } catch {
      fdsToast(t('actions.requestFailed'), 'err');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 space-y-3 rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="lbl !mb-0">{t('safar.itineraryTitle')}</label>
        <button
          type="button"
          className="btn-gold !px-3 !py-1.5 !text-[12.5px]"
          disabled={!dirty || busy}
          onClick={() => void save()}
        >
          {t('actions.save')}
        </button>
      </div>
      <div className="space-y-2">
        {steps.map((step, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-[var(--adm-line)] bg-white p-2.5">
            <div className="flex items-center justify-between">
              <span className="muted text-[11px] font-bold tabular-nums">#{i + 1}</span>
              <button
                type="button"
                className="icon-btn grid h-8 w-8 place-items-center"
                aria-label={t('content.removeItem')}
                onClick={() => setSteps(steps.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </div>
            <DocPair
              label={t('safar.itineraryDay')}
              value={step.d}
              onChange={(v) => setSteps(steps.map((x, j) => (j === i ? { ...x, d: v } : x)))}
            />
            <DocPair
              label={t('safar.itineraryText')}
              value={step.t}
              multiline
              rows={2}
              onChange={(v) => setSteps(steps.map((x, j) => (j === i ? { ...x, t: v } : x)))}
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn-soft !px-3 !py-1.5 !text-[12.5px]"
        onClick={() =>
          setSteps([...steps, { d: { bn: '', en: '' }, t: { bn: '', en: '' } }])
        }
      >
        + {t('safar.addItinerary')}
      </button>
    </div>
  );
}

/* ------------- Gallery media copy (gallery_media setting) ------------- */

/** Section copy for the gallery Books & Audio tabs: tab labels, book
 *  cards with reading excerpts, and audio tracks (real recording via
 *  the audio media picker; synth preset as the no-recording fallback).
 *  Collapsible; saves the whole document with an immediate editor
 *  PATCH. */
export function GalleryMediaCopyForm({ initial }: { initial: GalleryMediaContent }) {
  const t = useTranslations('admin');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [booksTab, setBooksTab] = useState(initial.booksTab);
  const [audioTab, setAudioTab] = useState(initial.audioTab);
  const [books, setBooks] = useState<GalleryBook[]>(() => initial.books);
  const [tracks, setTracks] = useState<GalleryAudioTrack[]>(() => initial.tracks);
  const [pickTrack, setPickTrack] = useState<number | null>(null);
  const doc = { booksTab, audioTab, books, tracks };
  const dirty = JSON.stringify(doc) !== JSON.stringify(initial);

  const synthOptions: Array<{ value: GallerySynthKey; label: string }> = [
    { value: 'muraqaba', label: t('galleryAdmin.synthMuraqaba') },
    { value: 'khwajegan', label: t('galleryAdmin.synthKhwajegan') },
    { value: 'noor', label: t('galleryAdmin.synthNoor') },
  ];

  async function save() {
    if (!API_ENABLED) {
      fdsToast(t('actions.demoSubmitNote'), 'info');
      return;
    }
    setBusy(true);
    try {
      await apiJson('/api/v1/content/gallery-media/', {
        method: 'PATCH',
        body: JSON.stringify(doc),
      });
      fdsToast(t('actions.saved'), 'ok');
      router.refresh();
    } catch {
      fdsToast(t('actions.requestFailed'), 'err');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn-line !px-4 !py-2 !text-[13px]"
        onClick={() => setOpen(true)}
      >
        ✎ {t('galleryAdmin.mediaCopyTitle')}
      </button>
    );
  }

  const setBook = (i: number, next: Partial<GalleryBook>) =>
    setBooks((list) => list.map((b, j) => (j === i ? { ...b, ...next } : b)));

  const setTrack = (i: number, next: Partial<GalleryAudioTrack>) =>
    setTracks((list) => list.map((tr, j) => (j === i ? { ...tr, ...next } : tr)));

  return (
    <div className="mb-6 space-y-4 rounded-xl border border-[var(--adm-line)] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="muted text-[12.5px]">{t('galleryAdmin.mediaCopyNote')}</p>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-line !px-4 !py-2 !text-[13px]"
            onClick={() => {
              setBooksTab(initial.booksTab);
              setAudioTab(initial.audioTab);
              setBooks(initial.books);
              setTracks(initial.tracks);
              setOpen(false);
            }}
          >
            {t('actions.cancel')}
          </button>
          <button
            type="button"
            className="btn-gold !px-4 !py-2 !text-[13px]"
            disabled={!dirty || busy}
            onClick={() => void save()}
          >
            {t('actions.save')}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <DocPair label={t('galleryAdmin.copyBooksTab')} value={booksTab} onChange={setBooksTab} />
        <DocPair label={t('galleryAdmin.copyAudioTab')} value={audioTab} onChange={setAudioTab} />
      </div>

      <div className="space-y-2">
        <label className="lbl">{t('galleryAdmin.copyBooks')}</label>
        {books.map((b, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-3">
            <div className="flex items-center justify-between">
              <span className="muted text-[11px] font-bold tabular-nums">#{i + 1}</span>
              <button
                type="button"
                className="icon-btn grid h-8 w-8 place-items-center"
                aria-label={t('content.removeItem')}
                onClick={() => setBooks((list) => list.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </div>
            <DocPair label={t('galleryAdmin.bookTitle')} value={b.title} onChange={(v) => setBook(i, { title: v })} />
            <DocPair label={t('galleryAdmin.bookAuthor')} value={b.author} onChange={(v) => setBook(i, { author: v })} />
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                className="inp"
                dir="ltr"
                aria-label={t('galleryAdmin.bookYear')}
                placeholder={t('galleryAdmin.bookYear')}
                value={b.year}
                onChange={(e) => setBook(i, { year: e.target.value })}
              />
              <input
                className="inp"
                type="number"
                dir="ltr"
                aria-label={t('galleryAdmin.bookPages')}
                placeholder={t('galleryAdmin.bookPages')}
                value={b.pages}
                onChange={(e) => setBook(i, { pages: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <label className="lbl">{t('galleryAdmin.bookExcerpts')}</label>
              {b.excerpts.map((page, pi) => (
                <div key={pi} className="space-y-2 rounded-lg border border-[var(--adm-line)] bg-white p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="muted text-[10.5px] font-bold tabular-nums">
                      {t('galleryAdmin.bookPage')} #{pi + 1}
                    </span>
                    <button
                      type="button"
                      className="icon-btn grid h-7 w-7 place-items-center"
                      aria-label={t('content.removeItem')}
                      onClick={() =>
                        setBook(i, { excerpts: b.excerpts.filter((_, q) => q !== pi) })
                      }
                    >
                      ✕
                    </button>
                  </div>
                  <textarea
                    className="inp"
                    rows={3}
                    aria-label={`${t('galleryAdmin.bookExcerpts')} (বাংলা)`}
                    placeholder={`${t('galleryAdmin.paragraphHint')} (বাংলা)`}
                    value={page.bn.join('\n')}
                    onChange={(e) =>
                      setBook(i, {
                        excerpts: b.excerpts.map((p, q) =>
                          q === pi
                            ? { ...p, bn: e.target.value.split('\n').filter((s) => s.trim()) }
                            : p,
                        ),
                      })
                    }
                  />
                  <textarea
                    className="inp"
                    rows={3}
                    dir="ltr"
                    aria-label={`${t('galleryAdmin.bookExcerpts')} (English)`}
                    placeholder={`${t('galleryAdmin.paragraphHint')} (English)`}
                    value={page.en.join('\n')}
                    onChange={(e) =>
                      setBook(i, {
                        excerpts: b.excerpts.map((p, q) =>
                          q === pi
                            ? { ...p, en: e.target.value.split('\n').filter((s) => s.trim()) }
                            : p,
                        ),
                      })
                    }
                  />
                </div>
              ))}
              <button
                type="button"
                className="btn-soft !px-3 !py-1.5 !text-[12.5px]"
                onClick={() =>
                  setBook(i, { excerpts: [...b.excerpts, { bn: [''], en: [''] }] })
                }
              >
                + {t('galleryAdmin.addPage')}
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="btn-soft !px-3 !py-1.5 !text-[12.5px]"
          onClick={() =>
            setBooks((list) => [
              ...list,
              {
                title: { bn: '', en: '' },
                author: { bn: '', en: '' },
                year: '',
                pages: 0,
                excerpts: [{ bn: [''], en: [''] }],
              },
            ])
          }
        >
          + {t('galleryAdmin.addBook')}
        </button>
      </div>

      <div className="space-y-2">
        <label className="lbl">{t('galleryAdmin.copyTracks')}</label>
        {tracks.map((tr, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-[var(--adm-line)] bg-[#fbfdfc] p-3">
            <div className="flex items-center justify-between">
              <span className="muted text-[11px] font-bold tabular-nums">#{i + 1}</span>
              <button
                type="button"
                className="icon-btn grid h-8 w-8 place-items-center"
                aria-label={t('content.removeItem')}
                onClick={() => setTracks((list) => list.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            </div>
            <DocPair label={t('galleryAdmin.trackTitle')} value={tr.title} onChange={(v) => setTrack(i, { title: v })} />
            <DocPair label={t('galleryAdmin.trackDesc')} value={tr.desc} onChange={(v) => setTrack(i, { desc: v })} />
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
              <AppSelect
                ariaLabel={t('galleryAdmin.synthFallback')}
                value={tr.synth}
                options={synthOptions}
                onChange={(v) => setTrack(i, { synth: v as GallerySynthKey })}
              />
              <button
                type="button"
                className="btn-soft !px-3 !py-1.5 !text-[12.5px]"
                onClick={() => setPickTrack(i)}
              >
                <Music size={14} /> {t('galleryAdmin.pickAudio')}
              </button>
              {tr.fileUrl ? (
                <button
                  type="button"
                  className="btn-line !px-3 !py-1.5 !text-[12.5px]"
                  onClick={() => setTrack(i, { fileUrl: undefined })}
                >
                  {t('galleryAdmin.removeAudio')}
                </button>
              ) : null}
            </div>
            {tr.fileUrl ? (
              <audio controls preload="none" src={tr.fileUrl} className="w-full" />
            ) : null}
          </div>
        ))}
        <button
          type="button"
          className="btn-soft !px-3 !py-1.5 !text-[12.5px]"
          onClick={() =>
            setTracks((list) => [
              ...list,
              { title: { bn: '', en: '' }, desc: { bn: '', en: '' }, synth: 'muraqaba' },
            ])
          }
        >
          + {t('galleryAdmin.addTrack')}
        </button>
      </div>

      {pickTrack !== null ? (
        <MediaPickerModal
          kind="audio"
          onClose={() => setPickTrack(null)}
          onSelect={({ url }) => {
            setTrack(pickTrack, { fileUrl: url });
            setPickTrack(null);
          }}
        />
      ) : null}
    </div>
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
