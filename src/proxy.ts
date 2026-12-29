import { type NextRequest, NextResponse } from 'next/server';

const PUBLIC_FILE = /\.(.*)$/;

export function proxy(req: NextRequest) {
  if (
    req.nextUrl.pathname.startsWith('/_next') ||
    req.nextUrl.pathname.includes('/api/') ||
    PUBLIC_FILE.test(req.nextUrl.pathname)
  ) {
    return undefined;
  }

  if (req.nextUrl.pathname.startsWith('/pt')) {
    return NextResponse.redirect(
      new URL(req.nextUrl.pathname.replace('/pt', '/pt-PT') + req.nextUrl.search, req.url),
    );
  }

  if (req.nextUrl.locale === 'default') {
    const locale = req.cookies.get('NEXT_LOCALE')?.value ?? 'en';

    return NextResponse.redirect(
      new URL(`/${locale}${req.nextUrl.pathname}${req.nextUrl.search}`, req.url),
    );
  }

  return undefined;
}

/* Only paths without a locale need the redirects above. A wider matcher makes the browser ask the
   server about every navigation before it shows the next page. */
export const config = {
  matcher: [{ source: '/default/:path*', locale: false }],
};
