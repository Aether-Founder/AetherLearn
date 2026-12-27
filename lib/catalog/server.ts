import { createClient } from '@supabase/supabase-js';
import type { Book } from '@/lib/books/types';

export function getCatalogClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

export function toCatalogBook(row: Record<string, any>): Book {
  const topic = row.topic || 'General';
  return {
    id: row.id, slug: row.slug, title: row.title, author: row.author,
    description: row.description || '', topic, topics: [topic],
    subjectArea: row.subject_area, audience: row.audience, countryCode: row.country_code,
    languages: row.languages || ['en'], formats: row.formats || ['concise', 'detailed'],
    readingTime: { concise: row.reading_time_concise || 0, detailed: row.reading_time_detailed || 0 },
    cover: row.cover_config || { type: 'gradient', primaryColor: '#17335c', secondaryColor: '#426c9c' },
    collections: row.collections || [],
  };
}
