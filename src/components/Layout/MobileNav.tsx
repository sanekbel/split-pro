import {
  PlusIcon,
  ListBulletIcon as SolidListBulletIcon,
  ChartPieIcon as SolidScaleIcon,
  UserCircleIcon as SolidUserCircleIcon,
  UserGroupIcon as SolidUserGroupIcon,
} from '@heroicons/react/24/solid';
import { clsx } from 'clsx';
import { type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next';
import React from 'react';

import { useAddExpenseHref } from '~/hooks/useAddExpenseHref';
import { getNavIndex, usePendingPath } from '~/hooks/useNavigationMotion';

/**
 * Lives in `_app`, outside the pages, so the glass layer is not rebuilt on every navigation.
 * globals.css shows it only while a `MainLayout` without `hideAppBar` is mounted.
 */
export const MobileNav: React.FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const addExpenseHref = useAddExpenseHref();
  const pendingPath = usePendingPath();
  // Marks the tapped section at once instead of when its page is ready.
  const navIndex = getNavIndex(pendingPath ?? router.pathname);

  return (
    <>
      <div
        aria-hidden
        className="nav-scrim pointer-events-none fixed inset-x-0 bottom-0 z-20 h-28 lg:hidden"
      />
      <nav className="mobile-nav glass fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)-0.75rem),0.75rem)] z-30 mx-auto max-w-md items-center rounded-full p-1.5 lg:hidden">
        {0 <= navIndex && (
          <span
            aria-hidden
            className="nav-indicator bg-foreground/10 absolute inset-y-1.5 left-1.5 rounded-full"
            style={{ transform: `translateX(${navIndex * 100}%)` }}
          />
        )}
        <NavItem
          title={t('navigation.balances')}
          Icon={SolidScaleIcon}
          link="/balances"
          isActive={0 === navIndex}
        />
        <NavItem
          title={t('navigation.groups')}
          Icon={SolidUserGroupIcon}
          link="/groups"
          isActive={1 === navIndex}
        />
        <Link
          href={addExpenseHref}
          aria-label={t('actions.add_expense')}
          className="pressable relative flex h-13 flex-1 items-center justify-center"
        >
          <span className="bg-primary text-primary-foreground flex h-10 w-14 items-center justify-center rounded-full">
            <PlusIcon className="size-6" />
          </span>
        </Link>
        <NavItem
          title={t('navigation.activity')}
          Icon={SolidListBulletIcon}
          link="/activity"
          isActive={3 === navIndex}
        />
        <NavItem
          title={t('navigation.account')}
          Icon={SolidUserCircleIcon}
          link="/account"
          isActive={4 === navIndex}
        />
      </nav>
    </>
  );
};

const NavItem: React.FC<{
  title: string;
  Icon: LucideIcon;
  link: string;
  isActive: boolean;
}> = ({ title, Icon, link, isActive }) => (
  <Link
    href={link}
    className="pressable relative flex h-13 flex-1 flex-col items-center justify-center gap-1 rounded-full"
  >
    <Icon className={clsx('size-6', isActive ? 'text-primary' : 'text-muted-foreground')} />
    <span
      className={clsx(
        'text-[11px] leading-none font-medium',
        isActive ? 'text-primary' : 'text-muted-foreground',
      )}
    >
      {title}
    </span>
  </Link>
);
