import { type Group, type GroupUser } from '@prisma/client';
import { Check, Share, UserPlus, Users } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'next-i18next';

import { useInviteLink } from '~/hooks/useInviteLink';

import { Button } from '~/components/ui/button';
import { EmptyState } from '~/components/ui/empty-state';

import AddMembers from './AddMembers';

interface NoMembersProps {
  group: Group & { groupUsers: GroupUser[] };
  enableSendingInvites: boolean;
}

const NoMembers: React.FC<NoMembersProps> = ({ group, enableSendingInvites }) => {
  const { t } = useTranslation();
  const { shareInviteLink, isCopied } = useInviteLink(group);
  const isArchived = !!group.archivedAt;

  return (
    <EmptyState icon={Users} text={t('group_details.no_members.no_members')}>
      <AddMembers group={group} enableSendingInvites={enableSendingInvites}>
        <Button size="lg" className="gap-2" disabled={isArchived}>
          <UserPlus className="size-5" /> {t('group_details.add_members')}
        </Button>
      </AddMembers>
      <Button
        size="lg"
        variant="secondary"
        className="gap-2"
        onClick={() => void shareInviteLink()}
        disabled={isArchived}
      >
        {isCopied ? <Check className="size-5" /> : <Share className="size-5" />}
        {t(isCopied ? 'group_details.copied' : 'group_details.no_members.invite_link')}
      </Button>
    </EmptyState>
  );
};

export default NoMembers;
