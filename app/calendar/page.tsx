import { redirect } from 'next/navigation';

// The calendar UI lives inside /agenda (month/week/day/agenda views).
// /calendar was linked from the mobile bottom nav but had no route,
// producing a 404. Redirect permanently keeps old links working too.
export default function CalendarPage() {
  redirect('/agenda');
}
