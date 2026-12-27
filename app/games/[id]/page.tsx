'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Zap, Coins } from 'lucide-react';
import GameFrame, { type GameFrameHandle } from '@/components/games/GameFrame';
import { getArcadeGame } from '@/lib/arcade-games';
import {
  beginGameSession,
  endGameSession,
  getGamificationState,
  type GamificationState,
} from '@/lib/gamification';

export default function ArcadeGamePage() {
  const params = useParams<{ id: string }>();
  const game = getArcadeGame(params.id);

  const frameRef = useRef<GameFrameHandle>(null);
  const [econ, setEcon] = useState<GamificationState | null>(null);
  const [lastState, setLastState] = useState('menu');
  const [result, setResult] = useState<{ score: number; coins: number } | null>(null);
  const chargingRef = useRef(false);

  useEffect(() => {
    void getGamificationState().then(setEcon);
  }, []);

  const refreshEcon = useCallback(() => {
    void getGamificationState().then(setEcon);
  }, []);

  const handleState = useCallback(
    (state: string) => {
      // Charge 20 energy only when a NEW run begins (menu/over -> playing).
      // Pause/resume also emits 'playing', so we gate on the previous state.
      const isNewRun = state === 'playing' && (lastState === 'menu' || lastState === 'over');
      setLastState(state);
      if (isNewRun && !chargingRef.current) {
        chargingRef.current = true;
        void beginGameSession().then((next) => {
          if (next) setEcon(next);
          chargingRef.current = false;
        });
      }
    },
    [lastState]
  );

  const handleGameOver = useCallback(
    (data: { score: number }) => {
      void endGameSession(data.score).then((coins) => {
        setResult({ score: data.score, coins });
        refreshEcon();
      });
    },
    [refreshEcon]
  );

  if (!game) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-background">
        <p className="text-muted-foreground">Game not found.</p>
        <Link href="/games" className="text-primary underline">Back to games</Link>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-[#03050f]">
      {/* Slim host bar — economy status + exit */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#0a0d24] px-4 py-2 text-sm text-white">
        <Link
          href="/games"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">{game.title}</span>
        </Link>
        <div className="flex items-center gap-3">
          {econ && (
            <>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Zap className="h-3.5 w-3.5" /> {econ.energy}
              </span>
              <span className="inline-flex items-center gap-1 text-yellow-300">
                <Coins className="h-3.5 w-3.5" /> {econ.studyCoins}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Game surface */}
      <div className="relative min-h-0 flex-1">
        <GameFrame
          ref={frameRef}
          src={game.src}
          title={game.title}
          messageSource={game.messageSource}
          commandSource={game.commandSource}
          onStateChange={handleState}
          onGameOver={handleGameOver}
        />

        {/* Post-run reward toast */}
        {result && (
          <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center">
            <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-yellow-300/30 bg-black/80 px-5 py-3 text-white shadow-xl backdrop-blur">
              <span className="text-lg font-bold">{result.score.toLocaleString()}</span>
              <span className="text-sm text-white/70">points</span>
              {result.coins > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-yellow-400/20 px-3 py-1 text-sm font-semibold text-yellow-300">
                  <Coins className="h-3.5 w-3.5" /> +{result.coins}
                </span>
              )}
              <button
                onClick={() => setResult(null)}
                className="ml-1 text-white/50 transition-colors hover:text-white"
                aria-label="Dismiss"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
