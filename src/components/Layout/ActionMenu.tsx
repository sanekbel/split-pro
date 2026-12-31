import { Ellipsis } from 'lucide-react';
import React from 'react';

import { Button } from '~/components/ui/button';
import { AppDrawer } from '~/components/ui/drawer';
import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';

/** The "…" in a page header: secondary actions as labelled `AccountButton` rows in one sheet. */
export const ActionMenu: React.FC<
  React.PropsWithChildren<{ title?: string; disabled?: boolean; className?: string }>
> = ({ title, disabled, className, children }) => {
  const { t } = useTranslationWithUtils();
  const label = t('group_details.group_info.actions');

  return (
    <AppDrawer
      title={title ?? label}
      trigger={
        <Button
          variant="ghost"
          size="icon"
          className={className}
          aria-label={label}
          disabled={disabled}
        >
          <Ellipsis className="size-6" />
        </Button>
      }
    >
      <div className="bg-card divide-y overflow-hidden rounded-2xl">{children}</div>
    </AppDrawer>
  );
};
