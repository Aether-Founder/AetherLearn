/**
 * Injects user-provided markdown for H1 and H2 into
 * content/books/praktijkboek-gedragstherapie-1/book.json
 * (markdown stored verbatim in pages[].content and summaries.nl.detailed).
 * Run: node scripts/update-pg1-h1-h2.js
 */
const fs = require('fs');
const path = require('path');

const BOOK_DIR = path.join(__dirname, '..', 'content', 'books', 'praktijkboek-gedragstherapie-1');
const file = path.join(BOOK_DIR, 'book.json');
const book = JSON.parse(fs.readFileSync(file, 'utf8'));

const CHAPTERS = {
  'hoofdstuk-1': 'pg1-h1.md',
  'hoofdstuk-2': 'pg1-h2.md',
};

for (const [chapterId, txtFile] of Object.entries(CHAPTERS)) {
  const chapter = book.chapters.find((c) => c.id === chapterId);
  if (!chapter) {
    console.error(`Chapter not found: ${chapterId}`);
    process.exit(1);
  }

  const text = fs
    .readFileSync(path.join(__dirname, txtFile), 'utf8')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim();

  chapter.pages = [{ pageNumber: 1, content: [text] }];
  chapter.summaries = chapter.summaries || {};
  chapter.summaries.nl = chapter.summaries.nl || {};
  chapter.summaries.nl.detailed = text;

  console.log(`${chapterId}: injected ${text.length} chars`);
}

fs.writeFileSync(file, JSON.stringify(book, null, 2));
console.log('book.json updated');
