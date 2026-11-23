import { createClient } from '@supabase/supabase-js';
import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { z } from 'zod';
import config from './config';

// Zod schema for validation
const DeckSchema = z.object({
  deck_title: z.string().min(1),
  subject_id: z.string().uuid().optional(),
  user_id: z.string().uuid(),
  queue_item_id: z.string().uuid(),
  cards: z.array(
    z.object({
      front: z.string().min(1),
      back: z.string().min(1),
    })
  ).min(1),
});

type DeckData = z.infer<typeof DeckSchema>;

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export async function deliverDeck(filePath: string): Promise<void> {
  const spinner = ora('Delivering deck...').start();

  try {
    // Read and parse JSON file
    const absolutePath = path.resolve(filePath);
    const fileContent = await fs.readFile(absolutePath, 'utf-8');
    const rawData = JSON.parse(fileContent);

    // Validate with Zod
    const validation = DeckSchema.safeParse(rawData);
    if (!validation.success) {
      throw new Error(`Validation failed: ${validation.error.message}`);
    }

    const deckData: DeckData = validation.data;

    // Create Supabase client with service role
    const supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Insert into study_sets (slug is required and unique per user)
    spinner.text = 'Creating study set...';
    const slug = `${slugify(deckData.deck_title) || 'artisan-deck'}-${deckData.queue_item_id.slice(0, 8)}`;

    const studySetInsert: Record<string, unknown> = {
      user_id: deckData.user_id,
      title: deckData.deck_title,
      description: `Gemaakt via Artisan Werkplaats`,
      slug,
      content_json: {},
      is_public: false,
    };
    if (deckData.subject_id) {
      studySetInsert.subject_id = deckData.subject_id;
    }

    const { data: studySet, error: studySetError } = await supabase
      .from('study_sets')
      .insert(studySetInsert as any)
      .select()
      .single();

    if (studySetError) throw studySetError;
    if (!studySet) throw new Error('Failed to create study set');

    spinner.text = 'Creating flashcards...';

    // Bulk insert flashcards using the real schema:
    // question / answer / number / order_index (see app/decks/page.tsx)
    const flashcards = deckData.cards.map((card, index) => ({
      study_set_id: studySet.id,
      question: card.front,
      answer: card.back,
      number: String(index + 1),
      order_index: index,
      metadata: {},
    }));

    const { error: flashcardsError } = await supabase
      .from('flashcards')
      .insert(flashcards);

    if (flashcardsError) throw flashcardsError;

    spinner.text = 'Updating queue status...';

    // Update artisan_queue
    const { error: queueError } = await supabase
      .from('artisan_queue')
      .update({
        status: 'completed',
        result_deck_id: studySet.id,
        card_count: deckData.cards.length,
      })
      .eq('id', deckData.queue_item_id);

    if (queueError) throw queueError;

    // Move the local source file to archive (non-fatal if missing)
    try {
      const { data: originalJob } = await supabase
        .from('artisan_queue')
        .select('user_id, file_name, storage_path')
        .eq('id', deckData.queue_item_id)
        .single();

      if (originalJob?.storage_path) {
        // Daemon saves files as inbox/{user_id}/{basename(storage_path)}
        const localFileName = path.basename(originalJob.storage_path);
        const originalPath = path.join(
          config.workspace.inbox,
          originalJob.user_id,
          localFileName
        );
        const archivePath = path.join(
          config.workspace.archive,
          originalJob.user_id,
          localFileName
        );

        await fs.mkdir(path.dirname(archivePath), { recursive: true });
        await fs.rename(originalPath, archivePath);
        console.log(chalk.gray(`   Archived: ${archivePath}`));
      }
    } catch (archiveError: any) {
      console.log(chalk.yellow(`   ⚠ Could not archive source file: ${archiveError.message}`));
    }

    spinner.succeed('Deck delivered successfully!');
    console.log();
    console.log(chalk.green(`✅ Deck '${deckData.deck_title}' geleverd aan gebruiker ${deckData.user_id}`));
    console.log(chalk.gray(`   Study set ID: ${studySet.id}`));
    console.log(chalk.gray(`   Flashcards created: ${deckData.cards.length}`));
    console.log();

    // Send notification
    if (config.daemon.enableNotifications) {
      const notifier = require('node-notifier');
      notifier.notify({
        title: 'Artisan Werkplaats',
        message: `Deck '${deckData.deck_title}' is done!`,
        sound: true,
      });
    }

  } catch (error: any) {
    spinner.fail('Failed to deliver deck');
    console.error(chalk.red('\n❌ Error:', error.message));

    if (error.stack) {
      console.error(chalk.gray('\nStack trace:'));
      console.error(chalk.gray(error.stack));
    }

    process.exit(1);
  }
}

export async function getStatus(): Promise<void> {
  const supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  console.log(chalk.blue('\n📊 Artisan Queue Status\n'));

  // Fetch all queue items
  const { data: queueItems, error } = await supabase
    .from('artisan_queue')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error(chalk.red('Failed to fetch queue:', error.message));
    process.exit(1);
  }

  if (!queueItems || queueItems.length === 0) {
    console.log(chalk.gray('Queue is empty'));
    return;
  }

  // Group by status
  const grouped = queueItems.reduce((acc, item) => {
    if (!acc[item.status]) acc[item.status] = [];
    acc[item.status].push(item);
    return acc;
  }, {} as Record<string, any[]>);

  // Use cli-table3 for beautiful output
  const Table = require('cli-table3');

  const table = new Table({
    head: ['Status', 'Count', 'Files'],
    colWidths: [15, 8, 60],
  });

  const statusLabels: Record<string, string> = {
    pending: chalk.yellow('Pending'),
    downloaded: chalk.blue('Downloaded'),
    processing: chalk.cyan('Processing'),
    completed: chalk.green('Completed'),
    failed: chalk.red('Failed'),
  };

  Object.entries(grouped).forEach(([status, items]) => {
    const typedItems = items as any[];
    const fileNames = typedItems.slice(0, 3).map(i => i.file_name).join(', ');
    const more = typedItems.length > 3 ? ` +${typedItems.length - 3} more` : '';

    table.push([
      statusLabels[status] || status,
      typedItems.length.toString(),
      fileNames + more,
    ]);
  });

  console.log(table.toString());

  // Show failed items with error messages
  if (grouped.failed && grouped.failed.length > 0) {
    console.log(chalk.red('\n❌ Failed Items:\n'));
    grouped.failed.forEach((item: any) => {
      console.log(chalk.red(`   ${item.file_name}`));
      console.log(chalk.gray(`   Error: ${item.error_message || 'Unknown error'}`));
      console.log();
    });
  }

  // Show recent completed
  if (grouped.completed && grouped.completed.length > 0) {
    const today = new Date().toDateString();
    const completedToday = grouped.completed.filter(
      (item: any) => new Date(item.updated_at).toDateString() === today
    );

    if (completedToday.length > 0) {
      console.log(chalk.green(`\n✅ Completed today: ${completedToday.length}`));
    }
  }

  console.log();
}
