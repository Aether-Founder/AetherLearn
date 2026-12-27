import { NextResponse } from 'next/server';
import { authenticatedAccount } from '@/lib/compliance/auth';

export async function GET(request: Request) {
  const account = await authenticatedAccount(request);
  if (!account) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data, error } = await (account.admin as any).from('users')
    .select('consent_confirmed_at').eq('id', account.user.id).single();
  if (error) return NextResponse.json({ error: 'Account settings unavailable' }, { status: 503 });
  return NextResponse.json({ confirmed: Boolean(data.consent_confirmed_at) }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  const account = await authenticatedAccount(request);
  if (!account) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (body?.acknowledged !== true) return NextResponse.json({ error: 'Acknowledgement required' }, { status: 400 });
  const { error } = await (account.admin as any).from('users')
    .update({ consent_confirmed_at: new Date().toISOString() }).eq('id', account.user.id);
  if (error) return NextResponse.json({ error: 'Could not save acknowledgement' }, { status: 503 });
  return NextResponse.json({ confirmed: true });
}
