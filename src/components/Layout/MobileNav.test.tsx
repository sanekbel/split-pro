/** @jest-environment jsdom */

import { act, screen } from '@testing-library/react';
import Router from 'next/router';
import React from 'react';

import { renderWithProviders } from '~/tests/helpers/render';
import { createMockRouter } from '~/tests/helpers/router';

const mockGroup = jest.fn();
jest.mock('~/utils/api', () => ({
  api: { group: { getGroupDetails: { useQuery: () => ({ data: mockGroup() }) } } },
}));

import { MobileNav } from './MobileNav';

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
});

it.each([
  ['/balances', {}, null, '/add'],
  ['/groups/[groupId]', { groupId: '7' }, null, '/add?groupId=7'],
  ['/groups/[groupId]/expenses/[expenseId]', { groupId: '7' }, null, '/add?groupId=7'],
  ['/groups/[groupId]', { groupId: '7' }, { archivedAt: new Date() }, '/add'],
  ['/balances/[friendId]', { friendId: '3' }, null, '/add?friendId=3'],
])('starts an expense where the user already is: %s', (pathname, query, group, href) => {
  mockGroup.mockReturnValue(group);
  renderWithProviders(<MobileNav />, { router: createMockRouter({ pathname, query }) });
  expect(screen.getByRole('link', { name: 'Add expense' })).toHaveAttribute('href', href);
});
