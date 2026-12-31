import { type VariantProps } from 'class-variance-authority';
import { useState } from 'react';
import { useTranslation } from 'next-i18next';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './ui/alert-dialog';
import { Button, type buttonVariants } from './ui/button';

type SimpleConfirmationDialogProps = {
  title: string;
  onCancel?: () => void;
  description: React.ReactNode;
  hasPermission: boolean;
  onConfirm: () => void | Promise<void>;
  loading: boolean;
  /** Names the action itself, e.g. "Delete", so the button makes sense without the text above. */
  confirmLabel?: string;
  children?: React.ReactNode;
} & VariantProps<typeof buttonVariants> &
  (
    | { open: boolean; onOpenChange: (open: boolean) => void }
    | { open?: never; onOpenChange?: never }
  );

export const SimpleConfirmationDialog: React.FC<SimpleConfirmationDialogProps> = ({
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  onCancel,
  title,
  description,
  hasPermission,
  onConfirm,
  loading,
  variant,
  confirmLabel,
  children,
}) => {
  const { t } = useTranslation();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = typeof controlledOpen === 'boolean';
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? controlledOnOpenChange : setInternalOpen;

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {children && <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>}
      <AlertDialogContent className="max-w-xs">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>{t('actions.cancel')}</AlertDialogCancel>
          {hasPermission && (
            <form
              className="contents"
              onSubmit={async (e) => {
                e.preventDefault();
                await onConfirm();
                setOpen(false);
              }}
            >
              <Button type="submit" variant={variant} disabled={loading} loading={loading}>
                {confirmLabel ?? t('actions.confirm')}
              </Button>
            </form>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
