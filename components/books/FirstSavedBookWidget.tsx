'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Bookmark } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { getAllBooks, getBookBySlug } from '@/lib/books/catalog';
import { useTranslation } from '@/lib/useTranslation';
import type { Book } from '@/lib/books/types';

/**
 * Widget shown on the homepage: surfaces the first book the user ever
 * bookmarked, with a button to open it.
 *
 * `showPromptWhenEmpty` controls the "no saved books yet" state — professionals
 * always see the widget (with a browse-books prompt), other roles only see it
 * once they actually have a saved book.
 */
export function FirstSavedBookWidget({
  userId,
  showPromptWhenEmpty = true,
}: {
  userId: string;
  showPromptWhenEmpty?: boolean;
}) {
  const { t } = useTranslation();
  const [book, setBook] = useState<Book | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      const resolveBook = async (slugOrId: string): Promise<Book | null> => {
        const books = await getAllBooks();
        return (
          books.find((b) => b.slug === slugOrId || b.id === slugOrId) ||
          (await getBookBySlug(slugOrId))
        );
      };

      // 1) Cloud: earliest bookmarked engagement row (bookmarked_at, fallback created_at)
      const { data } = await (supabase as any)
        .from('user_book_engagement')
        .select('book_slug, bookmarked_at, created_at')
        .eq('user_id', userId)
        .eq('is_bookmarked', true)
        .order('bookmarked_at', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: true })
        .limit(1);

      let slugOrId: string | null = data?.[0]?.book_slug ?? null;

      // 2) Fallback: first entry of the local bookmark list (insertion order)
      if (!slugOrId && typeof window !== 'undefined') {
        const ids = JSON.parse(localStorage.getItem('book-bookmarks') || '[]');
        slugOrId = Array.isArray(ids) && ids.length > 0 ? ids[0] : null;
      }

      if (!slugOrId) {
        setBook(null);
        return;
      }
      const found = await resolveBook(slugOrId);
      setBook(found);
    } catch (error) {
      console.error('Error loading first saved book:', error);
    } finally {
      setLoaded(true);
    }
  }, [userId]);

  useEffect(() => {
    void load();

    // Reload when bookmarks change in this tab (custom event) or another tab
    const onBookmarksChanged = () => void load();
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'book-bookmarks') onBookmarksChanged();
    };
    window.addEventListener('aether:book-bookmarks-changed', onBookmarksChanged);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('aether:book-bookmarks-changed', onBookmarksChanged);
      window.removeEventListener('storage', onStorage);
    };
  }, [load]);

  if (!loaded) return null;
  if (!book && !showPromptWhenEmpty) return null;

  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-end justify-between border-b border-border pb-3">
        <h2 className="font-display text-lg font-semibold">
          {t('home_saved_book', 'Your saved book')}
        </h2>
        <Link
          href="/books"
          className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {t('home_all_books', 'All books')}
        </Link>
      </div>

      {book ? (
        <div className="flex items-center gap-4">
          <BookCover book={book} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{book.title}</p>
            <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{book.author}</p>
            <Link
              href={`/books/${book.slug}`}
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {t('home_open_book', 'Open book')}
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-md border border-dashed border-border text-muted-foreground">
            <Bookmark className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">{t('home_no_saved_book', 'No saved books yet')}</p>
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              {t('home_no_saved_book_desc', 'Bookmark a book and it will show up here.')}
            </p>
            <Link
              href="/books"
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              <BookOpen className="h-3.5 w-3.5" />
              {t('home_browse_books', 'Browse books')}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

function BookCover({ book }: { book: Book }) {
  const cover = book.cover || {};
  const isImage = cover.type === 'image' && (cover.imageUrl || cover.imagePath);
  const isHtml = cover.type === 'html' && cover.html;

  return (
    <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-md border border-border bg-secondary">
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
