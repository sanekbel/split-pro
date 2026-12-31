import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { type CurrencyCode, isCurrencyCode } from '~/lib/currency';

export const MAX_RECENT_CURRENCIES = 3;

interface RecentCurrencyState {
  recentCurrencies: CurrencyCode[];
  addToRecentCurrencies: (currency?: string | null) => void;
}

/** Last used currencies, newest first. Kept in localStorage so that they survive an app restart. */
export const useRecentCurrencyStore = create<RecentCurrencyState>()(
  persist(
    (set) => ({
      recentCurrencies: [],
      addToRecentCurrencies: (currency) => {
        if (!isCurrencyCode(currency)) {
          return;
        }
        set((state) => ({
          recentCurrencies: [
            currency,
            ...state.recentCurrencies.filter((c) => c !== currency),
          ].slice(0, MAX_RECENT_CURRENCIES),
        }));
      },
    }),
    {
      name: 'recent-currencies',
      storage: createJSONStorage(() => localStorage),
      // Drops whatever an older or edited entry holds that is not a known currency.
      merge: (persisted, current) => {
        const stored =
          persisted && 'object' === typeof persisted && 'recentCurrencies' in persisted
            ? persisted.recentCurrencies
            : [];
        return {
          ...current,
          recentCurrencies: (Array.isArray(stored) ? stored : [])
            .filter((c): c is CurrencyCode => 'string' === typeof c && isCurrencyCode(c))
            .slice(0, MAX_RECENT_CURRENCIES),
        };
      },
    },
  ),
);
