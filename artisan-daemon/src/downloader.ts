import { SupabaseClient } from '@supabase/supabase-js';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import config from './config';
import chalk from 'chalk';

interface QueueJob {
  id: string;
  user_id: string;
  file_name: string;
  storage_path: string;
  file_size_bytes: number;
  status: string;
  retry_count: number;
}

const PURGE_MAX_ATTEMPTS = 5;
const CLAIM_STALE_MINUTES = 30;

/**
 * Atomically claim a pending job so it can't be processed twice
 * (Realtime event + polling loop, or multiple daemon instances).
 * Returns true if this instance now owns the job.
 */
export async function claimJob(supabase: SupabaseClient, job: QueueJob): Promise<boolean> {
  const staleBefore = new Date(Date.now() - CLAIM_STALE_MINUTES * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('artisan_queue')
    .update({
      claimed_at: new Date().toISOString(),
      claimed_by: `${os.hostname()}#${process.pid}`,
    })
    .eq('id', job.id)
    .eq('status', 'pending')
    .or(`claimed_at.is.null,claimed_at.lt.${staleBefore}`)
    .select('id');

  if (error) {
    console.error(chalk.red(`   ⚠ Failed to claim job ${job.id}: ${error.message}`));
    if (error.message.includes('claimed_at') || error.message.includes('schema cache')) {
      console.error(
        chalk.red('   → artisan_queue schema is outdated. Apply supabase/migrations/038_fix_artisan_queue_schema.sql in the Supabase SQL editor.')
      );
    }
    return false;
  }

  return Array.isArray(data) && data.length > 0;
}

/**
 * Remove the object from Supabase Storage, retrying with backoff.
 * Throws if all attempts fail — the queue row is marked failed so the
 * leftover object can be cleaned up manually or on the next claim.
 */
async function purgeFromStorage(supabase: SupabaseClient, storagePath: string): Promise<void> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= PURGE_MAX_ATTEMPTS; attempt++) {
    const { error } = await supabase.storage
      .from(config.storage.bucketName)
      .remove([storagePath]);

    if (!error) {
      if (attempt > 1) {
        console.log(chalk.gray(`   ✓ Storage purge succeeded on attempt ${attempt}`));
      }
      return;
    }

    lastError = new Error(error.message);
    console.error(chalk.yellow(`   ⚠ Purge attempt ${attempt}/${PURGE_MAX_ATTEMPTS} failed: ${error.message}`));

    if (attempt < PURGE_MAX_ATTEMPTS) {
      await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
    }
  }

  throw lastError ?? new Error('Storage purge failed');
}

export async function downloadAndPurge(supabase: SupabaseClient, job: QueueJob): Promise<string> {
  const maxRetries = 3;
  let lastError: Error | null = null;

  // storage_path is "{user_id}/{uuid}_{file_name}" — its basename is unique,
  // unlike file_name which can collide for repeat uploads.
  const localFileName = path.basename(job.storage_path);
  const localPath = path.join(config.workspace.inbox, job.user_id, localFileName);

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // Create user directory if it doesn't exist
      const userDir = path.join(config.workspace.inbox, job.user_id);
      await fs.mkdir(userDir, { recursive: true });

      // Download file from Supabase Storage
      const { data, error } = await supabase.storage
        .from(config.storage.bucketName)
        .download(job.storage_path);

      if (error) throw error;
      if (!data) throw new Error('No data received from storage');

      // Write to local filesystem
      const buffer = Buffer.from(await data.arrayBuffer());
      if (buffer.length === 0) throw new Error('Downloaded file is empty');
      await fs.writeFile(localPath, buffer);

      console.log(chalk.gray(`   ✓ Saved to: ${localPath}`));

      // Verify integrity before destroying the cloud copy
      if (job.file_size_bytes > 0 && buffer.length !== job.file_size_bytes) {
        throw new Error(
          `Size mismatch: downloaded ${buffer.length} bytes, expected ${job.file_size_bytes}`
        );
      }

      // Delete from Supabase Storage only after a verified local copy exists
      await purgeFromStorage(supabase, job.storage_path);
      console.log(chalk.gray(`   ✓ Deleted from storage: ${job.storage_path}`));

      return localPath; // Success

    } catch (error: any) {
      lastError = error;
      console.error(chalk.yellow(`   ⚠ Attempt ${attempt}/${maxRetries} failed: ${error.message}`));

      if (attempt < maxRetries) {
        const backoffDelay = Math.pow(2, attempt) * 1000; // 2s, 4s, 8s
        console.log(chalk.gray(`   Waiting ${backoffDelay / 1000}s before retry...`));
        await new Promise(resolve => setTimeout(resolve, backoffDelay));
      }
    }
  }

  // All retries failed
  throw lastError || new Error('Download failed after all retries');
}
