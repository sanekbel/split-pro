import { ChevronLeftIcon, Split } from 'lucide-react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useMemo } from 'react';
import { toast } from 'sonner';
import { AccountButton } from '~/components/Account/AccountButton';
import { InfiniteScroll } from '~/components/InfiniteScroll';
import { SearchInput } from '~/components/SearchInput';
import { collectPages, flattenPages, nextPageParam } from '~/utils/pagination';
import { DefaultSplitSettings } from '~/components/DefaultSplit/DefaultSplitSettings';
import { ExpenseList } from '~/components/Expense/ExpenseList';
import { DeleteFriend } from '~/components/Friend/DeleteFriend';
import { Export } from '~/components/Friend/Export';
import { EntityActions, SettleUpButton } from '~/components/Layout/EntityActions';
import { ActionMenu } from '~/components/Layout/ActionMenu';
import MainLayout from '~/components/Layout/MainLayout';
import { SettleUpDrawer } from '~/components/Settlement/SettleUpDrawer';
import { EntityAvatar } from '~/components/ui/avatar';
import { Button } from '~/components/ui/button';
import { type NextPageWithUser } from '~/types';
import { api } from '~/utils/api';
import { getSharedInitialProps } from '~/utils/pageProps';
import { keepPreviousSearchData, useSearch } from '~/hooks/useSearch';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { CumulatedBalances } from '~/components/Expense/CumulatedBalances';
import { deserializeDefaultSplit } from '~/lib/defaultSplit';

const FriendPage: NextPageWithUser = ({ user }) => {
  const { t, displayName } = useTranslationWithUtils();
  const router = useRouter();
  const { friendId } = router.query;

  const parsedFriendId = parseInt(Array.isArray(friendId) ? (friendId[0] ?? '') : (friendId ?? ''));

  const friendQuery = api.user.getFriend.useQuery(
    { friendId: parsedFriendId },
    { enabled: Boolean(parsedFriendId) },
  );

  const { value: searchValue, setValue: setSearchValue, search, isSearchPending } = useSearch();
  const expenses = api.expense.getExpensesWithFriend.useInfiniteQuery(
    { friendId: parsedFriendId, search },
    {
      getNextPageParam: nextPageParam,
      enabled: Boolean(parsedFriendId),
      placeholderData: keepPreviousSearchData({ friendId: parsedFriendId }),
    },
  );
  const expenseItems = flattenPages(expenses.data);
  const utils = api.useUtils();
  const balances = api.user.getBalancesWithFriend.useQuery(
    { friendId: parsedFriendId },
    { enabled: Boolean(parsedFriendId) },
  );
  const groupsQuery = api.group.getAllGroups.useQuery();
  const sharedGroups = useMemo(
    () =>
      (groupsQuery.data ?? [])
        .map(({ group }) => group)
        .filter(
          (group) =>
            !group.archivedAt && group.groupUsers.some((gu) => gu.userId === parsedFriendId),
        )
        .map(({ id, name }) => ({ id, name })),
    [groupsQuery.data, parsedFriendId],
  );
  const upsertFriendDefaultSplitMutation = api.user.upsertFriendDefaultSplit.useMutation();
  const clearFriendDefaultSplitMutation = api.user.clearFriendDefaultSplit.useMutation();

  // Aggregate balances by currency for CumulatedBalances display
  const aggregatedBalances = useMemo(() => {
    if (!balances.data) {
      return undefined;
    }

    const currencyMap = new Map<string, bigint>();
    for (const b of balances.data) {
      const current = currencyMap.get(b.currency) ?? 0n;
      currencyMap.set(b.currency, current + b.amount);
    }

    return Array.from(currencyMap.entries())
      .filter(([, amount]) => 0n !== amount)
      .map(([currency, amount]) => ({ currency, amount }));
  }, [balances.data]);

  return (
    <>
      <Head>
        <title>
          {displayName(friendQuery.data)} | {t('ui.outstanding_balances')}
        </title>
      </Head>
      <MainLayout
        title={
          <div className="flex min-w-0 items-center">
            <Link
              href="/balances"
              aria-label={t('actions.back')}
              className="-ml-3 flex size-11 shrink-0 items-center justify-center"
            >
              <ChevronLeftIcon className="size-6" />
            </Link>
            {friendQuery.data ? <EntityAvatar entity={friendQuery.data} size={28} /> : null}
            <p className="ml-2 truncate text-lg font-semibold">{displayName(friendQuery.data)}</p>
          </div>
        }
        actions={
          <ActionMenu
            className="-mr-2.5"
            title={displayName(friendQuery.data)}
            disabled={!friendQuery.data}
          >
            {!friendQuery.data ? null : (
              <>
                <Export
                  loadExpenses={() =>
                    collectPages((cursor) =>
                      utils.client.expense.getExpensesWithFriend.query({
                        friendId: parsedFriendId,
                        cursor,
                      }),
                    )
                  }
                  fileName={`expenses_with_${displayName(friendQuery.data)}`}
                  currentUserId={user.id}
                  friendName={displayName(friendQuery.data) ?? ''}
                  friendId={friendQuery.data?.id ?? ''}
                  // Export covers the full history, so an empty search result must not disable it.
                  disabled={!search && 0 === expenseItems.length}
                />
                <div className="flex">
                  <DefaultSplitSettings
                    participants={[
                      {
                        id: user.id,
                        deletedAt: null,
                        name: user.name ?? null,
                        email: user.email ?? null,
                        image: user.image ?? null,
                      },
                      friendQuery.data,
                    ]}
                    defaultSplit={friendQuery.data.defaultSplit}
                    onSave={(defaultSplit) => {
                      upsertFriendDefaultSplitMutation.mutate(
                        {
                          friendId: friendQuery.data!.id,
                          defaultSplit,
                        },
                        {
                          onSuccess: () => {
                            toast.success(t('balances.default_split.updated'));
                            void friendQuery.refetch();
                          },
                          onError: () => {
                            toast.error(t('errors.setting_update_failed'));
                          },
                        },
                      );
                    }}
                  >
                    <AccountButton>
                      <Split className="size-5" />
                      {t('group_details.group_info.default_split')}
                    </AccountButton>
                  </DefaultSplitSettings>
                  {deserializeDefaultSplit(friendQuery.data.defaultSplit) ? (
                    <Button
                      variant="ghost"
                      className="h-13 rounded-none"
                      disabled={clearFriendDefaultSplitMutation.isPending}
                      onClick={() => {
                        clearFriendDefaultSplitMutation.mutate(
                          { friendId: friendQuery.data!.id },
                          {
                            onSuccess: () => {
                              toast.success(t('balances.default_split.cleared'));
                              void friendQuery.refetch();
                            },
                            onError: () => {
                              toast.error(t('errors.setting_update_failed'));
                            },
                          },
                        );
                      }}
                    >
                      {t('expense_details.clear')}
                    </Button>
                  ) : null}
                </div>
                <DeleteFriend friendId={parsedFriendId} disabled={!(0 === balances.data?.length)} />
              </>
            )}
          </ActionMenu>
        }
        loading={balances.isPending || expenses.isPending || friendQuery.isPending}
      >
        {!friendQuery.data ? null : (
          <div className="mb-6 transition-discrete starting:opacity-0">
            <div className="bg-card rounded-2xl p-5">
              <CumulatedBalances entityId={friendQuery.data.id} balances={aggregatedBalances} />
            </div>
            <EntityActions
              addExpenseHref={`/add?friendId=${friendQuery.data.id}`}
              settleUp={
                <SettleUpDrawer
                  context={{
                    kind: 'friend',
                    friend: friendQuery.data,
                    balances: balances.data ?? [],
                    sharedGroups,
                  }}
                  trigger={<SettleUpButton disabled={!balances.data} />}
                />
              }
            />
            <SearchInput
              isLoading={isSearchPending || (expenses.isFetching && !expenses.isFetchingNextPage)}
              value={searchValue}
              onChange={setSearchValue}
            />
            <ExpenseList
              expenses={expenseItems}
              contactId={parsedFriendId}
              isLoading={expenses.isPending || expenses.isError}
              userId={user.id}
            />
            <InfiniteScroll
              hasNextPage={expenses.hasNextPage}
              isFetching={expenses.isFetching}
              isError={expenses.isError}
              onLoadMore={
                expenses.isError && !expenses.isFetchNextPageError
                  ? expenses.refetch
                  : expenses.fetchNextPage
              }
            />
          </div>
        )}
      </MainLayout>
    </>
  );
};

FriendPage.auth = true;
FriendPage.getInitialProps = getSharedInitialProps;

export default FriendPage;
