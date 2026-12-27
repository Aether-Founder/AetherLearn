import { getSupabaseAdmin } from '@/lib/supabase/admin';

export async function authenticatedAccount(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  const admin = getSupabaseAdmin();
  if (!token || !admin) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error || !data.user ? null : { user: data.user, admin, token };
}

// Only inspect the JWT after Supabase has validated it with getUser().
export function hasRecentOAuthLogin(token: string): boolean {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return Array.isArray(payload.amr) && payload.amr.some((entry: { method?: string; timestamp?: number }) =>
      entry.method === 'oauth' && typeof entry.timestamp === 'number' &&
      entry.timestamp <= Date.now() / 1000 && Date.now() / 1000 - entry.timestamp < 300
    );
  } catch { return false; }
}
