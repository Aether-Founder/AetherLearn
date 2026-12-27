import { NextRequest, NextResponse } from 'next/server';
import { getApiUser, getServiceClient } from '@/lib/api-auth';

export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const db = getServiceClient();
  if (!db) return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
  const { data, error } = await db.from('study_sets').select('id,title').eq('user_id', user.id)
    .order('updated_at', { ascending: false }).limit(200);
  return error ? NextResponse.json({ error: 'Unavailable' }, { status: 503 })
    : NextResponse.json({ sets: data }, { headers: { 'Cache-Control': 'no-store' } });
}
