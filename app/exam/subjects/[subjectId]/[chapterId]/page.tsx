'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Folder } from 'lucide-react';
import { GlowLink } from '@/components/GlowLink';
import { ToetsweekMetalBg } from '@/components/ToetsweekMetalBg';
import { AppShell, PageHeader } from '@/components/AppShell';
import { getSubjectDutchName } from '@/lib/subject-i18n';
import type { TestWeekChapter, TestWeekSubject } from '@/lib/testweek2';

export default function TestWeek2ChapterPage() {
  const params = useParams();
  const subjectId = decodeURIComponent(String(params.subjectId));
  const chapterId = decodeURIComponent(String(params.chapterId));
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

  const chapterDescription = [subjectName, chapter?.description].filter(Boolean).join(' - ');
  const chapterLearnPages = (subject?.learnPages || []).filter(
    (p) => !p.chapterId || p.chapterId === chapterId
  );

  return (
    <AppShell>
      <ToetsweekMetalBg>
      <PageHeader
        title={chapter?.title || chapterId}
        description={chapterDescription || undefined}
        action={
          <Link
            href={`/exam/subjects/${subjectId}`}
            className="mt-2 p-2 text-sm text-muted-foreground hover:text-foreground transition-colors border border-border rounded-md hover:bg-secondary/50 flex-shrink-0 inline-flex items-center justify-center"
            title="Terug"
            aria-label="Terug"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        }
        actionPosition="left"
        bordered={false}
      />

      <div className="pl-0 sm:pl-0 md:pl-12 lg:pl-12 xl:pl-12 space-y-6">
        {!loaded ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="skeleton-line h-5 w-3/4" />
                <div className="skeleton-line mt-2 h-4 w-full" />
                <div className="skeleton-line mt-2 h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : !chapter ? (
          <p className="text-sm text-muted-foreground">Niet gevonden.</p>
        ) : (
          <>
            {chapter.paragraphs.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {chapter.paragraphs.map((paragraph) => (
                  <GlowLink
                    key={paragraph.id}
                    href={`/exam/subjects/${subjectId}/${chapterId}/${paragraph.id}`}
                    className="rounded-xl border border-border bg-card p-5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-semibold">
                        <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="truncate">
                          {paragraph.number && (
                            <span className="mr-2 text-muted-foreground">{paragraph.number}</span>
                          )}
                          {paragraph.title}
                        </span>
                      </div>
                    </div>
                  </GlowLink>
                ))}
              </div>
            )}

            {chapter.learnsets.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-semibold text-foreground">
                  Leersets
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {chapter.learnsets.map((set) => (
                    <GlowLink
                      key={set.id}
                      href={set.url || '/study-sets'}
                      className="rounded-xl border border-border bg-card p-5"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{set.title}</div>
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

            {chapterLearnPages.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-semibold text-foreground">
                  Leerpagina's
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {chapterLearnPages.map((page) => (
                    <GlowLink
                      key={page.id}
                      href={page.url}
                      className="rounded-xl border border-border bg-card p-5"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{page.title}</div>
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
