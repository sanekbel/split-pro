/** @jest-environment jsdom */

import { renderHook } from '@testing-library/react';

import { useAddExpenseHref } from '~/hooks/useAddExpenseHref';

const mockRouter = { pathname: '/', query: {} as Record<string, string> };
let mockGroup: { archivedAt: Date | null } | undefined = undefined;

jest.mock('next/router', () => ({ useRouter: () => mockRouter }));
jest.mock('~/utils/api', () => ({
  api: { group: { getGroupDetails: { useQuery: () => ({ data: mockGroup }) } } },
}));

describe('useAddExpenseHref', () => {
  it.each([
    ['/balances', {}, undefined, '/add'],
    ['/groups/[groupId]', { groupId: '7' }, undefined, '/add?groupId=7'],
    ['/groups/[groupId]', { groupId: '7' }, { archivedAt: null }, '/add?groupId=7'],
    ['/groups/[groupId]', { groupId: '7' }, { archivedAt: new Date() }, '/add'],
    ['/balances/[friendId]', { friendId: '3' }, undefined, '/add?friendId=3'],
    ['/add', { groupId: '7' }, undefined, '/add'],
  ])('on %s with %o links to the right form', (pathname, query, group, expected) => {
    Object.assign(mockRouter, { pathname, query });
    mockGroup = group;
    expect(renderHook(() => useAddExpenseHref()).result.current).toBe(expected);
  });
});
