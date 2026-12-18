/**
 * Deterministic TW2 content builder.
 *
 * Reads declarative specs from content/archive/exam-week/specs/{subjectId}.json and
 * regenerates ALL generated content identically:
 *   - content/archive/exam-week/{subjectId}/chapters/**  (chapter.json, paragraphs, learning-sets)
 *   - public/examweek-files/{subjectId}/**      (copied source files)
 *   - content/archive/exam-week/{subjectId}/study-sets/{id}.json  (study sets parsed from .md files)
 *   - content/subjects/{subjectId}/{pageId}.json  (learnpage JSONs from .txt/.docx)
 *   - content/archive/exam-week/learnpages.json          (manifest of TW2 learnpages only)
 *
 * Usage:
 *   TW2_SRC="C:\path\to\source" node scripts/build-tw2.cjs
 * (defaults to the author's local TW2 folder)
 *
 * To add/change content: edit the spec JSON, re-run this script. Same spec +
 * same source always produces the same output.
 */
const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');

const SRC = process.env.TW2_SRC || 'C:\\Users\\Mohammed\\Documents\\2026-2027\\0. AA TW2';
const REPO = path.join(__dirname, '..');
const SPECS_DIR = path.join(REPO, 'content', 'archive', 'exam-week', 'specs');
const TW2_CONTENT = path.join(REPO, 'content', 'archive', 'exam-week');
const SUBJECTS_CONTENT = path.join(REPO, 'content', 'archive', 'subjects');
const TW2_FILES = path.join(REPO, 'public', 'examweek-files');
const MANIFEST_PATH = path.join(TW2_CONTENT, 'learnpages.json');

const slugify = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' en ').replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const exists = (p) => fs.existsSync(p);
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf-8'));
const writeJson = (p, data) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
};

let copied = 0, missing = [];

function copyFile(subjectId, relPath, destSub) {
  const src = path.join(SRC, relPath);
  const destDir = path.join(TW2_FILES, subjectId, destSub || '');
  const dest = path.join(destDir, path.basename(relPath));
  if (!exists(src)) { missing.push(`${subjectId}/${relPath}`); return; }
  fs.mkdirSync(destDir, { recursive: true });
  if (!exists(dest)) { fs.copyFileSync(src, dest); copied++; }
}

// ---------- learnpage converters ----------

// Normalize a heading: strip dashes, format "2.3 Title" / "2.3 – Title" -> "2.3 - Title".
function cleanHeading(title) {
  let t = String(title).trim().replace(/^-+|-+$/g, '').trim();
  const m = t.match(/^(\d+(?:\.\d+)*)\s*[-–—]?\s*(.+)$/);
  if (m) t = `${m[1]} - ${m[2].trim()}`;
  return t;
}

function uniqueId(base, used) {
  let id = base || 'sec';
  let n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  used.add(id);
  return id;
}

function txtToSections(text) {
  // NOTE: use [ \t] not \s* — \s matches newlines and glues a bare "---"
  // separator onto the following heading.
  const normalized = text.replace(/\r\n/g, '\n')
    .replace(/^---[ \t]*(.+?)[ \t]*---[ \t]*$/gm, '## $1')
    .replace(/^---[ \t]*$/gm, '');
  const sections = [];
  const usedIds = new Set();
  let title = null, lines = [];
  const flush = () => {
    const content = lines.join('\n').trim();
    if (!content) return;
    const clean = cleanHeading(title || 'Inleiding');
    const secId = uniqueId(slugify(clean), usedIds);
    sections.push({
      id: secId,
      title: clean,
      blocks: [{ id: `${secId}-content`, type: 'text', content }],
    });
  };
  for (const line of normalized.split('\n')) {
    const m = line.match(/^(#{1,2})\s+(.+)$/);
    const bold = line.match(/^\*\*(.+?)\*\*\s*$/);
    if (m) { flush(); title = m[2].trim(); lines = []; }
    else if (bold && /^(paragraaf|les|hoofdstuk|h\d+|sectie|deel)\b/i.test(bold[1]) && bold[1].length < 120) { flush(); title = bold[1].trim(); lines = []; }
    else lines.push(line);
  }
  flush();
  if (!sections.length) {
    sections.push({ id: 'inhoud', title: 'Inhoud', blocks: [{ id: 'inhoud-content', type: 'text', content: normalized.trim() }] });
  }
  return sections;
}

const decodeXml = (s) => s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&');

async function docxToSections(filePath) {
  const zip = await JSZip.loadAsync(fs.readFileSync(filePath));
  const xml = await zip.file('word/document.xml').async('string');
  const paragraphs = [];
  const paraRegex = /<w:p[\s>][\s\S]*?<\/w:p>/g;
  let m;
  while ((m = paraRegex.exec(xml))) {
    let text = '';
    const tokenRegex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>|<w:br\/>|<w:cr\/>/g;
    let t;
    while ((t = tokenRegex.exec(m[0]))) {
      if (t[1] !== undefined) text += decodeXml(t[1]);
      else if (t[0].startsWith('<w:tab')) text += '\t';
      else text += '\n';
    }
    if (text.trim()) paragraphs.push(text.trim());
  }
  const CHUNK = 50, sections = [];
  const usedIds = new Set();
  for (let i = 0; i < paragraphs.length; i += CHUNK) {
    const clean = cleanHeading(sections.length === 0 ? 'Inhoud' : `Deel ${sections.length + 1}`);
    const secId = uniqueId(slugify(clean), usedIds);
    sections.push({
      id: secId,
      title: clean,
      blocks: [{ id: `${secId}-content`, type: 'text', content: paragraphs.slice(i, i + CHUNK).join('\n\n') }],
    });
  }
  if (!sections.length) sections.push({ id: 'inhoud', title: 'Inhoud', blocks: [{ id: 'inhoud-content', type: 'text', content: '' }] });
  return sections;
}

async function buildLearnPage(subjectId, lp) {
  const srcPath = path.join(SRC, lp.src);
  if (!exists(srcPath)) { missing.push(`learnpage:${lp.src}`); return null; }
  const ext = path.extname(lp.src).toLowerCase();
  const sections = ext === '.docx' ? await docxToSections(srcPath) : txtToSections(fs.readFileSync(srcPath, 'utf-8'));
  const json = {
    id: lp.id, subject: lp.subject, chapterId: lp.chapter || undefined,
    siteMetadata: { title: lp.title, description: lp.description },
    summary: lp.description, contentFormat: 'textbook',
    defaultViewMode: 'simple', availableModes: ['simple', 'study', 'samenvatting', 'quiz'],
    showTimestamps: false, showExportButtons: false, showTranscriptExport: false,
    showAnkiExport: false, showFlashcardsExport: false, showCopyTranscript: false,
    buttons: [], sections,
  };
  const outDir = lp.dir ? path.join(SUBJECTS_CONTENT, subjectId, lp.dir) : path.join(SUBJECTS_CONTENT, subjectId);
  writeJson(path.join(outDir, `${lp.id}.json`), json);
  return lp.id;
}

// Parse a markdown word list ("term = definition" per line) into study cards.
function mdToCards(text) {
  const cards = [];
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim().replace(/^[-*]\s+/, '').replace(/^\d+[.)]\s+/, '');
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const term = line.slice(0, eq).trim();
    const definition = line.slice(eq + 1).trim();
    if (term && definition) cards.push({ term, definition });
  }
  return cards.map((c, i) => ({ id: `c-${i + 1}`, ...c }));
}

// ---------- main ----------

(async () => {
  if (!exists(SRC)) { console.error(`Source folder not found: ${SRC}\nSet TW2_SRC env var.`); process.exit(1); }
  const manifest = { subjects: {} };
  const specs = fs.readdirSync(SPECS_DIR).filter((f) => f.endsWith('.json')).sort();

  for (const specFile of specs) {
    const subjectId = specFile.replace(/\.json$/, '');
    const spec = readJson(path.join(SPECS_DIR, specFile));
    const srcDir = spec.sourceDir || subjectId;
    if (!exists(path.join(SRC, srcDir))) { console.log(`SKIP ${subjectId}: source dir "${srcDir}" missing`); continue; }
    const subjectName = spec.subjectName
      || subjectId.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

    // subject-level files
    for (const f of spec.subjectFiles || []) copyFile(subjectId, path.join(srcDir, f));

    // chapters + paragraphs + learnsets + files
    for (const ch of spec.chapters || []) {
      const chDir = path.join(TW2_CONTENT, subjectId, 'chapters', ch.id);
      writeJson(path.join(chDir, 'chapter.json'), { title: ch.title, order: ch.order ?? 999, description: ch.description });
      fs.mkdirSync(path.join(chDir, 'paragraphs'), { recursive: true });
      fs.mkdirSync(path.join(chDir, 'learning-sets'), { recursive: true });
      const chapterMdSets = [];
      for (const p of ch.paragraphs || []) {
        const pid = p.id || slugify(p.title);
        writeJson(path.join(chDir, 'paragraphs', `${pid}.json`), { id: pid, number: p.number, title: p.title });
        for (const f of p.files || []) {
          copyFile(subjectId, path.join(srcDir, f), path.join(ch.id, pid));
          if (/\.md$/i.test(f)) chapterMdSets.push({ file: f, pid, ptitle: p.title });
        }
      }
      // learnset buttons are only written when a spec explicitly defines one
      if (ch.learnset) writeJson(path.join(chDir, 'learning-sets', 'oefening.json'), { id: 'oefening', ...ch.learnset });

      // every .md paragraph file also becomes a study set (flashcards + study modes)
      for (const m of chapterMdSets) {
        const setId = slugify(`${subjectId}-${ch.id}-${m.pid}`);
        const srcPath = path.join(SRC, srcDir, m.file);
        const cards = exists(srcPath) ? mdToCards(fs.readFileSync(srcPath, 'utf-8')) : [];
        const title = `${ch.title} - ${m.ptitle}`;
        writeJson(path.join(TW2_CONTENT, subjectId, 'study-sets', `${setId}.json`), {
          id: setId,
          title,
          description: `${cards.length} kaarten`,
          subject: subjectId,
          subjectName,
          chapterId: ch.id,
          chapterTitle: ch.title,
          paragraphId: m.pid,
          cards,
        });
        writeJson(path.join(chDir, 'learning-sets', `${setId}.json`), {
          id: setId,
          title,
          description: `${cards.length} kaarten`,
          url: `/exam/study/${setId}`,
        });
      }
    }

    // learnpages (.txt / .docx) + manifest
    const pageIds = [];
    for (const lp of spec.learnpages || []) {
      const id = await buildLearnPage(subjectId, lp);
      if (id) pageIds.push(id);
    }
    if (pageIds.length) manifest.subjects[subjectId] = pageIds;

    console.log(`OK ${subjectId} (${srcDir}): ${spec.chapters?.length || 0} chapters, ${(spec.chapters || []).reduce((a, c) => a + (c.paragraphs || []).length, 0)} paragraphs, ${pageIds.length} learnpages`);
  }

  writeJson(MANIFEST_PATH, manifest);
  console.log(`\nCopied ${copied} files. Manifest: ${Object.keys(manifest.subjects).length} subjects with learnpages.`);
  if (missing.length) console.log('MISSING:\n' + missing.join('\n'));
})();
