import fs from 'fs';
import path from 'path';

export interface ExamWeekStudyCard {
  id: string;
  term: string;
  definition: string;
}

export interface ExamWeekStudySet {
  id: string;
  title: string;
  description?: string;
  subject: string;
  subjectName?: string;
  chapterId: string;
  chapterTitle?: string;
  paragraphId?: string;
  cards: ExamWeekStudyCard[];
}

const EXAM_WEEK_DIR = path.join(process.cwd(), 'content', 'archive', 'exam-week');

let cache: Map<string, ExamWeekStudySet> | null = null;

function loadAll(): Map<string, ExamWeekStudySet> {
  if (cache) return cache;
  const map = new Map<string, ExamWeekStudySet>();
  if (!fs.existsSync(EXAM_WEEK_DIR)) return map;
  for (const subjectDir of fs.readdirSync(EXAM_WEEK_DIR)) {
    const setsDir = path.join(EXAM_WEEK_DIR, subjectDir, 'study-sets');
    if (!fs.existsSync(setsDir)) continue;
    for (const file of fs.readdirSync(setsDir)) {
      if (!file.endsWith('.json')) continue;
      try {
        const data = JSON.parse(fs.readFileSync(path.join(setsDir, file), 'utf-8'));
        if (data?.id) map.set(data.id, data as ExamWeekStudySet);
      } catch {
        // skip malformed files
      }
    }
  }
  cache = map;
  return map;
}

export function getExamWeekStudySet(id: string): ExamWeekStudySet | null {
  return loadAll().get(id) ?? null;
}
