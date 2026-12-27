export function isCatalogEntryBlocked(id: string, blocked: Set<string>): boolean {
  const [kind, key, chapter] = id.split(':');
  if (kind === 'book') return blocked.has(`book:${key}`);
  if (kind === 'chapter') return blocked.has(`book:${key}`) || blocked.has(`chapter:${key}/${chapter}`);
  if (kind === 'section') return blocked.has(`page:${key}`);
  return blocked.has(`${kind}:${key}`);
}

export function blockedChapterKeys(slug: string, blocked: Set<string>): string[] {
  const prefix = `chapter:${slug}/`;
  return [...blocked].filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
}
