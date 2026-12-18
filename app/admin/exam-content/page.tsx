'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Save, Eye, EyeOff } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/AppShell';
import { useTranslation } from '@/lib/useTranslation';
import { getSubjectDisplayName } from '@/lib/subject-i18n';
import type { TestWeekSubject, TestWeekOverrides } from '@/lib/examweek';

interface AdminData {
  subjects: TestWeekSubject[];
  overrides: TestWeekOverrides;
}

export default function AdminTestWeek2Page() {
  const { t, currentLanguage } = useTranslation();
  const [subjects, setSubjects] = useState<TestWeekSubject[]>([]);
  const [overrides, setOverrides] = useState<TestWeekOverrides>({ subjects: {} });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const response = await fetch('/api/admin/exam-content');
      if (response.ok) {
        const data: AdminData = await response.json();
        setSubjects(data.subjects || []);
        setOverrides(data.overrides || { subjects: {} });
      }
    } catch (error) {
      console.error('Error loading examweek admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateOverride = (subjectId: string, patch: { testDate?: string; hidden?: boolean }) => {
    setOverrides((prev) => ({
      subjects: {
        ...prev.subjects,
        [subjectId]: { ...prev.subjects[subjectId], ...patch },
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/admin/exam-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subjects: overrides.subjects }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to save');
      }
      alert(t('examweek_admin_saved'));
    } catch (error) {
      console.error('Error saving examweek overrides:', error);
      alert(t('admin_save_failed', undefined, { error: String(error) }));
    } finally {
      setSaving(false);
    }
  };

  const paragraphCount = (subject: TestWeekSubject) =>
    subject.chapters.reduce((sum, c) => sum + c.paragraphs.length, 0);

  return (
    <AppShell>
      <PageHeader
        title={t('examweek_admin_title')}
        description={t('examweek_admin_subtitle')}
      />

      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {t('examweek_admin_count', undefined, { count: subjects.length })}
        </p>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="mr-2 h-4 w-4" /> {saving ? t('saving') : t('save')}
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">{t('loading')}</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {subjects.map((subject) => {
            const override = overrides.subjects[subject.id] || {};
            const hidden = override.hidden === true;
            return (
              <Card key={subject.id} className={hidden ? 'opacity-60' : ''}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        {getSubjectDisplayName(
                          { name: subject.name, slug: subject.slug, id: subject.id },
                          currentLanguage
                        )}
                      </CardTitle>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {t('examweek_admin_elements_count', undefined, {
                          elements: subject.chapters.length,
                          paragraphs: paragraphCount(subject),
                        })}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => updateOverride(subject.id, { hidden: !hidden })}
                      title={hidden ? t('examweek_admin_show') : t('examweek_admin_hide')}
                    >
                      {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <label className="block text-xs text-muted-foreground">
                    {t('examweek_admin_test_date_label')}
                    <Input
                      type="date"
                      className="mt-1"
                      value={override.testDate || ''}
                      onChange={(e) =>
                        updateOverride(subject.id, { testDate: e.target.value || undefined })
                      }
                    />
                  </label>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
