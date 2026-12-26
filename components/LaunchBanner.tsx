'use client';

import { useEffect, useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import { useTranslation } from '@/lib/useTranslation';

const DISMISS_KEY = 'aether-launch-banner-dismissed';

/**
 * "Temporarily Free Launch" strip shown until billing ships.
 * Dismissible; dismissal persists in localStorage. Display-only —
 * all limits remain unlocked during the launch phase.
 */
export function LaunchBanner() {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(localStorage.getItem(DISMISS_KEY) !== '1');
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative z-40 flex items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-700 dark:text-amber-300">
      <Sparkles className="h-3.5 w-3.5 shrink-0" />
      <span>
        {t(
          'launch_banner_text',
          'Temporarily Free Launch — every feature is unlocked. Plans & limits are shown for preview.'
        )}
      </span>
      <button
        onClick={dismiss}
        className="absolute right-2 rounded p-1 hover:bg-amber-500/20"
        aria-label={t('dismiss', 'Dismiss')}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
