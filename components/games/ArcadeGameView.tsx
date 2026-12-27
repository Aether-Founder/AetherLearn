'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Zap, Coins } from 'lucide-react';
import GameFrame, { type GameFrameHandle } from '@/components/games/GameFrame';
import { useGameQuestionGate } from './GameQuestionGate';
import { submitGameScore } from '@/lib/game-score-client';
import type { ArcadeGameDefinition } from '@/lib/arcade-games';
import {
  beginGameSession,
  endGameSession,
  getGamificationState,
  type GamificationState,
} from '@/lib/gamification';

/**
 * ArcadeGameView — hosts a standalone arcade game (iframe + postMessage bridge)
 * and wires the shared economy: 20 energy per run start, coins + XP on game over.
 *
 * `studySetId` is forwarded for future study integration (question gates fed
 * from the set the player launched from); unused by games that don't ask.
 */
export default function ArcadeGameView({
  game,
  studySetId,
  onQuit,
}: {
  game: ArcadeGameDefinition;
  studySetId?: string;
  onQuit?: () => void;
}) {
  const frameRef = useRef<GameFrameHandle>(null);
  const gate = useGameQuestionGate(studySetId, frameRef);
  const [econ, setEcon] = useState<GamificationState | null>(null);
  const [lastState, setLastState] = useState('menu');
  const [result, setResult] = useState<{ score: number; coins: number } | null>(null);
  const chargingRef = useRef(false);
  const studySetRef = useRef(studySetId);
  studySetRef.current = studySetId;

  useEffect(() => {
    void getGamificationState().then(setEcon);
  }, []);

  useEffect(() => {
    frameRef.current?.sendCommand('enable-questions', { enabled: !!studySetId });
  }, [studySetId]);

  const refreshEcon = useCallback(() => {
    void getGamificationState().then(setEcon);
  }, []);

  const handleState = useCallback(
    (state: string) => {
      // Charge energy only when a NEW run begins (menu/over -> playing).
      // Pause/resume also emits 'playing', so we gate on the previous state.
      const isNewRun = state === 'playing' && (lastState === 'menu' || lastState === 'over');
      setLastState(state);
      if (state === 'over' || state === 'menu') gate.reset();
      if (isNewRun && !chargingRef.current) {
        chargingRef.current = true;
        void beginGameSession().then((next) => {
          if (next) setEcon(next);
          chargingRef.current = false;
        });
      }
    },
    [lastState, gate.reset]
  );

  const handleGameOver = useCallback(
    (data: { score: number }) => {
      void submitGameScore(game.id, data.score, studySetRef.current);
      void endGameSession(data.score).then((coins) => {
        setResult({ score: data.score, coins });
        refreshEcon();
      });
    },
    [refreshEcon, game.id]
  );

  return (
    <div className="relative h-full min-h-0 w-full">
      {/* Slim host bar — economy status + exit */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent px-4 py-2 text-sm text-white">
        {onQuit ? (
          <button
            onClick={onQuit}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{game.title}</span>
          </button>
        ) : (
          <span className="px-2 text-white/80">{game.title}</span>
        )}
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

      <GameFrame
        ref={frameRef}
        src={game.src}
        title={game.title}
        messageSource={game.messageSource}
        commandSource={game.commandSource}
        onReady={() => frameRef.current?.sendCommand('enable-questions', { enabled: !!studySetRef.current })}
        onQuestion={() => void gate.request()}
        onAnswer={(answer) => void gate.answer(answer)}
        onStateChange={handleState}
        onGameOver={handleGameOver}
      />

      {gate.overlay}
      {/* Post-run reward toast */}
      {result && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center">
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
  );
}
