import { type LucideIcon } from 'lucide-react';
import React from 'react';

/** An icon, one line of text and the way out of an empty screen. */
export const EmptyState: React.FC<
  React.PropsWithChildren<{ icon: LucideIcon; text?: React.ReactNode }>
> = ({ icon: Icon, text, children }) => (
  <div className="mt-[20vh] flex flex-col items-center gap-4 text-center">
    <span className="bg-secondary text-muted-foreground flex size-16 items-center justify-center rounded-3xl">
      <Icon className="size-7" strokeWidth={1.75} aria-hidden />
    </span>
    {text ? <p className="text-muted-foreground max-w-60">{text}</p> : null}
    {children ? (
      <div className="mt-2 flex w-full max-w-64 flex-col items-stretch gap-3">{children}</div>
    ) : null}
  </div>
);
