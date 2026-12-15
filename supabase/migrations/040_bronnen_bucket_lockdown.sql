-- ============================================================================
-- Migration 040: Lock down 'bronnen' bucket writes
--
-- Migration 035 allowed ANY authenticated user to INSERT/UPDATE/DELETE any
-- object in the public 'bronnen' bucket. Because object paths are
-- '{subjectId}/{file}' (no per-user ownership segment), one user could
-- overwrite or delete files uploaded for any subject.
--
-- Fix: remove all user-level write policies. Reads stay public (bucket is
-- public by design — BronntenPanel serves files via getPublicUrl).
-- Writes now go exclusively through the service role, i.e. the admin API
-- route app/api/admin/bronnen/route.ts which is guarded by the admin
-- session cookie (same pattern as admin_settings in migration 037).
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated upload bronnen" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update bronnen" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete bronnen" ON storage.objects;

-- No replacement policies: authenticated/anon clients can SELECT (public
-- read policy from 035 remains) but cannot write. Service role bypasses
-- RLS and is used by the admin API route.
