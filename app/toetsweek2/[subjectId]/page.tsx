'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, Eye } from 'lucide-react';
import { GlowLink } from '@/components/GlowLink';
import { ToetsweekMetalBg } from '@/components/ToetsweekMetalBg';
import { AppShell, PageHeader } from '@/components/AppShell';
import { useTranslation } from '@/lib/useTranslation';
import { getSubjectDutchName } from '@/lib/subject-i18n';
import type { TestWeekSubject } from '@/lib/testweek2';

export default function TestWeek2SubjectPage() {
  const params = useParams();
  const subjectId = decodeURIComponent(String(params.subjectId));
  const { t, currentLanguage } = useTranslation();
  const dateLocale = currentLanguage === 'nl' ? 'nl-NL' : 'en-US';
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
        compact
        title={displayName}
        description={
          subject?.testDate
            ? `${t('tw2_test_on')} ${new Date(`${subject.testDate}T12:00:00`).toLocaleDateString(dateLocale, { day: 'numeric', month: 'long' })}`
            : undefined
        }
        action={
          <Link
            href="/toetsweek2"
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
          <p className="text-sm text-muted-foreground">{t('tw2_not_found')}</p>
        ) : (
          <>
            {subject.subjectFiles.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
                  {t('tw2_subject_files')}
                </h2>
                <ul className="space-y-2">
                  {subject.subjectFiles.map((file) => (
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

            {subject.chapters.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {subject.chapters.map((chapter) => (
                  <GlowLink
                    key={chapter.id}
                    href={`/toetsweek2/${subject.id}/${chapter.id}`}
                    className="rounded-xl border border-border bg-card p-5"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{chapter.title}</div>
                      {chapter.description && (
                        <div className="mt-1 text-sm text-muted-foreground line-clamp-2">
                          {chapter.description}
                        </div>
                      )}
                    </div>
                  </GlowLink>
                ))}
              </div>
            )}
          </>
        )}
      </div>
      </ToetsweekMetalBg>
    </AppShell>
  );
}
