# Roadmap Phase 04 — Quality, access & launch

Status: ✅ VERIFIED (2026-12-18) — branch `main`, tag `checkpoint/roadmap-phase-04`

## End-to-end checks

- **Routes:** all 16 smoke-tested routes return 200 — `/`, `/landing`,
  `/dashboard`, `/exam`, `/agenda`, `/planner`, `/study-sets`,
  `/study-sets/explore`, `/books`, `/today`, `/statistics`, `/settings`,
  `/artisan`, `/login`, `/register`, `/api/health`.
- **Typecheck:** `tsc --noEmit` clean. **Lint:** 0 errors (6 pre-existing
  warnings).
- **Sign-in:** `/login`, `/register`, `/reset-password` exist; middleware
  redirects authed users away from auth pages and lets guests view all
  pages (banner pattern).
- **Study:** `/study-sets/[id]` flashcard viewer + `/study/[deck_id]/[mode]`
  study modes intact.
- **Upload (Artisan):** `/artisan` uploads to `artisan-inbox` bucket with
  the user session, inserts `artisan_queue` row; daemon picks it up.
  Requires the `artisan-inbox` bucket (manual dashboard step).
- **Recovery:** daemon `retry`/`processing`/`jobs` commands (Phase 03);
  stale claims auto-release after 30 min; failed jobs keep
  `error_message`.

## Permissions / data handling

- **Anon-access audit (PostgREST, no auth):** probed all 36 exposed
  tables — every user-data table returns 0 rows for anonymous callers
  (RLS `auth.uid() = user_id` filters everything). No leaks detected.
  Public tables (`books`, `subjects`, `study_sets`, `flashcards`,
  `groups`) are empty or RLS-filtered to `is_public`.
- Error reporting: `/api/errors` → `error_logs` table (exists, service
  role required — silently no-ops without it, by design).

## Production monitoring

- `error_entries` (per-user cloud sync) + `error_logs` (client error
  reports) tables exist and are writable.
- Realtime publication on `artisan_queue` re-added by migration 038.

## Known gaps / manual steps before real launch

| Item | Owner action |
|---|---|
| Migrations `046` + `047` | Run in Supabase SQL Editor |
| Storage buckets | Create `avatars` (public), `artisan-inbox` (private), `bronnen` (public) in Dashboard → Storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Add to production env — admin APIs + `/api/errors` 503/no-op without it |
| Launch books | Shoe Dog + Steve Jobs bio are placeholders (`docs/ROADMAP_PHASE_03.md`) |
| Mobile layout | Not device-tested — needs a real-device pass |
| Cohort pilot | Owner-run; in-app analytics exist (`subject_analytics`, `study_sessions`) |

## Billing decision

**No billing in first release** — owner confirmed completely free for
now. `is_official` flag (migration 046) is in place for when monetization
is revisited.
