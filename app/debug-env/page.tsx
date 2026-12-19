'use client';

import { useEffect, useState } from 'react';

/**
 * Diagnostic page: shows the build-time inlined NEXT_PUBLIC_* values
 * that the browser bundle actually received. Compare with /api/debug-env
 * (runtime env). Temporary — remove after debugging.
 */
export default function DebugEnvPage() {
  const [apiData, setApiData] = useState<unknown>(null);

  useEffect(() => {
    fetch('/api/debug-env')
      .then((r) => r.json())
      .then(setApiData)
      .catch((e) => setApiData({ error: String(e) }));
  }, []);

  const buildTimeUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const buildTimeAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const buildTimeAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  const rows: [string, string][] = [
    ['Build-time NEXT_PUBLIC_SUPABASE_URL', buildTimeUrl ?? '(undefined — not inlined at build)'] as [string, string],
    ['Build-time URL missing (→ placeholder fallback used)', String(!buildTimeUrl)],
    ['Build-time ANON_KEY defined', String(Boolean(buildTimeAnonKey))],
    ['Build-time NEXT_PUBLIC_APP_URL', buildTimeAppUrl ?? '(undefined)'],
    ['NODE_ENV (build)', process.env.NODE_ENV ?? '(undefined)'],
  ];

  return (
    <div className="mx-auto max-w-2xl px-6 py-16 font-mono text-sm">
      <h1 className="mb-6 text-xl font-bold">Env diagnostics</h1>

      <h2 className="mb-2 font-semibold">Build-time (inlined into this JS bundle)</h2>
      <table className="mb-8 w-full border-collapse">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k} className="border-b border-neutral-200">
              <td className="py-1.5 pr-4 text-neutral-500">{k}</td>
              <td className="py-1.5 break-all">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mb-2 font-semibold">Runtime (server process.env)</h2>
      <pre className="overflow-auto rounded-lg bg-neutral-100 p-4 text-xs">
        {apiData ? JSON.stringify(apiData, null, 2) : 'loading…'}
      </pre>

      <p className="mt-6 text-xs text-neutral-500">
        If build-time URL is undefined/placeholder but runtime shows the real URL → env vars were
        added after the last build; redeploy. If both show real values → the bug is in code.
      </p>
    </div>
  );
}
