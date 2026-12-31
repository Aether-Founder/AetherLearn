'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { StudyHubDetailPage } from '@/components/study-hub/SetDetailPage';
import { loadSets } from '@/components/study-hub/storage';
import type { LocalStudySet } from '@/components/study-hub/types';
import { useTranslation } from '@/lib/useTranslation';

export default function Page() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [set, setSet] = useState<LocalStudySet | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const found = loadSets().find((s) => s.id === params.id);
    setSet(found ?? null);
    setLoaded(true);
    if (!found) router.replace('/study-hub');
  }, [params.id, router]);

  if (!loaded || !set) {
    return (
      <AppShell>
        <div className="py-24 text-center text-sm text-muted-foreground">{t('common_loading', 'Loading…')}</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <StudyHubDetailPage set={set} />
    </AppShell>
  );
}
