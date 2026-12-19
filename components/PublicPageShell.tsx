'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/useTranslation';

/**
 * Minimal public shell for guests — mirrors the landing page navbar
 * (logo + login + sign up) instead of the full app navigation.
 */
export function PublicPageShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <img
                src="/icons/aetherlearn/icon-96x96.png"
                alt="AetherLearn"
                className="h-4 w-4"
              />
              <span className="font-display text-xl font-semibold">AetherLearn</span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              <Link
                href="/login"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {t('home_login', 'Log in')}
              </Link>
              <Button asChild size="sm">
                <Link href="/register">{t('landing_nav_signup', 'Sign up')}</Link>
              </Button>
            </div>

            <button
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-background p-4">
            <div className="flex flex-col gap-4">
              <Link
                href="/login"
                className="text-sm text-muted-foreground hover:text-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t('home_login', 'Log in')}
              </Link>
              <Button asChild size="sm" className="w-full">
                <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                  {t('landing_nav_signup', 'Sign up')}
                </Link>
              </Button>
            </div>
          </div>
        )}
      </nav>

      <main className="mx-auto w-full max-w-4xl px-4 pt-24 pb-24 sm:px-6">{children}</main>
    </div>
  );
}
