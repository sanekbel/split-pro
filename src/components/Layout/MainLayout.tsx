import {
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
import { ListSkeleton } from '../ui/skeleton';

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
          data-app-bar={hideAppBar ? undefined : true}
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
              <div role="status" aria-label={t('pagination.loading')}>
                <ListSkeleton hero={'/groups' !== currentPath} />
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
    </div>
  );
};

interface NavItemProps {
  title: string;
  Icon: LucideIcon;
  link: string;
  currentPath?: string;
}

const NavItemDesktop: React.FC<NavItemProps> = ({ title, Icon, link, currentPath }) => {
  const isActive = currentPath?.startsWith(link);

  return (
    <Link href={link} className={clsx('flex w-[150px] items-center gap-2 py-4')}>
      <Icon className={clsx('h-7 w-7', isActive ? 'text-primary' : 'text-muted-foreground')} />
      <span
        className={clsx(
          'capitalize',
          isActive ? 'text-primary font-medium' : 'text-muted-foreground',
        )}
      >
        {title}
      </span>
    </Link>
  );
};
export default MainLayout;
