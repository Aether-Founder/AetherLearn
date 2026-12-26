'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell, PageHeader } from '@/components/AppShell';
import { BookOpen, Plus } from 'lucide-react';
import { loadAllLearningSets, type LearningSet } from '@/lib/learning-sets';
import { supabase } from '@/lib/supabase/client';
import { useTranslation } from '@/lib/useTranslation';

export default function LeersetsPage() {
  const { t } = useTranslation();
  const [sets, setSets] = useState<LearningSet[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([loadAllLearningSets(), supabase.auth.getUser()])
      .then(([data, { data: auth }]) => {
        if (!active) return;
        const userId = auth.user?.id;
        // "My sets" = local sets + sets owned by the signed-in user.
        // Other users' public sets are discoverable via /study-sets/explore,
        // not listed here.
        setSets(
          data.filter(
            (set) => !set.ownerId || (userId && set.ownerId === userId)
          )
        );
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

      <div className="mt-8">
        {!loaded ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-40 animate-pulse rounded-xl border border-border bg-card"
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
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {sets.map((set) => (
              <article
                key={set.id}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm"
              >
                <div>
                  <h3 className="font-display text-xl font-semibold">{set.title}</h3>

                  {set.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                      {set.description}
                    </p>
                  )}

                  <p className="mt-3 text-xs text-muted-foreground">
                    {t('subject_cards', undefined, { n: set.cards.length })}
                  </p>
                </div>

                <div className="mt-5">
                  <Link
                    href={`/study-sets/${set.id}`}
                    className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
                  >
                    {t('set_start')}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
