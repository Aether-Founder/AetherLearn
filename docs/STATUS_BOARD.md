# AetherLearn — Master Status Board (live-updating changelog)

## Production audit viewer

- Added `/production-audit` for the Markdown reports in `docs/production-audit`. The page includes visual summaries, comparison filters and expandable reports.
- Production access requires the existing admin session. Verify the route and report file tracing in the deployed environment.

> **Rule:** every code change updates this file in the same commit.
> Percentages are honest engineering estimates, not commitments.
> Last updated: 2026-12-27 (Study Runner live + jetpack + study-set games integration)

Legend: `[x]` done · `[~]` partial · `[ ]` todo · `— POST` post-launch · `— MANUAL` needs dashboard/hand work

Scope decision (user, 2026-12-27): **pre-launch ships all 9 games + EU compliance;
TTS, monitoring, paid plans UI, native iOS, offline are post-launch.**

---

## A. Foundation & Architecture — ~85%

- [x] Next.js 14 + Supabase + RLS schema (FULL_SCHEMA_ALL regenerated through 056)
- [x] Auth (email/Google/Apple), lazy registration — zero onboarding walls
- [x] Settings hub, user modes (allround/student/professional), EN day-1 i18n (locales addable via `public/locales/*.json`)
- [ ] Apply migrations **051–056** in Supabase SQL Editor — MANUAL
- [ ] SMTP/custom email, OAuth callback verification on prod domain — MANUAL
- [ ] iOS Safari device test — MANUAL (native iOS app via Capacitor is POST)

## B. Study Sets & FSRS — ~90%

- [x] Supabase source of truth, public/private toggle, per-user FSRS rows, share links
- [x] Single ts-fsrs engine (`lib/fsrs.ts` delegates to `fsrs-adapter.ts`)
- [x] Generated DB types updated
- [x] **Mode grid kept** (user decision — no chapter-hub page; "Facts & Summary" becomes a mode/card fed by chapter JSON)
- [ ] Run migration 052 test checklist (`docs/STUDY_SET_FSRS_SUPABASE.md`)
- [ ] Post-beta: run `supabase/migrations/060_drop_dead_tables.sql` (drops decks+cards only — spaced_repetition_items still read by /today, card_reviews still used by offline sync; see LEGACY_TABLES.md)

## C. Gamification & Leaderboard

- [x] Hearts/energy/coins/XP/streak columns + lazy regen engine (`lib/gamification.ts`, migration 051)
- [x] `/api/achievements`, `/api/achievements/new`, `/api/homework/streaks`, `lib/api-auth.ts`
- [x] Real `useGamification` hook; components use `authFetch`
- [x] `public_leaderboard` economy columns (053); `usage_events` (054); `users.plan` billing columns (055)
- [x] Paid-plan bypass: unlimited hearts/energy, Pro 2× coins (`plan-client.ts`)
- [x] Economy cross-device: all state in `users` row → works on any device after login
- [x] Arcade economy wired: 20⚡ per run start, coins+XP on game over (`ArcadeGameView`)
- [x] Header status pills (🔥⚡❤️🪙) outside Games picker
- [x] Achievement grant logic based on persisted activity (migration 059)
- [x] Server-side economy actions, protected balances and single-use game sessions (migration 059)
- [x] Unified coin pricing and cosmetic shop with equip/remove (lib/coins.ts, /coin-shop)
- [ ] Apply migration 059 and verify economy actions in the target Supabase environment
- [x] Lobby tables, membership-scoped Realtime, PIN rooms and host-led questions (migration 061; live verification pending)

## D. Content & Catalog — ~15% ⚠️ biggest gap

- [x] Content pages infra (`/[page]`, content JSON, admin CMS routes)
- [x] Shared `chapter_content` JSON validation schema in `lib/catalog/chapter-schema.mjs`.
- [x] Migration 057 adds `book_chapters` and `chapter_content`, referencing the existing books table. Applying it to the live project remains manual.
- [x] `scripts/upload_chapter_content.mjs` validates and upserts chapter JSON with a dry-run mode. Imports default to draft.
- [x] Book catalog uses `books` and `book_chapters`; the book page lists chapters and offers a level selector when multiple levels exist. Live migration and content import remain pending.
- [x] Unified search covers books, chapters, subjects, sets and registered content sections with links to their destinations.
- [x] Catalog taxonomy supports country-independent subject areas and audiences, with optional country and level metadata.
- [x] Home shows recently updated study-set progress as links to the study set.
- [x] Linked chapter JSON renders a Facts & Summary card on study-set pages. Use the importer with --study-set UUID to link content.

## E. Games — ~25% (was biggest gap, now moving)

- [x] Integration layer: `/games` hub, `/games/[id]` player, generic `GameFrame` postMessage bridge, `lib/arcade-games.ts` registry, `ArcadeGameView` economy wrapper
- [x] **Study Runner live** (user-built Three.js endless runner): `public/games/study-runner.html`; sources in `game-prototypes/study-runner/`; playable from `/games` AND any study set → Games tab → Arcade section; power-ups: magnet/2×/sneakers/**jetpack**/rocket; synthesized SFX
- [x] Study-set Games picker Arcade section (`StandaloneLearningPlatform.tsx`); `studySetId` forwarded for future question gates
- [ ] 7 more arcade games (user provides standalone HTML → registry entry): Term Sniper, Brain Crush, Fact Blast, Knowledge Kitchen, Study Kart, Live Classroom/Lobbies
  - ~~Beat Recall~~ **removed** — scrapped; no game may require or contain music/audio
  - Brain Pong 1v1 **moved to post-launch** — multiplayer-first, needs lobby infra (see GAMES_SPEC Category B2)
- [ ] **Category B — meta-progression multiplayer games** (no in-game study; studying earns coins → upgrades → win): Study FC, Card Clash, Territory Wars, Arena Squad, Velocity League, Tower Dominion, Puzzle Royale, Guild Championship — spec in `docs/GAMES_SPEC.md` §Category B; priority: Study FC first
- [ ] Bullet-Time gate mechanic (20% slow-mo + blur, ~3s, in-world answers) — not yet in any prototype
- [ ] Study-question integration: game emits `question` event → answers from set's terms → hearts/XP
- [ ] Per-game high scores in Supabase (study games still localStorage-only)
- [ ] `/games` link in main nav

## F. Library & Discovery — ~50%

- [x] `/study-sets`, `/study-sets/explore`, `/search` (own + public); RLS enforced
- [x] `/library` page: tabs My Study Sets / Saved Books (catalog) + Explore, Upload PDF (Artisan) and New Set actions
- [x] `+ Create` variants on Library: Upload PDF → Artisan, From photo → editor card attach, From text → inline paste→set, New Set → editor
- [ ] Offline Downloads tab — POST

## G. UX & Navigation — ~60%

- [x] Mode-aware nav (top + mobile dock), Settings hub, launch banner, zero onboarding
- [x] Mode grid on study-set page kept (user decision)
- [x] Core nav pages added: Search / Library / Games / Profile as NavPages (desktop nav + mobile dock priority + EN/NL labels)
- [x] Profile page: Progress tab — XP level bar, streak/energy/hearts/coins, plan badge + usage meters (`/api/usage`), PWA install button, theme select (existing)
- [ ] Plans UI — POST (hidden until 2027 by design)

## H. Monetization — ~55%

- [x] Tiers (`lib/plans.ts`), `PLAN_LIMITS`, Stripe REST client + webhook (`lib/billing/`), API routes checkout/portal/status/webhook, plan-aware limits, paid economy bypass
- [ ] Stripe env vars + 4 Price IDs + webhook registration — MANUAL
- [ ] Adaptive Pricing + charm prices — dashboard config
- [ ] Plans/checkout UI — POST (May 2027)

## I. Artisan AI — ~70%

- [x] Upload → `artisan-inbox` → `artisan_queue` → daemon downloads → `purgeFromStorage` frees cloud copy; deliver route creates study set
- [x] `/api/artisan/webhook` (Bearer `ARTISAN_WEBHOOK_SECRET`, no rate limit): ping/status/purge; migration 056 adds `purged` status
- [x] No LLM provider — unconfigured stub only (by design)
- [ ] Set `ARTISAN_WEBHOOK_SECRET` — MANUAL
- [ ] Optional: daemon calls webhook `purge` for cleanup

## J. Compliance — EU-ready PRE-LAUNCH

- [x] Account deletion and storage cleanup implemented with reauthentication.
- [x] Authenticated JSON export implemented.
- [x] Age or guardian permission self-declaration at signup and for OAuth accounts.
- [x] Reporting and protected admin review for sets, books, chapters, subjects and content pages.
- [x] Rights holder contact page implemented; configure a verified address.
- [x] Email signup collects email and password with the required acknowledgement.
- [x] Usage analytics and Sentry initialization disabled. Functional cookies remain.
- [ ] Apply migration 058 and verify account export, deletion, takedowns and contact email in production.
- [ ] Audit production cookies and network traffic. See docs/COMPLIANCE_IMPLEMENTATION.md.

## K. Infrastructure & Security — ~75%

- [x] Rate limiting wired (Upstash; safe fallback), pagination on heavy queries, `bronnen` bucket service-role-only, path-traversal guards
- [ ] `UPSTASH_REDIS_*` env vars — MANUAL (limits inactive without them)
- [ ] `public/binas/` 413MB → Supabase Storage (`scripts/upload_binas_to_storage.mjs` ready + `NEXT_PUBLIC_BINAS_BASE_URL`)
- [ ] ~40 unpaginated queries remaining (low priority)

---

## POST-LAUNCH (explicitly deferred)

- [ ] TTS audio — pre-gen MP3s (OpenAI TTS ~$0.015/chapter) → Supabase Storage → instant playback; `piper-tts-web` rejected (client-side WASM); R2 needs card → Supabase Storage free tier first
- [ ] Cookieless monitoring/analytics (button clicks, page views, timing — no cookies, no banner; `analytics_events` table exists)
- [ ] Paid plans UI + Stripe go-live (May 2027)
- [ ] Native iOS app via Capacitor (PWA rejected as unprofessional)
- [ ] Offline mode (native app will handle properly)
- [ ] Additional languages — EN day-1; NL/ES/FR/ZH/IT/PT/DE equal-status later via `public/locales/*.json`

## Verdict

**Engineering foundation: ~70% production-ready.** Plumbing (auth, DB, RLS,
progress, economy, billing hooks, game bridge) is solid pending dashboard
migrations + env vars. **Product: ~30%** — Study Runner proves the game pipeline;
8 games + content catalog + compliance features are the remaining bulk.

## Pending manual dashboard actions

1. SQL Editor: migrations **051–056** (or `FULL_SCHEMA_ALL.sql`)
2. Stripe: 4 Prices + `STRIPE_*` envs + webhook → `/api/billing/webhook` + Adaptive Pricing
3. `UPSTASH_REDIS_*`, `ARTISAN_WEBHOOK_SECRET`, `NEXT_PUBLIC_BINAS_BASE_URL` + run binas upload, `NEXT_PUBLIC_APP_URL`
4. `node scripts/upload_binas_to_storage.mjs` then remove `public/binas/` from repo
5. SMTP setup + OAuth callback verification
6. Real-device iOS Safari check

## Planning docs

- `docs/NEXT_PHASE_PLAN.md` — structured remaining-work plan + all Q&A decisions
- `docs/GAMES_SPEC.md` — 9-game mechanics/features spec + `GameBridge` contract
- `docs/UX_BLUEPRINT.md` · `docs/PRICING_AND_LAUNCH.md` · `docs/COMPETITOR_WINS.md`
- `docs/STUDY_SET_FSRS_SUPABASE.md` · `docs/LEGACY_TABLES.md` · `docs/DB_RECONCILIATION.md`


## Category A integration

- [x] Shared question bridge and Bullet-Time overlay in Study Runner (docs/GAME_BRIDGE.md)
- [x] Per-game score sync and Games navigation
- [ ] Apply migration 061 and verify Realtime with two accounts
- [ ] Eight additional game ports await the corresponding HTML prototypes.
