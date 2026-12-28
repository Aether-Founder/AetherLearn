'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useTranslation } from '@/lib/useTranslation';

export function SiteFooter() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-border">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-8 text-xs text-muted-foreground w-full max-w-[1920px] mx-auto">
        <Link href="/" className="flex items-center gap-1">
          <Image
            src="/assets/favicon.png"
            alt=""
            width={64}
            height={64}
            className="h-4 w-4 rounded-md object-contain"
            aria-hidden="true"
          />
          <div className="hidden sm:block flex flex-col">
            <span className="font-display text-2xl font-semibold tracking-tight leading-none">
              Aether
            </span>
            <span className="font-display text-sm font-medium tracking-tight leading-none" style={{ paddingTop: '8px' }}>
              Learn
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/privacy" className="hover:text-foreground transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-foreground transition-colors">
            {t('home_footer_terms')}
          </Link>
        </div>
      </div>
    </footer>
  );
}
