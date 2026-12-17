'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, Eye, Folder } from 'lucide-react';
import { GlowLink } from '@/components/GlowLink';
import { ToetsweekMetalBg } from '@/components/ToetsweekMetalBg';
import { AppShell, PageHeader } from '@/components/AppShell';
import { getSubjectDutchName } from '@/lib/subject-i18n';
import type { TestWeekSubject } from '@/lib/testweek2';

export default function TestWeek2SubjectPage() {
  const params = useParams();
  const subjectId = decodeURIComponent(String(params.subjectId));
  const dateLocale = 'nl-NL';
  const [subject, setSubject] = useState<TestWeekSubject | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch('/api/testweek2')
      .then((res) => (res.ok ? res.json() : { subjects: [] }))
      .then((data) => {
        const found = (data.subjects || []).find((s: TestWeekSubject) => s.id === subjectId);
        setSubject(found || null);
      })
      .catch(() => setSubject(null))
      .finally(() => setLoaded(true));
  }, [subjectId]);

  const displayName = subject
    ? getSubjectDutchName({ name: subject.name, slug: subject.slug, id: subject.id })
    : subjectId;

  return (
    <AppShell>
      <ToetsweekMetalBg>
      <PageHeader
        title={displayName}
        description={
          subject?.testDate
            ? `Toets op ${new Date(`${subject.testDate}T12:00:00`).toLocaleDateString(dateLocale, { day: 'numeric', month: 'long' })}`
            : undefined
        }
        action={
          <Link
            href="/exam/subjects"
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
        ) : !subject ? (
          <p className="text-sm text-muted-foreground">Niet gevonden.</p>
        ) : (
          <>
            {subject.chapters.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-semibold text-foreground">
                  Mappen
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {subject.chapters.map((chapter) => (
                    <GlowLink
                      key={chapter.id}
                      href={`/exam/subjects/${subject.id}/${chapter.id}`}
                      className="rounded-xl border border-border bg-card p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-semibold">
                          <Folder className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="truncate">{chapter.title}</span>
                        </div>
                        {chapter.description && (
                          <div className="mt-1 text-sm text-muted-foreground line-clamp-2">
                            {chapter.description}
                          </div>
                        )}
                      </div>
                    </GlowLink>
                  ))}
                </div>
              </section>
            )}

            {subject.subjectFiles.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-semibold text-foreground">
                  Vakbestanden
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {subject.subjectFiles.map((file) => (
                    <li
                      key={file.url}
                      className="inline-flex w-fit max-w-full items-center gap-1 rounded-lg border border-border bg-card px-3 py-2"
                    >
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="max-w-[16rem] truncate text-sm hover:underline"
                      >
                        {file.name}
                      </a>
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                        title="Voorbeeld"
                        aria-label="Voorbeeld"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={file.url}
                        download={file.name}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                        title="Downloaden"
                        aria-label="Downloaden"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
      </ToetsweekMetalBg>
    </AppShell>
  );
}
