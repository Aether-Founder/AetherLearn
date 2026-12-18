'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

const CACHE_KEY = 'aether_gamification_enabled';

/**
 * Single source of truth for the user's gamification preference
 * (users.gamification_enabled). ON = gamification elements visible;
 * OFF = focused mode (default for new users).
 * Cached in localStorage so UI doesn't flicker while the profile loads.
 */
export function useGamificationEnabled(): boolean {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const cached = window.localStorage.getItem(CACHE_KEY);
      return cached === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) return;

      const { data } = await supabase
        .from('users')
        .select('gamification_enabled')
        .eq('id', userId)
        .maybeSingle();

      if (cancelled || !data) return;
      const value = Boolean((data as any).gamification_enabled);
      setEnabled(value);
      try {
        window.localStorage.setItem(CACHE_KEY, String(value));
      } catch {
        /* ignore */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return enabled;
}
