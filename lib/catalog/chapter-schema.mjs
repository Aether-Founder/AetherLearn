import { z } from 'zod';
import { subjectAreas, audiences } from './taxonomy.mjs';

const text = z.string().trim().min(1);
const slug = text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

// Shared by the import script and application code. A book can have multiple
// language and level versions of the same chapter.
export const chapterContentSchema = z.object({
  book: z.object({
    slug,
    title: text,
    author: text,
    subject: text,
    subject_area: z.enum(subjectAreas).default('other'),
    audience: z.enum(audiences).default('general'),
    country_code: z.string().regex(/^[A-Z]{2}$/).nullable().optional(),
    description: z.string().optional(),
  }),
  chapter: z.object({
    key: slug,
    title: text,
    order: z.number().int().nonnegative(),
  }),
  language: z.string().regex(/^[a-z]{2}(?:-[A-Z]{2})?$/).default('en'),
  level: z.string().trim().default(''),
  summary: z.object({
    bullet_facts: z.array(text).min(1),
    key_takeaways: z.array(text).min(1),
    audio_url: z.string().url().nullable().optional(),
  }),
  concepts: z.array(z.object({ term: text, definition: text, example: text.optional() })),
  mcqs: z.array(z.object({
    question: text,
    options: z.array(text).min(2),
    answer: z.number().int().nonnegative(),
    explanation: text,
  }).refine((item) => item.answer < item.options.length, 'Answer must index an option')),
  true_false: z.array(z.object({ statement: text, answer: z.boolean(), explanation: text })),
});
