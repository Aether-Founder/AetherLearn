import { NextRequest, NextResponse } from 'next/server';
import { getApiUser, getServiceClient } from '@/lib/api-auth';

/**
 * GET /api/homework/streaks
 * Computes the homework streak from public.homework_items completions.
 * A "study day" counts when >=1 homework item has status 'completed'/'done'
 * (data.completed_at or updated_at used as the completion timestamp).
 */
export async function GET(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = getServiceClient();
  if (!service) {
    return NextResponse.json({ error: 'Streaks storage not configured' }, { status: 503 });
  }

  const { data, error } = await service
    .from('homework_items')
    .select('id, title, due_date, status, data, updated_at, created_at')
    .eq('user_id', user.id)
    .limit(2000);

  if (error) {
    return NextResponse.json({ error: 'Failed to load streaks' }, { status: 500 });
  }

  const items = (data ?? []) as any[];

  // Day bucket (UTC) → completed/onTime flags
  const dayMap = new Map<string, { completed: boolean; onTime: boolean }>();
  const markDay = (iso: string | null | undefined, onTime: boolean) => {
    if (!iso) return;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return;
    const key = d.toISOString().slice(0, 10);
    const prev = dayMap.get(key);
    dayMap.set(key, {
      completed: true,
      onTime: prev ? prev.onTime && onTime : onTime,
    });
  };

  for (const item of items) {
    const done =
      item.status === 'completed' || item.status === 'done' || item.data?.completed === true;
    if (!done) continue;
    const completedAt = item.data?.completed_at ?? item.data?.completedAt ?? item.updated_at;
    const due = item.due_date ? new Date(item.due_date) : null;
    const doneAt = completedAt ? new Date(completedAt) : null;
    const onTime = !due || !doneAt || doneAt.getTime() <= due.getTime();
    markDay(completedAt ?? item.updated_at, onTime);
  }

  // Build last-90-days history (oldest → newest)
  const streakHistory: Array<{ date: string; completed: boolean; onTime: boolean }> = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const entry = dayMap.get(key);
    streakHistory.push({
      date: key,
      completed: !!entry?.completed,
      onTime: !!entry?.onTime,
    });
  }

  // Current streak: consecutive completed days ending today or yesterday
  let currentStreak = 0;
  for (let i = streakHistory.length - 1; i >= 0; i--) {
    const day = streakHistory[i];
    const isTodayOrYesterday = i >= streakHistory.length - 2;
    if (!day.completed) {
      if (isTodayOrYesterday && i === streakHistory.length - 1) continue; // today not done yet
      break;
    }
    currentStreak++;
  }

  // Longest streak across history
  let longestStreak = 0;
  let run = 0;
  for (const day of streakHistory) {
    run = day.completed ? run + 1 : 0;
    longestStreak = Math.max(longestStreak, run);
  }

  return NextResponse.json({
    streak: {
      currentStreak,
      longestStreak,
      totalDays: streakHistory.filter((d) => d.completed).length,
      streakHistory,
      achievements: [],
    },
  });
}
