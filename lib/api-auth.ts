import { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * Resolve the Supabase user for an API request.
 * Accepts `Authorization: Bearer <access_token>` (what the client sends from
 * supabase.auth.getSession()) — the old `localStorage 'token'` key never
 * existed, which is why these endpoints 401'd.
 */
export async function getApiUser(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

/** Service-role client for server-side writes that must bypass RLS. */
export function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
