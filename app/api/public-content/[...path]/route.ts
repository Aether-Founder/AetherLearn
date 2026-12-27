import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NextResponse } from 'next/server';
import { getContentTakedowns } from '@/lib/compliance/takedowns';
import { blockedChapterKeys } from '@/lib/catalog/visibility';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: { path: string[] } }) {
  const parts = params.path;
  if (!parts.length || parts.some((part) => !/^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)*$/.test(part)) || !parts.at(-1)?.endsWith('.json')) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }
  let blocked: Set<string>;
  try { blocked = await getContentTakedowns(); }
  catch { return NextResponse.json({ error: 'Content unavailable' }, { status: 503 }); }

  const slug = parts[0] === 'books' ? parts[1] : parts[0];
  if (slug && (blocked.has(`book:${slug}`) || blocked.has(`page:${slug}`))) {
    return NextResponse.json({ error: 'Content unavailable' }, { status: 410 });
  }
  try {
    const content = JSON.parse(await readFile(join(process.cwd(), 'public', 'content', ...parts), 'utf8'));
    if (parts.length === 1 && parts[0] === 'index.json' && Array.isArray(content.books)) {
      content.books = content.books.filter((book: any) => !blocked.has(`book:${book.slug || book.id}`));
    } else if (slug) {
      const chapters = blockedChapterKeys(slug, blocked);
      if (chapters.length && parts.at(-1) !== 'book.json') {
        return NextResponse.json({ error: 'Content unavailable' }, { status: 410 });
      }
      if (Array.isArray(content.chapters)) content.chapters = content.chapters.filter((chapter: any) => !chapters.includes(chapter.id));
    }
    return NextResponse.json(content, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Content not found' }, { status: 404 });
  }
}
