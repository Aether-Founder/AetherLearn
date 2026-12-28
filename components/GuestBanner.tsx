'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogIn, UserPlus } from 'lucide-react';
import { useUser } from '@/hooks/useAuth';
import { useTranslation } from '@/lib/useTranslation';
import { cn } from '@/lib/utils';

const HIDDEN_PREFIXES = [
  '/login',
  '/register',
  '/reset-password',
  '/logout',
  '/admin',
  '/landing',
  // PublicPageShell routes already show login/signup in GuestNav
  '/privacy',
  '/terms',
  '/rights-contact',
  '/en/privacy',
  '/en/terms',
  '/nl/privacy',
  '/nl/terms',
];

export function GuestBanner() {
  const { user, loading } = useUser();
  const pathname = usePathname();
  const { t } = useTranslation();

  if (loading || user) return null;
  if (HIDDEN_PREFIXES.some((prefix) => pathname?.startsWith(prefix))) return null;

  const isMetalBg = pathname?.startsWith('/exam/subjects') || pathname?.startsWith('/exam/study');

  return (
    <>
    <div className={cn(
      'fixed inset-x-0 bottom-0 z-40 border-t border-border',
      isMetalBg ? 'bg-transparent' : 'bg-background/95 backdrop-blur'
    )}>
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-3 px-4 py-3">
        <span className="text-sm text-muted-foreground">{t('guest_banner_text', "You're browsing as a guest.")}</span>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-accent"
          >
            <LogIn className="h-4 w-4" />
            {t('guest_login', 'Log in')}
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <UserPlus className="h-4 w-4" />
            {t('guest_signup', 'Sign up')}
          </Link>
        </div>
      </div>
    </div>
    {/* In-flow spacer: reserves the banner's height at the bottom of the
        document so fixed positioning never covers page content. */}
    <div aria-hidden className="h-24" />
    </>
  );
}
