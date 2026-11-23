'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, BookOpen, Download, Eye } from 'lucide-react';
import { GlowLink } from '@/components/GlowLink';
import { ToetsweekMetalBg } from '@/components/ToetsweekMetalBg';
import { AppShell, PageHeader } from '@/components/AppShell';
import { useTranslation } from '@/lib/useTranslation';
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
  const { t } = useTranslation();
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
        description={`${subjectName} • ${chapterTitle}`}
        action={
          <Link
            href={`/toetsweek2/${subjectId}/${chapterId}`}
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
          <p className="text-sm text-muted-foreground">{t('tw2_not_found')}</p>
        ) : (
          <>
            {paragraph.summary && (
              <section className="rounded-xl border border-border bg-card p-5">
                <h2 className="mb-2 text-sm font-semibold text-muted-foreground">
                  {t('tw2_summary')}
                </h2>
                <p className="text-sm leading-relaxed">{paragraph.summary}</p>
              </section>
            )}

            <section>
              <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
                {t('tw2_learnsets')}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <GlowLink
                  href={paragraph.learnUrl}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-semibold">
                      <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{t('tw2_open_lesson')}</span>
                    </div>
                  </div>
                </GlowLink>
                <GlowLink
                  href="/daily-quiz"
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-semibold">
                      <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{t('comp_daily_quiz')}</span>
                    </div>
                  </div>
                </GlowLink>
                {(chapter?.learnsets || []).map((set) => (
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

            {learnPages.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
                  {t('tw2_learnpages')}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {learnPages.map((page) => (
                    <GlowLink
                      key={page.id}
                      href={page.url}
                      className="rounded-xl border border-border bg-card p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-semibold">
                          <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="truncate">{page.title}</span>
                        </div>
                      </div>
                    </GlowLink>
                  ))}
                </div>
              </section>
            )}

            {paragraph.files.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
                  {t('tw2_files')}
                </h2>
                <ul className="space-y-2">
                  {paragraph.files.map((file) => (
                    <li
                      key={file.url}
                      className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-4 py-3"
                    >
                      <span className="text-sm">{file.name}</span>
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-xs hover:bg-accent"
                      >
                        <Eye className="h-3 w-3" /> {t('tw2_preview')}
                      </a>
                      <a
                        href={file.url}
                        download={file.name}
                        className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-xs hover:bg-accent"
                      >
                        <Download className="h-3 w-3" /> {t('tw2_download')}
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
