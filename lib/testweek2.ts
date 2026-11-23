import fs from 'fs';
import path from 'path';
import {
  getLocalContentForSubject,
  listContentPagesForSubject,
} from '@/lib/json-content-pages';

const CONTENT_DIR = path.join(process.cwd(), 'content');
const SUBJECTS_DIR = path.join(CONTENT_DIR, 'subjects');
const TESTWEEK_DIR = path.join(CONTENT_DIR, 'toetsweek2');
const OVERRIDES_FILE = path.join(CONTENT_DIR, 'toetsweek2.json');
const FILES_DIR = path.join(process.cwd(), 'public', 'toetsweek2-files');

// Subjects that never appear on /toetsweek2.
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
}

export interface TestWeekParagraph {
  id: string;
  number?: string;
  title: string;
  summary?: string;
  learnUrl: string;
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
          paragraphs.push({
            id: paraId,
            number: para.number,
            title: para.title || paraId,
            summary: para.goal || para.summary,
            learnUrl: `/subjects/${entry.id}/${chapterEntry.name}/${paraId}`,
            files: listFiles(
              path.join(FILES_DIR, entry.id, chapterEntry.name, paraId),
              `/toetsweek2-files/${entry.id}/${chapterEntry.name}/${paraId}`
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

    // JSON learn pages for this subject: local subject JSON files plus
    // pages registered in content/content-pages.json.
    const learnPages: TestWeekLearnPage[] = [];
    const seenPages = new Set<string>();
    const slug = entry.slug || entry.id;
    for (const page of getLocalContentForSubject(slug)) {
      if (seenPages.has(page.id)) continue;
      seenPages.add(page.id);
      learnPages.push({
        id: page.id,
        title: page.title,
        url: `/learn/${entry.id}/${page.id}`,
      });
    }
    for (const page of listContentPagesForSubject(entry.id)) {
      if (seenPages.has(page.id)) continue;
      seenPages.add(page.id);
      learnPages.push({ id: page.id, title: page.title, url: `/learn/${entry.id}/${page.id}` });
    }

    subjects.push({
      id: entry.id,
      name: entry.name,
      slug,
      testDate: override.testDate || undefined,
      subjectFiles: listFiles(path.join(FILES_DIR, entry.id), `/toetsweek2-files/${entry.id}`),
      learnPages,
      chapters,
    });
  }

  return subjects;
}

