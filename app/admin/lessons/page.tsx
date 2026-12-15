'use client';

import { useState, useEffect } from 'react';
import { AppShell, PageHeader } from '@/components/AppShell';
import { useTranslation } from '@/lib/useTranslation';
import { useUser } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { Plus, Edit, Trash2, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

type Lesson = {
  id: string;
  title: string;
  description: string;
  subject: string;
  chapter: string;
  content: any;
  created_at: string;
  updated_at: string;
};

export default function AdminLessonsPage() {
  const { t } = useTranslation();
  const { user } = useUser();
  const router = useRouter();
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject: '',
    chapter: '',
    content: '',
  });

  // Check if user is admin (you can customize this logic)
  const isAdmin = user?.email === 'your-admin-email@example.com'; // Replace with your admin email

  useEffect(() => {
    if (!isAdmin) {
      router.push('/');
      return;
    }
    loadLessons();
  }, [isAdmin, router]);

  const loadLessons = async () => {
    try {
      const res = await fetch('/api/admin/lesson-entries');
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Failed to load lessons');
      setLessons(payload.lessons || []);
    } catch (error) {
      console.error('Failed to load lessons:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingLesson(null);
    setFormData({ title: '', description: '', subject: '', chapter: '', content: '' });
    setShowDialog(true);
  };

  const handleEdit = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setFormData({
      title: lesson.title,
      description: lesson.description,
      subject: lesson.subject,
      chapter: lesson.chapter,
      content: JSON.stringify(lesson.content, null, 2),
    });
    setShowDialog(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('admin_delete_lesson_confirm'))) return;

    try {
      const res = await fetch(`/api/admin/lesson-entries?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Delete failed');
      await loadLessons();
    } catch (error) {
      console.error('Failed to delete lesson:', error);
    }
  };

  const handleSave = async () => {
    try {
      const lessonData = {
        title: formData.title,
        description: formData.description,
        subject: formData.subject,
        chapter: formData.chapter,
        content: JSON.parse(formData.content),
      };

      const res = await fetch('/api/admin/lesson-entries', {
        method: editingLesson ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingLesson ? { id: editingLesson.id, ...lessonData } : lessonData),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Save failed');

      setShowDialog(false);
      await loadLessons();
    } catch (error) {
      console.error('Failed to save lesson:', error);
      alert(t('admin_save_failed_json'));
    }
  };

  if (!isAdmin) {
    return null;
  }

  return (
    <AppShell>
      <PageHeader
        title={t('admin_lessons_manage')}
        description={t('admin_lessons_manage_desc')}
        action={
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            {t('admin_new_lesson')}
          </Button>
        }
      />

      <div className="mt-10">
        {loading ? (
          <div className="text-center text-muted-foreground">{t('loading')}</div>
        ) : lessons.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-6 py-14 text-center">
            <p className="font-display text-xl font-semibold">{t('admin_no_lessons')}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {t('admin_no_lessons_desc')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {lessons.map((lesson) => (
              <div key={lesson.id} className="rounded-lg border border-border bg-card p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg font-semibold">{lesson.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{lesson.description}</p>
                    <div className="mt-2 flex gap-2 text-xs text-muted-foreground">
                      <span>{t('admin_subject')}: {lesson.subject}</span>
                      <span>•</span>
                      <span>{t('admin_chapter')}: {lesson.chapter}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(lesson)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDelete(lesson.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingLesson ? t('admin_edit_lesson') : t('admin_new_lesson')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium">{t('admin_lesson_title')}</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder={t('admin_lesson_title_placeholder')}
              />
            </div>
            <div>
              <label className="text-sm font-medium">{t('admin_description')}</label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder={t('admin_lesson_desc_placeholder')}
                rows={3}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="text-sm font-medium">{t('admin_subject')}</label>
                <Input
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  placeholder={t('admin_lesson_subject_placeholder')}
                />
              </div>
              <div>
                <label className="text-sm font-medium">{t('admin_chapter')}</label>
                <Input
                  value={formData.chapter}
                  onChange={(e) => setFormData({ ...formData, chapter: e.target.value })}
                  placeholder={t('admin_chapter_placeholder')}
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Content (JSON)</label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder='{"sections": [...], "blocks": [...]}'
                rows={10}
                className="font-mono text-xs"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {t('admin_json_hint')}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              <X className="mr-2 h-4 w-4" />
              {t('cancel')}
            </Button>
            <Button onClick={handleSave}>
              <Save className="mr-2 h-4 w-4" />
              {t('save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
