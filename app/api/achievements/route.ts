import { NextRequest, NextResponse } from 'next/server';
import { getApiUser, getServiceClient } from '@/lib/api-auth';

/**
 * GET /api/achievements
 * Returns the caller's unlocked achievements + global definitions.
 * Auth: Bearer <supabase access_token>.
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

  const [achievementsRes, definitionsRes] = await Promise.all([
    service
      .from('achievements')
      .select('id, achievement_type, title, description, icon, metadata, unlocked_at')
      .eq('user_id', user.id)
      .order('unlocked_at', { ascending: false })
      .limit(500),
    service
      .from('achievement_definitions')
      .select('id, code, title, description, icon, requirement')
      .order('created_at', { ascending: true }),
  ]);

  if (achievementsRes.error || definitionsRes.error) {
    return NextResponse.json({ error: 'Failed to load achievements' }, { status: 500 });
  }

  // Shape expected by Achievements.tsx / AchievementShowcase.tsx
  const achievements = (achievementsRes.data ?? []).map((a: any) => ({
    id: a.id,
    userId: user.id,
    achievementId: a.achievement_type,
    unlockedAt: a.unlocked_at,
    title: a.title,
    description: a.description,
    icon: a.icon,
    progress: typeof a.metadata?.progress === 'number' ? a.metadata.progress : 1,
    maxProgress: typeof a.metadata?.maxProgress === 'number' ? a.metadata.maxProgress : 1,
    createdAt: a.unlocked_at,
  }));

  const definitions = (definitionsRes.data ?? []).map((d: any) => ({
    id: d.code,
    name: d.title,
    description: d.description,
    icon: d.icon,
    requirement: d.requirement,
    maxProgress: 1,
    category: 'study',
  }));

  return NextResponse.json({ achievements, definitions });
}
