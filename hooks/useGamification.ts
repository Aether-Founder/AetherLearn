'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getGamificationState,
  setGamificationEnabled,
  type GamificationState as EconomyState,
} from '@/lib/gamification';

export interface GamificationState {
  enabled: boolean;
  totalXP: number;
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string | null;
}

function toLegacyState(s: EconomyState | null): GamificationState {
  return {
    enabled: s?.gamificationEnabled ?? false,
    totalXP: s?.xp ?? 0,
    currentStreak: s?.streakDays ?? 0,
    longestStreak: s?.streakDays ?? 0,
    lastStudyDate: null,
  };
}

/**
 * Real gamification state backed by the users economy columns
 * (migration 051) via lib/gamification.ts. Replaces the Phase-0 stub.
 */
export function useGamification() {
  const [state, setState] = useState<GamificationState>({
    enabled: false,
    totalXP: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastStudyDate: null,
  });
  const [loading, setLoading] = useState(true);

  const loadGamificationState = useCallback(async () => {
    try {
      const economy = await getGamificationState();
      setState(toLegacyState(economy));
    } catch {
      // guests / offline: keep defaults
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGamificationState();
  }, [loadGamificationState]);

  const addXP = async (amount: number) => {
    // XP is awarded server-side through lib/gamification awardXp paths;
    // this hook only reflects state. Trigger a refetch after mutations
    // elsewhere by calling refetch().
    void amount;
    await loadGamificationState();
  };

  const updateStreak = async () => {
    // Streak rollover happens lazily inside getGamificationState().
    await loadGamificationState();
  };

  const toggleGamification = async () => {
    await setGamificationEnabled(!state.enabled);
    await loadGamificationState();
  };

  return {
    state,
    loading,
    addXP,
    updateStreak,
    toggleGamification,
    refetch: loadGamificationState,
  };
}
