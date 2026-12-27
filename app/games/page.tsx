'use client';

import Link from 'next/link';
import { AppShell, PageHeader } from '@/components/AppShell';
import { Zap, Trophy, Gamepad2 } from 'lucide-react';
import { ArcadeScores } from '@/components/games/ArcadeScores';
import { ARCADE_GAMES } from '@/lib/arcade-games';
import { getGamificationState, type GamificationState } from '@/lib/gamification';
import { useEffect, useState } from 'react';

export default function GamesPage() {
  const [state, setState] = useState<GamificationState | null>(null);

  useEffect(() => {
    void getGamificationState().then(setState);
  }, []);

  const arcade = ARCADE_GAMES.filter((g) => g.available);
  const comingSoon = ARCADE_GAMES.filter((g) => !g.available);

  return (
    <AppShell>
      <PageHeader
        eyebrow="Gamification"
        title="Games"
        description="Play arcade runners and study games to earn Study Coins and XP. Each session costs 20 energy."
      />

      <div className="mt-8 max-w-3xl space-y-8">
        {state && (
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              {state.energy} ⚡
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1">
              🪙 {state.studyCoins}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1">
              <Trophy className="h-3.5 w-3.5 text-sky-400" />
              {state.xp} XP
            </span>
          </div>
        )}

        <Link href="/games/lobby" className="inline-flex rounded-xl border border-border bg-card px-4 py-2 font-medium hover:border-primary">Classroom and Pong lobbies</Link>
        <ArcadeScores />
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <Gamepad2 className="h-4 w-4" /> Arcade
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {arcade.map((game) => (
              <Link
                key={game.id}
                href={`/games/${game.id}`}
                className="group rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/50 hover:bg-secondary/50"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-3xl">{game.emoji}</span>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    {game.energyCost} ⚡ / run
                  </span>
                </div>
                <h3 className="text-lg font-semibold group-hover:text-primary">{game.title}</h3>
                <p className="mt-0.5 text-xs font-medium text-muted-foreground">{game.tagline}</p>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{game.description}</p>
              </Link>
            ))}
            {comingSoon.map((game) => (
              <div
                key={game.id}
                className="rounded-2xl border border-dashed border-border bg-card/50 p-5 opacity-70"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-3xl grayscale">{game.emoji}</span>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    Soon
                  </span>
                </div>
                <h3 className="text-lg font-semibold">{game.title}</h3>
                <p className="mt-0.5 text-xs font-medium text-muted-foreground">{game.tagline}</p>
              </div>
            ))}
          </div>
        </section>

        <Link href="/games/lobby" className="inline-flex rounded-xl border border-border bg-card px-4 py-2 font-medium hover:border-primary">Classroom and Pong lobbies</Link>
        <ArcadeScores />
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Study games
          </h2>
          <p className="text-sm text-muted-foreground">
            Flashcard-powered games live inside each study set — open any set and pick a mode.
          </p>
        </section>
      </div>
    </AppShell>
  );
}
