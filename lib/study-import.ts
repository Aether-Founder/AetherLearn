// Study-set import parsing: Anki text export (.txt) and Quizlet CSV export.
// Shared by the study-set editor import dialog.

export interface ImportedCard {
  term: string;
  definition: string;
}

const HEADER_WORDS = new Set([
  'word', 'term', 'front', 'question', 'prompt', 'begriff', 'term/front', 'term,definition',
]);
const HEADER_DEFS = new Set(['definition', 'back', 'answer', 'definitie', 'definition/back']);

/** Split one CSV-ish line respecting double quotes. */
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
    } else if (ch === delimiter) {
      out.push(cur);
      cur = '';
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

/**
 * Parse pasted or uploaded text into term/definition pairs.
 * Supports: Anki .txt export (tab-separated, #-comment headers),
 * Quizlet CSV export, and ; / , separated lists.
 */
export function parseCardsFromText(text: string): ImportedCard[] {
  const cards: ImportedCard[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    // Anki export metadata comments (#separator:tab, #html:true, ...)
    if (line.startsWith('#')) continue;

    let term = '';
    let definition = '';

    if (line.includes('\t')) {
      const parts = splitDelimited(line, '\t');
      term = parts[0]?.trim() || '';
      definition = parts.slice(1).join('\t').trim() || '';
    } else if (line.includes(';')) {
      const parts = splitDelimited(line, ';');
      term = parts[0]?.trim() || '';
      definition = parts.slice(1).join(';').trim() || '';
    } else if (line.includes(',')) {
      const parts = splitDelimited(line, ',');
      term = parts[0]?.trim() || '';
      definition = parts.slice(1).join(',').trim() || '';
    } else {
      term = line;
    }

    if (!term && !definition) continue;
    if (isHeaderLine(term, definition)) continue;

    cards.push({ term, definition });
  }

  return cards;
}
