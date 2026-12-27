import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getJsonPath } from '@/lib/json-content-pages';
import { findContentPageAsync } from '@/lib/content-pages-registry';
import { isContentTakenDown } from '@/lib/compliance/takedowns';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: { page: string } }) {
  // Sanitize: only allow alphanumeric, hyphens, underscores
  const pageName = params.page.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!pageName) {
    return NextResponse.json({ error: 'Invalid page name' }, { status: 400 });
  }
  if (await isContentTakenDown('page', pageName)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const registeredPage = await findContentPageAsync(pageName);
  let filePath = registeredPage
    ? getJsonPath(registeredPage)
    : path.join(process.cwd(), 'content', `${pageName}.json`);

  // If not found, try looking in content/subjects/ directory (recursive,
  // learnpages may live in chapter subfolders like subjects/natuurkunde/h2/)
  if (!filePath || !fs.existsSync(filePath)) {
    const subjectsDirs = [path.join(process.cwd(), 'content', 'subjects'), path.join(process.cwd(), 'content', 'archive', 'subjects')];
    const findPage = (dir: string, depth: number): string | null => {
      if (!fs.existsSync(dir) || depth < 0) return null;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const candidate = path.join(dir, entry.name, `${pageName}.json`);
        if (fs.existsSync(candidate)) return candidate;
        const nested = findPage(path.join(dir, entry.name), depth - 1);
        if (nested) return nested;
      }
      return null;
    };
    for (const dir of subjectsDirs) {
      filePath = findPage(dir, 3) || filePath;
      if (filePath && fs.existsSync(filePath)) break;
    }
  }

  if (!filePath || !fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(raw);
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Failed to parse content' }, { status: 500 });
  }
}
