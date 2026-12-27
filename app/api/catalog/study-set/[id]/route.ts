import { NextResponse } from 'next/server';
import { getCatalogClient } from '@/lib/catalog/server';
import { getContentTakedowns } from '@/lib/compliance/takedowns';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.id)) {
    return NextResponse.json([]);
  }
  let blocked: Set<string>;
  try { blocked = await getContentTakedowns(); }
  catch { return NextResponse.json([], { status: 503 }); }
  if (blocked.has(`study_set:${params.id}`)) return NextResponse.json([]);
  const db = getCatalogClient();
  if (!db) return NextResponse.json([]);
  // The anonymous client can only read published chapter content under RLS.
  const { data, error } = await db.from('chapter_content')
    .select('language,level,summary,concepts,mcqs,true_false,book_chapters(chapter_key,title,books(title,slug))')
    .eq('study_set_id', params.id).eq('status', 'published');
  if (error) return NextResponse.json([], { status: 503 });
  return NextResponse.json((data || []).filter((row: any) => {
    const slug = row.book_chapters?.books?.slug;
    const key = row.book_chapters?.chapter_key;
    return slug && key && !blocked.has(`book:${slug}`) && !blocked.has(`chapter:${slug}/${key}`);
  }));
}
