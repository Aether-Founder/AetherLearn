import { NextResponse } from 'next/server';
import { authenticatedAccount } from '@/lib/compliance/auth';

export async function GET(request: Request) {
  const account = await authenticatedAccount(request);
  if (!account) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data, error } = await (account.admin as any).rpc('export_account_data', { account_id: account.user.id });
  if (error) return NextResponse.json({ error: 'Export unavailable' }, { status: 503 });
  return new Response(JSON.stringify({ exported_at: new Date().toISOString(), email: account.user.email, data }, null, 2), {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="aetherlearn-data.json"', 'Cache-Control': 'no-store' },
  });
}
