// Builds supabase/FULL_SCHEMA_ALL.sql:
//   CATCHUP_missing_schema_allerrors.sql (migrations <=045, already guarded)
//   + guarded statements for migrations 035, 040, 046, 047, 048, 049
// Every statement runs inside a DO $guard$ exception guard, so the script is
// safe to run on databases where some (or all) migrations already applied.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CATCHUP = path.join(ROOT, 'supabase', 'CATCHUP_missing_schema_allerrors.sql');
const OUT = path.join(ROOT, 'supabase', 'FULL_SCHEMA_ALL.sql');
const EXTRA_MIGRATIONS = [
  '035_bronnen_bucket.sql',
  '040_bronnen_bucket_lockdown.sql',
  '046_official_content_flag.sql',
  '047_fix_clone_study_set.sql',
  '048_groups_members_leaderboard.sql',
  '049_bookmarked_at.sql',
];

// ── SQL statement splitter ──────────────────────────────────────────────────
// Splits on top-level semicolons, respecting '..' strings, -- line comments,
// /* */ block comments and $tag$ ... $tag$ dollar-quoted bodies.
function splitStatements(sql) {
  const stmts = [];
  let cur = '';
  let i = 0;
  const n = sql.length;
  while (i < n) {
    const ch = sql[i];
    const two = sql.slice(i, i + 2);

    if (two === '--') {
      const end = sql.indexOf('\n', i);
      const stop = end === -1 ? n : end;
      cur += sql.slice(i, stop);
      i = stop;
      continue;
    }
    if (two === '/*') {
      const end = sql.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      cur += sql.slice(i, stop);
      i = stop;
      continue;
    }
    if (ch === "'") {
      // consume string literal (handles '' escape)
      let j = i + 1;
      while (j < n) {
        if (sql[j] === "'") {
          if (sql[j + 1] === "'") { j += 2; continue; }
          j += 1;
          break;
        }
        j += 1;
      }
      cur += sql.slice(i, j);
      i = j;
      continue;
    }
    if (ch === '$') {
      const m = sql.slice(i).match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/);
      if (m) {
        const tag = m[0];
        const end = sql.indexOf(tag, i + tag.length);
        const stop = end === -1 ? n : end + tag.length;
        cur += sql.slice(i, stop);
        i = stop;
        continue;
      }
    }
    if (ch === ';') {
      stmts.push(cur);
      cur = '';
      i += 1;
      continue;
    }
    cur += ch;
    i += 1;
  }
  if (cur.trim()) stmts.push(cur);
  return stmts;
}

const hasCode = (s) => s.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').trim().length > 0;

function snippet(s) {
  const flat = s.replace(/\s+/g, ' ').trim().slice(0, 160);
  return flat.replace(/'/g, "''");
}

function guard(step, sql) {
  return `DO $guard$
DECLARE
  v_step INT := ${step};
  v_snip TEXT := '${snippet(sql)}';
BEGIN
  EXECUTE $AETHER$${sql.trim()}$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
`;
}

// CREATE POLICY has no IF NOT EXISTS — emit a DROP guard first so re-runs
// don't record spurious errors.
function policyDropGuard(step, sql) {
  const m = sql.match(/CREATE\s+POLICY\s+"([^"]+)"\s+ON\s+([\w.]+)/i) ||
            sql.match(/CREATE\s+POLICY\s+(\w+)\s+ON\s+([\w.]+)/i);
  if (!m) return null;
  const name = m[1];
  const table = m[2];
  return guard(step, `DROP POLICY IF EXISTS "${name}" ON ${table}`);
}

// ── Build extra section ─────────────────────────────────────────────────────
let step = 689;
const parts = [];
for (const file of EXTRA_MIGRATIONS) {
  const src = fs.readFileSync(path.join(ROOT, 'supabase', 'migrations', file), 'utf8');
  const stmts = splitStatements(src).filter(hasCode);
  parts.push(`-- ================================================================
-- SOURCE: supabase/migrations/${file}
-- ================================================================
`);
  for (const stmt of stmts) {
    // CREATE POLICY has no IF NOT EXISTS — emit a DROP guard first. The
    // statement may start with -- comments, so don't anchor the test.
    if (/CREATE\s+POLICY/i.test(stmt)) {
      const drop = policyDropGuard(step++, stmt);
      if (drop) parts.push(drop);
    }
    parts.push(guard(step++, stmt));
    parts.push('\n');
  }
}
const extraSection = `
-- ============================================================================
-- MIGRATIONS 035/040/046-049 — appended to the catch-up script
-- (bronnen bucket + lockdown, official-content flag, clone_study_set fix,
--  group membership/leaderboards, bookmarked_at)
-- ============================================================================
${parts.join('')}
`;

// ── Assemble: catchup body + extra section + error report tail ──────────────
const catchup = fs.readFileSync(CATCHUP, 'utf8');
// The error report is introduced by a "====" separator line followed by
// "-- ERROR REPORT ...". Find the ERROR REPORT line, then back up one line
// to include its separator.
const errPos = catchup.indexOf('-- ERROR REPORT');
if (errPos === -1) throw new Error('error-report marker not found in catchup file');
const errLineStart = catchup.lastIndexOf('\n', errPos) + 1;
const sepLineStart = catchup.lastIndexOf('\n', errLineStart - 2) + 1;
const idx = catchup.slice(sepLineStart, errLineStart).includes('=') ? sepLineStart : errLineStart;

const header = `-- ============================================================================
-- FULL_SCHEMA_ALL.sql
-- Single idempotent script containing EVERY migration (001-049) plus the
-- catch-up reconciliations. Safe to run on any database state: each
-- statement is wrapped in an exception guard, so objects that already
-- exist are skipped and failures are collected in _catchup_errors.
--
-- Apply in Supabase Dashboard -> SQL Editor -> paste whole file -> Run.
-- Afterwards check:  SELECT * FROM _catchup_errors ORDER BY step;
-- (0 rows = everything applied cleanly)
-- ============================================================================

`;

const body = catchup.slice(catchup.indexOf('CREATE TEMP TABLE'));
// The catch-up body's final report SELECT lists every guarded failure.
// "already exists" errors are the expected already-applied case (e.g. ADD
// CONSTRAINT has no IF NOT EXISTS) — filter them so a clean re-run reports
// only genuine problems.
const report = catchup
  .slice(idx)
  .replace(
    /SELECT step, snippet, err FROM _catchup_errors ORDER BY step;/,
    `SELECT step, snippet, err FROM _catchup_errors
WHERE err NOT ILIKE '%already exists%'
ORDER BY step;`
  );

fs.writeFileSync(OUT, header + body + extraSection + '\n' + report);
console.log('wrote', OUT);
console.log('extra guarded statements:', step - 689);
