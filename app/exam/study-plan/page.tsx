'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/AppShell';
import { useTranslation } from '@/lib/useTranslation';
import { fetchTestItems } from '@/lib/cloud-sync';

interface StudyPlan {
  testId: string;
  dailyMinutes: number;
  prioritySubjects: string[];
  completedDays: number;
  totalDays: number;
}

interface PlanRow {
  plan: StudyPlan;
  subject?: string;
  date?: string;
}

export default function StudyPlanOverviewPage() {
  const { t, currentLanguage } = useTranslation();
  const dateLocale = currentLanguage === 'nl' ? 'nl-NL' : 'en-US';
  const [rows, setRows] = useState<PlanRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    const collect = (remote: PlanRow[]) => {
      // Merge localStorage plans that haven't synced yet.
      const byTestId = new Map(remote.map((row) => [row.plan.testId, row]));
      try {
        const plansRaw = localStorage.getItem('aether_study_plans');
        const localPlans: StudyPlan[] = plansRaw ? JSON.parse(plansRaw) : [];
        const testsRaw = localStorage.getItem('aether_tests');
        const tests = testsRaw ? JSON.parse(testsRaw) : [];
        for (const plan of localPlans) {
          if (byTestId.has(plan.testId)) continue;
          const test = tests.find((item: any) => item.id === plan.testId);
          byTestId.set(plan.testId, {
            plan,
            subject: test?.subject,
            date: test?.date,
          });
        }
      } catch {
        // localStorage unavailable — remote rows still render
      }
      return Array.from(byTestId.values());
    };

    fetchTestItems().then((items) => {
      if (!active) return;
      const remote: PlanRow[] = (items ?? [])
        .map((row) => {
          const plan = row?.data?.plan as StudyPlan | null;
          const test = row?.data?.test;
          if (!plan?.testId) return null;
          return { plan, subject: test?.subject, date: test?.date } as PlanRow;
        })
        .filter((row): row is PlanRow => row !== null);
      setRows(collect(remote));
      setLoaded(true);
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell>
      <PageHeader title={t('exam_study_plan')} description={t('exam_description')} />

      <div className="mx-auto mt-8 max-w-3xl">
        <Link href="/exam" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> {t('back')}
        </Link>

        {!loaded ? (
          <p className="text-sm text-muted-foreground">{t('loading')}</p>
        ) : rows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center">
            <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{t('exam_empty')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {rows.map(({ plan, subject, date }) => {
              const progress = plan.totalDays > 0 ? Math.round((plan.completedDays / plan.totalDays) * 100) : 0;
              return (
                <Link
                  key={plan.testId}
                  href={`/exam/${plan.testId}`}
                  className="block rounded-xl border border-border bg-card p-5 transition-colors hover:bg-secondary/30"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold">{subject ?? plan.testId}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                        {date && <span>{new Date(date).toLocaleDateString(dateLocale)}</span>}
                        <span>{t('exam_minutes_per_day', undefined, { n: plan.dailyMinutes })}</span>
                        {plan.prioritySubjects.length > 0 && (
                          <span>{plan.prioritySubjects.join(', ')}</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right text-sm text-muted-foreground">
                      {t('exam_days_count', undefined, { completed: plan.completedDays, total: plan.totalDays })}
                      <div className="mt-1 h-2 w-32 overflow-hidden rounded-full bg-secondary">
                        <div className="h-full bg-blue-500" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
