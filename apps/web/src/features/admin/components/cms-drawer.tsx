'use client';

/**
 * Slide-over editor drawer (CMS standard): editing happens in a focused
 * right-side panel instead of expanding the list card inline. Escape /
 * backdrop closes; `dirty` asks before discarding unsaved changes.
 * The form inside owns its sticky footer (Cancel/Save), so this shell
 * only frames it.
 */
import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

export function CmsDrawer({
  open,
  title,
  subtitle,
  dirty = false,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  dirty?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useTranslations('admin');

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') requestClose();
    }
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
    // requestClose is stable enough for this shell (fresh each render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dirty]);

  function requestClose() {
    if (dirty && !window.confirm(t('editor.discardConfirm'))) return;
    onClose();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label={t('actions.cancel')}
        className="absolute inset-0 cursor-default bg-[#17231d]/45 backdrop-blur-[2px]"
        onClick={requestClose}
      />
      <aside
        className={cn(
          'absolute inset-y-0 right-0 flex w-full max-w-[640px] flex-col bg-white shadow-[-16px_0_48px_rgba(23,35,29,0.25)]',
          'animate-[cms-drawer-in_.22s_ease-out]',
        )}
      >
        <div className="flex flex-none items-start justify-between gap-3 border-b border-[var(--adm-line)] px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-[16px] font-bold">{title}</h2>
            {subtitle ? (
              <p className="muted mt-0.5 truncate text-[12.5px]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label={t('actions.cancel')}
            onClick={requestClose}
            className="icon-btn grid h-9 w-9 flex-none place-items-center"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        {children}
      </aside>
      <style>{`@keyframes cms-drawer-in{from{transform:translateX(40px);opacity:.4}to{transform:none;opacity:1}}`}</style>
    </div>
  );
}

/** Sticky drawer footer with Cancel/Save. Render inside the <form>. */
export function DrawerFooter({
  busy,
  onCancel,
  saveLabel,
}: {
  busy: boolean;
  onCancel: () => void;
  saveLabel: string;
}) {
  const t = useTranslations('admin');
  return (
    <div className="flex flex-none items-center justify-end gap-2 border-t border-[var(--adm-line)] bg-white px-5 py-3.5">
      <button type="button" className="btn-line !px-4 !py-2 !text-[13px]" onClick={onCancel}>
        {t('actions.cancel')}
      </button>
      <button type="submit" className="btn-gold !px-5 !py-2 !text-[13px]" disabled={busy}>
        {saveLabel}
      </button>
    </div>
  );
}

/** বাংলা | English segmented switch for bilingual fields. */
export function LangTabs({
  lang,
  onChange,
}: {
  lang: 'bn' | 'en';
  onChange: (lang: 'bn' | 'en') => void;
}) {
  return (
    <div className="inline-flex rounded-lg border border-[var(--adm-line)] bg-[#f7f9f8] p-0.5" role="tablist" aria-label="Language">
      {(['bn', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          role="tab"
          aria-selected={lang === l}
          onClick={() => onChange(l)}
          className={cn(
            'rounded-md px-3.5 py-1.5 text-[12.5px] font-bold transition-colors',
            lang === l ? 'bg-[var(--adm-emerald)] text-white shadow-sm' : 'text-[#51645a] hover:text-[var(--adm-emerald)]',
          )}
        >
          {l === 'bn' ? 'বাংলা' : 'English'}
        </button>
      ))}
    </div>
  );
}
