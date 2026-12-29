import { SplitType } from '@prisma/client';
import { type inferRouterOutputs } from '@trpc/server';
import { ArrowUp } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';
import { useRouter } from 'next/router';
import React, { useContext } from 'react';
import { toast } from 'sonner';
import { CategoryIcon, CurrencyConversionIcon, SettleupIcon } from '~/components/ui/categoryIcons';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { cn } from '~/lib/utils';
import type { ExpenseRouter } from '~/server/api/routers/expense';
import { api } from '~/utils/api';
import { RecurringExpenseIndicator } from './RecurringExpenseIndicator';
import { BalanceDateContext } from '~/contexts/BalanceDateContext';

type ExpensesOutput =
  | inferRouterOutputs<ExpenseRouter>['getGroupExpenses']['items']
  | inferRouterOutputs<ExpenseRouter>['getExpensesWithFriend']['items'];

type SingleExpenseOutput = ExpensesOutput[number];

type ExpenseComponent = React.FC<{
  e: SingleExpenseOutput;
  userId: number;
}>;

export const ExpenseList: React.FC<{
  userId: number;
  expenses?: ExpensesOutput;
  contactId: number;
  isGroup?: boolean;
  isLoading?: boolean;
}> = ({ userId, isGroup = false, expenses = [], contactId, isLoading }) => {
  const { i18n, t } = useTranslationWithUtils();
  const cutoff = useContext(BalanceDateContext);

  if (!isLoading && expenses.length === 0) {
    return <NoExpenses />;
  }

  return (
    <div className="flex flex-col">
      {expenses.map((e, index) => {
        const currentDate = e.expenseDate;
        const previousDate = expenses[index - 1]?.expenseDate;
        const isFirstOfMonth =
          !previousDate ||
          currentDate.getMonth() !== previousDate.getMonth() ||
          currentDate.getFullYear() !== previousDate.getFullYear();

        const isSettlement = e.splitType === SplitType.SETTLEMENT;
        const isCurrencyConversion = e.splitType === SplitType.CURRENCY_CONVERSION;
        const isFuture = null !== cutoff && e.expenseDate.getTime() >= cutoff;
        const nextExpense = expenses[index + 1];
        const isLastOfMonth =
          !nextExpense ||
          currentDate.getMonth() !== nextExpense.expenseDate.getMonth() ||
          currentDate.getFullYear() !== nextExpense.expenseDate.getFullYear();
        const isLastUpcoming =
          isFuture && (!nextExpense || nextExpense.expenseDate.getTime() < cutoff);

        return (
          <React.Fragment key={e.id}>
            {isFirstOfMonth && (
              <h2 className="text-muted-foreground px-4 pt-4 pb-2 text-sm font-medium first-letter:uppercase">
                {new Intl.DateTimeFormat(i18n.language, {
                  month: 'long',
                  year: 'numeric',
                }).format(currentDate)}
              </h2>
            )}
            <Link
              href={`/${isGroup ? 'groups' : 'balances'}/${contactId}/expenses/${e.id}`}
              className={cn(
                'group/expense bg-card active:bg-accent flex min-h-16 items-center justify-between gap-3 px-4 py-2.5',
                isFirstOfMonth && 'rounded-t-2xl',
                isLastOfMonth ? 'rounded-b-2xl' : 'border-b',
                isFuture && 'opacity-50 grayscale',
              )}
              title={isFuture ? t('expense_list.future_expense') : undefined}
            >
              {isFuture && <span className="sr-only">{t('expense_list.future_expense')}</span>}
              {isSettlement && <Settlement e={e} userId={userId} />}
              {isCurrencyConversion && <CurrencyConversion e={e} userId={userId} />}
              {!isSettlement && !isCurrencyConversion && <Expense e={e} userId={userId} />}
            </Link>
            {isLastUpcoming && (
              <p className="text-muted-foreground flex items-center gap-1 px-4 py-2 text-xs">
                <ArrowUp className="size-3" aria-hidden="true" />
                {t('expense_list.upcoming_expenses')}
              </p>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const ExpenseDate: React.FC<{ e: SingleExpenseOutput; last?: boolean }> = ({ e, last }) => {
  const { toUIDate } = useTranslationWithUtils();

  return (
    <>
      {toUIDate(e.expenseDate)}
      {null !== e.recurrenceId && (
        <span className="ml-1 inline-flex align-middle">
          <RecurringExpenseIndicator />
        </span>
      )}
      {last ? null : ' · '}
    </>
  );
};

const Expense: ExpenseComponent = ({ e, userId }) => {
  const { displayName, t, getCurrencyHelpersCached } = useTranslationWithUtils();
  const router = useRouter();
  const { friendId } = router.query;

  const youPaid = e.paidBy === userId && e.amount >= 0n;
  const yourExpense = e.expenseParticipants.find((participant) => participant.userId === userId);
  const theirExpense = e.expenseParticipants.find(
    (participant) => participant.userId.toString() === friendId,
  );
  const yourExpenseAmount = youPaid
    ? (theirExpense?.amount ?? yourExpense?.amount ?? 0n)
    : -(yourExpense?.amount ?? 0n);

  const { toUIString } = getCurrencyHelpersCached(e.currency);

  return (
    <>
      <div className="flex min-w-0 items-center gap-3">
        <CategoryIcon category={e.category} className="text-muted-foreground size-5 shrink-0" />
        <div className="min-w-0 pe-1">
          <p className="truncate">{e.name}</p>
          <p className="text-muted-foreground truncate text-[13px]">
            <ExpenseDate e={e} />
            {t(e.amount < 0n ? 'expense_list.user_received' : 'expense_list.user_paid', {
              actor: e.paidByUser.id === userId ? 'you' : 'other',
              user: displayName(e.paidByUser),
              amount: toUIString(e.amount),
            })}
          </p>
        </div>
      </div>
      <div className="min-w-10 shrink-0">
        {youPaid || 0n !== yourExpenseAmount ? (
          <>
            <div className={`text-right text-xs ${youPaid ? 'text-positive' : 'text-negative'}`}>
              {t(youPaid ? 'ui.expense.statements.you_lent' : 'ui.expense.statements.you_owe')}
            </div>
            <div
              className={`xs:max-w-full max-w-32 truncate text-right font-medium tabular-nums ${youPaid ? 'text-positive' : 'text-negative'}`}
            >
              {toUIString(yourExpenseAmount)}
            </div>
          </>
        ) : (
          <div>
            <p className="text-muted-foreground text-xs">{t('ui.not_involved')}</p>
          </div>
        )}
      </div>
    </>
  );
};

const Settlement: ExpenseComponent = ({ e, userId }) => {
  const { displayName, t, getCurrencyHelpersCached } = useTranslationWithUtils();

  const { toUIString } = getCurrencyHelpersCached(e.currency);

  const receiverId = e.expenseParticipants.find((p) => p.userId !== e.paidBy)?.userId;
  const userDetails = api.user.getUserDetails.useQuery({ userId: receiverId! });

  return (
    <div className="flex min-w-0 items-center gap-3">
      <SettleupIcon className="text-muted-foreground size-5 shrink-0" />
      <div className="min-w-0">
        <p className="line-clamp-2">
          {t('expense_list.settlement', {
            payerRole: e.paidByUser.id === userId ? 'you' : 'other',
            receiverRole: receiverId === userId ? 'you' : 'other',
            payer: displayName(e.paidByUser),
            amount: toUIString(e.amount),
            receiver: displayName(userDetails.data),
          })}
        </p>
        <p className="text-muted-foreground text-[13px]">
          <ExpenseDate e={e} last />
        </p>
      </div>
    </div>
  );
};

const CurrencyConversion: ExpenseComponent = ({ e, userId }) => {
  const { displayName, t, getCurrencyHelpersCached } = useTranslationWithUtils();

  const receiverId = e.expenseParticipants.find((p) => p.userId !== e.paidBy)?.userId;
  const userDetails = api.user.getUserDetails.useQuery(
    { userId: receiverId ?? 0 },
    { enabled: Boolean(e.conversionTo && receiverId) },
  );

  if (!e.conversionTo) {
    toast.error(t('errors.currency_conversion_malformed'));
    console.error(
      'Malformed currency conversion data: no conversionTo present, please report this issue.',
    );
    return null;
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <CurrencyConversionIcon className="text-muted-foreground size-5 shrink-0" />
      <div className="min-w-0">
        <p className="truncate">
          {getCurrencyHelpersCached(e.currency).toUIString(e.amount)} ➡️{' '}
          {
            /* @ts-ignore */
            getCurrencyHelpersCached(e.conversionTo.currency).toUIString(e.conversionTo.amount)
          }
        </p>
        <p className="text-muted-foreground truncate text-[13px]">
          <ExpenseDate e={e} />
          {t('expense_list.conversion_for_users', {
            payerRole: e.paidByUser.id === userId ? 'you' : 'other',
            receiverRole: receiverId === userId ? 'you' : 'other',
            payer: displayName(e.paidByUser),
            receiver: displayName(userDetails.data),
          })}
        </p>
      </div>
    </div>
  );
};

const NoExpenses = () => {
  const { t } = useTranslation();

  return (
    <div className="mt-20 flex flex-col items-center justify-center">
      <Image
        src="/add_expense.svg"
        alt={t('expense_details.empty_state_image_alt')}
        width={200}
        height={200}
        className="mb-4"
      />
    </div>
  );
};
