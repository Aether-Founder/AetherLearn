'use client';

import { useEffect, useState } from 'react';
import { fetchGameScores, type GameScore } from '@/lib/game-score-client';

export function ArcadeScores() {
  const [scores, setScores] = useState<GameScore[]>([]);
  useEffect(() => { void fetchGameScores().then(setScores); }, []);
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Your high scores</h2>
      {scores.length ? (
        <div className="divide-y divide-border rounded-2xl border border-border bg-card">
          {scores.map((s) => <div key={s.game_id + s.scope_id} className="flex justify-between gap-3 p-3 text-sm">
            <span>{s.game_id}{s.scope_id !== 'arcade' ? ' · study set' : ''}</span>
            <strong className="tabular-nums">{Number(s.score).toLocaleString()}</strong>
          </div>)}
        </div>
      ) : <p className="text-sm text-muted-foreground">Sign in and finish a game to sync your scores.</p>}
    </section>
  );
}
