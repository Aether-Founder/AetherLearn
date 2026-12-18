import { NextResponse } from 'next/server';
import { loadTestWeekSubjects } from '@/lib/examweek';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json({ subjects: loadTestWeekSubjects() });
  } catch (error) {
    console.error('Error loading examweek data:', error);
    return NextResponse.json({ subjects: [] }, { status: 500 });
  }
}
