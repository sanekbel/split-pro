import { ChevronLeftIcon } from 'lucide-react';
import { useTranslation } from 'next-i18next';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';

import { ExpenseActions } from '~/components/Expense/ExpenseActions';
import ExpenseDetails from '~/components/Expense/ExpenseDetails';
import MainLayout from '~/components/Layout/MainLayout';
import { ListSkeleton } from '~/components/ui/skeleton';
import { type NextPageWithUser } from '~/types';
import { api } from '~/utils/api';
import { getSharedInitialProps } from '~/utils/pageProps';
import { isStringQueryParam } from '~/utils/queryParams';

const ExpensesPage: NextPageWithUser = ({ user }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const expenseId = isStringQueryParam(router.query.expenseId) ? router.query.expenseId : '';
  const groupId = isStringQueryParam(router.query.groupId)
    ? parseInt(router.query.groupId)
    : Number.NaN;

  const expenseQuery = api.expense.getExpenseDetails.useQuery(
    { expenseId },
    { enabled: router.isReady && Boolean(expenseId) },
  );

  return (
    <>
      <Head>
        <title>{expenseQuery.data?.name ?? ''}</title>
      </Head>
      <MainLayout
        title={
          <div className="flex min-w-0 items-center">
            <Link
              href={`/groups/${groupId}`}
              aria-label={t('actions.back')}
              className="-ml-3 flex size-11 shrink-0 items-center justify-center"
            >
              <ChevronLeftIcon className="size-6" />
            </Link>
            <p className="truncate text-lg font-semibold">{t('ui.expense_details')}</p>
          </div>
        }
        actions={<ExpenseActions expenseId={expenseId} expense={expenseQuery.data} />}
        loading={expenseQuery.isPending}
      >
        {expenseQuery.data ? (
          <ExpenseDetails user={user} expense={expenseQuery.data} />
        ) : (
          <ListSkeleton hero rows={3} />
        )}
      </MainLayout>
    </>
  );
};

ExpensesPage.auth = true;
ExpensesPage.getInitialProps = getSharedInitialProps;

export default ExpensesPage;
