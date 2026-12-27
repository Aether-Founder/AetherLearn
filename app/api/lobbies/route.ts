import { randomInt } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getApiUser, getServiceClient } from '@/lib/api-auth';
import { shuffle } from '@/lib/server/game-questions';
import { rateLimitOrNull } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (status = 400) => NextResponse.json({ error: 'Lobby action unavailable' }, { status });

export async function GET(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) return fail(401);
  const db = getServiceClient();
  if (!db) return fail(503);
  const id = request.nextUrl.searchParams.get('id');
  if (!id || !uuid.test(id)) return fail();
  const { data: member } = await db.from('lobby_players').select('user_id').eq('lobby_id', id).eq('user_id', user.id).maybeSingle();
  if (!member) return fail(404);
  const [{ data: lobby }, { data: players }, { data: events }] = await Promise.all([
    db.from('lobbies').select('id,pin,host_id,game_id,status,current_question_id,expires_at').eq('id', id).single(),
    db.from('lobby_players').select('user_id,score').eq('lobby_id', id).order('score', { ascending: false }),
    db.from('lobby_events').select('type,payload,created_at').eq('lobby_id', id).eq('type', 'question').order('id', { ascending: false }).limit(1),
  ]);
  if (!lobby) return fail(404);
  const question = events?.[0]?.payload ?? null;
  let answered = false;
  if (lobby.current_question_id) {
    const { data } = await db.from('lobby_answers').select('user_id')
      .eq('question_id', lobby.current_question_id).eq('user_id', user.id).maybeSingle();
    answered = !!data;
  }
  return NextResponse.json({ lobby, players: players ?? [], question, answered }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) return fail(401);
  const db = getServiceClient();
  if (!db) return fail(503);
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 2048) throw new Error();
    body = JSON.parse(raw);
    if (!body || typeof body !== 'object') throw new Error();
  } catch { return fail(); }
  const action = body.action;
  if (typeof action !== 'string' || !['create','join','question','answer','signal','close'].includes(action)) return fail();
  const id = typeof body.lobbyId === 'string' && uuid.test(body.lobbyId) ? body.lobbyId : null;
  const pin = typeof body.pin === 'string' && /^[0-9]{6}$/.test(body.pin) ? body.pin : null;
  const setId = typeof body.studySetId === 'string' && uuid.test(body.studySetId) ? body.studySetId : null;
  const game = typeof body.gameId === 'string' && ['brain-pong','live-classroom'].includes(body.gameId) ? body.gameId : null;
  if (action === 'create' && (!setId || !game)) return fail();
  if (action === 'join' && !pin) return fail();
  if (action === 'join') {
    const limited = await rateLimitOrNull(request, 'auth');
    if (limited) return limited;
  }
  if (!['create','join'].includes(action) && !id) return fail();

  const args: Record<string, unknown> = {
    p_user: user.id, p_action: action, p_lobby: id, p_pin: pin, p_game: game, p_set: setId,
  };
  if (action === 'question') {
    const { data: lobby } = await db.from('lobbies').select('host_id,study_set_id').eq('id', id).maybeSingle();
    if (!lobby || lobby.host_id !== user.id) return fail(403);
    const { data: cards } = await db.from('flashcards').select('question,answer').eq('study_set_id', lobby.study_set_id).limit(200);
    const valid = shuffle((cards ?? []).filter((c) => typeof c.question === 'string' && c.question.trim()
      && typeof c.answer === 'string' && c.answer.trim() && c.question.length <= 1000 && c.answer.length <= 500));
    const card = valid[0];
    const others = [...new Set(valid.map((c) => c.answer.trim()).filter((a) => a.toLowerCase() !== card?.answer.trim().toLowerCase()))];
    if (!card || !others.length) return fail(422);
    const options = shuffle([card.answer.trim(), ...others.slice(0, 3)]);
    args.p_payload = { prompt: card.question, options };
    args.p_correct = options.indexOf(card.answer.trim());
  }
  if (action === 'answer') {
    if (typeof body.questionId !== 'string' || !uuid.test(body.questionId)
      || typeof body.choiceIndex !== 'number' || !Number.isInteger(body.choiceIndex) || body.choiceIndex < 0 || body.choiceIndex > 7) return fail();
    args.p_question = body.questionId;
    args.p_choice = body.choiceIndex;
  }
  if (action === 'signal') {
    if (typeof body.position !== 'number' || !Number.isFinite(body.position) || body.position < 0 || body.position > 1) return fail();
    args.p_payload = { position: body.position };
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    if (action === 'create') args.p_pin = String(randomInt(100000, 1000000));
    const { data, error } = await db.rpc('lobby_action', args);
    if (!error) return NextResponse.json(data);
    if (action !== 'create' || error.code !== '23505') return fail(409);
  }
  return fail(503);
}
