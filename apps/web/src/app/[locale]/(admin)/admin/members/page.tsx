import { getTranslations } from 'next-intl/server';
import { MembershipSectionCopyForm } from '@/features/admin/components/admin-forms';
import { TableFilter } from '@/features/admin/components/table-filter';
import {
  AdminPageHeader,
  RestrictedPanel,
  SectionCard,
  StatusChip,
  TableWrap,
} from '@/features/admin/components/admin-ui';
import type { ChipTone } from '@/features/admin/components/admin-ui';
import { adminRepository, moduleBlocked, totalGivenBy } from '@/features/admin/repository';
import { getCurrentAdminRole } from '@/features/admin/session';
import type { Locale } from '@/i18n/routing';
import { formatMoney } from '@/lib/format';
import { pickLocalized } from '@/lib/utils';
import type { Person } from '@/features/admin/types';
import {
  MembershipCreateForm,
  PersonCreateForm,
} from '@/features/admin/components/admin-forms';

const KIND_TONE: Record<Person['kinds'][number], ChipTone> = {
  lifetime: 'gold',
  donor: 'ok',
  complex: 'neutral',
};

export default async function AdminMembersPage({
  params,
}: PageProps<'/[locale]/admin/members'>) {
  const locale = (await params).locale as Locale;
  const role = await getCurrentAdminRole();
  const t = await getTranslations({ locale, namespace: 'admin' });

  if (moduleBlocked(role, 'members')) {
    return (
      <section>
        <AdminPageHeader title={t('members.title')} />
        <RestrictedPanel locale={locale} />
      </section>
    );
  }

  const [persons, committees, projects, membershipSection] = await Promise.all([
    adminRepository.persons(role),
    adminRepository.committees(role),
    adminRepository.complexProjects(),
    adminRepository.membershipSection(role),
  ]);
  const projectName = (id: string) =>
    projects.find((p) => p.id === id)?.name ?? null;
  const personName = (id: string) => persons.find((p) => p.id === id)?.name ?? null;
  const showTotals = role !== 'donor_member';

  return (
    <section>
      <AdminPageHeader
        title={t('members.title')}
        summary={role === 'donor_member' ? t('dashboard.donorNote') : undefined}
      />

      {membershipSection ? <MembershipSectionCopyForm initial={membershipSection} /> : null}

      {showTotals ? (
        <SectionCard title={t('members.title')}>
          <div className="space-y-5">
            <PersonCreateForm />
            <MembershipCreateForm
              persons={persons.map((p) => ({
                pk: p.pk,
                code: p.id,
                label: pickLocalized(p.name, locale),
              }))}
              projects={projects.map((p) => ({
                pk: p.pk,
                code: p.id,
                label: pickLocalized(p.name, locale),
              }))}
            />
          </div>
        </SectionCard>
      ) : null}

      <SectionCard title={t('members.title')}>
        <TableFilter>
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('members.colPerson')}</th>
                  <th>{t('members.colMobile')}</th>
                  <th>{t('members.colVillage')}</th>
                  <th>{t('members.colMembership')}</th>
                  <th>{t('members.colProjects')}</th>
                  {showTotals ? <th>{t('members.colTotalGiven')}</th> : null}
                </tr>
              </thead>
              <tbody>
                {persons.map((p) => (
                  <tr key={p.id} data-status={p.kinds.join(' ')}>
                    <td className="font-semibold whitespace-nowrap">
                      {pickLocalized(p.name, locale)}
                    </td>
                    <td className="whitespace-nowrap tabular-nums">{p.mobile}</td>
                    <td>{pickLocalized(p.village, locale)}</td>
                    <td>
                      <span className="flex flex-wrap gap-1.5">
                        {p.kinds.map((k) => (
                          <StatusChip key={k} label={t(`members.kinds.${k}`)} tone={KIND_TONE[k]} />
                        ))}
                      </span>
                    </td>
                    <td>
                      {p.projectIds.length === 0 ? (
                        <span className="muted">—</span>
                      ) : (
                        p.projectIds
                          .map((id) => {
                            const n = projectName(id);
                            return n ? pickLocalized(n, locale) : id;
                          })
                          .join(' · ')
                      )}
                    </td>
                    {showTotals ? (
                      <td className="font-bold whitespace-nowrap tabular-nums">
                        ৳ {formatMoney(locale, p.totalGiven ?? totalGivenBy(p.id))}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </TableFilter>
      </SectionCard>

      {committees.length > 0 ? (
        <SectionCard title={t('members.committeesTitle')}>
          <TableWrap>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{t('members.colCommittee')}</th>
                  <th>{t('members.colCommitteeMember')}</th>
                  <th>{t('members.colCommitteeRole')}</th>
                </tr>
              </thead>
              <tbody>
                {committees.flatMap((c) =>
                  c.members.map((m) => {
                    const person = personName(m.personId);
                    return (
                      <tr key={`${c.id}-${m.personId}`} data-status="">
                        <td className="font-semibold">
                          {pickLocalized(c.name, locale)}
                          <span className="muted block text-[12px] font-normal">
                            {pickLocalized(c.termLabel, locale)}
                          </span>
                        </td>
                        <td>{person ? pickLocalized(person, locale) : m.personId}</td>
                        <td>{pickLocalized(m.role, locale)}</td>
                      </tr>
                    );
                  }),
                )}
              </tbody>
            </table>
          </TableWrap>
        </SectionCard>
      ) : null}
    </section>
  );
}
