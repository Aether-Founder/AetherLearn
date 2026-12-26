'use client';

import { supabase } from '@/lib/supabase/client';

/**
 * Returns the current Supabase access token for Authorization: Bearer headers.
 * Replaces the old `localStorage.getItem('token')` pattern, which never
 * contained a real token.
 */
export async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

/** fetch() wrapper that attaches the Bearer token when signed in. */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = await getAccessToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}
