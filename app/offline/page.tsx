'use client';

import { useTranslation } from '@/lib/useTranslation';
import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="mx-auto w-16 h-16 rounded-full bg-secondary flex items-center justify-center">
          <WifiOff className="w-8 h-8 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">
            {t('shell_offline_title')}
          </h1>
          <p className="text-muted-foreground">
            {t('shell_offline_desc')}
          </p>
        </div>
        <button
          onClick={() => window.location.reload()}
          className="h-10 px-6 bg-primary text-primary-foreground text-sm font-medium rounded-md hover:opacity-90 transition-opacity"
        >
          {t('shell_offline_retry')}
        </button>
      </div>
    </div>
  );
}
