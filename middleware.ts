import createMiddleware from 'next-intl/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

// Same as the redirects in vercel.json, which Cloudflare does not read. Done here and not in
// next.config.ts because redirects from there carry no security headers on Cloudflare.
const movedPages: Record<string, string> = {
  '/home': '/',
  '/portfolio': '/work',
  '/projects': '/work',
};

export function middleware(request: NextRequest) {
  // Skip locale handling for API routes and static files
  const { pathname } = request.nextUrl;

  const movedTo = Object.hasOwn(movedPages, pathname) ? movedPages[pathname] : undefined;
  if (movedTo) {
    const url = request.nextUrl.clone();
    url.pathname = movedTo;
    const response = NextResponse.redirect(url, 308);
    applySecurityHeaders(response, request);
    return response;
  }

  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/studio') ||
    pathname === '/offline' ||
    pathname.startsWith('/_next') ||
    pathname.match(/\.(js|css|png|jpg|jpeg|gif|ico|svg|webp|woff|woff2|ttf|eot|json|mp4|webm|ogg|mp3|wav|pdf)$/)
  ) {
    const response = NextResponse.next();
    applySecurityHeaders(response, request);
    return response;
  }

  // Handle locale routing
  const response = intlMiddleware(request);
  applySecurityHeaders(response, request);
  return response;
}

function applySecurityHeaders(response: NextResponse, request: NextRequest) {
  const securityHeaders: Record<string, string> = {
    'X-Frame-Options': 'SAMEORIGIN',
    'X-Content-Type-Options': 'nosniff',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=(), payment=(), usb=()',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
    'Cross-Origin-Embedder-Policy': 'credentialless',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'cross-origin',
  };

  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  if (request.nextUrl.pathname.startsWith('/api/')) {
    response.headers.set('Access-Control-Allow-Origin', process.env.NODE_ENV === 'production' ? 'https://your-domain.com' : '*');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sw.js|sitemap.xml|robots.txt|icons|manifest|videos|images).*)',
  ],
};
