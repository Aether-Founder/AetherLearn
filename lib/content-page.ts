import path from 'path';

export const CONTENT_DIR = path.join(process.cwd(), 'content');

// Content pages are flat JSON files named '<slug>.json' directly inside
// content/. Only allow a conservative slug charset and verify the resolved
// path stays inside CONTENT_DIR — rejects '..', slashes, NUL bytes, etc.
const SAFE_PAGE = /^[a-zA-Z0-9_-]+$/;

export function resolveContentJsonPath(page: string): string | null {
  if (typeof page !== 'string' || !SAFE_PAGE.test(page)) return null;
  const filePath = path.join(CONTENT_DIR, `${page}.json`);
  const resolved = path.resolve(filePath);
  const root = path.resolve(CONTENT_DIR);
  if (resolved !== path.join(root, `${page}.json`)) return null;
  return resolved;
}
