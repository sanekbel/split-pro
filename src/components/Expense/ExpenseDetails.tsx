import { isSameDay } from 'date-fns';
import { type User as NextUser } from 'next-auth';
import { Trans } from 'next-i18next';

import type { inferRouterOutputs } from '@trpc/server';
import { Landmark, Merge, PencilIcon, Users } from 'lucide-react';
import Link from 'next/link';
import React, { type ComponentProps, useCallback } from 'react';
import { toast } from 'sonner';

import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { isCurrencyCode } from '~/lib/currency';
import { getParticipantShare, hasShareBreakdown } from '~/lib/expenseShare';
import type { ExpenseRouter } from '~/server/api/routers/expense';
import { useAddExpenseStore } from '~/store/addStore';
import { api } from '~/utils/api';

import { CurrencyConversion } from '../Friend/CurrencyConversion';
import { EntityAvatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { CategoryTile } from '../ui/categoryIcons';
import { ExpenseComments } from './ExpenseComments';
import { Receipt } from './Receipt';
import { RecurrencePreview } from './RecurrencePreview';
import { SettleUpDrawer } from '../Settlement/SettleUpDrawer';

type ExpenseDetailsOutput = NonNullable<inferRouterOutputs<ExpenseRouter>['getExpenseDetails']>;

const participantRowClassName =
  'row-sep text-muted-foreground flex min-h-[4.25rem] flex-wrap items-center content-center gap-x-1.5 py-2.5 pr-4 pl-[4.25rem] text-[15px]';
const participantLinkClassName =
  'text-foreground mr-1 inline-flex max-w-full min-w-0 items-center font-medium';
// Out of the text flow, so that a wrapped amount lines up with the name.
const participantAvatarClassName = 'absolute top-1/2 left-4 -translate-y-1/2';

interface ExpenseDetailsProps {
  user: NextUser;
  expense: ExpenseDetailsOutput;
}

const ExpenseDetails: React.FC<ExpenseDetailsProps> = ({ user, expense }) => {
  const { displayName, toUIDate, t, getCurrencyHelpersCached } = useTranslationWithUtils();

  const { toUIString } = getCurrencyHelpersCached(expense.currency);
  const showShareBreakdown = hasShareBreakdown(expense);

  return (
    <>
      <div className="bg-card flex items-start justify-between gap-2 rounded-2xl p-5">
        <div className="flex min-w-0 items-start gap-4">
          <CategoryTile
            category={expense.category}
            className="size-12 rounded-2xl"
            iconClassName="size-6"
          />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex w-full items-center gap-2">
              <p className="min-w-0 text-[17px] font-medium break-words">{expense.name}</p>
              {expense.transactionId && <Landmark className="text-positive h-4 w-4" />}
            </div>
            <p className="mb-1 text-[2rem] leading-tight font-bold tracking-tight tabular-nums">
              {toUIString(expense.amount)}
            </p>
            {!isSameDay(expense.expenseDate, expense.createdAt) ? (
              <p className="text-muted-foreground text-[13px]">
                {toUIDate(expense.expenseDate, { year: true })}
              </p>
            ) : null}
            {expense.updatedByUser ? (
              <p className="text-muted-foreground text-[13px]">
                {t('expense_metadata.edited_by', {
                  actor: expense.updatedByUser.id === user.id ? 'you' : 'other',
                  user: displayName(expense.updatedByUser),
                  date: toUIDate(expense.updatedAt, { year: true }),
                })}
              </p>
            ) : null}
            {expense.deletedByUser ? (
              <p className="text-negative text-sm">
                {t('expense_metadata.deleted_by', {
                  actor: expense.deletedByUser.id === user.id ? 'you' : 'other',
                  user: displayName(expense.deletedByUser),
                  date: toUIDate(expense.deletedAt ?? expense.createdAt, { year: true }),
                })}
              </p>
            ) : (
              <p className="text-muted-foreground text-[13px]">
                {t('expense_metadata.added_by', {
                  actor: expense.addedByUser.id === user.id ? 'you' : 'other',
                  user: displayName(expense.addedByUser),
                  date: toUIDate(expense.createdAt, { year: true }),
                })}
              </p>
            )}
            {expense.recurrence ? (
              <Link href="/recurring" className="text-primary text-sm hover:underline">
                <RecurrencePreview schedule={expense.recurrence.job.schedule} />
              </Link>
            ) : null}
            {expense.group ? (
              <Link
                href={`/groups/${expense.group.id}`}
                className="bg-secondary pressable mt-2 flex h-9 max-w-full items-center gap-2 self-start rounded-full px-3 text-sm font-medium"
              >
                <span className="relative shrink-0">
                  <Users className="size-4" />
                  {expense.group.simplifyDebts && (
                    <Merge className="absolute -top-1 -right-1 size-2" />
                  )}
                </span>
                <span className="truncate">{expense.group.name}</span>
              </Link>
            ) : null}
          </div>
        </div>
        <div>{expense.fileKey ? <Receipt fileKey={expense.fileKey} /> : null}</div>
      </div>
      <div className="bg-card mt-4 overflow-hidden rounded-2xl">
        <div className={participantRowClassName}>
          <Trans
            t={t}
            i18nKey={
              0n > expense.amount ? 'expense_participant.received' : 'expense_participant.paid'
            }
            values={{ actor: expense.paidByUser.id === user.id ? 'you' : 'other' }}
            components={{
              person: (
                <Link
                  href={
                    expense.paidByUser.id === user.id
                      ? '/balances'
                      : `/balances/${expense.paidByUser.id}`
                  }
                  className={participantLinkClassName}
                >
                  <span className={participantAvatarClassName}>
                    <EntityAvatar entity={expense.paidByUser} size={40} />
                  </span>
                  <span className="min-w-0 truncate">
                    {displayName(expense.paidByUser, user.id)}
                  </span>
                </Link>
              ),
              amount: (
                <span className="text-foreground font-semibold tabular-nums">
                  {toUIString(expense.amount)}
                </span>
              ),
            }}
          />
        </div>
        {expense.expenseParticipants
          .filter((participant) => 0n !== participant.amount)
          .map((participant) => (
            <ExpenseParticipantEntry
              key={participant.userId}
              participant={participant}
              userId={user.id}
              currency={expense.currency}
              payerShare={
                showShareBreakdown && participant.userId === expense.paidBy
                  ? getParticipantShare(participant, expense)
                  : undefined
              }
            />
          ))}
        {expense.conversionTo && (
          <>
            {expense.conversionTo.expenseParticipants
              .filter((participant) => 0n !== participant.amount)
              .map((participant) => (
                <ExpenseParticipantEntry
                  key={participant.userId}
                  participant={participant}
                  userId={user.id}
                  currency={expense.conversionTo!.currency}
                />
              ))}
          </>
        )}
      </div>
      <ExpenseComments expense={expense} userId={user.id} />
    </>
  );
};

const ExpenseParticipantEntry: React.FC<{
  participant: ExpenseDetailsOutput['expenseParticipants'][number];
  userId: number;
  currency: string;
  /** The payer's own share, shown alongside what they get back. Omitted for everyone else. */
  payerShare?: bigint;
}> = ({ participant, userId, currency, payerShare }) => {
  const { displayName, t, getCurrencyHelpersCached } = useTranslationWithUtils();
  const { toUIString } = getCurrencyHelpersCached(currency);

  const isCurrentUser = userId === participant.userId;
  const isPositive = participant.amount > 0n;
  const amountColorClass = isPositive ? 'text-positive' : 'text-negative';
  const hasPayerShare = undefined !== payerShare && 0n < payerShare;

  const getI18nKey = () => {
    if (hasPayerShare && isPositive) {
      return 'expense_participant.owes_and_gets';
    }
    return isPositive ? 'expense_participant.gets' : 'expense_participant.owes';
  };

  return (
    <div className={participantRowClassName}>
      <Trans
        t={t}
        i18nKey={getI18nKey()}
        values={{ actor: isCurrentUser ? 'you' : 'other' }}
        components={{
          person: (
            <Link
              href={isCurrentUser ? '/balances' : `/balances/${participant.userId}`}
              className={participantLinkClassName}
            >
              <span className={participantAvatarClassName}>
                <EntityAvatar entity={participant.user} size={40} />
              </span>
              <span className="min-w-0 truncate">{displayName(participant.user, userId)}</span>
            </Link>
          ),
          amount: (
            <span className={`${amountColorClass} font-semibold tabular-nums`}>
              {toUIString(participant.amount)}
            </span>
          ),
          share: (
            <span className="text-negative font-semibold tabular-nums">
              {toUIString(payerShare ?? 0n)}
            </span>
          ),
        }}
      />
    </div>
  );
};

export const EditCurrencyConversion: React.FC<{ expense: ExpenseDetailsOutput }> = ({
  expense,
}) => {
  const { setCurrency } = useAddExpenseStore((s) => s.actions);
  const { t } = useTranslationWithUtils();

  const addOrEditCurrencyConversionMutation = api.expense.addOrEditCurrencyConversion.useMutation();
  const apiUtils = api.useUtils();

  const hasConversionTo = Boolean(expense.conversionTo);
  if (!hasConversionTo) {
    toast.error(t('errors.currency_conversion_malformed'));
    console.error(
      'Malformed currency conversion data: no conversionTo present, please report this issue.',
    );
  }

  const onClick = useCallback(() => {
    if (expense.conversionTo && isCurrencyCode(expense.conversionTo.currency)) {
      setCurrency(expense.conversionTo.currency);
    }
  }, [expense, setCurrency]);

  const sender = expense.paidByUser;
  const receiver = expense.expenseParticipants.find((p) => p.userId !== expense.paidBy)?.user;

  const onSubmit: ComponentProps<typeof CurrencyConversion>['onSubmit'] = useCallback(
    async (data) => {
      if (!sender || !receiver) {
        return;
      }
      await addOrEditCurrencyConversionMutation.mutateAsync({
        ...data,
        senderId: sender.id,
        receiverId: receiver.id,
        groupId: expense.groupId,
        expenseId: expense.id,
      });
      await apiUtils.invalidate();
    },
    [addOrEditCurrencyConversionMutation, sender, receiver, expense.groupId, expense.id, apiUtils],
  );

  if (!hasConversionTo || !sender || !receiver || !isCurrencyCode(expense.currency)) {
    return null;
  }

  return (
    <CurrencyConversion
      amount={expense.amount}
      currency={expense.currency}
      onSubmit={onSubmit}
      editingRate={Math.abs(Number(expense.conversionTo?.amount) / Number(expense.amount))}
    >
      <Button
        variant="ghost"
        className="size-11 p-0"
        aria-label={t('actions.edit_expense')}
        onClick={onClick}
      >
        <PencilIcon className="size-5" />
      </Button>
    </CurrencyConversion>
  );
};

export const EditSettlement: React.FC<{ expense: ExpenseDetailsOutput }> = ({ expense }) => {
  const { t } = useTranslationWithUtils();
  const hasReceiver = expense.expenseParticipants.some((p) => p.userId !== expense.paidBy);
  if (!hasReceiver) {
    return null;
  }

  return (
    <SettleUpDrawer
      context={{ kind: 'edit', expense }}
      trigger={
        <Button variant="ghost" className="size-11 p-0" aria-label={t('actions.edit_expense')}>
          <PencilIcon className="size-5" />
        </Button>
      }
    />
  );
};

export default ExpenseDetails;
