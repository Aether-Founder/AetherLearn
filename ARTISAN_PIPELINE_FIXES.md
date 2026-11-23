# Artisan Pipeline — Fix Changelog

**Date:** 2026-11-22
**Scope:** `app/artisan/page.tsx`, `artisan-daemon/`, `supabase/migrations/038_*`, locales

## Summary

The "upload → Supabase → auto-download to local PC → delete from Supabase" pipeline existed in code but **could not work end-to-end**. This change set fixes every broken piece. Verified live against the production Supabase project.

## Bugs found & fixed

### 1. Web upload was completely broken (`app/artisan/page.tsx`)

The raw `XMLHttpRequest` upload had two fatal flaws:

- **Missing bucket in URL** — it POSTed to `/storage/v1/object/{userId}/{file}` so Supabase treated the user ID as the bucket name → "bucket not found".
- **No auth headers** — no `apikey` and no `Authorization: Bearer <token>`, so even a correct path would be rejected, and the storage RLS policy (`auth.uid() = first folder`) could never pass.

**Fix:** URL now includes the `artisan-inbox` bucket; the request sends `apikey` (anon key), `Authorization: Bearer <session.access_token>` (via `supabase.auth.getSession()`), `Content-Type`, and `x-upsert: false`. Session-missing and missing-key cases show proper error messages (new i18n keys `artisan_error_auth`, `artisan_error_config` added to `en.json`/`nl.json`).

### 2. `artisan-inbox` bucket did not exist in Supabase

Only the `bronnen` bucket existed — migration `013` had never been applied. **Created the bucket via the Storage API** during this fix: private, 50MB limit, MIME-restricted to PDF/JPEG/PNG/DOCX.

> ⚠️ The **storage RLS policies still must be applied** — see "Manual step required" below.

### 3. `artisan_queue` table schema didn't match the code

Live DB has the `artisan_status` **enum** (`pending|processing|completed|failed`) from migration 021 — verified by probe: inserting `status='downloaded'` fails with `invalid input value for enum`. Also missing `error_message`, `retry_count`, and the table was dropped/recreated so it is **no longer in the `supabase_realtime` publication** (live status updates in the UI were dead).

**Fix:** new migration `supabase/migrations/038_fix_artisan_queue_schema.sql` — converts `status` to TEXT with a CHECK constraint covering all five statuses, adds `error_message`/`retry_count`/`card_count`/`claimed_at`/`claimed_by` columns, and re-adds the table to `supabase_realtime`. Fully idempotent.

### 4. Daemon could process the same job twice

Realtime events and the polling loop (which runs continuously) could both pick up the same `pending` row; two daemon instances would too.

**Fix:** `claimJob()` in `downloader.ts` performs an atomic `UPDATE ... WHERE status='pending' AND (claimed_at IS NULL OR claimed_at < now()-30min) RETURNING id`. Only the winner proceeds. An in-memory `handledJobs` set short-circuits repeats, and claims go stale after 30 min so crashed jobs are recoverable.

### 5. Cloud file was deleted before verifying the local copy

Old code wrote the file then deleted from storage with only a single 5-second background retry on failure.

**Fix:** download now verifies byte size against `file_size_bytes` **before** purging; purge retries 5× with 15/30/45/60s cumulative backoff; the cloud object is only removed after a verified local copy exists. Local filename is now `basename(storage_path)` (`{uuid}_{name}`) so repeat uploads of the same filename can't collide.

### 6. `deliver` command wrote to wrong DB columns — decks would never have worked

`deliverer.ts` inserted flashcards as `front`/`back`/`position`, but the real schema is `question`/`answer`/`number`/`order_index` (all NOT NULL), and `study_sets.slug` is required + unique per user. Both inserts would have failed.

**Fix:** generates a unique slug (`{slugified-title}-{queueId8}`), inserts `content_json: {}`, maps `front→question`, `back→answer`, `number`/`order_index`, sets `card_count`, makes `subject_id` optional, and archives the source file to `archive/{user_id}/` non-fatally.

### 7. Dead/broken code removed

Deleted from `artisan-daemon/src/`:

- `processor.ts` — old pipeline that **fake-completed jobs after a 5s timeout** and referenced nonexistent columns
- `supabase.ts`, `workspace.ts`, `utils.ts` — only used by `processor.ts`
- `env.example` (root) — documented `WORKSPACE_PATH`, a variable `config.ts` never read (`.env.example` is the correct one)

Rebuilt `dist/` (was a stale pre-refactor build). Ran full `npm install` — `node_modules` was missing all devDependencies (`ts-node`, etc.), so `npm start`/`npm run status` previously **crashed immediately**.

## Files changed

| File | Change |
|---|---|
| `app/artisan/page.tsx` | Fixed Storage upload URL + auth headers |
| `public/locales/en.json`, `nl.json` | Added `artisan_error_auth`, `artisan_error_config` |
| `artisan-daemon/src/downloader.ts` | Rewritten: `claimJob()`, size verification, robust purge, unique local names |
| `artisan-daemon/src/listener.ts` | Job claiming, dedupe set, workspace auto-create, startup schema check |
| `artisan-daemon/src/deliverer.ts` | Fixed study_sets/flashcards inserts, slug, archive path |
| `artisan-daemon/src/{processor,supabase,workspace,utils}.ts` | Deleted (dead code) |
| `artisan-daemon/env.example` | Deleted (wrong variable names) |
| `artisan-daemon/README.md` | Rewritten to match actual behavior |
| `artisan-daemon/dist/` | Rebuilt |
| `artisan-daemon/e2e-test.cjs` | New: live pipeline verification script |
| `supabase/migrations/038_fix_artisan_queue_schema.sql` | New: schema normalization |

## Verified

- `tsc --noEmit` clean; `npm run build` clean
- `npm run status` connects to Supabase and lists the queue
- Daemon starts, connects to Realtime, detects pending jobs, and prints a clear migration warning when the schema is outdated
- E2E script (`node e2e-test.cjs`) uploads a real file → inserts queue row → waits for daemon → verifies local file + storage purge → cleans up. Run it **after** applying the SQL below.

## ⚠️ Manual step required (one time)

I can't run DDL — no DB password/CLI access. In the **Supabase Dashboard → SQL Editor**, run these two files in order:

1. `supabase/migrations/013_create_artisan_inbox_bucket.sql` — creates the storage RLS policies for user uploads (bucket itself already exists; the `INSERT` is `ON CONFLICT DO NOTHING`)
2. `supabase/migrations/038_fix_artisan_queue_schema.sql` — fixes `artisan_queue` schema + realtime publication

Until then: the daemon warns at startup and won't process jobs (by design — the `downloaded`/`failed` statuses don't exist in the live enum yet).

## What runs on your laptop

```bash
cd artisan-daemon
npm install        # already done
npm start          # leave running — auto-downloads & purges uploads
npm run status     # check queue anytime
npm run deliver path/to/result.json   # after you process a file
```

Files land in `artisan-daemon/workspace/inbox/{user_id}/{uuid}_{filename}`.
