import { TRPCClientError } from '@trpc/client';
import {
  ChevronRight,
  Landmark,
  MessageSquare,
  RefreshCcwDot,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useRouter } from 'next/router';
import React, { useCallback } from 'react';

import { type CurrencyCode } from '~/lib/currency';
import { useRecentCurrencyStore } from '~/store/recentCurrencyStore';
import { useAddExpenseStore } from '~/store/addStore';
import { api } from '~/utils/api';

import { toast } from 'sonner';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { cronToBackend } from '~/lib/cron';
import { cn } from '~/lib/utils';
import { Button } from '../ui/button';
import { Input, MultilineInput } from '../ui/input';
import AddBankTransactions from './AddBankTransactions';
import { CategoryPicker } from './CategoryPicker';
import { CurrencyPicker } from './CurrencyPicker';
import { DateSelector } from './DateSelector';
import { EditRecurrenceDialog } from '../Expense/EditRecurrenceDialog';
import { RecurrenceInput } from './RecurrenceInput';
import { SelectUserOrGroup } from './SelectUserOrGroup';
import { PayerSelectionForm, SplitExpenseForm } from './SplitTypeSection';
import { UploadFile } from './UploadFile';
import { UserInput } from './UserInput';
import { CurrencyInput } from '../ui/currency-input';
import { CurrencyConversion } from '../Friend/CurrencyConversion';
import { currencyConversion } from '~/utils/numbers';
import { isExpression } from '~/utils/expression';
import { CurrencyConversionIcon } from '../ui/categoryIcons';
import { useSession } from 'next-auth/react';
import { isStringQueryParam } from '~/utils/queryParams';

const rowClassName = 'h-13 w-full justify-start gap-3 rounded-none px-4 text-base font-normal';
const rowIconClassName = 'text-muted-foreground size-5 shrink-0';

/** Steps the amount down as it grows, so that every digit stays in view. */
const amountFontSize = (value: string) => {
  if (12 < value.length) {
    return 'text-lg';
  }
  if (9 < value.length) {
    return 'text-[1.375rem]';
  }
  if (7 < value.length) {
    return 'text-[1.75rem]';
  }
  return 5 < value.length ? 'text-[2.25rem]' : 'text-[2.75rem]';
};

export const AddOrEditExpensePage: React.FC<{
  enableSendingInvites: boolean;
  expenseId?: string;
  bankConnectionEnabled: boolean;
  recurrence?: { id: number; schedule: string };
}> = ({ enableSendingInvites, expenseId, bankConnectionEnabled, recurrence }) => {
  const [initialComment, setInitialComment] = React.useState('');
  const [showInitialComment, setShowInitialComment] = React.useState(false);
  const showFriends = useAddExpenseStore((s) => s.showFriends);
  const amount = useAddExpenseStore((s) => s.amount);
  const isNegative = useAddExpenseStore((s) => s.isNegative);
  const participants = useAddExpenseStore((s) => s.participants);
  const group = useAddExpenseStore((s) => s.group);
  const currency = useAddExpenseStore((s) => s.currency);
  const category = useAddExpenseStore((s) => s.category);
  const description = useAddExpenseStore((s) => s.description);
  const isFileUploading = useAddExpenseStore((s) => s.isFileUploading);
  const amtStr = useAddExpenseStore((s) => s.amountStr);
  const expenseDate = useAddExpenseStore((s) => s.expenseDate);
  const isExpenseSettled = useAddExpenseStore((s) => s.canSplitScreenClosed);
  const paidBy = useAddExpenseStore((s) => s.paidBy);
  const splitType = useAddExpenseStore((s) => s.splitType);
  const fileKey = useAddExpenseStore((s) => s.fileKey);
  const currentUser = useAddExpenseStore((s) => s.currentUser);
  const splitShares = useAddExpenseStore((s) => s.splitShares);
  const transactionId = useAddExpenseStore((s) => s.transactionId);
  const cronExpression = useAddExpenseStore((s) => s.cronExpression);
  const multipleTransactions = useAddExpenseStore((s) => s.multipleTransactions);
  const [previousCurrency, setPreviousCurrency] = React.useState<CurrencyCode | null>(null);

  const { t, displayName, generateSplitDescription, getCurrencyHelpersCached } =
    useTranslationWithUtils();

  const {
    setCurrency,
    setCategory,
    setDescription,
    setAmount,
    setAmountStr,
    resetState,
    setExpenseDate,
    setMultipleTransactions,
    setIsTransactionLoading,
    setSingleTransaction,
    setCronExpression,
  } = useAddExpenseStore((s) => s.actions);

  const apiUtils = api.useUtils();
  const addExpenseMutation = api.expense.addOrEditExpense.useMutation({
    onSuccess: () => apiUtils.expense.invalidate(),
  });
  const updateProfile = api.user.updateUserDetail.useMutation();
  const { update } = useSession();

  const onCurrencyPick = useCallback(
    (newCurrency: CurrencyCode | null) => {
      if (!newCurrency) {
        return;
      }

      updateProfile.mutate({ currency: newCurrency });

      if (isExpression(amtStr)) {
        // The new currency has a different minor-unit scale; update the amount and splits from the expression.
        const result = getCurrencyHelpersCached(newCurrency).evaluateExpressionInput(amtStr);
        setAmountStr(result.strValue);
        setAmount(result.bigIntValue);
        setPreviousCurrency(null);
      } else {
        setPreviousCurrency(currency);
      }
      setCurrency(newCurrency);
    },
    [
      amtStr,
      currency,
      getCurrencyHelpersCached,
      setAmount,
      setAmountStr,
      setCurrency,
      updateProfile,
    ],
  );

  const router = useRouter();

  const onUpdateAmount = useCallback(
    ({ strValue, bigIntValue }: { strValue?: string; bigIntValue?: bigint }) => {
      if (strValue !== undefined) {
        setAmountStr(strValue);
      }
      if (bigIntValue !== undefined) {
        setAmount(bigIntValue);
      }
      setPreviousCurrency(null);
    },
    [setAmount, setAmountStr],
  );

  const addExpense = useCallback(async () => {
    if (!paidBy) {
      return;
    }

    if (0n === amount) {
      return;
    }

    setMultipleTransactions([]);
    setIsTransactionLoading(false);

    const sign = isNegative ? -1n : 1n;

    try {
      await addExpenseMutation.mutateAsync(
        [
          {
            name: description,
            initialComment: expenseId ? undefined : initialComment,
            currency,
            amount: amount * sign,
            groupId: group?.id ?? null,
            splitType,
            participants: participants.map((p) => ({
              userId: p.id,
              amount: (p.amount ?? 0n) * sign,
            })),
            paidBy: paidBy.id,
            category,
            fileKey,
            expenseDate,
            expenseId,
            transactionId,
            cronExpression: cronExpression ? cronToBackend(cronExpression) : undefined,
          },
        ],
        {
          onSuccess: (d) => {
            if (d) {
              useRecentCurrencyStore.getState().addToRecentCurrencies(currency);
              if (multipleTransactions.length > 0) {
                const allTransactions = [...multipleTransactions];
                const transactionToAdd = allTransactions.pop();
                if (transactionToAdd) {
                  setMultipleTransactions(allTransactions);
                  setSingleTransaction(transactionToAdd);
                  setInitialComment('');
                  setShowInitialComment(false);
                }
                return;
              } else {
                const id = d.length > 0 ? d[0]?.id : expenseId;

                let navPromise: () => Promise<any> = () => Promise.resolve(true);

                const { friendId, groupId } = router.query;

                if (isStringQueryParam(friendId) && friendId && !groupId) {
                  navPromise = () => router.push(`/balances/${friendId}/expenses/${id}`);
                } else if (isStringQueryParam(groupId) && groupId) {
                  navPromise = () => router.push(`/groups/${groupId}/expenses/${id}`);
                } else {
                  navPromise = () => router.push(`/expenses/${id}?keepAdding=1`);
                }

                if (expenseId) {
                  navPromise = async () => router.back();
                }

                navPromise()
                  .then(() =>
                    update((session: any) => ({
                      ...session,
                      user: {
                        ...(session?.user ?? {}),
                        currency,
                      },
                    })),
                  )
                  .catch(console.error);
              }
            }
          },
        },
      );
    } catch (error) {
      console.error(error);
      if (error instanceof TRPCClientError && error.data?.zodError) {
        toast.error(t('errors.expense_invalid_input'));
      } else if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error(t('errors.expense_submission_failed'));
      }
    }
  }, [
    initialComment,
    description,
    currency,
    isNegative,
    amount,
    participants,
    category,
    expenseDate,
    expenseId,
    router,
    addExpenseMutation,
    group,
    paidBy,
    splitType,
    fileKey,
    setMultipleTransactions,
    transactionId,
    setIsTransactionLoading,
    cronExpression,
    multipleTransactions,
    setSingleTransaction,
    t,
    update,
  ]);

  const handleDescriptionChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setDescription(e.target.value ?? '');
    },
    [setDescription],
  );

  const clearTransaction = useCallback(() => {
    resetState();
    setInitialComment('');
    setShowInitialComment(false);
    setMultipleTransactions([]);
  }, [resetState, setMultipleTransactions]);

  const onConvertAmount: React.ComponentProps<typeof CurrencyConversion>['onSubmit'] = useCallback(
    ({ amount: absAmount, rate }) => {
      if (!previousCurrency) {
        return;
      }

      const targetAmount =
        (absAmount >= 0n ? 1n : -1n) *
        currencyConversion({
          amount: absAmount,
          rate,
          from: previousCurrency,
          to: currency,
        });
      setAmount(targetAmount);
      setAmountStr(getCurrencyHelpersCached(currency).toUIString(targetAmount, false, true));
      setPreviousCurrency(null);
    },
    [setAmount, setAmountStr, currency, getCurrencyHelpersCached, previousCurrency],
  );

  const currencyConversionComponent = React.useMemo(() => {
    if (currency === previousCurrency || previousCurrency === null || !amount || 0n === amount) {
      return null;
    }

    return (
      <CurrencyConversion
        onSubmit={onConvertAmount}
        amount={amount}
        currency={previousCurrency}
        editingTargetCurrency={currency}
      >
        <Button size="icon" variant="secondary" className="tap-area size-8">
          <CurrencyConversionIcon className="size-4" />
        </Button>
      </CurrencyConversion>
    );
  }, [amount, currency, onConvertAmount, previousCurrency]);

  const onBackButtonPress = useCallback(() => {
    router.back();
  }, [router]);

  const canSave =
    !addExpenseMutation.isPending &&
    Boolean(amount) &&
    '' !== description &&
    !isFileUploading &&
    isExpenseSettled;

  return (
    <div className="flex flex-col gap-4">
      <div className="glass-header sticky top-0 z-20 -mx-4 px-4 pt-[env(safe-area-inset-top)]">
        <div className="grid min-h-14 grid-cols-[minmax(min-content,1fr)_minmax(0,auto)_minmax(min-content,1fr)] items-center gap-2">
          <Button
            variant="ghost"
            className="text-primary h-11 justify-self-start px-0 text-base font-normal"
            onClick={onBackButtonPress}
          >
            {t('actions.cancel')}
          </Button>
          <h1 className="min-w-0 text-center text-base leading-tight font-semibold [overflow-wrap:anywhere] hyphens-auto max-[359px]:text-[15px]">
            {expenseId ? t('actions.edit_expense') : t('actions.add_expense')}
          </h1>
          <Button
            className="disabled:bg-secondary disabled:text-muted-foreground h-11 justify-self-end rounded-full px-5 text-base disabled:opacity-100 max-[359px]:px-3"
            loading={addExpenseMutation.isPending || isFileUploading}
            disabled={!canSave}
            onClick={addExpense}
          >
            {t('actions.save')}
          </Button>
        </div>
      </div>
      <UserInput isEditing={Boolean(expenseId)} />
      {showFriends || (1 === participants.length && !group) ? (
        <SelectUserOrGroup enableSendingInvites={enableSendingInvites} />
      ) : (
        <>
          <div className="bg-card divide-y overflow-hidden rounded-2xl">
            <div className="flex items-center gap-3 px-4 py-3">
              <CurrencyPicker currentCurrency={currency} onCurrencyPick={onCurrencyPick} />
              <CurrencyInput
                placeholder="0"
                aria-label={t('expense_details.add_expense_details.amount_placeholder')}
                currency={currency}
                strValue={amtStr}
                allowExpressions
                allowNegative
                hideSymbol
                onValueChange={onUpdateAmount}
                rightIcon={currencyConversionComponent}
                className={cn(
                  'placeholder:text-muted-foreground/40 h-14 border-0 bg-transparent pl-0 text-right font-bold tracking-tight tabular-nums placeholder:text-[2.75rem] focus-visible:ring-0',
                  !currencyConversionComponent && 'pr-0',
                  amountFontSize(amtStr),
                )}
                autoFocus
              />
            </div>
            <div className="flex items-center gap-3 px-4 py-2">
              <CategoryPicker category={category} onCategoryPick={setCategory} />
              <Input
                placeholder={t('expense_details.add_expense_details.description_placeholder')}
                value={description}
                onChange={handleDescriptionChange}
                className="border-0 bg-transparent px-0 text-[17px] focus-visible:ring-0"
              />
            </div>
          </div>

          <div className="bg-card divide-y overflow-hidden rounded-2xl">
            <PayerSelectionForm>
              <Button variant="ghost" className={rowClassName}>
                <Wallet className={rowIconClassName} />
                {t(`ui.expense.${isNegative ? 'received_by' : 'paid_by'}`)}
                <span className="text-muted-foreground ml-auto min-w-0 truncate">
                  {paidBy?.id === currentUser?.id
                    ? t(`ui.expense.${isNegative ? 'recipient' : 'payer'}.current_user`)
                    : displayName(paidBy)}
                </span>
                <ChevronRight className="text-muted-foreground size-4 shrink-0 opacity-60" />
              </Button>
            </PayerSelectionForm>
            <SplitExpenseForm>
              <Button variant="ghost" className={rowClassName} disabled={!amount}>
                <Users className={rowIconClassName} />
                <span className="min-w-0 truncate first-letter:uppercase">
                  {generateSplitDescription(
                    splitType,
                    participants,
                    splitShares,
                    paidBy,
                    currentUser,
                    isNegative,
                  )}
                </span>
                <ChevronRight className="text-muted-foreground ml-auto size-4 shrink-0 opacity-60" />
              </Button>
            </SplitExpenseForm>
          </div>

          <div className="bg-card divide-y overflow-hidden rounded-2xl">
            <div className="flex min-h-13 items-center justify-between px-4">
              <DateSelector
                mode="single"
                required
                selected={expenseDate}
                onSelect={setExpenseDate}
              />
              <UploadFile />
            </div>
            {!expenseId && (
              <div>
                <Button
                  variant="ghost"
                  className={rowClassName}
                  aria-expanded={showInitialComment}
                  aria-controls="initial-expense-comment"
                  onClick={() => setShowInitialComment(!showInitialComment)}
                >
                  <MessageSquare
                    className={cn(rowIconClassName, initialComment.trim() && 'text-primary')}
                  />
                  {t('comments.initial_label')}
                </Button>
                {showInitialComment && (
                  <div className="px-4 pb-4">
                    <MultilineInput
                      id="initial-expense-comment"
                      aria-label={t('comments.initial_label')}
                      value={initialComment}
                      onChange={(event) => setInitialComment(event.target.value)}
                      maxLength={5000}
                      placeholder={t('comments.initial_placeholder')}
                      autoFocus
                    />
                  </div>
                )}
              </div>
            )}
            {!recurrence && (
              <RecurrenceInput>
                <Button variant="ghost" className={rowClassName}>
                  <RefreshCcwDot
                    className={cn(rowIconClassName, cronExpression && 'text-primary')}
                  />
                  {t('recurrence.title')}
                </Button>
              </RecurrenceInput>
            )}
            {expenseId && recurrence && (
              <EditRecurrenceDialog
                recurrenceId={recurrence.id}
                currentSchedule={cronExpression || recurrence.schedule}
                onScheduleChange={setCronExpression}
              >
                <Button variant="ghost" className={rowClassName}>
                  <RefreshCcwDot className={cn(rowIconClassName, 'text-primary')} />
                  {t('recurrence.title')}
                </Button>
              </EditRecurrenceDialog>
            )}
            {(bankConnectionEnabled || transactionId) && (
              <div className="flex">
                <AddBankTransactions bankConnectionEnabled={bankConnectionEnabled}>
                  <Button variant="ghost" className={rowClassName}>
                    <Landmark className={cn(rowIconClassName, transactionId && 'text-primary')} />
                    {t('expense_details.bank_transactions')}
                  </Button>
                </AddBankTransactions>
                {transactionId && (
                  <Button
                    variant="ghost"
                    className="size-13 shrink-0 p-0 text-red-500"
                    aria-label={t('expense_details.clear')}
                    onClick={clearTransaction}
                  >
                    <X className="size-5" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
