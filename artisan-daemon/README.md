# Artisan Daemon

Local Node.js CLI application for processing AetherLearn Artisan uploads.

## Overview

The Artisan Daemon runs on the founder's local machine and:

1. **Listens** for new file uploads via Supabase Realtime (with polling as a safety net)
2. **Claims** each queue job atomically so it can never be processed twice
3. **Downloads** files from Supabase Storage to the local workspace
4. **Verifies** the download (size check) and then **purges** the file from Supabase Storage (keeps cloud storage at ~0 bytes)
5. **Delivers** processed decks back to users via `npm run deliver`

## Setup

### Prerequisites

- Node.js 18+
- Supabase project with:
  - `artisan_queue` table (see `supabase/migrations/038_fix_artisan_queue_schema.sql`)
  - `artisan-inbox` storage bucket
  - Service role key

### Installation

```bash
cd artisan-daemon
npm install
```

### Configuration

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required environment variables:

- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key (keep secret!)

Optional:

- `WORKSPACE_INBOX` / `WORKSPACE_OUTBOX` / `WORKSPACE_ARCHIVE`: override workspace dirs
- `MAX_CONCURRENT_DOWNLOADS` (default 10)
- `POLLING_INTERVAL_MS` (default 60000)
- `ENABLE_NOTIFICATIONS` (default false)

## Usage

### Start the Daemon (Listener Mode)

```bash
npm start          # ts-node, good for everyday use
npm run dev        # auto-restart on file changes
node dist/index.js start   # after `npm run build`
```

Leave it running while you want uploads to be pulled down automatically.

### Check Queue Status

```bash
npm run status
# or: node dist/index.js jobs [limit]
```

`jobs` lists the most recent queue rows (status, retries, errors) **and**
the files sitting in `workspace/inbox/` waiting for you to process them.

### Mark a job as processing

When you start working on a downloaded file, tell the queue so the user
sees "processing" instead of "downloaded":

```bash
node dist/index.js processing <job-id | id-prefix | file-name>
```

### Retry a failed job

Failed jobs keep their `error_message`. Requeue one, or all of them:

```bash
node dist/index.js retry <job-id | file-name>
node dist/index.js retry --all
```

The job goes back to `pending` with `retry_count + 1` and the daemon
picks it up on the next poll/realtime event. Note: if the cloud file was
already purged before the failure, the retry fails at download — the
error message will say the object is missing.

Displays a formatted table of all queue items grouped by status.

### Deliver a Processed Deck

After manually processing a downloaded file, create a JSON file with the deck data:

```json
{
  "deck_title": "Geschiedenis Hoofdstuk 3",
  "subject_id": "uuid-of-subject (optional)",
  "user_id": "uuid-of-user",
  "queue_item_id": "uuid-of-queue-item",
  "cards": [
    {
      "front": "Wat gebeurde er in 1945?",
      "back": "Einde van de Tweede Wereldoorlog"
    }
  ]
}
```

Then deliver it:

```bash
npm run deliver path/to/result.json
```

This will:

- Validate the JSON structure (Zod)
- Create the study set in Supabase (generates a unique slug)
- Insert all flashcards (`question`/`answer`/`number`/`order_index`)
- Update the queue status to `completed` with `result_deck_id` and `card_count`
- Move the local source file from `inbox/` to `archive/{user_id}/`
- Send a notification

## Workspace Structure

```
workspace/
├── inbox/{user_id}/     # Downloaded files land here, named "{uuid}_{original_name}"
├── outbox/              # Reserved for future automation
└── archive/{user_id}/   # Source files moved here after delivery
```

## How job claiming works

Both the Realtime listener and the polling loop can see the same `pending` row.
Before downloading, the daemon runs an atomic UPDATE on `artisan_queue`:

```sql
UPDATE artisan_queue
SET claimed_at = now(), claimed_by = '<host>#<pid>'
WHERE id = <job> AND status = 'pending'
  AND (claimed_at IS NULL OR claimed_at < now() - interval '30 minutes')
RETURNING id;
```

Only the caller that gets a row back proceeds — so Realtime + polling, or two daemon instances, can never double-download the same file. If the daemon crashes mid-job, the claim goes stale after 30 minutes and the job becomes claimable again.

## Features

### Realtime Listener
- WebSocket connection via Supabase Realtime on `artisan_queue` INSERTs (`status=pending`)
- Polling runs continuously as a safety net (every `POLLING_INTERVAL_MS`)

### Download & Purge
- Downloads files to `workspace/inbox/{user_id}/{uuid}_{file_name}`
- Verifies byte size against `file_size_bytes` before touching the cloud copy
- Deletes from Supabase Storage with up to 5 purge attempts (5s/10s/15s/20s backoff)
- Download retries 3 times with exponential backoff (2s/4s/8s)
- The cloud object is only deleted **after** a verified local copy exists — no data loss

### Rate Limiting
- Maximum `MAX_CONCURRENT_DOWNLOADS` concurrent downloads (default 10)

### Notifications
- OS-level notifications for new downloads and completed deliveries
- Configurable via `ENABLE_NOTIFICATIONS` env var

## Error Handling

- Failed downloads: retried 3 times with exponential backoff, then queue row → `failed` with `error_message`
- Failed purges: retried 5 times; if still failing the job is marked `failed` (cloud copy retained — nothing is lost)
- Size mismatch: treated as a failed download; cloud copy is NOT deleted
- Failed deliveries: error logged, queue status left unchanged for retry
- Validation errors: clear Zod schema messages

## Development

```bash
# Run in development mode with auto-restart
npm run dev

# Build for production
npm run build

# Run built version
node dist/index.js start
```

## Security Notes

⚠️ **Never commit `.env` file!**

The service role key has full access to your Supabase project. Keep it secure:
- `.env` is gitignored
- Use environment-specific configs
- Rotate keys periodically

## Troubleshooting

### Realtime not connecting
- Check that Realtime is enabled in your Supabase project
- Verify `artisan_queue` is in the `supabase_realtime` publication (migration 038 does this)
- Polling keeps working regardless — check the console for `Polling query error`

### Uploads never reach the daemon
- The web upload (`app/artisan/page.tsx`) posts to `artisan-inbox` with the user's session token — make sure the user is logged in and `NEXT_PUBLIC_SUPABASE_ANON_KEY` is set
- The queue row is only inserted **after** the storage upload succeeds

### Downloads failing
- Verify storage bucket `artisan-inbox` exists
- Check service role key has storage permissions
- Ensure workspace directories are writable

### Notifications not showing
- Set `ENABLE_NOTIFICATIONS=true` in `.env`
- On Windows, `node-notifier` uses toast notifications; on Linux a notification daemon is required
