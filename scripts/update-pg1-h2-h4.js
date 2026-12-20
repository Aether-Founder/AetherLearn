/**
 * Injects user-provided summaries for H2, H3 and H4 into
 * content/books/praktijkboek-gedragstherapie-1/book.json.
 * Content is stored verbatim in pages[].content and summaries.nl.detailed;
 * concise gets a short one-line summary (same pattern as H1).
 * Run: node scripts/update-pg1-h2-h4.js
 */
const fs = require('fs');
const path = require('path');

const BOOK_DIR = path.join(__dirname, '..', 'content', 'books', 'praktijkboek-gedragstherapie-1');
const file = path.join(BOOK_DIR, 'book.json');
const book = JSON.parse(fs.readFileSync(file, 'utf8'));

const CHAPTERS = {
  'hoofdstuk-2': {
    file: 'pg1-h2.txt',
    concise:
      'De functieanalyse brengt in kaart waarom disfunctioneel gedrag optreedt en in stand blijft via de discriminatieve stimulus (Sd), de respons (R) en de stimulusreinforcer (Sr); interventies richten zich op de Sd, de R of de Sr.',
  },
  'hoofdstuk-3': {
    file: 'pg1-h3.txt',
    concise:
      'De betekenisanalyse verklaart disfunctionele emotionele reacties via klassieke conditionering: een geconditioneerde stimulus (CS) activeert een UCS/UCR-representatie en roept zo een emotionele respons (CR) op; interventies variëren van exposure en contraconditionering tot herevaluatie van het geheugenspoor.',
  },
  'hoofdstuk-4': {
    file: 'pg1-h4.txt',
    concise:
      'De holistische theorie verbindt levensloop, temperament en stress met de huidige klachten; het behandelplan volgt de empirische cyclus van hypothese, interventie en evaluatie, met terugvalpreventie via het signaleren van prodromen.',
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
