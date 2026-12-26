import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhook } from '@/lib/billing/stripe';
import { getServiceClient } from '@/lib/api-auth';

/**
 * POST /api/billing/webhook — Stripe webhook endpoint.
 *
 * Must read the RAW body (no JSON parsing before verification).
 * Configure in Stripe Dashboard → Developers → Webhooks:
 *   URL: https://<domain>/api/billing/webhook
 *   Events: checkout.session.completed, customer.subscription.created,
 *           customer.subscription.updated, customer.subscription.deleted,
 *           invoice.payment_failed
 *
 * Plan mapping lives in subscription metadata (set at checkout) with a
 * price-id fallback.
 */

function planFromPriceId(priceId: string | undefined): 'plus' | 'pro' | null {
  if (!priceId) return null;
  for (const plan of ['plus', 'pro'] as const) {
    for (const interval of ['monthly', 'yearly'] as const) {
      const envKey = `STRIPE_PRICE_${plan.toUpperCase()}_${interval.toUpperCase()}`;
      if (process.env[envKey] === priceId) return plan;
    }
  }
  return null;
}

function planStatusFromSubscription(sub: any): string {
  switch (sub?.status) {
    case 'active':
      return 'active';
    case 'trialing':
      return 'trialing';
    case 'past_due':
    case 'unpaid':
      return 'past_due';
    case 'canceled':
    case 'incomplete_expired':
      return 'canceled';
    default:
      return 'free';
  }
}

async function applySubscription(service: any, sub: any): Promise<void> {
  const customerId = typeof sub?.customer === 'string' ? sub.customer : sub?.customer?.id;
  const userId =
    sub?.metadata?.user_id ??
    (typeof sub?.metadata?.userId === 'string' ? sub.metadata.userId : null);

  const priceId = sub?.items?.data?.[0]?.price?.id;
  const plan =
    (sub?.metadata?.plan === 'plus' || sub?.metadata?.plan === 'pro'
      ? sub.metadata.plan
      : null) ?? planFromPriceId(priceId);

  const status = planStatusFromSubscription(sub);
  const effectivePlan = status === 'active' || status === 'trialing' ? plan : 'basis';

  // Resolve the user: metadata first, then stripe_customer_id lookup.
  let targetUserId = userId;
  if (!targetUserId && customerId) {
    const { data: existing } = await service
      .from('users')
      .select('id')
      .eq('stripe_customer_id', customerId)
      .maybeSingle();
    targetUserId = existing?.id ?? null;
  }
  if (!targetUserId) {
    console.error('Webhook: could not resolve user for subscription', sub?.id);
    return;
  }

  await service
    .from('users')
    .update({
      plan: effectivePlan ?? 'basis',
      plan_status: status,
      stripe_customer_id: customerId ?? null,
      stripe_subscription_id: typeof sub?.id === 'string' ? sub.id : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', targetUserId);
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get('stripe-signature');

  const verified = await verifyWebhook(rawBody, signature);
  if (!verified.ok) {
    return NextResponse.json({ error: verified.error }, { status: 400 });
  }

  const service = getServiceClient();
  if (!service) {
    return NextResponse.json({ error: 'Billing storage not configured' }, { status: 503 });
  }

  const event = verified.event;

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data?.object;
        // Link stripe_customer_id immediately; plan flips on subscription events.
        const customerId = typeof session?.customer === 'string' ? session.customer : null;
        const userId = session?.client_reference_id ?? session?.metadata?.user_id;
        if (customerId && userId) {
          await service
            .from('users')
            .update({ stripe_customer_id: customerId, updated_at: new Date().toISOString() })
            .eq('id', userId);
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await applySubscription(service, event.data?.object);
        break;
      case 'invoice.payment_failed': {
        const invoice = event.data?.object;
        const customerId = typeof invoice?.customer === 'string' ? invoice.customer : null;
        const subId = typeof invoice?.subscription === 'string' ? invoice.subscription : null;
        if (customerId || subId) {
          let query = service.from('users').update({
            plan_status: 'past_due',
            updated_at: new Date().toISOString(),
          });
          query = customerId
            ? query.eq('stripe_customer_id', customerId)
            : query.eq('stripe_subscription_id', subId);
          await query;
        }
        break;
      }
      default:
        // Unhandled event types are acknowledged, not errored.
        break;
    }
  } catch (err) {
    console.error('Webhook handler error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
