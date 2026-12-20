/**
 * Injects user-provided summaries for H5, H6 and H7 into
 * content/books/praktijkboek-gedragstherapie-1/book.json.
 * Content is stored verbatim in pages[].content and summaries.nl.detailed;
 * concise gets a short one-line summary (same pattern as H1).
 * Run: node scripts/update-pg1-h5-h7.js
 */
const fs = require('fs');
const path = require('path');

const BOOK_DIR = path.join(__dirname, '..', 'content', 'books', 'praktijkboek-gedragstherapie-1');
const file = path.join(BOOK_DIR, 'book.json');
const book = JSON.parse(fs.readFileSync(file, 'utf8'));

const CHAPTERS = {
  'hoofdstuk-5': {
    file: 'pg1-h5.txt',
    concise:
      'Het hoofdstuk behandelt vier complementaire technieken: de zelfcontroleprocedure voor zelfsturing, dilemmacounseling voor ambivalentie, socialevaardigheidstraining voor interpersoonlijke competentie en relaxatietraining voor fysiologische regulatie.',
  },
  'hoofdstuk-6': {
    file: 'pg1-h6.txt',
    concise:
      'Technieken om emotionele betekenissen en traumatische herinneringen te veranderen: contraconditionering met imaginaire transformaties, het 7-stappenprotocol voor responscontraconditionering, COMET voor het zelfbeeld, gestructureerd schrijven met rituele afsluiting, en flashcards met gedragsexperimenten.',
  },
  'hoofdstuk-7': {
    file: 'pg1-h7.txt',
    concise:
      'De cognitieve therapie richt zich op het identificeren, uitdagen en herstructureren van dysfunctionele cognities via het informativerwerkingsmodel, de hiërarchie van denkniveaus, denkfouten, het achtkolommen-gedachtenschema, Socratische dialoog en gedragsexperimenten.',
  },
};

for (const [chapterId, { file: txtFile, concise }] of Object.entries(CHAPTERS)) {
  const chapter = book.chapters.find((c) => c.id === chapterId);
  if (!chapter) {
    console.error(`Chapter not found: ${chapterId}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(path.join(__dirname, txtFile), 'utf8');
  const text = raw.replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').trim();

  chapter.pages = [{ pageNumber: 1, content: [text] }];
  chapter.summaries = chapter.summaries || {};
  chapter.summaries.nl = { concise, detailed: text };

  console.log(`${chapterId}: injected ${text.length} chars`);
}

fs.writeFileSync(file, JSON.stringify(book, null, 2));
console.log('book.json updated');
