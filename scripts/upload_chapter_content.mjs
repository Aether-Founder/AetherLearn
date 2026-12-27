#!/usr/bin/env node
// Usage: node scripts/upload_chapter_content.mjs <file-or-directory> [--dry-run] [--publish] [--study-set UUID]
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { chapterContentSchema } from '../lib/catalog/chapter-schema.mjs';

const args = process.argv.slice(2);
const studySetIndex = args.indexOf('--study-set');
const studySetId = studySetIndex >= 0 ? args[studySetIndex + 1] : undefined;
const positional = args.filter((arg, index) => !arg.startsWith('--') && (studySetIndex < 0 || index !== studySetIndex + 1));
const input = positional[0];
const dryRun = args.includes('--dry-run');
const publish = args.includes('--publish');
if (!input || positional.length !== 1 || (studySetIndex >= 0 && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studySetId || '')) || args.some((arg) => arg.startsWith('--') && !['--dry-run', '--publish', '--study-set'].includes(arg))) {
  console.error('Usage: node scripts/upload_chapter_content.mjs <file-or-directory> [--dry-run] [--publish] [--study-set UUID]');
  process.exit(1);
}

const path = resolve(input);
const files = (await stat(path)).isDirectory()
  ? (await readdir(path)).filter((name) => name.endsWith('.json')).sort().map((name) => join(path, name))
  : [path];
if (!files.length) throw new Error('No JSON files found');
if (studySetId && files.length !== 1) throw new Error('--study-set requires exactly one chapter file');

// Validate the entire batch before making any changes.
const records = [];
for (const file of files) {
  const parsed = JSON.parse(await readFile(file, 'utf8'));
  const result = chapterContentSchema.safeParse(parsed);
  if (!result.success) throw new Error(`${file}: ${result.error.message}`);
  records.push(result.data);
}
if (dryRun) {
  console.log(`Validated ${records.length} chapter file(s). No data uploaded.`);
  process.exit(0);
}

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
const db = createClient(url, key, { auth: { persistSession: false } });
function requireData(result) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

for (const record of records) {
  const { book, chapter, language, level, summary, concepts, mcqs, true_false } = record;
  let bookRow = requireData(await db.from('books').select('id').eq('slug', book.slug).maybeSingle());
  if (!bookRow) {
    bookRow = requireData(await db.from('books').insert({
      slug: book.slug, title: book.title, author: book.author, topic: book.subject,
      subject_area: book.subject_area, audience: book.audience, country_code: book.country_code ?? null,
      description: book.description ?? null, languages: [language], status: publish ? 'published' : 'draft',
    }).select('id').single());
  } else if (publish) {
    requireData(await db.from('books').update({ status: 'published' }).eq('id', bookRow.id).eq('status', 'draft'));
  }
  const chapterRow = requireData(await db.from('book_chapters').upsert({
    book_id: bookRow.id, chapter_key: chapter.key, title: chapter.title,
    ...(publish ? { status: 'published' } : {}),
    position: chapter.order, updated_at: new Date().toISOString(),
  }, { onConflict: 'book_id,chapter_key' }).select('id').single());
  if (!publish) {
    const existing = requireData(await db.from('chapter_content').select('status')
      .eq('chapter_id', chapterRow.id).eq('language', language).eq('level', level).maybeSingle());
    if (existing?.status === 'published') throw new Error('Refusing to overwrite published content without --publish');
  }
  requireData(await db.from('chapter_content').upsert({
    chapter_id: chapterRow.id, ...(studySetId ? { study_set_id: studySetId } : {}), language, level, summary, concepts, mcqs, true_false,
    status: publish ? 'published' : 'draft', updated_at: new Date().toISOString(),
  }, { onConflict: 'chapter_id,language,level' }));
  console.log(`Imported ${book.slug}/${chapter.key} (${language}${level ? `, ${level}` : ''})`);
}
