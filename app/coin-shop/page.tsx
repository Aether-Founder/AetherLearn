'use client';

import { useEffect, useState } from 'react';
import { Coins, Check, ShoppingBag } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/AppShell';
import { useColorTheme } from '@/components/ColorThemeProvider';
import { COIN_ITEMS, COIN_THEME_IDS, type CoinItem } from '@/lib/coins';
import { economyAction, getGamificationState, type GamificationState } from '@/lib/gamification';
import { getThemeById } from '@/lib/themes';

export default function CoinShopPage() {
  const { selectedTheme, setSelectedTheme } = useColorTheme();
  const [state, setState] = useState<GamificationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    void getGamificationState().then((s) => { setState(s); setLoading(false); });
  }, []);

  async function act(item: CoinItem) {
    if (!state || busy) return;
    const owned = state.inventory.find((entry) => entry.item_id === item.id);
    setBusy(true);
    setMessage('');
    const next = await economyAction(owned?.equipped ? 'unequip' : owned ? 'equip' : 'purchase', { item: item.id });
    if (!next) {
      setMessage('This action could not be completed. Check your balance and try again.');
    } else {
      setState(next);
      setMessage(owned?.equipped ? 'Cosmetic removed.' : owned ? 'Cosmetic equipped.' : 'Purchased. Select Equip to use it.');
      if (owned?.equipped && item.kind === 'theme' && selectedTheme.id === COIN_THEME_IDS[item.id]) { setSelectedTheme(getThemeById('aether')!); }
      if (owned && !owned.equipped && item.kind === 'theme') {
        const theme = getThemeById(COIN_THEME_IDS[item.id] ?? '');
        if (theme) setSelectedTheme(theme);
      }
    }
    setBusy(false);
  }

  return (
    <AppShell>
      <PageHeader eyebrow="Study rewards" title="Coin shop" description="Spend study coins on cosmetics for your learning space." />
      <div className="mx-auto mt-8 max-w-5xl space-y-8">
        {loading ? <p className="text-muted-foreground">Loading your balance…</p> : state ? (
          <>
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-4">
              <Coins className="h-5 w-5 text-yellow-500" />
              <span className="font-semibold">{state.studyCoins.toLocaleString()} study coins</span>
            </div>
            {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
            {(['theme', 'font', 'border'] as const).map((kind) => (
              <section key={kind}>
                <h2 className="mb-3 text-xl font-semibold">{{ theme: 'Color palettes', font: 'Fonts', border: 'Avatar borders' }[kind]}</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {COIN_ITEMS.filter((item) => item.kind === kind).map((item) => {
                    const owned = state.inventory.find((entry) => entry.item_id === item.id);
                    return (
                      <article key={item.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
                        {kind === 'font' ? (
                          <div className="rounded-xl bg-muted p-4 text-2xl" style={{ fontFamily: item.preview }}>Aa Bb</div>
                        ) : (
                          <div className="flex h-16 items-center justify-center rounded-xl bg-muted">
                            <span className="h-10 w-10 rounded-full" style={{ backgroundColor: item.preview }} />
                          </div>
                        )}
                        <h3 className="font-semibold">{item.name}</h3>
                        <button type="button" disabled={busy || (!owned && state.studyCoins < item.price)}
                          onClick={() => void act(item)}
                          className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">
                          {owned?.equipped ? <><Check className="h-4 w-4" /> Remove</> : owned ? 'Equip' : <><ShoppingBag className="h-4 w-4" /> {item.price} coins</>}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </>
        ) : <p className="text-muted-foreground">Sign in to use the coin shop. If you are signed in, the economy service may be unavailable.</p>}
      </div>
    </AppShell>
  );
}

