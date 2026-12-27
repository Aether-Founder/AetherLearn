/**
 * Book Catalog Loader
 * Auto-discovers and loads book metadata from JSON files
 * Similar structure to content-pages.json for learning sets
 */

import { Book, BookCatalog } from './types';
import { OfflineStorage } from '@/lib/offline/storage';
import { deriveDetailedFromPages } from './content';

let catalogCache: BookCatalog | null = null;

/**
 * Auto-discover and load all book JSON files via API
 * Scans the content/books directory for book.json files
 */
export async function loadBookCatalog(): Promise<BookCatalog> {
  if (catalogCache) {
    return catalogCache;
  }

  try {
    // Use API endpoint for auto-discovery
    const response = await fetch('/api/books');
    if (response.ok) {
      const catalog: BookCatalog = await response.json();
      catalogCache = catalog;
      void OfflineStorage.cacheContent('book-catalog', catalog);
      return catalog;
    }
  } catch (error) {
    console.error('Error loading book catalog:', error);
  }

  // Offline fallback: last successfully fetched catalog
  const cached = await OfflineStorage.getCachedContent<BookCatalog>('book-catalog');
  if (cached?.books?.length) {
    catalogCache = cached;
    return cached;
  }

  return { version: '1.0', books: [] };
}

/**
 * Load a single book's metadata from its JSON file
 */
export async function loadBookMetadata(slug: string): Promise<Book | null> {
  try {
    const catalogResponse = await fetch(`/api/catalog/${encodeURIComponent(slug)}`);
    if (catalogResponse.status === 410 || catalogResponse.status === 503) return null;
    const catalog = catalogResponse.ok ? await catalogResponse.json() : null;
    if (catalog?.book?.chapters?.length) return catalog.book as Book;
    const blocked: string[] = catalog?.blockedChapters || [];
    const response = await fetch(`/content/books/${slug}/book.json`);
    if (!response.ok) {
      if (catalog?.book) return catalog.book as Book;
      const cached = await OfflineStorage.getCachedContent<Book>(`book-content:${slug}`);
      if (cached?.chapters) cached.chapters = cached.chapters.filter((chapter) => !blocked.includes(chapter.id));
      deriveDetailedFromPages(cached?.chapters);
      return cached;
    }

    const book: Book = await response.json();
    if (book.chapters) book.chapters = book.chapters.filter((chapter) => !blocked.includes(chapter.id));
    deriveDetailedFromPages(book.chapters);
    // Same key as lib/books/content.ts — one cached copy serves both
    void OfflineStorage.cacheContent(`book-content:${slug}`, book);
    return book;
  } catch (error) {
    const cached = await OfflineStorage.getCachedContent<Book>(`book-content:${slug}`);
    if (cached) {
      deriveDetailedFromPages(cached.chapters);
      return cached;
    }
    console.error(`Error loading book metadata for ${slug}:`, error);
    return null;
  }
}

/**
 * Get all books from the catalog
 */
export async function getAllBooks(): Promise<Book[]> {
  const catalog = await loadBookCatalog();
  return catalog.books;
}

/**
 * Get a book by slug
 */
export async function getBookBySlug(slug: string): Promise<Book | null> {
  return loadBookMetadata(slug);
}

/**
 * Get books by topic
 */
export async function getBooksByTopic(topic: string): Promise<Book[]> {
  const books = await getAllBooks();
  return books.filter((book) => {
    const topics = book.topics || [book.topic];
    return topics.includes(topic);
  });
}

/**
 * Get books by collection
 */
export async function getBooksByCollection(collection: string): Promise<Book[]> {
  const books = await getAllBooks();
  return books.filter((book) => book.collections.includes(collection));
}

/**
 * Search books by title, author, or description
 */
export async function searchBooks(query: string): Promise<Book[]> {
  const books = await getAllBooks();
  const lowerQuery = query.toLowerCase();

  return books.filter(
    (book) => {
      const topics = book.topics || [book.topic];
      return (
        book.title.toLowerCase().includes(lowerQuery) ||
        book.author.toLowerCase().includes(lowerQuery) ||
        book.description.toLowerCase().includes(lowerQuery) ||
        topics.some((t) => t.toLowerCase().includes(lowerQuery))
      );
    }
  );
}

/**
 * Get unique topics from the catalog
 */
export async function getTopics(): Promise<string[]> {
  const books = await getAllBooks();
  const topics = new Set(
    books.flatMap((book) => book.topics || [book.topic])
  );
  return Array.from(topics).sort();
}

/**
 * Get unique collections from the catalog
 */
export async function getCollections(): Promise<string[]> {
  const books = await getAllBooks();
  const collections = new Set(books.flatMap((book) => book.collections));
  return Array.from(collections).sort();
}

/**
 * Get pinned/recommended books
 */
export async function getPinnedBooks(): Promise<Book[]> {
  const books = await getAllBooks();
  const pinnedBooks = books.filter((book) => book.pinned === true);
  // Sort by position (lower number = leftmost, undefined/missing = last)
  return pinnedBooks.sort((a, b) => {
    const posA = a.position ?? 999;
    const posB = b.position ?? 999;
    return posA - posB;
  });
}

/**
 * Clear the catalog cache (useful for testing or updates)
 */
export function clearCatalogCache(): void {
  catalogCache = null;
}

/**
 * Resolve a book metadata field, preferring a per-language override
 * from `book.localized` and falling back to the base field.
 */
export function getBookField(
  book: Book,
  field: 'title' | 'description' | 'authorInfo',
  language?: string
): string | undefined {
  if (language && book.localized?.[field]?.[language]) {
    return book.localized[field]![language];
  }
  const value = book[field];
  return typeof value === 'string' ? value : undefined;
}
