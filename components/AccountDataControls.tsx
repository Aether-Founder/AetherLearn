'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

export function AccountDataControls() {
  const [confirm, setConfirm] = useState(false);
  const [password, setPassword] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function headers() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new Error('Please sign in again.');
    return { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' };
  }
  async function exportData() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/account/export', { headers: await headers() });
      if (!response.ok) throw new Error('Could not export your data.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a'); link.href = url; link.download = 'aetherlearn-data.json'; link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Export failed.'); }
    finally { setBusy(false); }
  }
  async function deleteAccount() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/account/delete', { method: 'POST', headers: await headers(), body: JSON.stringify({ confirmation: word, password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Deletion failed.');
      await supabase.auth.signOut({ scope: 'local' });
      window.location.assign('/landing');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Deletion failed.'); setBusy(false); }
  }
  return <section className="space-y-3 border-t border-border pt-5">
    <h3 className="font-semibold">Your data</h3>
    <Button variant="outline" disabled={busy} onClick={exportData}>Export my data</Button>
    {!confirm ? <div><Button variant="destructive" disabled={busy} onClick={() => setConfirm(true)}>Delete account</Button></div> :
      <div className="space-y-3 rounded-lg border border-destructive/40 p-4">
        <p className="text-sm">This permanently deletes your account and associated data. Enter DELETE and your password to confirm. If you use a social sign-in, sign in again before deleting.</p>
        <input aria-label="Current password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Current password" className="w-full rounded-md border border-border bg-background px-3 py-2" />
        <input aria-label="Type DELETE" value={word} onChange={(e) => setWord(e.target.value)} placeholder="DELETE" className="w-full rounded-md border border-border bg-background px-3 py-2" />
        <div className="flex gap-2"><Button variant="destructive" disabled={busy || word !== 'DELETE'} onClick={deleteAccount}>Permanently delete</Button>
          <Button variant="outline" disabled={busy} onClick={() => { setConfirm(false); setPassword(''); setWord(''); }}>Cancel</Button></div>
      </div>}
    {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
  </section>;
}
