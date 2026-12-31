import type {
  LocalCard,
  LocalFolder,
  LocalStudySet,
} from './types';

const SETS_KEY = 'standalone-learning-platform-v1';
const FOLDERS_KEY = 'aether-folders-v2';

export function createId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function accuracy(set: LocalStudySet) {
  const attempts = set.cards.reduce((s, c) => s + c.attempts, 0);
  if (!attempts) return 0;
  return Math.round((set.cards.reduce((s, c) => s + c.correct, 0) / attempts) * 100);
}

export function toLocalSet(
  input: {
    title: string;
    description?: string;
    source?: string;
    folderId?: string;
    cards: Array<{ id?: string; term: string; definition: string; image?: string }>;
  },
  defaultTitle = 'New study set'
): LocalStudySet {
  const now = new Date().toISOString();
  return {
    id: createId('set'),
    title: input.title.trim() || defaultTitle,
    description: input.description?.trim(),
    source: input.source,
    folderId: input.folderId,
    createdAt: now,
    updatedAt: now,
    cards: input.cards
      .filter((c) => c.term.trim() && c.definition.trim())
      .map((c, i) => ({
        id: c.id || createId(`card-${i}`),
        term: c.term.trim(),
        definition: c.definition.trim(),
        image: c.image,
        attempts: 0,
        correct: 0,
      })),
  };
}

export function loadSets(): LocalStudySet[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(SETS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveSets(sets: LocalStudySet[]) {
  if (typeof window !== 'undefined') localStorage.setItem(SETS_KEY, JSON.stringify(sets));
}

export function loadFolders(): LocalFolder[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(FOLDERS_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveFolders(folders: LocalFolder[]) {
  if (typeof window !== 'undefined') localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
}
