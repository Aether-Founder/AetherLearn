'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AppShell, PageHeader } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Users, Trophy, Crown } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

interface GroupInfo {
  id: string;
  name: string;
  description: string | null;
  is_public: boolean;
  created_by: string;
  member_count: number;
}

interface Member {
  user_id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
  streak?: number;
  xp?: number;
}

export default function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;

  const [group, setGroup] = useState<GroupInfo | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [isMember, setIsMember] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const client = supabase as any;

    const { data: groupData, error: groupError } = await client
      .from('groups')
      .select('id,name,description,is_public,created_by,member_count')
      .eq('id', groupId)
      .maybeSingle();

    if (groupError || !groupData) {
      setError('Group not found or not accessible.');
      setLoading(false);
      return;
    }
    setGroup(groupData);

    const { data: { user } } = await supabase.auth.getUser();

    // Member directory (security-definer RPC — works for members + public groups)
    const { data: dir } = await client.rpc('group_member_directory', { p_group_id: groupId });
    // Leaderboard streaks for opted-in members
    const { data: board } = await client.rpc('group_leaderboard', { p_group_id: groupId });
    const streakByUser = new Map<string, { streak: number; xp: number }>();
    for (const row of board || []) {
      streakByUser.set(row.user_id, { streak: row.current_streak ?? 0, xp: row.total_xp ?? 0 });
    }

    setMembers(
      (dir || []).map((m: any) => ({
        user_id: m.user_id,
        username: m.username,
        full_name: m.full_name,
        avatar_url: m.avatar_url,
        role: m.role,
        streak: streakByUser.get(m.user_id)?.streak,
        xp: streakByUser.get(m.user_id)?.xp,
      }))
    );
    setIsMember(!!user && (dir || []).some((m: any) => m.user_id === user.id));
    setLoading(false);
  }, [groupId]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleMembership = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !group) return;
    const client = supabase as any;

    if (isMember) {
      await client.from('group_members').delete().eq('group_id', groupId).eq('user_id', user.id);
    } else {
      await client.from('group_members').insert({ group_id: groupId, user_id: user.id, role: 'member' });
    }
    load();
  };

  if (loading) {
    return (
      <AppShell>
        <div className="mt-10 text-center text-sm text-muted-foreground">Loading…</div>
      </AppShell>
    );
  }

  if (error || !group) {
    return (
      <AppShell>
        <div className="mt-10 text-center">
          <p className="text-muted-foreground mb-4">{error || 'Group not found.'}</p>
          <Link href="/groups" className="text-sm text-primary hover:underline">← Back to groups</Link>
        </div>
      </AppShell>
    );
  }

  const sortedByStreak = [...members].sort((a, b) => (b.streak ?? -1) - (a.streak ?? -1));

  return (
    <AppShell>
      <PageHeader
        eyebrow={group.is_public ? 'Public group' : 'Private group'}
        title={group.name}
        description={group.description || `${group.member_count} member${group.member_count === 1 ? '' : 's'}`}
        action={
          <Button onClick={toggleMembership} variant={isMember ? 'outline' : 'default'}>
            {isMember ? 'Leave group' : 'Join group'}
          </Button>
        }
      />

      <div className="mt-6">
        <Link href="/groups" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" /> All groups
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Members */}
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold mb-4">
            <Users className="h-5 w-5" /> Members ({members.length})
          </h2>
          <ul className="space-y-3">
            {members.map((m, i) => (
              <li key={m.user_id} className="flex items-center gap-3">
                {m.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-sm font-medium">
                    {(m.full_name || m.username || '?').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {m.full_name || m.username || 'Student'}
                    {m.role === 'owner' && <Crown className="ml-1 inline h-3.5 w-3.5 text-amber-500" />}
                  </p>
                  {m.username && <p className="truncate text-xs text-muted-foreground">@{m.username}</p>}
                </div>
                {m.streak !== undefined && (
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                    {m.streak}d streak
                  </span>
                )}
              </li>
            ))}
            {members.length === 0 && (
              <li className="text-sm text-muted-foreground">No members yet — be the first to join.</li>
            )}
          </ul>
        </section>

        {/* Group leaderboard */}
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold mb-4">
            <Trophy className="h-5 w-5" /> Streak leaderboard
          </h2>
          <p className="mb-4 text-xs text-muted-foreground">
            Only members who opted in to public streaks (Settings → Gamification) appear here.
          </p>
          <ol className="space-y-2">
            {sortedByStreak.filter((m) => m.streak !== undefined).map((m, i) => (
              <li key={m.user_id} className="flex items-center gap-3 rounded-lg bg-secondary/40 px-3 py-2">
                <span className="w-6 text-center text-sm font-bold text-muted-foreground">{i + 1}</span>
                <span className="flex-1 truncate text-sm">{m.full_name || m.username || 'Student'}</span>
                <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">{m.streak}d</span>
              </li>
            ))}
            {sortedByStreak.filter((m) => m.streak !== undefined).length === 0 && (
              <li className="text-sm text-muted-foreground">No opted-in members yet.</li>
            )}
          </ol>
          <div className="mt-4">
            <Link href="/leaderboard" className="text-sm text-primary hover:underline">
              Global leaderboard →
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
