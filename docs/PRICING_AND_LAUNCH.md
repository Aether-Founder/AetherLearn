# Monetization & Pricing Strategy (PLANNING — plans stay hidden until launch)

> `lib/plans.ts` already contains the tier definitions (kept in code, UI
> hidden per user request). This doc is the pricing/strategy layer on top.

## Launch strategy

- App stays **100% free until May 2027** ("Temporarily free during launch").
- Goal: **150,000–250,000+ active users**, then activate paid plans with
  grandfathering for early adopters.
- All subscription UI stays invisible until then (current state: Plans
  section removed from Settings; `lib/plans.ts` retained).

## ACM compliance (NL/EU)

- Always display B2C prices **including VAT**.
- No fake crossed-out prices unless the higher price was really charged for
  30+ days. Use *"Launch Price: €4.99/mo (regularly €6.99/mo)"* wording instead.

## Tiers

| Feature | Basis (€0) | Plus (€4.99/mo · €39.99/yr) | Pro (€9.99/mo · €79.99/yr) |
|---|---|---|---|
| Hearts | 5/day (coin-refillable) | Unlimited | Unlimited |
| Game energy | 100 cap, +1/6min | Unlimited | Unlimited |
| AI summaries & custom sets | 2/week | 25/month | Unlimited |
| Flashcards | 50/month | 500/month | Unlimited |
| Games & live | solo games + join lobbies | + host friend lobbies | all modes + large classroom lobbies + 2x coins |
| Themes & offline | light/dark + 1 cached chapter | custom themes + mode toggle + 10 offline books | avatar borders + unlimited offline + audio |

## Stripe & international currency

- **Stripe Adaptive Pricing** on Checkout — do NOT hand-manage FX.
- Set base prices in EUR (€4.99 / €9.99); Stripe shows local currency
  (USD/GBP/CAD/AUD) at real-time rates, settles to the Dutch bank in EUR.
- **Charm pricing** for key markets via Stripe price overrides:
  `$4.99 USD`, `£4.99 GBP`, `$6.99 CAD`, `$7.99 AUD` — clean `.99` points
  instead of odd conversions like `$5.43`.

## Implementation hooks already in code

- `lib/usage.ts` — `checkUsageLimit`/`recordUsageEvent`, unlimited while
  `NEXT_PUBLIC_LAUNCH_UNLIMITED=true` (default); `FREE_TIER_LIMITS` table ready
- `usage_events` table — migration 054
- `lib/gamification.ts` — hearts/energy/coins enforcement points exist;
  Plus/Pro "unlimited" needs a plan column on `users` + checks in
  `beginGameSession`/`loseHeart`
- Missing: `users.plan` column, Stripe webhook route, checkout UI (hidden)
