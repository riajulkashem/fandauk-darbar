import type { Locale } from '@/i18n/routing';
import type { MembershipSectionContent } from '@/features/content/types';
import { loc } from '@/lib/template';
import { MembershipForm } from '@/features/members/components/membership-form';
import { withLocale } from '@/lib/utils';
import { Corners, SecHead } from '../primitives';
import { TplIcon } from '../tpl-icon';

/**
 * Membership registration — no pricing tiers: a CMS editorial column
 * (calling to service, words of the mashayekh, a khadim's duties,
 * free-membership note) beside the registration form itself.
 */
export function MembershipSection({
  locale,
  standalone = false,
  section,
}: {
  locale: Locale;
  standalone?: boolean;
  /** CMS membership-section document (membership_section setting). */
  section: MembershipSectionContent;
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
          title={L(section.heading)}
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
                {L(section.intro)}
              </p>
              <div className="hairline my-5" />
              <div className="flex flex-wrap gap-2">
                {section.chips.map((chip, i) => (
                  <span
                    key={i}
                    className={`chip ${['cat-rose', 'cat-gold', 'cat-emer', 'cat-sky'][i % 4]}`}
                  >
                    <TplIcon
                      name={['heart', 'book', 'med', 'homeI'][i % 4]}
                      size={12}
                    />{' '}
                    {L(chip)}
                  </span>
                ))}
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
                {section.quotes.map((q, i) => (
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
                      “{L(q.text)}”
                    </p>
                    <footer className="gold-text mt-2 text-[12px] font-bold">
                      — {L(q.author)}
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
                {section.duties.map((d, i) => (
                  <li key={i} className="flex gap-2">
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
                <span>{L(section.freeNote)}</span>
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
