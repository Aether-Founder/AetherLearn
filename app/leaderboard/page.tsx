'use client';

import { useState, useEffect } from 'react';
import { AppShell, PageHeader } from '@/components/AppShell';
import { Trophy, Flame } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

interface BoardRow {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  current_streak: number;
  longest_streak: number;
  total_xp: number;
}

type SortKey = 'current_streak' | 'longest_streak' | 'total_xp';

export default function LeaderboardPage() {
  const [rows, setRows] = useState<BoardRow[]>([]);
  const [sortBy, setSortBy] = useState<SortKey>('current_streak');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data, error } = await (supabase as any)
        .from('public_leaderboard')
        .select('id,username,full_name,avatar_url,current_streak,longest_streak,total_xp');
      if (!error && Array.isArray(data)) setRows(data as BoardRow[]);
      setLoading(false);
    })();
  }, []);

  const sorted = [...rows].sort((a, b) => (b[sortBy] ?? 0) - (a[sortBy] ?? 0));

  return (
    <AppShell>
      <PageHeader
        eyebrow="Gamification"
        title="Leaderboard"
        description="Students who opted in to public streaks. Enable it in Settings → Gamification."
      />

      <div className="mt-8 max-w-2xl">
        <div className="mb-4 flex gap-2">
          {(
            [
              ['current_streak', 'Current streak'],
              ['longest_streak', 'Longest streak'],
              ['total_xp', 'Total XP'],
            ] as [SortKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSortBy(key)}
              className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                sortBy === key
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card hover:bg-secondary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : sorted.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center">
            <Trophy className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-muted-foreground">
              No one on the board yet — be the first to opt in and study daily.
            </p>
          </div>
        ) : (
          <ol className="space-y-2">
            {sorted.map((row, i) => (
              <li
                key={row.id}
                className="flex items-center gap-4 rounded-xl border border-border bg-card px-4 py-3"
              >
                <span
                  className={`w-8 text-center text-lg font-bold ${
                    i === 0
                      ? 'text-amber-500'
                      : i === 1
                        ? 'text-zinc-400'
                        : i === 2
                          ? 'text-amber-700 dark:text-amber-600'
                          : 'text-muted-foreground'
                  }`}
                >
                  {i + 1}
                </span>
                {row.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={row.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary font-medium">
                    {(row.full_name || row.username || '?').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{row.full_name || row.username || 'Student'}</p>
                  {row.username && (
                    <p className="truncate text-xs text-muted-foreground">@{row.username}</p>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <Flame className="h-4 w-4" /> {row.current_streak}d
                  </span>
                  <span className="text-muted-foreground">{row.total_xp} XP</span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </AppShell>
  );
}
