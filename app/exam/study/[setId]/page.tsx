'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  StandaloneLearningPlatform,
  loadSets,
  saveSets,
  createId,
  type LocalStudySet,
} from '@/components/learning-platform/StandaloneLearningPlatform';
import type { ExamWeekStudySet } from '@/lib/examweek-study-sets';

export default function ExamWeekStudySetPage() {
  const params = useParams();
  const setId = decodeURIComponent(String(params.setId));

  const [remoteSet, setRemoteSet] = useState<ExamWeekStudySet | null>(null);
  const [localSetId, setLocalSetId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;

    fetch(`/api/examweek/study-set/${encodeURIComponent(setId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ExamWeekStudySet | null) => {
        if (!active) return;
        if (!data) {
          setMissing(true);
          setLoaded(true);
          return;
        }
        setRemoteSet(data);

        // Reuse the persisted local set (keeps progress) or create it once.
        const source = `tw2-${data.id}`;
        const existing = loadSets().find((s) => s.source === source);
        if (existing) {
          setLocalSetId(existing.id);
        } else {
          const now = new Date().toISOString();
          const set: LocalStudySet = {
            id: createId('set'),
            title: data.title,
            description: data.description,
            source,
            createdAt: now,
            updatedAt: now,
            cards: data.cards.map((card) => ({
              id: card.id,
              term: card.term,
              definition: card.definition,
              attempts: 0,
              correct: 0,
            })),
          };
          saveSets([set, ...loadSets()]);
          setLocalSetId(set.id);
        }
        setLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setMissing(true);
        setLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [setId]);

  const backHref = remoteSet
    ? `/exam/subjects/${remoteSet.subject}/${remoteSet.chapterId}`
    : '/exam/subjects';

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-6">
        <Link
          href={backHref}
          className="flex-shrink-0 rounded-md border border-border p-2 text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground"
          title="Terug"
          aria-label="Terug"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>

      {!loaded || !localSetId ? (
        <div className="py-20 text-center text-sm text-muted-foreground">
          {missing ? 'Niet gevonden.' : 'Leerset laden...'}
        </div>
      ) : (
        <StandaloneLearningPlatform
          key={localSetId}
          sourceSets={[]}
          autoSelectSetId={localSetId}
          hideNavbar={true}
        />
      )}
    </AppShell>
  );
}
