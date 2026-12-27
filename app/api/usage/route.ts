import { NextRequest, NextResponse } from 'next/server';
import { getApiUser, getServiceClient } from '@/lib/api-auth';
import { getUserPlanRow, isPaidActive, limitFor, PLAN_LIMITS } from '@/lib/billing/plan';

/**
 * GET /api/usage — per-feature usage vs plan cap for the signed-in user.
 * Counts usage_events for the current calendar month. cap=null means unlimited.
 * Used by the usage-meter UI (profile/settings) — safe to show during the
 * free-launch period since it only displays, never blocks.
 */
export async function GET(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const planRow = await getUserPlanRow(user.id);
  const plan = isPaidActive(planRow) ? planRow.plan : 'basis';
  const service = getServiceClient();
  const since = new Date();
  since.setDate(1);
  since.setHours(0, 0, 0, 0);

  const features = await Promise.all(
    Object.keys(PLAN_LIMITS).map(async (feature) => {
      const cap = limitFor(feature, plan);
      let used = 0;
      if (service && cap !== null) {
        const { count } = await (service as any)
          .from('usage_events')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('feature', feature)
          .gte('created_at', since.toISOString());
        used = count ?? 0;
      }
      return {
        feature,
        used,
        cap,
        remaining: cap === null ? null : Math.max(0, cap - used),
      };
    })
  );

  return NextResponse.json({
    plan,
    plan_status: planRow.plan_status,
    active: isPaidActive(planRow),
    features,
  });
}
