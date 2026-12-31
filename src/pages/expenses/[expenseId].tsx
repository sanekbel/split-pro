import { SplitType } from '@prisma/client';
import { ChevronLeftIcon, PencilIcon } from 'lucide-react';
import { useTranslation } from 'next-i18next';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useMemo } from 'react';

import { DeleteExpense } from '~/components/Expense/DeleteExpense';
import ExpenseDetails, {
  EditCurrencyConversion,
  EditSettlement,
} from '~/components/Expense/ExpenseDetails';
import MainLayout from '~/components/Layout/MainLayout';
import { SimpleConfirmationDialog } from '~/components/SimpleConfirmationDialog';
import { Button } from '~/components/ui/button';
import { ListSkeleton } from '~/components/ui/skeleton';
import { extractTemplateExpenseId } from '~/lib/recurrenceJob';
import { type NextPageWithUser } from '~/types';
import { api } from '~/utils/api';
import { getSharedInitialProps } from '~/utils/pageProps';
import { isStringQueryParam } from '~/utils/queryParams';

const ExpensesPage: NextPageWithUser = ({ user }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const expenseId = isStringQueryParam(router.query.expenseId) ? router.query.expenseId : '';
  const keepAdding = !!router.query.keepAdding;

  const expenseQuery = api.expense.getExpenseDetails.useQuery(
    { expenseId },
    { enabled: router.isReady && Boolean(expenseId) },
  );

  const recurrence = expenseQuery.data?.recurrence;
  const isTemplate = useMemo(
    () => (recurrence ? extractTemplateExpenseId(recurrence.job.command) === expenseId : false),
    [recurrence, expenseId],
  );

  const handleEditConfirm = useCallback(async () => {
    await router.push(`/add?expenseId=${expenseId}`);
  }, [router, expenseId]);

  const editDescription = useMemo(() => {
    if (!recurrence) {
      return '';
    }

    if (isTemplate) {
      return t('recurrence.template_edit_warning');
    }

    return (
      <>
        {t('recurrence.derived_edit_warning')}{' '}
        <Link href="/recurring" className="text-primary underline">
          {t('recurrence.view_recurring_page')}
        </Link>
      </>
    );
  }, [recurrence, isTemplate, t]);

  const renderEditButton = () => {
    const editButton = (
      <Button variant="ghost" className="size-11 p-0" aria-label={t('actions.edit_expense')}>
        <PencilIcon className="size-5" />
      </Button>
    );

    // If expense has recurrence, show confirmation dialog
    if (recurrence) {
      return (
        <SimpleConfirmationDialog
          title={t('recurrence.edit_confirmation_title')}
          description={editDescription}
          hasPermission
          onConfirm={handleEditConfirm}
          loading={false}
        >
          {editButton}
        </SimpleConfirmationDialog>
      );
    }

    // No recurrence, just link directly
    return <Link href={`/add?expenseId=${expenseId}`}>{editButton}</Link>;
  };

  return (
    <>
      <Head>
        <title>{expenseQuery.data?.name ?? ''}</title>
      </Head>
      <MainLayout
        title={
          <div className="flex min-w-0 items-center">
            <Link
              href={keepAdding ? '/add' : '/activity'}
              aria-label={t('actions.back')}
              className="-ml-3 flex size-11 shrink-0 items-center justify-center"
            >
              <ChevronLeftIcon className="size-6" />
            </Link>
            <p className="truncate text-lg font-semibold">{t('ui.expense_details')}</p>
          </div>
        }
        actions={
          <div className="-mr-2.5 flex items-center gap-1">
            {!expenseQuery.data?.deletedBy ? (
              <div className="flex items-center">
                <DeleteExpense expenseId={expenseId} recurrence={recurrence} />
                {expenseQuery.data?.splitType === SplitType.CURRENCY_CONVERSION ? (
                  <EditCurrencyConversion expense={expenseQuery.data} />
                ) : expenseQuery.data?.splitType === SplitType.SETTLEMENT ? (
                  <EditSettlement expense={expenseQuery.data} />
                ) : (
                  renderEditButton()
                )}
              </div>
            ) : null}
          </div>
        }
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
