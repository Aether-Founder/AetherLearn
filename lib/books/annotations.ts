// Book annotations: highlights (with optional inline note) + sticky notes.
// Persisted per-user in Supabase (book_highlights / book_notes), keyed by the
// public.books UUID — resolve slug -> id via getBookRowId().

import { supabase } from '@/lib/supabase/client';

export interface BookHighlight {
  id: string;
  chapter_id: string | null;
  text: string;
  position: number | null;
  color: string;
  note: string | null;
}

export interface BookNote {
  id: string;
  chapter_id: string | null;
  title: string | null;
  content: string;
}

export const HIGHLIGHT_COLORS = ['#fbbf24', '#86efac', '#93c5fd', '#f9a8d4', '#fdba74'];

/** Resolve a book slug to its public.books UUID (null if not synced yet). */
export async function getBookRowId(slug: string): Promise<string | null> {
  const { data } = await (supabase as any)
    .from('books')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();
  return data?.id ?? null;
}

async function requireUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getUser();
  return data?.user?.id ?? null;
}

export async function fetchHighlights(bookRowId: string): Promise<BookHighlight[]> {
  const { data, error } = await (supabase as any)
    .from('book_highlights')
    .select('id,chapter_id,text,position,color,note')
    .eq('book_id', bookRowId)
    .order('created_at', { ascending: true })
    .limit(1000);
  if (error || !Array.isArray(data)) return [];
  return data as BookHighlight[];
}

export async function addHighlight(
  bookRowId: string,
  input: { chapterId: string | null; text: string; color: string; note?: string }
): Promise<BookHighlight | null> {
  const userId = await requireUserId();
  if (!userId) return null;
  const { data, error } = await (supabase as any)
    .from('book_highlights')
    .insert({
      user_id: userId,
      book_id: bookRowId,
      chapter_id: input.chapterId,
      text: input.text,
      color: input.color,
      note: input.note?.trim() || null,
    })
    .select('id,chapter_id,text,position,color,note')
    .single();
  if (error || !data) return null;
  return data as BookHighlight;
}

export async function deleteHighlight(id: string): Promise<void> {
  await (supabase as any).from('book_highlights').delete().eq('id', id);
}

export async function fetchNotes(bookRowId: string): Promise<BookNote[]> {
  const { data, error } = await (supabase as any)
    .from('book_notes')
    .select('id,chapter_id,title,content')
    .eq('book_id', bookRowId)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error || !Array.isArray(data)) return [];
  return data as BookNote[];
}

export async function addNote(
  bookRowId: string,
  input: { chapterId: string | null; title?: string; content: string }
): Promise<BookNote | null> {
  const userId = await requireUserId();
  if (!userId) return null;
  const { data, error } = await (supabase as any)
    .from('book_notes')
    .insert({
      user_id: userId,
      book_id: bookRowId,
      chapter_id: input.chapterId,
      title: input.title?.trim() || null,
      content: input.content,
    })
    .select('id,chapter_id,title,content')
    .single();
  if (error || !data) return null;
  return data as BookNote;
}

export async function deleteNote(id: string): Promise<void> {
  await (supabase as any).from('book_notes').delete().eq('id', id);
}
