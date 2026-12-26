-- Migration 055: Billing plan columns on users
--
-- Adds the subscription state that Stripe webhooks maintain.
-- plan stays 'basis' until a checkout.session.completed / subscription event
-- flips it. All billing UI is hidden until the paid launch; the columns and
-- enforcement hooks exist now so flipping the launch flag is enough.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'basis'
    CHECK (plan IN ('basis', 'plus', 'pro')),
  ADD COLUMN IF NOT EXISTS plan_status TEXT NOT NULL DEFAULT 'free'
    CHECK (plan_status IN ('free', 'active', 'trialing', 'past_due', 'canceled')),
  ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;

CREATE INDEX IF NOT EXISTS idx_users_stripe_customer
  ON public.users(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL;

COMMENT ON COLUMN public.users.plan IS 'Subscription tier: basis | plus | pro';
COMMENT ON COLUMN public.users.plan_status IS 'Stripe subscription lifecycle state';
