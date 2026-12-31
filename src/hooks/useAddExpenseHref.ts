import { useRouter } from 'next/router';

import { api } from '~/utils/api';
import { isStringQueryParam } from '~/utils/queryParams';

/** The add button keeps the group or friend on screen, so nobody has to pick them again. */
export const useAddExpenseHref = (): string => {
  const { pathname, query } = useRouter();
  const groupId =
    pathname.startsWith('/groups/[groupId]') && isStringQueryParam(query.groupId)
      ? parseInt(query.groupId)
      : Number.NaN;
  const friendId =
    pathname.startsWith('/balances/[friendId]') && isStringQueryParam(query.friendId)
      ? parseInt(query.friendId)
      : Number.NaN;

  // Only reads what the group page has loaded: an archived group takes no new expenses.
  const { data: group } = api.group.getGroupDetails.useQuery({ groupId }, { enabled: false });

  if (groupId && !group?.archivedAt) {
    return `/add?groupId=${groupId}`;
  }
  return friendId ? `/add?friendId=${friendId}` : '/add';
};
