import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback } from 'react';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { api } from '~/utils/api';
import { EntityAvatar } from '../ui/avatar';
import { ConvertibleBalance } from './ConvertibleBalance';

const emptyBalances: { currency: string; amount: bigint }[] = [];

export const BalanceEntry: React.FC<{
  entity: { name?: string | null; image?: string | null; email?: string | null };
  balances?: { currency: string; amount: bigint }[];
  id: number;
}> = ({ entity, balances = emptyBalances, id }) => {
  const { displayName } = useTranslationWithUtils();
  const router = useRouter();

  const currentRoute = router.pathname;

  // Only the currency picker opts out of navigation; the amount itself opens the entry.
  const onAmountClick = useCallback((e: React.MouseEvent<HTMLElement>) => {
    if (e.target instanceof Element && e.target.closest('button, [role="dialog"]')) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  const utils = api.useUtils();
  // A finger rests about 100 ms before the tap counts, enough to have the data under way.
  const onPointerDown = useCallback(() => {
    if ('/groups' === currentRoute) {
      utils.group.getGroupDetails.prefetch({ groupId: id }).catch(console.error);
    } else if ('/balances' === currentRoute) {
      utils.user.getFriend.prefetch({ friendId: id }).catch(console.error);
      utils.user.getBalancesWithFriend.prefetch({ friendId: id }).catch(console.error);
    }
  }, [currentRoute, id, utils]);

  return (
    <Link
      onPointerDown={onPointerDown}
      className="active:bg-accent row-sep flex min-h-[4.25rem] items-center justify-between gap-3 px-4 py-2.5"
      href={`${currentRoute}/${id}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <EntityAvatar
          entity={{ ...entity, id }}
          size={40}
          kind={'/groups' === currentRoute ? 'group' : 'person'}
        />
        <div className="text-foreground truncate text-[17px]">{displayName(entity)}</div>
      </div>
      <div className="shrink-0 text-right" onClick={onAmountClick}>
        <ConvertibleBalance
          withText
          balances={balances}
          entityId={id}
          className="text-[17px] font-semibold"
        />
      </div>
    </Link>
  );
};
