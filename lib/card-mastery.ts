// Per-card mastery + star state for study sets, stored in localStorage.
// Level: 0 = not mastered, 1 = partially mastered, 2 = mastered.
// A correct answer in any study mode bumps the level by one (max 2).

export type MasteryLevel = 0 | 1 | 2;

export interface CardProgress {
  level: MasteryLevel;
  starred: boolean;
}

type MasteryMap = Record<string, Record<string, CardProgress>>;

const STORAGE_KEY = 'aether-card-mastery-v1';

function loadAll(): MasteryMap {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as MasteryMap;
  } catch {
    return {};
  }
}

function saveAll(map: MasteryMap) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

export function loadCardProgress(setId: string): Record<string, CardProgress> {
  return loadAll()[setId] ?? {};
}

export function getCardLevel(setId: string, cardId: string): MasteryLevel {
  return loadCardProgress(setId)[cardId]?.level ?? 0;
}

/** Record a correct answer: level +1, capped at 2 (mastered). */
export function recordCorrectAnswer(setId: string, cardId: string) {
  if (!setId || !cardId) return;
  const all = loadAll();
  const setMap = all[setId] ?? {};
  const current = setMap[cardId];
  const level: MasteryLevel = current && current.level >= 2 ? 2 : ((current?.level ?? 0) + 1) as MasteryLevel;
  setMap[cardId] = { level, starred: current?.starred ?? false };
  all[setId] = setMap;
  saveAll(all);
}

export function toggleStar(setId: string, cardId: string): boolean {
  const all = loadAll();
  const setMap = all[setId] ?? {};
  const current = setMap[cardId];
  const starred = !(current?.starred ?? false);
  setMap[cardId] = { level: current?.level ?? 0, starred };
  all[setId] = setMap;
  saveAll(all);
  return starred;
}

export function isStarred(setId: string, cardId: string): boolean {
  return loadCardProgress(setId)[cardId]?.starred ?? false;
}

export interface MasteryCounts {
  mastered: number;
  partial: number;
  notMastered: number;
}

export function countMastery(setId: string, cardIds: string[]): MasteryCounts {
  const progress = loadCardProgress(setId);
  const counts: MasteryCounts = { mastered: 0, partial: 0, notMastered: 0 };
  for (const id of cardIds) {
    const level = progress[id]?.level ?? 0;
    if (level >= 2) counts.mastered++;
    else if (level === 1) counts.partial++;
    else counts.notMastered++;
  }
  return counts;
}
