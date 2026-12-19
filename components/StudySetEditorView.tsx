'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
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
import { supabase as browserClient } from '@/lib/supabase/client';
import { OfflineStorage, LocalStudySet, LocalCard } from '@/lib/offline/storage';
import {
  Plus,
  Trash2,
  GripVertical,
  ImageIcon,
  ArrowLeftRight,
  Search,
  Keyboard,
  X,
} from 'lucide-react';
import { useTranslation } from '@/lib/useTranslation';
import { parseCardsFromText } from '@/lib/study-import';

const supabase = browserClient as any;

export interface StudyCardItem {
  id: string;
  term: string;
  definition: string;
  imageUrl?: string;
}

export interface StudySetEditorViewProps {
  initialSetId?: string;
  initialTitle?: string;
  initialDescription?: string;
  initialIsPublic?: boolean;
  initialCards?: StudyCardItem[];
  onSaved?: (setId: string) => void;
  isModal?: boolean;
  onCancel?: () => void;
}

export function StudySetEditorView({
  initialSetId,
  initialTitle = '',
  initialDescription = '',
  initialIsPublic = false,
  initialCards = [],
  onSaved,
  isModal = false,
  onCancel,
}: StudySetEditorViewProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [isPublic, setIsPublic] = useState(initialIsPublic);
  const [cards, setCards] = useState<StudyCardItem[]>(() => {
    if (initialCards && initialCards.length > 0) return initialCards;
    return [
      { id: crypto.randomUUID(), term: '', definition: '' },
      { id: crypto.randomUUID(), term: '', definition: '' },
    ];
  });
  const [saving, setSaving] = useState(false);
  const [suggestionsEnabled, setSuggestionsEnabled] = useState(false);
  const [cardSearchQuery, setCardSearchQuery] = useState('');
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importText, setImportText] = useState('');
  const [importFieldSep, setImportFieldSep] = useState('auto');
  const [importFieldSepCustom, setImportFieldSepCustom] = useState('');
  const [importRowSep, setImportRowSep] = useState('auto');
  const [importRowSepCustom, setImportRowSepCustom] = useState('');
  const [showDiagramModal, setShowDiagramModal] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const dragIndexRef = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const draftKey = `aether-study-set-draft:${initialSetId || 'new'}`;

  useEffect(() => {
    if (initialTitle) setTitle(initialTitle);
    if (initialDescription) setDescription(initialDescription);
    if (initialIsPublic !== undefined) setIsPublic(initialIsPublic);
    if (initialCards && initialCards.length > 0) setCards(initialCards);
  }, [initialTitle, initialDescription, initialIsPublic, initialCards]);

  // Restore unsaved draft once on mount (survives alt-tab / browser close)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (typeof draft.title === 'string') setTitle(draft.title);
      if (typeof draft.description === 'string') setDescription(draft.description);
      if (typeof draft.isPublic === 'boolean') setIsPublic(draft.isPublic);
      if (Array.isArray(draft.cards) && draft.cards.length > 0) setCards(draft.cards);
    } catch {
      // corrupted draft — ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autosave draft locally (debounced) so nothing is lost before hitting Save
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          draftKey,
          JSON.stringify({ title, description, isPublic, cards, savedAt: Date.now() })
        );
      } catch {
        // storage full (e.g. large image dataURLs) — skip silently
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [title, description, isPublic, cards, draftKey]);

  const clearDraft = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch {}
  };

  const addCard = () => {
    setCards((prev) => [...prev, { id: crypto.randomUUID(), term: '', definition: '' }]);
  };

  const removeCard = (index: number) => {
    if (cards.length <= 1) {
      setCards([{ id: crypto.randomUUID(), term: '', definition: '' }]);
      return;
    }
    setCards((prev) => prev.filter((_, i) => i !== index));
  };

  const updateCard = (index: number, field: keyof StudyCardItem, value: string) => {
    setCards((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSwapAll = () => {
    setCards((prev) =>
      prev.map((card) => ({
        ...card,
        term: card.definition,
        definition: card.term,
      }))
    );
  };

  const handleCardDrop = (targetIndex: number) => {
    const from = dragIndexRef.current;
    dragIndexRef.current = null;
    setDragOverIndex(null);
    if (from === null || from === targetIndex) return;
    setCards((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const handleClearAll = () => {
    setCards([
      { id: crypto.randomUUID(), term: '', definition: '' },
      { id: crypto.randomUUID(), term: '', definition: '' },
    ]);
    setShowClearConfirm(false);
  };

  const handleImageUpload = (cardIndex: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        updateCard(cardIndex, 'imageUrl', result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImportTextParse = () => {
    if (!importText.trim()) return;
    const fieldSep =
      importFieldSep === 'custom' ? importFieldSepCustom.trim() : importFieldSep;
    const rowSep =
      importRowSep === 'custom' ? importRowSepCustom : importRowSep;
    const parsed = parseCardsFromText(importText, {
      fieldSeparator: fieldSep || 'auto',
      rowSeparator: rowSep || 'auto',
    });
    if (parsed.length === 0) return;

    const newCards: StudyCardItem[] = parsed.map((c) => ({
      id: crypto.randomUUID(),
      term: c.term,
      definition: c.definition,
    }));

    if (newCards.length > 0) {
      setCards((prev) => {
        const emptyFiltered = prev.filter((c) => c.term.trim() || c.definition.trim());
        return [...emptyFiltered, ...newCards];
      });
      setImportText('');
      setShowImportDialog(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      alert(t('shell_set_title_required'));
      return;
    }

    const validCards = cards.filter((c) => c.term.trim() || c.definition.trim());
    if (validCards.length === 0) {
      alert(t('shell_set_min_cards'));
      return;
    }

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        alert(t('shell_set_login_required'));
        setSaving(false);
        return;
      }

      const isOnline = navigator.onLine;
      const localCards: LocalCard[] = validCards.map((card) => ({
        question: card.term.trim(),
        answer: card.definition.trim(),
        tags: card.imageUrl ? ['image'] : undefined,
      }));

      const localStudySet: LocalStudySet = {
        id: initialSetId || crypto.randomUUID(),
        user_id: user.id,
        title: title.trim(),
        description: description.trim(),
        cards: localCards,
        subject: undefined,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        sync_status: isOnline ? 'synced' : 'pending',
        remote_id: initialSetId,
      };

      // Always save to offline storage first
      await OfflineStorage.saveStudySet(localStudySet);

      if (!isOnline) {
        alert(t('shell_set_saved_offline'));
        clearDraft();
        setSaving(false);
        if (onSaved && localStudySet.id) {
          onSaved(localStudySet.id);
        } else {
          router.push('/study-sets');
        }
        return;
      }

      // If online, sync to Supabase
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-');

      let targetSetId = initialSetId;

      if (initialSetId) {
        const { error: updateError } = await supabase
          .from('study_sets')
          .update({
            title: title.trim(),
            description: description.trim(),
            is_public: isPublic,
            updated_at: new Date().toISOString(),
          })
          .eq('id', initialSetId);

        if (updateError) throw updateError;

        await supabase.from('flashcards').delete().eq('study_set_id', initialSetId);

        const cardInserts = validCards.map((card, idx) => ({
          study_set_id: initialSetId,
          question: card.term.trim(),
          answer: card.definition.trim(),
          number: String(idx + 1),
          order_index: idx,
          metadata: card.imageUrl ? { imageUrl: card.imageUrl } : {},
        }));

        const { error: cardError } = await supabase.from('flashcards').insert(cardInserts);
        if (cardError) throw cardError;
      } else {
        const { data: newSet, error: insertError } = await supabase
          .from('study_sets')
          .insert({
            user_id: user.id,
            title: title.trim(),
            description: description.trim(),
            slug: slug || `set-${Date.now()}`,
            content_json: {},
            is_public: isPublic,
          })
          .select()
          .single();

        if (insertError) throw insertError;
        targetSetId = newSet.id;

        const cardInserts = validCards.map((card, idx) => ({
          study_set_id: newSet.id,
          question: card.term.trim(),
          answer: card.definition.trim(),
          number: String(idx + 1),
          order_index: idx,
          metadata: card.imageUrl ? { imageUrl: card.imageUrl } : {},
        }));

        const { error: cardError } = await supabase.from('flashcards').insert(cardInserts);
        if (cardError) throw cardError;

        // Update local storage with remote ID
        await OfflineStorage.markAsSynced('studySets', localStudySet.id!, newSet.id);
      }

      clearDraft();
      if (onSaved && targetSetId) {
        onSaved(targetSetId);
      } else {
        router.push('/study-sets');
      }
    } catch (err: any) {
      console.error('Failed to save deck:', err);
      alert(t('shell_save_failed', undefined, { message: err.message || t('shell_unknown_error') }));
    } finally {
      setSaving(false);
    }
  };

  const filteredCards = cards.filter((card) => {
    if (!cardSearchQuery.trim()) return true;
    const q = cardSearchQuery.toLowerCase();
    return card.term.toLowerCase().includes(q) || card.definition.toLowerCase().includes(q);
  });

  const content = (
    <div className="mx-auto max-w-5xl space-y-6 pb-20 pt-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-5">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {initialSetId ? t('shell_edit_set') : t('shell_new_set')}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {isModal && onCancel && (
            <Button variant="outline" onClick={onCancel} disabled={saving}>
              {t('shell_cancel')}
            </Button>
          )}
          <Button
            onClick={handleSave}
            disabled={saving || !title.trim()}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium px-6 py-2 rounded-lg"
          >
            {saving ? t('shell_saving') : initialSetId ? t('shell_update') : t('shell_create')}
          </Button>
        </div>
      </div>

      {/* Set Details Inputs */}
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm transition-all focus-within:border-primary/50">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('shell_title')}
            className="border-none bg-transparent text-lg font-medium placeholder:text-muted-foreground/60 focus-visible:ring-0 focus-visible:ring-offset-0 px-1 py-1"
          />
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm transition-all focus-within:border-primary/50">
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('shell_desc_placeholder')}
            rows={2}
            className="resize-none border-none bg-transparent text-sm placeholder:text-muted-foreground/60 focus-visible:ring-0 focus-visible:ring-offset-0 px-1 py-1"
          />
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border/50 py-3">
        {/* Left tools */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowImportDialog(true)}
            className="gap-1.5 text-xs font-medium border-border/70 bg-card hover:bg-secondary"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('shell_import')}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowDiagramModal(true)}
            className="gap-1.5 text-xs font-medium border-border/70 bg-card hover:bg-secondary"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('shell_add_diagram')}
          </Button>
        </div>

        {/* Right tools */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span>{t('shell_suggestions')}</span>
            <button
              type="button"
              role="switch"
              aria-checked={suggestionsEnabled}
              onClick={() => setSuggestionsEnabled(!suggestionsEnabled)}
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                suggestionsEnabled ? 'bg-blue-700' : 'bg-muted'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  suggestionsEnabled ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="h-4 w-px bg-border" />

          <div className="flex items-center gap-1">
            {showSearchInput ? (
              <div className="relative flex items-center">
                <Input
                  value={cardSearchQuery}
                  onChange={(e) => setCardSearchQuery(e.target.value)}
                  placeholder={t('shell_search_cards')}
                  className="h-8 w-40 text-xs pl-7 pr-7 border-border bg-card"
                  autoFocus
                />
                <Search className="absolute left-2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <button
                  type="button"
                  onClick={() => {
                    setCardSearchQuery('');
                    setShowSearchInput(false);
                  }}
                  className="absolute right-2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSearchInput(true)}
                title={t('nav_search')}
                className="grid h-8 w-8 place-items-center rounded-full bg-card border border-border/70 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <Search className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleSwapAll}
              title={t('shell_swap_terms')}
              className="grid h-8 w-8 place-items-center rounded-full bg-card border border-border/70 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowShortcutsModal(true)}
              title={t('shell_shortcuts')}
              className="grid h-8 w-8 place-items-center rounded-full bg-card border border-border/70 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Keyboard className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowClearConfirm(true)}
              title={t('shell_clear_cards')}
              className="grid h-8 w-8 place-items-center rounded-full bg-muted text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors shadow-sm"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Cards List Stack */}
      <div className="space-y-4">
        {filteredCards.map((card, index) => {
          const originalIndex = cards.findIndex((c) => c.id === card.id);
          const cardNum = originalIndex !== -1 ? originalIndex + 1 : index + 1;

          return (
            <div
              key={card.id}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverIndex !== originalIndex) setDragOverIndex(originalIndex);
              }}
              onDragLeave={() => {
                if (dragOverIndex === originalIndex) setDragOverIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleCardDrop(originalIndex);
              }}
              className={`group rounded-xl border bg-card p-4 shadow-sm transition-all ${
                dragOverIndex === originalIndex
                  ? 'border-primary/60 ring-2 ring-primary/30'
                  : 'border-border/70 hover:border-border'
              }`}
            >
              {/* Card Row Top Header */}
              <div className="flex items-center justify-between border-b border-border/40 pb-3 mb-4">
                <span className="text-sm font-semibold text-muted-foreground">{cardNum}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      dragIndexRef.current = originalIndex;
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(originalIndex));
                    }}
                    onDragEnd={() => {
                      dragIndexRef.current = null;
                      setDragOverIndex(null);
                    }}
                    className="text-muted-foreground/50 hover:text-muted-foreground cursor-grab active:cursor-grabbing"
                    title={t('shell_drag')}
                  >
                    <GripVertical className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCard(originalIndex)}
                    className="text-muted-foreground/50 hover:text-foreground transition-colors"
                    title={t('shell_remove')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Card Inputs Grid */}
              <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
                {/* Term Box */}
                <div className="space-y-1.5">
                  <div className="rounded-lg border border-border/60 bg-background/50 p-3 min-h-[85px] transition-all focus-within:border-primary/50 focus-within:bg-background">
                    <Textarea
                      value={card.term}
                      onChange={(e) => updateCard(originalIndex, 'term', e.target.value)}
                      placeholder={t('shell_term_placeholder')}
                      rows={2}
                      className="w-full resize-none border-none bg-transparent p-0 text-sm placeholder:text-muted-foreground/50 focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                  </div>
                  <p className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase px-1">
                    {t('lp_term')}
                  </p>
                </div>

                {/* Definition Box */}
                <div className="space-y-1.5">
                  <div className="rounded-lg border border-border/60 bg-background/50 p-3 min-h-[85px] transition-all focus-within:border-primary/50 focus-within:bg-background">
                    <Textarea
                      value={card.definition}
                      onChange={(e) => updateCard(originalIndex, 'definition', e.target.value)}
                      placeholder={t('shell_def_placeholder')}
                      rows={2}
                      className="w-full resize-none border-none bg-transparent p-0 text-sm placeholder:text-muted-foreground/50 focus-visible:ring-0 focus-visible:ring-offset-0"
                    />
                  </div>
                  <p className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase px-1">
                    {t('lp_definition')}
                  </p>
                </div>

                {/* Image Upload Area */}
                <div className="flex flex-col justify-start">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    ref={(el) => {
                      fileInputRefs.current[card.id] = el;
                    }}
                    onChange={(e) => handleImageUpload(originalIndex, e)}
                  />

                  {card.imageUrl ? (
                    <div className="relative group/img h-[85px] w-[95px] rounded-lg border border-border overflow-hidden bg-background">
                      <img
                        src={card.imageUrl}
                        alt="Card image"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => updateCard(originalIndex, 'imageUrl', '')}
                        className="absolute top-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-white hover:bg-red-600 transition-colors"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRefs.current[card.id]?.click()}
                      className="flex h-[85px] w-[95px] flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-background/80 hover:text-foreground transition-all"
                    >
                      <ImageIcon className="h-5 w-5 stroke-[1.5]" />
                      <span className="text-[11px] font-medium">{t('shell_image')}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Card Button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={addCard}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card p-6 text-sm font-semibold text-foreground hover:border-primary/50 hover:bg-card transition-all shadow-sm group"
        >
          <Plus className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" />
          <span>{t('shell_add_card')}</span>
        </button>
      </div>

      {/* Import Modal */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="max-w-xl" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t('shell_import_cards')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-xs text-muted-foreground">
              {t('shell_import_desc')}
            </p>
            <div className="flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-secondary transition-colors">
                <input
                  type="file"
                  accept=".txt,.csv,text/plain,text/csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setImportText(await file.text());
                    e.target.value = '';
                  }}
                />
                {t('shell_import_file', 'Upload .txt / .csv')}
              </label>
              <span className="text-[11px] text-muted-foreground">
                {t('shell_import_formats', 'Anki & Quizlet: export as Text (.txt) or CSV, then paste or upload. For .apkg, use Anki → File → Export → Notes in Plain Text.')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  {t('shell_import_field_sep', 'Term ↔ definition separator')}
                </label>
                <select
                  value={importFieldSep}
                  onChange={(e) => setImportFieldSep(e.target.value)}
                  className="h-8 w-full rounded-md border border-border bg-card px-2 text-xs"
                >
                  <option value="auto">{t('shell_import_sep_auto', 'Auto-detect')}</option>
                  <option value={'\t'}>{t('shell_import_sep_tab', 'Tab')}</option>
                  <option value=";">{t('shell_import_sep_semicolon', 'Semicolon (; )')}</option>
                  <option value=",">{t('shell_import_sep_comma', 'Comma (, )')}</option>
                  <option value="=">{t('shell_import_sep_equals', 'Equals (=)')}</option>
                  <option value="|">{t('shell_import_sep_pipe', 'Pipe (|)')}</option>
                  <option value="::">::</option>
                  <option value="custom">{t('shell_import_sep_custom', 'Custom…')}</option>
                </select>
                {importFieldSep === 'custom' && (
                  <Input
                    value={importFieldSepCustom}
                    onChange={(e) => setImportFieldSepCustom(e.target.value)}
                    placeholder={t('shell_import_sep_custom_ph', 'e.g. => or ---')}
                    className="h-7 text-xs"
                  />
                )}
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  {t('shell_import_row_sep', 'New card separator')}
                </label>
                <select
                  value={importRowSep}
                  onChange={(e) => setImportRowSep(e.target.value)}
                  className="h-8 w-full rounded-md border border-border bg-card px-2 text-xs"
                >
                  <option value="auto">{t('shell_import_row_auto', 'Each new line')}</option>
                  <option value={'\n\n'}>{t('shell_import_row_blank', 'Blank line')}</option>
                  <option value="|">{t('shell_import_row_pipe', 'Pipe (|) — single line')}</option>
                  <option value="custom">{t('shell_import_sep_custom', 'Custom…')}</option>
                </select>
                {importRowSep === 'custom' && (
                  <Input
                    value={importRowSepCustom}
                    onChange={(e) => setImportRowSepCustom(e.target.value)}
                    placeholder={t('shell_import_sep_custom_ph', 'e.g. => or ---')}
                    className="h-7 text-xs"
                  />
                )}
              </div>
            </div>
            <Textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={`Term = Definition\nTerm = Definition\nTerm = Definition`}
              rows={8}
              className="font-mono text-xs"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportDialog(false)}>
              {t('shell_cancel')}
            </Button>
            <Button onClick={handleImportTextParse} disabled={!importText.trim()}>
              {t('shell_import')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diagram Modal */}
      <Dialog open={showDiagramModal} onOpenChange={setShowDiagramModal}>
        <DialogContent className="max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t('shell_add_diagram')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              {t('shell_diagram_desc')}
            </p>
            <div className="flex items-center justify-center border-2 border-dashed border-border rounded-lg p-8">
              <div className="text-center">
                <ImageIcon className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">{t('shell_upload_image_click')}</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDiagramModal(false)}>
              {t('shell_cancel')}
            </Button>
            <Button onClick={() => setShowDiagramModal(false)}>{t('add')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Shortcuts Modal */}
      <Dialog open={showShortcutsModal} onOpenChange={setShowShortcutsModal}>
        <DialogContent className="max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t('shell_shortcuts_title')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-3 text-xs">
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">{t('shell_next_field')}</span>
              <kbd className="rounded bg-muted px-2 py-0.5 font-mono text-[10px]">Tab</kbd>
            </div>
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">{t('shell_prev_field')}</span>
              <kbd className="rounded bg-muted px-2 py-0.5 font-mono text-[10px]">Shift + Tab</kbd>
            </div>
            <div className="flex justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">{t('shell_swap_term_def')}</span>
              <kbd className="rounded bg-muted px-2 py-0.5 font-mono text-[10px]">Alt + S</kbd>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowShortcutsModal(false)}>{t('shell_close')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clear Confirm Modal */}
      <Dialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
        <DialogContent className="max-w-md" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t('shell_clear_cards_title')}</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground py-2">
            {t('shell_clear_cards_desc')}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowClearConfirm(false)}>
              {t('shell_cancel')}
            </Button>
            <Button variant="destructive" onClick={handleClearAll}>
              {t('shell_clear')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  if (isModal) {
    return content;
  }

  return <AppShell>{content}</AppShell>;
}
