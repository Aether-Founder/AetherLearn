'use client';

import { useRef, useState } from 'react';
import { Upload, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { parseCardsFromText, parseImportFile, type ImportedCard } from '@/lib/study-import';
import { useTranslation } from '@/lib/useTranslation';

interface ImportPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (cards: ImportedCard[]) => void;
}

/**
 * Clean import dialog: paste text, upload .txt/.csv/.tsv, or .apkg (Anki).
 * Auto-detects separators; .apkg parses the SQLite collection directly.
 */
export function ImportPanel({ open, onOpenChange, onImport }: ImportPanelProps) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setText('');
    setError('');
    setBusy(false);
  };

  const handleClose = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleTextImport = () => {
    if (!text.trim()) return;
    const parsed = parseCardsFromText(text);
    if (parsed.length === 0) {
      setError(t('shell_import_empty', 'No cards found — check the format.'));
      return;
    }
    onImport(parsed);
    handleClose(false);
  };

  const handleFile = async (file: File) => {
    setBusy(true);
    setError('');
    try {
      const parsed = await parseImportFile(file);
      if (parsed.length === 0) {
        setError(t('shell_import_empty', 'No cards found — check the format.'));
        return;
      }
      onImport(parsed);
      handleClose(false);
    } catch {
      setError(t('shell_import_apkg_error', 'Could not read this file.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-xl" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t('shell_import_cards')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.csv,.tsv,.apkg,text/plain,text/csv"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) await handleFile(file);
            }}
          />
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              className="justify-center gap-2"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {t('shell_import_file', 'Upload .txt / .csv / .apkg')}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="justify-center gap-2"
              onClick={() => {
                setText(
                  'Mitochondria\tPowerhouse of the cell\nRibosome\tProtein synthesis\nNucleus\tContains DNA'
                );
              }}
            >
              <FileText className="h-4 w-4" />
              {t('shell_import_example', 'Insert example')}
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {t(
              'shell_import_hint',
              'One card per line: term, definition — tab, comma, semicolon or pipe separated. Anki .txt/.apkg and Quizlet CSV supported.'
            )}
          </p>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'Term = Definition\nTerm = Definition\nTerm = Definition'}
            rows={8}
            className="font-mono text-xs"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>
            {t('shell_cancel')}
          </Button>
          <Button onClick={handleTextImport} disabled={!text.trim() || busy}>
            {t('shell_import')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
