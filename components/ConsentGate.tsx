'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

// OAuth creates an account without passing signup metadata. Request the same
// acknowledgement after login, and record it on the server.
export function ConsentGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<'loading' | 'ready' | 'required' | 'error'>('loading');
  const [checked, setChecked] = useState(false);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setState('ready'); return;
    }
    let active = true;
    async function check(accessToken?: string) {
      if (!accessToken) { if (active) setState('ready'); return; }
      if (active) setToken(accessToken);
      try {
        const response = await fetch('/api/account/consent', { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' });
        if (!response.ok) throw new Error('Unavailable');
        const data = await response.json();
        if (active) setState(data.confirmed ? 'ready' : 'required');
      } catch { if (active) setState('error'); }
    }
    supabase.auth.getSession().then(({ data }) => check(data.session?.access_token)).catch(() => { if (active) setState('error'); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Avoid making Supabase calls inside the auth callback.
      setTimeout(() => { if (active) void check(session?.access_token); }, 0);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [retry]);
  async function confirm() {
    setBusy(true);
    try {
      const response = await fetch('/api/account/consent', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ acknowledged: checked }) });
      if (!response.ok) throw new Error('Unavailable');
      setState('ready');
    } catch { setState('error'); }
    finally { setBusy(false); }
  }
  if (state === 'ready') return <>{children}</>;
  if (state === 'loading') return <div className="min-h-screen bg-background" />;
  return <main className="flex min-h-screen items-center justify-center bg-background p-5">
    <div className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6">
      {state === 'error' ? <><h1 className="text-xl font-semibold">Account settings unavailable</h1><p className="text-sm text-muted-foreground">Please try again.</p><Button onClick={() => { setState('loading'); setRetry((n) => n + 1); }}>Retry</Button></> :
        <><h1 className="text-xl font-semibold">Confirm account eligibility</h1>
          <label className="flex items-start gap-3 text-sm"><input className="mt-1" type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />I am 18 or older, or I have permission from a parent or guardian.</label>
          <Button disabled={!checked || busy} onClick={confirm}>Confirm and continue</Button></>}
      <Button variant="ghost" onClick={() => { void supabase.auth.signOut({ scope: 'local' }); }}>Sign out</Button>
    </div>
  </main>;
}
