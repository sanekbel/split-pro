import { ChevronLeftIcon, Ellipsis } from 'lucide-react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useMemo } from 'react';
import { toast } from 'sonner';
import { InfiniteScroll } from '~/components/InfiniteScroll';
import { SearchInput } from '~/components/SearchInput';
import { collectPages, flattenPages, nextPageParam } from '~/utils/pagination';
import { DefaultSplitSettings } from '~/components/DefaultSplit/DefaultSplitSettings';
import { ExpenseList } from '~/components/Expense/ExpenseList';
import { DeleteFriend } from '~/components/Friend/DeleteFriend';
import { Export } from '~/components/Friend/Export';
import { EntityActions, SettleUpButton } from '~/components/Layout/EntityActions';
import MainLayout from '~/components/Layout/MainLayout';
import { SettleUpDrawer } from '~/components/Settlement/SettleUpDrawer';
import { EntityAvatar } from '~/components/ui/avatar';
import { Button } from '~/components/ui/button';
import { AppDrawer } from '~/components/ui/drawer';
import { type NextPageWithUser } from '~/types';
import { api } from '~/utils/api';
import { customServerSideTranslations } from '~/utils/i18n/server';
import { type GetServerSideProps } from 'next';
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
            <p className="truncate text-lg font-semibold">{displayName(friendQuery.data)}</p>
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            <AppDrawer
              title={t('balances.user_preferences.title')}
              trigger={
                <Button
                  variant="ghost"
                  className="-mr-2.5 size-11 p-0"
                  aria-label={t('balances.user_preferences.title')}
                  disabled={!friendQuery.data}
                >
                  <Ellipsis className="size-6" />
                </Button>
              }
            >
              {!friendQuery.data ? null : (
                <div>
                  <p className="font-semibold">{t('group_details.group_info.default_split')}</p>
                  <div className="mt-2 flex items-center gap-2">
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
                      triggerLabel={t('group_details.group_info.configure_default_split')}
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
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={
                        !deserializeDefaultSplit(friendQuery.data.defaultSplit) ||
                        clearFriendDefaultSplitMutation.isPending
                      }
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
                  </div>
                  <div className="mt-6 border-t pt-2">
                    <DeleteFriend
                      friendId={parsedFriendId}
                      disabled={!(0 === balances.data?.length)}
                    />
                  </div>
                </div>
              )}
            </AppDrawer>
          </div>
        }
        header={
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2">
              <Link href="/balances">
                <ChevronLeftIcon className="mr-1 h-6 w-6" />
              </Link>
              <EntityAvatar entity={friendQuery.data} size={25} />
              {displayName(friendQuery.data)}
            </div>
          </div>
        }
        loading={balances.isPending || expenses.isPending || friendQuery.isPending}
      >
        {!friendQuery.data ? null : (
          <div className="mb-6 transition-discrete starting:opacity-0">
            <div className="bg-card rounded-2xl p-4">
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
              extra={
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

export const getServerSideProps: GetServerSideProps = async (context) => ({
  props: {
    ...(await customServerSideTranslations(context.locale, ['common', 'currencies'])),
  },
});

export default FriendPage;
