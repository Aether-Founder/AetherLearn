'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useTranslation } from '@/lib/useTranslation';

type RecentSet = { id: string; title: string };

export function ContinueLearning({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [sets, setSets] = useState<RecentSet[]>([]);

  useEffect(() => {
    let active = true;
    setSets([]);
    void (async () => {
      const { data } = await (supabase as any).from('study_set_progress')
        .select('study_set_id,study_sets(id,title)')
        .eq('user_id', userId).order('updated_at', { ascending: false }).limit(3);
      if (active) setSets((data || []).flatMap((row: any) => row.study_sets ? [row.study_sets] : []));
    })();
    return () => { active = false; };
  }, [userId]);

  if (!sets.length) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-4 border-b border-border pb-3 font-display text-lg font-semibold">
        {t('home_continue_learning', 'Continue learning')}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sets.map((set) => (
          <li key={set.id}>
            <Link href={`/study-sets/${set.id}`} className="flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-secondary">
              <span className="rounded-lg bg-secondary p-2"><BookOpen className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{set.title}</span>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
