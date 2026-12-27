'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell, PageHeader } from '@/components/AppShell';
import { BookOpen, LibraryBig, Plus, Upload, Compass } from 'lucide-react';
import { loadAllLearningSets, type LearningSet } from '@/lib/learning-sets';
import { supabase } from '@/lib/supabase/client';
import { useTranslation } from '@/lib/useTranslation';

interface CatalogBook {
  slug: string;
  title?: string;
  name?: string;
  author?: string;
  subject?: string;
}

type Tab = 'sets' | 'books';

export default function LibraryPage() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('sets');
  const [sets, setSets] = useState<LearningSet[]>([]);
  const [books, setBooks] = useState<CatalogBook[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([loadAllLearningSets(), supabase.auth.getUser(), fetch('/api/books')])
      .then(async ([data, { data: auth }, booksRes]) => {
        if (!active) return;
        const userId = auth.user?.id;
        setSets(data.filter((set) => !set.ownerId || (userId && set.ownerId === userId)));
        try {
          const json = await booksRes.json();
          if (active) setBooks(Array.isArray(json?.books) ? json.books : []);
        } catch {
          /* books optional */
        }
        setLoaded(true);
      })
      .catch(() => {
        if (active) {
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'sets', label: 'My study sets' },
    { id: 'books', label: 'Saved books' },
  ];

  return (
    <AppShell>
      <PageHeader
        title="Library"
        description="Your study sets and saved books — everything you've opened or created."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/study-sets/explore"
              className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-secondary"
            >
              <Compass className="mr-2 h-4 w-4" />
              Explore
            </Link>
            <Link
              href="/artisan"
              className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-secondary"
            >
              <Upload className="mr-2 h-4 w-4" />
              Upload PDF
            </Link>
            <Link
              href="/study-sets/create"
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
            >
              <Plus className="mr-2 h-4 w-4" />
              New set
            </Link>
          </div>
        }
      />

      <div className="mt-6 flex gap-2">
        {tabs.map((tabItem) => (
          <button
            key={tabItem.id}
            type="button"
            onClick={() => setTab(tabItem.id)}
            className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
              tab === tabItem.id
                ? 'bg-primary text-primary-foreground'
                : 'border border-border bg-card hover:bg-secondary'
            }`}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {!loaded ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-xl border border-border bg-card" />
            ))}
          </div>
        ) : tab === 'sets' ? (
          sets.length === 0 ? (
            <section className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
              <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
              <h2 className="font-display text-2xl font-semibold">{t('set_empty')}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t('set_empty_desc')}</p>
              <Link
                href="/study-sets/create"
                className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground"
              >
                <Plus className="mr-2 h-4 w-4" />
                {t('set_new')}
              </Link>
            </section>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {sets.map((set) => (
                <article
                  key={set.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm"
                >
                  <div>
                    <h3 className="font-display text-xl font-semibold">{set.title}</h3>
                    {set.description && (
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {set.description}
                      </p>
                    )}
                    <p className="mt-3 text-xs text-muted-foreground">
                      {t('subject_cards', undefined, { n: set.cards.length })}
                    </p>
                  </div>
                  <div className="mt-5">
                    <Link
                      href={`/study-sets/${set.id}`}
                      className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
                    >
                      {t('set_start')}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : books.length === 0 ? (
          <section className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
            <LibraryBig className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="font-display text-2xl font-semibold">No saved books yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Open a book from the catalog and it will show up here.
            </p>
            <Link
              href="/books"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground"
            >
              Browse catalog
            </Link>
          </section>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {books.map((book) => (
              <Link
                key={book.slug}
                href={`/books/${book.slug}`}
                className="rounded-xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/50 hover:bg-secondary/50"
              >
                <h3 className="font-display text-xl font-semibold">
                  {book.title ?? book.name ?? book.slug}
                </h3>
                {(book.author || book.subject) && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {[book.author, book.subject].filter(Boolean).join(' · ')}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
