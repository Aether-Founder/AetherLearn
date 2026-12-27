# Monetization & Pricing Strategy (PLANNING — plans stay hidden until launch)

> `lib/plans.ts` already contains the tier definitions (kept in code, UI
> hidden per user request). This doc is the pricing/strategy layer on top.

## Launch strategy

- App stays **100% free until May 2027** ("Temporarily free during launch").
- Goal: **150,000–250,000+ active users**, then activate paid plans with
  grandfathering for early adopters.
- All subscription UI stays invisible until then (current state: Plans
  section removed from Settings; `lib/plans.ts` retained).

## Plan structure rationale

Two paid tiers above free uses the **Center Stage Effect**: Plus (€4.99/mo)
feels like a total bargain next to Pro (€9.99/mo), while Pro captures
high-intent university students, exam-year seniors, and working professionals
who want zero limits. **No separate "Teams" tier** — billing complexity isn't
worth it for a solo founder; individual plans only.

During the pre-May-2027 launch phase everything stays unlocked under the
"Temporarily Free Launch" banner, while the Basis-vs-Plus limits are already
displayed in the UI so users see the value they're getting.

## What paying unlocks (without making free feel cheap)

- **Friction removal, not feature removal**: free users get the same sleek UI
  and core games; paying removes the waiting/coin cost for Hearts and Energy
  during exam-week cramming.
- **Content volume is nearly free**: 500 flashcards/mo costs < €0.05 in API
  tokens — the 50→500→Unlimited jump feels massive to the student at ~zero cost.
- **Cosmetics & status**: custom themes, Exam Runner / Study Kart skins,
  leaderboard badges — upgrade reasons outside exam weeks.
- **Offline access**: Plus/Pro chapter + audio caching is huge for commuters
  on trains/buses with bad reception.

## Stripe fees & net revenue (per user, KOR / post-KOR)

Stripe: €0/mo fixed, **€0.29 per iDEAL**, **€0.35 per SEPA recurring debit**.
Avoid Apple/Google IAP (15–30% fee) — sell via the web app.

| Tier | Price | Net/user (KOR / post-KOR) | Notes |
|---|---|---|---|
| Basis | €0 | €0 | 5 hearts/day, 2 sets-or-summaries/week, 50 flashcards/mo |
| Plus | €4.99/mo *(later €5.99–6.99; €39.99/yr)* | €4.64 / €3.77 | unlimited hearts, 25 sets/mo, 500 flashcards/mo, all themes, Prof/Student mode |
| Pro | €9.99/mo *(€79.99/yr)* | €9.64 / €7.91 | unlimited everything, AI practice exams, voice quizzing, 2x coin multiplier |

### Revenue milestones (at ~€4.99/mo net)

- €500/mo profit → ~110–130 paying users
- €1,000/mo → ~215–265 users
- €8,333/mo (€100k/yr — BV tipping point) → ~1,800–2,200 users
- €100,000/mo → ~24,000–26,500 users
- €1,000,000/mo → ~237,000–265,000 users (needs global English expansion)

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

## Energy rules (arcade games: Exam Runner, Study Kart, Term Sniper, …)

Energy is specifically the "arcade session" currency; Hearts are the health
bar inside quizzes and games.

- **Cap:** free users start at **100/100** — hard cap, never overfills.
- **Cost:** 20 Energy per game start → 5 full sessions up front.
- **Regen:** +1 per 6 min (10/hour). Math: 2h to earn one session back,
  ~10h (overnight) to refill 0→100 — lunch play, recharge in class, evening
  play again; retention without free bingeing.
- **Paid:** Plus & Pro remove the Energy bar entirely (∞).
- Code: `lib/gamification.ts` `beginGameSession()` already spends 20;
  lazy regen via `last_energy_updated_at` already implemented.

## Hearts rules (5-heart system, unified app-wide)

- **Lost by:** wrong flashcard/practice answer (−1), dying on a wrong gate in
  Exam Runner, or losing all HP in Term Sniper (−1 per death; clean run = 0).
- **Refilled 3 ways:**
  1. **Auto-reset to 5/5 every midnight** (strict daily reset chosen over
     1-per-4h regen — simpler to understand, stronger daily habit).
     Code uses `last_study_date` rollover in `getGamificationState()`.
  2. **Study Coins**: +1 heart = 100 coins, full refill = 400. Avg run earns
     ~40–60 coins → a couple of extra rounds through skill during exam week.
  3. **Payment**: Plus/Pro → Unlimited Hearts instantly.

## Implementation hooks already in code

- `lib/usage.ts` — `checkUsageLimit`/`recordUsageEvent`, unlimited while
  `NEXT_PUBLIC_LAUNCH_UNLIMITED=true` (default); `FREE_TIER_LIMITS` table ready
- `usage_events` table — migration 054
- `lib/gamification.ts` — hearts/energy/coins enforcement points exist;
  Plus/Pro "unlimited" needs a plan column on `users` + checks in
  `beginGameSession`/`loseHeart`
- Missing: `users.plan` column, Stripe webhook route, checkout UI (hidden)

## Free-tier hooks → paid AI features (added 2026-12-27)

Strategy: make Basis genuinely excellent so users build habits and content
dependencies, then put the *AI-powered accelerators* behind Plus/Pro.

**Free (Basis) — must feel complete:**
- Full study loop: flashcards, learning, MCQ, test modes + FSRS scheduling
- All arcade games + lobbies (energy-limited, hearts refillable with coins)
- Chapter summaries for catalog books (the core value)
- 2 self-made sets / AI summaries per week, 50 flashcards/month
- Standard themes, community leaderboard

**Paid hooks users will actually want (AI-first):**
- **AI Study Assistant chatbot** per chapter/set — ask questions, get explanations (Pro: unlimited)
- **Instant study set generation** — paste any text/PDF/topic → full set in seconds (Plus 25/mo, Pro ∞)
- **Explainer video generation** — chapter summary → short animated explainer (Pro/Plus quota)
- **Voice quizzing** — TTS audio summaries + spoken answers (Pro)
- **AI practice exams** — generated exam-style tests per chapter (Pro)
- Unlimited volume: 500 flashcards/mo (Plus) → ∞ (Pro), unlimited sets/summaries
- Offline downloads + audio mode, custom themes, Pro avatar borders, 2× coins

Rule: never paywall the *learning loop* — paywall the *AI leverage*.
Users stay free for the habit; they pay when exam season makes speed matter.

## Billing period strategy (added 2026-12-27)

**Recommendation: monthly + yearly. NO one-time purchases.**

- **One-time fee — rejected.** The product has ongoing costs (Supabase,
  storage growth, game servers later, content updates). A one-time price
  either underprices forever or needs a bigger upfront number students
  won't pay. It also breaks the "always improving" value story.
- **Monthly (€4.99 Plus / €9.99 Pro)** — lowest friction, best for
  conversion. Expect churn after exam periods; that's what yearly is for.
- **Yearly (€39.99 Plus / €79.99 Pro ≈ 2 months free, ~33% off)** — best
  LTV, locks users through full exam cycles, cash upfront. Show it as the
  default highlighted option ("Most popular — billed yearly").
- **Quarterly** — optional later for seasonal exam buyers; skip for now
  to keep Stripe price count manageable (already 4 prices).

**Conversion levers (ordered by impact):**
1. Free tier good enough to build daily habits, limits bite exactly at
   high-intent moments (exam cramming, AI features, offline).
2. Show plan value BEFORE the wall: usage meters ("3/2 AI summaries used")
   so users see what they're missing, not a surprise paywall.
3. Win-back flow: when a free user hits a hard limit twice, show the
   upgrade moment once — respectful, not nagging.
4. Annual discount framed as "2 months free" not "33% off" — students
   respond to free months better than percentages.
5. Student verification later (UNiDAYS/Student Beans) — optional discount
   lever once volume justifies it; adds trust, not complexity yet.

Realistic target: 3–8% free→paid conversion is strong for consumer edtech.
"Everyone buys" isn't achievable — the goal is the free base being huge
(150k+) so even 3% is a real business.
