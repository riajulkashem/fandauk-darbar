import type { Locale } from '@/i18n/routing';
import { QUOTES } from '@/lib/template-data';
import { loc } from '@/lib/template';
import { MembershipForm } from '@/features/members/components/membership-form';
import { withLocale } from '@/lib/utils';
import { Corners, SecHead } from '../primitives';
import { TplIcon } from '../tpl-icon';

/**
 * Membership registration — no pricing tiers: a description column
 * (calling to service, words of the mashayekh, a khadim's duties,
 * free-membership note) beside the registration form itself.
 */
const DUTIES: Array<{ bn: string; en: string }> = [
  {
    bn: 'সাপ্তাহিক জিকির হালকা ও মাসিক খতমে খাজায়েগানে নিয়মিত উপস্থিতি',
    en: 'Regular presence in the weekly zikr halqa and monthly Khwajegan khatm',
  },
  {
    bn: 'এতিমখানা ও কামিল মাদরাসার শিক্ষার্থীদের খেদমতে সহায়তা',
    en: 'Assisting the orphans and Kamil madrasah students in service',
  },
  {
    bn: 'মাহফিল ও মুসাফিরখানায় মেহমানদারি ও লঙ্গর খেদমতে অংশগ্রহণ',
    en: 'Hospitality and langar service at the mahfil and musafirkhana',
  },
  {
    bn: 'হাওর মেডিকেল ক্যাম্প ও ত্রাণ কার্যক্রমে স্বেচ্ছাসেবা',
    en: 'Volunteering in haor medical camps and relief work',
  },
  {
    bn: 'মাসিক মালফুজাত ডাইজেস্ট ও বার্ষিক প্রতিবেদন গ্রহণ',
    en: 'Receiving the monthly Malfuzat digest and the annual report',
  },
];

const SPEECHES = [QUOTES[1], QUOTES[3]];

export function MembershipSection({
  locale,
  standalone = false,
}: {
  locale: Locale;
  standalone?: boolean;
}) {
  const L = (v: string | { bn: string; en: string }) => loc(v, locale);

  return (
    <section
      id="sec-membership"
      className="sec-pad"
      style={{
        background:
          'linear-gradient(180deg,transparent,rgba(212,175,55,.03),transparent)',
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SecHead
          n={10}
          locale={locale}
          fullPageHref={
            standalone ? undefined : withLocale(locale, '/membership')
          }
          title={L({
            bn: 'সদস্যপদ — খেদমতের অংশীদার',
            en: 'Membership — Partners in Seva',
          })}
          sub={L({
            bn: 'খাদেম হিসেবে নাম নিবন্ধন করুন — কোনো অর্থের প্রয়োজন নেই। আপনার সময়, শ্রম ও নিয়মিত হাজিরাই খেদমতের মূল ভিত্তি।',
            en: 'Register your name as a khadim — no payment is required. Your time, labour and regular presence are the foundation of service.',
          })}
        />

        <div className="grid items-start gap-6 lg:grid-cols-2">
          {/* Description & speeches */}
          <div className="space-y-5">
            <div className="glass relative rounded-3xl p-6 sm:p-7" data-reveal>
              <Corners />
              <h3 className="flex items-center gap-2 text-[16px] font-bold">
                <TplIcon name="hands" size={18} className="gold-text" />
                {L({
                  bn: 'খেদমতের আহ্বান',
                  en: 'The Call to Service',
                })}
              </h3>
              <p className="muted mt-3 text-[13.5px] leading-relaxed">
                {L({
                  bn: 'ফান্দাউক দরবার শরীফ দেড় শতাব্দী ধরে কুরআন-সুন্নাহর আলো, তাজকিয়ায়ে নফস ও খেদমতে খলকের মশাল জ্বালিয়ে রেখেছে। এই খেদমতের অংশীদার হতে অর্থ নয় — আপনার সময়, শ্রম ও আন্তরিক হাজিরাই যথেষ্ট। নাম নিবন্ধন করলেই আপনি খাদেম হিসেবে দৈনিক জিকির হালকা, মাসিক খতমে খাজায়েগান, বার্ষিক মাহফিল ও সমাজসেবা কার্যক্রমে শামিল হতে পারবেন।',
                  en: 'For a century and a half Fandauk Darbar Sharif has kept alight the lamp of Quran-Sunnah, tazkiya and service to creation. Partnering in this service takes no money — your time, labour and sincere presence are enough. Register your name to join the khadim fraternity in the daily zikr halqa, the monthly Khwajegan khatm, the annual mahfil and welfare service.',
                })}
              </p>
              <div className="hairline my-5" />
              <div className="flex flex-wrap gap-2">
                <span className="chip cat-rose">
                  <TplIcon name="heart" size={12} />{' '}
                  {L({ bn: 'এতিম লিল্লাহ বোর্ডিং', en: 'Orphan Lillah Boarding' })}
                </span>
                <span className="chip cat-gold">
                  <TplIcon name="book" size={12} />{' '}
                  {L({ bn: 'কামিল মাদরাসা', en: 'Kamil Madrasah' })}
                </span>
                <span className="chip cat-emer">
                  <TplIcon name="med" size={12} />{' '}
                  {L({ bn: 'হাওর ত্রাণ ও চিকিৎসা', en: 'Haor Relief & Medicine' })}
                </span>
                <span className="chip cat-sky">
                  <TplIcon name="homeI" size={12} />{' '}
                  {L({ bn: 'মুসাফিরখানা', en: 'Musafirkhana' })}
                </span>
              </div>
            </div>

            <div className="glass relative rounded-3xl p-6 sm:p-7" data-reveal>
              <Corners />
              <h3 className="flex items-center gap-2 text-[16px] font-bold">
                <TplIcon name="book" size={18} className="gold-text" />
                {L({
                  bn: 'মাশায়েখের বাণী',
                  en: 'Words of the Mashayekh',
                })}
              </h3>
              <div className="mt-4 space-y-5">
                {SPEECHES.map((q, i) => (
                  <blockquote
                    key={i}
                    className="pl-4"
                    style={{
                      borderLeft: '2px solid var(--accent-gold)',
                    }}
                  >
                    <p
                      className={`text-[15px] leading-relaxed italic ${locale === 'bn' ? 'font-bnD' : 'font-serifE'}`}
                      style={{ color: 'var(--accent-champagne)' }}
                    >
                      “{L(q)}”
                    </p>
                    <footer className="gold-text mt-2 text-[12px] font-bold">
                      — {L(q.src)}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>

            <div className="glass relative rounded-3xl p-6 sm:p-7" data-reveal>
              <Corners />
              <h3 className="flex items-center gap-2 text-[16px] font-bold">
                <TplIcon name="check" size={18} className="gold-text" />
                {L({
                  bn: 'খাদেমের দায়িত্ব',
                  en: "A Khadim's Duties",
                })}
              </h3>
              <ul className="muted mt-4 space-y-2.5 text-[13.5px]">
                {DUTIES.map((d) => (
                  <li key={d.en} className="flex gap-2">
                    <span
                      className="flex-none"
                      style={{ color: 'var(--ok)' }}
                    >
                      <TplIcon
                        name="check"
                        size={14}
                        className="mt-0.5"
                      />
                    </span>
                    {L(d)}
                  </li>
                ))}
              </ul>
              <div className="hairline my-5" />
              <p className="muted flex gap-2.5 text-[12.5px] leading-relaxed">
                <TplIcon
                  name="info"
                  size={15}
                  className="gold-text mt-0.5 flex-none"
                />
                <span>
                  {L({
                    bn: 'সদস্যপদ সম্পূর্ণ বিনামূল্যে — কোনো ফি বা মাসিক কিস্তি নেই। নিবন্ধন সম্পন্ন হলেই আপনার সদস্য আইডি কার্ড (QRসহ) তৈরি হয়ে যাবে।',
                    en: 'Membership is completely free — no fee and no monthly instalment. On registration your member ID card (with QR) is generated instantly.',
                  })}
                </span>
              </p>
            </div>
          </div>

          {/* Registration form */}
          <div id="member-area" data-reveal>
            <MembershipForm locale={locale} />
          </div>
        </div>
      </div>
    </section>
  );
}
