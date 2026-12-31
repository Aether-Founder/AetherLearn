'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Trash2, Upload } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { loadSets, saveSets, createId } from '@/components/study-hub/storage';
import { ImportPanel } from '@/components/study-hub/ImportPanel';
import type { LocalCard, LocalStudySet } from '@/components/study-hub/types';
import { useTranslation } from '@/lib/useTranslation';
import type { ImportedCard } from '@/lib/study-import';

export default function Page() {
  const { t } = useTranslation();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [set, setSet] = useState<LocalStudySet | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [cards, setCards] = useState<LocalCard[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const found = loadSets().find((s) => s.id === params.id);
    if (found) {
      setSet(found);
      setTitle(found.title);
      setDescription(found.description ?? '');
      setCards(found.cards);
    }
    setLoaded(true);
  }, [params.id]);

  const persist = (next: LocalStudySet) => {
    const all = loadSets().map((s) => (s.id === next.id ? next : s));
    saveSets(all);
  };

  const updateCard = (index: number, patch: Partial<LocalCard>) => {
    setCards((prev) => {
      const next = prev.map((c, i) => (i === index ? { ...c, ...patch } : c));
      if (set) persist({ ...set, title, description, cards: next, updatedAt: new Date().toISOString() });
      return next;
    });
  };

  const addCard = () => {
    setCards((prev) => [
      ...prev,
      { id: createId('card'), term: '', definition: '', attempts: 0, correct: 0 },
    ]);
  };

  const removeCard = (index: number) => {
    setCards((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (set) persist({ ...set, title, description, cards: next, updatedAt: new Date().toISOString() });
      return next;
    });
  };

  const handleImport = (imported: ImportedCard[]) => {
    setCards((prev) => {
      const next = [
        ...prev,
        ...imported.map((c) => ({
          id: createId('card'),
          term: c.term,
          definition: c.definition,
          attempts: 0,
          correct: 0,
        })),
      ];
      if (set) persist({ ...set, title, description, cards: next, updatedAt: new Date().toISOString() });
      return next;
    });
  };

  const handleTitleBlur = () => {
    if (!set) return;
    persist({ ...set, title: title.trim() || set.title, description, cards, updatedAt: new Date().toISOString() });
  };

  if (!loaded) {
    return (
      <AppShell>
        <div className="py-24 text-center text-sm text-muted-foreground">{t('common_loading', 'Loading…')}</div>
      </AppShell>
    );
  }

  if (!set) {
    router.replace('/study-hub');
    return null;
  }

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <button
          onClick={() => router.push(`/study-hub/${set.id}`)}
          className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('set_back', 'All sets')}
        </button>

        <div className="mb-6 space-y-3">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
            placeholder={t('set_title')}
            className="font-display text-2xl font-semibold"
          />
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={handleTitleBlur}
            placeholder={t('set_description', 'Description (optional)')}
            rows={2}
            className="text-sm"
          />
        </div>

        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted-foreground">
            {t('subject_cards', undefined, { n: cards.filter((c) => c.term.trim() || c.definition.trim()).length })}
          </h2>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="mr-1.5 h-4 w-4" />
              {t('shell_import', 'Import')}
            </Button>
            <Button variant="outline" size="sm" onClick={addCard}>
              <Plus className="mr-1.5 h-4 w-4" />
              {t('set_add_card', 'Add card')}
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          {cards.map((card, index) => (
            <div key={card.id} className="flex gap-2 rounded-lg border border-border bg-card p-3">
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <Input
                  value={card.term}
                  onChange={(e) => updateCard(index, { term: e.target.value })}
                  placeholder={t('fc_front', 'Term / question')}
                  className="text-sm"
                />
                <Textarea
                  value={card.definition}
                  onChange={(e) => updateCard(index, { definition: e.target.value })}
                  placeholder={t('fc_back', 'Definition / answer')}
                  rows={1}
                  className="resize-none text-sm"
                />
              </div>
              <button
                onClick={() => removeCard(index)}
                className="self-start rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-destructive"
                aria-label={t('common_delete', 'Delete')}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>

        <ImportPanel open={importOpen} onOpenChange={setImportOpen} onImport={handleImport} />
      </div>
    </AppShell>
  );
}
