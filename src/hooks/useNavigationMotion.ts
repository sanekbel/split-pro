import Router, { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

export const NAV_LINKS = ['/balances', '/groups', '/add', '/activity', '/account'];

export const getNavIndex = (path: string) => NAV_LINKS.findIndex((link) => path.startsWith(link));

const stripLocale = (url: string, locale?: string) => {
  const path = url.split(/[?#]/)[0] ?? '';
  const localePrefix = locale ? `/${locale}` : '';
  return localePrefix && path.startsWith(`${localePrefix}/`)
    ? path.slice(localePrefix.length)
    : path;
};

const getDepth = (path: string) => path.split('/').filter(Boolean).length;

export type NavigationMotion = 'forward' | 'back' | 'fade';

export const getNavigationMotion = (from: string, to: string): NavigationMotion => {
  const difference = getDepth(to) - getDepth(from);
  if (0 === difference || getNavIndex(from) !== getNavIndex(to)) {
    return 'fade';
  }
  return 0 < difference ? 'forward' : 'back';
};

/**
 * Tells the page-enter animation in globals.css which way the user is moving. It lives on the root
 * element because every page mounts its own layout, so React state would not outlive a navigation.
 */
export const useNavigationMotion = () => {
  useEffect(() => {
    const root = document.documentElement;
    let isHistoryStep = false;

    const onPopState = () => {
      isHistoryStep = true;
    };
    const onRouteChangeStart = (url: string, { shallow }: { shallow: boolean }) => {
      if (shallow) {
        return;
      }
      const from = stripLocale(Router.asPath, Router.locale);
      const to = stripLocale(url, Router.locale);
      // The iOS edge swipe already slides the page, so history steps only fade.
      root.dataset.navigation = isHistoryStep ? 'fade' : getNavigationMotion(from, to);
      isHistoryStep = false;
    };

    window.addEventListener('popstate', onPopState, true);
    Router.events.on('routeChangeStart', onRouteChangeStart);
    return () => {
      window.removeEventListener('popstate', onPopState, true);
      Router.events.off('routeChangeStart', onRouteChangeStart);
    };
  }, []);
};

/** The path being opened, from the tap until its page is shown. */
export const usePendingPath = () => {
  const { locale } = useRouter();
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  useEffect(() => {
    const onStart = (url: string, { shallow }: { shallow: boolean }) => {
      if (!shallow) {
        setPendingPath(stripLocale(url, locale));
      }
    };
    const onEnd = () => setPendingPath(null);

    Router.events.on('routeChangeStart', onStart);
    Router.events.on('routeChangeComplete', onEnd);
    Router.events.on('routeChangeError', onEnd);
    return () => {
      Router.events.off('routeChangeStart', onStart);
      Router.events.off('routeChangeComplete', onEnd);
      Router.events.off('routeChangeError', onEnd);
    };
  }, [locale]);

  return pendingPath;
};
