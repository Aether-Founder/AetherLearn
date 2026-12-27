'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppShell, PageHeader } from '@/components/AppShell';
import { BookOpen, LibraryBig, Plus, Upload, Compass, Camera, FileText, Loader2 } from 'lucide-react';
import { loadAllLearningSets, type LearningSet } from '@/lib/learning-sets';
import { supabase } from '@/lib/supabase/client';
import { useTranslation } from '@/lib/useTranslation';
import { createLearningSetEverywhere } from '@/lib/learning-sets';
import { parseCardsFromText } from '@/lib/study-import';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';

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
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('sets');
  const [showTextCreate, setShowTextCreate] = useState(false);
  const [textTitle, setTextTitle] = useState('');
  const [textBody, setTextBody] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);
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
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  try {
                    sessionStorage.setItem('aether-pending-card-image', String(reader.result));
                  } catch {
                    /* storage full — editor can still attach manually */
                  }
                  router.push('/study-sets/create');
                };
                reader.readAsDataURL(file);
              }}
            />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-secondary"
            >
              <Camera className="mr-2 h-4 w-4" />
              From photo
            </button>
            <button
              type="button"
              onClick={() => setShowTextCreate((v) => !v)}
              className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-secondary"
            >
              <FileText className="mr-2 h-4 w-4" />
              From text
            </button>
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

      {showTextCreate && (
        <section className="mt-6 rounded-xl border border-border bg-card p-5 shadow-sm">
          <h2 className="font-display text-lg font-semibold">Create set from text</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Paste term/definition lines (tab, semicolon or comma separated — Anki/Quizlet exports work).
          </p>
          <div className="mt-4 space-y-3">
            <Input
              value={textTitle}
              onChange={(e) => setTextTitle(e.target.value)}
              placeholder="Set title (optional)"
            />
            <Textarea
              value={textBody}
              onChange={(e) => setTextBody(e.target.value)}
              placeholder={'photosynthesis\tprocess plants use light energy\nmitochondria\tthe powerhouse of the cell'}
              rows={8}
              className="font-mono text-sm"
            />
            {createError && <p className="text-sm text-destructive">{createError}</p>}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={creating || !textBody.trim()}
                onClick={async () => {
                  const parsed = parseCardsFromText(textBody);
                  const cards = parsed
                    .filter((c) => c.term && c.definition)
                    .map((c) => ({ question: c.term, answer: c.definition }));
                  if (cards.length === 0) {
                    setCreateError('No term/definition pairs found — use one pair per line.');
                    return;
                  }
                  setCreating(true);
                  setCreateError('');
                  try {
                    const set = await createLearningSetEverywhere({
                      title: textTitle.trim() || `Imported set (${cards.length} cards)`,
                      cards,
                    });
                    router.push(`/study-sets/${set.id}`);
                  } catch {
                    setCreateError('Could not create the set — please try again.');
                    setCreating(false);
                  }
                }}
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create set
              </button>
              <button
                type="button"
                onClick={() => setShowTextCreate(false)}
                className="inline-flex h-9 items-center justify-center rounded-md px-3 text-sm text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </div>
        </section>
      )}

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
