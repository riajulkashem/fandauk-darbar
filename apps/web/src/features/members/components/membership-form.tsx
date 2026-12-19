'use client';

/**
 * Membership registration form + ID card (template glass/corner styling).
 * Fields: photo (preview + downscaled storage), personal details,
 * parents/guardian, professional info, service category and intention.
 * Sample submit only — phase 3 posts via the members repository; the
 * member record (incl. photo) persists in localStorage meanwhile.
 */
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Locale } from '@/i18n/routing';
import { TIERS } from '@/lib/template-data';
import { loc, tFmtDate, todayISO } from '@/lib/template';
import { Corners } from '@/components/template/primitives';
import { QrSvg } from '@/components/template/art';
import { ShamsaSvg } from '@/components/template/art';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsCopyText, fdsToast } from '@/components/template/toast';
import { cn } from '@/lib/utils';
import { API_ENABLED, apiJson } from '@/lib/api';

interface Member {
  id: string;
  name: string;
  phone: string;
  district: string;
  tier: string;
  tierName: string;
  date: string;
  photo?: string;
  email?: string;
  dob?: string;
  gender?: string;
  bloodGroup?: string;
  address?: string;
  permanentAddress?: string;
  nid?: string;
  fatherName?: string;
  motherName?: string;
  guardianName?: string;
  guardianPhone?: string;
  profession?: string;
  workplace?: string;
  education?: string;
}

const MEMBER_KEY = 'fds-member';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const EDUCATION_OPTIONS: Array<{ bn: string; en: string }> = [
  { bn: 'মাধ্যমিক', en: 'Secondary (SSC)' },
  { bn: 'উচ্চ মাধ্যমিক', en: 'Higher Secondary (HSC)' },
  { bn: 'স্নাতক', en: 'Graduate' },
  { bn: 'স্নাতকোত্তর', en: 'Postgraduate' },
  { bn: 'কামিল / দাওরা', en: 'Kamil / Dawra' },
  { bn: 'অন্যান্য', en: 'Other' },
];

function loadMember(): Member | null {
  try {
    const raw = localStorage.getItem(MEMBER_KEY);
    if (!raw) return null;
    const m = JSON.parse(raw) as Member;
    return m && m.id ? m : null;
  } catch {
    return null;
  }
}

/** Downscale a picked photo to ≤256px JPEG data URL for local storage. */
function downscalePhoto(dataUrl: string, cb: (out: string) => void) {
  const img = new Image();
  img.onload = () => {
    const max = 256;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    cv.getContext('2d')?.drawImage(img, 0, 0, w, h);
    cb(cv.toDataURL('image/jpeg', 0.85));
  };
  img.onerror = () => cb(dataUrl);
  img.src = dataUrl;
}

function GroupTitle({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="mt-2 flex items-center gap-3 sm:col-span-2">
      <span className="gold-text flex items-center gap-2 text-[12px] font-bold">
        <TplIcon name={icon} size={15} />
        {text}
      </span>
      <span className="hairline flex-1" />
    </div>
  );
}

export function MembershipForm({
  locale,
  tier,
  onTierChange,
}: {
  locale: Locale;
  tier?: string;
  onTierChange?: (id: string) => void;
}) {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [member, setMember] = useState<Member | null>(null);
  const [innerTier, setInnerTier] = useState(TIERS[0].id);
  const [errorFields, setErrorFields] = useState<string[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const selectedTier = tier ?? innerTier;
  const setTier = (id: string) => {
    setInnerTier(id);
    onTierChange?.(id);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- external store sync on mount
    setMember(loadMember());
  }, []);

  function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string')
        downscalePhoto(reader.result, setPhoto);
    };
    reader.readAsDataURL(file);
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => {
      const v = String(fd.get(k) ?? '').trim();
      return v || undefined;
    };
    const name = String(fd.get('mname') ?? '').trim();
    const phone = String(fd.get('mphone') ?? '').trim();
    const district = String(fd.get('mdistrict') ?? '').trim();
    const missing = [
      ...(!name ? ['mname'] : []),
      ...(!phone ? ['mphone'] : []),
      ...(!district ? ['mdistrict'] : []),
    ];
    if (missing.length) {
      setErrorFields(missing);
      fdsToast(
        locale === 'bn'
          ? 'প্রয়োজনীয় ঘর পূরণ করুন'
          : 'Please fill the required fields',
        'warn',
      );
      return;
    }
    setErrorFields([]);
    const tierObj =
      TIERS.find((t) => t.id === String(fd.get('mtier') ?? '')) ?? TIERS[0];
    const m: Member = {
      id: `FDS-M-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      name,
      phone,
      district,
      tier: tierObj.id,
      tierName: L(tierObj.t),
      date: todayISO(),
      photo: photo ?? undefined,
      email: get('memail'),
      dob: get('mdob'),
      gender: get('mgender'),
      bloodGroup: get('mblood'),
      address: get('maddress'),
      permanentAddress: get('mpermaddress'),
      nid: get('mnid'),
      fatherName: get('mfather'),
      motherName: get('mmother'),
      guardianName: get('mguardian'),
      guardianPhone: get('mguardianphone'),
      profession: get('mprofession'),
      workplace: get('mworkplace'),
      education: get('meducation'),
    };
    if (API_ENABLED) {
      // Backend review queue: highest patron tier maps to lifetime membership.
      try {
        const created = await apiJson<{ id: number }>(
          '/api/v1/members/applications/',
          {
            method: 'POST',
            body: JSON.stringify({
              type: tierObj.id === 'waqif' ? 'lifetime' : 'complex',
              name,
              mobile: phone,
              village: district,
              note: [m.tierName, m.address, m.email].filter(Boolean).join(', '),
              consent: true,
            }),
          },
        );
        m.id = `FDS-M-${created.id}`;
      } catch {
        fdsToast(
          locale === 'bn'
            ? 'নিবন্ধন পাঠানো যায়নি — আবার চেষ্টা করুন'
            : 'Could not submit the registration — please try again',
          'err',
        );
        return;
      }
    }
    setMember(m);
    if (!API_ENABLED) {
      try {
        localStorage.setItem(MEMBER_KEY, JSON.stringify(m));
      } catch {
        // storage unavailable (e.g. photo too large) — card still shows
      }
    }
    fdsToast(
      locale === 'bn'
        ? 'সদস্যপদ নিবন্ধিত — জাযাকাল্লাহু খাইরান!'
        : 'Membership registered — Jazakallahu khairan!',
      'ok',
    );
  };

  if (member) {
    return (
      <div
        className="glass relative overflow-hidden rounded-3xl p-6"
        style={{
          background:
            'linear-gradient(140deg,var(--glass-bg),rgba(11,59,40,.55))',
        }}
      >
        <Corners />
        <div className="pointer-events-none absolute -top-8 -right-8 opacity-15">
          <ShamsaSvg size={180} />
        </div>
        <div className="flex items-center gap-3">
          {member.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- user-picked local photo preview
            <img
              src={member.photo}
              alt={member.name}
              className="h-11 w-11 flex-none rounded-xl object-cover"
              style={{ border: '1px solid var(--accent-gold)' }}
            />
          ) : (
            <span
              className="flex h-11 w-11 flex-none items-center justify-center rounded-xl"
              style={{
                background: 'var(--secondary)',
                border: '1px solid var(--accent-gold)',
                color: 'var(--accent-champagne)',
              }}
            >
              <TplIcon name="star" size={20} />
            </span>
          )}
          <div>
            <div className="text-[15px] font-bold">
              {L({
                bn: 'ফান্দাউক দরবার শরীফ',
                en: 'Fandauk Darbar Sharif',
              })}
            </div>
            <div className="muted text-[11px]">
              {L({ bn: 'সদস্যপদ কার্ড', en: 'Membership Card' })}
            </div>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="muted text-[11px] font-bold">
              {L({ bn: 'সদস্য', en: 'Member' })}
            </div>
            <div className="mt-0.5 text-[19px] font-bold">{member.name}</div>
            <div className="chip cat-gold mt-2">{member.tierName}</div>
            <div className="gold-grad font-enD mt-3 text-xl font-bold">
              {member.id}
            </div>
            <div className="muted mt-1 text-[11px]">
              {L({ bn: 'ইস্যু', en: 'Issued' })}:{' '}
              {tFmtDate(locale, member.date)} • {member.district}
              {member.profession ? ` • ${member.profession}` : ''}
            </div>
          </div>
          <span className="qr-wrap">
            <QrSvg seed={member.id} size={96} />
          </span>
        </div>
        <div className="ticket-perf mt-5 flex flex-wrap gap-2.5 pt-4">
          <button
            className="btn-line !py-2 text-[12.5px]"
            onClick={() => fdsCopyText(member.id, locale)}
          >
            <TplIcon name="copy" size={14} />{' '}
            {L({ bn: 'আইডি কপি', en: 'Copy ID' })}
          </button>
          <button
            className="btn-soft !py-2 text-[12.5px]"
            onClick={() => {
              setMember(null);
              setPhoto(null);
              try {
                localStorage.removeItem(MEMBER_KEY);
              } catch {
                // storage unavailable
              }
            }}
          >
            <TplIcon name="reset" size={14} />{' '}
            {L({ bn: 'নতুন নিবন্ধন', en: 'New registration' })}
          </button>
        </div>
      </div>
    );
  }

  const err = (name: string) =>
    cn('inp', errorFields.includes(name) && 'err');

  return (
    <form
      className="glass relative rounded-3xl p-6 sm:p-8"
      data-form="member"
      onSubmit={submit}
    >
      <Corners />
      <h3 className="flex items-center gap-2 text-[17px] font-bold">
        <TplIcon name="user" size={18} className="gold-text" />{' '}
        {L({
          bn: 'সদস্য নিবন্ধন ফর্ম',
          en: 'Membership Registration',
        })}
      </h3>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {/* Photo */}
        <div className="flex items-center gap-4 sm:col-span-2">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview only
            <img
              src={photo}
              alt=""
              className="h-16 w-16 flex-none rounded-2xl object-cover"
              style={{ border: '1px solid var(--accent-gold)' }}
            />
          ) : (
            <span
              className="flex h-16 w-16 flex-none items-center justify-center rounded-2xl"
              style={{
                background: 'var(--secondary)',
                border: '1px solid var(--glass-border)',
                color: 'var(--accent-champagne)',
              }}
            >
              <TplIcon name="user" size={26} />
            </span>
          )}
          <div>
            <span className="lbl">
              {L({
                bn: 'ছবি (ঐচ্ছিক)',
                en: 'Photo (optional)',
              })}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <label
                className="btn-soft !py-2 text-[12.5px]"
                htmlFor="member-photo-input"
              >
                <TplIcon name="user" size={14} />{' '}
                {L({
                  bn: 'ছবি নির্বাচন করুন',
                  en: 'Choose photo',
                })}
              </label>
              {photo ? (
                <button
                  type="button"
                  className="btn-line !py-2 text-[12px]"
                  onClick={() => setPhoto(null)}
                >
                  <TplIcon name="x" size={13} />{' '}
                  {L({ bn: 'সরান', en: 'Remove' })}
                </button>
              ) : null}
              <input
                id="member-photo-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onPhoto}
              />
            </div>
            <p className="muted mt-1.5 text-[11px]">
              {L({
                bn: 'JPG/PNG ছবি — কার্ডে দেখানো হবে',
                en: 'JPG/PNG photo — shown on your card',
              })}
            </p>
          </div>
        </div>

        <GroupTitle
          icon="user"
          text={L({
            bn: 'ব্যক্তিগত তথ্য',
            en: 'Personal Information',
          })}
        />
        <div>
          <label className="lbl" htmlFor="member-name">
            {L({ bn: 'পূর্ণ নাম *', en: 'Full name *' })}
          </label>
          <input id="member-name" className={err('mname')} name="mname" required />
        </div>
        <div>
          <label className="lbl" htmlFor="member-phone">
            {L({ bn: 'মোবাইল *', en: 'Mobile *' })}
          </label>
          <input
            id="member-phone"
            className={err('mphone')}
            name="mphone"
            required
            inputMode="tel"
            placeholder="01XXXXXXXXX"
          />
        </div>
        <div>
          <label className="lbl" htmlFor="member-email">
            {L({ bn: 'ইমেইল', en: 'Email' })}
          </label>
          <input id="member-email" className="inp" type="email" name="memail" />
        </div>
        <div>
          <label className="lbl" htmlFor="member-district">
            {L({ bn: 'জেলা *', en: 'District *' })}
          </label>
          <input id="member-district" className={err('mdistrict')} name="mdistrict" required />
        </div>
        <div>
          <label className="lbl" htmlFor="member-dob">
            {L({
              bn: 'জন্ম তারিখ (ঐচ্ছিক)',
              en: 'Date of birth (optional)',
            })}
          </label>
          <input id="member-dob" className="inp" type="date" name="mdob" />
        </div>
        <div>
          <label className="lbl" htmlFor="member-gender">
            {L({ bn: 'লিঙ্গ (ঐচ্ছিক)', en: 'Gender (optional)' })}
          </label>
          <select id="member-gender" className="inp" name="mgender" defaultValue="">
            <option value="">
              {L({ bn: 'নির্বাচন করুন', en: 'Select' })}
            </option>
            <option value={L({ bn: 'পুরুষ', en: 'Male' })}>
              {L({ bn: 'পুরুষ', en: 'Male' })}
            </option>
            <option value={L({ bn: 'মহিলা', en: 'Female' })}>
              {L({ bn: 'মহিলা', en: 'Female' })}
            </option>
            <option value={L({ bn: 'অন্যান্য', en: 'Other' })}>
              {L({ bn: 'অন্যান্য', en: 'Other' })}
            </option>
          </select>
        </div>
        <div>
          <label className="lbl" htmlFor="member-blood">
            {L({
              bn: 'রক্তের গ্রুপ (ঐচ্ছিক)',
              en: 'Blood group (optional)',
            })}
          </label>
          <select id="member-blood" className="inp" name="mblood" defaultValue="">
            <option value="">
              {L({ bn: 'নির্বাচন করুন', en: 'Select' })}
            </option>
            {BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="lbl" htmlFor="member-nid">
            {L({
              bn: 'জাতীয় পরিচয় নম্বর (ঐচ্ছিক)',
              en: 'National ID number (optional)',
            })}
          </label>
          <input
            id="member-nid"
            className="inp"
            name="mnid"
            inputMode="numeric"
            placeholder={L({ bn: 'ঐচ্ছিক', en: 'Optional' })}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="lbl" htmlFor="member-address">
            {L({ bn: 'বর্তমান ঠিকানা', en: 'Present address' })}
          </label>
          <input id="member-address" className="inp" name="maddress" />
        </div>
        <div className="sm:col-span-2">
          <label className="lbl" htmlFor="member-perm-address">
            {L({ bn: 'স্থায়ী ঠিকানা', en: 'Permanent address' })}
          </label>
          <input id="member-perm-address" className="inp" name="mpermaddress" />
        </div>

        <GroupTitle
          icon="users"
          text={L({
            bn: 'পিতা-মাতা ও অভিভাবক',
            en: 'Parents & Guardian',
          })}
        />
        <div>
          <label className="lbl" htmlFor="member-father">
            {L({ bn: 'পিতার নাম', en: "Father's name" })}
          </label>
          <input id="member-father" className="inp" name="mfather" />
        </div>
        <div>
          <label className="lbl" htmlFor="member-mother">
            {L({ bn: 'মাতার নাম', en: "Mother's name" })}
          </label>
          <input id="member-mother" className="inp" name="mmother" />
        </div>
        <div>
          <label className="lbl" htmlFor="member-guardian">
            {L({
              bn: 'অভিভাবকের নাম',
              en: "Guardian's name",
            })}
          </label>
          <input id="member-guardian" className="inp" name="mguardian" />
        </div>
        <div>
          <label className="lbl" htmlFor="member-guardian-phone">
            {L({
              bn: 'অভিভাবকের মোবাইল',
              en: "Guardian's mobile",
            })}
          </label>
          <input
            id="member-guardian-phone"
            className="inp"
            name="mguardianphone"
            inputMode="tel"
            placeholder="01XXXXXXXXX"
          />
        </div>

        <GroupTitle
          icon="book"
          text={L({
            bn: 'পেশাগত তথ্য',
            en: 'Professional Information',
          })}
        />
        <div>
          <label className="lbl" htmlFor="member-profession">
            {L({ bn: 'পেশা', en: 'Profession' })}
          </label>
          <input
            id="member-profession"
            className="inp"
            name="mprofession"
            placeholder={L({
              bn: 'যেমন: শিক্ষক, ব্যবসায়ী, চিকিৎসক, ইমাম',
              en: 'e.g. Teacher, businessman, doctor, imam',
            })}
          />
        </div>
        <div>
          <label className="lbl" htmlFor="member-workplace">
            {L({
              bn: 'কর্মস্থল / প্রতিষ্ঠান',
              en: 'Workplace / Institution',
            })}
          </label>
          <input
            id="member-workplace"
            className="inp"
            name="mworkplace"
            placeholder={L({
              bn: 'প্রতিষ্ঠানের নাম লিখুন',
              en: 'Institution name',
            })}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="lbl" htmlFor="member-education">
            {L({
              bn: 'শিক্ষাগত যোগ্যতা',
              en: 'Education',
            })}
          </label>
          <select id="member-education" className="inp" name="meducation" defaultValue="">
            <option value="">
              {L({ bn: 'নির্বাচন করুন', en: 'Select' })}
            </option>
            {EDUCATION_OPTIONS.map((o) => (
              <option key={o.en} value={L(o)}>
                {L(o)}
              </option>
            ))}
          </select>
        </div>

        <GroupTitle
          icon="star"
          text={L({
            bn: 'খেদমতের ক্যাটাগরি ও নিয়ত',
            en: 'Service Category & Intention',
          })}
        />
        <div className="sm:col-span-2">
          <label className="lbl" htmlFor="member-tier-select">
            {L({ bn: 'সদস্য স্তর *', en: 'Membership tier *' })}
          </label>
          <select
            className="inp"
            name="mtier"
            id="member-tier-select"
            value={selectedTier}
            onChange={(e) => setTier(e.target.value)}
          >
            {TIERS.map((t) => (
              <option key={t.id} value={t.id}>
                {L(t.t)} — {L({ bn: 'বিনামূল্যে', en: 'Free' })}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="lbl" htmlFor="member-note">
            {L({ bn: 'নিয়ত / মন্তব্য', en: 'Intention / note' })}
          </label>
          <textarea
            className="inp"
            id="member-note"
            rows={2}
            name="mnote"
            placeholder={L({
              bn: 'যেমন: এতিমদের খেদমতে অংশীদার হতে চাই',
              en: 'e.g. I wish to partner in orphan care',
            })}
          />
        </div>
      </div>
      <button className="btn-gold mt-6 w-full !py-3.5" type="submit">
        <TplIcon name="star" size={17} />{' '}
        {L({
          bn: 'নিবন্ধন করুন — সদস্য আইডি তৈরি হবে',
          en: 'Register — generate Member ID',
        })}
      </button>
    </form>
  );
}
