import { NextResponse } from 'next/server';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getCatalogClient } from '@/lib/catalog/server';
import { loadContentPagesRegistry } from '@/lib/content-pages-registry';
import { getJsonPath } from '@/lib/json-content-pages';
import { getContentTakedowns } from '@/lib/compliance/takedowns';
import { isCatalogEntryBlocked } from '@/lib/catalog/visibility';

type Entry = { id: string; type: 'book' | 'chapter' | 'page' | 'subject'; title: string; description?: string; link: string };
export const dynamic = 'force-dynamic';
let localCache: { expires: number; entries: Entry[] } | undefined;

async function localBooks(): Promise<Entry[]> {
  if (localCache && localCache.expires > Date.now()) return localCache.entries;
  const dir = join(process.cwd(), 'content', 'books');
  const folders = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const groups = await Promise.all(folders.filter((folder) => folder.isDirectory()).map(async (folder): Promise<Entry[]> => {
    try {
      const book = JSON.parse(await readFile(join(dir, folder.name, 'book.json'), 'utf8'));
      if (!book.slug || !book.title) return [];
      const entries: Entry[] = [{ id: `book:${book.slug}`, type: 'book', title: book.title, description: book.author, link: `/books/${encodeURIComponent(book.slug)}` }];
      for (const chapter of Array.isArray(book.chapters) ? book.chapters : []) {
        if (!chapter.id || !chapter.title || chapter.id === 'inhoudsopgave') continue;
        entries.push({ id: `chapter:${book.slug}:${chapter.id}`, type: 'chapter', title: chapter.title,
          description: book.title, link: `/books/${encodeURIComponent(book.slug)}/read?chapter=${encodeURIComponent(chapter.id)}` });
      }
      return entries;
    } catch { return []; }
  }));
  const entries = groups.flat();
  localCache = { entries, expires: Date.now() + 60_000 };
  return entries;
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim().slice(0, 100) || '';
  if (query.length < 2) return NextResponse.json([]);
  let blocked: Set<string>;
  try { blocked = await getContentTakedowns(); }
  catch { return NextResponse.json({ error: 'Catalog unavailable' }, { status: 503 }); }
  const needle = query.toLowerCase();
  const entries = [...await localBooks()];
  try {
    const registry = await loadContentPagesRegistry();
    for (const page of registry.pages) {
      entries.push({ id: `page:${page.id}`, type: 'page', title: page.title, description: page.description, link: `/${encodeURIComponent(page.id)}` });
      if (page.subjectId) entries.push({ id: `subject:${page.subjectId}`, type: 'subject', title: page.subjectId.replace(/-/g, ' '), link: `/subjects/${encodeURIComponent(page.subjectId)}` });
      const path = getJsonPath(page);
      if (!path) continue;
      try {
        const content = JSON.parse(await readFile(path, 'utf8'));
        for (const [index, section] of (Array.isArray(content.sections) ? content.sections : []).entries()) {
          if (!section.title) continue;
          entries.push({ id: `section:${page.id}:${index}`, type: 'page', title: section.title,
            description: page.title, link: `/${encodeURIComponent(page.id)}?mode=simple#section-${index}` });
        }
      } catch { /* Skip unavailable content files. */ }
    }
  } catch { /* Local books remain searchable if the registry is unavailable. */ }
  const db = getCatalogClient();
  const literal = query.replace(/[%_\\]/g, '\\$&');
  if (db) {
    const [books, chapters] = await Promise.all([
      db.from('books').select('slug,title,author').eq('status', 'published').ilike('title', `%${literal}%`).limit(30),
      db.from('book_chapters').select('chapter_key,title,books!inner(slug,title,status)').eq('books.status', 'published').ilike('title', `%${literal}%`).limit(30),
    ]);
    for (const book of books.data || []) entries.push({ id: `book:${book.slug}`, type: 'book', title: book.title, description: book.author, link: `/books/${encodeURIComponent(book.slug)}` });
    for (const chapter of chapters.data || []) {
      const book = chapter.books as unknown as { slug: string; title: string };
      if (book?.slug) entries.push({ id: `chapter:${book.slug}:${chapter.chapter_key}`, type: 'chapter', title: chapter.title, description: book.title,
        link: `/books/${encodeURIComponent(book.slug)}/read?chapter=${encodeURIComponent(chapter.chapter_key)}` });
    }
  }
  const seen = new Set<string>();
  const matches = entries.filter((entry) => {
    if (seen.has(entry.id) || isCatalogEntryBlocked(entry.id, blocked) || !`${entry.title} ${entry.description || ''}`.toLowerCase().includes(needle)) return false;
    seen.add(entry.id);
    return true;
  });
  return NextResponse.json(matches.slice(0, 100));
}
