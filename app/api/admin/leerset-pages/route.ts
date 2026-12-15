import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

const TABLE = 'leerset_pages';

function isAuthorized(request: NextRequest) {
  return isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
}

function adminClient() {
  const admin = getSupabaseAdmin();
  // leerset_pages is not in the generated Database types yet — cast like cloud-sync does.
  return admin ? { admin: admin as any } : null;
}

// GET /api/admin/leerset-pages — list all pages (newest first)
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
    console.error('Admin leerset-pages list error:', error);
    return NextResponse.json({ error: 'Failed to load leerset pages' }, { status: 500 });
  }
  return NextResponse.json({ pages: data || [] });
}

// POST /api/admin/leerset-pages — create a page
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
    const { title, description, content, button_config } = body ?? {};

    if (typeof title !== 'string' || !title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const { data, error } = await ctx.admin
      .from(TABLE)
      .insert({
        title: title.trim(),
        description: typeof description === 'string' ? description : null,
        content: content && typeof content === 'object' ? content : {},
        button_config: button_config && typeof button_config === 'object' ? button_config : null,
      })
      .select()
      .single();

    if (error) {
      console.error('Admin leerset-page insert error:', error);
      return NextResponse.json({ error: 'Failed to create leerset page' }, { status: 500 });
    }
    return NextResponse.json({ page: data });
  } catch (error) {
    console.error('Admin leerset-page create exception:', error);
    return NextResponse.json({ error: 'Failed to create leerset page' }, { status: 500 });
  }
}

// PUT /api/admin/leerset-pages — update a page (body must include id)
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
    const { id, title, description, content, button_config } = body ?? {};

    if (typeof id !== 'string' || !id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const { data, error } = await ctx.admin
      .from(TABLE)
      .update({
        ...(typeof title === 'string' ? { title: title.trim() } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(content !== undefined ? { content } : {}),
        ...(button_config !== undefined ? { button_config } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Admin leerset-page update error:', error);
      return NextResponse.json({ error: 'Failed to update leerset page' }, { status: 500 });
    }
    return NextResponse.json({ page: data });
  } catch (error) {
    console.error('Admin leerset-page update exception:', error);
    return NextResponse.json({ error: 'Failed to update leerset page' }, { status: 500 });
  }
}

// DELETE /api/admin/leerset-pages?id={uuid}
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
    console.error('Admin leerset-page delete error:', error);
    return NextResponse.json({ error: 'Failed to delete leerset page' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
