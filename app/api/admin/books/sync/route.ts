import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

// POST /api/admin/books/sync
// Upserts catalog metadata from content/books/*/book.json into public.books.
// Book *content* (chapters/summaries) stays in the repo JSON files — this table
// only carries metadata needed for progress, highlights, notes and saved books.

const BOOKS_DIR = path.join(process.cwd(), 'content', 'books');

interface BookJson {
  slug?: string;
  title?: string;
  author?: string;
  description?: string;
  topic?: string;
  topics?: string[];
  languages?: string[];
  formats?: string[];
  readingTime?: { concise?: number; detailed?: number };
  cover?: unknown;
  collections?: string[];
}

function isAuthorized(request: NextRequest) {
  return isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: 'Supabase service role not configured (SUPABASE_SERVICE_ROLE_KEY)' },
      { status: 503 }
    );
  }

  try {
    const entries = await fs.readdir(BOOKS_DIR, { withFileTypes: true });
    const results: { slug: string; status: string }[] = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const file = path.join(BOOKS_DIR, entry.name, 'book.json');
      let book: BookJson;
      try {
        book = JSON.parse(await fs.readFile(file, 'utf8')) as BookJson;
      } catch {
        results.push({ slug: entry.name, status: 'skipped (no/invalid book.json)' });
        continue;
      }

      const slug = book.slug || entry.name;
      if (!book.title || !book.author) {
        results.push({ slug, status: 'skipped (missing title/author)' });
        continue;
      }

      const row = {
        slug,
        title: book.title,
        author: book.author,
        description: book.description ?? null,
        topic: book.topic ?? book.topics?.[0] ?? null,
        languages: book.languages ?? ['en'],
        formats: book.formats ?? ['concise'],
        reading_time_concise: book.readingTime?.concise ?? null,
        reading_time_detailed: book.readingTime?.detailed ?? null,
        cover_config: book.cover ?? null,
        collections: book.collections ?? [],
        status: 'published',
      };

      const { error } = await (admin as any)
        .from('books')
        .upsert(row, { onConflict: 'slug' });

      results.push({ slug, status: error ? `error: ${error.message}` : 'upserted' });
    }

    return NextResponse.json({ synced: results });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Sync failed' },
      { status: 500 }
    );
  }
}
