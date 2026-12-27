import { NextRequest, NextResponse } from 'next/server';
import { getApiUser, getServiceClient } from '@/lib/api-auth';
import { getCoinItem, getSpendPrice } from '@/lib/coins';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const user = await getApiUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const service = getServiceClient();
  if (!service) return NextResponse.json({ error: 'Economy unavailable' }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 2048) throw new Error('Request too large');
    body = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid request');
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
  const action = body.action;
  if (typeof action !== 'string' || !['state','start_game','finish_game','study_answer','refill','purchase','equip','unequip'].includes(action)) {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  }
  const item = typeof body.item === 'string' ? body.item : null;
  const product = item ? getCoinItem(item) : undefined;
  if ((action === 'purchase' || action === 'equip' || action === 'unequip') && !product) {
    return NextResponse.json({ error: 'Unknown item' }, { status: 400 });
  }
  if (action === 'refill' && item !== 'heart' && item !== 'full') {
    return NextResponse.json({ error: 'Invalid refill' }, { status: 400 });
  }
  if (action === 'study_answer' && (!item || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item)
    || typeof body.answer !== 'string' || body.answer.length > 2000)) {
    return NextResponse.json({ error: 'Invalid answer' }, { status: 400 });
  }
  const session = typeof body.sessionId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.sessionId) ? body.sessionId : null;
  const score = typeof body.score === 'number' && Number.isFinite(body.score) ? Math.min(1000000, Math.max(0, Math.floor(body.score))) : 0;
  if (action === 'finish_game' && !session) return NextResponse.json({ error: 'Invalid session' }, { status: 400 });
  const { data, error } = await service.rpc('apply_economy_action', {
    p_user: user.id, p_action: action, p_session: session, p_score: score, p_answer: action === 'study_answer' ? body.answer : null, p_reverse: body.reverse === true,
    p_unlimited: (process.env.NEXT_PUBLIC_LAUNCH_UNLIMITED ?? 'true') !== 'false',
    p_item: item, p_kind: product?.kind ?? null,
    p_price: (action === 'purchase' || action === 'refill') && item ? getSpendPrice(item) ?? 0 : 0,
  });
  if (error) {
    console.error('Economy action failed', error.code, error.message);
    return NextResponse.json({ error: 'Economy action unavailable' }, { status: 409 });
  }
  const { data: inventory, error: inventoryError } = await service.from('coin_inventory')
    .select('item_id,kind,equipped').eq('user_id', user.id);
  if (inventoryError) return NextResponse.json({ error: 'Inventory unavailable' }, { status: 503 });
  return NextResponse.json({ ...data, inventory: inventory ?? [] }, { headers: { 'Cache-Control': 'no-store' } });
}
