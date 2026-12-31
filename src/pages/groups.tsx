import { PlusIcon, Users } from 'lucide-react';
import { useTranslation } from 'next-i18next';
import Head from 'next/head';
import { useEffect, useMemo } from 'react';
import { BalanceEntry } from '~/components/Expense/BalanceEntry';
import { CreateGroup } from '~/components/group/CreateGroup';
import MainLayout from '~/components/Layout/MainLayout';
import { Button } from '~/components/ui/button';
import { EmptyState } from '~/components/ui/empty-state';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '~/components/ui/accordion';
import { type NextPageWithUser } from '~/types';
import { api } from '~/utils/api';
import { withI18nStaticProps } from '~/utils/i18n/server';
import { useCurrencyPreferenceStore } from '~/store/currencyPreferenceStore';
import { isCurrencyCode } from '~/lib/currency';

// Helper to transform balances object to array format
function transformBalances(balances: Record<string, bigint>) {
  return Object.entries(balances)
    .filter(([, amount]) => 0n !== amount)
    .map(([currency, amount]) => ({ currency, amount }));
}

const BalancePage: NextPageWithUser = () => {
  const { t } = useTranslation();
  const groupQuery = api.group.getAllGroupsWithBalances.useQuery();
  const archivedGroupQuery = api.group.getAllGroupsWithBalances.useQuery({ getArchived: true });
  const setGroupDefaultCurrency = useCurrencyPreferenceStore((s) => s.setGroupDefaultCurrency);

  useEffect(() => {
    groupQuery.data?.forEach(({ id, defaultCurrency }) => {
      if (isCurrencyCode(defaultCurrency)) {
        setGroupDefaultCurrency(id, defaultCurrency);
      }
    });
  }, [groupQuery.data, setGroupDefaultCurrency]);

  const actions = useMemo(
    () => (
      <CreateGroup>
        <Button
          variant="secondary"
          size="sm"
          className="gap-1.5"
          aria-label={t('group_details.create_group.title')}
        >
          <PlusIcon className="size-4" />
          {t('actions.create')}
        </Button>
      </CreateGroup>
    ),
    [t],
  );

  return (
    <>
      <Head>
        <title>{t('navigation.groups')}</title>
      </Head>
      <MainLayout title={t('navigation.groups')} actions={actions} loading={groupQuery.isPending}>
        <div className="mt-2 flex flex-col gap-4 pb-6">
          {0 === groupQuery.data?.length ? (
            <EmptyState icon={Users}>
              <CreateGroup>
                <Button size="lg" className="w-full gap-2">
                  <PlusIcon className="size-5" />
                  {t('group_details.create_group.title')}
                </Button>
              </CreateGroup>
            </EmptyState>
          ) : (
            <>
              {/* Active Groups */}
              <div className="bg-card overflow-hidden rounded-2xl">
                {groupQuery.data?.map((g) => (
                  <BalanceEntry
                    key={g.id}
                    id={g.id}
                    entity={g}
                    balances={transformBalances(g.balances)}
                  />
                ))}
              </div>

              {/* Archived Groups Accordion */}
              {archivedGroupQuery.data && archivedGroupQuery.data.length > 0 && (
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="archived-groups">
                    <AccordionTrigger className="text-muted-foreground px-4 text-left text-sm">
                      {t('group_details.group_info.archived')} ({archivedGroupQuery.data.length})
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="bg-card overflow-hidden rounded-2xl">
                        {archivedGroupQuery.data.map((g) => (
                          <BalanceEntry key={g.id} id={g.id} entity={g} />
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              )}
            </>
          )}
        </div>
      </MainLayout>
    </>
  );
};

BalancePage.auth = true;

export const getStaticProps = withI18nStaticProps(['common']);

export default BalancePage;
