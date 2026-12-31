import { X } from 'lucide-react';
import Router from 'next/router';
import { z } from 'zod';

import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { useAddExpenseStore } from '~/store/addStore';
import { api } from '~/utils/api';

import { EntityAvatar } from '../ui/avatar';

export const UserInput: React.FC<{
  isEditing?: boolean;
}> = ({ isEditing }) => {
  const { t, displayName } = useTranslationWithUtils();
  const {
    setNameOrEmail,
    removeLastParticipant,
    removeParticipant,
    addOrUpdateParticipant,
    setParticipants,
    setGroup,
  } = useAddExpenseStore((s) => s.actions);
  const nameOrEmail = useAddExpenseStore((s) => s.nameOrEmail);
  const participants = useAddExpenseStore((s) => s.participants);
  const currentUser = useAddExpenseStore((s) => s.currentUser);
  const group = useAddExpenseStore((s) => s.group);

  const addFriendMutation = api.user.inviteFriend.useMutation();

  const isEmail = z.string().email().safeParse(nameOrEmail);

  const removeGroup = () => {
    const currentPath = window.location.pathname;
    const searchParams = new URLSearchParams(window.location.search);
    searchParams.delete('groupId');
    Router.push(`${currentPath}?${searchParams.toString()}`).catch(console.error);

    setGroup(undefined);

    if (currentUser) {
      setParticipants([currentUser]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ('Backspace' === e.key && '' === nameOrEmail) {
      if (group) {
        removeGroup();
      } else {
        removeLastParticipant(); // Assuming deleteUser is the function you want to call
      }
    } else if ('Enter' === e.key && isEmail.success) {
      addFriendMutation.mutate(
        { email: nameOrEmail.toLowerCase() },
        {
          onSuccess: (user) => {
            removeParticipant(-1);
            addOrUpdateParticipant(user);
            setNameOrEmail('');
          },
        },
      );
      addOrUpdateParticipant({
        id: -1,
        name: nameOrEmail,
        email: nameOrEmail,
        deletedAt: null,
        image: null,
      });
    }
  };

  return (
    <div className="flex min-h-11 flex-wrap items-center gap-2">
      {group ? (
        <div className="bg-secondary flex h-11 items-center gap-2 rounded-full pl-1.5">
          <EntityAvatar entity={group} size={30} kind="group" />
          <p className="text-sm font-medium">{group.name}</p>
          {isEditing ? <span className="w-2" /> : <RemoveChipButton onClick={removeGroup} />}
        </div>
      ) : (
        participants.map((p) =>
          p.id !== currentUser?.id ? (
            <div
              key={p.id}
              className="bg-secondary flex h-11 max-w-52 items-center gap-2 rounded-full pl-1.5"
            >
              <EntityAvatar entity={p} size={30} />
              <p className="truncate text-sm font-medium">{displayName(p)}</p>
              <RemoveChipButton onClick={() => removeParticipant(p.id)} />
            </div>
          ) : null,
        )
      )}

      {group && !isEditing ? null : (
        <input
          type="email"
          placeholder={
            isEditing && Boolean(group)
              ? t('expense_details.add_expense_details.user_input.cannot_change_group')
              : 1 < participants.length
                ? t('expense_details.add_expense_details.user_input.add_more_friends')
                : t('expense_details.add_expense_details.user_input.search_friends')
          }
          value={nameOrEmail}
          onChange={(e) => setNameOrEmail(e.target.value)}
          onKeyDown={handleKeyDown}
          className="h-11 min-w-[100px] grow bg-transparent text-base outline-hidden focus:ring-0"
          autoFocus={!group}
          disabled={isEditing && Boolean(group)}
        />
      )}
    </div>
  );
};

const RemoveChipButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const { t } = useTranslationWithUtils();

  return (
    <button
      type="button"
      aria-label={t('ui.delete')}
      onClick={onClick}
      className="text-muted-foreground flex size-11 shrink-0 items-center justify-center"
    >
      <X className="size-4" />
    </button>
  );
};
