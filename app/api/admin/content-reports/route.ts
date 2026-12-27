import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { z } from 'zod';

function authorized(request: NextRequest) { return isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value); }
export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const db = getSupabaseAdmin() as any;
  if (!db) return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
  const { data, error } = await db.from('content_reports').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: 'Reports unavailable' }, { status: 503 });
  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
}
export async function PATCH(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const parsed = z.object({ id: z.string().uuid(), action: z.enum(['dismiss', 'takedown']) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  const db = getSupabaseAdmin() as any;
  if (!db) return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
  const { error } = await db.rpc('review_content_report', { report_id: parsed.data.id, review_action: parsed.data.action });
  if (error) return NextResponse.json({ error: 'Could not review report' }, { status: 503 });
  return NextResponse.json({ success: true });
}
