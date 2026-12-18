import { redirect } from 'next/navigation';

// /dashboard is retired — the classic homepage at / is the logged-in home.
export default function DashboardPage() {
  redirect('/');
}
