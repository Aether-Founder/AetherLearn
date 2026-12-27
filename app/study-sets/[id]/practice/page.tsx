'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  StandaloneLearningPlatform,
} from '@/components/learning-platform/StandaloneLearningPlatform';
import { getLearningSetById, type LearningSet } from '@/lib/learning-sets';
import { syncStudySetToPlatform } from '@/lib/study-set-platform-sync';
import { useTranslation } from '@/lib/useTranslation';
import { supabase } from '@/lib/supabase/client';

const GAME_MODES = ['match', 'blast', 'blocks', 'sprint', 'type-rush'];
const VALID_MODES = ['flashcards', 'learning', 'writing', 'multiple-choice', 'test', 'games', ...GAME_MODES];

export default function StudySetPracticePage() {
  const { t } = useTranslation();
  const params = useParams<{ id?: string | string[] }>();
  const id = Array.isArray(params?.id) ? params?.id[0] ?? '' : params?.id ?? '';

  const [remoteSet, setRemoteSet] = useState<LearningSet | null>(null);
  const [localSetId, setLocalSetId] = useState<string | null>(null);
  const [initialMode, setInitialMode] = useState<string | null>(null);
  const [initialGame, setInitialGame] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) {
      setLoaded(true);
      setMissing(true);
      return;
    }

    const modeParam = new URLSearchParams(window.location.search).get('mode');
    if (modeParam === 'games') {
      setInitialMode('games');
    } else if (modeParam && GAME_MODES.includes(modeParam)) {
      setInitialMode('games');
      setInitialGame(modeParam);
    } else {
      setInitialMode(modeParam && VALID_MODES.includes(modeParam) ? modeParam : null);
    }

    getLearningSetById(id)
      .then((result) => {
        if (!active) return;
        if (!result || result.cards.length === 0) {
          setMissing(true);
          setLoaded(true);
          return;
        }
        setRemoteSet(result);
        // Record recent practice without replacing the user's saved progress.
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
          void supabase.auth.getUser().then(async ({ data }) => {
            if (!data.user) return;
            await (supabase as any).from('study_set_progress').upsert({
              study_set_id: id, user_id: data.user.id, updated_at: new Date().toISOString(),
            }, { onConflict: 'study_set_id,user_id' });
          }).catch(() => {});
        }
        const platformId = syncStudySetToPlatform(result);
        if (!platformId) {
          setMissing(true);
        } else {
          setLocalSetId(platformId);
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
  }, [id]);

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-6">
        <Link
          href={`/study-sets/${id}`}
          className="flex-shrink-0 rounded-md border border-border p-2 text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground"
          title={t('set_back')}
          aria-label={t('set_back')}
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>

      {!loaded || !localSetId ? (
        <div className="py-20 text-center text-sm text-muted-foreground">
          {missing ? t('set_not_found') : t('set_loading')}
        </div>
      ) : (
        <StandaloneLearningPlatform
          key={localSetId}
          sourceSets={[]}
          autoSelectSetId={localSetId}
          initialMode={initialMode}
          initialGame={initialGame}
          hideNavbar={true}
        />
      )}
    </AppShell>
  );
}
