/**
 * Minimal Stripe REST client — no SDK dependency.
 *
 * Env:
 *   STRIPE_SECRET_KEY        (sk_live_… / sk_test_…)
 *   STRIPE_WEBHOOK_SECRET    (whsec_…)
 *   NEXT_PUBLIC_APP_URL      (for success/cancel redirects)
 *
 * Price IDs are env-configured so EUR base prices + Adaptive Pricing live in
 * the Stripe dashboard, not in code:
 *   STRIPE_PRICE_PLUS_MONTHLY / STRIPE_PRICE_PLUS_YEARLY
 *   STRIPE_PRICE_PRO_MONTHLY  / STRIPE_PRICE_PRO_YEARLY
 *
 * All functions fail cleanly ({ ok:false } / null) when env is missing so the
 * app works identically with billing unconfigured.
 */

const API = 'https://api.stripe.com/v1';

function secretKey(): string | null {
  return process.env.STRIPE_SECRET_KEY ?? null;
}

export function billingConfigured(): boolean {
  return !!secretKey();
}

async function stripePost(path: string, params: Record<string, string>): Promise<any> {
  const key = secretKey();
  if (!key) return null;
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) body.set(k, v);
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  const data = await res.json();
  if (!res.ok) {
    console.error('Stripe API error', path, data?.error?.message ?? res.status);
    return null;
  }
  return data;
}

export type BillingInterval = 'monthly' | 'yearly';

export function priceIdFor(plan: 'plus' | 'pro', interval: BillingInterval): string | null {
  return (
    process.env[
      `STRIPE_PRICE_${plan.toUpperCase()}_${interval.toUpperCase()}`
    ] ?? null
  );
}

/** Create a Checkout Session for a plan upgrade. Returns the hosted URL. */
export async function createCheckoutSession(opts: {
  userId: string;
  email?: string | null;
  plan: 'plus' | 'pro';
  interval: BillingInterval;
  stripeCustomerId?: string | null;
}): Promise<{ ok: true; url: string; sessionId: string } | { ok: false; error: string }> {
  const price = priceIdFor(opts.plan, opts.interval);
  if (!price) return { ok: false, error: `No Stripe price configured for ${opts.plan}/${opts.interval}` };
  if (!billingConfigured()) return { ok: false, error: 'Billing not configured' };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const session = await stripePost('/checkout/sessions', {
    mode: 'subscription',
    'line_items[0][price]': price,
    'line_items[0][quantity]': '1',
    success_url: `${appUrl}/settings?billing=success`,
    cancel_url: `${appUrl}/settings?billing=cancelled`,
    client_reference_id: opts.userId,
    ...(opts.email ? { customer_email: opts.email } : {}),
    ...(opts.stripeCustomerId ? { customer: opts.stripeCustomerId } : {}),
    // Adaptive Pricing: Stripe localizes currency automatically when enabled
    // on the account; payment_method_types left default for iDEAL/SEPA/cards.
    'subscription_data[metadata][user_id]': opts.userId,
    'subscription_data[metadata][plan]': opts.plan,
  });

  if (!session?.url) return { ok: false, error: 'Failed to create checkout session' };
  return { ok: true, url: session.url, sessionId: session.id };
}

/** Create a Billing Portal session for managing/cancelling a subscription. */
export async function createPortalSession(
  stripeCustomerId: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!billingConfigured()) return { ok: false, error: 'Billing not configured' };
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const session = await stripePost('/billing_portal/sessions', {
    customer: stripeCustomerId,
    return_url: `${appUrl}/settings`,
  });
  if (!session?.url) return { ok: false, error: 'Failed to create portal session' };
  return { ok: true, url: session.url };
}

/**
 * Verify a Stripe webhook signature (v1 scheme) and parse the event.
 * crypto.timingSafeEqual is used for the signature comparison.
 */
export async function verifyWebhook(
  rawBody: string,
  signatureHeader: string | null
): Promise<{ ok: true; event: any } | { ok: false; error: string }> {
  const whSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!whSecret) return { ok: false, error: 'Webhook secret not configured' };
  if (!signatureHeader) return { ok: false, error: 'Missing stripe-signature header' };

  const parts = Object.fromEntries(
    signatureHeader.split(',').map((p) => {
      const [k, ...v] = p.split('=');
      return [k.trim(), v.join('=')];
    })
  );
  const timestamp = parts['t'];
  const signatures = (parts['v1'] ?? '').split(',');
  if (!timestamp || signatures.length === 0) {
    return { ok: false, error: 'Malformed stripe-signature header' };
  }

  // Reject stale events (>5 min tolerance, per Stripe docs)
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
    return { ok: false, error: 'Webhook timestamp too old' };
  }

  const { createHmac, timingSafeEqual } = await import('crypto');
  const expected = createHmac('sha256', whSecret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const matched = signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, 'utf8');
    return sigBuf.length === expectedBuf.length && timingSafeEqual(sigBuf, expectedBuf);
  });
  if (!matched) return { ok: false, error: 'Invalid webhook signature' };

  try {
    return { ok: true, event: JSON.parse(rawBody) };
  } catch {
    return { ok: false, error: 'Invalid JSON payload' };
  }
}
