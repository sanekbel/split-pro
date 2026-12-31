import { HandCoins, PlusIcon } from 'lucide-react';
import Link from 'next/link';
import React from 'react';

import { Button, type ButtonProps } from '~/components/ui/button';
import { cn } from '~/lib/utils';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';

/** The "Settle up" button, passed as a drawer trigger so it has to forward its props and ref. */
export const SettleUpButton = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, ...props }, ref) => {
    const { t } = useTranslationWithUtils();
    return (
      <Button
        ref={ref}
        variant="secondary"
        className={cn(className, 'min-w-0 flex-1 gap-2 px-2')}
        {...props}
      >
        <HandCoins className="size-4 shrink-0" /> {t('actions.settle_up')}
      </Button>
    );
  },
);
SettleUpButton.displayName = 'SettleUpButton';

/**
 * The action row shared by friend and group pages. On a phone "Add expense" is the "+" of the tab
 * bar, which already knows the group or friend, so only Settle up is left here.
 */
export const EntityActions: React.FC<{
  addExpenseHref: string;
  addExpenseDisabled?: boolean;
  settleUp: React.ReactNode;
}> = ({ addExpenseHref, addExpenseDisabled, settleUp }) => {
  const { t } = useTranslationWithUtils();
  const addExpense = (
    <>
      <PlusIcon className="size-4 shrink-0" /> {t('actions.add_expense')}
    </>
  );

  return (
    <div className="my-4 flex gap-2">
      <Button
        className="hidden min-w-0 flex-1 gap-1 px-2 lg:inline-flex"
        disabled={addExpenseDisabled}
        asChild={!addExpenseDisabled}
      >
        {addExpenseDisabled ? addExpense : <Link href={addExpenseHref}>{addExpense}</Link>}
      </Button>
      {settleUp}
    </div>
  );
};
