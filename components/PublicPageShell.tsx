'use client';

import { GuestNav } from '@/components/GuestNav';
import { SiteFooter } from '@/components/SiteFooter';

/**
 * Minimal public shell for guests — guest navbar (logo + login + sign up)
 * instead of the full app navigation. Used by legal/static pages.
 */
export function PublicPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <GuestNav />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pt-24 pb-24 sm:px-6">{children}</main>
      <SiteFooter />
    </div>
  );
}
