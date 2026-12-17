import { createClient, SupabaseClient } from '@supabase/supabase-js';
import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import config from './config';

function client(): SupabaseClient {
  return createClient(config.supabase.url, config.supabase.serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

interface JobRow {
  id: string;
  file_name: string;
  status: string;
  error_message: string | null;
  retry_count: number;
  card_count: number;
  result_deck_id: string | null;
  created_at: string;
  updated_at: string;
}

/** Fetch recent jobs and match a ref (exact id, file name, or id prefix) in JS. */
async function findJob(supabase: SupabaseClient, ref: string): Promise<JobRow | null> {
  const { data, error } = await supabase
    .from('artisan_queue')
    .select('id, file_name, status, error_message, retry_count, card_count, result_deck_id, created_at, updated_at')
    .order('created_at', { ascending: false })
    .limit(500);

  if (error) {
    console.error(chalk.red('Lookup failed:'), error.message);
    process.exit(1);
  }

  const jobs = (data ?? []) as JobRow[];
  const exact = jobs.find((j) => j.id === ref || j.file_name === ref);
  if (exact) return exact;

  const prefix = jobs.filter((j) => j.id.startsWith(ref));
  if (prefix.length === 1) return prefix[0];
  if (prefix.length > 1) {
    console.error(chalk.red(`Ambiguous ref '${ref}' matches ${prefix.length} jobs:`));
    prefix.forEach((j) => console.log(`  ${j.id}  ${j.file_name}  [${j.status}]`));
    process.exit(1);
  }
  return null;
}

/**
 * List recent queue jobs plus the local inbox files that are downloaded
 * and waiting for the owner to process them.
 */
export async function listJobs(limit = 20): Promise<void> {
  const supabase = client();

  console.log(chalk.blue('\n📊 Artisan Queue\n'));

  const { data: jobs, error } = await supabase
    .from('artisan_queue')
    .select('id, user_id, file_name, status, error_message, retry_count, card_count, result_deck_id, created_at, updated_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error(chalk.red('Failed to fetch queue:'), error.message);
    process.exit(1);
  }

  if (!jobs || jobs.length === 0) {
    console.log(chalk.gray('Queue is empty'));
  } else {
    for (const job of jobs) {
      const statusColor =
        job.status === 'completed' ? chalk.green :
        job.status === 'failed' ? chalk.red :
        job.status === 'processing' ? chalk.cyan :
        job.status === 'downloaded' ? chalk.blue : chalk.yellow;

      console.log(
        `${statusColor(job.status.padEnd(11))} ${job.file_name}` +
        chalk.gray(`  (${job.id.slice(0, 8)} • retries: ${job.retry_count})`)
      );
      if (job.error_message) {
        console.log(chalk.red(`             └ ${job.error_message}`));
      }
    }
  }

  // Local inbox: files the daemon downloaded, awaiting manual processing
  console.log(chalk.blue('\n📥 Local inbox (awaiting processing)\n'));
  try {
    const userDirs = await fs.readdir(config.workspace.inbox);
    let found = 0;
    for (const userId of userDirs) {
      const dir = path.join(config.workspace.inbox, userId);
      const stat = await fs.stat(dir).catch(() => null);
      if (!stat?.isDirectory()) continue;
      const files = await fs.readdir(dir);
      for (const f of files) {
        const fp = path.join(dir, f);
        const fst = await fs.stat(fp).catch(() => null);
        if (!fst?.isFile()) continue;
        found++;
        const mb = (fst.size / 1024 / 1024).toFixed(2);
        console.log(`  ${chalk.blue(f)} ${chalk.gray(`${mb} MB — ${fp}`)}`);
      }
    }
    if (found === 0) console.log(chalk.gray('  (empty)'));
  } catch {
    console.log(chalk.gray('  (inbox directory not found)'));
  }

  console.log();
}

/**
 * Mark a downloaded job as 'processing' — the owner has started working on
 * the local file. Accepts a queue job id (prefix ok) or a file name.
 */
export async function markProcessing(ref: string): Promise<void> {
  const supabase = client();
  const match = await findJob(supabase, ref);

  if (!match) {
    console.error(chalk.red(`No queue job found for '${ref}'`));
    process.exit(1);
  }

  if (match.status !== 'downloaded') {
    console.error(chalk.red(`Job ${match.id} is '${match.status}', expected 'downloaded'`));
    process.exit(1);
  }

  const { error: updErr } = await supabase
    .from('artisan_queue')
    .update({ status: 'processing' })
    .eq('id', match.id);

  if (updErr) {
    console.error(chalk.red('Update failed:'), updErr.message);
    process.exit(1);
  }

  console.log(chalk.green(`✓ ${match.file_name} → processing`));
  console.log(chalk.gray('  Deliver the result with: npm run deliver <deck.json>'));
}

/**
 * Requeue failed job(s) back to 'pending' so the daemon downloads them
 * again. Pass a job id/file or --all for every failed job.
 * Note: if the file was already purged from storage, the retry will fail
 * at download with a clear error message.
 */
export async function retryJobs(ref?: string, all = false): Promise<void> {
  const supabase = client();

  const { data, error } = await supabase
    .from('artisan_queue')
    .select('id, file_name, status, retry_count')
    .eq('status', 'failed')
    .order('created_at', { ascending: false })
    .limit(500);

  if (error) {
    console.error(chalk.red('Lookup failed:'), error.message);
    process.exit(1);
  }

  let targets = (data ?? []) as JobRow[];
  if (!all) {
    if (!ref) {
      console.error(chalk.red('Usage: retry <job-id-or-file> | retry --all'));
      process.exit(1);
    }
    const exact = targets.filter((j) => j.id === ref || j.file_name === ref);
    const prefix = targets.filter((j) => j.id.startsWith(ref));
    targets = exact.length > 0 ? exact : prefix;
    if (targets.length > 1 && exact.length === 0) {
      console.error(chalk.red(`Ambiguous ref '${ref}' matches ${targets.length} jobs:`));
      targets.forEach((j) => console.log(`  ${j.id}  ${j.file_name}`));
      process.exit(1);
    }
  }

  if (targets.length === 0) {
    console.log(chalk.gray(all ? 'No failed jobs to retry' : `No failed job found for '${ref}'`));
    return;
  }

  for (const job of targets) {
    const { error: updErr } = await supabase
      .from('artisan_queue')
      .update({
        status: 'pending',
        error_message: null,
        retry_count: (job.retry_count ?? 0) + 1,
        claimed_at: null,
        claimed_by: null,
        result_deck_id: null,
        card_count: 0,
      })
      .eq('id', job.id);

    if (updErr) {
      console.error(chalk.red(`  ✗ ${job.file_name}: ${updErr.message}`));
    } else {
      console.log(chalk.green(`  ✓ ${job.file_name} → pending (retry #${(job.retry_count ?? 0) + 1})`));
    }
  }

  console.log(chalk.gray('\nDaemon will pick these up on the next poll/realtime event.'));
}
