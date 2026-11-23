# Artisan Pipeline — Setup & Verification Guide

How the upload → local-processing → purge pipeline works, how to set it up from scratch, and how to prove it works.

---

## 1. How it works

```
USER                          SUPABASE                        YOUR LAPTOP
────                          ────────                        ───────────
uploads file at /artisan  ──►  artisan-inbox bucket      ──►   artisan-daemon
(PDF/JPEG/PNG/DOCX, ≤50MB)     + artisan_queue row             downloads file
                               (status: pending)               to workspace/inbox/
                                                              deletes from bucket
                                                              (status: downloaded)

You process the file locally, then:

npm run deliver result.json ──► creates study_set + flashcards
                               marks queue 'completed'
                               moves source file to archive/
```

**Key point:** files live in Supabase Storage only as a drop-box. The daemon pulls them down and deletes the cloud copy immediately after verifying the local file — Supabase storage stays at ~0 bytes.

---

## 2. One-time Supabase setup (REQUIRED — do this first)

The code is fixed, but two SQL migrations were never applied to your live database. You must run them manually:

1. Open **Supabase Dashboard → SQL Editor**
2. Run `supabase/migrations/013_create_artisan_inbox_bucket.sql`
   - Creates the storage RLS policies that let users upload to their own folder (`{user_id}/...`) and lets the service role do everything.
   - The bucket itself already exists (created via API), the `INSERT` line is safe (`ON CONFLICT DO NOTHING`).
   - Note: an earlier version failed with `must be owner of table objects` — that `ALTER TABLE storage.objects` line has been removed (RLS is already enabled on hosted Supabase). If you already ran the file and it errored partway, just re-run the whole file; `CREATE POLICY` will error only if a policy already exists — in that case run only the remaining statements.
3. Run `supabase/migrations/038_fix_artisan_queue_schema.sql`
   - Converts `artisan_queue.status` to TEXT with all 5 statuses (`pending`, `downloaded`, `processing`, `completed`, `failed`)
   - Adds `error_message`, `retry_count`, `card_count`, `claimed_at`, `claimed_by` columns
   - Re-adds `artisan_queue` to the `supabase_realtime` publication (required for live UI updates AND instant daemon pickup)

**How to confirm it worked:** in the SQL editor run

```sql
SELECT column_name FROM information_schema.columns
WHERE table_name = 'artisan_queue'
  AND column_name IN ('claimed_at', 'error_message');
```

You should get 2 rows. If you get 0, the migration didn't run.

---

## 3. Local setup (your laptop)

```bash
cd artisan-daemon
npm install        # installs runtime + dev deps (ts-node etc.)
```

Configure `artisan-daemon/.env` (already exists on this machine — verify it has):

```env
SUPABASE_URL=https://zbppznuwwcjdbdbkexyq.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
```

Optional settings (see `.env.example`):

```env
MAX_CONCURRENT_DOWNLOADS=10
POLLING_INTERVAL_MS=60000
ENABLE_NOTIFICATIONS=true
```

> ⚠️ `.env` contains the service role key = full database access. It's gitignored — never commit it, never paste it anywhere.

---

## 4. Running it

```bash
cd artisan-daemon
npm start          # main mode — leave this running
npm run dev        # same but auto-restarts on code changes
npm run status     # anytime: shows queue counts grouped by status
npm run deliver path/to/result.json   # after you process a file
```

**Daily workflow:**

1. `npm start` — daemon listens (Realtime for instant pickup + 60s polling safety net)
2. A user uploads at `https://<your-app>/artisan`
3. Within seconds you see `📥 Processing job: <file>` → `✓ Status updated to 'downloaded'`
4. File is at `artisan-daemon/workspace/inbox/{user_id}/{uuid}_{filename}`
5. You process it, write a result JSON (format below), run `npm run deliver result.json`
6. User sees their deck appear at `/study-sets/{id}`

**Result JSON format** (see README for full example):

```json
{
  "deck_title": "Chapter 3",
  "user_id": "uuid-from-queue-row",
  "queue_item_id": "uuid-of-queue-item",
  "cards": [{ "front": "question", "back": "answer" }]
}
```

`subject_id` is optional. `user_id` and `queue_item_id` come from the `artisan_queue` row (`npm run status` or the admin page `/admin/artisan`).

---

## 5. How to verify it works

### Quick automated test (recommended first)

```bash
cd artisan-daemon
node e2e-test.cjs
```

In a **second terminal**:

```bash
npm start
```

The script uploads a real test PDF → creates a queue row → watches until the daemon downloads it locally and purges it from storage → verifies file contents → cleans up all test data. Look for:

```
3. VERIFIED: local file content matches: true
4. Cleanup done
```

### Manual end-to-end test

1. Apply the two SQL migrations (§2)
2. `npm start` in `artisan-daemon/` — confirm you see `✓ Listening for new uploads...`
3. In the app, go to `/artisan`, upload any small PDF
4. Watch the daemon terminal — you should see the job claimed, downloaded, purged, status → `downloaded`
5. Check `artisan-daemon/workspace/inbox/{user_id}/` — file is there
6. Check Supabase Dashboard → Storage → `artisan-inbox` — folder is empty (purged)
7. Check the app's "Your uploads" list — status shows "Downloaded"
8. Process the file, `npm run deliver result.json` → status flips to "Completed" and the deck appears for the user

### Health checks

| Check | Command / place | Expected |
|---|---|---|
| Queue status | `npm run status` | table of jobs by status |
| Daemon alive | daemon terminal | `✓ Listening for new uploads...` |
| Schema OK | daemon startup | NO `⚠ artisan_queue schema check failed` warning |
| Realtime OK | daemon startup | `✔ Realtime connection established` |
| Storage purged | Supabase → Storage → artisan-inbox | only transient files, ~0 bytes |

---

## 6. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `⚠ artisan_queue schema check failed` at startup | Migration 038 not applied | Run §2 step 3, restart daemon |
| Upload fails immediately in the app | Not logged in, or storage policies missing | Log in; run §2 step 2 |
| Upload succeeds but daemon never picks it up | Realtime publication missing / daemon not running | Run §2 step 3; `npm start` |
| `Failed to claim job ... claimed_at` | Migration 038 not applied | Run §2 step 3 |
| Job stuck `pending` forever | Daemon offline, or job claimed <30 min ago by a crashed run | Start daemon; wait 30 min for stale claim |
| Job `failed` with error | See `error_message` in `npm run status` output or `/admin/artisan` | Fix cause, reset status to `pending` in DB to retry |
| File in Supabase but not local | Download failed 3× | Check daemon logs; storage object is retained (no data loss) |
| `deliver` fails validation | JSON missing fields or bad UUIDs | Check format in §4 / README |
| `deliver` fails on flashcards | Should not happen post-fix | Check daemon version is current (`npm run build` if using `node dist/`) |

**Failed jobs:** set `status='pending'`, `claimed_at=NULL`, `claimed_by=NULL` on the `artisan_queue` row (Supabase Table Editor) to retry. The storage object is only deleted after a verified local copy, so retrying is safe — unless the file was already downloaded, in which case check `workspace/inbox/` first.

---

## 7. Architecture notes (for reference)

- **Claiming:** before downloading, the daemon atomically marks the job (`claimed_at`/`claimed_by`) so Realtime + polling or multiple instances can't double-process. Claims expire after 30 min.
- **Purge safety:** order is download → verify size → delete from storage. The cloud copy is never deleted before a verified local copy exists.
- **Statuses:** `pending` → `downloaded` → (`processing` reserved) → `completed` / `failed`.
- **Local naming:** files save as `{uuid}_{original_name}` inside `workspace/inbox/{user_id}/` — unique even for repeat uploads of the same filename.
- **Deliver mapping:** JSON `front`/`back` → DB `question`/`answer`; slug auto-generated as `{title}-{queueId8}`.

## Files

- Daemon code: `artisan-daemon/src/` (`index.ts`, `listener.ts`, `downloader.ts`, `deliverer.ts`, `config.ts`)
- Upload UI: `app/artisan/page.tsx`
- Migrations: `supabase/migrations/013_*` (storage policies), `038_*` (queue schema)
- Full changelog of what was broken & fixed: `ARTISAN_PIPELINE_FIXES.md`
- Daemon README: `artisan-daemon/README.md`
