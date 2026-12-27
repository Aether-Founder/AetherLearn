'use client';

/**
 * Gamification v1 economy — hearts, energy, study coins, XP, streaks.
 * See docs/UNIVERSAL_APP_PLAN.md (Phase 4).
 *
 * Free-plan (Basis) rules implemented here:
 *  - Hearts: 5 max, -1 per wrong answer, daily reset at midnight
 *  - Energy: 100 cap, -20 per game start, +1 per 6 min (lazy regen)
 *  - Study coins: earned in games, spent on heart refills
 *  - XP: +10 per action, level = floor(sqrt(xp / 100))
 *  - Streak: consecutive days with study activity
 *
 * During the "Temporarily Free Launch" phase nothing is hard-blocked;
 * limits are tracked and displayed but enforcement comes later.
 */

import { supabase } from '@/lib/supabase/client';
import { getClientPlan } from '@/lib/billing/plan-client';

export const HEARTS_MAX = 5;
export const HEART_REFILL_COST = 100; // coins per +1 heart
export const HEART_FULL_REFILL_COST = 400; // coins per full refill
export const ENERGY_MAX = 100;
export const ENERGY_GAME_COST = 20;
export const ENERGY_REGEN_MS = 6 * 60 * 1000; // +1 energy per 6 minutes
export const XP_PER_ACTION = 10;

export interface GamificationState {
  hearts: number;
  energy: number;
  studyCoins: number;
  xp: number;
  level: number;
  streakDays: number;
  gamificationEnabled: boolean;
}

export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100));
}

interface UserRow {
  id: string;
  hearts: number | null;
  energy: number | null;
  last_energy_updated_at: string | null;
  study_coins: number | null;
  xp: number | null;
  streak_days: number | null;
  longest_streak_days: number | null;
  last_study_date: string | null;
  gamification_enabled: boolean | null;
}

let cachedUserId: string | null | undefined;

async function getUserId(): Promise<string | null> {
  if (cachedUserId !== undefined) return cachedUserId;
  const { data } = await supabase.auth.getUser();
  cachedUserId = data.user?.id ?? null;
  return cachedUserId;
}

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Fetch the user's economy row and apply lazy updates:
 *  - energy regen (+1 per 6 min, capped at 100)
 *  - daily heart reset + streak rollover when the date changed
 * Persists corrections back to the DB when they occur.
 */
export async function getGamificationState(): Promise<GamificationState | null> {
  const userId = await getUserId();
  if (!userId) return null;

  const { data, error } = await supabase
    .from('users')
    .select(
      'hearts, energy, last_energy_updated_at, study_coins, xp, streak_days, longest_streak_days, last_study_date, gamification_enabled'
    )
    .eq('id', userId)
    .single();

  if (error || !data) return null;
  const row = data as UserRow;

  const now = Date.now();
  const today = todayString();
  const patch: Record<string, unknown> = {};

  // Lazy energy regen
  let energy = row.energy ?? ENERGY_MAX;
  const lastEnergyAt = row.last_energy_updated_at
    ? new Date(row.last_energy_updated_at).getTime()
    : now;
  const regenTicks = Math.floor((now - lastEnergyAt) / ENERGY_REGEN_MS);
  if (regenTicks > 0) {
    energy = Math.min(ENERGY_MAX, energy + regenTicks);
    patch.energy = energy;
    patch.last_energy_updated_at = new Date(now).toISOString();
  }

  // Daily rollover: hearts reset, streak update
  let hearts = row.hearts ?? HEARTS_MAX;
  let streakDays = row.streak_days ?? 0;
  const lastStudyDate = row.last_study_date ?? null;
  if (lastStudyDate !== today) {
    hearts = HEARTS_MAX;
    if (lastStudyDate) {
      const yesterday = new Date(now - 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      streakDays = lastStudyDate === yesterday ? streakDays + 1 : 1;
    } else {
      streakDays = 1;
    }
    patch.hearts = hearts;
    patch.streak_days = streakDays;
    patch.last_study_date = today;
    const longest = Math.max(row.longest_streak_days ?? 0, streakDays);
    if (longest > (row.longest_streak_days ?? 0)) patch.longest_streak_days = longest;
  }

  if (Object.keys(patch).length > 0) {
    await supabase.from('users').update(patch as never).eq('id', userId);
  }

  const xp = row.xp ?? 0;
  return {
    hearts,
    energy,
    studyCoins: row.study_coins ?? 0,
    xp,
    level: levelFromXp(xp),
    streakDays,
    gamificationEnabled: row.gamification_enabled ?? false,
  };
}

async function updateUser(patch: Record<string, unknown>): Promise<void> {
  const userId = await getUserId();
  if (!userId) return;
  await supabase
    .from('users')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', userId);
}

/**
 * Called when a game starts: turns gamification ON (if off) and spends
 * 20 energy. Returns the refreshed state, or null for guests.
 */
export async function beginGameSession(): Promise<GamificationState | null> {
  const state = await getGamificationState();
  if (!state) return null;

  // Plus/Pro: unlimited energy — enable gamification without spending.
  const { active: paidActive } = await getClientPlan();
  const patch: Record<string, unknown> = paidActive
    ? {}
    : { energy: Math.max(0, state.energy - ENERGY_GAME_COST) };
  if (!state.gamificationEnabled) patch.gamification_enabled = true;
  await updateUser(patch);

  return {
    ...state,
    energy: (patch.energy as number) ?? state.energy,
    gamificationEnabled: true,
  };
}

/** -1 heart on a wrong answer (floor 0). Paid plans: unlimited hearts. */
export async function loseHeart(): Promise<void> {
  const { active: paidActive } = await getClientPlan();
  if (paidActive) return;
  const state = await getGamificationState();
  if (!state) return;
  await updateUser({ hearts: Math.max(0, state.hearts - 1) });
}

/** +XP for a correct action. */
export async function awardXp(amount: number = XP_PER_ACTION): Promise<void> {
  const state = await getGamificationState();
  if (!state) return;
  await updateUser({ xp: state.xp + amount });
}

/**
 * Called when a game ends: awards study coins scaled to the score
 * (~10–60 coins per run) plus a small XP bonus.
 * Returns the coins awarded (0 for guests).
 */
export async function endGameSession(score: number): Promise<number> {
  const state = await getGamificationState();
  if (!state) return 0;
  // Pro plan: 2x study coins.
  const { plan, active: paidActive } = await getClientPlan();
  const multiplier = paidActive && plan === 'pro' ? 2 : 1;
  const coins = Math.min(60, Math.max(10, Math.floor(score))) * multiplier;
  await updateUser({
    study_coins: state.studyCoins + coins,
    xp: state.xp + XP_PER_ACTION,
  });
  return coins;
}

/** Buy +1 heart for 100 coins (or full refill for 400). */
export async function refillHearts(full = false): Promise<boolean> {
  // Paid plans have unlimited hearts — nothing to buy.
  const { active: paidActive } = await getClientPlan();
  if (paidActive) return true;
  const state = await getGamificationState();
  if (!state) return false;
  const cost = full ? HEART_FULL_REFILL_COST : HEART_REFILL_COST;
  const target = full ? HEARTS_MAX : state.hearts + 1;
  if (state.studyCoins < cost || target > HEARTS_MAX) return false;
  await updateUser({
    study_coins: state.studyCoins - cost,
    hearts: target,
  });
  return true;
}

let enabledCache: { value: boolean; at: number } | null = null;

async function isGamificationEnabled(): Promise<boolean> {
  if (enabledCache && Date.now() - enabledCache.at < 60_000) {
    return enabledCache.value;
  }
  const state = await getGamificationState();
  const value = state?.gamificationEnabled ?? false;
  enabledCache = { value, at: Date.now() };
  return value;
}

/**
 * Called for every graded study answer (flashcards, MCQ, test, games).
 * Only acts while gamification is enabled: correct → +XP, wrong → -1 heart.
 * Fire-and-forget; failures are swallowed so studying never breaks.
 */
export function onStudyAnswer(isCorrect: boolean): void {
  void (async () => {
    try {
      if (!(await isGamificationEnabled())) return;
      if (isCorrect) {
        await awardXp(XP_PER_ACTION);
      } else {
        await loseHeart();
        await awardXp(XP_PER_ACTION);
      }
    } catch {
      // economy is best-effort
    }
  })();
}

/** Drop the cached enabled flag (e.g. after Settings writes the column directly). */
export function invalidateGamificationCache(): void {
  enabledCache = null;
}

/** Manually enable/disable gamification from Settings. */
export async function setGamificationEnabled(enabled: boolean): Promise<void> {
  enabledCache = { value: enabled, at: Date.now() };
  await updateUser({ gamification_enabled: enabled });
}
