import { type NextPageContext } from 'next';

import { type SharedPageProps } from '~/server/pageProps';

const cachedProps = new Map<string, Promise<SharedPageProps>>();

/** Loads what every signed-in page needs from the server, once per locale. */
export const loadSharedPageProps = (locale: string): Promise<SharedPageProps> => {
  const cached = cachedProps.get(locale);
  if (cached) {
    return cached;
  }

  const request: Promise<SharedPageProps> = fetch(
    `/api/page-props?locale=${encodeURIComponent(locale)}`,
  ).then((response) => {
    if (!response.ok) {
      throw new Error(`Page props failed with ${response.status}`);
    }
    return response.json();
  });
  cachedProps.set(locale, request);
  request.catch(() => cachedProps.delete(locale));
  return request;
};

/**
 * Use as `getInitialProps` instead of `getServerSideProps`. The props depend only on the locale and
 * the server environment, so a tap can open the page at once instead of waiting for the network.
 */
export const getSharedInitialProps = async ({ locale = 'en', asPath }: NextPageContext) => {
  if ('undefined' === typeof window) {
    const { getSharedPageProps } = await import('~/server/pageProps');
    return getSharedPageProps(locale);
  }

  try {
    return await loadSharedPageProps(locale);
  } catch (error) {
    console.error(error);
    // Same as Next.js does when page data is unreachable: let the browser load the page.
    const path = asPath ?? '';
    const isLocalized = path === `/${locale}` || path.startsWith(`/${locale}/`);
    window.location.assign(isLocalized ? path : `/${locale}${path}`);
    return new Promise<SharedPageProps>(() => undefined);
  }
};
