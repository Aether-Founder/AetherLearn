/**
 * Middleware for Authentication and Route Protection
 *
 * This middleware runs on every request and:
 * 1. Refreshes the user's session if needed
 * 2. Protects authenticated routes (dashboard, subjects, etc.)
 * 3. Redirects unauthenticated users to login
 * 4. Redirects authenticated users away from login/register pages
 */

import { createServerClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import type { Database } from '@/types/database.types';
import { rateLimits } from '@/lib/rate-limit';

export async function middleware(req: NextRequest) {
  // Serve content JSON through the visibility checks, including static books.
  if (req.nextUrl.pathname.startsWith('/content/') && req.nextUrl.pathname.endsWith('.json')) {
    const url = req.nextUrl.clone();
    url.pathname = `/api/public-content/${req.nextUrl.pathname.slice('/content/'.length)}`;
    return NextResponse.rewrite(url);
  }
  let res = NextResponse.next({
    request: {
      headers: req.headers,
    },
  });

  if (req.nextUrl.pathname.startsWith('/api/') && req.nextUrl.pathname !== '/api/health' && rateLimits) {
    const key = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'anonymous';
    const limiter = req.nextUrl.pathname.startsWith('/api/admin/auth')
      ? rateLimits.auth
      : rateLimits.general;
    const result = await limiter.limit(key);
    if (!result.success) {
      return NextResponse.json({ success: false, error: 'Te veel verzoeken. Probeer het later opnieuw.' }, {
        status: 429,
        headers: { 'Retry-After': String(Math.ceil((result.reset - Date.now()) / 1000)) },
      });
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Skip middleware if env vars are missing (allows build to succeed)
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('⚠️  Supabase environment variables not configured. Auth will be disabled.');
    return res;
  }

  // Validate URL format
  try {
    new URL(supabaseUrl);
  } catch {
    console.error('❌ Invalid NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl);
    return res;
  }

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(cookiesToSet) {
        res = NextResponse.next({
          request: {
            headers: req.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });

  // Refresh session if expired - required for Server Components
  let session = null;
  try {
    const { data } = await supabase.auth.getSession();
    session = data.session;
  } catch (error) {
    console.warn('Failed to get session in middleware:', error);
    // Continue without session - allows app to load even if Supabase is unreachable
  }

  // Define route patterns
  const isAuthPage =
    req.nextUrl.pathname.startsWith('/login') ||
    req.nextUrl.pathname.startsWith('/register') ||
    req.nextUrl.pathname.startsWith('/reset-password');

  // All pages are publicly viewable — logged-out users see a bottom banner
  // with login/signup instead of being redirected.

  // Admin subpages require the admin session cookie (validated by the APIs);
  // redirect guests to the admin login page.
  const isAdminSubpage =
    req.nextUrl.pathname.startsWith('/admin/') ||
    (req.nextUrl.pathname.startsWith('/admin') && req.nextUrl.pathname !== '/admin');
  if (isAdminSubpage && !req.cookies.get('aether_admin_session')?.value) {
    return NextResponse.redirect(new URL('/admin', req.url));
  }

  // If user is logged in and trying to access auth pages
  if (session && isAuthPage) {
    return NextResponse.redirect(new URL('/', req.url));
  }

  return res;
}

// Specify which routes this middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - api routes (we'll handle auth there separately)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
