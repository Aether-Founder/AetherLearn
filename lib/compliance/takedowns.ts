import { getSupabaseAdmin } from '@/lib/supabase/admin';

export type ContentTarget = 'study_set' | 'book' | 'chapter' | 'page' | 'subject';

// Used only on the server. Missing configuration permits local file previews.
export async function getContentTakedowns(): Promise<Set<string>> {
  const db = getSupabaseAdmin();
  if (!db) {
    if (process.env.NODE_ENV === 'production') throw new Error('Content visibility is not configured');
    return new Set();
  }
  const blocked = new Set<string>();
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await (db as any).from('content_takedowns')
      .select('target_type,target_id').order('target_type').order('target_id').range(offset, offset + 999);
    if (error) {
      // A local preview may run before migration 058 is applied.
      if (process.env.NODE_ENV !== 'production' && ['42P01', 'PGRST205'].includes(error.code)) return new Set();
      throw new Error('Content visibility unavailable');
    }
    for (const row of data || []) blocked.add(`${row.target_type}:${row.target_id}`);
    if (!data || data.length < 1000) return blocked;
  }
}

export async function isContentTakenDown(type: ContentTarget, id: string): Promise<boolean> {
  return (await getContentTakedowns()).has(`${type}:${id}`);
}
