import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

// CRUD for the public.lessons TABLE (migration 039). NOTE: /api/admin/lessons
// is a different, pre-existing route that manages the admin_settings JSON blob
// ('admin-lessons' key) — do not merge the two.
const TABLE = 'lessons';

function isAuthorized(request: NextRequest) {
  return isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
}

function adminClient() {
  const admin = getSupabaseAdmin();
  // lessons is not in the generated Database types yet — cast like cloud-sync does.
  return admin ? { admin: admin as any } : null;
}

// GET /api/admin/lesson-entries — list all lessons (newest first)
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const ctx = adminClient();
  if (!ctx) {
    return NextResponse.json({ error: 'Admin client not configured' }, { status: 503 });
  }

  const { data, error } = await ctx.admin
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Admin lesson-entries list error:', error);
    return NextResponse.json({ error: 'Failed to load lessons' }, { status: 500 });
  }
  return NextResponse.json({ lessons: data || [] });
}

// POST /api/admin/lesson-entries — create a lesson
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const ctx = adminClient();
  if (!ctx) {
    return NextResponse.json({ error: 'Admin client not configured' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const { title, description, subject, chapter, content } = body ?? {};

    if (typeof title !== 'string' || !title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const { data, error } = await ctx.admin
      .from(TABLE)
      .insert({
        title: title.trim(),
        description: typeof description === 'string' ? description : null,
        subject: typeof subject === 'string' ? subject : null,
        chapter: typeof chapter === 'string' ? chapter : null,
        content: content && typeof content === 'object' ? content : {},
      })
      .select()
      .single();

    if (error) {
      console.error('Admin lesson-entries insert error:', error);
      return NextResponse.json({ error: 'Failed to create lesson' }, { status: 500 });
    }
    return NextResponse.json({ lesson: data });
  } catch (error) {
    console.error('Admin lesson-entries create exception:', error);
    return NextResponse.json({ error: 'Failed to create lesson' }, { status: 500 });
  }
}

// PUT /api/admin/lesson-entries — update a lesson (body must include id)
export async function PUT(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const ctx = adminClient();
  if (!ctx) {
    return NextResponse.json({ error: 'Admin client not configured' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const { id, title, description, subject, chapter, content } = body ?? {};

    if (typeof id !== 'string' || !id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const { data, error } = await ctx.admin
      .from(TABLE)
      .update({
        ...(typeof title === 'string' ? { title: title.trim() } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(subject !== undefined ? { subject } : {}),
        ...(chapter !== undefined ? { chapter } : {}),
        ...(content !== undefined ? { content } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Admin lesson-entries update error:', error);
      return NextResponse.json({ error: 'Failed to update lesson' }, { status: 500 });
    }
    return NextResponse.json({ lesson: data });
  } catch (error) {
    console.error('Admin lesson-entries update exception:', error);
    return NextResponse.json({ error: 'Failed to update lesson' }, { status: 500 });
  }
}

// DELETE /api/admin/lesson-entries?id={uuid}
export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const ctx = adminClient();
  if (!ctx) {
    return NextResponse.json({ error: 'Admin client not configured' }, { status: 503 });
  }

  const id = request.nextUrl.searchParams.get('id') ?? '';
  if (!id) {
    return NextResponse.json({ error: 'id is required' }, { status: 400 });
  }

  const { error } = await ctx.admin.from(TABLE).delete().eq('id', id);
  if (error) {
    console.error('Admin lesson-entries delete error:', error);
    return NextResponse.json({ error: 'Failed to delete lesson' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
