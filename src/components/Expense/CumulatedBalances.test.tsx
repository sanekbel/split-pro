/**
 * @jest-environment jsdom
 */
import { screen } from '@testing-library/react';
import React from 'react';

import { renderWithProviders } from '~/tests/helpers/render';

jest.mock('~/store/currencyPreferenceStore', () => ({
  useCurrencyPreferenceStore: () => 'USD',
}));
jest.mock('~/components/Expense/ConvertibleBalance', () => ({ ConvertibleBalance: () => null }));

import { CumulatedBalances } from './CumulatedBalances';

it.each([
  ['You lent', [500n, 100n]],
  ['You owe', [-500n]],
  ['Total balance', [500n, -100n]],
  ['Total balance', [0n]],
  ['Settled up', []],
])('labels a converted total "%s" for %p', (label, amounts) => {
  renderWithProviders(
    <CumulatedBalances
      entityId={1}
      balances={amounts.map((amount) => ({ currency: 'USD', amount }))}
    />,
  );
  expect(screen.getByText(label)).toBeInTheDocument();
});
