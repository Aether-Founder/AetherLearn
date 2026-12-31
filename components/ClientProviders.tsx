'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { ThemeProvider } from '@/components/ThemeProvider';
import { ColorThemeProvider } from '@/components/ColorThemeProvider';
import { SupabaseProvider } from '@/components/providers/SupabaseProvider';
import { I18nProvider } from '@/components/I18nProvider';
import { SyncManager } from '@/lib/offline/sync';
import { Toaster } from 'sonner';
import { ThemeSelectionModal } from '@/components/ThemeSelectionModal';
import { ConsentGate } from '@/components/ConsentGate';

// Force client-side rendering
export const dynamic = 'force-dynamic';

function AccountConsentGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The local project roadmap contains no learner account data.
  if (pathname === '/project-roadmap' || pathname === '/production-audit') return <>{children}</>;
  return <ConsentGate>{children}</ConsentGate>;
}

export function ClientProviders({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    SyncManager.init();
    import('@/lib/dev-commands').then((m) => m.registerDevCommands());

    // Register the service worker in production only — in dev it would
    // cache HMR assets and break hot reload.
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch((err) => {
        console.warn('Service worker registration failed:', err);
      });

      // When a new SW version activates, reload once so the page runs the
      // fresh bundle instead of stale cached code.
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'aether:sw-updated') {
          window.location.reload();
        }
      });
    }
  }, []);

  return (
    <SupabaseProvider>
      <ColorThemeProvider>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <I18nProvider>
            <AccountConsentGate>{children}</AccountConsentGate>
            <ThemeSelectionModal />
            <Toaster richColors position="bottom-right" />
          </I18nProvider>
        </ThemeProvider>
      </ColorThemeProvider>
    </SupabaseProvider>
  );
}
