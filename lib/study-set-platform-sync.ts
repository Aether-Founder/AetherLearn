import {
  loadSets,
  saveSets,
  createId,
  type LocalStudySet,
  type LocalCard,
} from '@/components/learning-platform/StandaloneLearningPlatform';
import type { LearningSet } from '@/lib/learning-sets';

export const PLATFORM_SOURCE_PREFIX = 'ss-';

export function platformSourceFor(setId: string): string {
  return `${PLATFORM_SOURCE_PREFIX}${setId}`;
}

/**
 * Mirror a study set (flashcards-backed) into the learning platform's
 * local set store so StandaloneLearningPlatform can run all study modes
 * on it. Preserves per-card attempts/correct/starred/lastStudied across
 * syncs. Returns the platform-local set id.
 */
export function syncStudySetToPlatform(set: LearningSet): string | null {
  if (!set?.id || !Array.isArray(set.cards) || set.cards.length === 0) return null;
  if (typeof window === 'undefined') return null;

  const sets = loadSets();
  const source = platformSourceFor(set.id);
  const existing = sets.find((s) => s.source === source);
  const prevById = new Map((existing?.cards ?? []).map((c) => [c.id, c]));
  const now = new Date().toISOString();

  const cards: LocalCard[] = set.cards
    .map((card) => {
      const prev = prevById.get(card.id);
      return {
        id: card.id,
        term: card.question,
        definition: card.answer,
        image: card.imageUrl,
        attempts: prev?.attempts ?? 0,
        correct: prev?.correct ?? 0,
        starred: prev?.starred ?? false,
        lastStudied: prev?.lastStudied,
      } satisfies LocalCard;
    })
    .filter((c) => c.term.trim() || c.definition.trim());

  if (cards.length === 0) return null;

  if (existing) {
    existing.title = set.title;
    existing.description = set.description;
    existing.cards = cards;
    existing.updatedAt = now;
    saveSets(sets);
    return existing.id;
  }

  const local: LocalStudySet = {
    id: createId('set'),
    title: set.title,
    description: set.description,
    source,
    createdAt: now,
    updatedAt: now,
    cards,
  };
  saveSets([local, ...sets]);
  return local.id;
}

export function getPlatformSetIdFor(setId: string): string | null {
  if (typeof window === 'undefined') return null;
  return loadSets().find((s) => s.source === platformSourceFor(setId))?.id ?? null;
}

/** Toggle the native platform star on a mirrored card. Returns new starred state. */
export function togglePlatformCardStar(setId: string, cardId: string): boolean {
  const sets = loadSets();
  const target = sets.find((s) => s.source === platformSourceFor(setId));
  if (!target) return false;
  const card = target.cards.find((c) => c.id === cardId);
  if (!card) return false;
  card.starred = !card.starred;
  target.updatedAt = new Date().toISOString();
  saveSets(sets);
  return card.starred;
}

export function isPlatformCardStarred(setId: string, cardId: string): boolean {
  if (typeof window === 'undefined') return false;
  const target = loadSets().find((s) => s.source === platformSourceFor(setId));
  return target?.cards.find((c) => c.id === cardId)?.starred ?? false;
}
