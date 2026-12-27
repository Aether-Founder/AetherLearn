'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLearningPlatformStore } from '@/store/useLearningPlatformStore';
import { getGameById } from '@/lib/learning-platform/game-registry';
import { getHighScore, saveHighScore, type GameScoreId } from '@/lib/learning-platform/game-scores';
import { fetchGameScores, submitGameScore } from '@/lib/game-score-client';
import { endGameSession } from '@/lib/gamification';
import type { LearningMode } from '@/types/learning-platform';
import { useTranslation } from '@/lib/useTranslation';
import { Confetti } from './ui/Confetti';

export function GameShell({
  gameId,
  onQuit,
  children,
}: {
  gameId: LearningMode;
  onQuit: () => void;
  children: (api: {
    reportScore: (score: number) => void;
    score: number;
    setScore: React.Dispatch<React.SetStateAction<number>>;
    isHighScore: boolean;
    showHighScoreLabel: boolean;
  }) => React.ReactNode;
}) {
  const { t } = useTranslation();
  const studySetId = useLearningPlatformStore((s) => s.studySet?.id ?? '');
  const game = getGameById(gameId);
  const scoreId = (game?.scoreId ?? 'blast') as GameScoreId;
  const lowerIsBetter = game?.lowerScoreIsBetter ?? false;

  const [remoteBest, setRemoteBest] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    if (studySetId) void fetchGameScores().then((scores) => {
      const row = scores.find((s) => s.game_id === scoreId && s.scope_id === studySetId);
      if (live) setRemoteBest(row ? Number(row.score) : null);
    });
    return () => { live = false; };
  }, [studySetId, scoreId]);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const rewardedRef = useRef(false);
  const pendingScore = useRef<number | null>(null);
  const scoreTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const syncScore = useCallback(() => {
    if (pendingScore.current !== null) {
      void submitGameScore(scoreId, pendingScore.current, studySetId);
      pendingScore.current = null;
    }
  }, [scoreId, studySetId]);
  const syncScoreRef = useRef(syncScore);
  syncScoreRef.current = syncScore;

  // Award study coins + XP once when the game session ends (any quit path
  // unmounts GameShell). Score is tracked in a ref so the cleanup sees the
  // latest reported value.
  useEffect(() => {
    return () => {
      if (scoreTimer.current) clearTimeout(scoreTimer.current);
      syncScoreRef.current();
      if (!rewardedRef.current) {
        rewardedRef.current = true;
        void endGameSession(scoreRef.current);
      }
    };
  }, []);

  const trackScore = useCallback((value: React.SetStateAction<number>) => {
    setScore((prev) => {
      const next = typeof value === 'function' ? (value as (p: number) => number)(prev) : value;
      scoreRef.current = next;
      return next;
    });
  }, []);
  const [showHighScoreLabel, setShowHighScoreLabel] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [isHighScore, setIsHighScore] = useState(false);

  const reportScore = useCallback(
    (value: number) => {
      trackScore(value);
      const isNew = saveHighScore(studySetId, scoreId, value, lowerIsBetter);
      if (isNew) {
        pendingScore.current = value;
        if (scoreTimer.current) clearTimeout(scoreTimer.current);
        scoreTimer.current = setTimeout(syncScore, 800);
        setIsHighScore(true);
        setShowHighScoreLabel(true);
        setConfetti(true);
        setTimeout(() => setShowHighScoreLabel(false), 4000);
      }
    },
    [studySetId, scoreId, lowerIsBetter, trackScore, syncScore]
  );

  const localBest = getHighScore(studySetId, scoreId, lowerIsBetter);
  const best = remoteBest === null ? localBest : localBest === null ? remoteBest
    : lowerIsBetter ? Math.min(remoteBest, localBest) : Math.max(remoteBest, localBest);

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card/70 p-4 shadow-sm">
      <Confetti active={confetti} />
      <div className="flex items-center justify-between gap-2 flex-wrap rounded-xl border border-border bg-background/70 px-3 py-2">
        <button
          type="button"
          onClick={onQuit}
          className="text-sm text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-md border border-border"
        >
          {t('study_quit_game', "Quit game")}
        </button>
        <div className="flex gap-4 text-sm">
          <span className="font-medium text-foreground">
            {showHighScoreLabel ? t('study_highscore', "High score!") : t('study_score', 'Score')}:{' '}
            {score}
          </span>
          {best !== null && (
            <span className="text-muted-foreground">
              {t('study_best', "Best")}: {best}
              {lowerIsBetter ? 's' : ''}
            </span>
          )}
        </div>
      </div>
      {children({ reportScore, score, setScore: trackScore, isHighScore, showHighScoreLabel })}
    </div>
  );
}

/** Wrapper that mounts a registered game component with quit + highscore shell */
export function RegisteredGameView({
  gameId,
  onQuit,
}: {
  gameId: LearningMode;
  onQuit: () => void;
}) {
  const game = getGameById(gameId);
  if (!game) return null;
  const GameComponent = game.component;
  return <GameComponent onQuit={onQuit} />;
}
