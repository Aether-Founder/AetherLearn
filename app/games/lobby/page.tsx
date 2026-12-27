'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell, PageHeader } from '@/components/AppShell';
import { authFetch } from '@/lib/auth-token';
import { supabase } from '@/lib/supabase/client';
import { LobbyInviteQr } from '@/components/games/LobbyInviteQr';

type Lobby = { id: string; pin: string; host_id: string; game_id: string; status: string; current_question_id: string | null };
type Question = { id: string; prompt: string; options: string[]; durationMs: number };
type Snapshot = { lobby: Lobby; players: { user_id: string; score: number }[]; question: Question | null; answered: boolean };

export default function LobbyPage() {
  const [sets, setSets] = useState<{ id: string; title: string }[]>([]);
  const [setId, setSetId] = useState('');
  const [gameId, setGameId] = useState('live-classroom');
  const [pin, setPin] = useState('');
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [userId, setUserId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [opponentPosition, setOpponentPosition] = useState<number | null>(null);
  const lastSignal = useRef(0);

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('pin');
    if (initial && /^\d{6}$/.test(initial)) setPin(initial);
    void supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? ''));
    void authFetch('/api/game-sets').then(async (r) => {
      if (!r.ok) return;
      const data = await r.json() as { sets: { id: string; title: string }[] };
      setSets(data.sets ?? []);
      if (data.sets?.[0]) setSetId(data.sets[0].id);
    }).catch(() => {});
  }, []);

  const lobbyId = snapshot?.lobby.id;
  const refresh = useCallback(async (id: string) => {
    const r = await authFetch('/api/lobbies?id=' + encodeURIComponent(id), { cache: 'no-store' });
    if (r.ok) setSnapshot(await r.json() as Snapshot);
    else setError('Lobby unavailable.');
  }, []);

  useEffect(() => {
    if (!lobbyId) return;
    const channel = supabase.channel('lobby-events-' + lobbyId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'lobby_events', filter: 'lobby_id=eq.' + lobbyId }, (event) => {
        const row = event.new as { type: string; actor_id: string; payload: { position?: number } };
        if (row.type === 'signal') {
          if (row.actor_id !== userId && typeof row.payload.position === 'number') setOpponentPosition(row.payload.position);
        } else void refresh(lobbyId);
      }).subscribe();
    const timer = window.setInterval(() => void refresh(lobbyId), 15000);
    return () => { window.clearInterval(timer); void supabase.removeChannel(channel); };
  }, [lobbyId, userId, refresh]);

  async function action(kind: string, extra: Record<string, unknown> = {}) {
    setError('');
    if (kind !== 'signal') setBusy(true);
    try {
      const r = await authFetch('/api/lobbies', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: kind, lobbyId, ...extra }),
      });
      if (!r.ok) { setError('Action unavailable. Sign in, check the lobby and try again.'); return; }
      const result = await r.json() as { id: string; pin: string };
      if (kind === 'create' || kind === 'join') {
        setPin(result.pin);
        await refresh(result.id);
      } else if (kind !== 'signal' && lobbyId) await refresh(lobbyId);
    } catch { setError('Connection failed. Please try again.'); }
    finally { setBusy(false); }
  }

  const button = 'rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50';
  const lobby = snapshot?.lobby;
  const host = !!lobby && lobby.host_id === userId;
  return (
    <AppShell>
      <PageHeader eyebrow="Games" title="Classroom and Pong lobbies" description="Create a private room or join with a six-digit PIN." />
      <div className="mx-auto mt-8 max-w-2xl space-y-5">
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {!snapshot || !lobby ? (
          <>
            <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
              <h2 className="text-lg font-semibold">Host a room</h2>
              <label className="block text-sm">Room type
                <select className="mt-1 block w-full rounded-lg border border-border bg-background p-2" value={gameId} onChange={(e) => setGameId(e.target.value)}>
                  <option value="live-classroom">Live Classroom</option><option value="brain-pong">Brain Pong</option>
                </select>
              </label>
              <label className="block text-sm">Study set
                <select className="mt-1 block w-full rounded-lg border border-border bg-background p-2" value={setId} onChange={(e) => setSetId(e.target.value)}>
                  <option value="">Select a synced set</option>
                  {sets.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
              </label>
              <button className={button} disabled={busy || !setId} onClick={() => void action('create', { gameId, studySetId: setId })}>Create room</button>
              {!sets.length && <p className="text-sm text-muted-foreground">Sign in and sync a study set to host.</p>}
            </section>
            <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
              <h2 className="text-lg font-semibold">Join a room</h2>
              <input aria-label="Room PIN" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="Six-digit PIN" className="rounded-lg border border-border bg-background p-2" />
              <button className={button + ' ml-2'} disabled={busy || pin.length !== 6} onClick={() => void action('join', { pin })}>Join</button>
            </section>
          </>
        ) : (
          <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">Room {lobby.pin}</h2>
              <span className="text-sm text-muted-foreground">{lobby.status}</span>
            </div>
            <button className="rounded-lg border border-border px-3 py-2 text-sm" onClick={() => {
              void navigator.clipboard.writeText(window.location.origin + '/games/lobby?pin=' + lobby.pin).catch(() => setError('Copy the PIN to share this room.'));
            }}>Copy invite link</button>
            <LobbyInviteQr url={window.location.origin + '/games/lobby?pin=' + lobby.pin} />
            <h3 className="font-semibold">Leaderboard</h3>
            {snapshot.players.map((p, i) => <div key={p.user_id} className="flex justify-between text-sm">
              <span>{i + 1}. {p.user_id === userId ? 'You' : 'Player ' + p.user_id.slice(0, 6)}</span><strong>{p.score}</strong>
            </div>)}
            {lobby.status === 'open' && host && <div className="flex gap-2">
              <button className={button} disabled={busy} onClick={() => void action('question')}>Next question</button>
              <button className="rounded-xl border border-border px-4 py-2 text-sm" disabled={busy} onClick={() => void action('close')}>Close room</button>
            </div>}
            {lobby.status === 'open' && snapshot.question && <div className="space-y-2 rounded-xl border border-border p-3">
              <h3 className="font-semibold">{snapshot.question.prompt}</h3>
              {snapshot.question.options.map((option, i) => <button key={i} className="block w-full rounded-lg border border-border p-2 text-left text-sm hover:bg-muted"
                disabled={busy || snapshot.answered} onClick={() => void action('answer', { questionId: snapshot.question!.id, choiceIndex: i })}>{option}</button>)}
              {snapshot.answered && <p className="text-sm text-muted-foreground">Answer recorded.</p>}
            </div>}
            {lobby.status === 'open' && lobby.game_id === 'brain-pong' && <div className="space-y-2">
              <label className="block text-sm">Paddle position
                <input type="range" min="0" max="1" step="0.01" defaultValue="0.5" className="block w-full" onChange={(e) => {
                  const now = Date.now();
                  if (now - lastSignal.current >= 120) { lastSignal.current = now; void action('signal', { position: Number(e.target.value) }); }
                }} />
              </label>
              <p className="text-sm text-muted-foreground">Opponent position {opponentPosition === null ? 'waiting' : Math.round(opponentPosition * 100) + '%'}</p>
            </div>}
            <button className="text-sm text-muted-foreground underline" onClick={() => { setSnapshot(null); setOpponentPosition(null); setError(''); }}>Leave view</button>
          </section>
        )}
      </div>
    </AppShell>
  );
}
