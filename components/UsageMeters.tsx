'use client';

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/auth-token';
import { Infinity as InfinityIcon } from 'lucide-react';

interface UsageFeature {
  feature: string;
  used: number;
  cap: number | null;
  remaining: number | null;
}

interface UsageResponse {
  plan: string;
  plan_status: string;
  active: boolean;
  features: UsageFeature[];
}

const FEATURE_LABELS: Record<string, string> = {
  ai_summary: 'AI summaries',
  flashcard_generate: 'AI flashcards',
  ai_chat: 'AI chat messages',
};

const PLAN_LABELS: Record<string, string> = {
  basis: 'Basis (free)',
  plus: 'Plus',
  pro: 'Pro',
};

/** Usage meters — shows plan limits usage so users see value before any wall. */
export function UsageMeters() {
  const [data, setData] = useState<UsageResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    authFetch('/api/usage')
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((json) => {
        if (active) setData(json);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (failed) return null;
  if (!data) {
    return <div className="h-24 animate-pulse rounded-lg bg-muted" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Current plan</span>
        <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-semibold">
          {PLAN_LABELS[data.plan] ?? data.plan}
        </span>
      </div>
      <div className="space-y-3">
        {data.features.map((f) => {
          const pct =
            f.cap === null ? 100 : Math.min(100, Math.round((f.used / f.cap) * 100));
          return (
            <div key={f.feature}>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  {FEATURE_LABELS[f.feature] ?? f.feature}
                </span>
                <span className="font-medium tabular-nums">
                  {f.cap === null ? (
                    <span className="inline-flex items-center gap-1">
                      {f.used} <InfinityIcon className="h-3 w-3" />
                    </span>
                  ) : (
                    `${f.used} / ${f.cap}`
                  )}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full rounded-full transition-all ${
                    f.cap !== null && f.remaining === 0
                      ? 'bg-destructive'
                      : 'bg-primary'
                  }`}
                  style={{ width: `${f.cap === null ? 100 : pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Monthly usage resets on the 1st. During the free launch all features are
        unlimited — these meters show what paid tiers will keep generous.
      </p>
    </div>
  );
}
