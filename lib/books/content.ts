/**
 * Book Content Loader
 * Loads book content (chapters, summaries) from book.json
 */

import { Book, Chapter } from './types';
import { OfflineStorage } from '@/lib/offline/storage';

const contentCache: Map<string, Chapter[]> = new Map();
const CONTENT_KEY_PREFIX = 'book-content:';

/** Select a level without changing the cached catalog shared by other views. */
export function selectChapterLevel(chapters: Chapter[], level: string): Chapter[] {
  if (!level) return chapters;
  return chapters.map((chapter) => {
    if (!chapter.variants) return chapter;
    const summaries = { ...chapter.summaries };
    let keyConcepts = chapter.keyConcepts;
    for (const variant of Object.values(chapter.variants)) {
      if (variant.level !== level) continue;
      summaries[variant.language] = { concise: variant.concise, detailed: variant.detailed };
      keyConcepts = (variant.concepts || []).map((concept) => concept.term);
    }
    return { ...chapter, summaries, keyConcepts };
  });
}

/**
 * Derive `summaries[lang].detailed` from `pages[].content` when the JSON
 * does not carry a separate detailed summary. Page content is the single
 * source of truth for full chapter text — books must not duplicate it.
 */
export function deriveDetailedFromPages(chapters: Chapter[] | undefined): void {
  if (!chapters) return;
  for (const chapter of chapters) {
    const pageText = (chapter.pages || [])
      .map((page) => (page.content || []).join('\n\n'))
      .filter(Boolean)
      .join('\n\n')
      .trim();
    if (!pageText) continue;
    for (const entry of Object.values(chapter.summaries || {})) {
      if (!entry.detailed?.trim()) {
        entry.detailed = pageText;
      }
    }
  }
}

/**
 * Load book chapters from book.json.
 * Online: fetch fresh, then persist a copy to IndexedDB (offline cache).
 * Offline/failure: fall back to the persisted copy before the overview stub.
 */
export async function loadBookContent(slug: string, fallbackBook?: Book): Promise<Chapter[] | null> {
  let blocked: string[] = [];
  try {
    const catalogResponse = await fetch(`/api/catalog/${encodeURIComponent(slug)}`);
    if (catalogResponse.status === 410 || catalogResponse.status === 503) return null;
    if (catalogResponse.ok) {
      const catalog = await catalogResponse.json();
      const catalogBook = catalog.book as Book | null;
      blocked = catalog.blockedChapters || [];
      if (catalogBook?.chapters?.length) {
        contentCache.set(slug, catalogBook.chapters);
        return catalogBook.chapters;
      }
    }
  } catch {
    // The local book files remain available when the catalog is offline.
  }
  if (contentCache.has(slug)) return contentCache.get(slug)!.filter((chapter) => !blocked.includes(chapter.id));

  try {
    const response = await fetch(`/content/books/${slug}/book.json`);
    if (!response.ok) {
      return (await loadFromOfflineCache(slug)) ?? (fallbackBook ? createOverviewChapters(fallbackBook) : null);
    }

    const book: Book = await response.json();
    deriveDetailedFromPages(book.chapters);
    const chapters = (book.chapters || []).filter((chapter) => !blocked.includes(chapter.id));
    contentCache.set(slug, chapters);
    // Persist for offline use — fire and forget
    void OfflineStorage.cacheContent(`${CONTENT_KEY_PREFIX}${slug}`, book);
    return chapters;
  } catch (error) {
    const offline = await loadFromOfflineCache(slug);
    if (offline) return offline;
    if (fallbackBook) return createOverviewChapters(fallbackBook);
    console.error(`Error loading book content for ${slug}:`, error);
    return null;
  }
}

async function loadFromOfflineCache(slug: string): Promise<Chapter[] | null> {
  try {
    const book = await OfflineStorage.getCachedContent<Book>(`${CONTENT_KEY_PREFIX}${slug}`);
    deriveDetailedFromPages(book?.chapters);
    const chapters = book?.chapters;
    if (Array.isArray(chapters) && chapters.length > 0) {
      contentCache.set(slug, chapters);
      return chapters;
    }
  } catch {
    // ignore
  }
  return null;
}

function createOverviewChapters(book: Book): Chapter[] {
  const languages = book.languages?.length ? book.languages : ['en'];
  const summary = Object.fromEntries(
    languages.map((language) => [language, { concise: book.description, detailed: book.description }])
  );

  return [
    {
      id: `${book.slug}-overview`,
      title: languages.includes('nl') ? 'Boekoverzicht' : 'Book overview',
      order: 1,
      summaries: summary,
      keyConcepts: [],
      learningOutcomes: [],
    },
  ];
}

/**
 * Get all chapters for a book
 */
export async function getBookChapters(slug: string): Promise<Chapter[]> {
  const chapters = await loadBookContent(slug);
  if (!chapters) return [];
  
  return chapters.sort((a, b) => a.order - b.order);
}

/**
 * Get a specific chapter by ID
 */
export async function getChapter(slug: string, chapterId: string): Promise<Chapter | null> {
  const chapters = await getBookChapters(slug);
  return chapters.find((chapter) => chapter.id === chapterId) || null;
}

/**
 * Remove a leading content line that merely repeats the chapter title
 * (e.g. "Inhoudsopgave", "Samenvatting H1 - ..." or "# Samenvatting H8 - ...")
 * so the reader does not show the title twice.
 */
export function stripDuplicateChapterTitle(content: string, title: string): string {
  if (!content || !title) return content;
  const lines = content.split('\n');
  const idx = lines.findIndex((l) => l.trim().length > 0);
  if (idx === -1) return content;

  const first = lines[idx].trim().replace(/^#+\s*/, '').trim();
  const norm = (s: string) => s.toLocaleLowerCase('nl-NL');
  const nf = norm(first);
  const nt = norm(title);

  // Chapters titled "H2 - ..." whose content opens with "Samenvatting H2 - ..."
  // count as duplicates even when wording/casing differs slightly.
  const numMatch = title.match(/H(\d+)/i);
  const isNumberedDuplicate =
    !!numMatch && new RegExp(`^samenvatting\\s+h${numMatch[1]}\\b`, 'i').test(first);

  const isDuplicate =
    isNumberedDuplicate ||
    nf === nt ||
    nf === `samenvatting ${nt}` ||
    nf === `summary ${nt}` ||
    nf === `korte samenvatting ${nt}` ||
    nf === `samenvatting: ${nt}`;

  if (!isDuplicate) return content;

  lines.splice(idx, 1);
  return lines.join('\n').replace(/^\n+/, '');
}

/**
 * Get chapter summary in a specific language and format
 */
export async function getChapterSummary(
  slug: string,
  chapterId: string,
  language: string = 'en',
  format: 'concise' | 'detailed' = 'concise'
): Promise<string | null> {
  const chapter = await getChapter(slug, chapterId);
  if (!chapter) return null;
  
  const summaries = chapter.summaries[language];
  if (!summaries) return null;
  
  return summaries[format] || null;
}

/**
 * Clear the content cache (useful for testing or updates)
 */
export function clearContentCache(): void {
  contentCache.clear();
}

/**
 * Clear cache for a specific book
 */
export function clearBookContentCache(slug: string): void {
  contentCache.delete(slug);
}
