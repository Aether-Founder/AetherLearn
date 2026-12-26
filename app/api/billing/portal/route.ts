import { NextRequest, NextResponse } from 'next/server';
import { getApiUser } from '@/lib/api-auth';
import { createPortalSession } from '@/lib/billing/stripe';
import { getUserPlanRow } from '@/lib/billing/plan';

/**
 * POST /api/billing/portal
 * Returns a Stripe Billing Portal URL for subscription management.
 */
export async function POST(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const row = await getUserPlanRow(user.id);
  if (!row.stripe_customer_id) {
    return NextResponse.json({ error: 'No billing account found' }, { status: 404 });
  }

  const result = await createPortalSession(row.stripe_customer_id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }
  return NextResponse.json({ url: result.url });
}
