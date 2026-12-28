'use client';

/**
 * Dua & inquiry form — exact port of the template's contactFormHTML()
 * + ticket success panel. API mode posts to the backend and shows the
 * server ticket; mock mode keeps the template-local ticket.
 */
import { useState, type FormEvent } from 'react';
import type { Locale } from '@/i18n/routing';
import { loc } from '@/lib/template';
import { Corners, dispCls } from '@/components/template/primitives';
import { TplIcon } from '@/components/template/tpl-icon';
import { fdsCopyText, fdsToast } from '@/components/template/toast';
import { cn } from '@/lib/utils';
import { AppSelect } from '@/components/ui/app-select';
import { API_ENABLED, apiJson } from '@/lib/api';

const TOPICS: Array<{ bn: string; en: string }> = [
  { bn: 'দুআর দরখাস্ত', en: 'Dua request' },
  { bn: 'জিয়ারত ও আবাসন', en: 'Ziyarat & lodging' },
  { bn: 'মাদরাসা ভর্তি', en: 'Madrasah admission' },
  { bn: 'হিফজ ভর্তি', en: 'Hifz admission' },
  { bn: 'স্বেচ্ছাসেবক', en: 'Volunteering' },
  { bn: 'অন্যান্য', en: 'Other' },
];

export function ContactForm({ locale }: { locale: Locale }) {
  const L = (v: { bn: string; en: string }) => loc(v, locale);
  const [ticket, setTicket] = useState<string | null>(null);
  const [errorFields, setErrorFields] = useState<string[]>([]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const missing = [
      ...(!String(fd.get('cname') ?? '').trim() ? ['cname'] : []),
      ...(!String(fd.get('cphone') ?? '').trim() ? ['cphone'] : []),
      ...(!String(fd.get('cmsg') ?? '').trim() ? ['cmsg'] : []),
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
    if (API_ENABLED) {
      try {
        const created = await apiJson<{ id: number }>(
          '/api/v1/content/contact-messages/',
          {
            method: 'POST',
            body: JSON.stringify({
              name: String(fd.get('cname') ?? ''),
              mobile: String(fd.get('cphone') ?? ''),
              email: String(fd.get('cemail') ?? ''),
              subject: String(fd.get('ctopic') ?? ''),
              message: `[${String(fd.get('ctopic') ?? '')}] ${String(fd.get('cmsg') ?? '')}`,
            }),
          },
        );
        setTicket(`FDS-T-${created.id}`);
      } catch {
        fdsToast(
          locale === 'bn'
            ? 'বার্তা পাঠানো যায়নি — আবার চেষ্টা করুন'
            : 'Could not send the message — please try again',
          'err',
        );
        return;
      }
    } else {
      setTicket(
        `FDS-T-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      );
    }
    fdsToast(
      locale === 'bn' ? 'টিকিট তৈরি হয়েছে' : 'Ticket created',
      'ok',
    );
  };

  if (ticket) {
    return (
      <div className="glass relative h-fit rounded-3xl p-8 text-center lg:sticky lg:top-24">
        <Corners />
        <div
          className="inline-flex h-16 w-16 items-center justify-center rounded-full"
          style={{
            background:
              'linear-gradient(135deg,var(--accent-champagne),var(--accent-gold))',
            color: 'var(--gold-ink)',
          }}
        >
          <TplIcon name="send" size={28} />
        </div>
        <h3 className={`${dispCls(locale)} mt-4 text-xl font-bold`}>
          {L({ bn: 'বার্তা পৌঁছে গেছে!', en: 'Message Delivered!' })}
        </h3>
        <p className="muted mt-2 text-[13px]">
          {L({
            bn: 'আপনার দুআ/অনুসন্ধান খেদমত অফিসে পৌঁছেছে। খেদমত কমিটি পর্যালোচনা করে যোগাযোগ করবে ইনশাআল্লাহ।',
            en: 'Your dua/inquiry reached the seva office. The committee will review it and get in touch, inshaAllah.',
          })}
        </p>
        <div className="gold-grad font-enD mt-4 text-2xl font-bold">
          {ticket}
        </div>
        <div className="muted mt-1 text-[11px]">
          {L({
            bn: 'টিকিট আইডি — সংরক্ষণ করুন',
            en: 'Ticket ID — keep it safe',
          })}
        </div>
        <div className="mt-5 flex justify-center gap-2.5">
          <button
            className="btn-line !py-2.5 text-[13px]"
            onClick={() => fdsCopyText(ticket, locale)}
          >
            <TplIcon name="copy" size={14} />{' '}
            {L({ bn: 'কপি', en: 'Copy' })}
          </button>
          <button
            className="btn-soft !py-2.5 text-[13px]"
            onClick={() => setTicket(null)}
          >
            <TplIcon name="reset" size={14} />{' '}
            {L({ bn: 'নতুন বার্তা', en: 'New message' })}
          </button>
        </div>
      </div>
    );
  }

  const err = (name: string) =>
    cn('inp', errorFields.includes(name) && 'err');

  return (
    <form
      className="glass relative h-fit rounded-3xl p-6 lg:sticky lg:top-24"
      data-form="contact"
      onSubmit={submit}
    >
      <Corners />
      <h3 className="flex items-center gap-2 text-[16px] font-bold">
        <TplIcon name="send" size={17} className="gold-text" />{' '}
        {L({
          bn: 'দুআ ও অনুসন্ধান ফর্ম',
          en: 'Dua & Inquiry Form',
        })}
      </h3>
      <p className="muted mt-1.5 text-[12px]">
        {L({
          bn: 'দুআর দরখাস্ত, জিয়ারত, ভর্তি বা খেদমত সংক্রান্ত যেকোনো প্রশ্ন পাঠান — খেদমত কমিটি যোগাযোগ করবে ইনশাআল্লাহ।',
          en: 'Dua requests, ziyarat, admissions or seva questions — send them here and the committee will get in touch, inshaAllah.',
        })}
      </p>
      <div className="mt-5 space-y-4">
        <div>
          <label className="lbl" htmlFor="contact-name">
            {L({ bn: 'নাম *', en: 'Name *' })}
          </label>
          <input id="contact-name" className={err('cname')} name="cname" required />
        </div>
        <div>
          <label className="lbl" htmlFor="contact-email">
            {L({ bn: 'ইমেইল (ঐচ্ছিক — উত্তরের জন্য)', en: 'Email (optional, for reply)' })}
          </label>
          <input id="contact-email" className="inp" name="cemail" type="email" dir="ltr" autoComplete="email" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="lbl" htmlFor="contact-phone">
              {L({ bn: 'মোবাইল *', en: 'Mobile *' })}
            </label>
            <input
              id="contact-phone"
              className={err('cphone')}
              name="cphone"
              required
              inputMode="tel"
            />
          </div>
          <div>
            <label className="lbl" htmlFor="contact-topic">
              {L({ bn: 'বিষয় *', en: 'Subject *' })}
            </label>
            <AppSelect
              id="contact-topic"
              name="ctopic"
              options={TOPICS.map((t) => ({ value: L(t), label: L(t) }))}
            />
          </div>
        </div>
        <div>
          <label className="lbl" htmlFor="contact-message">
            {L({ bn: 'বার্তা *', en: 'Message *' })}
          </label>
          <textarea
            id="contact-message"
            className={err('cmsg')}
            rows={4}
            name="cmsg"
            required
            placeholder={L({
              bn: 'আপনার দুআ বা প্রশ্ন লিখুন…',
              en: 'Write your dua or question…',
            })}
          />
        </div>
      </div>
      <button className="btn-gold mt-5 w-full !py-3.5" type="submit">
        <TplIcon name="send" size={16} />{' '}
        {L({
          bn: 'পাঠান — টিকিট আইডি তৈরি হবে',
          en: 'Send — generate Ticket ID',
        })}
      </button>
    </form>
  );
}
