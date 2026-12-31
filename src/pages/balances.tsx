import { ArrowUpOnSquareIcon } from '@heroicons/react/24/outline';
import { Download, PlusIcon, Users } from 'lucide-react';
import Head from 'next/head';
import Link from 'next/link';
import { useCallback, useEffect, useMemo } from 'react';
import { DownloadAppDrawer } from '~/components/Account/DownloadAppDrawer';
import { BalanceEntry } from '~/components/Expense/BalanceEntry';
import MainLayout from '~/components/Layout/MainLayout';
import { NotificationModal } from '~/components/NotificationModal';
import { Button } from '~/components/ui/button';
import { EmptyState } from '~/components/ui/empty-state';
import { ConvertibleBalance } from '~/components/Expense/ConvertibleBalance';
import { useIsPwa } from '~/hooks/useIsPwa';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { type NextPageWithUser } from '~/types';
import { api } from '~/utils/api';
import { withI18nStaticProps } from '~/utils/i18n/server';
import { isCurrencyCode } from '~/lib/currency';
import { useCurrencyPreferenceStore } from '~/store/currencyPreferenceStore';

const BalancePage: NextPageWithUser = ({ user }) => {
  const { t } = useTranslationWithUtils();
  const isPwa = useIsPwa();
  const balanceQuery = api.expense.getBalances.useQuery();
  const cumulatedQuery = api.expense.getCumulatedBalances.useQuery();

  const setUserDefaultCurrency = useCurrencyPreferenceStore((s) => s.setUserDefaultCurrency);

  useEffect(() => {
    if (isCurrencyCode(user.defaultCurrency)) {
      setUserDefaultCurrency(user.defaultCurrency);
    }
  }, [user, setUserDefaultCurrency]);

  const allNonZeroCurrencies = useMemo(() => {
    const nonZeroBalances = balanceQuery.data?.balances.flatMap((b) =>
      b.currencies.filter((c) => c.amount !== 0n),
    );
    return nonZeroBalances ? [...new Set(nonZeroBalances.map((c) => c.currency))] : [];
  }, [balanceQuery.data?.balances]);

  const netBalances = useMemo(
    () => [...(cumulatedQuery.data?.youOwe ?? []), ...(cumulatedQuery.data?.youGet ?? [])],
    [cumulatedQuery.data],
  );

  // The net total alone hides that you can owe one friend and be owed by another.
  const grossBalances = useMemo(() => {
    const all = balanceQuery.data?.balances.flatMap((b) => b.currencies) ?? [];
    return {
      owed: sumByCurrency(all.filter((b) => 0n > b.amount)),
      lent: sumByCurrency(all.filter((b) => 0n < b.amount)),
    };
  }, [balanceQuery.data?.balances]);

  const shareWithFriends = useCallback(() => {
    if (navigator.share) {
      navigator
        .share({
          title: t('meta.application_name'),
          text: t('ui.share_text'),
          url: window.location.origin,
        })
        .then(() => console.info('Successful share'))
        .catch((error) => console.error('Error sharing', error));
    }
  }, [t]);

  return (
    <>
      <Head>
        <title>{t('meta.title')}</title>
      </Head>
      <MainLayout
        title={t('navigation.balances')}
        actions={
          'undefined' !== typeof window && 'share' in window.navigator ? (
            <Button
              variant="ghost"
              className="-mr-2.5 size-11 p-0"
              aria-label={t('actions.invite')}
              onClick={shareWithFriends}
            >
              <ArrowUpOnSquareIcon className="h-6 w-6" />
            </Button>
          ) : (
            <div className="h-6 w-10" />
          )
        }
        loading={cumulatedQuery.isPending}
      >
        <NotificationModal />
        <BalanceSummary
          net={netBalances}
          owed={grossBalances.owed}
          lent={grossBalances.lent}
          currencies={allNonZeroCurrencies}
        />

        <div className="mt-4 pb-6">
          <div className="bg-card overflow-hidden rounded-2xl">
            {balanceQuery.data?.balances.map((balance) => (
              <BalanceEntry
                key={balance.friend.id}
                id={balance.friend.id}
                entity={balance.friend}
                balances={balance.currencies}
              />
            ))}
          </div>

          {!balanceQuery.isPending && !balanceQuery.data?.balances.length ? (
            <EmptyState icon={Users}>
              <DownloadAppDrawer>
                <Button size="lg" variant="secondary" className="w-full">
                  <Download className="mr-2 h-5 w-5" />
                  {t('account.download_app')}
                </Button>
              </DownloadAppDrawer>
              {!isPwa && <p>{t('ui.or')}</p>}
              <Link href="/add">
                <Button size="lg" className="w-full">
                  <PlusIcon className="mr-2 h-5 w-5" />
                  {t('actions.add_expense')}
                </Button>
              </Link>
            </EmptyState>
          ) : null}
        </div>
      </MainLayout>
    </>
  );
};

interface CurrencyAmount {
  currency: string;
  amount: bigint;
}

const sumByCurrency = (balances: CurrencyAmount[]): CurrencyAmount[] => {
  const totals = new Map<string, bigint>();
  balances.forEach(({ currency, amount }) => {
    totals.set(currency, (totals.get(currency) ?? 0n) + amount);
  });
  return Array.from(totals, ([currency, amount]) => ({ currency, amount }));
};

const BalanceSummary: React.FC<{
  net: CurrencyAmount[];
  owed: CurrencyAmount[];
  lent: CurrencyAmount[];
  currencies: string[];
}> = ({ net, owed, lent, currencies }) => {
  const { t } = useTranslationWithUtils();

  if (0 === owed.length && 0 === lent.length) {
    return null;
  }

  return (
    <section className="bg-card rounded-2xl p-5">
      <p className="text-muted-foreground text-[13px] font-medium">{t('ui.total_balance')}</p>
      <div className="mt-1">
        <ConvertibleBalance
          balances={net}
          signed
          showMultiOption
          className="flex-wrap text-[min(2.5rem,10vw)] leading-tight font-bold tracking-tight whitespace-nowrap"
          overrideCurrencies={currencies}
          forceShowButton={1 < currencies.length}
        />
      </div>
      <OwedLentBar owed={owed} lent={lent} />
      <div className="mt-3 grid grid-cols-2 gap-4">
        <SummaryPart label={t('ui.expense.statements.you_owe')} balances={owed} />
        <SummaryPart label={t('ui.expense.statements.you_lent')} balances={lent} />
      </div>
    </section>
  );
};

/** How much of the total is owed and how much is lent; amounts only compare within one currency. */
const OwedLentBar: React.FC<{ owed: CurrencyAmount[]; lent: CurrencyAmount[] }> = ({
  owed,
  lent,
}) => {
  const [firstOwed, firstLent] = [owed[0], lent[0]];
  if (
    1 !== owed.length ||
    1 !== lent.length ||
    !firstOwed ||
    !firstLent ||
    firstOwed.currency !== firstLent.currency
  ) {
    return <div className="mt-4 border-t" />;
  }

  const owedShare = Number(-firstOwed.amount);
  const lentShare = Number(firstLent.amount);

  return (
    <div className="mt-4 flex h-1.5 gap-1" aria-hidden>
      <span className="bg-negative min-w-1.5 rounded-full" style={{ flex: `${owedShare} 0 0` }} />
      <span className="bg-positive min-w-1.5 rounded-full" style={{ flex: `${lentShare} 0 0` }} />
    </div>
  );
};

const SummaryPart: React.FC<{ label: string; balances: CurrencyAmount[] }> = ({
  label,
  balances,
}) => (
  <div>
    <p className="text-muted-foreground text-[13px]">{label}</p>
    {balances.length ? (
      <ConvertibleBalance
        balances={balances}
        showMultiOption
        className="flex-wrap text-[17px] font-semibold"
      />
    ) : (
      <span className="text-muted-foreground">—</span>
    )}
  </div>
);

BalancePage.auth = true;

export const getStaticProps = withI18nStaticProps(['common']);

export default BalancePage;
