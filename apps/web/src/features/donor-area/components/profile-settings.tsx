'use client';

/**
 * Self-service profile + password settings, shared by the donor area
 * (/account/profile) and the admin panel (/admin/profile).
 * API mode: GET/PATCH /auth/me/ + POST /auth/change-password/.
 * Mock mode: account surface persists to localStorage; admin surface
 * follows the other admin mock forms (demo note toast).
 */
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Corners } from '@/components/template/primitives';
import { fdsToast } from '@/components/template/toast';
import { API_ENABLED } from '@/lib/api';
import { donorRepository } from '../repository';
import { CoverField } from '@/features/admin/components/media-picker';
import type { ProfileUpdate } from '../types';

interface Fields {
  email: string;
  nameBn: string;
  nameEn: string;
  mobile: string;
  villageBn: string;
  villageEn: string;
  addressBn: string;
  addressEn: string;
}

const EMPTY: Fields = {
  email: '',
  nameBn: '',
  nameEn: '',
  mobile: '',
  villageBn: '',
  villageEn: '',
  addressBn: '',
  addressEn: '',
};

export function ProfileSettings({
  surface,
  initialName,
  initialEmail,
}: {
  surface: 'account' | 'admin';
  initialName?: { bn: string; en: string };
  initialEmail?: string;
}) {
  const t = useTranslations('accountProfile');
  const adminT = useTranslations('admin');
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photoId, setPhotoId] = useState<number | null>(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (surface === 'admin' && !API_ENABLED) {
          if (!cancelled) {
            setFields({
              ...EMPTY,
              email: initialEmail ?? '',
              nameBn: initialName?.bn ?? '',
              nameEn: initialName?.en ?? '',
            });
            setLoaded(true);
          }
          return;
        }
        const p = await donorRepository.profile();
        if (cancelled) return;
        setFields({
          email: p.email ?? '',
          nameBn: p.name.bn,
          nameEn: p.name.en,
          mobile: p.mobile,
          villageBn: p.village?.bn ?? '',
          villageEn: p.village?.en ?? '',
          addressBn: p.address?.bn ?? '',
          addressEn: p.address?.en ?? '',
        });
        setPhotoId(p.photoId ?? null);
        setLoaded(true);
      } catch {
        if (!cancelled) {
          setLoadError(true);
          setLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [surface, initialEmail, initialName]);

  const set = (key: keyof Fields) => (e: { target: { value: string } }) =>
    setFields((f) => ({ ...f, [key]: e.target.value }));

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (surface === 'admin' && !API_ENABLED) {
      fdsToast(adminT('actions.demoSubmitNote'), 'info');
      return;
    }
    setBusy(true);
    try {
      const input: ProfileUpdate = {
        email: fields.email.trim(),
        name: { bn: fields.nameBn.trim(), en: fields.nameEn.trim() },
        mobile: fields.mobile.trim(),
        village: { bn: fields.villageBn.trim(), en: fields.villageEn.trim() },
        address: { bn: fields.addressBn.trim(), en: fields.addressEn.trim() },
        photoId,
      };
      await donorRepository.updateProfile(input);
      fdsToast(t('saved'), 'ok');
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : t('saveFailed');
      setError(msg === t('saveFailed') ? msg : `${t('saveFailed')}: ${msg}`);
    } finally {
      setBusy(false);
    }
  }

  async function onChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwError(null);
    if (newPw !== confirmPw) {
      setPwError(t('passwordMismatch'));
      return;
    }
    if (newPw.length < 8) {
      setPwError(t('passwordShort'));
      return;
    }
    if (surface === 'admin' && !API_ENABLED) {
      fdsToast(adminT('actions.demoSubmitNote'), 'info');
      return;
    }
    setPwBusy(true);
    try {
      await donorRepository.changePassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      fdsToast(t('passwordChanged'), 'ok');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setPwError(
        /current/i.test(msg) ? t('currentWrong') : msg || t('saveFailed'),
      );
    } finally {
      setPwBusy(false);
    }
  }

  const field = (
    label: string,
    key: keyof Fields,
    opts?: { type?: string; dir?: string; autoComplete?: string; required?: boolean },
  ) => (
    <div>
      <label className="lbl" htmlFor={`pf-${key}`}>
        {label}
      </label>
      <input
        id={`pf-${key}`}
        className="inp"
        type={opts?.type ?? 'text'}
        dir={opts?.dir}
        autoComplete={opts?.autoComplete}
        required={opts?.required}
        disabled={!loaded || busy}
        value={fields[key]}
        onChange={set(key)}
      />
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2" aria-busy={!loaded}>
      <form
        onSubmit={onSave}
        className="glass relative h-fit rounded-3xl p-6 print:hidden"
      >
        <Corners />
        <h2 className="mb-4 text-[15px] font-bold">{t('title')}</h2>
        {loadError ? (
          <p role="alert" className="mb-4 text-sm text-danger">
            {t('loadFailed')}
          </p>
        ) : null}
        <div className="space-y-4">
          {field(t('email'), 'email', {
            type: 'email',
            dir: 'ltr',
            autoComplete: 'email',
            required: true,
          })}
          {field(t('nameBn'), 'nameBn', { autoComplete: 'name', required: true })}
          {field(t('nameEn'), 'nameEn', { dir: 'ltr', required: true })}
          {field(t('mobile'), 'mobile', {
            type: 'tel',
            dir: 'ltr',
            autoComplete: 'tel',
            required: true,
          })}
          {field(t('villageBn'), 'villageBn')}
          {field(t('villageEn'), 'villageEn', { dir: 'ltr' })}
          {field(t('addressBn'), 'addressBn')}
          {field(t('addressEn'), 'addressEn', { dir: 'ltr' })}
          <CoverField
            label={t('photo')}
            mediaUrl={photoUrl}
            onChange={(id, url) => { setPhotoId(id); setPhotoUrl(url); }}
          />
        </div>
        {error ? (
          <p role="alert" className="mt-4 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          className="btn-gold mt-5 w-full !py-2.5 text-[13px]"
          disabled={!loaded || busy}
        >
          {t('save')}
        </button>
      </form>

      <form
        onSubmit={onChangePassword}
        className="glass relative h-fit rounded-3xl p-6 print:hidden"
      >
        <Corners />
        <h2 className="mb-4 text-[15px] font-bold">{t('passwordTitle')}</h2>
        <div className="space-y-4">
          <div>
            <label className="lbl" htmlFor="pw-current">
              {t('currentPassword')}
            </label>
            <input
              id="pw-current"
              className="inp"
              type="password"
              autoComplete="current-password"
              required
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
            />
          </div>
          <div>
            <label className="lbl" htmlFor="pw-new">
              {t('newPassword')}
            </label>
            <input
              id="pw-new"
              className="inp"
              type="password"
              autoComplete="new-password"
              required
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
            />
          </div>
          <div>
            <label className="lbl" htmlFor="pw-confirm">
              {t('confirmPassword')}
            </label>
            <input
              id="pw-confirm"
              className="inp"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
            />
          </div>
        </div>
        {pwError ? (
          <p role="alert" className="mt-4 text-sm text-danger">
            {pwError}
          </p>
        ) : null}
        <button
          type="submit"
          className="btn-gold mt-5 w-full !py-2.5 text-[13px]"
          disabled={pwBusy}
        >
          {t('changePassword')}
        </button>
      </form>
    </div>
  );
}
