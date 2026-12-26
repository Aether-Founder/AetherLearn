import { NextRequest, NextResponse } from 'next/server';
import { getApiUser } from '@/lib/api-auth';
import { createCheckoutSession, priceIdFor } from '@/lib/billing/stripe';
import { getUserPlanRow } from '@/lib/billing/plan';

/**
 * POST /api/billing/checkout
 * Body: { plan: 'plus'|'pro', interval: 'monthly'|'yearly' }
 * Returns { url } — the Stripe Checkout hosted page.
 * No UI exposes this yet (plans hidden until launch); kept API-ready.
 */
export async function POST(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const plan = body?.plan;
  const interval = body?.interval === 'yearly' ? 'yearly' : 'monthly';
  if (plan !== 'plus' && plan !== 'pro') {
    return NextResponse.json({ error: 'plan must be plus or pro' }, { status: 400 });
  }
  if (!priceIdFor(plan, interval)) {
    return NextResponse.json({ error: 'Billing not configured for this plan' }, { status: 503 });
  }

  const row = await getUserPlanRow(user.id);
  const result = await createCheckoutSession({
    userId: user.id,
    email: user.email,
    plan,
    interval,
    stripeCustomerId: row.stripe_customer_id,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }
  return NextResponse.json({ url: result.url });
}
