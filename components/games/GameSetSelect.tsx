'use client';

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/auth-token';

export function GameSetSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [sets, setSets] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    void authFetch('/api/game-sets').then(async (r) => {
      if (r.ok) setSets((await r.json()).sets ?? []);
    }).catch(() => {});
  }, []);
  return (
    <label className="flex items-center justify-center gap-2 bg-slate-950 px-3 py-2 text-sm text-white">
      Study gates
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="max-w-[65vw] rounded-lg border border-slate-600 bg-slate-900 px-2 py-1">
        <option value="">Off</option>
        {sets.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
      </select>
    </label>
  );
}
