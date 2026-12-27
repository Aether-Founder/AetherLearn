'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppShell, PageHeader } from '@/components/AppShell';
import { Button } from '@/components/ui/button';

type Report = { id: string; target_type: string; target_id: string; reason: string; details: string; status: string; created_at: string };

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [message, setMessage] = useState('Loading reports…');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/content-reports', { cache: 'no-store' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Admin sign-in required.' : 'Reports unavailable.');
      const data = await response.json(); setReports(data); setMessage(data.length ? '' : 'No reports yet.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Reports unavailable.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function review(id: string, action: 'dismiss' | 'takedown') {
    if (action === 'takedown' && !window.confirm('Remove this content from public access?')) return;
    setBusy(true);
    try {
      const response = await fetch('/api/admin/content-reports', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action }) });
      if (!response.ok) throw new Error('Review failed.');
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Review failed.'); }
    finally { setBusy(false); }
  }
  return <AppShell><PageHeader title="Content reports" description="Review reports and manage public access to content." />
    {message && <p role="status" className="my-4 text-sm text-muted-foreground">{message}</p>}
    <div className="mt-6 space-y-3">{reports.map((report) => <article key={report.id} className="space-y-2 rounded-xl border border-border bg-card p-4">
      <h2 className="font-semibold">{report.target_type} · {report.target_id}</h2>
      <p className="text-sm text-muted-foreground">{report.reason} · {report.status} · {new Date(report.created_at).toLocaleDateString()}</p>
      {report.details && <p className="text-sm">{report.details}</p>}
      {report.status === 'pending' && <div className="flex gap-2"><Button variant="outline" disabled={busy} onClick={() => review(report.id, 'dismiss')}>Dismiss</Button>
        <Button variant="destructive" disabled={busy} onClick={() => review(report.id, 'takedown')}>Take down</Button></div>}
    </article>)}</div>
  </AppShell>;
}
