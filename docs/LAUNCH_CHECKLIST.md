# Launch Checklist — AetherLearn

Everything that must be done in dashboards / env before the free launch (~Feb 1 2027).
Code is ready; these are the manual activation steps, in recommended order.
Source of truth for scope: `docs/STATUS_BOARD.md` + `app/project-roadmap/page.tsx`.

Legend: **[DB]** = Supabase dashboard · **[ENV]** = hosting env vars (Vercel) · **[EXT]** = third-party dashboard

---

## 1. Database migrations — [DB] Supabase SQL Editor

Apply in order. All files live in `supabase/migrations/`.

| # | Migration | What it does | Verify after |
|---|-----------|--------------|--------------|
| 051 | `051_gamification.sql` | hearts/energy/coins/XP/streak columns + regen | `users` row has economy columns |
| 052 | `052_study_set_visibility_progress.sql` | public/private sets + FSRS progress rows | run checklist in `docs/STUDY_SET_FSRS_SUPABASE.md` |
| 053 | `053_leaderboard_economy_columns.sql` | leaderboard + economy columns | leaderboard API returns data |
| 054 | `054_usage_events.sql` | usage metering table (powers `/api/usage`) | row appears after an AI action |
| 055 | `055_user_plan_billing.sql` | plan/billing columns on users | plan fields readable |
| 056 | `056_artisan_queue_purged_status.sql` | Artisan queue purge status | upload → queue → purge flow |
| 057 | `057_chapter_content.sql` | `chapter_content` + book chapter tables | `scripts/upload_chapter_content.mjs` upserts |
| 058 | `058_privacy_and_reports.sql` | consent, content reports, takedowns | see §5 verification |
| 059 | `059_server_economy.sql` | server-side economy actions (Agent 1) | see §5 verification |

Post-beta (do NOT apply before launch): `060_drop_dead_tables.sql` (once written).

## 2. Environment variables — [ENV]

Required for launch:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY          # server-only, never expose
NEXT_PUBLIC_APP_URL                # https://your-domain — billing redirects + canonicals
NEXT_PUBLIC_BINAS_BASE_URL         # after binas upload (§3)
NEXT_PUBLIC_LAUNCH_UNLIMITED=true  # keep true until May 2027 paid launch
NEXT_PUBLIC_RIGHTS_CONTACT_EMAIL   # shown on /rights-contact
ADMIN_USER_ID                      # admin routes guard
```

Optional / feature-flagged:

```
UPSTASH_REDIS_REST_URL             # unset = in-memory rate limits (fine for beta, not prod scale)
UPSTASH_REDIS_REST_TOKEN
WEBHOOK_SECRET                     # generic webhook (Artisan uses ARTISAN_WEBHOOK_SECRET below)
ARTISAN_WEBHOOK_SECRET             # enables /api/artisan webhook purge endpoint
NEXT_PUBLIC_SENTRY_DSN / SENTRY_DSN / SENTRY_AUTH_TOKEN   # error monitoring (optional)
```

Stripe (needed only at paid launch, May 2027 — set now if you want webhook testing):

```
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET              # register endpoint → /api/billing/webhook
STRIPE_PRICE_PLUS_MONTHLY          # €4.99/mo
STRIPE_PRICE_PLUS_YEARLY           # €39.99/yr
STRIPE_PRICE_PRO_MONTHLY           # €9.99/mo
STRIPE_PRICE_PRO_YEARLY            # €79.99/yr
```

## 3. Third-party dashboards — [EXT]

- **Supabase Auth**: configure SMTP/custom email (dashboard → Authentication → SMTP) for production-grade auth emails. OAuth providers (Google/Apple): add prod callback URLs.
- **Upstash**: create Redis DB → copy REST URL + token into env (§2). Activates distributed rate limits.
- **Stripe** (May 2027): create 4 prices matching env names above, enable Adaptive Pricing + charm price points, register webhook → `https://<domain>/api/billing/webhook`, select events (checkout.session.completed, customer.subscription.*, invoice.*).
- **Vercel**: set all env vars, confirm `NEXT_PUBLIC_APP_URL`, redeploy.

## 4. Asset migration

- `public/binas/` (~413MB) → Supabase Storage bucket, run `scripts/upload_binas_to_storage.mjs`, set `NEXT_PUBLIC_BINAS_BASE_URL`, then delete the folder from the repo.

## 5. Post-migration verification (code done, needs live check)

- **058**: sign up → check consent recorded; request data export (`/api/account/export`) → JSON downloads; delete account (`/api/account/delete`) → user row + storage gone; submit a content report → appears in `/admin/reports`; takedown action works; `/rights-contact` mailto/form reaches you.
- **059**: play a game → economy changes persist server-side; heartbeat/streak mutations rejected when tampered; achievement grants fire on qualifying activity.
- **Cookies**: open DevTools → Application → Cookies on prod domain — expect **zero** non-essential cookies (auth is localStorage-based).

## 6. Device & smoke tests

- [ ] iOS Safari real-device pass (study set, games iframe, auth, FSRS sync)
- [ ] Rate limits behave under repeated API calls
- [ ] `/library`, `/games`, `/profile` (Progress tab), catalog search all load
- [ ] Guest flow: play Study Runner without account → lazy registration works

## 7. Explicitly NOT before launch (post-launch by design)

TTS audio · cookieless analytics · paid plans UI flip · native iOS (Capacitor) · offline mode · additional languages · Category B/B2 multiplayer · `060_drop_dead_tables.sql` · dead-table consolidation.
