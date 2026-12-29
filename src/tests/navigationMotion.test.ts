import { getNavigationMotion } from '~/hooks/useNavigationMotion';

describe('getNavigationMotion', () => {
  it.each([
    ['/groups', '/groups/7', 'forward'],
    ['/groups/7', '/groups/7/expenses/abc', 'forward'],
    ['/groups/7', '/groups', 'back'],
    ['/balances', '/groups', 'fade'],
    ['/groups/7', '/balances', 'fade'],
    ['/balances', '/add', 'fade'],
  ])('moves from %s to %s with %s', (from, to, motion) => {
    expect(getNavigationMotion(from, to)).toBe(motion);
  });
});
