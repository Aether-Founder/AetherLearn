/**
 * Injects user-provided summaries for H8, H9 and H10 into
 * content/books/praktijkboek-gedragstherapie-1/book.json.
 * Text is stored verbatim; only markdown header styling is added:
 *   "Samenvatting HX - ..."        -> "# ..."
 *   "N. Section title"            -> "## ..."
 *   "Domein N: ..."               -> "### ..."
 *   "Label: definition..."        -> "**Label:** definition..."
 * Run: node scripts/update-pg1-h8-h10.js
 */
const fs = require('fs');
const path = require('path');

const BOOK_DIR = path.join(__dirname, '..', 'content', 'books', 'praktijkboek-gedragstherapie-1');
const file = path.join(BOOK_DIR, 'book.json');
const book = JSON.parse(fs.readFileSync(file, 'utf8'));

const CHAPTERS = {
  'hoofdstuk-8': {
    file: 'pg1-h8.txt',
    concise:
      'Schematherapie van Jeffrey Young: de vijf emotionele basisbehoeften, achttien vroege disfunctionele schema\'s in vijf domeinen, copingstrategieën en schemamodi, vier interventiecategorieën en de therapeut als good enough parent.',
  },
  'hoofdstuk-9': {
    file: 'pg1-h9.txt',
    concise:
      'Derde-golfgedragstherapie: mindfulness (aandachtsregulatie, decentreren, MBCT en MBSR) en Acceptance and Commitment Therapy met de zes Hexaflex-processen, kernmetaforen en de paradigmashift van inhouds- naar relationalisatieverandering.',
  },
  'hoofdstuk-10': {
    file: 'pg1-h10.txt',
    concise:
      'De therapeutische context: de werkalliantie en componenten, de Roos van Leary, alliantiebreuken en herstel, behandelaarvariabelen, stepped care en e-health, en het wettelijk en ethisch kader.',
  },
};

function styleMarkdown(text) {
  return text
    .split('\n')
    .map((line) => {
      if (/^Samenvatting H\d+\s*-/.test(line)) return `# ${line}`;
      if (/^\d+\.\s+\S/.test(line)) return `## ${line}`;
      if (/^Domein \d+:/.test(line)) return `### ${line}`;
      const m = line.match(/^([A-Z][^:\n]{2,100}?):(\s)/);
      if (m) return `**${m[1]}:**${m[2]}${line.slice(m[0].length)}`;
      return line;
    })
    .join('\n');
}

for (const [chapterId, { file: txtFile, concise }] of Object.entries(CHAPTERS)) {
  const chapter = book.chapters.find((c) => c.id === chapterId);
  if (!chapter) {
    console.error(`Chapter not found: ${chapterId}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(path.join(__dirname, txtFile), 'utf8');
  const plain = raw.replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').trim();
  const text = styleMarkdown(plain);

  chapter.pages = [{ pageNumber: 1, content: [text] }];
  chapter.summaries = chapter.summaries || {};
  chapter.summaries.nl = { concise, detailed: text };

  console.log(`${chapterId}: injected ${text.length} chars`);
}

fs.writeFileSync(file, JSON.stringify(book, null, 2));
console.log('book.json updated');
