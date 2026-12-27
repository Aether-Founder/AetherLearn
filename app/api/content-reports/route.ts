import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticatedAccount } from '@/lib/compliance/auth';

const schema = z.object({
  targetType: z.enum(['study_set', 'book', 'chapter', 'page', 'subject']),
  targetId: z.string().min(1).max(250).regex(/^[\w/-]+$/),
  reason: z.enum(['copyright', 'privacy', 'inappropriate', 'other']),
  details: z.string().trim().max(2000).default(''),
});

export async function POST(request: Request) {
  const account = await authenticatedAccount(request);
  if (!account) return NextResponse.json({ error: 'Sign in to report content.' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid report.' }, { status: 400 });
  const db = account.admin as any;
  const since = new Date(Date.now() - 86400000).toISOString();
  const { count, error: countError } = await db.from('content_reports').select('id', { count: 'exact', head: true })
    .eq('reporter_id', account.user.id).gte('created_at', since);
  if (countError) return NextResponse.json({ error: 'Reports unavailable.' }, { status: 503 });
  if ((count || 0) >= 20) return NextResponse.json({ error: 'Daily report limit reached.' }, { status: 429 });
  const { targetType, targetId, reason, details } = parsed.data;
  const { error } = await db.from('content_reports').insert({ reporter_id: account.user.id, target_type: targetType, target_id: targetId, reason, details });
  if (error) return NextResponse.json({ error: 'Could not submit report.' }, { status: 503 });
  return NextResponse.json({ submitted: true }, { status: 201 });
}
