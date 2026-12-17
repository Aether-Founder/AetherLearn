#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { ArtisanListener } from './listener';
import { deliverDeck, getStatus } from './deliverer';
import { listJobs, markProcessing, retryJobs } from './jobs';

const program = new Command();

program
  .name('artisan-daemon')
  .description('AetherLearn Artisan Daemon - Process uploaded files locally')
  .version('1.0.0');

program
  .command('start')
  .description('Start the daemon listener (downloads and purges files)')
  .action(async () => {
    console.log(chalk.bold.blue('\n🎨 AetherLearn Artisan Daemon\n'));
    
    const listener = new ArtisanListener();
    await listener.start();
  });

program
  .command('status')
  .description('Display current queue status')
  .action(async () => {
    await getStatus();
  });

program
  .command('deliver <file>')
  .description('Deliver a processed deck JSON file')
  .action(async (file: string) => {
    console.log(chalk.bold.blue('\n🎨 AetherLearn Artisan Daemon - Deliver Deck\n'));
    await deliverDeck(file);
  });

program
  .command('jobs [limit]')
  .description('List recent queue jobs and local inbox files awaiting processing')
  .action(async (limit?: string) => {
    await listJobs(limit ? parseInt(limit, 10) : 20);
  });

program
  .command('processing <ref>')
  .description('Mark a downloaded job as processing (job id, id prefix, or file name)')
  .action(async (ref: string) => {
    await markProcessing(ref);
  });

program
  .command('retry [ref]')
  .description('Requeue a failed job (or all with --all) back to pending')
  .option('--all', 'Retry every failed job')
  .action(async (ref: string | undefined, opts: { all?: boolean }) => {
    await retryJobs(ref, opts.all ?? false);
  });

program.parse();
