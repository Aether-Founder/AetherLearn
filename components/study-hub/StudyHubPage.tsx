'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Plus, Search, Clock3, Target } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/AppShell';
import { loadSets, loadFolders, saveSets, saveFolders, createId, toLocalSet } from './storage';
import type { LocalFolder, LocalStudySet } from './types';
import { useTranslation } from '@/lib/useTranslation';

interface SetStats {
  total: number;
  due: number;
  mastered: number;
  seen: number;
}

function statsForSet(set: LocalStudySet): SetStats {
  try {
    const all = JSON.parse(localStorage.getItem('learning-platform-progress-v1') || '{}');
    const progress = all[set.id] || {};
    const now = Date.now();
    let due = 0, mastered = 0, seen = 0;
    for (const p of Object.values(progress) as any[]) {
      if (p.status && p.status !== 'unstudied') seen++;
      if (p.status === 'mastered') mastered++;
      if (p.nextReviewAt && new Date(p.nextReviewAt).getTime() <= now) due++;
    }
    return { total: set.cards.length, due, mastered, seen };
  } catch {
    return { total: set.cards.length, due: 0, mastered: 0, seen: 0 };
  }
}

export function StudyHubPage() {
  const { t } = useTranslation();
  const [sets, setSets] = useState<LocalStudySet[]>([]);
  const [folders, setFolders] = useState<LocalFolder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState<Record<string, SetStats>>({});

  useEffect(() => {
    const s = loadSets();
    setSets(s);
    setFolders(loadFolders());
    const map: Record<string, SetStats> = {};
    for (const set of s) map[set.id] = statsForSet(set);
    setStats(map);
    setLoaded(true);
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? sets.filter((s) => s.title.toLowerCase().includes(q) || (s.description ?? '').toLowerCase().includes(q))
      : sets;
    return [...list].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }, [sets, query]);

  const createBlank = () => {
    const set = toLocalSet({ title: t('set_untitled', 'Untitled set'), cards: [{ term: '', definition: '' }] });
    const next = [...sets, set];
    saveSets(next);
    setSets(next);
    window.location.href = `/study-hub/${set.id}/edit`;
  };

  return (
    <AppShell>
      <PageHeader
        title={t('hub_title', 'Study Hub')}
        description={t('hub_subtitle', 'Your personal study workspace')}
        action={
          <button
            onClick={createBlank}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t('set_new')}
          </button>
        }
      />

      {loaded && sets.length > 0 && (
        <div className="mt-6">
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('set_search', 'Search sets…')}
              className="h-9 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
      )}

      <div className="mt-8">
        {!loaded ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-44 animate-pulse rounded-xl border border-border bg-card" />
            ))}
          </div>
        ) : sets.length === 0 ? (
          <section className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
            <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="font-display text-2xl font-semibold">{t('set_empty')}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t('set_empty_desc')}</p>
            <button
              onClick={createBlank}
              className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow"
            >
              <Plus className="mr-2 h-4 w-4" />
              {t('set_new')}
            </button>
          </section>
        ) : visible.length === 0 ? (
          <section className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
            <p className="text-sm text-muted-foreground">{t('set_search_empty', 'No sets match your search.')}</p>
          </section>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((set) => {
              const s = stats[set.id] ?? { total: set.cards.length, due: 0, mastered: 0, seen: 0 };
              const masteryPct = s.total > 0 ? Math.round((s.mastered / s.total) * 100) : 0;
              const seenPct = s.total > 0 ? Math.round((s.seen / s.total) * 100) : 0;
              return (
                <Link
                  key={set.id}
                  href={`/study-hub/${set.id}`}
                  className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold leading-snug">{set.title}</h3>
                      {s.due > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                          <Clock3 className="h-3 w-3" />
                          {s.due}
                        </span>
                      )}
                    </div>
                    {set.description && (
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{set.description}</p>
                    )}
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{t('subject_cards', undefined, { n: s.total })}</span>
                        {s.seen > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Target className="h-3 w-3" />
                            {masteryPct}%
                          </span>
                        )}
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${seenPct}%` }} />
                      </div>
                      {s.due > 0 && (
                        <p className="text-[11px] text-muted-foreground">
                          {t('set_due_count', '{n} cards due for review', { n: s.due })}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-5">
                    <span className="inline-flex h-9 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors group-hover:bg-primary/90">
                      {t('set_start')}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
