import { NextResponse } from 'next/server';

/**
 * Diagnostic endpoint: reports which Supabase env vars the *runtime*
 * environment actually has. Visit /api/debug-env on the deployed site.
 * Temporary — remove after debugging.
 */
export const dynamic = 'force-dynamic';

function describe(value: string | undefined, isSecret = false) {
  if (!value) return { defined: false };
  if (isSecret) return { defined: true, length: value.length };
  return { defined: true, value };
}

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  let urlValid = false;
  let urlHost = null;
  try {
    if (url) {
      urlHost = new URL(url).host;
      urlValid = true;
    }
  } catch {
    urlValid = false;
  }

  return NextResponse.json({
    vercelEnv: process.env.VERCEL_ENV ?? null,
    commitSha: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
    nodeEnv: process.env.NODE_ENV ?? null,
    nextPublicSupabaseUrl: describe(url),
    nextPublicSupabaseUrlValid: urlValid,
    nextPublicSupabaseUrlHost: urlHost,
    nextPublicSupabaseAnonKey: anonKey
      ? { defined: true, length: anonKey.length, prefix: anonKey.slice(0, 12) }
      : { defined: false },
    supabaseServiceRoleKey: describe(serviceKey, true),
    nextPublicAppUrl: describe(process.env.NEXT_PUBLIC_APP_URL),
    // What the browser client would resolve to:
    resolvedClientUrl: urlValid ? urlHost : 'https://placeholder.supabase.co',
  });
}
