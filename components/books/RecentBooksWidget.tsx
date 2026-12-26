'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { getAllBooks, getBookBySlug } from '@/lib/books/catalog';
import { useTranslation } from '@/lib/useTranslation';
import type { Book } from '@/lib/books/types';

interface RecentEntry {
  book: Book;
  lastOpenedAt: string | null;
  progressPercent: number;
}

/**
 * Widget shown on the homepage: the user's most recently opened books,
 * ordered by user_book_engagement.last_opened_at. Clicking a book opens it.
 * Renders nothing until at least one book has been opened.
 */
export function RecentBooksWidget({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [entries, setEntries] = useState<RecentEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await (supabase as any)
        .from('user_book_engagement')
        .select('book_slug, last_opened_at, progress_percent')
        .eq('user_id', userId)
        .order('last_opened_at', { ascending: false, nullsFirst: false })
        .limit(6);

      const rows = (data || []).filter((r: any) => r.book_slug);
      if (rows.length === 0) {
        setEntries([]);
        return;
      }

      const books = await getAllBooks();
      const resolved: RecentEntry[] = [];
      for (const row of rows) {
        const book =
          books.find((b) => b.slug === row.book_slug || b.id === row.book_slug) ||
          (await getBookBySlug(row.book_slug));
        if (book) {
          resolved.push({
            book,
            lastOpenedAt: row.last_opened_at,
            progressPercent: row.progress_percent || 0,
          });
        }
      }
      setEntries(resolved);
    } catch (error) {
      console.error('Error loading recent books:', error);
    } finally {
      setLoaded(true);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!loaded || entries.length === 0) return null;

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-end justify-between border-b border-border pb-3">
        <h2 className="font-display text-lg font-semibold">
          {t('home_recent_books', 'Recently read')}
        </h2>
        <Link
          href="/books"
          className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {t('home_all_books', 'All books')}
        </Link>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {entries.map(({ book, progressPercent }) => (
          <li key={book.slug}>
            <Link
              href={`/books/${book.slug}`}
              className="group flex items-center gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-secondary/50"
            >
              <BookCover book={book} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold group-hover:text-primary">
                  {book.title}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{book.author}</p>
                {progressPercent > 0 && (
                  <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                    {Math.round(progressPercent)}%
                  </p>
                )}
              </div>
              <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BookCover({ book }: { book: Book }) {
  const cover = book.cover || {};
  const isImage = cover.type === 'image' && (cover.imageUrl || cover.imagePath);
  const isHtml = cover.type === 'html' && cover.html;

  return (
    <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
      {isImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover.imageUrl || cover.imagePath} alt={book.title} className="h-full w-full object-cover" />
      ) : isHtml ? (
        <div className="h-full w-full" dangerouslySetInnerHTML={{ __html: cover.html || '' }} />
      ) : (
        <div
          className="h-full w-full"
          style={{
            background: `linear-gradient(135deg, ${cover.primaryColor || '#334155'} 0%, ${cover.secondaryColor || '#0f172a'} 100%)`,
          }}
        />
      )}
    </div>
  );
}
