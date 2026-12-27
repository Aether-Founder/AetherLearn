'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Gamepad2,
  GraduationCap,
  ListChecks,
  PenLine,
  Pencil,
  Share2,
  Shuffle,
  Star,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  getLearningSetById,
  loadLocalLearningSets,
  saveLocalLearningSets,
  type LearningCard,
  type LearningSet,
} from '@/lib/learning-sets';
import { loadSets } from '@/components/learning-platform/StandaloneLearningPlatform';
import { loadProgressStore } from '@/lib/learning-platform/progress-store';
import type { MasteryStatus } from '@/types/learning-platform';
import {
  getPlatformSetIdFor,
  syncStudySetToPlatform,
  togglePlatformCardStar,
} from '@/lib/study-set-platform-sync';
import { supabase as browserClient } from '@/lib/supabase/client';
import { useTranslation } from '@/lib/useTranslation';
import { CatalogFactsCard } from '@/components/catalog/CatalogFactsCard';
import { ReportContentButton } from '@/components/ReportContentButton';

const supabase = browserClient as any;

function shuffleCards(cards: LearningCard[]): LearningCard[] {
  const result = [...cards];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}

const MODES = [
  { mode: 'flashcards', icon: GraduationCap, labelKey: 'set_mode_flashcards', fallback: 'Flashcards' },
  { mode: 'learning', icon: GraduationCap, labelKey: 'set_mode_learn', fallback: 'Learn' },
  { mode: 'multiple-choice', icon: ListChecks, labelKey: 'set_mode_mcq', fallback: 'Multiple choice' },
  { mode: 'writing', icon: PenLine, labelKey: 'set_mode_write', fallback: 'Write' },
  { mode: 'test', icon: ClipboardCheck, labelKey: 'set_mode_test', fallback: 'Test' },
  { mode: 'games', icon: Gamepad2, labelKey: 'set_mode_games', fallback: 'Games' },
] as const;

/** Map platform MasteryStatus to the 3-tier display level. */
function statusToTier(status: MasteryStatus | undefined): 0 | 1 | 2 {
  if (status === 'mastered') return 2;
  if (status === 'learning' || status === 'review' || status === 'due') return 1;
  return 0;
}

function masteryLabel(level: number, t: (k: string, f?: string) => string) {
  if (level >= 2) return { text: t('set_mastery_mastered', 'Mastered'), cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' };
  if (level === 1) return { text: t('set_mastery_partial', 'Partially mastered'), cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' };
  return { text: t('set_mastery_not', 'Not mastered'), cls: 'bg-muted text-muted-foreground border-border' };
}

export default function StudySetPage() {
  const { t } = useTranslation();
  const params = useParams<{ id?: string | string[] }>();

  const id = Array.isArray(params?.id) ? params?.id[0] ?? '' : params?.id ?? '';

  const [set, setSet] = useState<LearningSet | null>(null);
  const [cards, setCards] = useState<LearningCard[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [progress, setProgress] = useState<Record<string, 0 | 1 | 2>>({});
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTerm, setEditTerm] = useState('');
  const [editDef, setEditDef] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Mirror the set into the learning platform and load its SRS progress
  const refreshProgress = () => {
    if (!id || !set) return;
    const platformSetId = getPlatformSetIdFor(id) ?? syncStudySetToPlatform(set);
    if (!platformSetId) {
      setProgress({});
      setStarredIds(new Set());
      return;
    }
    const { progress: raw } = loadProgressStore(platformSetId);
    const tiers: Record<string, 0 | 1 | 2> = {};
    for (const [termId, p] of Object.entries(raw)) {
      tiers[termId] = statusToTier(p?.status);
    }
    setProgress(tiers);
    const mirror = loadSets().find((s) => s.id === platformSetId);
    setStarredIds(new Set((mirror?.cards ?? []).filter((c) => c.starred).map((c) => c.id)));
  };

  useEffect(() => {
    let active = true;

    if (!id) {
      setLoaded(true);
      return;
    }

    getLearningSetById(id)
      .then((result) => {
        if (!active) return;
        setSet(result);
        setCards(result?.cards ?? []);
        setLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setSet(null);
        setCards([]);
        setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    refreshProgress();
    const onFocus = () => refreshProgress();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, loaded, set]);

  const currentCard = cards.length > 0 ? cards[index] : null;
  const cardIds = cards.map((c) => c.id);
  const counts = { mastered: 0, partial: 0, notMastered: 0 };
  for (const cid of cardIds) {
    const level = progress[cid] ?? 0;
    if (level >= 2) counts.mastered++;
    else if (level === 1) counts.partial++;
    else counts.notMastered++;
  }
  const levelOf = (cardId: string) => progress[cardId] ?? 0;
  const starredOf = (cardId: string) => starredIds.has(cardId);

  const goPrevious = () => {
    if (cards.length === 0) return;
    setFlipped(false);
    setIndex((previous) => (previous - 1 + cards.length) % cards.length);
  };

  const goNext = () => {
    if (cards.length === 0) return;
    setFlipped(false);
    setIndex((previous) => (previous + 1) % cards.length);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/study-sets/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      window.prompt(t('share_copy_prompt'), url);
    }
  };

  const handleShuffle = () => {
    if (cards.length === 0) return;
    setCards((previous) => shuffleCards(previous));
    setIndex(0);
    setFlipped(false);
  };

  const handleToggleStar = (cardId: string) => {
    const nowStarred = togglePlatformCardStar(id, cardId);
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (nowStarred) next.add(cardId);
      else next.delete(cardId);
      return next;
    });
  };

  const startEdit = (card: LearningCard) => {
    setEditingId(card.id);
    setEditTerm(card.question);
    setEditDef(card.answer);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTerm('');
    setEditDef('');
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setSavingEdit(true);
    try {
      const question = editTerm.trim();
      const answer = editDef.trim();
      if (!question && !answer) {
        cancelEdit();
        return;
      }

      // Persist to Supabase flashcards (no-op for local-only sets)
      try {
        await supabase.from('flashcards').update({ question, answer }).eq('id', editingId);
      } catch {}

      // Persist to local learning-sets store
      try {
        const sets = loadLocalLearningSets();
        const target = sets.find((s) => s.id === id);
        if (target) {
          target.cards = target.cards.map((c) =>
            c.id === editingId ? { ...c, question, answer } : c
          );
          target.updatedAt = new Date().toISOString();
          saveLocalLearningSets(sets);
        }
      } catch {}

      setCards((prev) =>
        prev.map((c) => (c.id === editingId ? { ...c, question, answer } : c))
      );
      cancelEdit();
    } finally {
      setSavingEdit(false);
    }
  };

  if (!loaded) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm text-muted-foreground">
          {t('set_loading')}
        </div>
      </AppShell>
    );
  }

  if (!set) {
    return (
      <AppShell>
        <div className="mx-auto max-w-xl rounded-xl border border-border bg-card p-10 text-center shadow-sm">
          <h1 className="font-display text-2xl font-semibold">{t('set_not_found')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('set_not_found_desc')}</p>
          <Link
            href="/study-sets"
            className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('set_back_to_sets')}
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      {/* Header: back button left (same style as subjects pages), share right */}
      <div className="flex flex-wrap items-center justify-between gap-6 border-b border-border py-10">
        <div className="flex items-center gap-4">
          <Link
            href="/study-sets"
            className="p-2 text-sm text-muted-foreground hover:text-foreground transition-colors border border-border rounded-md hover:bg-secondary/50 flex-shrink-0 inline-flex items-center justify-center"
            title={t('set_back')}
            aria-label={t('set_back')}
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="text-left">
            <h1 className="font-display text-4xl font-semibold leading-[1.1]">{set.title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {set.description ?? t('set_default_description')}
            </p>
          </div>
        </div>
        {set.isPublic && (
          <Button type="button" variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="mr-2 h-4 w-4" />
            {shareCopied ? t('share_copied') : t('share_button')}
          </Button>
        )}
      </div>

      {set.isPublic && <ReportContentButton type="study_set" id={id} />}

      {/* Mode grid — all modes run through the learning platform */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {MODES.map(({ mode, icon: Icon, labelKey, fallback }) => (
          <Link
            key={mode}
            href={`/study-sets/${id}/practice?mode=${mode}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm transition-all hover:border-primary/50 hover:bg-secondary/40"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-sm font-medium">{t(labelKey, fallback)}</span>
          </Link>
        ))}
      </div>

      <CatalogFactsCard studySetId={id} />

      {/* Flashcard preview */}
      <div className="mt-8">
        {cards.length === 0 ? (
          <section className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
            <p className="text-sm text-muted-foreground">{t('set_no_cards')}</p>
          </section>
        ) : (
          <section className="space-y-6">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>
                {t('set_card_progress', undefined, { n: index + 1, total: cards.length })}
              </span>
              <button
                type="button"
                onClick={handleShuffle}
                className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium shadow-sm transition-colors hover:bg-secondary"
              >
                <Shuffle className="mr-2 h-4 w-4" />
                {t('set_shuffle')}
              </button>
            </div>

            <div className="[perspective:1400px]">
              <button
                type="button"
                onClick={() => setFlipped((previous) => !previous)}
                className="relative block min-h-[280px] w-full [transform-style:preserve-3d] transition-transform duration-500 ease-out"
                style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
                aria-label={flipped ? t('set_show_question') : t('set_show_answer')}
              >
                {/* Front face — term */}
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center shadow-sm [backface-visibility:hidden]">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {t('question')}
                  </p>
                  <p className="mt-4 whitespace-pre-wrap font-display text-2xl font-semibold">
                    {currentCard?.question}
                  </p>
                  <p className="mt-6 text-xs text-muted-foreground">
                    {t('set_flip_hint', undefined, { target: t('set_show_answer') })}
                  </p>
                </div>
                {/* Back face — definition */}
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-border bg-card p-8 text-center shadow-sm [backface-visibility:hidden] [transform:rotateY(180deg)]">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {t('answer')}
                  </p>
                  <p className="mt-4 whitespace-pre-wrap font-display text-2xl font-semibold">
                    {currentCard?.answer}
                  </p>
                  {currentCard && (
                    <p className="mt-4">
                      {(() => {
                        const m = masteryLabel(levelOf(currentCard.id), t);
                        return (
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${m.cls}`}>
                            {m.text}
                          </span>
                        );
                      })()}
                    </p>
                  )}
                  <p className="mt-6 text-xs text-muted-foreground">
                    {t('set_flip_hint', undefined, { target: t('set_show_question') })}
                  </p>
                </div>
              </button>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={goPrevious}
                className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-secondary"
              >
                <ChevronLeft className="mr-2 h-4 w-4" />
                {t('previous')}
              </button>
              <button
                type="button"
                onClick={goNext}
                className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
              >
                {t('next')}
                <ChevronRight className="ml-2 h-4 w-4" />
              </button>
            </div>
          </section>
        )}
      </div>

      {/* Study progress */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-semibold">{t('set_progress_title', 'Study progress')}</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5">
            <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{counts.mastered}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t('set_mastery_mastered', 'Mastered')}</p>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
            <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">{counts.partial}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t('set_mastery_partial', 'Partially mastered')}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-3xl font-bold">{counts.notMastered}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t('set_mastery_not', 'Not mastered')}</p>
          </div>
        </div>
      </section>

      {/* All pairs */}
      <section className="mt-12 space-y-4 pb-10">
        <h2 className="font-display text-2xl font-semibold">
          {t('set_all_pairs', 'All term-definition pairs')}
        </h2>
        {cards.map((card, cardIndex) => {
          const level = levelOf(card.id);
          const m = masteryLabel(level, t);
          const isEditing = editingId === card.id;

          return (
            <div key={card.id} className="rounded-xl border border-border/70 bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-muted-foreground">{cardIndex + 1}</span>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${m.cls}`}>
                    {m.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleStar(card.id)}
                    title={t('set_star', 'Star')}
                    className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <Star className={`h-4 w-4 ${starredOf(card.id) ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => (isEditing ? cancelEdit() : startEdit(card))}
                    title={t('set_edit_pair', 'Edit pair')}
                    className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    {isEditing ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {isEditing ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      {t('lp_term', 'Term')}
                    </p>
                    <Textarea
                      value={editTerm}
                      onChange={(e) => setEditTerm(e.target.value)}
                      rows={2}
                      className="resize-none text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <p className="px-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      {t('lp_definition', 'Definition')}
                    </p>
                    <Textarea
                      value={editDef}
                      onChange={(e) => setEditDef(e.target.value)}
                      rows={2}
                      className="resize-none text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2 sm:col-span-2">
                    <Button size="sm" onClick={saveEdit} disabled={savingEdit}>
                      <Check className="mr-1.5 h-3.5 w-3.5" />
                      {t('save')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={cancelEdit} disabled={savingEdit}>
                      {t('shell_cancel', 'Cancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border/60 bg-background/50 p-3 min-h-[60px]">
                    <p className="whitespace-pre-wrap text-sm">{card.question}</p>
                  </div>
                  <div className="rounded-lg border border-border/60 bg-background/50 p-3 min-h-[60px]">
                    <p className="whitespace-pre-wrap text-sm">{card.answer}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </AppShell>
  );
}
