import { NextRequest, NextResponse } from 'next/server';
import { getApiUser } from '@/lib/api-auth';
import { getUserPlanRow, isPaidActive } from '@/lib/billing/plan';
import { billingConfigured } from '@/lib/billing/stripe';

/**
 * GET /api/billing/status
 * Returns the caller's plan state — used by future plan UI / enforcement.
 */
export async function GET(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const row = await getUserPlanRow(user.id);
  return NextResponse.json({
    plan: row.plan,
    plan_status: row.plan_status,
    active: isPaidActive(row),
    billing_configured: billingConfigured(),
    has_customer: !!row.stripe_customer_id,
  });
}
