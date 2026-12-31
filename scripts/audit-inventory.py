"""Regenerate static audit indexes. Run from the repository root with Python 3.

Signals are lexical evidence only. They do not prove authorization or runtime health.
"""
from pathlib import Path
import re
from urllib.parse import quote

OUT = Path('docs/production-audit')
OUT.mkdir(parents=True, exist_ok=True)


def read(path):
    return path.read_text(encoding='utf-8-sig', errors='replace').splitlines()


def link(path, line=1):
    relative = '../../' + path.as_posix()
    return f'[{path.as_posix()}:{line}]({quote(relative, safe="/.")}#L{line})'


def route(path, filename):
    parts = [p for p in path.parent.parts[1:] if not (p.startswith('(') and p.endswith(')'))]
    return '/' + '/'.join(parts)


def matches(lines, pattern):
    return [i for i, line in enumerate(lines, 1) if re.search(pattern, line, re.I)]


api = ['# API route inventory', '', 'Generated from `app/api/**/route.ts` on 2026-12-30. Signals are lexical, including imported helpers and comments. A dash means no direct match, not public access. Handler present means implementation exists in source, with runtime behavior unverified. Placeholder signals require manual review.', '', '| Route and source | Methods | Source status | Auth signal lines | Other review signals |', '|---|---|---|---|---|']
for path in sorted(Path('app/api').rglob('route.ts')):
    lines = read(path)
    methods = [(i, m.group(1)) for i, line in enumerate(lines, 1) if (m := re.search(r'export\s+(?:async\s+)?(?:function|const)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b', line))]
    auth = matches(lines, r'getApiUser|auth\.getUser|authenticatedAccount|requireAdmin|adminAuth|verifyWebhook|ARTISAN_WEBHOOK_SECRET|authorization|requireAuth|require.*[Ss]ession')
    flags = []
    for label, pattern in [('placeholder', r'TODO|FIXME|not implemented|placeholder|\bmock\b'), ('privileged client', r'getServiceClient|service.role|\.admin\b'), ('limiter', r'rateLimit|\.limit\('), ('RPC', r'\.rpc\(')]:
        hits = matches(lines, pattern)
        if hits:
            flags.append(label + ' ' + ', '.join(map(str, hits[:5])) + ('…' if len(hits) > 5 else ''))
    status = 'Review placeholder signal' if any(f.startswith('placeholder') for f in flags) else 'Handler present, unverified'
    api.append(f"| `{route(path, 'route.ts')}` · {link(path)} | " + ', '.join(f'{m}:{i}' for i, m in methods) + ' | ' + status + ' | ' + (', '.join(map(str, auth[:8])) or '—') + ' | ' + ('; '.join(flags) or '—') + ' |')
(OUT / '02-api-inventory.md').write_text('\n'.join(api) + '\n', encoding='utf-8')

pages = ['# Page route inventory', '', 'Filesystem routes under `app` on 2026-12-30, including ignored local pages if present. Route groups are omitted from URLs. Dynamic routes may resolve to content or 404. Existence does not establish a working journey.', '', '| Route | Source | Review signals |', '|---|---|---|']
for path in sorted(Path('app').rglob('page.tsx')):
    lines = read(path)
    flags = []
    for label, pattern in [('placeholder', r'TODO|FIXME|placeholder|mock data|coming soon'), ('debug', r'debug|diagnostic')]:
        hits = matches(lines, pattern)
        if hits:
            flags.append(label + ' ' + ', '.join(map(str, hits[:4])))
    pages.append(f"| `{route(path, 'page.tsx')}` | {link(path)} | {', '.join(flags) or '—'} |")
(OUT / '03-page-inventory.md').write_text('\n'.join(pages) + '\n', encoding='utf-8')

db = ['# Migration review index', '', 'Static index of migration files. RLS and policy mentions refer only to that file and do not establish the final database state. Verify against the deployed catalog and migration history.', '', '| Migration | Tables created | RLS / policies / privileged functions |', '|---|---|---|']
for path in sorted(Path('supabase/migrations').glob('*.sql')):
    lines = read(path)
    tables = []
    for i, line in enumerate(lines, 1):
        m = re.search(r'CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?([\w]+)', line, re.I)
        if m:
            tables.append(f'{m.group(1)}:{i}')
    signals = []
    for label, pattern in [('RLS', r'ENABLE\s+ROW\s+LEVEL\s+SECURITY'), ('policy', r'CREATE\s+POLICY'), ('definer', r'SECURITY\s+DEFINER'), ('index', r'CREATE\s+(?:UNIQUE\s+)?INDEX')]:
        hits = matches(lines, pattern)
        if hits:
            signals.append(f'{label} {len(hits)} (first {hits[0]})')
    db.append(f"| {link(path)} | {', '.join(tables) or '—'} | {', '.join(signals) or '—'} |")
(OUT / '04-migration-index.md').write_text('\n'.join(db) + '\n', encoding='utf-8')

# Capture declarations and explicit RLS changes across migrations. This is not
# a substitute for inspecting pg_catalog after applying the full sequence.
tables = {}
for path in sorted(Path('supabase/migrations').glob('*.sql')):
    sql = '\n'.join(read(path))
    for pattern, kind in [
        (r'CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?(\w+)', 'create'),
        (r'ALTER\s+TABLE\s+(?:public\.)?(\w+)\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY', 'enable RLS'),
        (r'CREATE\s+POLICY\s+(?:"[^"]+"|\w+)\s+ON\s+(?:public\.)?(\w+)', 'policy'),
        (r'DROP\s+TABLE\s+(?:IF\s+EXISTS\s+)?(?:public\.)?(\w+)', 'drop table'),
    ]:
        for match in re.finditer(pattern, sql, re.I):
            line = sql.count('\n', 0, match.start()) + 1
            tables.setdefault(match.group(1).lower(), []).append((kind, path, line))
rls = ['# Table and RLS declaration index', '', 'Static SQL matches across migrations. Dynamic SQL, multi-table statements, grants, dropped policies and actual deployed state require separate review. An absent RLS match is a review flag, not proof of exposure.', '', '| Table | Declaration and policy evidence |', '|---|---|']
for table, events in sorted(tables.items()):
    rls.append(f'| `{table}` | ' + '; '.join(f'{kind} {link(path, line)}' for kind, path, line in events) + ' |')
(OUT / '12-table-rls-index.md').write_text('\n'.join(rls) + '\n', encoding='utf-8')

metrics = ['# Source quality signals', '', 'Lexical counts in `app`, `components`, `lib`, `hooks` and `store` TypeScript files. Counts include comments and type declarations. They are review leads, not defect counts.', '']
files = sorted(p for base in ['app', 'components', 'lib', 'hooks', 'store'] for p in Path(base).rglob('*') if p.suffix in ('.ts', '.tsx'))
patterns = [('Explicit any', r'\bany\b'), ('TypeScript suppression', r'@ts-(?:ignore|nocheck|expect-error)'), ('Raw HTML', r'dangerouslySetInnerHTML'), ('TODO or FIXME', r'\b(?:TODO|FIXME)\b')]
metrics += ['| Signal | Matching lines |', '|---|---:|']
for label, pattern in patterns:
    count = sum(len(matches(read(p), pattern)) for p in files)
    metrics.append(f'| {label} | {count} |')
metrics += ['', f'Files scanned: {len(files)}.', '', '## Files over 1,000 lines', '', '| File | Lines |', '|---|---:|']
for path in files:
    size = len(read(path))
    if size > 1000:
        metrics.append(f'| {link(path)} | {size} |')
metrics += ['', '## Raw HTML locations', '']
for path in files:
    for line in matches(read(path), r'dangerouslySetInnerHTML'):
        metrics.append(f'- {link(path, line)}')
(OUT / '13-source-quality.md').write_text('\n'.join(metrics) + '\n', encoding='utf-8')
print(f'Wrote static indexes to {OUT}')
