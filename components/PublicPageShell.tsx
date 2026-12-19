'use client';

import { GuestNav } from '@/components/GuestNav';

/**
 * Minimal public shell for guests — guest navbar (logo + login + sign up)
 * instead of the full app navigation. Used by legal/static pages.
 */
export function PublicPageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <GuestNav />
      <main className="mx-auto w-full max-w-4xl px-4 pt-24 pb-24 sm:px-6">{children}</main>
    </div>
  );
}
