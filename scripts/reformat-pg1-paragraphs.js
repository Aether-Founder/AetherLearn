/**
 * Reformats every chapter of praktijkboek-gedragstherapie-1 so each
 * content line becomes its own markdown paragraph (blank line between
 * lines). Fixes wall-of-text rendering in the reader.
 * Applies to pages[].content and summaries.nl.detailed (kept identical).
 * Run: node scripts/reformat-pg1-paragraphs.js
 */
const fs = require('fs');
const path = require('path');

const BOOK_DIR = path.join(__dirname, '..', 'content', 'books', 'praktijkboek-gedragstherapie-1');
const file = path.join(BOOK_DIR, 'book.json');
const book = JSON.parse(fs.readFileSync(file, 'utf8'));

function reformat(text) {
  if (typeof text !== 'string') return text;
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .join('\n\n');
}

for (const chapter of book.chapters || []) {
  let changed = false;

  if (Array.isArray(chapter.pages)) {
    chapter.pages = chapter.pages.map((p) => {
      if (!Array.isArray(p.content)) return p;
      return {
        ...p,
        content: p.content.map((c) => {
          const next = reformat(c);
          if (next !== c) changed = true;
          return next;
        }),
      };
    });
  }

  const detailed = chapter.summaries?.nl?.detailed;
  if (typeof detailed === 'string') {
    const next = reformat(detailed);
    if (next !== detailed) {
      chapter.summaries.nl.detailed = next;
      changed = true;
    }
  }

  console.log(`${chapter.id}: ${changed ? 'reformatted' : 'unchanged'}`);
}

fs.writeFileSync(file, JSON.stringify(book, null, 2));
console.log('book.json updated');
