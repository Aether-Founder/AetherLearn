import { NextRequest, NextResponse } from 'next/server';
import { getApiUser, getServiceClient } from '@/lib/api-auth';
import { signQuestion, verifyQuestion, shuffle } from '@/lib/server/game-questions';

export const runtime = 'nodejs';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const db = getServiceClient();
  if (!db) return NextResponse.json({ error: 'Service unavailable' }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 8192) throw new Error();
    body = JSON.parse(raw);
    if (!body || typeof body !== 'object') throw new Error();
  } catch { return NextResponse.json({ error: 'Invalid request' }, { status: 400 }); }

  if (body.action === 'issue') {
    if (typeof body.studySetId !== 'string' || !uuid.test(body.studySetId))
      return NextResponse.json({ error: 'Choose a synced study set' }, { status: 400 });
    const { data: set } = await db.from('study_sets').select('id,user_id,is_public').eq('id', body.studySetId).maybeSingle();
    if (!set || (set.user_id !== user.id && !set.is_public))
      return NextResponse.json({ error: 'Set unavailable' }, { status: 404 });
    const { data: cards, error } = await db.from('flashcards').select('id,question,answer')
      .eq('study_set_id', set.id).limit(200);
    if (error || !cards) return NextResponse.json({ error: 'Questions unavailable' }, { status: 503 });
    const valid = shuffle(cards.filter((c) => typeof c.question === 'string' && c.question.trim()
      && typeof c.answer === 'string' && c.answer.trim() && c.answer.length <= 500 && c.question.length <= 1000));
    const card = valid.find((c) => new Set(valid.map((v) => v.answer.trim().toLowerCase())).size >= 2 && c);
    if (!card) return NextResponse.json({ error: 'At least two distinct answers are required' }, { status: 422 });
    const unique = [...new Set(valid.map((c) => c.answer.trim()).filter((a) => a.toLowerCase() !== card.answer.trim().toLowerCase()))];
    const options = shuffle([card.answer.trim(), ...unique.slice(0, 3)]);
    const expiresAt = Date.now() + 120000;
    const id = signQuestion({ userId: user.id, setId: set.id, cardId: card.id, options, expiresAt });
    return NextResponse.json({ id, prompt: card.question, options, expiresAt }, { headers: { 'Cache-Control': 'no-store' } });
  }
  if (body.action === 'answer' && typeof body.questionId === 'string' && typeof body.choiceIndex === 'number') {
    const ticket = verifyQuestion(body.questionId, user.id);
    if (!ticket || !Number.isInteger(body.choiceIndex) || body.choiceIndex < 0 || body.choiceIndex >= ticket.options.length)
      return NextResponse.json({ error: 'Invalid or expired question' }, { status: 400 });
    const { data: card } = await db.from('flashcards').select('answer,study_set_id')
      .eq('id', ticket.cardId).eq('study_set_id', ticket.setId).maybeSingle();
    const { data: set } = await db.from('study_sets').select('user_id,is_public').eq('id', ticket.setId).maybeSingle();
    if (!card || !set || (set.user_id !== user.id && !set.is_public))
      return NextResponse.json({ error: 'Question unavailable' }, { status: 404 });
    const answer = ticket.options[body.choiceIndex];
    const correct = card.answer.trim().toLowerCase() === answer.toLowerCase();
    const { error } = await db.rpc('apply_economy_action', {
      p_user: user.id, p_action: 'study_answer', p_item: ticket.cardId, p_answer: answer,
    });
    if (error) return NextResponse.json({ error: 'Could not record answer' }, { status: 503 });
    return NextResponse.json({ correct }, { headers: { 'Cache-Control': 'no-store' } });
  }
  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
