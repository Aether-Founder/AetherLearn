// Shared types for the study hub (extracted from the archived
// StandaloneLearningPlatform monolith — see components/learning-platform/
// StandaloneLearningPlatform.tsx for the original).

export type SchoolLevel = 'HAVO' | 'VWO';
export type SchoolYear = 4 | 5 | 6;
export type SchoolProfile = 'CM' | 'EM' | 'NG' | 'NT';

export interface UserAccountProfile {
  username: string;
  schoolLevel: SchoolLevel;
  year: SchoolYear;
  schoolProfile: SchoolProfile;
  selectedSubjects: string[];
  isOnboarded: boolean;
}

export interface SourceLearningSet {
  id: string;
  pageName: string;
  pageTitle: string;
  title: string;
  description?: string;
  terms: Array<{ id: string; term: string; definition: string; image?: string }>;
}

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
