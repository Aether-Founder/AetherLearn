#!/usr/bin/env node
/**
 * Upload public/binas/* (manifest.json + part-*.pdf chunks, ~413MB) to a
 * Supabase Storage bucket so the reader can be served from CDN instead of
 * the repo / Vercel static limit.
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   BINAS_BUCKET=binas node scripts/upload_binas_to_storage.mjs [--dry-run]
 *
 * Afterwards set NEXT_PUBLIC_BINAS_BASE_URL to the bucket's public base URL
 * e.g. https://<project>.supabase.co/storage/v1/object/public/binas
 */
import { createClient } from '@supabase/supabase-js';
import { readdirSync, statSync, createReadStream } from 'fs';
import { join } from 'path';

const DIR = new URL('../public/binas', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const BUCKET = process.env.BINAS_BUCKET || 'binas';
const DRY = process.argv.includes('--dry-run');

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

// Ensure bucket exists (public read).
const { data: buckets } = await supabase.storage.listBuckets();
if (!buckets?.some((b) => b.name === BUCKET)) {
  const { error } = await supabase.storage.createBucket(BUCKET, { public: true });
  if (error) { console.error('createBucket failed:', error.message); process.exit(1); }
  console.log(`created bucket ${BUCKET}`);
}

const files = readdirSync(DIR).filter((f) => f === 'manifest.json' || f.endsWith('.pdf'));
console.log(`${files.length} files, ${(files.reduce((s, f) => s + statSync(join(DIR, f)).size, 0) / 1e6).toFixed(0)} MB total${DRY ? ' (dry run)' : ''}`);

for (const file of files) {
  const path = join(DIR, file);
  const size = statSync(path).size;
  if (DRY) { console.log(`would upload ${file} (${(size / 1e6).toFixed(1)} MB)`); continue; }
  const { error } = await supabase.storage.from(BUCKET).upload(file, createReadStream(path), {
    contentType: file.endsWith('.pdf') ? 'application/pdf' : 'application/json',
    upsert: true,
  });
  if (error) { console.error(`FAIL ${file}:`, error.message); process.exitCode = 1; }
  else console.log(`ok ${file}`);
}

console.log(`\nDone. Set NEXT_PUBLIC_BINAS_BASE_URL=https://${new URL(url).host}/storage/v1/object/public/${BUCKET}`);
