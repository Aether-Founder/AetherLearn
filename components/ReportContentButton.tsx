'use client';

import { useState } from 'react';
import { Flag } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import type { ContentTarget } from '@/lib/compliance/takedowns';
import { Button } from '@/components/ui/button';

export function ReportContentButton({ type, id }: { type: ContentTarget; id: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('copyright');
  const [details, setDetails] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error('Sign in to report content.');
      const response = await fetch('/api/content-reports', { method: 'POST', headers: {
        Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json',
      }, body: JSON.stringify({ targetType: type, targetId: id, reason, details }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Report could not be submitted.');
      setMessage('Report submitted for review.'); setDetails('');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Report failed.'); }
    finally { setBusy(false); }
  }
  if (!open) return <Button type="button" variant="ghost" size="sm" onClick={() => { setOpen(true); setMessage(''); }}><Flag className="mr-2 h-4 w-4" />Report content</Button>;
  return <form onSubmit={submit} className="my-3 max-w-lg space-y-3 rounded-lg border border-border bg-card p-4">
    <h3 className="font-semibold">Report content</h3>
    <label className="block text-sm">Reason
      <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 block w-full rounded-md border border-border bg-background p-2">
        <option value="copyright">Copyright concern</option><option value="privacy">Privacy concern</option>
        <option value="inappropriate">Inappropriate content</option><option value="other">Other</option>
      </select>
    </label>
    <label className="block text-sm">Details
      <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={2000} className="mt-1 block w-full rounded-md border border-border bg-background p-2" />
    </label>
    <div className="flex gap-2"><Button disabled={busy} type="submit">Submit report</Button><Button type="button" variant="outline" onClick={() => setOpen(false)}>Close</Button></div>
    {message && <p role="status" className="text-sm">{message}</p>}
  </form>;
}
