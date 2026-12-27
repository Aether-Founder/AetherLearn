import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { authenticatedAccount, hasRecentOAuthLogin } from '@/lib/compliance/auth';

export async function POST(request: Request) {
  const account = await authenticatedAccount(request);
  if (!account) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (body?.confirmation !== 'DELETE') return NextResponse.json({ error: 'Confirmation required' }, { status: 400 });
  let reauthenticated = hasRecentOAuthLogin(account.token);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!reauthenticated && typeof body.password === 'string' && account.user.email && url && anon) {
    const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.auth.signInWithPassword({ email: account.user.email, password: body.password });
    reauthenticated = !error && data.user?.id === account.user.id;
  }
  if (!reauthenticated) return NextResponse.json({ error: 'Confirm your password or sign in again with your provider.' }, { status: 403 });

  const db = account.admin as any;
  const { data: objects, error: listError } = await db.rpc('account_storage_objects', { account_id: account.user.id });
  if (listError) return NextResponse.json({ error: 'Could not identify account files' }, { status: 503 });
  const buckets = [...new Set<string>((objects || []).map((item: any) => item.bucket as string))];
  for (const bucket of buckets) {
    const paths = (objects || []).filter((item: any) => item.bucket === bucket).map((item: any) => item.path as string);
    for (let i = 0; i < paths.length; i += 100) {
      const { error } = await account.admin.storage.from(bucket).remove(paths.slice(i, i + 100));
      if (error) return NextResponse.json({ error: 'Could not remove account files. Please retry.' }, { status: 503 });
    }
  }
  const { error } = await db.rpc('delete_account_data', { account_id: account.user.id });
  if (error) return NextResponse.json({ error: 'Could not delete the account. Please retry.' }, { status: 503 });
  return NextResponse.json({ deleted: true });
}
