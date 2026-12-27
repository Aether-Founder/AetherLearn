import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';

export const metadata: Metadata = { title: 'Rights holder contact | AetherLearn' };
export const dynamic = 'force-dynamic';
export default function RightsContactPage() {
  const configuredEmail = process.env.NEXT_PUBLIC_RIGHTS_CONTACT_EMAIL || '';
  const email = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(configuredEmail) ? configuredEmail : '';
  return <PublicPageShell><div className="max-w-2xl space-y-6">
    <h1 className="font-display text-4xl font-semibold">Rights holder contact</h1>
    <p className="text-muted-foreground">For copyright notices, privacy concerns, or other requests about material on AetherLearn, contact our review team.</p>
    {email ? <a className="inline-flex rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground" href={`mailto:${email}?subject=AetherLearn%20rights%20holder%20notice`}>Email a rights holder notice</a> :
      <p role="status" className="rounded-lg border border-border p-3 text-sm text-muted-foreground">The rights holder contact address is currently unavailable.</p>}
    <section className="space-y-3"><h2 className="text-xl font-semibold">What to include</h2>
      <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
        <li>The URL or identifier of the material concerned.</li>
        <li>A description of the concern and, for copyright notices, the work and your authority to act.</li>
        <li>A contact address so we can respond.</li>
      </ul>
    </section>
    <Link href="/privacy" className="text-sm underline">Privacy policy</Link>
  </div></PublicPageShell>;
}
