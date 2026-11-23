'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, BookOpen, FileText } from 'lucide-react';
import { GlowLink } from '@/components/GlowLink';
import { ToetsweekMetalBg } from '@/components/ToetsweekMetalBg';
import { AppShell, PageHeader } from '@/components/AppShell';
import { useTranslation } from '@/lib/useTranslation';
import { getSubjectDutchName } from '@/lib/subject-i18n';
import type { TestWeekChapter, TestWeekSubject } from '@/lib/testweek2';

export default function TestWeek2ChapterPage() {
  const params = useParams();
  const subjectId = decodeURIComponent(String(params.subjectId));
  const chapterId = decodeURIComponent(String(params.chapterId));
  const { t } = useTranslation();
  const [subject, setSubject] = useState<TestWeekSubject | null>(null);
  const [chapter, setChapter] = useState<TestWeekChapter | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch('/api/testweek2')
      .then((res) => (res.ok ? res.json() : { subjects: [] }))
      .then((data) => {
        const found = (data.subjects || []).find((s: TestWeekSubject) => s.id === subjectId);
        setSubject(found || null);
        setChapter(found?.chapters.find((c: TestWeekChapter) => c.id === chapterId) || null);
      })
      .catch(() => {
        setSubject(null);
        setChapter(null);
      })
      .finally(() => setLoaded(true));
  }, [subjectId, chapterId]);

  const subjectName = subject
    ? getSubjectDutchName({ name: subject.name, slug: subject.slug, id: subject.id })
    : subjectId;

  const chapterDescription = [subjectName, chapter?.description].filter(Boolean).join(' • ');

  return (
    <AppShell>
      <ToetsweekMetalBg>
      <PageHeader
        title={chapter?.title || chapterId}
        description={chapterDescription || undefined}
        action={
          <Link
            href={`/toetsweek2/${subjectId}`}
            className="mt-2 p-2 text-sm text-muted-foreground hover:text-foreground transition-colors border border-border rounded-md hover:bg-secondary/50 flex-shrink-0 inline-flex items-center justify-center"
            title={t('tw2_back')}
            aria-label={t('tw2_back')}
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        }
        actionPosition="left"
      />

      <div className="pl-0 sm:pl-0 md:pl-12 lg:pl-12 xl:pl-12 space-y-6">
        {!loaded ? (
          <div className="border border-border rounded-lg overflow-hidden">
            <div className="bg-muted/50 px-4 py-3 border-b border-border">
              <div className="skeleton-line h-4 w-28" />
            </div>
            <div className="divide-y divide-border">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                  <div className="skeleton-line h-5 w-5 shrink-0 rounded" />
                  <div className="flex-1 space-y-1.5">
                    <div className="skeleton-line h-4 w-1/2" />
                    <div className="skeleton-line h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : !chapter ? (
          <p className="text-sm text-muted-foreground">{t('tw2_not_found')}</p>
        ) : (
          <>
            {chapter.paragraphs.length > 0 && (
              <div className="border border-border rounded-lg overflow-hidden">
                <div className="bg-muted/50 px-4 py-3 border-b border-border">
                  <span className="text-sm text-muted-foreground">
                    {chapter.paragraphs.length === 1
                      ? t('subject_paragraph_singular', undefined, { count: chapter.paragraphs.length })
                      : t('subject_paragraph_plural', undefined, { count: chapter.paragraphs.length })}
                  </span>
                </div>

                <div className="divide-y divide-border">
                  {chapter.paragraphs.map((paragraph) => (
                    <Link
                      key={paragraph.id}
                      href={`/toetsweek2/${subjectId}/${chapterId}/${paragraph.id}`}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                    >
                      <FileText className="h-5 w-5 text-primary" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">
                          {paragraph.number && (
                            <span className="mr-2 text-muted-foreground">{paragraph.number}</span>
                          )}
                          {paragraph.title}
                        </div>
                        <div className="text-sm text-muted-foreground">{paragraph.id}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {chapter.learnsets.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
                  {t('tw2_learnsets')}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {chapter.learnsets.map((set) => (
                    <GlowLink
                      key={set.id}
                      href={set.url || '/study-sets'}
                      className="rounded-xl border border-border bg-card p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-semibold">
                          <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="truncate">{set.title}</span>
                        </div>
                        {set.description && (
                          <div className="mt-1 text-sm text-muted-foreground line-clamp-2">
                            {set.description}
                          </div>
                        )}
                      </div>
                    </GlowLink>
                  ))}
                </div>
              </section>
            )}

            {subject && subject.learnPages.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
                  {t('tw2_learnpages')}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {subject.learnPages.map((page) => (
                    <GlowLink
                      key={page.id}
                      href={page.url}
                      className="rounded-xl border border-border bg-card p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-semibold">
                          <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="truncate">{page.title}</span>
                        </div>
                      </div>
                    </GlowLink>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
      </ToetsweekMetalBg>
    </AppShell>
  );
}
