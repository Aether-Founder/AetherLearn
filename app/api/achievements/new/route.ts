import { NextRequest, NextResponse } from 'next/server';
import { getApiUser, getServiceClient } from '@/lib/api-auth';

/**
 * GET /api/achievements/new
 * Returns achievements unlocked in the last 24h for the notification poller.
 */
export async function GET(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const service = getServiceClient();
  if (!service) {
    return NextResponse.json({ error: 'Achievements storage not configured' }, { status: 503 });
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await service
    .from('achievements')
    .select('id, achievement_type, title, description, icon, unlocked_at')
    .eq('user_id', user.id)
    .gte('unlocked_at', since)
    .order('unlocked_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: 'Failed to load achievements' }, { status: 500 });
  }

  const achievements = (data ?? []).map((a: any) => ({
    id: a.id,
    userId: user.id,
    achievementId: a.achievement_type,
    title: a.title,
    description: a.description,
    icon: a.icon,
    unlockedAt: a.unlocked_at,
    progress: 1,
    maxProgress: 1,
    createdAt: a.unlocked_at,
  }));

  return NextResponse.json({ achievements });
}
