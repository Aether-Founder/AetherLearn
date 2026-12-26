import type { PlanId } from '@/lib/plans';
import { getServiceClient } from '@/lib/api-auth';

/**
 * Server-side plan resolution + per-tier limits.
 * users.plan is maintained by the Stripe webhook (migration 055).
 * Missing column / unreachable DB → 'basis' (safe free default).
 */

export interface UserPlanRow {
  plan: PlanId;
  plan_status: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
}

export async function getUserPlanRow(userId: string): Promise<UserPlanRow> {
  const fallback: UserPlanRow = {
    plan: 'basis',
    plan_status: 'free',
    stripe_customer_id: null,
    stripe_subscription_id: null,
  };
  const service = getServiceClient();
  if (!service) return fallback;
  try {
    const { data, error } = await (service as any)
      .from('users')
      .select('plan, plan_status, stripe_customer_id, stripe_subscription_id')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return fallback;
    const plan = (data.plan === 'plus' || data.plan === 'pro' ? data.plan : 'basis') as PlanId;
    return {
      plan,
      plan_status: data.plan_status ?? 'free',
      stripe_customer_id: data.stripe_customer_id ?? null,
      stripe_subscription_id: data.stripe_subscription_id ?? null,
    };
  } catch {
    return fallback;
  }
}

/** Paid = plan is plus/pro AND subscription isn't canceled/past_due-blocked. */
export function isPaidActive(row: UserPlanRow): boolean {
  return (
    (row.plan === 'plus' || row.plan === 'pro') &&
    (row.plan_status === 'active' || row.plan_status === 'trialing')
  );
}

export function hasUnlimitedHearts(row: UserPlanRow): boolean {
  return isPaidActive(row);
}

export function hasUnlimitedEnergy(row: UserPlanRow): boolean {
  return isPaidActive(row);
}

export function coinMultiplier(row: UserPlanRow): number {
  return row.plan === 'pro' && isPaidActive(row) ? 2 : 1;
}

/** Per-feature monthly limits by tier. null = unlimited. */
export const PLAN_LIMITS: Record<
  string,
  Record<PlanId, number | null>
> = {
  ai_summary: { basis: 8, plus: 25, pro: null },       // ~2/week free, 25/mo plus
  flashcard_generate: { basis: 50, plus: 500, pro: null },
  ai_chat: { basis: 60, plus: null, pro: null },      // ~20/day free-ish
};

export function limitFor(feature: string, plan: PlanId): number | null {
  return PLAN_LIMITS[feature]?.[plan] ?? null;
}
