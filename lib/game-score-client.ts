'use client';

import { authFetch } from '@/lib/auth-token';

export interface GameScore {
  game_id: string;
  scope_id: string;
  score: number | string;
  updated_at: string;
}

export async function fetchGameScores(): Promise<GameScore[]> {
  try {
    const response = await authFetch('/api/game-scores', { cache: 'no-store' });
    if (!response.ok) return [];
    return (await response.json()).scores ?? [];
  } catch { return []; }
}

export async function submitGameScore(gameId: string, score: number, studySetId?: string): Promise<void> {
  try {
    await authFetch('/api/game-scores', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId, score, studySetId: studySetId || undefined }),
    });
  } catch { /* Local scores remain available offline. */ }
}
