/** @jest-environment jsdom */

import { useRecentCurrencyStore } from '~/store/recentCurrencyStore';

const add = (code?: string | null) => useRecentCurrencyStore.getState().addToRecentCurrencies(code);
const recent = () => useRecentCurrencyStore.getState().recentCurrencies;

beforeEach(() => {
  useRecentCurrencyStore.setState({ recentCurrencies: [] });
  localStorage.clear();
});

describe('recentCurrencyStore', () => {
  it('keeps the three last used currencies, newest first', () => {
    ['EUR', 'USD', 'RSD', 'GBP'].forEach((code) => add(code));
    expect(recent()).toEqual(['GBP', 'RSD', 'USD']);
  });

  it('moves a repeated currency to the top instead of duplicating it', () => {
    ['EUR', 'USD', 'EUR'].forEach((code) => add(code));
    expect(recent()).toEqual(['EUR', 'USD']);
  });

  it('ignores empty and unknown codes', () => {
    [null, undefined, '', 'NOPE'].forEach((code) => add(code));
    expect(recent()).toEqual([]);
  });

  it('restores from localStorage and drops invalid entries', async () => {
    localStorage.setItem(
      'recent-currencies',
      JSON.stringify({ state: { recentCurrencies: ['RSD', 'NOPE', 1, 'EUR'] }, version: 0 }),
    );
    await useRecentCurrencyStore.persist.rehydrate();
    expect(recent()).toEqual(['RSD', 'EUR']);
  });
});
