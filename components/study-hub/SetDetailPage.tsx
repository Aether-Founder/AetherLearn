'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useLearningPlatformStore } from '@/store/useLearningPlatformStore';
import { EnhancedFlashcardMode } from '@/components/learning-platform/modes/EnhancedFlashcardMode';
import { LearnMode } from '@/components/learning-platform/modes/LearnMode';
import { McqOnlyMode } from '@/components/learning-platform/modes/McqOnlyMode';
import { WritingOnlyMode } from '@/components/learning-platform/modes/WritingOnlyMode';
import { TestMode } from '@/components/learning-platform/modes/TestMode';
import { filterPlayableTerms } from '@/lib/learning-platform/term-filters';
import { useTranslation } from '@/lib/useTranslation';
import type { LocalStudySet } from './types';

export type StudyTab = 'flashcards' | 'learning' | 'writing' | 'mcq' | 'test';

/** Map a mode query-param / external mode id onto a study tab. */
export function studyTabForMode(mode: string | null | undefined): StudyTab {
  switch (mode) {
    case 'learning':
    case 'learn':
      return 'learning';
    case 'writing':
    case 'write':
    case 'writing-only':
      return 'writing';
    case 'multiple-choice':
    case 'mcq':
    case 'multiple-choice-only':
      return 'mcq';
    case 'test':
      return 'test';
    default:
      return 'flashcards';
  }
}

const TABS: { id: StudyTab; key: string }[] = [
  { id: 'flashcards', key: 'lp_mode_flashcards' },
  { id: 'learning', key: 'lp_mode_learn' },
  { id: 'writing', key: 'lp_mode_write' },
  { id: 'mcq', key: 'lp_mode_mcq' },
  { id: 'test', key: 'lp_mode_test' },
];

const MODE_IDS: Record<StudyTab, string> = {
  flashcards: 'flashcard',
  learning: 'learn',
  writing: 'writing-only',
  mcq: 'multiple-choice-only',
  test: 'test',
};

// ─── Detail page ─────────────────────────────────────────────────────────────

export function StudyHubDetailPage({
  set,
  initialTab,
  backHref = '/study-hub',
  backLabel,
}: {
  set: LocalStudySet;
  initialTab?: StudyTab;
  /** Pass null to hide the back link (when the host page renders its own). */
  backHref?: string | null;
  backLabel?: string;
}) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<StudyTab>(initialTab ?? 'flashcards');
  const [storeReady, setStoreReady] = useState(false);
  const { init, studySet, setActiveMode, refreshPlayableTerms } = useLearningPlatformStore();

  useEffect(() => {
    const now = new Date();
    const terms = set.cards.map((card) => ({
      id: card.id,
      term: card.term,
      definition: card.definition,
      image: card.image,
      front: card.term,
      back: card.definition,
      cardType: 'basic' as const,
      tags: [],
      isStarred: card.starred ?? false,
      masteryStatus: 'unstudied' as const,
      consecutiveCorrectCount: 0,
      createdAt: now,
      learningSetId: set.id,
      learningSetTitle: set.title,
    }));
    init({
      id: set.id,
      title: set.title,
      description: set.description || '',
      terms,
      learningSets: [{ id: set.id, title: set.title, termCount: terms.length }],
      createdAt: now,
      updatedAt: now,
    });
    const timer = setTimeout(() => {
      refreshPlayableTerms();
      setStoreReady(true);
    }, 80);
    return () => {
      clearTimeout(timer);
      setActiveMode(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set.id]);

  // Expose all terms for practice modes (bypass daily limits for now)
  useEffect(() => {
    if (!storeReady || !studySet) return;
    const { settings } = useLearningPlatformStore.getState();
    useLearningPlatformStore.setState({
      playableTerms: filterPlayableTerms(studySet.terms, {
        ...settings,
        reviewMode: 'mix',
        dailyNewLimit: Number.MAX_SAFE_INTEGER,
        dailyReviewLimit: Number.MAX_SAFE_INTEGER,
        roundLength: 'all',
        studyStarredOnly: false,
        selectedLearningSetIds: undefined,
      }),
    });
  }, [storeReady, studySet]);

  const activateTab = useCallback(
    (tab: StudyTab) => {
      setActiveTab(tab);
      setActiveMode(MODE_IDS[tab] as never);
    },
    [setActiveMode]
  );

  // Activate the requested mode once the store is ready
  useEffect(() => {
    if (!storeReady || !initialTab) return;
    activateTab(initialTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeReady]);

  const startMode = activateTab;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      {backHref && (
        <Link
          href={backHref}
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel ?? t('set_back', 'All sets')}
        </Link>
      )}

      <div className="mb-6">
        <h1 className="font-display text-3xl font-semibold">{set.title}</h1>
        {set.description && (
          <p className="mt-1 text-sm text-muted-foreground">{set.description}</p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {t('subject_cards', undefined, { n: set.cards.length })}
        </p>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => startMode(tab.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
            }`}
          >
            {t(tab.key)}
          </button>
        ))}
      </div>

      {!storeReady ? (
        <div className="py-16 text-center text-sm text-muted-foreground">
          {t('common_loading', 'Loading…')}
        </div>
      ) : (
        <>
          {activeTab === 'flashcards' && <EnhancedFlashcardMode />}
          {activeTab === 'learning' && <LearnMode />}
          {activeTab === 'writing' && <WritingOnlyMode />}
          {activeTab === 'mcq' && <McqOnlyMode />}
          {activeTab === 'test' && <TestMode />}
        </>
      )}
    </div>
  );
}
