import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

/**
 * POST /api/artisan/webhook — automation hook for the local artisan-daemon.
 *
 * Auth: `Authorization: Bearer <ARTISAN_WEBHOOK_SECRET>` (env). This is a
 * machine-to-machine endpoint — it is intentionally NOT rate limited so the
 * daemon can poll/report without throttling.
 *
 * Actions (body.action):
 *   - 'ping'     → health check { ok: true }
 *   - 'purge'    → delete storage objects + mark queue rows for given ids
 *                  body: { action:'purge', queueItemIds: string[] }
 *                  Used to free Supabase storage space after local download.
 *   - 'status'   → return counts by status
 */
export async function POST(request: NextRequest) {
  const secret = process.env.ARTISAN_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 });
  }
  const auth = request.headers.get('authorization') ?? '';
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Storage not configured' }, { status: 503 });
  }
  const supabase = admin as any;

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  try {
    if (body?.action === 'ping') {
      return NextResponse.json({ ok: true, service: 'artisan-webhook' });
    }

    if (body?.action === 'status') {
      const { data } = await supabase
        .from('artisan_queue')
        .select('status')
        .then((r: any) => r);
      const counts: Record<string, number> = {};
      for (const row of data ?? []) counts[row.status] = (counts[row.status] ?? 0) + 1;
      return NextResponse.json({ ok: true, counts });
    }

    if (body?.action === 'purge') {
      const ids: string[] = Array.isArray(body.queueItemIds) ? body.queueItemIds : [];
      if (ids.length === 0 || ids.length > 100) {
        return NextResponse.json({ error: 'queueItemIds must be 1-100 ids' }, { status: 400 });
      }

      const { data: jobs, error } = await supabase
        .from('artisan_queue')
        .select('id, storage_path, status')
        .in('id', ids);
      if (error) throw error;

      const paths = (jobs ?? [])
        .map((j: any) => j.storage_path)
        .filter((p: any): p is string => typeof p === 'string' && p.length > 0);

      let removed = 0;
      if (paths.length > 0) {
        const { error: rmError } = await supabase.storage
          .from('artisan-inbox')
          .remove(paths);
        if (rmError) throw rmError;
        removed = paths.length;
      }

      // Mark purged rows so the daemon never re-downloads them.
      await supabase
        .from('artisan_queue')
        .update({ status: 'purged', updated_at: new Date().toISOString() })
        .in('id', ids);

      return NextResponse.json({ ok: true, removedObjects: removed, markedRows: ids.length });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error('artisan webhook error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
