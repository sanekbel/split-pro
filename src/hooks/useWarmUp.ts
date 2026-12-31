import { useRouter } from 'next/router';
import { useEffect } from 'react';

import { api } from '~/utils/api';
import { nextPageParam } from '~/utils/pagination';
import { loadSharedPageProps } from '~/utils/pageProps';

const WARM_UP_DELAY_MS = 600;

/** Loads what the other tabs need after the first screen has settled, so they open filled in. */
export const useWarmUp = (enabled: boolean) => {
  const utils = api.useUtils();
  const { locale = 'en' } = useRouter();

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    const timer = setTimeout(() => {
      Promise.all([
        loadSharedPageProps(locale),
        utils.expense.getBalances.prefetch(undefined, { staleTime: Infinity }),
        utils.expense.getCumulatedBalances.prefetch(undefined, { staleTime: Infinity }),
        utils.group.getAllGroupsWithBalances.prefetch(undefined, { staleTime: Infinity }),
        utils.expense.getAllExpenses.prefetchInfinite(
          {},
          { getNextPageParam: nextPageParam, staleTime: Infinity },
        ),
        utils.user.me.prefetch(undefined, { staleTime: Infinity }),
      ]).catch(console.error);
    }, WARM_UP_DELAY_MS);
    return () => clearTimeout(timer);
  }, [enabled, locale, utils]);
};
