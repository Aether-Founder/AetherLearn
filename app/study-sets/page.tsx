'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell, PageHeader } from '@/components/AppShell';
import { BookOpen, Plus, Search, ArrowUpDown, Clock3, Target } from 'lucide-react';
import { loadAllLearningSets, type LearningSet } from '@/lib/learning-sets';
import { loadProgressStore } from '@/lib/learning-platform/progress-store';
import { supabase } from '@/lib/supabase/client';
import { useTranslation } from '@/lib/useTranslation';

type SortKey = 'recent' | 'name' | 'progress';

interface SetStats {
  total: number;
  due: number;
  mastered: number;
  seen: number;
}

function statsForSet(set: LearningSet): SetStats {
  const { progress } = loadProgressStore(set.id);
  const entries = Object.values(progress);
  const now = Date.now();
  let due = 0;
  let mastered = 0;
  let seen = 0;
  for (const p of entries) {
    if (p.status && p.status !== 'unstudied') seen++;
    if (p.status === 'mastered') mastered++;
    if (p.nextReviewAt && new Date(p.nextReviewAt).getTime() <= now) due++;
  }
  return { total: set.cards.length, due, mastered, seen };
}

export default function LeersetsPage() {
  const { t } = useTranslation();
  const [sets, setSets] = useState<LearningSet[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('recent');
  const [stats, setStats] = useState<Record<string, SetStats>>({});

  useEffect(() => {
    let active = true;

    Promise.all([loadAllLearningSets(), supabase.auth.getUser()])
      .then(([data, { data: auth }]) => {
        if (!active) return;
        const userId = auth.user?.id;
        const mine = data.filter(
          (set) => !set.ownerId || (userId && set.ownerId === userId)
        );
        setSets(mine);
        const map: Record<string, SetStats> = {};
        for (const set of mine) map[set.id] = statsForSet(set);
        setStats(map);
        setLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setSets([]);
        setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = sets;
    if (q) {
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          (s.description ?? '').toLowerCase().includes(q)
      );
    }
    const sorted = [...list];
    if (sort === 'name') sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'progress')
      sorted.sort(
        (a, b) => (stats[b.id]?.due ?? 0) - (stats[a.id]?.due ?? 0)
      );
    else
      sorted.sort(
        (a, b) =>
          new Date(b.updatedAt ?? b.createdAt ?? 0).getTime() -
          new Date(a.updatedAt ?? a.createdAt ?? 0).getTime()
      );
    return sorted;
  }, [sets, query, sort, stats]);

  return (
    <AppShell>
      <PageHeader
        title={t('set_title')}
        description={t('set_description')}
        action={
          <div className="flex items-center gap-2">
            <Link
              href="/study-sets/explore"
              className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-secondary"
            >
              {t('lib_title')}
            </Link>
            <Link
              href="/study-sets/create"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
            >
              <Plus className="mr-2 h-4 w-4" />
              {t('set_new')}
            </Link>
          </div>
        }
      />

      {loaded && sets.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('set_search', 'Search sets…')}
              className="h-9 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowUpDown className="h-4 w-4" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="h-9 rounded-md border border-border bg-card px-2 text-sm"
            >
              <option value="recent">{t('set_sort_recent', 'Recently active')}</option>
              <option value="progress">{t('set_sort_due', 'Most due')}</option>
              <option value="name">{t('set_sort_name', 'Name A–Z')}</option>
            </select>
          </div>
        </div>
      )}

      <div className="mt-8">
        {!loaded ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-44 animate-pulse rounded-xl border border-border bg-card"
              />
            ))}
          </div>
        ) : sets.length === 0 ? (
          <section className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
            <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="font-display text-2xl font-semibold">{t('set_empty')}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t('set_empty_desc')}
            </p>

            <Link
              href="/study-sets/create"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
            >
              <Plus className="mr-2 h-4 w-4" />
              {t('set_new')}
            </Link>
          </section>
        ) : visible.length === 0 ? (
          <section className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
            <Search className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {t('set_search_empty', 'No sets match your search.')}
            </p>
          </section>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((set) => {
              const s = stats[set.id] ?? { total: set.cards.length, due: 0, mastered: 0, seen: 0 };
              const masteryPct = s.total > 0 ? Math.round((s.mastered / s.total) * 100) : 0;
              const seenPct = s.total > 0 ? Math.round((s.seen / s.total) * 100) : 0;
              return (
                <article
                  key={set.id}
                  className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold leading-snug">
                        {set.title}
                      </h3>
                      {s.due > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                          <Clock3 className="h-3 w-3" />
                          {s.due}
                        </span>
                      )}
                    </div>

                    {set.description && (
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {set.description}
                      </p>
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
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${seenPct}%` }}
                        />
                      </div>
                      {s.due > 0 && (
                        <p className="text-[11px] text-muted-foreground">
                          {t('set_due_count', '{n} cards due for review', { n: s.due })}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-5">
                    <Link
                      href={`/study-sets/${set.id}`}
                      className="inline-flex h-9 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
                    >
                      {t('set_start')}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
