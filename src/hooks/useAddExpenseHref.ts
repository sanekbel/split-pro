import { useRouter } from 'next/router';

import { api } from '~/utils/api';
import { isStringQueryParam } from '~/utils/queryParams';

/** Where "Add expense" leads: inside a group or a friend it starts with them already chosen. */
export const useAddExpenseHref = () => {
  const { pathname, query } = useRouter();
  const groupId =
    pathname.startsWith('/groups/') && isStringQueryParam(query.groupId)
      ? parseInt(query.groupId)
      : Number.NaN;
  // Only listens to what the group page has loaded: an archived group takes no new expenses.
  const { data: group } = api.group.getGroupDetails.useQuery({ groupId }, { enabled: false });

  if (groupId && !group?.archivedAt) {
    return `/add?groupId=${groupId}`;
  }
  if (pathname.startsWith('/balances/') && isStringQueryParam(query.friendId)) {
    return `/add?friendId=${query.friendId}`;
  }
  return '/add';
};
