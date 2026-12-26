import { createClient } from '@supabase/supabase-js';
import { getUserPlanRow, limitFor, isPaidActive } from '@/lib/billing/plan';

/**
 * Lightweight per-user usage tracking + quota hook for the free-launch period.
 *
 * During launch (`NEXT_PUBLIC_LAUNCH_UNLIMITED=true`, the default) every check
 * returns { allowed: true } — nothing is blocked. The plumbing is in place so
 * paid-tier limits can be enforced later by flipping the flag and filling in
 * the per-feature monthly/daily counters below.
 *
 * Usage is logged to public.usage_events (service role) for future quota math.
 */

export interface UsageCheckResult {
  allowed: boolean;
  remaining: number | null; // null = unlimited
  reason?: string;
}

const LAUNCH_UNLIMITED =
  (process.env.NEXT_PUBLIC_LAUNCH_UNLIMITED ?? 'true') !== 'false';

/** Per-feature free-tier limits (used once LAUNCH_UNLIMITED=false). */
export const FREE_TIER_LIMITS: Record<string, { perMonth?: number; perDay?: number }> = {
  ai_summary: { perMonth: 8 },
  flashcard_generate: { perMonth: 50 },
  ai_chat: { perDay: 20 },
};

export async function recordUsageEvent(
  userId: string,
  feature: string,
  meta: Record<string, unknown> = {}
): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    await (supabase as any).from('usage_events').insert({
      user_id: userId,
      feature,
      meta,
    });
  } catch {
    // telemetry must never break the request
  }
}

/**
 * Server-side quota check. Returns allowed during the free-launch period;
 * when limits are enabled, counts usage_events for the current window.
 */
export async function checkUsageLimit(
  userId: string,
  feature: string
): Promise<UsageCheckResult> {
  if (LAUNCH_UNLIMITED) return { allowed: true, remaining: null };

  // Plan-aware limits (migration 055). Paid plans get their tier caps;
  // 'pro' is unlimited for every tracked feature.
  const planRow = await getUserPlanRow(userId);
  const cap = isPaidActive(planRow) ? limitFor(feature, planRow.plan) : limitFor(feature, 'basis');
  if (cap === null || cap === undefined) return { allowed: true, remaining: null };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { allowed: true, remaining: null };

  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const since = new Date();
    since.setDate(1);
    since.setHours(0, 0, 0, 0);
    const { count } = await (supabase as any)
      .from('usage_events')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('feature', feature)
      .gte('created_at', since.toISOString());

    const used = count ?? 0;
    return {
      allowed: used < cap,
      remaining: Math.max(0, cap - used),
      reason: used >= cap ? 'Plan limit reached' : undefined,
    };
  } catch {
    return { allowed: true, remaining: null };
  }
}
