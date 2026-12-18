'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Calendar, Clock, Target, AlertTriangle, CheckCircle2, Trash2, BookOpen, MapPin, RefreshCw } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/useTranslation';
import { fetchTestItems, deleteTestItem, upsertTestItem } from '@/lib/cloud-sync';
import { buildStudyPlan, type StudyPlan } from '@/lib/study-plan';

interface Test {
  id: string;
  subject: string;
  date: string;
  time?: string;
  location?: string;
  type: 'normal' | 'retake' | 'exam';
  requiredGrade?: number;
  completed: boolean;
  actualGrade?: number;
}

export default function ExamDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { t, currentLanguage } = useTranslation();
  const dateLocale = currentLanguage === 'nl' ? 'nl-NL' : 'en-US';
  const examId = String(params.id);

  const [test, setTest] = useState<Test | null>(null);
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;

    const apply = (found: Test | null, foundPlan: StudyPlan | null) => {
      if (!active) return;
      setTest(found);
      setPlan(foundPlan);
      setMissing(!found);
      setLoaded(true);
    };

    // Remote first (test_items), localStorage as offline fallback.
    fetchTestItems().then((rows) => {
      const row = rows?.find(
        (r) => r?.id === examId || r?.data?.test?.id === examId
      );
      if (row?.data?.test) {
        apply(row.data.test, row.data.plan ?? null);
        return;
      }
      try {
        const stored = localStorage.getItem('aether_tests');
        const tests: Test[] = stored ? JSON.parse(stored) : [];
        const local = tests.find((item) => item.id === examId) ?? null;
        let localPlan: StudyPlan | null = null;
        if (local) {
          const plansRaw = localStorage.getItem('aether_study_plans');
          const plans: StudyPlan[] = plansRaw ? JSON.parse(plansRaw) : [];
          localPlan = plans.find((p) => p.testId === examId) ?? null;
        }
        apply(local, localPlan);
      } catch {
        apply(null, null);
      }
    });

    return () => {
      active = false;
    };
  }, [examId]);

  const handleDelete = async () => {
    if (!test) return;
    if (!window.confirm(t('testweekdetail_delete_confirm'))) return;
    await deleteTestItem(test.id);
    try {
      const stored = localStorage.getItem('aether_tests');
      const tests: Test[] = stored ? JSON.parse(stored) : [];
      localStorage.setItem('aether_tests', JSON.stringify(tests.filter((item) => item.id !== test.id)));
      const plansRaw = localStorage.getItem('aether_study_plans');
      const plans: StudyPlan[] = plansRaw ? JSON.parse(plansRaw) : [];
      localStorage.setItem('aether_study_plans', JSON.stringify(plans.filter((p) => p.testId !== test.id)));
    } catch {
      // local cleanup is best-effort
    }
    router.push('/exam');
  };

  const handleRegeneratePlan = () => {
    if (!test) return;
    const next = buildStudyPlan(test);
    if (!next) return;
    setPlan(next);
    try {
      const plansRaw = localStorage.getItem('aether_study_plans');
      const plans: StudyPlan[] = plansRaw ? JSON.parse(plansRaw) : [];
      const merged = [...plans.filter((p) => p.testId !== test.id), next];
      localStorage.setItem('aether_study_plans', JSON.stringify(merged));
    } catch {
      // local cleanup is best-effort
    }
    void upsertTestItem(test, next);
  };

  if (!loaded) {
    return (
      <AppShell>
        <div className="py-20 text-center text-sm text-muted-foreground">{t('loading')}</div>
      </AppShell>
    );
  }

  if (missing || !test) {
    return (
      <AppShell>
        <div className="mx-auto max-w-3xl px-4 pt-8">
          <Link href="/exam" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> {t('back')}
          </Link>
          <p className="mt-10 text-center text-muted-foreground">{t('exam_empty')}</p>
        </div>
      </AppShell>
    );
  }

  const today = new Date();
  const testDate = new Date(test.date);
  const daysUntil = Math.ceil((testDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const planProgress = plan && plan.totalDays > 0 ? plan.completedDays / plan.totalDays : 0;
  const readiness = test.completed && test.actualGrade !== undefined
    ? Math.min(100, (test.actualGrade / 10) * 100)
    : daysUntil <= 0
      ? 0
      : Math.round(planProgress * 50 + Math.min(1, daysUntil / 30) * 50);
  const riskLevel = test.completed
    ? 'low'
    : daysUntil < 7 && readiness < 50
      ? 'high'
      : daysUntil < 14 && readiness < 30 || readiness < 20
        ? 'high'
        : readiness < 50
          ? 'medium'
          : 'low';

  const typeColor =
    test.type === 'exam'
      ? 'text-red-500 bg-red-500/10'
      : test.type === 'retake'
        ? 'text-orange-500 bg-orange-500/10'
        : 'text-blue-500 bg-blue-500/10';

  return (
    <AppShell>
      <PageHeader
        title={test.subject}
        description={t('exam_description')}
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.push('/exam')}>
              {t('exam_edit_title')}
            </Button>
            <Button variant="outline" onClick={handleDelete}>
              <Trash2 className="mr-2 h-4 w-4" />
              {t('delete')}
            </Button>
          </div>
        }
        actionPosition="right"
      />

      <div className="mx-auto mt-8 max-w-3xl space-y-6">
        <Link href="/exam" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> {t('back')}
        </Link>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className={`font-display text-2xl font-semibold ${test.completed ? 'line-through text-muted-foreground' : ''}`}>
              {test.subject}
            </h2>
            <span className={`rounded px-2 py-0.5 text-xs font-medium ${typeColor}`}>
              {test.type === 'retake' ? t('exam_type_retake') : test.type === 'exam' ? t('exam_type_exam') : t('exam_type_normal')}
            </span>
            {test.requiredGrade && (
              <span className="text-sm text-muted-foreground">
                {t('exam_target', undefined, { grade: test.requiredGrade })}
              </span>
            )}
            {test.completed && (
              <span className="rounded bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-500">
                {t('completed')}
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              {new Date(test.date).toLocaleDateString(dateLocale)}
              {test.time && ` · ${test.time}`}
            </div>
            {test.location && (
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {test.location}
              </div>
            )}
            {daysUntil >= 0 && !test.completed && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {t('exam_days_until', undefined, { n: daysUntil })}
              </div>
            )}
            {test.completed && test.actualGrade !== undefined && (
              <div className="flex items-center gap-1">
                <Target className="h-4 w-4" />
                {test.actualGrade}/10
              </div>
            )}
          </div>
        </div>

        {!test.completed && (
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-medium">{t('exam_preparation')}</span>
              <span className="text-sm font-medium">{readiness}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className={`h-full transition-all ${readiness >= 80 ? 'bg-green-500' : readiness >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                style={{ width: `${readiness}%` }}
              />
            </div>
            <div className="mt-2 text-sm text-muted-foreground">
              {readiness >= 80 ? t('exam_status_ready') : readiness >= 50 ? t('exam_status_progress') : t('exam_status_not_ready')}
            </div>
          </div>
        )}

        {!test.completed && !plan && (
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium">
                <BookOpen className="h-4 w-4" /> {t('exam_study_plan')}
              </span>
              <Button type="button" variant="outline" size="sm" onClick={handleRegeneratePlan}>
                <RefreshCw className="mr-1 h-3.5 w-3.5" />
                {t('exam_generate_plan')}
              </Button>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{t('exam_no_plan')}</p>
          </div>
        )}

        {plan && !test.completed && (
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2 font-medium">
                <BookOpen className="h-4 w-4" /> {t('exam_study_plan')}
              </span>
              <span className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">
                  {t('exam_days_count', undefined, { completed: plan.completedDays, total: plan.totalDays })}
                </span>
                <Button type="button" variant="ghost" size="sm" onClick={handleRegeneratePlan}>
                  <RefreshCw className="mr-1 h-3.5 w-3.5" />
                  {t('exam_regenerate_plan')}
                </Button>
              </span>
            </div>
            <div className="text-sm text-muted-foreground">
              {t('exam_minutes_per_day', undefined, { n: plan.dailyMinutes })}
              {plan.prioritySubjects.length > 0 && ` · ${plan.prioritySubjects.join(', ')}`}
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full bg-blue-500 transition-all"
                style={{ width: `${plan.totalDays > 0 ? (plan.completedDays / plan.totalDays) * 100 : 0}%` }}
              />
            </div>
          </div>
        )}

        {!test.completed && (
          <div
            className={`rounded-xl border p-4 ${
              riskLevel === 'high'
                ? 'border-red-500/30 bg-red-500/10'
                : riskLevel === 'medium'
                  ? 'border-yellow-500/30 bg-yellow-500/10'
                  : 'border-green-500/30 bg-green-500/10'
            }`}
          >
            <div className="flex items-center gap-2 text-sm">
              {riskLevel === 'high' && <AlertTriangle className="h-4 w-4 text-red-500" />}
              {riskLevel === 'medium' && <AlertTriangle className="h-4 w-4 text-yellow-500" />}
              {riskLevel === 'low' && <CheckCircle2 className="h-4 w-4 text-green-500" />}
              <span className="font-medium">
                {riskLevel === 'high' ? t('exam_risk_high') : riskLevel === 'medium' ? t('exam_risk_medium') : t('exam_risk_low')}
              </span>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
