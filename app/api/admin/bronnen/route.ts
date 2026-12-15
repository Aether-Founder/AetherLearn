import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

const BUCKET = 'bronnen';
const MAX_FILE_SIZE = 200 * 1024 * 1024; // 200MB safety cap for source PDFs/videos
const ALLOWED_EXTENSIONS = /\.(pdf|mp4|webm|mp3|wav|png|jpe?g|gif|txt|md|docx?|pptx?|xlsx?|csv)$/i;

function isAuthorized(request: NextRequest) {
  return isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value);
}

function sanitizeSegment(value: string) {
  return value.replace(/[^\w.\-()]+/g, '_');
}

// POST /api/admin/bronnen — multipart form upload into bronnen/{subjectId}/
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Storage admin not configured' }, { status: 503 });
  }

  try {
    const formData = await request.formData();
    const subjectId = sanitizeSegment(String(formData.get('subjectId') ?? '').trim());
    const file = formData.get('file');

    if (!subjectId || subjectId.includes('..')) {
      return NextResponse.json({ error: 'Valid subjectId is required' }, { status: 400 });
    }
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: 'File exceeds 200MB limit' }, { status: 413 });
    }
    const safeName = sanitizeSegment(file.name);
    if (!ALLOWED_EXTENSIONS.test(safeName)) {
      return NextResponse.json({ error: 'File type not allowed' }, { status: 415 });
    }

    const path = `${subjectId}/${Date.now()}_${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error } = await admin.storage
      .from(BUCKET)
      .upload(path, buffer, { contentType: file.type || undefined, upsert: false });

    if (error) {
      console.error('Bronnen upload error:', error);
      return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
    }
    return NextResponse.json({ success: true, path });
  } catch (error) {
    console.error('Bronnen upload exception:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

// DELETE /api/admin/bronnen?path={subjectId}/{file}
export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Storage admin not configured' }, { status: 503 });
  }

  const path = request.nextUrl.searchParams.get('path') ?? '';
  // Only allow deletes inside a single subject folder: {segment}/{filename}
  const parts = path.split('/');
  if (
    parts.length !== 2 ||
    !parts.every((p) => p && !p.includes('..') && sanitizeSegment(p) === p)
  ) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }

  const { error } = await admin.storage.from(BUCKET).remove([path]);
  if (error) {
    console.error('Bronnen delete error:', error);
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
