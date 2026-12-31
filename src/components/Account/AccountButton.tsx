import React from 'react';
import { Button, type ButtonProps } from '../ui/button';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { cn } from '~/lib/utils';

export const AccountButton: React.FC<
  React.PropsWithChildren<ButtonProps> & {
    href?: string;
    /** Set for rows that act on the spot instead of opening something. */
    hideChevron?: boolean;
    danger?: boolean;
  }
> = ({ children, href, className, hideChevron, danger, ...buttonProps }) => (
  <WithLink href={href}>
    <Button
      variant="ghost"
      className={cn(
        // First, because a drawer passes its trigger a centred layout that the row must override.
        className,
        'active:bg-accent h-13 w-full justify-between rounded-none px-4 text-base font-normal',
        danger
          ? 'text-danger hover:text-danger/80'
          : 'hover:text-foreground/80 [&_svg]:text-muted-foreground',
      )}
      {...buttonProps}
    >
      <div className="flex items-center gap-4">{children}</div>
      {hideChevron ? null : <ChevronRight className="size-5" />}
    </Button>
  </WithLink>
);

export const WithLink: React.FC<React.PropsWithChildren<{ href?: string }>> = ({
  href,
  children,
}) =>
  href ? (
    <Link className="block" href={href} target={href.startsWith('http') ? '_blank' : undefined}>
      {children}
    </Link>
  ) : (
    children
  );
