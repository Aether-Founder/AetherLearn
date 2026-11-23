import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth';
import { loadTestWeekSubjects, readOverrides, TestWeekOverrides } from '@/lib/testweek2';

export const dynamic = 'force-dynamic';

const OVERRIDES_FILE = path.join(process.cwd(), 'content', 'toetsweek2.json');

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export async function GET(request: NextRequest) {
  if (!isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value)) {
    return unauthorized();
  }

  try {
    // Include hidden subjects too so the admin can re-enable them
    const all = loadTestWeekSubjects({ includeHidden: true });
    const overrides = readOverrides();
    return NextResponse.json({ subjects: all, overrides });
  } catch (error) {
    console.error('Error loading testweek2 admin data:', error);
    return NextResponse.json({ error: 'Failed to load subjects' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value)) {
    return unauthorized();
  }

  try {
    const body = await request.json();
    const { subjects } = body as { subjects?: Record<string, { testDate?: string; hidden?: boolean }> };

    if (!subjects || typeof subjects !== 'object' || Array.isArray(subjects)) {
      return NextResponse.json({ error: 'Invalid subjects data' }, { status: 400 });
    }

    const clean: TestWeekOverrides['subjects'] = {};
    for (const [id, value] of Object.entries(subjects)) {
      if (!value || typeof value !== 'object') continue;
      const entry: { testDate?: string; hidden?: boolean } = {};
      if (typeof value.testDate === 'string' && value.testDate) entry.testDate = value.testDate;
      if (value.hidden === true) entry.hidden = true;
      clean[id] = entry;
    }

    fs.writeFileSync(OVERRIDES_FILE, JSON.stringify({ subjects: clean }, null, 2) + '\n', 'utf-8');
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving testweek2 overrides:', error);
    return NextResponse.json({ error: 'Failed to save subjects' }, { status: 500 });
  }
}
