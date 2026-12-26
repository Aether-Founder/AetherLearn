# Legacy table audit — decks / cards / spaced_repetition_items / card_reviews

Status after the study-set unification (migration 045) and FSRS consolidation:

| Table | Status | Notes |
|---|---|---|
| `decks` | **Dead — do not write** | Migration 045 copied all rows into `study_sets` preserving IDs. Zero `.from('decks')` reads remain in `app/`/`lib/`. Table intentionally kept (not dropped) for rollback safety. Safe to `DROP TABLE` in a future cleanup migration once beta data is verified. |
| `cards` | **Dead — do not write** | Same as `decks`; content lives in `flashcards` now. |
| `spaced_repetition_items` | **Read-only legacy** | Read by `app/today/page.tsx` for the dashboard due-count. Nothing inserts into it anymore — new reviews go to `study_set_progress.progress` JSONB (per user+set, incl. `fsrsCard` snapshots). Candidate for removal once `/today` is rewired to `study_set_progress`. |
| `card_reviews` | **Offline-sync only** | Written by `lib/pwa/sync.ts` and `hooks/useOfflineStudy.ts` for the offline PWA path. Online reviews do NOT write here — they persist via `study_set_progress`. This is a deliberate dual path, not silent dual-write: offline queue drains into Supabase on reconnect. |

## Rules going forward

- Canonical study-set storage: `study_sets` + `flashcards` (RLS: owner write, owner+public read — migration 052).
- Canonical per-user FSRS progress: `study_set_progress` (`UNIQUE(study_set_id, user_id)`, `progress` JSONB holds the full progressMap incl. `fsrsCard`).
- Canonical FSRS engine: `lib/learning-platform/fsrs-adapter.ts` (ts-fsrs). `lib/fsrs.ts` now delegates to it for the legacy `/study/[deck_id]` route.
- Do NOT add new writes to `decks`, `cards`, or `spaced_repetition_items`.
