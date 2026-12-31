// Shared types for the study hub (extracted from the archived
// StandaloneLearningPlatform monolith — see components/learning-platform/
// StandaloneLearningPlatform.tsx for the original).

export interface LocalCard {
  id: string;
  term: string;
  definition: string;
  image?: string;
  starred?: boolean;
  attempts: number;
  correct: number;
  lastStudied?: string;
}

export interface LocalStudySet {
  id: string;
  title: string;
  description?: string;
  source?: string;
  folderId?: string;
  createdAt: string;
  updatedAt: string;
  cards: LocalCard[];
}

export interface LocalFolder {
  id: string;
  name: string;
  parentId?: string;
  createdAt: string;
}
