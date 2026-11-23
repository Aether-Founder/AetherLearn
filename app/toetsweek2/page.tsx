'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { GlowLink } from '@/components/GlowLink';
import { ToetsweekMetalBg } from '@/components/ToetsweekMetalBg';
import { AppShell, PageHeader } from '@/components/AppShell';
import { useTranslation } from '@/lib/useTranslation';
import { getSubjectDutchName } from '@/lib/subject-i18n';
import type { TestWeekSubject } from '@/lib/testweek2';

const HIDDEN_KEY = 'aether_tw2_hidden_subjects';

function SkeletonCard() {
  return (
    <div className="flex min-h-[120px] flex-col items-center justify-center rounded-xl border border-border bg-card p-6">
      <div className="skeleton-line h-7 w-2/3" />
      <div className="skeleton-line mt-3 h-4 w-1/3" />
    </div>
  );
}

function loadHidden(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function TestWeek2Page() {
  const { t, currentLanguage } = useTranslation();
  const dateLocale = currentLanguage === 'nl' ? 'nl-NL' : 'en-US';
  const [subjects, setSubjects] = useState<TestWeekSubject[]>([]);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch('/api/testweek2')
      .then((res) => (res.ok ? res.json() : { subjects: [] }))
      .then((data) => setSubjects(data.subjects || []))
      .catch(() => setSubjects([]))
      .finally(() => setLoaded(true));
    setHiddenIds(loadHidden());
  }, []);

  const sorted = [...subjects].sort((a, b) => {
    const da = a.testDate || '9999-12-31';
    const db = b.testDate || '9999-12-31';
    return da.localeCompare(db);
  });

  const visible = showAll ? sorted : sorted.filter((s) => !hiddenIds.includes(s.id));

  const hideSubject = (id: string) => {
    setHiddenIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(HIDDEN_KEY, JSON.stringify(next));
      } catch {
        // storage unavailable
      }
      return next;
    });
  };

  const resetHidden = () => {
    setHiddenIds([]);
    setShowAll(false);
    try {
      localStorage.removeItem(HIDDEN_KEY);
    } catch {
      // storage unavailable
    }
  };

  const formatDate = (dateStr: string) =>
    new Date(`${dateStr}T12:00:00`).toLocaleDateString(dateLocale, {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
    });

  return (
    <AppShell>
      <ToetsweekMetalBg>
      <PageHeader
        title="Toetsweek 2"
        action={
          <Link
            href="/"
            className="mt-2 p-2 text-sm text-muted-foreground hover:text-foreground transition-colors border border-border rounded-md hover:bg-secondary/50 flex-shrink-0 inline-flex items-center justify-center"
            title={t('tw2_back')}
            aria-label={t('tw2_back')}
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
        }
        actionPosition="left"
      />

      <div className="mt-8">
        {!loaded ? (
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : visible.length === 0 ? null : (
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {visible.map((subject) => (
              <GlowLink
                key={subject.id}
                href={`/toetsweek2/${subject.id}`}
                onContextMenu={(e) => {
                  e.preventDefault();
                  hideSubject(subject.id);
                }}
                className="flex min-h-[120px] flex-col items-center justify-center rounded-xl border border-border bg-card p-6 text-center"
              >
                <h2 className="w-full truncate text-2xl font-semibold">
                  {getSubjectDutchName({
                    name: subject.name,
                    slug: subject.slug,
                    id: subject.id,
                  })}
                </h2>
                {subject.testDate && (
                  <p className="mt-2 inline-flex items-center gap-1 text-sm text-muted-foreground">
                    <CalendarDays className="h-4 w-4" />
                    {formatDate(subject.testDate)}
                  </p>
                )}
              </GlowLink>
            ))}
          </div>
        )}

        <div className="mt-10 flex items-center justify-center gap-8">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {t('tw2_show_all_subjects')}
          </button>
          <button
            type="button"
            onClick={resetHidden}
            className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            {t('tw2_reset_hidden_subjects')}
          </button>
        </div>
      </div>
      </ToetsweekMetalBg>
    </AppShell>
  );
}
