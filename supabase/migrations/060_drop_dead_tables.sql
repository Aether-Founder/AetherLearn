-- Migration 060: drop fully-dead legacy study tables.
--
-- STATUS: POST-BETA ONLY — run manually after beta data is verified.
-- See docs/LEGACY_TABLES.md for the full audit.
--
-- What this drops:
--   decks      — all rows migrated into study_sets (migration 045);
--                zero reads remain in app//lib.
--   cards      — all rows migrated into flashcards; zero reads remain.
--
-- What this intentionally does NOT drop:
--   spaced_repetition_items — still READ by app/today/page.tsx for the
--                dashboard due-count. Drop only after /today is rewired
--                to study_set_progress.
--   card_reviews — still WRITTEN by the offline PWA sync path
--                (lib/pwa/sync.ts, hooks/useOfflineStudy.ts). Deliberate
--                dual path; do not drop.
--
-- Rollback note: if a rollback is ever needed, decks/cards content is
-- preserved in study_sets/flashcards — no data is lost by this drop.

BEGIN;

DROP TABLE IF EXISTS public.cards;
DROP TABLE IF EXISTS public.decks;

COMMIT;
