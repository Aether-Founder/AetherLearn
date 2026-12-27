import { NextResponse } from 'next/server';

// Usage tracking is disabled until the post-launch privacy review.
export async function POST() {
  return NextResponse.json({ error: 'Usage tracking is disabled' }, { status: 410 });
}
