import { NextResponse } from 'next/server';
import { getCatalogClient, toCatalogBook } from '@/lib/catalog/server';
import { getContentTakedowns } from '@/lib/compliance/takedowns';
import { blockedChapterKeys } from '@/lib/catalog/visibility';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: { slug: string } }) {
  let blocked: Set<string>;
  try { blocked = await getContentTakedowns(); }
  catch { return NextResponse.json({ error: 'Catalog unavailable' }, { status: 503 }); }
  if (blocked.has(`book:${params.slug}`)) return NextResponse.json({ error: 'Book unavailable' }, { status: 410 });
  const blockedChapters = blockedChapterKeys(params.slug, blocked);
  const db = getCatalogClient();
  if (!db) return NextResponse.json({ book: null, blockedChapters });
  const { data: book, error } = await db.from('books').select('*')
    .eq('slug', params.slug).eq('status', 'published').maybeSingle();
  if (error) return NextResponse.json({ error: 'Catalog unavailable' }, { status: 503 });
  if (!book) return NextResponse.json({ book: null, blockedChapters });
  const { data: chapters, error: chapterError } = await db.from('book_chapters')
    .select('chapter_key,title,position,chapter_content(language,level,summary,concepts,mcqs,true_false)')
    .eq('book_id', book.id).order('position');
  if (chapterError) {
    if (chapterError.code === '42P01' || chapterError.code === 'PGRST205') {
      return NextResponse.json({ book: null, blockedChapters });
    }
    return NextResponse.json({ error: 'Catalog unavailable' }, { status: 503 });
  }

  const mapped = (chapters || []).flatMap((chapter: any) => {
    if (blockedChapters.includes(chapter.chapter_key)) return [];
    const versions = chapter.chapter_content || [];
    if (!versions.length) return [];
    const summaries: Record<string, { concise: string; detailed: string }> = {};
    const variants: Record<string, any> = {};
    for (const version of versions) {
      const summary = version.summary || {};
      const concise = (summary.bullet_facts || []).map((fact: string) => `- ${fact}`).join('\n');
      const detailed = [concise, ...(summary.key_takeaways || []).map((fact: string) => `- ${fact}`)].join('\n\n');
      variants[`${version.language}:${version.level}`] = { ...version, concise, detailed };
      if (!summaries[version.language] || !version.level) summaries[version.language] = { concise, detailed };
    }
    return [{
      id: chapter.chapter_key, title: chapter.title, order: chapter.position, summaries,
      keyConcepts: (versions[0].concepts || []).map((concept: any) => concept.term),
      learningOutcomes: [], variants,
    }];
  });
  const levels = [...new Set(mapped.flatMap((chapter: any) => Object.values(chapter.variants)
    .map((variant: any) => variant.level).filter(Boolean)))];
  const languages = [...new Set(mapped.flatMap((chapter: any) => Object.keys(chapter.summaries)))];
  return NextResponse.json({ book: { ...toCatalogBook(book), languages: languages.length ? languages : book.languages, levels, chapters: mapped } });
}
