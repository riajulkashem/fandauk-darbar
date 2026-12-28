'use client';

/**
 * Media library picker for editorial cover images, rich-text inline
 * images and audio recordings. API mode reads/uploads via
 * /content/media-assets/ (editor token handled by lib/api); mock mode
 * falls back to a pasted URL so demo editors still preview a cover.
 */
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ImagePlus, Music, Upload, X } from 'lucide-react';
import { API_ENABLED, apiFetch, asList } from '@/lib/api';
import { cn } from '@/lib/utils';

export interface MediaAssetRow {
  id: number;
  title: string;
  fileUrl: string | null;
  kind?: string | null;
  alt: { bn: string; en: string };
  guardianConsent: boolean;
  width?: number | null;
  height?: number | null;
}

interface ApiAsset {
  id: number;
  title: string;
  file_url: string | null;
  kind?: string | null;
  alt_bn: string;
  alt_en: string;
  guardian_consent: boolean;
  width?: number | null;
  height?: number | null;
}

function mapAsset(a: ApiAsset): MediaAssetRow {
  return {
    id: a.id,
    title: a.title,
    fileUrl: a.file_url,
    kind: a.kind,
    alt: { bn: a.alt_bn ?? '', en: a.alt_en ?? '' },
    guardianConsent: a.guardian_consent,
    width: a.width,
    height: a.height,
  };
}

export function MediaPickerModal({
  kind = 'image',
  onClose,
  onSelect,
}: {
  /** Asset kind to browse/upload ('image' | 'audio'). */
  kind?: 'image' | 'audio';
  onClose: () => void;
  onSelect: (asset: { id: number; url: string; alt: string }) => void;
}) {
  const t = useTranslations('admin');
  const [assets, setAssets] = useState<MediaAssetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [altBn, setAltBn] = useState('');
  const [altEn, setAltEn] = useState('');
  const [consent, setConsent] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch(
      `/api/v1/content/media-assets/?page_size=100&kind=${kind}`,
    )
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return (await res.json()) as unknown;
      })
      .then((data) => {
        if (!cancelled) setAssets(asList<ApiAsset>(data).map(mapAsset));
      })
      .catch(() => {
        if (!cancelled) setError(t('media.loadError'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  async function onUpload() {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('title', file.name);
      form.append('alt_bn', altBn);
      form.append('alt_en', altEn);
      form.append('guardian_consent', consent ? 'true' : 'false');
      const res = await apiFetch('/api/v1/content/media-assets/', {
        method: 'POST',
        body: form,
      });
      if (!res.ok) throw new Error(String(res.status));
      const created = mapAsset((await res.json()) as ApiAsset);
      setAssets((list) => [created, ...list]);
      if (created.fileUrl) {
        onSelect({
          id: created.id,
          url: created.fileUrl,
          alt: created.alt.en || created.alt.bn,
        });
      }
    } catch {
      setError(t('media.uploadError'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={t('media.title')}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[var(--adm-line)] px-5 py-3.5">
          <h3 className="flex items-center gap-2 text-[15px] font-bold text-[var(--adm-ink)]">
            {kind === 'audio' ? <Music size={17} /> : <ImagePlus size={17} />}{' '}
            {t(kind === 'audio' ? 'media.audioTitle' : 'media.title')}
          </h3>
          <button
            type="button"
            aria-label={t('actions.close')}
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-[var(--adm-mute)] hover:bg-[#f0f3f1]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-5 py-4">
          <div className="rounded-xl bg-[#f7f9f8] p-3.5">
            <p className="mb-2 text-[12.5px] font-semibold text-[var(--adm-ink)]">
              {t('media.uploadNew')}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                ref={fileRef}
                type="file"
                accept={
                  kind === 'audio'
                    ? 'audio/mpeg,audio/mp4,audio/ogg,audio/wav'
                    : 'image/jpeg,image/png,image/webp'
                }
                className="inp"
                aria-label={t('media.file')}
              />
              <input
                className="inp"
                value={altBn}
                onChange={(e) => setAltBn(e.target.value)}
                placeholder="Alt (বাংলা)"
              />
              <input
                className="inp"
                value={altEn}
                onChange={(e) => setAltEn(e.target.value)}
                placeholder="Alt (English)"
              />
              <label className="flex items-center gap-2 text-[12.5px] text-[var(--adm-ink)]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                {t('media.consentHint')}
              </label>
            </div>
            <button
              type="button"
              disabled={uploading}
              onClick={onUpload}
              className="btn-soft mt-2.5 !px-3 !py-1.5 text-[12.5px]"
            >
              <Upload size={14} />{' '}
              {uploading ? t('media.uploading') : t('media.upload')}
            </button>
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">
              {error}
            </p>
          ) : null}
          {loading ? (
            <p className="py-6 text-center text-[13px] text-[var(--adm-mute)]">
              {t('media.loading')}
            </p>
          ) : assets.length === 0 ? (
            <p className="py-6 text-center text-[13px] text-[var(--adm-mute)]">
              {t('media.empty')}
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {assets.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  disabled={!a.fileUrl}
                  onClick={() =>
                    a.fileUrl &&
                    onSelect({
                      id: a.id,
                      url: a.fileUrl,
                      alt: a.alt.en || a.alt.bn,
                    })
                  }
                  className="group overflow-hidden rounded-lg border border-[var(--adm-line)] text-left disabled:opacity-40"
                  title={a.title}
                >
                  {a.fileUrl && kind === 'image' ? (
                    // eslint-disable-next-line @next/next/no-img-element -- library thumbnail
                    <img
                      src={a.fileUrl}
                      alt={a.alt.en || a.alt.bn}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover group-hover:opacity-85"
                    />
                  ) : a.fileUrl ? (
                    <div className="grid aspect-[4/3] place-items-center gap-1.5 bg-[#eef2f0] px-2 text-center group-hover:bg-[#e4ece8]">
                      <Music size={20} className="text-[var(--adm-emerald)]" />
                      <span className="line-clamp-2 text-[10.5px] font-semibold text-[var(--adm-ink)]">
                        {a.title || `#${a.id}`}
                      </span>
                    </div>
                  ) : (
                    <div className="grid aspect-[4/3] place-items-center bg-[#eef2f0] text-[11px] text-[var(--adm-mute)]">
                      {a.title || `#${a.id}`}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Cover field used by Page/Article editors: preview + picker + remove. */
export function CoverField({
  label,
  mediaUrl,
  onChange,
}: {
  label: string;
  mediaUrl?: string;
  onChange: (mediaId: number | null, mediaUrl: string) => void;
}) {
  const t = useTranslations('admin');
  const [open, setOpen] = useState(false);

  if (!API_ENABLED) {
    return (
      <div>
        <label className="lbl">{label}</label>
        <input
          className="inp"
          dir="ltr"
          value={mediaUrl ?? ''}
          placeholder="https://…"
          onChange={(e) => onChange(null, e.target.value)}
        />
        {mediaUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- mock-mode pasted URL preview
          <img
            src={mediaUrl}
            alt=""
            className="mt-2 aspect-[16/9] w-full rounded-lg object-cover"
          />
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <label className="lbl">{label}</label>
      {mediaUrl ? (
        <div className="relative overflow-hidden rounded-lg border border-[var(--adm-line)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- API media asset */}
          <img
            src={mediaUrl}
            alt=""
            className="aspect-[16/9] w-full object-cover"
          />
          <button
            type="button"
            aria-label={t('media.remove')}
            onClick={() => onChange(null, '')}
            className="absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-red-600 shadow"
          >
            <X size={15} />
          </button>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'btn-soft !px-3 !py-1.5 text-[12.5px]',
          mediaUrl && 'mt-2',
        )}
      >
        <ImagePlus size={14} />{' '}
        {mediaUrl ? t('media.change') : t('media.select')}
      </button>
      {open ? (
        <MediaPickerModal
          onClose={() => setOpen(false)}
          onSelect={({ id, url }) => {
            onChange(id, url);
            setOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
