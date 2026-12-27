import { NextResponse } from 'next/server';
import { readFile, readdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';
import { getCatalogClient, toCatalogBook } from '@/lib/catalog/server';
import { getContentTakedowns } from '@/lib/compliance/takedowns';
import { isCatalogEntryBlocked } from '@/lib/catalog/visibility';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const blocked = await getContentTakedowns();
    const booksDir = join(process.cwd(), 'content', 'books');
    
    // Check if books directory exists
    const entries = existsSync(booksDir) ? await readdir(booksDir, { withFileTypes: true }) : [];
    const books: any[] = [];

    for (const entry of entries) {
      if (entry.isDirectory()) {
        const bookJsonPath = join(booksDir, entry.name, 'book.json');
        
        if (existsSync(bookJsonPath)) {
          try {
            const bookJson = await readFile(bookJsonPath, 'utf-8');
            const book = JSON.parse(bookJson);
            if (!isCatalogEntryBlocked(`book:${book.slug}`, blocked)) {
              // Catalog listings do not need chapter bodies.
              const { chapters: _chapters, ...metadata } = book;
              books.push(metadata);
            }
          } catch (error) {
            console.error(`Error loading book from ${entry.name}:`, error);
          }
        }
      }
    }

    const db = getCatalogClient();
    if (db) {
      const { data } = await db.from('books').select('*').eq('status', 'published').limit(1000);
      for (const row of data || []) {
        if (!isCatalogEntryBlocked(`book:${row.slug}`, blocked) && !books.some((book) => book.slug === row.slug)) books.push(toCatalogBook(row));
      }
    }
    return NextResponse.json({
      version: '1.0',
      books
    });
  } catch (error) {
    console.error('Error scanning books directory:', error);
    return NextResponse.json({ error: 'Catalog unavailable' }, { status: 503 });
  }
}
