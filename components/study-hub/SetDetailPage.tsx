'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, RotateCcw, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLearningPlatformStore } from '@/store/useLearningPlatformStore';
import { LearnMode } from '@/components/learning-platform/modes/LearnMode';
import { McqOnlyMode } from '@/components/learning-platform/modes/McqOnlyMode';
import { WritingOnlyMode } from '@/components/learning-platform/modes/WritingOnlyMode';
import { TestMode } from '@/components/learning-platform/modes/TestMode';
import { filterPlayableTerms } from '@/lib/learning-platform/term-filters';
import { useTranslation } from '@/lib/useTranslation';
import type { LocalStudySet } from './types';

export type StudyTab = 'flashcards' | 'learning' | 'writing' | 'mcq' | 'test';

const TABS: { id: StudyTab; key: string }[] = [
  { id: 'flashcards', key: 'lp_mode_flashcards' },
  { id: 'learning', key: 'lp_mode_learn' },
  { id: 'writing', key: 'lp_mode_write' },
  { id: 'mcq', key: 'lp_mode_mcq' },
  { id: 'test', key: 'lp_mode_test' },
];

// ─── Flashcard runner ────────────────────────────────────────────────────────

function FlashcardRunner({ cards }: { cards: LocalStudySet['cards'] }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = cards[index];

  const go = useCallback(
    (dir: 1 | -1) => {
      setFlipped(false);
      setIndex((i) => Math.min(cards.length - 1, Math.max(0, i + dir)));
    },
    [cards.length]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') go(1);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'Enter' || e.key === ' ') setFlipped((f) => !f);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  if (!card) return null;

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="text-xs text-muted-foreground">
        {index + 1} / {cards.length}
      </div>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="relative h-72 w-full max-w-lg [perspective:1200px]"
        aria-label={flipped ? card.definition : card.term}
      >
        <div
          className="relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d]"
          style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
        >
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center shadow-sm [backface-visibility:hidden]">
            <p className="font-display text-2xl font-semibold">{card.term}</p>
            {card.starred && <Star className="mt-3 h-4 w-4 fill-amber-400 text-amber-400" />}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-primary/30 bg-primary/5 p-8 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <p className="text-lg">{card.definition}</p>
          </div>
        </div>
      </button>
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => go(-1)} disabled={index === 0}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => setFlipped((f) => !f)}>
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => go(1)}
          disabled={index === cards.length - 1}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t('fc_tap_hint', 'Click card or press Space to flip · ← → to navigate')}</p>
    </div>
  );
}

// ─── Detail page ─────────────────────────────────────────────────────────────

export function StudyHubDetailPage({ set }: { set: LocalStudySet }) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<StudyTab>('flashcards');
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

  const startMode = (tab: StudyTab) => {
    setActiveTab(tab);
    if (tab === 'flashcards') {
      setActiveMode(null);
      return;
    }
    const modeMap: Record<Exclude<StudyTab, 'flashcards'>, string> = {
      learning: 'learn',
      writing: 'writing',
      mcq: 'mcq',
      test: 'test',
    };
    setActiveMode(modeMap[tab] as never);
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <a
        href="/study-hub"
        className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('set_back', 'All sets')}
      </a>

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

      {activeTab === 'flashcards' && <FlashcardRunner cards={set.cards} />}
      {activeTab !== 'flashcards' && !storeReady && (
        <div className="py-16 text-center text-sm text-muted-foreground">{t('common_loading', 'Loading…')}</div>
      )}
      {activeTab !== 'flashcards' && storeReady && activeTab === 'learning' && <LearnMode />}
      {activeTab !== 'flashcards' && storeReady && activeTab === 'writing' && <WritingOnlyMode />}
      {activeTab !== 'flashcards' && storeReady && activeTab === 'mcq' && <McqOnlyMode />}
      {activeTab !== 'flashcards' && storeReady && activeTab === 'test' && <TestMode />}
    </div>
  );
}
