import fs from 'fs';
import path from 'path';

const CONTENT_DIR = path.join(process.cwd(), 'content');
const SUBJECTS_DIR = path.join(CONTENT_DIR, 'archive', 'subjects');
const TESTWEEK_DIR = path.join(CONTENT_DIR, 'archive', 'exam-week');
const OVERRIDES_FILE = path.join(CONTENT_DIR, 'archive', 'exam-week.json');
const LEARNPAGES_FILE = path.join(CONTENT_DIR, 'archive', 'exam-week', 'learnpages.json');
const FILES_DIR = path.join(process.cwd(), 'public', 'examweek-files');

// Subjects that never appear on /examweek.
const EXCLUDED_SUBJECT_IDS = new Set([
  'lichamelijke-opvoeding',
  'mentoraat',
  'decanaat',
]);

export interface TestWeekFile {
  name: string;
  url: string;
}

export interface TestWeekLearnSet {
  id: string;
  title: string;
  description?: string;
  url?: string;
}

export interface TestWeekLearnPage {
  id: string;
  title: string;
  url: string;
  chapterId?: string;
}

export interface TestWeekParagraph {
  id: string;
  number?: string;
  title: string;
  summary?: string;
  learnUrl?: string;
  files: TestWeekFile[];
}

export interface TestWeekChapter {
  id: string;
  title: string;
  description?: string;
  order: number;
  paragraphs: TestWeekParagraph[];
  learnsets: TestWeekLearnSet[];
}

export interface TestWeekSubject {
  id: string;
  name: string;
  slug: string;
  testDate?: string;
  subjectFiles: TestWeekFile[];
  learnPages: TestWeekLearnPage[];
  chapters: TestWeekChapter[];
}

export interface TestWeekOverride {
  testDate?: string;
  hidden?: boolean;
}

export interface TestWeekOverrides {
  subjects: Record<string, TestWeekOverride>;
}

export function readOverrides(): TestWeekOverrides {
  try {
    const data = JSON.parse(fs.readFileSync(OVERRIDES_FILE, 'utf-8'));
    return { subjects: data?.subjects ?? {} };
  } catch {
    return { subjects: {} };
  }
}

// TW2 learnpages: only pages generated from TOETSWEEK 2 source material
// (listed in content/archive/exam-week/learnpages.json). Old subject JSON content
// is intentionally excluded.
function readLearnPagesManifest(): Record<string, string[]> {
  try {
    const data = JSON.parse(fs.readFileSync(LEARNPAGES_FILE, 'utf-8'));
    return data?.subjects ?? {};
  } catch {
    return {};
  }
}

function findLearnPageFile(slug: string, pageId: string): string | null {
  const base = path.join(SUBJECTS_DIR, slug);
  const direct = path.join(base, `${pageId}.json`);
  if (fs.existsSync(direct)) return direct;
  try {
    for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const nested = path.join(base, entry.name, `${pageId}.json`);
      if (fs.existsSync(nested)) return nested;
    }
  } catch {
    // subject dir unreadable
  }
  return null;
}

function readLearnPageMeta(slug: string, pageId: string): { title: string; chapterId?: string } {
  const fallback = pageId.replace(/-/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  const file = findLearnPageFile(slug, pageId);
  if (!file) return { title: fallback };
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
    return {
      title: data?.siteMetadata?.title || data?.title || fallback,
      chapterId: typeof data?.chapterId === 'string' ? data.chapterId : undefined,
    };
  } catch {
    return { title: fallback };
  }
}

function listFiles(dir: string, baseUrl: string): TestWeekFile[] {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => ({ name: e.name, url: `${baseUrl}/${encodeURIComponent(e.name)}` }));
  } catch {
    return [];
  }
}

export function loadTestWeekSubjects(options?: { includeHidden?: boolean }): TestWeekSubject[] {
  const index = JSON.parse(fs.readFileSync(path.join(SUBJECTS_DIR, 'index.json'), 'utf-8'));
  const catalog: Array<{ id: string; name: string; slug?: string }> = index.subjects || [];
  const overrides = readOverrides();
  const learnPagesManifest = readLearnPagesManifest();

  const subjects: TestWeekSubject[] = [];

  for (const entry of catalog) {
    if (EXCLUDED_SUBJECT_IDS.has(entry.id)) continue;
    const override = overrides.subjects[entry.id] || {};
    if (override.hidden && !options?.includeHidden) continue;

    const chapters: TestWeekChapter[] = [];
    const subjectDir = path.join(TESTWEEK_DIR, entry.id);
    const chaptersDir = path.join(subjectDir, 'chapters');
    const scanContent = fs.existsSync(chaptersDir);

    if (scanContent) {
    for (const chapterEntry of fs.readdirSync(chaptersDir, { withFileTypes: true })) {
      if (!chapterEntry.isDirectory()) continue;
      const chapterDir = path.join(chaptersDir, chapterEntry.name);
      const chapterJsonPath = path.join(chapterDir, 'chapter.json');
      const paragraphsDir = path.join(chapterDir, 'paragraphs');
      if (!fs.existsSync(chapterJsonPath) || !fs.existsSync(paragraphsDir)) continue;

      let chapterTitle = chapterEntry.name;
      let chapterDescription: string | undefined;
      let chapterOrder = 999;
      try {
        const chapterJson = JSON.parse(fs.readFileSync(chapterJsonPath, 'utf-8'));
        chapterTitle = chapterJson.title || chapterTitle;
        chapterDescription = chapterJson.description;
        if (typeof chapterJson.order === 'number') chapterOrder = chapterJson.order;
      } catch {
        // keep defaults
      }

      const paragraphs: TestWeekParagraph[] = [];
      for (const paraFile of fs.readdirSync(paragraphsDir)) {
        if (!paraFile.endsWith('.json')) continue;
        try {
          const para = JSON.parse(fs.readFileSync(path.join(paragraphsDir, paraFile), 'utf-8'));
          const paraId = para.id || paraFile.replace(/\.json$/, '');
          const learnJsonPath = path.join(
            SUBJECTS_DIR,
            entry.slug || entry.id,
            'chapters',
            chapterEntry.name,
            'paragraphs',
            `${paraId}.json`
          );
          paragraphs.push({
            id: paraId,
            number: para.number,
            title: para.title || paraId,
            summary: para.goal || para.summary,
            learnUrl: fs.existsSync(learnJsonPath)
              ? `/subjects/${entry.id}/${chapterEntry.name}/${paraId}`
              : undefined,
            files: listFiles(
              path.join(FILES_DIR, entry.id, chapterEntry.name, paraId),
              `/examweek-files/${entry.id}/${chapterEntry.name}/${paraId}`
            ),
          });
        } catch {
          // skip unreadable paragraph
        }
      }

      paragraphs.sort((a, b) =>
        String(a.number || a.id).localeCompare(String(b.number || b.id), undefined, { numeric: true })
      );

      const learnsetsDir = path.join(chapterDir, 'learning-sets');
      const learnsets: TestWeekLearnSet[] = fs.existsSync(learnsetsDir)
        ? fs
            .readdirSync(learnsetsDir)
            .filter((f) => f.endsWith('.json'))
            .map((f) => {
              const id = f.replace(/\.json$/, '');
              let title = id;
              let description: string | undefined;
              let url: string | undefined;
              try {
                const data = JSON.parse(fs.readFileSync(path.join(learnsetsDir, f), 'utf-8'));
                title = data.title || title;
                description = data.description;
                url = data.url;
              } catch {
                // keep defaults
              }
              return { id, title, description, url };
            })
        : [];

      chapters.push({
        id: chapterEntry.name,
        title: chapterTitle,
        description: chapterDescription,
        order: chapterOrder,
        paragraphs,
        learnsets,
      });
    }
    }

    chapters.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'nl'));

    // JSON learn pages for this subject: ONLY pages generated from TW2
    // source material (manifest in content/archive/exam-week/learnpages.json).
    const slug = entry.slug || entry.id;
    const learnPages: TestWeekLearnPage[] = (learnPagesManifest[slug] || []).map((pageId) => {
      const meta = readLearnPageMeta(slug, pageId);
      return {
        id: pageId,
        title: meta.title,
        chapterId: meta.chapterId,
        url: `/subjects/${entry.id}/${pageId}`,
      };
    });

    subjects.push({
      id: entry.id,
      name: entry.name,
      slug,
      testDate: override.testDate || undefined,
      subjectFiles: listFiles(path.join(FILES_DIR, entry.id), `/examweek-files/${entry.id}`),
      learnPages,
      chapters,
    });
  }

  return subjects;
}

