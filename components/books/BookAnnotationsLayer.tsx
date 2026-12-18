'use client';

// Book annotation layer: text-selection highlights (with optional note) and
// sticky notes, persisted per-user via lib/books/annotations.ts.
//
// Usage: render inside the reading view with a ref to the scrollable content
// container. The component wires mouseup selection -> popover, renders saved
// highlights into the DOM as <mark>, and provides a slide-over notes panel.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Highlighter, StickyNote, Trash2, X, PenLine } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import {
  HIGHLIGHT_COLORS,
  addHighlight,
  addNote,
  deleteHighlight,
  deleteNote,
  fetchHighlights,
  fetchNotes,
  type BookHighlight,
  type BookNote,
} from '@/lib/books/annotations';

interface Props {
  bookRowId: string | null;
  /** Ref to the element wrapping the rendered chapter text. */
  containerRef: RefObject<HTMLElement | null>;
  /** chapter.id -> human title, for the notes panel. */
  chapterTitles: Record<string, string>;
  /** Called when the user needs to sign in to save annotations. */
  onRequireAuth?: () => void;
}

interface SelectionState {
  text: string;
  chapterId: string | null;
  x: number;
  y: number;
}

function findChapterId(node: Node | null, chapterIds: Set<string>): string | null {
  let el = node instanceof Element ? node : node?.parentElement ?? null;
  while (el) {
    if (el.id && chapterIds.has(el.id)) return el.id;
    el = el.parentElement;
  }
  return null;
}

/** Wrap exact-match occurrences of highlight texts in <mark> inside container. */
function applyHighlights(container: HTMLElement, highlights: BookHighlight[]) {
  // Clear previous marks (unwrap)
  container.querySelectorAll('mark.book-hl').forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    parent.removeChild(mark);
    parent.normalize();
  });

  const byChapter = new Map<string | null, BookHighlight[]>();
  for (const h of highlights) {
    const list = byChapter.get(h.chapter_id) ?? [];
    list.push(h);
    byChapter.set(h.chapter_id, list);
  }

  for (const [chapterId, list] of byChapter) {
    // Scope marks to the chapter wrapper when possible.
    const scope: ParentNode = chapterId
      ? (container.querySelector(`[id="${CSS.escape(chapterId)}"]`) ?? container)
      : container;
    const scopeWalker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const scopeNodes: Text[] = [];
    let n = scopeWalker.nextNode();
    while (n) {
      scopeNodes.push(n as Text);
      n = scopeWalker.nextNode();
    }

    for (const h of list) {
      for (const tn of scopeNodes) {
        const idx = tn.data.indexOf(h.text);
        if (idx === -1) continue;
        const range = document.createRange();
        range.setStart(tn, idx);
        range.setEnd(tn, idx + h.text.length);
        const mark = document.createElement('mark');
        mark.className = 'book-hl';
        mark.dataset.hlId = h.id;
        mark.style.backgroundColor = h.color;
        mark.style.color = 'inherit';
        mark.style.borderRadius = '2px';
        mark.style.padding = '0 1px';
        try {
          range.surroundContents(mark);
        } catch {
          // Range spans element boundaries — skip visual mark, note stays in panel.
        }
        break; // one mark per highlight per node scan is enough for MVP
      }
    }
  }
}

export function BookAnnotationsLayer({ bookRowId, containerRef, chapterTitles, onRequireAuth }: Props) {
  const [highlights, setHighlights] = useState<BookHighlight[]>([]);
  const [notes, setNotes] = useState<BookNote[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteColor, setNoteColor] = useState(HIGHLIGHT_COLORS[0]);
  const [newNoteChapter, setNewNoteChapter] = useState<string>('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [authed, setAuthed] = useState<boolean | null>(null);

  const chapterIds = useRef(new Set(Object.keys(chapterTitles)));
  chapterIds.current = new Set(Object.keys(chapterTitles));

  // Auth + initial load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      const user = !!data?.user;
      setAuthed(user);
      if (user && bookRowId) {
        const [h, n] = await Promise.all([fetchHighlights(bookRowId), fetchNotes(bookRowId)]);
        if (!cancelled) {
          setHighlights(h);
          setNotes(n);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bookRowId]);

  // Re-apply marks when highlights or rendered content change
  useEffect(() => {
    if (!bookRowId || !containerRef.current || authed !== true) return;
    // Wait a tick for markdown render
    const t = setTimeout(() => {
      if (containerRef.current) applyHighlights(containerRef.current, highlights);
    }, 50);
    return () => clearTimeout(t);
  }, [highlights, bookRowId, authed, containerRef, chapterTitles]);

  // Selection listener
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onMouseUp = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.anchorNode) {
        setSelection(null);
        return;
      }
      const text = sel.toString().trim();
      if (text.length < 2 || text.length > 2000) {
        setSelection(null);
        return;
      }
      // Must be inside our container
      const anchorEl = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode.parentElement;
      if (!anchorEl || !container.contains(anchorEl)) {
        setSelection(null);
        return;
      }
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      setSelection({
        text,
        chapterId: findChapterId(sel.anchorNode, chapterIds.current),
        x: rect.left + rect.width / 2,
        y: rect.top,
      });
      setNoteText('');
    };

    const onSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) setSelection(null);
    };

    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('selectionchange', onSelectionChange);
    return () => {
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('selectionchange', onSelectionChange);
    };
  }, [containerRef]);

  const saveHighlight = useCallback(async () => {
    if (!selection || !bookRowId) return;
    if (authed !== true) {
      onRequireAuth?.();
      return;
    }
    const hl = await addHighlight(bookRowId, {
      chapterId: selection.chapterId,
      text: selection.text,
      color: noteColor,
      note: noteText,
    });
    if (hl) setHighlights((prev) => [...prev, hl]);
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }, [selection, bookRowId, authed, noteColor, noteText, onRequireAuth]);

  const saveNote = useCallback(async () => {
    if (!bookRowId || !newNoteContent.trim()) return;
    if (authed !== true) {
      onRequireAuth?.();
      return;
    }
    const note = await addNote(bookRowId, {
      chapterId: newNoteChapter || null,
      title: newNoteTitle,
      content: newNoteContent,
    });
    if (note) setNotes((prev) => [note, ...prev]);
    setNewNoteContent('');
    setNewNoteTitle('');
  }, [bookRowId, newNoteChapter, newNoteTitle, newNoteContent, authed, onRequireAuth]);

  const chapterTitle = (id: string | null) =>
    id ? (chapterTitles[id] ?? id) : 'Whole book';

  const annotationCount = highlights.length + notes.length;

  if (!bookRowId) return null;

  return (
    <>
      {/* Toolbar toggle */}
      <button
        type="button"
        onClick={() => setPanelOpen((o) => !o)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm shadow-lg hover:bg-secondary transition-colors"
        title="Highlights & notes"
      >
        <Highlighter className="h-4 w-4" />
        {annotationCount > 0 && (
          <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{annotationCount}</span>
        )}
      </button>

      {/* Selection popover */}
      {selection && (
        <div
          className="fixed z-50 w-72 rounded-lg border border-border bg-card p-3 shadow-xl"
          style={{
            left: Math.min(selection.x, (typeof window !== 'undefined' ? window.innerWidth : 1024) - 300),
            top: Math.max(8, selection.y - 8),
            transform: 'translate(-50%, -100%)',
          }}
        >
          <p className="mb-2 line-clamp-2 text-xs italic text-muted-foreground">“{selection.text.slice(0, 120)}”</p>
          <div className="mb-2 flex items-center gap-1.5">
            {HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNoteColor(c)}
                className={`h-5 w-5 rounded-full border-2 ${noteColor === c ? 'border-foreground' : 'border-transparent'}`}
                style={{ backgroundColor: c }}
                aria-label={`Highlight color ${c}`}
              />
            ))}
          </div>
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Add a note (optional)"
            className="mb-2 w-full rounded border border-border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={saveHighlight}
              className="flex-1 rounded bg-primary px-3 py-1.5 text-sm text-primary-foreground hover:opacity-90"
            >
              Highlight
            </button>
            <button
              type="button"
              onClick={() => setSelection(null)}
              className="rounded border border-border px-3 py-1.5 text-sm hover:bg-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Notes panel */}
      {panelOpen && (
        <div className="fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col border-l border-border bg-card shadow-2xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="font-semibold">Highlights & notes</h2>
            <button type="button" onClick={() => setPanelOpen(false)} className="p-1 hover:bg-secondary rounded">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* New sticky note */}
            <div className="rounded-lg border border-border bg-secondary/30 p-3 space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <StickyNote className="h-4 w-4" /> New note
              </div>
              <input
                type="text"
                value={newNoteTitle}
                onChange={(e) => setNewNoteTitle(e.target.value)}
                placeholder="Title (optional)"
                className="w-full rounded border border-border bg-background px-2 py-1.5 text-sm"
              />
              <select
                value={newNoteChapter}
                onChange={(e) => setNewNoteChapter(e.target.value)}
                className="w-full rounded border border-border bg-background px-2 py-1.5 text-sm"
              >
                <option value="">Whole book</option>
                {Object.entries(chapterTitles).map(([id, title]) => (
                  <option key={id} value={id}>{title}</option>
                ))}
              </select>
              <textarea
                value={newNoteContent}
                onChange={(e) => setNewNoteContent(e.target.value)}
                placeholder="Write your note…"
                rows={3}
                className="w-full rounded border border-border bg-background px-2 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={saveNote}
                disabled={!newNoteContent.trim()}
                className="flex w-full items-center justify-center gap-1.5 rounded bg-primary px-3 py-1.5 text-sm text-primary-foreground disabled:opacity-50"
              >
                <PenLine className="h-3.5 w-3.5" /> Save note
              </button>
            </div>

            {/* Highlights */}
            {highlights.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Highlights ({highlights.length})
                </h3>
                {highlights.map((h) => (
                  <div key={h.id} className="rounded-lg border border-border p-3 text-sm">
                    <div className="mb-1 flex items-start justify-between gap-2">
                      <mark style={{ backgroundColor: h.color }} className="rounded px-1 text-xs not-italic">
                        {chapterTitle(h.chapter_id)}
                      </mark>
                      <button
                        type="button"
                        onClick={() => {
                          deleteHighlight(h.id);
                          setHighlights((prev) => prev.filter((x) => x.id !== h.id));
                        }}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mb-1 text-xs italic text-muted-foreground">“{h.text.slice(0, 140)}”</p>
                    {h.note && <p className="whitespace-pre-wrap text-sm">{h.note}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Sticky notes */}
            {notes.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Notes ({notes.length})
                </h3>
                {notes.map((n) => (
                  <div key={n.id} className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">
                    <div className="mb-1 flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                        {n.title || chapterTitle(n.chapter_id)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          deleteNote(n.id);
                          setNotes((prev) => prev.filter((x) => x.id !== n.id));
                        }}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="whitespace-pre-wrap">{n.content}</p>
                  </div>
                ))}
              </div>
            )}

            {authed === false && (
              <p className="rounded border border-border bg-secondary/30 p-3 text-xs text-muted-foreground">
                Sign in to save highlights and notes to your account.
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
