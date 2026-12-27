# AetherLearn — Master Status Board (live-updating changelog)

> **Rule:** every code change updates this file in the same commit.
> Percentages are honest engineering estimates, not commitments.
> Last updated: 2026-12-26 (monetization billing infrastructure)

Legend: `[x]` done · `[~]` partial · `[ ]` todo

---

## 1. Foundation & Architecture — ~85%

- [x] Next.js 14 + Supabase + RLS schema (FULL_SCHEMA_ALL regenerated through 054)
- [x] Auth (email/Google/Apple), lazy registration — zero onboarding walls
- [x] Settings hub, user modes (allround/student/professional), NL/EN i18n
- [ ] Apply migrations 051–054 in Supabase dashboard *(manual, pending)*
- [ ] SMTP/custom email, OAuth callback verification on prod domain
- [ ] iOS: **native app later via Capacitor** (post-launch); Safari device test still pending

## 2. Study Sets & FSRS — ~90%

- [x] Supabase source of truth, public/private toggle (default private), per-user FSRS rows, share links
- [x] Single ts-fsrs engine (`lib/fsrs.ts` delegates to `fsrs-adapter.ts`)
- [x] Generated DB types updated (`study_set_progress`, users economy columns)
- [ ] Run migration 052 + test checklist (`docs/STUDY_SET_FSRS_SUPABASE.md`)
- [ ] Optional post-beta: drop dead `decks`/`cards`/`spaced_repetition_items` (audit: `docs/LEGACY_TABLES.md`)

## 3. Gamification & Leaderboard — ~65%

- [x] Hearts/energy/coins/XP/streak columns + lazy regen engine (`lib/gamification.ts`, migration 051)
- [x] `/api/achievements`, `/api/achievements/new`, `/api/homework/streaks`, `lib/api-auth.ts`, `lib/auth-token.ts`
- [x] Real `useGamification` hook (was Phase-0 stub); components use `authFetch`
- [x] `public_leaderboard` reads economy columns (migration 053); `longest_streak_days` tracked
- [x] `usage_events` table (migration 054) + `lib/usage.ts` quota helper (unlimited during launch)
- [ ] Server-side validation for XP/heart/streak mutations (currently client-direct writes)
- [ ] Achievement *grant logic* — endpoints serve data; nothing awards achievements yet
- [ ] Header status pills (🔥 streak / ⚡ energy / ❤️ hearts / 🪙 coins) — currently only inside Games picker
- [ ] `users.plan` column + unlimited-hearts/energy branches for Plus/Pro

## 4. Content & Chapter Hub — ~15% ⚠️ biggest gap

- [x] Content pages infra (`/[page]`, content JSON, admin CMS routes)
- [ ] ISBN/title book catalog search *(core promise — the Knowt/MyTutor killer)*
- [ ] Chapter JSON pipeline (facts, concepts, MCQs per chapter)
- [ ] 3-click Chapter Hub (Facts & Summary / Study List / Practice Test / Play Game tabs)
- [ ] Audio playback for summaries — **POST-LAUNCH** (pre-gen MP3s in Supabase Storage)
- [ ] Continue-Learning cards on home (last 3 opened books/chapters)
- [ ] Quick filter pills (VO/HBO/Non-Fiction) + Level/Year dropdowns on search home

## 5. Games — ~10% ⚠️ biggest build

- [x] GameShell + learning-platform modes (flashcards/learning/writing/MCQ/test/games picker)
- [ ] 9 arcade games — none started: Exam Runner, Term Sniper, Brain Pong 1v1, Fact Blast, Beat Recall, Study Kart, Brain Crush, Knowledge Kitchen, Live Classroom & Friend Host
- [ ] Bullet-Time gate mechanic (20% slow-mo + blur, ~3s, in-world answers)
- [ ] Shared chapter-JSON game loader
- [ ] Per-game high scores
- [ ] Live classroom/friend PIN/QR lobbies

## 6. Library & Discovery — ~50%

- [x] `/study-sets` (my sets), `/study-sets/explore` (public library), `/search` (own + public)
- [x] Public/private RLS enforced on all queries
- [ ] Library page tabs: Saved Books / My Custom Sets / Offline Downloads
- [ ] Offline downloads + PWA chapter caching
- [ ] `+ Create from Photo/PDF/Text` primary action on Library

## 7. UX & Navigation — ~60%

- [x] Mode-aware nav (top + mobile dock parity), Settings hub complete
- [x] Launch banner "Tijdelijk gratis" / "Free for now" (dismissible)
- [ ] Restructure to fixed 4-button nav: Search / Library / Games & Live / Profile
- [ ] Profile page: XP level bar, plan badge, theme switcher, PWA install button
- [ ] Plans UI (hidden until post-2027 launch — by design; `lib/plans.ts` retained)

## 8. Monetization — ~55%

- [x] `lib/plans.ts` tiers, `lib/usage.ts` quota hooks, `usage_events` (054), `docs/PRICING_AND_LAUNCH.md`
- [x] `users.plan`/`plan_status`/`stripe_customer_id`/`stripe_subscription_id` columns (migration 055)
- [x] Stripe REST client (`lib/billing/stripe.ts`) — checkout, portal, webhook signature verify (no SDK dep)
- [x] API routes: `/api/billing/checkout`, `/portal`, `/status`, `/webhook` (plan flips on subscription events)
- [x] Plan-aware limits: `lib/billing/plan.ts` `PLAN_LIMITS` + `lib/usage.ts` enforcement when launch flag off
- [x] Paid-plan economy bypass: unlimited hearts/energy, Pro 2x coins (`plan-client.ts` → `lib/gamification.ts`)
- [x] Env template entries in `.env.example`
- [ ] Set Stripe env vars + create Price IDs + register webhook endpoint (manual dashboard)
- [ ] Stripe Adaptive Pricing + charm price points ($4.99/£4.99/$6.99 CAD/$7.99 AUD) — dashboard config
- [ ] Plans/checkout UI (hidden until post-2027 launch — by design; API is ready)

## 9. Artisan AI — ~70%

- [x] Upload → `artisan-inbox` bucket → `artisan_queue` row → local daemon downloads to workspace → `purgeFromStorage` deletes the cloud copy (frees Supabase space automatically, with retries)
- [x] Deliver route creates `study_sets`+`flashcards` via admin session (canonical schema)
- [x] Honest "manual processing" beta badge (NL+EN) on `/artisan`
- [x] `/api/artisan/webhook` — secret-auth automation endpoint (`ping`/`status`/`purge`), deliberately NOT rate limited; `purge` deletes storage objects + marks rows `purged` (migration 056)
- [x] OpenAI-compatible provider **removed** — no LLM API keys by design; `lib/ai/provider.ts` is unconfigured-stub only
- [ ] Set `ARTISAN_WEBHOOK_SECRET` env var (enables the automation endpoint)
- [ ] Optional: wire daemon to call webhook `purge` for belt-and-suspenders cleanup

## 10. Infrastructure & Security — ~75%

- [x] Rate limiting wired (`rateLimitOrNull` on analytics/track, errors, llm, admin/auth; Upstash, dev-safe fallback)
- [x] `.limit(50)` pagination on heavy `select('*')` (search, daily-quiz, groups)
- [x] `bronnen` bucket locked to service-role writes (migration 040)
- [x] Path-traversal guards on `/api/llm/[page]` + `/[page]/ai`; no secrets in repo
- [ ] Set `UPSTASH_REDIS_REST_URL`/`TOKEN` env vars (limits inactive without them)
- [ ] Move `public/binas/` 413MB → Supabase Storage (`scripts/upload_binas_to_storage.mjs` ready, `NEXT_PUBLIC_BINAS_BASE_URL` supported)
- [ ] ~40 remaining unpaginated queries (low priority)

---

## Verdict

**Engineering foundation: ~65% production-ready.** Plumbing (auth, DB, RLS,
progress, economy) is solid pending dashboard migrations. **Product: ~25%** —
the content catalog and 9-game roster in `docs/UX_BLUEPRINT.md` are essentially
unstarted and represent the bulk of remaining work.

## Pending manual dashboard actions

1. SQL Editor: migrations **051, 052, 053, 054** (or `FULL_SCHEMA_ALL.sql`)
2. Optional: `node scripts/upload_binas_to_storage.mjs` → set `NEXT_PUBLIC_BINAS_BASE_URL`, then remove `public/binas/` from repo
3. Vercel env: `UPSTASH_REDIS_*`, `AI_PROVIDER`/`AI_BASE_URL`/`AI_API_KEY`/`AI_MODEL`, `NEXT_PUBLIC_BINAS_BASE_URL`
4. SMTP setup + OAuth callback URL verification
5. Real-device iOS Safari check

## Planning docs (no code yet — awaiting approval)

- `docs/UX_BLUEPRINT.md` — header pills, 4-button nav, chapter hub, game roster, bullet-time mechanic
- `docs/PRICING_AND_LAUNCH.md` — tiers, center-stage rationale, Stripe/ACM rules, revenue milestones
- `docs/COMPETITOR_WINS.md` — MyTutor/Toetsklaar/Knowt/StudyFetch/StudyGo positioning
