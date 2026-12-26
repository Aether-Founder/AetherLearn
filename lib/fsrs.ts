/**
 * FSRS (Free Spaced Repetition Scheduler).
 *
 * The scheduling engine is the canonical ts-fsrs implementation shared with
 * the learning platform via `lib/learning-platform/fsrs-adapter.ts` — this
 * file only adapts the legacy `CardState` shape used by
 * `app/study/[deck_id]/[mode]/page.tsx`. Do NOT reintroduce a hand-rolled
 * algorithm here; change scheduling in fsrs-adapter.ts instead.
 */

import { fsrs, Rating, State, type Card, type FSRSParameters, type Grade } from 'ts-fsrs';
import type { ReviewGrade } from '@/types/learning-platform';

export type { ReviewGrade };

export interface CardState {
  stability: number; // How stable the memory is (in days)
  difficulty: number; // How difficult the card is (1-10)
  retrievability: number; // Probability of recall (0-1)
  due: Date; // When the card is next due
  interval: number; // Current interval in days
  lapses: number; // Number of times card was failed
  last_review?: Date; // Last review date
}

export interface FSRSParams {
  request_retention: number; // Desired retention rate (0.7-0.99)
  maximum_interval: number; // Maximum interval in days (default 36500 = 100 years)
  enable_fuzz: boolean; // Add randomness to intervals
}

const DEFAULT_PARAMS: FSRSParams = {
  request_retention: 0.9,
  maximum_interval: 36500,
  enable_fuzz: true,
};

const GRADE_TO_RATING: Record<ReviewGrade, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

function makeScheduler(params: FSRSParams) {
  return fsrs({
    request_retention: params.request_retention,
    maximum_interval: params.maximum_interval,
    enable_fuzz: params.enable_fuzz,
    enable_short_term: true,
  } satisfies Partial<FSRSParameters>);
}

function toFsrsCard(state: CardState, now: Date): Card {
  const isNew = state.stability === 0 && state.interval === 0 && !state.last_review;
  return {
    due: state.due ?? now,
    stability: state.stability || 0,
    difficulty: state.difficulty || 5,
    elapsed_days: state.last_review
      ? Math.max(0, (now.getTime() - state.last_review.getTime()) / 86400000)
      : 0,
    scheduled_days: state.interval || 0,
    learning_steps: 0,
    reps: state.lapses >= 0 ? Math.max(0, state.interval > 0 ? 1 : 0) : 0,
    lapses: state.lapses || 0,
    state: isNew ? State.New : state.interval < 1 ? State.Learning : State.Review,
    last_review: state.last_review,
  };
}

function fromFsrsCard(card: Card, prev: CardState): CardState {
  const intervalDays = Math.max(
    0,
    Math.round((card.due.getTime() - Date.now()) / 86400000)
  );
  return {
    stability: card.stability,
    difficulty: card.difficulty,
    retrievability: card.stability > 0 ? Math.exp(-intervalDays / card.stability) : 0,
    due: card.due,
    interval: intervalDays,
    lapses: card.lapses,
    last_review: card.last_review ?? new Date(),
  };
}

/**
 * Initialize a new card state
 */
export function initializeCard(): CardState {
  return {
    stability: 0,
    difficulty: 5,
    retrievability: 0,
    due: new Date(),
    interval: 0,
    lapses: 0,
  };
}

/**
 * Calculate next interval via the canonical ts-fsrs scheduler.
 */
export function calculateNextInterval(
  state: CardState,
  grade: ReviewGrade,
  params: FSRSParams = DEFAULT_PARAMS
): CardState {
  const now = new Date();
  const scheduler = makeScheduler(params);
  const card = toFsrsCard(state, now);
  const scheduled = scheduler.next(card, now, GRADE_TO_RATING[grade]);
  return fromFsrsCard(scheduled.card, state);
}

/**
 * Get cards due for review today
 */
export function getDueCards(cards: CardState[]): CardState[] {
  const now = new Date();
  return cards.filter((card) => card.due <= now);
}

/**
 * Get cards due within next N days
 */
export function getCardsDueInDays(cards: CardState[], days: number): CardState[] {
  const now = new Date();
  const future = new Date();
  future.setDate(future.getDate() + days);
  return cards.filter((card) => card.due >= now && card.due <= future);
}

/**
 * Calculate estimated retention rate
 */
export function calculateEstimatedRetention(cards: CardState[]): number {
  if (cards.length === 0) return 0;

  const totalRetrievability = cards.reduce((sum, card) => sum + card.retrievability, 0);
  return totalRetrievability / cards.length;
}
