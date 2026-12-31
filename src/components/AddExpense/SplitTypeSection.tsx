import { SplitType } from '@prisma/client';
import { clsx } from 'clsx';
import {
  Check,
  Divide,
  Equal,
  EqualNot,
  type LucideIcon,
  Minus,
  Percent,
  Plus,
  X,
} from 'lucide-react';
import React, {
  type ChangeEvent,
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';

import { type Participant, useAddExpenseStore } from '~/store/addStore';
import { BigMath } from '~/utils/numbers';

import { type TFunction, useTranslation } from 'next-i18next';
import type { CurrencyCode } from '~/lib/currency';
import { cn } from '~/lib/utils';
import { EntityAvatar } from '../ui/avatar';
import { CurrencyInput } from '../ui/currency-input';
import { AppDrawer, AppDrawerClose } from '../ui/drawer';
import { Input } from '../ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Button } from '../ui/button';

export const PayerSelectionForm: React.FC<PropsWithChildren> = ({ children }) => {
  const { t } = useTranslationWithUtils();
  const isNegative = useAddExpenseStore((s) => s.isNegative);
  const paidBy = useAddExpenseStore((s) => s.paidBy);
  const participants = useAddExpenseStore((s) => s.participants);

  return (
    <AppDrawer
      trigger={children}
      title={t(`ui.expense.${isNegative ? 'received_by' : 'paid_by'}`)}
      className="h-auto max-h-[80vh] min-h-[40vh]"
      shouldCloseOnAction
    >
      <div className="bg-card flex flex-col overflow-hidden rounded-2xl">
        {participants.map((participant) => (
          <PayerRow key={participant.id} p={participant} isPaying={participant.id === paidBy?.id} />
        ))}
      </div>
    </AppDrawer>
  );
};

const PayerRow = ({ p, isPaying }: { p: Participant; isPaying: boolean }) => {
  const { displayName } = useTranslationWithUtils();
  const currentUser = useAddExpenseStore((s) => s.currentUser);
  const { setPaidBy } = useAddExpenseStore((s) => s.actions);

  const onClick = useCallback(() => setPaidBy(p), [p, setPaidBy]);

  return (
    <AppDrawerClose
      className="active:bg-accent row-sep flex min-h-14 items-center justify-between px-4 text-left"
      onClick={onClick}
    >
      <div className="flex min-w-0 items-center gap-3">
        <EntityAvatar entity={p} size={40} />
        <p className="truncate">{displayName(p, currentUser?.id)}</p>
      </div>
      {isPaying ? <Check className="text-primary size-5" /> : null}
    </AppDrawerClose>
  );
};

export const SplitExpenseForm: React.FC<
  PropsWithChildren<{
    allowedSplitTypes?: readonly SplitType[];
    /** A default split has no expense yet, so there are no amounts to show. */
    hideAmounts?: boolean;
    onSave?: () => void;
    onOpenChange?: (open: boolean) => void;
    onTriggerClick?: () => void;
  }>
> = ({
  children,
  allowedSplitTypes,
  hideAmounts = false,
  onSave,
  onOpenChange,
  onTriggerClick,
}) => {
  const { t } = useTranslation();
  const splitType = useAddExpenseStore((s) => s.splitType);
  const { setSplitType, setSplitShare } = useAddExpenseStore((s) => s.actions);
  const participants = useAddExpenseStore((s) => s.participants);
  const splitShares = useAddExpenseStore((s) => s.splitShares);
  const canSplitScreenClosed = useAddExpenseStore((s) => s.canSplitScreenClosed);
  const splitScreenOpen = useAddExpenseStore((s) => s.splitScreenOpen);

  const { setSplitScreenOpen } = useAddExpenseStore((s) => s.actions);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      setSplitScreenOpen(open);
      onOpenChange?.(open);
    },
    [onOpenChange, setSplitScreenOpen],
  );

  const splitProps = useMemo(
    () =>
      allowedSplitTypes?.length
        ? SPLIT_OPTIONS.filter((option) => allowedSplitTypes.includes(option.splitType))
        : SPLIT_OPTIONS,
    [allowedSplitTypes],
  );

  const onTabChange = useCallback(
    (value: string) => {
      const selectedSplitType = splitProps.find((props) => props.splitType === value)?.splitType;
      if (!selectedSplitType) {
        return;
      }

      // One share each is a valid starting point, unlike none at all.
      if (
        SplitType.SHARE === selectedSplitType &&
        participants.every((p) => !splitShares[p.id]?.[SplitType.SHARE])
      ) {
        participants.forEach((p) => setSplitShare(SplitType.SHARE, p.id, ONE_SHARE));
      }
      setSplitType(selectedSplitType);
    },
    [participants, setSplitShare, setSplitType, splitProps, splitShares],
  );

  const activeSplitType = splitProps.some((props) => props.splitType === splitType)
    ? splitType
    : (splitProps[0]?.splitType ?? SplitType.EQUAL);

  useEffect(() => {
    if (activeSplitType !== splitType) {
      setSplitType(activeSplitType);
    }
  }, [activeSplitType, setSplitType, splitType]);

  return (
    <AppDrawer
      trigger={children}
      onTriggerClick={onTriggerClick}
      title={t('expense_details.add_expense_details.split_type_section.title')}
      className="h-[85vh] lg:h-[70vh]"
      shouldCloseOnAction
      dismissible={canSplitScreenClosed}
      actionTitle={t('actions.save')}
      actionOnClick={onSave}
      actionDisabled={!canSplitScreenClosed}
      open={splitScreenOpen}
      onOpenChange={handleOpenChange}
    >
      <Tabs value={activeSplitType} className="mx-auto w-full" onValueChange={onTabChange}>
        <TabsList className="grid h-auto w-full auto-cols-fr grid-flow-col">
          {splitProps.map(({ splitType: itemSplitType, iconComponent: Icon }) => (
            <TabsTrigger
              key={itemSplitType}
              value={itemSplitType}
              className="h-13 min-w-0 flex-col gap-1 px-0.5 text-[10px] min-[360px]:text-[11px]"
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              <span className="w-full truncate leading-tight">
                {t(
                  `expense_details.add_expense_details.split_type_section.types.${itemSplitType.toLowerCase()}.title`,
                )}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        {splitProps.map((props) => (
          <TabsContent key={props.splitType} value={props.splitType}>
            <SplitSection {...props} hideAmounts={hideAmounts} />
          </TabsContent>
        ))}
      </Tabs>
    </AppDrawer>
  );
};

interface SplitSectionProps {
  splitType: SplitType;
  iconComponent: LucideIcon;
}

const ONE_SHARE = 100n;
const FULL_PERCENTAGE = 10000n;

const SPLIT_OPTIONS: SplitSectionProps[] = [
  { splitType: SplitType.EQUAL, iconComponent: Equal },
  { splitType: SplitType.EXACT, iconComponent: EqualNot },
  { splitType: SplitType.PERCENTAGE, iconComponent: Percent },
  { splitType: SplitType.SHARE, iconComponent: Divide },
  { splitType: SplitType.ADJUSTMENT, iconComponent: Plus },
];

const isCurrencySplit = (splitType: SplitType) =>
  SplitType.EXACT === splitType || SplitType.ADJUSTMENT === splitType;

const getSummary = (
  t: TFunction,
  splitType: SplitType,
  amount: bigint,
  totalShares: bigint,
  participantCount: number,
  toUIString: (val: unknown, signed?: boolean) => string,
): string => {
  const key = 'expense_details.add_expense_details.split_type_section.types';
  switch (splitType) {
    case SplitType.PERCENTAGE:
      return `${t(`${key}.percentage.remaining`)} ${Number(FULL_PERCENTAGE - totalShares) / 100}%`;
    case SplitType.EXACT:
      return `${t(`${key}.exact.remaining`)} ${toUIString(amount - totalShares, true)}`;
    case SplitType.SHARE:
      return 0n < totalShares
        ? t(`${key}.share.per_share`, { amount: toUIString((amount * ONE_SHARE) / totalShares) })
        : `${t(`${key}.share.total_shares`)} 0`;
    case SplitType.ADJUSTMENT:
      return totalShares > amount || 0 === participantCount
        ? `${t(`${key}.adjustment.remaining_to_split_equally`)}: ${toUIString(amount - totalShares, true)}`
        : t(`${key}.adjustment.equal_part`, {
            amount: toUIString((amount - totalShares) / BigInt(participantCount)),
          });
    default:
      return `${toUIString(0n < totalShares ? amount / totalShares : 0n)} ${t(`${key}.equal.per_person`)}`;
  }
};

/** Between 0 and 1. */
const filledPart = (value: bigint, target: bigint) =>
  0n < target ? Math.min(Number((value * 1000n) / target) / 1000, 1) : 0;

const SplitSection: React.FC<SplitSectionProps & { hideAmounts: boolean }> = ({
  splitType,
  hideAmounts,
}) => {
  const participants = useAddExpenseStore((s) => s.participants);
  const totalShares = useAddExpenseStore((s) =>
    s.participants.reduce(
      (acc, p) =>
        acc + (s.splitShares[p.id]?.[s.splitType] ?? (s.splitType === SplitType.EQUAL ? 1n : 0n)),
      0n,
    ),
  );
  const allSelected = useAddExpenseStore((s) =>
    s.participants.every((p) => 0n !== s.splitShares[p.id]?.[s.splitType]),
  );
  const currency = useAddExpenseStore((s) => s.currency);
  const { t, getCurrencyHelpersCached } = useTranslationWithUtils();
  const { toUIString } = getCurrencyHelpersCached(currency);
  const amount = useAddExpenseStore((s) => s.amount);
  const canSplitScreenClosed = useAddExpenseStore((s) => s.canSplitScreenClosed);
  const splitShares = useAddExpenseStore((s) => s.splitShares);
  const { setSplitShare, splitRemainingAmount } = useAddExpenseStore((s) => s.actions);

  const isEqual = SplitType.EQUAL === splitType;
  const hasTarget = SplitType.EXACT === splitType || SplitType.PERCENTAGE === splitType;
  const splitTarget = SplitType.PERCENTAGE === splitType ? FULL_PERCENTAGE : amount;
  // An unfinished split is not a mistake yet: the remainder and the bar already say what is missing.
  const isUnfinished = hasTarget && totalShares < splitTarget;
  const isInvalid = !canSplitScreenClosed && !isUnfinished;

  const selectAll = useCallback(() => {
    participants.forEach((p) => {
      setSplitShare(splitType, p.id, allSelected ? 0n : 1n);
    });
  }, [participants, setSplitShare, splitType, allSelected]);

  const onToggleBoolean = useCallback(
    (userId: number) => {
      setSplitShare(splitType, userId, 0n === splitShares[userId]?.[splitType] ? 1n : 0n);
    },
    [setSplitShare, splitType, splitShares],
  );

  return (
    <div className="mt-4 flex flex-col gap-4">
      <p className="text-muted-foreground text-center text-[13px] text-balance">
        {t(
          `expense_details.add_expense_details.split_type_section.types.${splitType.toLowerCase()}.description`,
        )}
      </p>
      {hideAmounts && !hasTarget ? null : (
        <p
          className={cn(
            isInvalid ? 'text-red-500' : 'text-foreground',
            'text-center text-xl font-semibold break-words tabular-nums',
          )}
        >
          {getSummary(t, splitType, amount, totalShares, participants.length, toUIString)}
        </p>
      )}
      {hasTarget && (
        <>
          <div className="bg-muted h-1.5 overflow-hidden rounded-full" aria-hidden>
            <div
              className={cn(
                'h-full origin-left rounded-full transition-transform duration-200',
                isInvalid ? 'bg-red-500' : 'bg-primary',
              )}
              style={{ transform: `scaleX(${filledPart(totalShares, splitTarget)})` }}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="mx-auto w-fit"
            disabled={splitTarget <= totalShares || 0 === participants.length}
            onClick={splitRemainingAmount}
          >
            {t('expense_details.add_expense_details.split_type_section.split_remaining')}
          </Button>
        </>
      )}
      {isInvalid ? (
        <p role="alert" className="text-center text-xs text-red-500">
          {t('errors.invalid_split')}
        </p>
      ) : null}
      {isEqual && (
        <Button
          variant="outline"
          className="text-muted-foreground mx-auto h-9 w-fit gap-2 rounded-full px-4"
          onClick={selectAll}
        >
          {allSelected ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}
          <span className="text-sm">{t('actors.all')}</span>
        </Button>
      )}
      <div className="bg-card overflow-hidden rounded-2xl">
        {participants.map((p) => (
          <ParticipantRow
            key={p.id}
            p={p}
            share={splitShares[p.id]?.[splitType]}
            currency={currency}
            onToggleBoolean={onToggleBoolean}
            splitType={splitType}
            hideAmounts={hideAmounts}
          />
        ))}
      </div>
    </div>
  );
};

const ParticipantRow: React.FC<{
  p: Participant;
  share?: bigint;
  currency: CurrencyCode;
  onToggleBoolean: (userId: number) => void;
  splitType: SplitType;
  hideAmounts: boolean;
}> = ({ p, share, currency, onToggleBoolean, splitType, hideAmounts }) => {
  const isBoolean = SplitType.EQUAL === splitType;
  const isCurrency = isCurrencySplit(splitType);
  const { setSplitShare } = useAddExpenseStore((s) => s.actions);
  const onClick = useCallback(() => {
    if (isBoolean) {
      onToggleBoolean(p.id);
    }
  }, [isBoolean, onToggleBoolean, p.id]);

  const { getCurrencyHelpersCached } = useTranslationWithUtils();
  const { t, displayName } = useTranslationWithUtils();
  const { toUIString } = getCurrencyHelpersCached(currency);
  const formattedShare = isCurrency
    ? toUIString(share ?? 0n)
    : share
      ? (Number(share) / 100).toString()
      : '';

  const [shareStr, setShareStr] = React.useState(formattedShare);
  const [previousShare, setPreviousShare] = React.useState(share);

  if (previousShare !== share) {
    setPreviousShare(share);
    setShareStr(formattedShare);
  }

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { value, valueAsNumber } = e.target;
    // Percentages and shares are both kept in hundredths, whatever the currency is.
    const hundredths = valueAsNumber * 100;
    const nextShare = Number.isFinite(hundredths) ? BigInt(Math.round(Math.abs(hundredths))) : 0n;
    setShareStr(value);
    setPreviousShare(nextShare);
    setSplitShare(splitType, p.id, nextShare);
  };

  const onCurrencyInputValueChange = React.useCallback(
    ({ strValue, bigIntValue }: { strValue?: string; bigIntValue?: bigint }) => {
      if (strValue !== undefined) {
        setShareStr(strValue);
      }
      if (bigIntValue !== undefined) {
        setPreviousShare(bigIntValue);
        setSplitShare(splitType, p.id, bigIntValue);
      }
    },
    [p.id, setSplitShare, splitType],
  );

  const stepShare = (delta: bigint) =>
    setSplitShare(splitType, p.id, BigMath.max((share ?? 0n) + delta, 0n));
  const name = displayName(p);

  return (
    <div
      className={clsx(
        'row-sep flex min-h-15 items-center justify-between gap-2 px-4 py-2',
        isBoolean && 'cursor-pointer',
      )}
      onClick={onClick}
    >
      <UserAndAmount user={p} currency={currency} splitType={splitType} hideAmount={hideAmounts} />
      {isBoolean ? (
        0n !== share ? (
          <Check className="text-primary size-5" />
        ) : null
      ) : isCurrency ? (
        <div className="flex w-32 shrink-0 items-center gap-1.5">
          {SplitType.ADJUSTMENT === splitType && (
            <Plus className="text-primary size-4 shrink-0" aria-hidden />
          )}
          <CurrencyInput
            aria-label={name}
            strValue={shareStr}
            currency={currency}
            className="bg-secondary border-0 text-right text-base"
            onValueChange={onCurrencyInputValueChange}
          />
        </div>
      ) : SplitType.SHARE === splitType ? (
        <div className="bg-secondary flex shrink-0 items-center rounded-xl">
          <Button
            type="button"
            variant="ghost"
            className="size-11 shrink-0 rounded-xl p-0"
            aria-label={`${name}: −1`}
            disabled={!share}
            onClick={() => stepShare(-ONE_SHARE)}
          >
            <Minus className="size-4" />
          </Button>
          <div className="w-9">
            <Input
              aria-label={`${name}: ${t('expense_details.add_expense_details.split_type_section.types.share.title')}`}
              type="number"
              value={shareStr}
              inputMode="decimal"
              className="border-0 bg-transparent px-0 text-center text-lg font-semibold"
              placeholder="0"
              min={0}
              step={1}
              onChange={onInputChange}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            className="size-11 shrink-0 rounded-xl p-0"
            aria-label={`${name}: +1`}
            onClick={() => stepShare(ONE_SHARE)}
          >
            <Plus className="size-4" />
          </Button>
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-2">
          <Input
            aria-label={`${name}: %`}
            type="number"
            value={shareStr}
            inputMode="decimal"
            className="bg-secondary w-20 border-0 text-right text-lg"
            placeholder="0"
            min={0}
            step={0.01}
            onChange={onInputChange}
          />
          <span className="text-muted-foreground" aria-hidden>
            %
          </span>
        </div>
      )}
    </div>
  );
};

const UserAndAmount: React.FC<{
  user: Participant;
  currency: CurrencyCode;
  splitType: SplitType;
  hideAmount: boolean;
}> = ({ user, currency, splitType, hideAmount }) => {
  const canSplitScreenClosed = useAddExpenseStore((s) => s.canSplitScreenClosed);
  const paidBy = useAddExpenseStore((s) => s.paidBy);
  const amount = useAddExpenseStore((s) => s.amount);
  const currentUser = useAddExpenseStore((s) => s.currentUser);

  const { getCurrencyHelpersCached, displayName } = useTranslationWithUtils();
  const { toUIString } = getCurrencyHelpersCached(currency);

  const shareAmount = paidBy?.id === user.id ? (user.amount ?? 0n) - amount : user.amount;

  return (
    <div className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
      <EntityAvatar entity={user} size={40} />
      <div className="flex min-w-0 flex-col">
        <p className="line-clamp-2 leading-tight break-words">
          {displayName(user, currentUser?.id)}
        </p>
        <p
          className={cn(
            // With exact amounts it would only repeat the field next to it.
            (hideAmount || !canSplitScreenClosed || SplitType.EXACT === splitType) && 'hidden',
            'text-muted-foreground text-sm [overflow-wrap:anywhere] tabular-nums max-[359px]:text-xs max-[359px]:tracking-tight',
          )}
        >
          {paidBy && 0n < (shareAmount ?? 0n) ? '-' : ''}
          {toUIString(shareAmount)}
        </p>
      </div>
    </div>
  );
};
