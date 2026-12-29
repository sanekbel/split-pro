import Router from 'next/router';
import { useEffect } from 'react';

export const NAV_LINKS = ['/balances', '/groups', '/add', '/activity', '/account'];

export const getNavIndex = (path: string) => NAV_LINKS.findIndex((link) => path.startsWith(link));

const stripLocale = (url: string) => {
  const path = url.split(/[?#]/)[0] ?? '';
  const localePrefix = Router.locale ? `/${Router.locale}` : '';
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
      const from = stripLocale(Router.asPath);
      const to = stripLocale(url);
      // The iOS edge swipe already slides the page, so history steps only fade.
      root.dataset.navigation = isHistoryStep ? 'fade' : getNavigationMotion(from, to);
      isHistoryStep = false;

      const navIndex = getNavIndex(from);
      if (0 > navIndex) {
        root.style.removeProperty('--nav-from');
      } else {
        root.style.setProperty('--nav-from', navIndex.toString());
      }
    };

    window.addEventListener('popstate', onPopState, true);
    Router.events.on('routeChangeStart', onRouteChangeStart);
    return () => {
      window.removeEventListener('popstate', onPopState, true);
      Router.events.off('routeChangeStart', onRouteChangeStart);
    };
  }, []);
};
