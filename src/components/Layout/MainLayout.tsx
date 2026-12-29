import {
  PlusIcon,
  ListBulletIcon as SolidListBulletIcon,
  PlusCircleIcon as SolidPlusCircleIcon,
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
import { getNavIndex } from '~/hooks/useNavigationMotion';
import { LoadingSpinner } from '../ui/spinner';

interface MainLayoutProps {
  title?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
  header?: React.ReactNode;
  loading?: boolean;
  hideAppBar?: boolean;
}

const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  actions,
  hideAppBar,
  title,
  loading,
}) => {
  const { t } = useTranslation();
  const router = useRouter();
  const currentPath = router.pathname;
  const navIndex = getNavIndex(currentPath);

  return (
    <div className="bg-background h-full w-full">
      <div
        vaul-drawer-wrapper=""
        className={clsx(
          'bg-background mx-auto flex h-full w-full flex-col lg:ml-[max(170px,calc((100%_-_48rem)/2))] lg:max-w-3xl lg:flex-row',
        )}
      >
        <nav className="item-center -ml-[170px] hidden w-[170px] shrink-0 px-4 py-4 lg:flex lg:flex-col lg:gap-2">
          <Link href="/balances" className="mb-8 flex items-center gap-2">
            <span className="text-xl font-medium">
              {t?.('meta.application_name') ?? 'SplitPro'}
            </span>
          </Link>
          <NavItemDesktop
            title={t?.('navigation.balances') ?? 'Balances'}
            Icon={SolidScaleIcon}
            link="/balances"
            currentPath={currentPath}
          />
          <NavItemDesktop
            title={t?.('navigation.groups') ?? 'Groups'}
            Icon={SolidUserGroupIcon}
            link="/groups"
            currentPath={currentPath}
          />
          <NavItemDesktop
            title={t?.('navigation.add_expense') ?? 'Add Expense'}
            Icon={SolidPlusCircleIcon}
            link="/add"
            currentPath={currentPath}
          />
          <NavItemDesktop
            title={t?.('navigation.activity') ?? 'Activity'}
            Icon={SolidListBulletIcon}
            link="/activity"
            currentPath={currentPath}
          />
          <NavItemDesktop
            title={t?.('navigation.account') ?? 'Account'}
            Icon={SolidUserCircleIcon}
            link="/account"
            currentPath={currentPath}
          />
        </nav>
        <div
          className="h-full w-full overflow-auto overscroll-contain lg:border-x lg:px-6"
          id="mainlayout"
        >
          {title ? (
            <div className="glass-header sticky top-0 z-20 mb-2 px-4 pt-[env(safe-area-inset-top)]">
              <div className="flex min-h-14 items-center justify-between gap-2">
                <div className="text-foreground min-w-0 text-[1.75rem] font-bold tracking-tight">
                  {title}
                </div>
                {actions}
              </div>
            </div>
          ) : (
            !hideAppBar && <div className="h-[env(safe-area-inset-top)]" />
          )}
          <div className="page-enter px-4">
            {loading ? (
              <div className="mt-10 flex justify-center">
                <LoadingSpinner className="text-primary" />
              </div>
            ) : (
              children
            )}
          </div>
          <div
            className={clsx(
              'lg:h-0',
              hideAppBar
                ? 'h-[calc(env(safe-area-inset-bottom)+1rem)]'
                : 'h-[calc(env(safe-area-inset-bottom)+6rem)]',
            )}
          />
        </div>
      </div>

      <nav
        className={clsx(
          'glass fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)-0.75rem),0.75rem)] z-30 mx-auto max-w-md items-center rounded-full p-1.5 lg:hidden',
          hideAppBar ? 'hidden' : 'flex',
        )}
      >
        {0 <= navIndex && (
          <span
            aria-hidden
            className="nav-indicator bg-foreground/10 absolute inset-y-1.5 rounded-full"
            style={{ ['--nav-index' as string]: navIndex }}
          />
        )}
        <NavItem
          title={t?.('navigation.balances') ?? 'Balances'}
          Icon={SolidScaleIcon}
          link="/balances"
          currentPath={currentPath}
        />
        <NavItem
          title={t?.('navigation.groups') ?? 'Groups'}
          Icon={SolidUserGroupIcon}
          link="/groups"
          currentPath={currentPath}
        />
        <Link
          href="/add"
          aria-label={t?.('navigation.add') ?? 'Add'}
          className="relative flex h-13 flex-1 items-center justify-center transition-transform active:scale-95"
        >
          <span className="bg-primary text-primary-foreground flex h-10 w-14 items-center justify-center rounded-full">
            <PlusIcon className="size-6" />
          </span>
        </Link>
        <NavItem
          title={t?.('navigation.activity') ?? 'Activity'}
          Icon={SolidListBulletIcon}
          link="/activity"
          currentPath={currentPath}
        />
        <NavItem
          title={t?.('navigation.account') ?? 'Account'}
          Icon={SolidUserCircleIcon}
          link="/account"
          currentPath={currentPath}
        />
      </nav>
    </div>
  );
};

interface NavItemProps {
  title: string;
  Icon: LucideIcon;
  link: string;
  currentPath?: string;
}

const NavItem: React.FC<NavItemProps> = ({ title, Icon, link, currentPath }) => {
  const isActive = currentPath?.startsWith(link);

  return (
    <Link
      href={link}
      className={clsx(
        'relative flex h-13 flex-1 flex-col items-center justify-center gap-1 rounded-full transition-transform active:scale-95',
      )}
    >
      <Icon className={clsx('size-6', isActive ? 'text-cyan-500' : 'text-muted-foreground')} />
      <span
        className={clsx(
          'text-[11px] leading-none font-medium',
          isActive ? 'text-cyan-500' : 'text-muted-foreground',
        )}
      >
        {title}
      </span>
    </Link>
  );
};

const NavItemDesktop: React.FC<NavItemProps> = ({ title, Icon, link, currentPath }) => {
  const isActive = currentPath?.startsWith(link);

  return (
    <Link href={link} className={clsx('flex w-[150px] items-center gap-2 py-4')}>
      <Icon className={clsx('h-7 w-7', isActive ? 'text-cyan-500' : 'text-gray-600')} />
      <span
        className={clsx('capitalize', isActive ? 'font-medium text-cyan-500' : 'text-gray-500')}
      >
        {title}
      </span>
    </Link>
  );
};
export default MainLayout;
