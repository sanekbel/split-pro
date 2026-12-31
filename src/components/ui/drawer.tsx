'use client';

import React from 'react';
import { Drawer as DrawerPrimitive } from 'vaul';
import { useIsClient } from '~/hooks/useIsClient';
import useMediaQuery from '~/hooks/useMediaQuery';

import { cn } from '~/lib/utils';

import { Button } from './button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog';

function Drawer({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Root>) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />;
}

function DrawerTrigger({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Trigger>) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerPortal({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Portal>) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />;
}

function DrawerClose({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Close>) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

function DrawerOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50',
        className,
      )}
      {...props}
    />
  );
}

function DrawerContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Content>) {
  return (
    <DrawerPortal data-slot="drawer-portal">
      <DrawerOverlay />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        className={cn(
          'group/drawer-content bg-sheet fixed z-50 flex h-auto flex-col',
          'data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:max-h-[80vh] data-[vaul-drawer-direction=top]:rounded-b-lg data-[vaul-drawer-direction=top]:border-b',
          'data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:max-h-[80vh] data-[vaul-drawer-direction=bottom]:rounded-t-[1.75rem]',
          'data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:right-0 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:border-l data-[vaul-drawer-direction=right]:sm:max-w-sm',
          'data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:left-0 data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=left]:border-r data-[vaul-drawer-direction=left]:sm:max-w-sm',
          className,
        )}
        {...props}
      >
        <div className="bg-foreground/20 mx-auto mt-2.5 hidden h-1 w-9 shrink-0 rounded-full group-data-[vaul-drawer-direction=bottom]/drawer-content:block" />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="drawer-header"
      className={cn(
        'flex flex-col gap-0.5 p-4 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center group-data-[vaul-drawer-direction=top]/drawer-content:text-center md:gap-1.5 md:text-left',
        className,
      )}
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn('mt-auto flex flex-col gap-2 p-4', className)}
      {...props}
    />
  );
}

function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn('text-foreground font-semibold', className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  DrawerPortal,
  DrawerTitle,
  DrawerTrigger,
};

type AppDrawerMode = 'dialog' | 'drawer';
const AppDrawerContext = React.createContext<AppDrawerMode | null>(null);

export const AppDrawerClose: React.FC<React.ComponentProps<'button'> & { asChild?: boolean }> = (
  props,
) => {
  const mode = React.useContext(AppDrawerContext);

  if ('dialog' === mode) {
    return <DialogClose {...props} />;
  }
  return <DrawerClose {...props} />;
};

/** The sheet starts moving on the tap itself, its content renders right behind in small slices. */
const DeferredDrawerBody: React.FC<React.PropsWithChildren> = ({ children }) => {
  const isReady = React.useDeferredValue(true, false);

  return <div>{isReady ? children : null}</div>;
};

interface AppDrawerProps {
  children: React.ReactNode;
  trigger: React.ReactNode;
  disableTrigger?: boolean;
  onTriggerClick?: React.MouseEventHandler<HTMLButtonElement>;
  className?: string;
  dialogClassName?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  actionTitle?: string;
  actionOnClick?: () => void;
  shouldCloseOnAction?: boolean;
  leftAction?: string;
  leftActionOnClick?: () => void;
  shouldCloseOnLeftAction?: boolean;
  dismissible?: boolean;
  actionDisabled?: boolean;
  onClose?: () => void;
}

export const AppDrawer: React.FC<AppDrawerProps> = (props) => {
  const {
    children,
    trigger,
    onTriggerClick,
    open,
    onOpenChange,
    title,
    actionTitle,
    actionOnClick,
    shouldCloseOnAction,
    leftAction,
    leftActionOnClick,
    shouldCloseOnLeftAction,
    className,
    dialogClassName,
    dismissible,
    actionDisabled,
    disableTrigger,
    onClose,
  } = props;

  const isClient = useIsClient();

  const isDesktop = useMediaQuery('(min-width: 768px)');

  const localOnOpenChange = (_open: boolean) => {
    if (onOpenChange && open !== _open) {
      onOpenChange(_open);
    }
  };

  if (!isClient) {
    return null;
  }

  if (isDesktop) {
    return (
      <AppDrawerContext.Provider value="dialog">
        <Dialog open={open} onOpenChange={localOnOpenChange}>
          <DialogTrigger
            className="cursor-pointer focus:ring-0"
            onClick={(e) => {
              onTriggerClick?.(e);
            }}
            disabled={disableTrigger}
            asChild
          >
            {trigger}
          </DialogTrigger>
          <DialogContent
            className={dialogClassName}
            aria-describedby={undefined}
            onInteractOutside={(e) => {
              if (false === dismissible) {
                e.preventDefault();
              }
            }}
          >
            <DialogHeader className="mb-4">
              <DialogTitle>{title}</DialogTitle>
            </DialogHeader>
            <div className="max-h-[60vh] overflow-auto px-1 py-1">{children}</div>
            <DialogFooter className="mt-8 flex items-center gap-2">
              {leftAction ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-[100px]"
                  onClick={leftActionOnClick}
                  asChild={shouldCloseOnLeftAction ?? shouldCloseOnLeftAction === undefined}
                >
                  {(shouldCloseOnLeftAction ?? shouldCloseOnLeftAction === undefined) ? (
                    <DialogClose>{leftAction}</DialogClose>
                  ) : (
                    leftAction
                  )}
                </Button>
              ) : null}
              {actionTitle ? (
                !shouldCloseOnAction ? (
                  <Button
                    className="w-[100px]"
                    onClick={actionOnClick}
                    disabled={actionDisabled}
                    size="sm"
                  >
                    {actionTitle}
                  </Button>
                ) : (
                  <DialogClose
                    onClick={actionOnClick}
                    className="bg-primary text-primary-foreground w-[100px] rounded-xl py-2 text-sm disabled:opacity-50"
                    disabled={actionDisabled}
                  >
                    {actionTitle}
                  </DialogClose>
                )
              ) : (
                <div className="w-10"> </div>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </AppDrawerContext.Provider>
    );
  }
  return (
    <AppDrawerContext.Provider value="drawer">
      <Drawer open={open} onOpenChange={onOpenChange} dismissible={dismissible} onClose={onClose}>
        <DrawerTrigger
          className="flex items-center justify-center gap-2 text-center text-sm focus:ring-0 focus:outline-hidden"
          onClick={onTriggerClick}
          asChild
        >
          {trigger}
        </DrawerTrigger>
        <DrawerContent className={className} aria-describedby={undefined}>
          <div className="overflow-auto p-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="mb-4 grid min-h-11 grid-cols-[minmax(min-content,1fr)_minmax(0,auto)_minmax(min-content,1fr)] items-center gap-2">
              {leftAction ? (
                <Button
                  variant="ghost"
                  className="text-primary h-auto min-h-11 justify-self-start px-0 text-left text-base leading-tight whitespace-normal"
                  onClick={leftActionOnClick}
                  asChild={shouldCloseOnLeftAction ?? shouldCloseOnLeftAction === undefined}
                >
                  {(shouldCloseOnLeftAction ?? shouldCloseOnLeftAction === undefined) ? (
                    <DrawerClose>{leftAction}</DrawerClose>
                  ) : (
                    leftAction
                  )}
                </Button>
              ) : (
                <div className="w-10" />
              )}
              <DrawerTitle className="min-w-0 text-center text-[17px] leading-tight [overflow-wrap:anywhere] hyphens-auto max-[359px]:text-[15px]">
                {title}
              </DrawerTitle>
              {actionTitle ? (
                !shouldCloseOnAction ? (
                  <Button
                    variant="ghost"
                    className="text-primary h-auto min-h-11 justify-self-end px-0 text-right text-base leading-tight font-semibold whitespace-normal"
                    onClick={actionOnClick}
                    disabled={actionDisabled}
                  >
                    {actionTitle}
                  </Button>
                ) : (
                  <DrawerClose
                    onClick={actionOnClick}
                    className="text-primary min-h-11 justify-self-end text-right text-base leading-tight font-semibold disabled:opacity-50"
                    disabled={actionDisabled}
                  >
                    {actionTitle}
                  </DrawerClose>
                )
              ) : (
                <div className="w-10"> </div>
              )}
            </div>
            <DeferredDrawerBody>{children}</DeferredDrawerBody>
          </div>
        </DrawerContent>
      </Drawer>
    </AppDrawerContext.Provider>
  );
};
