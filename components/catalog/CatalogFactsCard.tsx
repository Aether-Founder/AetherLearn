'use client';

import { useEffect, useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { useTranslation } from '@/lib/useTranslation';

type Facts = {
  language: string;
  level: string;
  summary: { bullet_facts: string[]; key_takeaways: string[] };
  concepts: { term: string; definition: string; example?: string }[];
  mcqs: { question: string; options: string[]; answer: number; explanation: string }[];
  true_false: { statement: string; answer: boolean; explanation: string }[];
  book_chapters?: { title: string; books?: { title: string } };
};

export function CatalogFactsCard({ studySetId }: { studySetId: string }) {
  const { t } = useTranslation();
  const [versions, setVersions] = useState<Facts[]>([]);
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setVersions([]);
    setSelected(0);
    void fetch(`/api/catalog/study-set/${encodeURIComponent(studySetId)}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : [])
      .then((data: Facts[]) => setVersions(Array.isArray(data) ? data : []))
      .catch(() => {});
    return () => controller.abort();
  }, [studySetId]);
  const content = versions[selected];
  if (!content) return null;
  return (
    <details className="mt-4 rounded-xl border border-border bg-card p-4">
      <summary className="flex cursor-pointer items-center gap-3 font-medium">
        <span className="rounded-lg bg-primary/10 p-2 text-primary"><BookOpen className="h-4 w-4" /></span>
        {t('set_facts_summary', 'Facts & Summary')} <ChevronDown className="ml-auto h-4 w-4" />
      </summary>
      <div className="mt-4 space-y-4 text-sm">
        {versions.length > 1 && <select aria-label={t('set_content_version', 'Content version')} value={selected}
          onChange={(event) => setSelected(Number(event.target.value))} className="rounded-md border border-border bg-background px-3 py-2">
          {versions.map((version, index) => <option key={`${version.language}:${version.level}`} value={index}>{version.language.toUpperCase()} {version.level}</option>)}
        </select>}
        <ul className="list-disc space-y-1 pl-5">{content.summary.bullet_facts.map((fact, index) => <li key={index}>{fact}</li>)}</ul>
        <div><h3 className="font-semibold">{t('set_key_takeaways', 'Key takeaways')}</h3>
          <ul className="list-disc space-y-1 pl-5">{content.summary.key_takeaways.map((fact, index) => <li key={index}>{fact}</li>)}</ul></div>
        {!!content.concepts.length && <div><h3 className="font-semibold">{t('set_concepts', 'Concepts')}</h3>
          <dl className="space-y-2">{content.concepts.map((concept, index) => <div key={index}><dt className="font-medium">{concept.term}</dt><dd className="text-muted-foreground">{concept.definition}{concept.example && ` · ${concept.example}`}</dd></div>)}</dl></div>}
        {content.mcqs.map((question, index) => <details key={index} className="rounded-md border border-border p-3">
          <summary className="cursor-pointer">{question.question}</summary>
          <ol className="mt-2 list-decimal pl-5">{question.options.map((option, i) => <li key={i}>{option}</li>)}</ol>
          <p className="mt-2 text-muted-foreground">{question.options[question.answer]} · {question.explanation}</p>
        </details>)}
        {content.true_false.map((question, index) => <details key={index} className="rounded-md border border-border p-3">
          <summary className="cursor-pointer">{question.statement}</summary>
          <p className="mt-2 text-muted-foreground">{question.answer ? t('true', 'True') : t('false', 'False')} · {question.explanation}</p>
        </details>)}
      </div>
    </details>
  );
}
