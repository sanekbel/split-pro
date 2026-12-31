import { SplitType } from '@prisma/client';
import { PencilIcon } from 'lucide-react';
import { useTranslation } from 'next-i18next';
import Link from 'next/link';
import { useRouter } from 'next/router';
import React from 'react';

import { ActionMenu } from '~/components/Layout/ActionMenu';
import { SimpleConfirmationDialog } from '~/components/SimpleConfirmationDialog';
import { Button } from '~/components/ui/button';
import { extractTemplateExpenseId } from '~/lib/recurrenceJob';
import { type RouterOutputs } from '~/utils/api';

import { DeleteExpense } from './DeleteExpense';
import { EditCurrencyConversion, EditSettlement } from './ExpenseDetails';

/** The header of every expense page: Edit in sight, Delete inside "…". */
export const ExpenseActions: React.FC<{
  expenseId: string;
  expense?: RouterOutputs['expense']['getExpenseDetails'];
}> = ({ expenseId, expense }) => {
  if (!expense || expense.deletedBy) {
    return null;
  }

  return (
    <div className="-mr-2.5 flex items-center">
      {expense.splitType === SplitType.CURRENCY_CONVERSION ? (
        <EditCurrencyConversion expense={expense} />
      ) : expense.splitType === SplitType.SETTLEMENT ? (
        <EditSettlement expense={expense} />
      ) : (
        <EditExpense expenseId={expenseId} recurrence={expense.recurrence} />
      )}
      <ActionMenu title={expense.name}>
        <DeleteExpense expenseId={expenseId} recurrence={expense.recurrence} />
      </ActionMenu>
    </div>
  );
};

const EditExpense: React.FC<{
  expenseId: string;
  recurrence?: { job: { command: string } } | null;
}> = ({ expenseId, recurrence }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const href = `/add?expenseId=${expenseId}`;

  if (!recurrence) {
    return (
      <Button variant="ghost" size="icon" aria-label={t('actions.edit_expense')} asChild>
        <Link href={href}>
          <PencilIcon className="size-5" />
        </Link>
      </Button>
    );
  }

  return (
    <SimpleConfirmationDialog
      title={t('recurrence.edit_confirmation_title')}
      description={
        extractTemplateExpenseId(recurrence.job.command) === expenseId ? (
          t('recurrence.template_edit_warning')
        ) : (
          <>
            {t('recurrence.derived_edit_warning')}{' '}
            <Link href="/recurring" className="text-primary underline">
              {t('recurrence.view_recurring_page')}
            </Link>
          </>
        )
      }
      hasPermission
      onConfirm={async () => {
        await router.push(href);
      }}
      loading={false}
      confirmLabel={t('actions.edit_expense')}
    >
      <Button variant="ghost" size="icon" aria-label={t('actions.edit_expense')}>
        <PencilIcon className="size-5" />
      </Button>
    </SimpleConfirmationDialog>
  );
};
