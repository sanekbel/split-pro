import { SplitType } from '@prisma/client';
import { type inferRouterOutputs } from '@trpc/server';
import { type ExpenseRouter } from '~/server/api/routers/expense';
import Head from 'next/head';
import Link from 'next/link';
import { InfiniteScroll } from '~/components/InfiniteScroll';
import { SearchInput } from '~/components/SearchInput';
import { keepPreviousSearchData, useSearch } from '~/hooks/useSearch';
import { flattenPages, nextPageParam } from '~/utils/pagination';
import MainLayout from '~/components/Layout/MainLayout';
import { EntityAvatar } from '~/components/ui/avatar';
import { CategoryTile } from '~/components/ui/categoryIcons';
import { EmptyState } from '~/components/ui/empty-state';
import { ListSkeleton } from '~/components/ui/skeleton';
import { type NextPageWithUser } from '~/types';
import { api } from '~/utils/api';
import { type TFunction } from 'next-i18next';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { withI18nStaticProps } from '~/utils/i18n/server';
import { ReceiptText, RefreshCcwDot } from 'lucide-react';
import { RecurringExpenseIndicator } from '~/components/Expense/RecurringExpenseIndicator';
import { Button } from '~/components/ui/button';
import React from 'react';

function getPaymentString(
  currentUserId: number,
  amount: bigint,
  paidBy: number,
  expenseUserAmt: bigint,
  isSettlement: boolean,
  t: TFunction,
  toUIString: (value: bigint) => string,
  isDeleted?: boolean,
) {
  if (isDeleted) {
    return null;
  } else if (0n === expenseUserAmt) {
    return <div className="text-muted-foreground text-sm">{t('ui.not_involved')}</div>;
  } else if (isSettlement) {
    return (
      <div className="text-muted-foreground text-sm">
        {t(currentUserId === paidBy ? 'activity.you_paid_amount' : 'activity.you_received_amount', {
          amount: toUIString(amount),
        })}
      </div>
    );
  } else {
    return (
      <div
        className={`${(currentUserId === paidBy) !== amount < 0n ? 'text-positive' : 'text-negative'} text-sm font-semibold tabular-nums`}
      >
        {t(
          (currentUserId === paidBy) !== amount < 0n
            ? 'ui.expense.statements.you_lent_amount'
            : 'ui.expense.statements.you_owe_amount',
          {
            amount: toUIString(expenseUserAmt),
          },
        )}
      </div>
    );
  }
}

type ActivityEntry = inferRouterOutputs<ExpenseRouter>['getAllExpenses']['items'][number];

const ActivityItem = React.memo(
  ({ entry: e, currentUserId }: { entry: ActivityEntry; currentUserId: number }) => {
    const { displayName, t, toUIDate, getCurrencyHelpersCached } = useTranslationWithUtils();
    const { toUIString } = getCurrencyHelpersCached(e.expense.currency);

    return (
      <Link
        href={`/expenses/${e.expenseId}`}
        key={e.expenseId}
        className="group/expense active:bg-accent row-sep flex gap-3 px-4 py-3 [contain-intrinsic-size:auto_84px] [content-visibility:auto]"
      >
        <div className="relative h-fit shrink-0">
          <EntityAvatar entity={e.expense.paidByUser} size={40} />
          {e.expense.splitType === SplitType.SETTLEMENT ? null : (
            <CategoryTile
              category={e.expense.category}
              className="ring-card absolute -right-1 -bottom-1 size-5 rounded-md ring-2"
              iconClassName="size-3"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          {e.expense.deletedByUser ? (
            <p className="text-muted-foreground line-through">
              {t('activity.user_deleted_expense', {
                actor: e.expense.deletedByUser.id === currentUserId ? 'you' : 'other',
                user: displayName(e.expense.deletedByUser),
                expense: e.expense.name,
              })}
            </p>
          ) : (
            <p className="line-clamp-2 leading-snug [overflow-wrap:anywhere]">
              {t(
                e.expense.paidByUser.id === currentUserId
                  ? e.expense.amount > 0n
                    ? 'activity.you_paid_for_expense'
                    : 'activity.you_received_for_expense'
                  : e.expense.amount > 0n
                    ? 'activity.user_paid_for_expense'
                    : 'activity.user_received_for_expense',
                {
                  user: displayName(e.expense.paidByUser),
                  amount: toUIString(e.expense.amount),
                  expense: e.expense.name,
                },
              )}
            </p>
          )}

          {getPaymentString(
            currentUserId,
            e.expense.amount,
            e.expense.paidBy,
            e.amount,
            e.expense.splitType === SplitType.SETTLEMENT,
            t,
            toUIString,
            !!e.expense.deletedBy,
          )}
          <p className="text-muted-foreground flex items-center gap-1 text-[13px]">
            {toUIDate(e.expense.expenseDate)}
            {null !== e.expense.recurrenceId && <RecurringExpenseIndicator />}
          </p>
        </div>
      </Link>
    );
  },
);

const ActivityList = React.memo(
  ({ items, currentUserId }: { items: ActivityEntry[]; currentUserId: number }) => (
    <>
      {items.map((entry) => (
        <ActivityItem key={entry.expenseId} entry={entry} currentUserId={currentUserId} />
      ))}
    </>
  ),
);

const ActivityPage: NextPageWithUser = ({ user }) => {
  const { t } = useTranslationWithUtils();
  const { value: searchValue, setValue: setSearchValue, search, isSearchPending } = useSearch();
  const expensesQuery = api.expense.getAllExpenses.useInfiniteQuery(
    { search },
    { getNextPageParam: nextPageParam, placeholderData: keepPreviousSearchData({}) },
  );
  const expenseItems = React.useMemo(() => flattenPages(expensesQuery.data), [expensesQuery.data]);

  const actions = React.useMemo(
    () => (
      <Button variant="secondary" size="sm" className="gap-1.5" asChild>
        <Link href="/recurring">
          <RefreshCcwDot className="size-4" />
          {t('navigation.recurring')}
        </Link>
      </Button>
    ),
    [t],
  );

  return (
    <>
      <Head>
        <title>{t('navigation.activity')}</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <MainLayout title={t('navigation.activity')} actions={actions}>
        <div className="flex flex-col gap-4">
          <SearchInput
            isLoading={
              isSearchPending || (expensesQuery.isFetching && !expensesQuery.isFetchingNextPage)
            }
            value={searchValue}
            onChange={setSearchValue}
          />
          {!expensesQuery.isError && !expensesQuery.isPending && !expenseItems.length ? (
            <EmptyState icon={ReceiptText} text={t('ui.no_activity')} />
          ) : null}
          {expensesQuery.isPending ? <ListSkeleton /> : null}
          <div className="bg-card overflow-hidden rounded-2xl">
            <ActivityList items={expenseItems} currentUserId={user.id} />
          </div>
          <InfiniteScroll
            hasNextPage={expensesQuery.hasNextPage}
            isFetching={expensesQuery.isFetching}
            isError={expensesQuery.isError}
            onLoadMore={
              expensesQuery.isError && !expensesQuery.isFetchNextPageError
                ? expensesQuery.refetch
                : expensesQuery.fetchNextPage
            }
          />
        </div>
      </MainLayout>
    </>
  );
};

ActivityPage.auth = true;

export const getStaticProps = withI18nStaticProps(['common']);

export default ActivityPage;
