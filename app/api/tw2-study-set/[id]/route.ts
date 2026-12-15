import { NextRequest, NextResponse } from 'next/server';
import { getTw2StudySet } from '@/lib/tw2-study-sets';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const set = getTw2StudySet(decodeURIComponent(params.id));
  if (!set) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }
  return NextResponse.json(set);
}
