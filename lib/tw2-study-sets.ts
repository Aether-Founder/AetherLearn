import fs from 'fs';
import path from 'path';

export interface Tw2StudyCard {
  id: string;
  term: string;
  definition: string;
}

export interface Tw2StudySet {
  id: string;
  title: string;
  description?: string;
  subject: string;
  subjectName?: string;
  chapterId: string;
  chapterTitle?: string;
  paragraphId?: string;
  cards: Tw2StudyCard[];
}

const TW2_DIR = path.join(process.cwd(), 'content', 'archive', 'toetsweek2');

let cache: Map<string, Tw2StudySet> | null = null;

function loadAll(): Map<string, Tw2StudySet> {
  if (cache) return cache;
  const map = new Map<string, Tw2StudySet>();
  if (!fs.existsSync(TW2_DIR)) return map;
  for (const subjectDir of fs.readdirSync(TW2_DIR)) {
    const setsDir = path.join(TW2_DIR, subjectDir, 'study-sets');
    if (!fs.existsSync(setsDir)) continue;
    for (const file of fs.readdirSync(setsDir)) {
      if (!file.endsWith('.json')) continue;
      try {
        const data = JSON.parse(fs.readFileSync(path.join(setsDir, file), 'utf-8'));
        if (data?.id) map.set(data.id, data as Tw2StudySet);
      } catch {
        // skip malformed files
      }
    }
  }
  cache = map;
  return map;
}

export function getTw2StudySet(id: string): Tw2StudySet | null {
  return loadAll().get(id) ?? null;
}
