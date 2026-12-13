import type { Locale } from '@/i18n/routing';

export type ToastType = 'ok' | 'warn' | 'err' | 'info';

/** Template toast() — dispatches to the ToastRoot mounted in SiteShell. */
export function fdsToast(msg: string, type: ToastType = 'ok') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('fds-toast', { detail: { msg, type } }),
  );
}

/** Template copyText(): clipboard + "কপি করা হয়েছে" toast. */
export function fdsCopyText(txt: string, locale: Locale) {
  const done = () =>
    fdsToast(
      locale === 'bn' ? 'কপি করা হয়েছে' : 'Copied to clipboard',
      'ok',
    );
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(() => {
      fallbackCopy(txt, done);
    });
  } else {
    fallbackCopy(txt, done);
  }
}

function fallbackCopy(txt: string, done: () => void) {
  const ta = document.createElement('textarea');
  ta.value = txt;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    done();
  } catch {
    // value stays selectable; nothing else to do
  }
  ta.remove();
}
