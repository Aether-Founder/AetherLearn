import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ADMIN_SESSION_COOKIE, isValidAdminSession } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

// Delivers an artisan result: creates a study_set + flashcards for the
// requesting user and marks the queue item completed. Replaces the old
// browser-side decks/cards writes (RLS now denies those; canonical schema is
// study_sets/flashcards per migration 045).
const cardSchema = z.object({
  front: z.string().min(1),
  back: z.string().min(1),
  source_text: z.string().optional(),
});

const bodySchema = z.object({
  queueItemId: z.string().uuid(),
  userId: z.string().uuid(),
  fileName: z.string().min(1),
  cards: z.array(cardSchema).min(1),
});

export async function POST(request: NextRequest) {
  if (!isValidAdminSession(request.cookies.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Admin client not configured' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const { queueItemId, userId, fileName, cards } = parsed.data;
  const supabase = admin as any;

  const { data: set, error: setError } = await supabase
    .from('study_sets')
    .insert({
      user_id: userId,
      title: `Artisan: ${fileName}`,
      slug: `artisan-${queueItemId}`,
      is_public: false,
      content_json: { source: 'artisan' },
    })
    .select('id')
    .single();

  if (setError || !set) {
    console.error('Artisan deliver: study_set insert failed', setError);
    return NextResponse.json({ error: 'Failed to create study set' }, { status: 500 });
  }

  const setId = set.id as string;

  const { error: cardsError } = await supabase.from('flashcards').insert(
    cards.map((card, index) => ({
      study_set_id: setId,
      question: card.front,
      answer: card.back,
      number: '',
      order_index: index,
      metadata: card.source_text ? { source_text: card.source_text } : {},
    }))
  );

  if (cardsError) {
    console.error('Artisan deliver: flashcards insert failed', cardsError);
    // Roll back the empty set so it doesn't appear as a ghost study set.
    await supabase.from('study_sets').delete().eq('id', setId);
    return NextResponse.json({ error: 'Failed to create flashcards' }, { status: 500 });
  }

  const { error: queueError } = await supabase
    .from('artisan_queue')
    .update({
      status: 'completed',
      result_deck_id: setId,
      card_count: cards.length,
    })
    .eq('id', queueItemId);

  if (queueError) {
    console.error('Artisan deliver: queue update failed', queueError);
    return NextResponse.json({ error: 'Study set created but queue update failed' }, { status: 500 });
  }

  return NextResponse.json({ id: setId });
}
