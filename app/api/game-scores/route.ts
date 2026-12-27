import { NextRequest, NextResponse } from 'next/server';
import { getApiUser, getServiceClient } from '@/lib/api-auth';

export const dynamic = 'force-dynamic';
const SCORE_GAMES = ['study-runner','match','blast','blocks','sprint','type-rush'] as const;
const lower = new Set<string>(['match']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const db = getServiceClient();
  if (!db) return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
  const { data, error } = await db.from('game_high_scores').select('game_id,scope_id,score,updated_at')
    .eq('user_id', user.id).order('updated_at', { ascending: false }).limit(200);
  return error ? NextResponse.json({ error: 'Unavailable' }, { status: 503 })
    : NextResponse.json({ scores: data }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const db = getServiceClient();
  if (!db) return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 1024) throw new Error();
    body = JSON.parse(raw);
    if (!body || typeof body !== 'object') throw new Error();
  } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }
  const game = body.gameId;
  const scope = body.studySetId ?? 'arcade';
  const score = body.score;
  if (typeof game !== 'string' || !(SCORE_GAMES as readonly string[]).includes(game)
    || typeof scope !== 'string' || (scope !== 'arcade' && !uuid.test(scope))
    || typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 1e9)
    return NextResponse.json({ error: 'Invalid score' }, { status: 400 });
  if (scope !== 'arcade') {
    const { data: set } = await db.from('study_sets').select('user_id,is_public').eq('id', scope).maybeSingle();
    if (!set || (set.user_id !== user.id && !set.is_public))
      return NextResponse.json({ error: 'Set unavailable' }, { status: 404 });
  }
  const { data, error } = await db.rpc('record_game_score', {
    p_user: user.id, p_game: game, p_scope: scope, p_score: score, p_lower: lower.has(game),
  });
  return error ? NextResponse.json({ error: 'Score unavailable' }, { status: 503 }) : NextResponse.json({ best: data });
}
