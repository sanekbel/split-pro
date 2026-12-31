/** @jest-environment jsdom */

import { act, screen } from '@testing-library/react';
import Router from 'next/router';
import React from 'react';

import { renderWithProviders } from '~/tests/helpers/render';
import { createMockRouter } from '~/tests/helpers/router';
import { MobileNav } from './MobileNav';

jest.mock('~/hooks/useAddExpenseHref', () => ({
  useAddExpenseHref: () => '/add?groupId=7',
}));

const expectActive = (name: string) =>
  ['Balances', 'Groups', 'Activity', 'Account'].forEach((link) => {
    const label = screen.getByRole('link', { name: link }).querySelector('span');
    if (link === name) {
      expect(label).toHaveClass('text-primary');
    } else {
      expect(label).not.toHaveClass('text-primary');
    }
  });

it('marks the tapped section before its page has loaded', () => {
  renderWithProviders(<MobileNav />, {
    router: createMockRouter({ pathname: '/groups/[groupId]', asPath: '/groups/7' }),
  });
  expectActive('Groups');

  act(() => {
    Router.events.emit('routeChangeStart', '/activity', { shallow: false });
  });
  expectActive('Activity');

  act(() => {
    Router.events.emit('routeChangeError', new Error('Cancelled'), '/activity', { shallow: false });
  });
  expectActive('Groups');
  expect(screen.getByRole('link', { name: 'Add' })).toHaveAttribute('href', '/add?groupId=7');
});
