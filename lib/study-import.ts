// Study-set import parsing: Anki text export (.txt) and Quizlet CSV export.
// Shared by the study-set editor import dialog.

export interface ImportedCard {
  term: string;
  definition: string;
}

export interface ImportParseOptions {
  /** Separator between term and definition. 'auto' detects tab/;/comma per line. */
  fieldSeparator?: string;
  /** Separator between cards. 'auto' splits on newlines; anything else is a literal string. */
  rowSeparator?: string;
}

const HEADER_WORDS = new Set([
  'word', 'term', 'front', 'question', 'prompt', 'begriff', 'term/front', 'term,definition',
]);
const HEADER_DEFS = new Set(['definition', 'back', 'answer', 'definitie', 'definition/back']);

/** Split one line respecting double quotes; delimiter may be multi-char. */
function splitDelimited(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (delimiter.length > 0 && line.startsWith(delimiter, i)) {
      out.push(cur);
      cur = '';
      i += delimiter.length - 1;
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function isHeaderLine(term: string, definition: string): boolean {
  const t = term.trim().toLowerCase();
  const d = definition.trim().toLowerCase();
  return (
    (HEADER_WORDS.has(t) && HEADER_DEFS.has(d)) ||
    (t === 'word' && d === 'definition') ||
    (t === 'term' && d === 'definition') ||
    (t === 'front' && d === 'back')
  );
}

/** Resolve the effective field separator: explicit option, else auto-detect. */
function resolveFieldSeparator(line: string, option?: string): string | null {
  if (option && option !== 'auto') return option;
  if (line.includes('\t')) return '\t';
  if (line.includes(';')) return ';';
  if (line.includes(',')) return ',';
  if (line.includes('=')) return '=';
  return null;
}

/**
 * Parse pasted or uploaded text into term/definition pairs.
 * Supports: Anki .txt export (tab-separated, #-comment headers),
 * Quizlet CSV export, and ; / , / custom separated lists.
 * `options.fieldSeparator` / `options.rowSeparator` override auto-detection;
 * pass 'auto' or omit for default behavior.
 */
export function parseCardsFromText(text: string, options?: ImportParseOptions): ImportedCard[] {
  const cards: ImportedCard[] = [];
  const rowSep =
    options?.rowSeparator && options.rowSeparator !== 'auto' && options.rowSeparator !== ''
      ? options.rowSeparator
      : '\n';

  const rawLines =
    rowSep === '\n' ? text.split(/\r?\n/) : text.split(rowSep);

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;
    // Anki export metadata comments (#separator:tab, #html:true, ...)
    if (line.startsWith('#')) continue;

    let term = '';
    let definition = '';

    const sep = resolveFieldSeparator(line, options?.fieldSeparator);
    if (sep) {
      const parts = splitDelimited(line, sep);
      term = parts[0]?.trim() || '';
      definition = parts.slice(1).join(sep).trim() || '';
    } else {
      term = line;
    }

    if (!term && !definition) continue;
    if (isHeaderLine(term, definition)) continue;

    cards.push({ term, definition });
  }

  return cards;
}
