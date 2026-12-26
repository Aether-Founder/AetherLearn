'use client';

import { supabase } from '@/lib/supabase/client';

/**
 * Client-side plan lookup (users.plan, migration 055).
 * Fails soft to 'basis' when the column doesn't exist yet or the user is a
 * guest — enforcement simply behaves like the free tier.
 */

export type ClientPlan = 'basis' | 'plus' | 'pro';

let cached: { plan: ClientPlan; active: boolean; at: number } | null = null;
const TTL = 5 * 60 * 1000;

export async function getClientPlan(): Promise<{ plan: ClientPlan; active: boolean }> {
  if (cached && Date.now() - cached.at < TTL) {
    return { plan: cached.plan, active: cached.active };
  }
  try {
    const { data: auth } = await supabase.auth.getUser();
    const userId = auth.user?.id;
    if (!userId) return { plan: 'basis', active: false };

    const { data, error } = await (supabase as any)
      .from('users')
      .select('plan, plan_status')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return { plan: 'basis', active: false };
    const plan: ClientPlan = data.plan === 'plus' || data.plan === 'pro' ? data.plan : 'basis';
    const active =
      (plan === 'plus' || plan === 'pro') &&
      (data.plan_status === 'active' || data.plan_status === 'trialing');
    cached = { plan, active, at: Date.now() };
    return { plan, active };
  } catch {
    return { plan: 'basis', active: false };
  }
}

/** Plus/Pro get unlimited hearts & energy — no spend, no cap pressure. */
export async function hasUnlimitedEconomy(): Promise<boolean> {
  return (await getClientPlan()).active;
}

export function invalidatePlanCache(): void {
  cached = null;
}
