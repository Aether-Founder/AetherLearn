import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { readdir, readFile } from 'fs/promises';
import path from 'path';
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth';
import { AuditExperience, type AuditDocument } from './AuditExperience';
import { AuditMarkdown } from './AuditMarkdown';
import './audit.css';

export const metadata: Metadata = {
  title: 'Production audit | AetherLearn',
  description: 'A visual workspace for the AetherLearn production audit and product blueprint.',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const summaries: Record<string, { title: string; category: string; summary: string }> = {
  '01-readiness.md': { title: 'Readiness and verdict', category: 'Assessment', summary: 'The launch decision, area scores, critical fixes and the strongest product opportunities.' },
  '02-api-inventory.md': { title: 'API inventory', category: 'Engineering', summary: 'Every API route, its methods, authentication signals and implementation review points.' },
  '03-page-inventory.md': { title: 'Page inventory', category: 'Experience', summary: 'The application route map, including dynamic pages and diagnostic or placeholder signals.' },
  '04-migration-index.md': { title: 'Migration index', category: 'Data', summary: 'The SQL migration sequence, table creation and security declarations.' },
  '05-security.md': { title: 'Security and database', category: 'Security', summary: 'Credential exposure, tenant isolation, score integrity, browser caches and release checks.' },
  '06-compliance.md': { title: 'Privacy and accessibility', category: 'Compliance', summary: 'EU privacy, minors, content rights, payments and accessible learning requirements.' },
  '07-engineering.md': { title: 'Engineering and verification', category: 'Engineering', summary: 'Build, typecheck, lint, test and dependency audit results with recovery steps.' },
  '08-journeys.md': { title: 'Journey and friction review', category: 'Experience', summary: 'The path from first visit through study, recovery, settings and logout.' },
  '09-competition.md': { title: 'Competitive assessment', category: 'Market', summary: 'A comparison of eleven study platforms and the workflows AetherLearn can learn from.' },
  '10-blueprint.md': { title: 'Product blueprint', category: 'Product', summary: 'A complete study experience for students and working professionals, with quality gates.' },
  '11-launch-growth.md': { title: 'Launch and growth', category: 'Growth', summary: 'A phased launch, acquisition channels, retention measures and unit economics.' },
  '12-table-rls-index.md': { title: 'Table and RLS index', category: 'Data', summary: 'Table declarations and row-level security policy references across migrations.' },
  '13-source-quality.md': { title: 'Source quality signals', category: 'Engineering', summary: 'TypeScript review signals, large files and raw HTML locations.' },
  'README.md': { title: 'Audit guide', category: 'Reference', summary: 'The report index, evidence boundaries and regeneration instructions.' },
};

export default async function ProductionAuditPage() {
  // Reports contain internal security findings. Keep them private in production.
  if (process.env.NODE_ENV === 'production' && !isValidAdminSession(cookies().get(ADMIN_SESSION_COOKIE)?.value)) {
    redirect('/admin');
  }

  const directory = path.join(process.cwd(), 'docs', 'production-audit');
  const names = (await readdir(directory)).filter((name) => name.endsWith('.md')).sort((a, b) => {
    if (a === 'README.md') return 1;
    if (b === 'README.md') return -1;
    return a.localeCompare(b);
  });
  const reportTexts = new Map<string, string>();
  const documents: AuditDocument[] = await Promise.all(names.map(async (name) => {
    const markdown = await readFile(path.join(directory, name), 'utf8');
    reportTexts.set(name, markdown);
    const id = name.replace(/\.md$/, '').toLowerCase();
    const info = summaries[name] ?? {
      title: id.replace(/^\d+-/, '').replace(/-/g, ' '),
      category: 'Reference',
      summary: 'Additional audit documentation.',
    };
    return {
      id,
      filename: name,
      ...info,
      content: <AuditMarkdown markdown={markdown} />,
    };
  }));
  const indexCount = (filename: string, pattern: RegExp) => {
    const markdown = reportTexts.get(filename) ?? '';
    return markdown.split('\n').filter((line) => pattern.test(line)).length;
  };
  return <AuditExperience documents={documents} counts={{
    apis: indexCount('02-api-inventory.md', /^\| `\/api\//),
    pages: indexCount('03-page-inventory.md', /^\| `\//),
    migrations: indexCount('04-migration-index.md', /^\| \[supabase\/migrations\//),
  }} />;
}
