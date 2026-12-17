'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, Eye } from 'lucide-react';
import { GlowLink } from '@/components/GlowLink';
import { ToetsweekMetalBg } from '@/components/ToetsweekMetalBg';
import { AppShell, PageHeader } from '@/components/AppShell';
import { getSubjectDutchName } from '@/lib/subject-i18n';
import type {
  TestWeekChapter,
  TestWeekLearnPage,
  TestWeekParagraph,
  TestWeekSubject,
} from '@/lib/testweek2';

export default function TestWeek2ParagraphPage() {
  const params = useParams();
  const subjectId = decodeURIComponent(String(params.subjectId));
  const chapterId = decodeURIComponent(String(params.chapterId));
  const paragraphId = decodeURIComponent(String(params.paragraphId));
  const [paragraph, setParagraph] = useState<TestWeekParagraph | null>(null);
  const [chapter, setChapter] = useState<TestWeekChapter | null>(null);
  const [learnPages, setLearnPages] = useState<TestWeekLearnPage[]>([]);
  const [subjectName, setSubjectName] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch('/api/testweek2')
      .then((res) => (res.ok ? res.json() : { subjects: [] }))
      .then((data) => {
        const subject = (data.subjects || []).find(
          (s: TestWeekSubject) => s.id === subjectId
        );
        const chapter = subject?.chapters.find((c: TestWeekChapter) => c.id === chapterId);
        const para = chapter?.paragraphs.find((p: TestWeekParagraph) => p.id === paragraphId);
        setParagraph(para || null);
        setChapter(chapter || null);
        setLearnPages(subject?.learnPages || []);
        setChapterTitle(chapter?.title || chapterId);
        setSubjectName(
          subject
            ? getSubjectDutchName({ name: subject.name, slug: subject.slug, id: subject.id })
            : subjectId
        );
      })
      .catch(() => {
        setParagraph(null);
      })
      .finally(() => setLoaded(true));
  }, [subjectId, chapterId, paragraphId]);

  const paragraphTitle = paragraph
    ? `${paragraph.number ? `${paragraph.number} ` : ''}${paragraph.title}`
    : paragraphId;

  return (
    <AppShell>
      <ToetsweekMetalBg>
      <PageHeader
        title={paragraphTitle}
        description={`${subjectName} - ${chapterTitle}`}
        action={
          <Link
            href={`/exam/subjects/${subjectId}/${chapterId}`}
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
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="skeleton-line h-4 w-24" />
              <div className="skeleton-line mt-3 h-4 w-full" />
              <div className="skeleton-line mt-2 h-4 w-4/5" />
            </div>
            <div>
              <div className="skeleton-line mb-3 h-4 w-28" />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-border bg-card p-5"
                  >
                    <div className="skeleton-line h-5 w-3/4" />
                    <div className="skeleton-line mt-2 h-4 w-full" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : !paragraph ? (
          <p className="text-sm text-muted-foreground">Niet gevonden.</p>
        ) : (
          <>
            {paragraph.summary && (
              <section className="rounded-xl border border-border bg-card p-5">
                <h2 className="mb-2 text-lg font-semibold text-foreground">
                  Samenvatting
                </h2>
                <p className="text-sm leading-relaxed">{paragraph.summary}</p>
              </section>
            )}

            <section>
              <h2 className="mb-4 text-lg font-semibold text-foreground">
                Leersets
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {paragraph.learnUrl && (
                <GlowLink
                  href={paragraph.learnUrl}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">Les openen</div>
                  </div>
                </GlowLink>
                )}
                {(chapter?.learnsets || []).map((set) => (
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

            {learnPages.filter((p) => !p.chapterId || p.chapterId === chapter?.id).length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-semibold text-foreground">
                  Leerpagina's
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {learnPages
                    .filter((p) => !p.chapterId || p.chapterId === chapter?.id)
                    .map((page) => (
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

            {paragraph.files.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-semibold text-foreground">
                  Bestanden
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {paragraph.files.map((file) => (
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
