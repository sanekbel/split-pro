import { ChevronLeftIcon, PencilIcon, RefreshCcwDot, Trash2Icon } from 'lucide-react';
import Head from 'next/head';
import Link from 'next/link';
import { useCallback, useMemo } from 'react';
import { toast } from 'sonner';

import { AccountButton } from '~/components/Account/AccountButton';
import { RecurrencePreview } from '~/components/Expense/RecurrencePreview';
import { EditRecurrenceDialog } from '~/components/Expense/EditRecurrenceDialog';
import { ActionMenu } from '~/components/Layout/ActionMenu';
import MainLayout from '~/components/Layout/MainLayout';
import { SimpleConfirmationDialog } from '~/components/SimpleConfirmationDialog';
import { EntityAvatar } from '~/components/ui/avatar';
import { EmptyState } from '~/components/ui/empty-state';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { cronFromBackend } from '~/lib/cron';
import { extractTemplateExpenseId } from '~/lib/recurrenceJob';
import { type NextPageWithUser } from '~/types';
import { type RouterOutputs, api } from '~/utils/api';
import { withI18nStaticProps } from '~/utils/i18n/server';

type RecurringExpense = RouterOutputs['expense']['getRecurringExpenses'][number];

interface RecurringExpenseItemProps {
  item: RecurringExpense;
  onDelete: (recurrenceId: number) => Promise<void>;
  isDeleting: boolean;
  toUIDate: (date: Date) => string;
}

const RecurringExpenseItem: React.FC<RecurringExpenseItemProps> = ({
  item,
  onDelete,
  isDeleting,
  toUIDate,
}) => {
  const { t, getCurrencyHelpersCached } = useTranslationWithUtils();
  const { toUIString, formatter } = getCurrencyHelpersCached(item.expense.currency);

  const schedule = useMemo(() => {
    try {
      return cronFromBackend(item.job.schedule);
    } catch {
      toast.error(t('errors.invalid_cron_expression'));
      console.error(`Failed to parse cron expression for expense: ${item.job.schedule}`);
      return null;
    }
  }, [t, item.job.schedule]);

  const handleDelete = useCallback(() => onDelete(item.id), [onDelete, item.id]);

  return (
    <div className="bg-card flex items-center justify-between gap-2 rounded-2xl p-4">
      <Link
        href={`/expenses/${extractTemplateExpenseId(item.job.command) ?? item.expense.id}`}
        className="flex min-w-0 flex-1 gap-3"
      >
        <div className="mt-1">
          <EntityAvatar entity={item.expense.addedByUser} size={30} />
        </div>
        <div>
          <p className="font-semibold">
            {t('recurrence.expense_for_the_amount_of', {
              name: item.expense.name,
              amount: toUIString(item.expense.amount, false, true),
              currency:
                formatter.formatToParts(0).find(({ type }) => 'currency' === type)?.value ?? '',
            })}
          </p>
          <div className="text-primary text-sm">
            {schedule ? <RecurrencePreview schedule={schedule} /> : t('recurrence.recurring')}
          </div>
          <p className="text-muted-foreground text-xs">{toUIDate(item.expense.expenseDate)}</p>
        </div>
      </Link>
      <ActionMenu className="-mr-2.5" title={item.expense.name}>
        <EditRecurrenceDialog recurrenceId={item.id} currentSchedule={schedule}>
          <AccountButton>
            <PencilIcon className="size-5" />
            {t('recurrence.edit_title')}
          </AccountButton>
        </EditRecurrenceDialog>
        <SimpleConfirmationDialog
          title={t('recurrence.delete_title')}
          description={t('recurrence.delete_description')}
          hasPermission
          loading={isDeleting}
          variant="destructive"
          confirmLabel={t('ui.delete')}
          onConfirm={handleDelete}
        >
          <AccountButton hideChevron danger>
            <Trash2Icon className="size-5" />
            {t('recurrence.delete_title')}
          </AccountButton>
        </SimpleConfirmationDialog>
      </ActionMenu>
    </div>
  );
};

const RecurringPage: NextPageWithUser = () => {
  const { t, toUIDate } = useTranslationWithUtils();

  const recurringExpensesQuery = api.expense.getRecurringExpenses.useQuery();
  const deleteRecurrenceMutation = api.expense.deleteRecurrence.useMutation();
  const apiUtils = api.useUtils();

  const handleDelete = useCallback(
    async (recurrenceId: number) => {
      try {
        await deleteRecurrenceMutation.mutateAsync({ recurrenceId });
        await apiUtils.expense.getRecurringExpenses.invalidate();
      } catch (error) {
        toast.error(t('errors.recurrence_delete_failed'));
        console.error('Error deleting recurrence:', error);
      }
    },
    [deleteRecurrenceMutation, apiUtils.expense.getRecurringExpenses, t],
  );

  return (
    <>
      <Head>
        <title>{t('navigation.recurring')}</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <MainLayout
        title={
          <div className="flex min-w-0 items-center">
            <Link
              href="/activity"
              aria-label={t('actions.back')}
              className="-ml-3 flex size-11 shrink-0 items-center justify-center"
            >
              <ChevronLeftIcon className="size-6" />
            </Link>
            <p className="truncate text-lg font-semibold">{t('navigation.recurring')}</p>
          </div>
        }
        loading={recurringExpensesQuery.isPending}
      >
        <div className="flex flex-col gap-4">
          {!recurringExpensesQuery.data?.length ? (
            <EmptyState icon={RefreshCcwDot} text={t('recurrence.empty')} />
          ) : null}
          {recurringExpensesQuery.data?.map((e) => (
            <RecurringExpenseItem
              key={e.expense.id}
              item={e}
              onDelete={handleDelete}
              isDeleting={deleteRecurrenceMutation.isPending}
              toUIDate={toUIDate}
            />
          ))}
        </div>
      </MainLayout>
    </>
  );
};

RecurringPage.auth = true;

export const getStaticProps = withI18nStaticProps(['common']);

export default RecurringPage;
