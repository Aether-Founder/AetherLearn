'use client';

import { supabase } from '@/lib/supabase/client';
import type { CosmeticKind } from '@/lib/coins';

export const HEARTS_MAX = 5;
export const ENERGY_MAX = 100;
export const ENERGY_GAME_COST = 20;
export const ECONOMY_CHANGED = 'aether:economy-changed';

export interface InventoryItem {
  item_id: string;
  kind: CosmeticKind;
  equipped: boolean;
}

export interface GamificationState {
  hearts: number;
  energy: number;
  studyCoins: number;
  xp: number;
  level: number;
  streakDays: number;
  gamificationEnabled: boolean;
  inventory: InventoryItem[];
  sessionId?: string | null;
  earned?: number;
  unlocked?: string[];
}

export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 100));
}

type EconomyAction = 'state' | 'start_game' | 'finish_game' | 'study_answer' | 'refill' | 'purchase' | 'equip' | 'unequip';

export async function economyAction(
  action: EconomyAction,
  fields: { item?: string; sessionId?: string | null; score?: number; answer?: string; reverse?: boolean } = {}
): Promise<GamificationState | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;
    const response = await fetch('/api/economy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      body: JSON.stringify({ action, ...fields }),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const result = await response.json() as GamificationState;
    result.level = levelFromXp(result.xp);
    if (action !== 'state' && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ECONOMY_CHANGED, { detail: result }));
    }
    return result;
  } catch {
    return null;
  }
}

let stateRequest: Promise<GamificationState | null> | null = null;
export function getGamificationState(): Promise<GamificationState | null> {
  if (!stateRequest) {
    stateRequest = economyAction('state').finally(() => { stateRequest = null; });
  }
  return stateRequest;
}

// A run consumes its server-issued session once. Awaiting the start also
// handles games that finish before the start request has returned.
let activeRun: Promise<GamificationState | null> | null = null;

export function beginGameSession(): Promise<GamificationState | null> {
  activeRun = economyAction('start_game');
  return activeRun;
}

export async function endGameSession(score: number): Promise<number> {
  const run = activeRun;
  activeRun = null;
  const state = run ? await run : null;
  if (!state?.sessionId) return 0;
  const result = await economyAction('finish_game', { sessionId: state.sessionId, score });
  return result?.earned ?? 0;
}

export async function refillHearts(full = false): Promise<boolean> {
  return !!(await economyAction('refill', { item: full ? 'full' : 'heart' }));
}

export function onStudyAnswer(cardId: string, answer: string, reverse = false): void {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cardId)) return;
  void economyAction('study_answer', { item: cardId, answer, reverse });
}

export function invalidateGamificationCache(): void {
  // State is fetched from the server on each read.
}

export async function setGamificationEnabled(enabled: boolean): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { error } = await supabase.from('users').update({ gamification_enabled: enabled } as never).eq('id', user.id);
  if (!error && typeof window !== 'undefined') window.dispatchEvent(new Event(ECONOMY_CHANGED));
}
