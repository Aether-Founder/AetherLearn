import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser } from '@/lib/supabase/request';
import { createCalendarEventInsert, serializeCalendarEvent } from '@/lib/supabase/calendar-events';

export async function GET(request: NextRequest) {
  try {
    const { client, user, error: authError } = await getRequestUser(request);
    if (authError || !user) {
      return NextResponse.json({ events: [] });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    let query = client
      .from('calendar_events')
      .select('*')
      .eq('user_id', user.id)
      .order('event_date')
      .limit(1000);

    if (startDate) query = query.gte('event_date', startDate.slice(0, 10));
    if (endDate) query = query.lte('event_date', endDate.slice(0, 10));

    const { data, error } = await query;
    if (error) {
      console.warn('Calendar DB GET query error (falling back to empty events array):', error);
      return NextResponse.json({ events: [] });
    }

    return NextResponse.json({ events: (data || []).map(serializeCalendarEvent) });
  } catch (error) {
    console.warn('Get calendar events exception (returning empty list):', error);
    return NextResponse.json({ events: [] });
  }
}

export async function POST(request: NextRequest) {
  let requestBody: any = {};

  try {
    requestBody = await request.json();
  } catch {
    /* empty */
  }

  try {
    const { client, user, error: authError } = await getRequestUser(request);

    if (authError || !user) {
      // Guests cannot persist events server-side. Return an explicit error
      // instead of a fabricated event that looks saved but is silently dropped.
      return NextResponse.json(
        { error: 'Authentication required to create calendar events', guest: true },
        { status: 401 }
      );
    }

    const insert = createCalendarEventInsert(user.id, requestBody);
    const { data, error } = await client.from('calendar_events').insert(insert).select().single();

    if (error || !data) {
      console.error('Calendar DB insert error:', error);
      return NextResponse.json({ error: 'Failed to create calendar event' }, { status: 500 });
    }

    return NextResponse.json({ event: serializeCalendarEvent(data) });
  } catch (error) {
    console.error('POST calendar event error:', error);
    return NextResponse.json({ error: 'Failed to create calendar event' }, { status: 500 });
  }
}
