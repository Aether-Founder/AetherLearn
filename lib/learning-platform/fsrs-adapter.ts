// Adapter between UserTermProgress and ts-fsrs (real FSRS-6 weights).
// The ts-fsrs Card is persisted as a JSON snapshot on progress.fsrsCard;
// Date fields are stored as ISO strings and revived on load.

import {
  fsrs,
  Rating,
  State,
  type Card,
  type FSRSParameters,
  type Grade,
} from 'ts-fsrs';
import type { ReviewGrade, UserTermProgress } from '@/types/learning-platform';

export type FsrsCardSnapshot = NonNullable<UserTermProgress['fsrsCard']>;

const scheduler = fsrs({
  request_retention: 0.9,
  maximum_interval: 36500,
  enable_fuzz: true,
  enable_short_term: true,
} satisfies Partial<FSRSParameters>);

const GRADE_TO_RATING: Record<ReviewGrade, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

function toDate(value: string | Date | undefined | null, fallback: Date): Date {
  if (!value) return fallback;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

/** Heuristic state for legacy records that predate fsrsCard snapshots. */
function inferState(progress: UserTermProgress): State {
  if (progress.reviewCount === 0 && progress.totalAttempts === 0) return State.New;
  if ((progress.intervalDays ?? 0) < 1) return State.Learning;
  return State.Review;
}

/** Rebuild a ts-fsrs Card from stored progress (snapshot preferred). */
export function progressToFsrsCard(progress: UserTermProgress, now = new Date()): Card {
  const snap = progress.fsrsCard;
  if (snap) {
    return {
      due: toDate(snap.due, now),
      stability: snap.stability,
      difficulty: snap.difficulty,
      elapsed_days: snap.elapsed_days ?? 0,
      scheduled_days: snap.scheduled_days,
      learning_steps: snap.learning_steps ?? 0,
      reps: snap.reps,
      lapses: snap.lapses,
      state: snap.state as State,
      last_review: snap.last_review ? toDate(snap.last_review, now) : undefined,
    };
  }

  return {
    due: toDate(progress.nextReviewAt, now),
    stability: progress.stability > 0 ? progress.stability : 1,
    difficulty: progress.difficulty > 0 ? progress.difficulty : 5,
    elapsed_days: 0,
    scheduled_days: progress.intervalDays ?? 0,
    learning_steps: 0,
    reps: progress.reviewCount ?? 0,
    lapses: progress.lapseCount ?? 0,
    state: inferState(progress),
    last_review: progress.lastAttemptDate
      ? toDate(progress.lastAttemptDate, now)
      : undefined,
  };
}

function cardToSnapshot(card: Card): FsrsCardSnapshot {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : undefined,
    elapsed_days: card.elapsed_days ?? 0,
  };
}

export interface FsrsScheduleResult {
  stability: number;
  difficulty: number;
  retrievability: number;
  intervalDays: number;
  nextReviewAt: Date;
  fsrsCard: FsrsCardSnapshot;
}

/**
 * Run one real FSRS-6 review for a term and return the scheduling fields
 * to merge into UserTermProgress.
 */
export function scheduleFsrsReview(
  progress: UserTermProgress,
  grade: ReviewGrade,
  now = new Date()
): FsrsScheduleResult {
  const card = progressToFsrsCard(progress, now);

  // Retrievability before this review (what the user actually recalled against).
  // New cards have no last_review — recall probability is 1 by definition.
  let retrievability = 1;
  if (card.last_review) {
    try {
      retrievability = scheduler.get_retrievability(card, now, false) as number;
    } catch {
      retrievability = 1;
    }
  }

  const result = scheduler.next(card, now, GRADE_TO_RATING[grade]);
  const nextCard = result.card;

  const intervalDays = Math.max(0, nextCard.scheduled_days ?? 0);

  return {
    stability: nextCard.stability,
    difficulty: nextCard.difficulty,
    retrievability,
    intervalDays,
    nextReviewAt: nextCard.due,
    fsrsCard: cardToSnapshot(nextCard),
  };
}
