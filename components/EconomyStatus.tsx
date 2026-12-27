'use client';

import { useEffect, useRef, useState } from 'react';
import { useColorTheme } from '@/components/ColorThemeProvider';
import { COIN_THEME_IDS } from '@/lib/coins';
import { getThemeById } from '@/lib/themes';
import { Flame, Zap, Heart, Coins } from 'lucide-react';
import Link from 'next/link';
import { ECONOMY_CHANGED, getGamificationState, type GamificationState } from '@/lib/gamification';

export function EconomyStatus({ className = "flex items-center gap-1" }: { className?: string }) {
  const [state, setState] = useState<GamificationState | null>(null);
  useEffect(() => {
    let live = true;
    const refresh = () => { void getGamificationState().then((s) => { if (live) setState(s); }); };
    const changed = (event: Event) => {
      const next = (event as CustomEvent<GamificationState>).detail;
      if (next?.inventory) setState(next);
      else refresh();
    };
    refresh();
    const timer = window.setInterval(refresh, 360000);
    window.addEventListener('focus', refresh);
    window.addEventListener(ECONOMY_CHANGED, changed);
    return () => {
      live = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener(ECONOMY_CHANGED, changed);
    };
  }, []);
  if (!state) return null;
  const pill = 'inline-flex items-center gap-1 rounded-full border border-border bg-card px-1.5 py-1 text-xs font-semibold tabular-nums';
  return (
    <div className={className} aria-label="Study rewards">
      <span className={pill} title="Study streak"><Flame className="h-3.5 w-3.5 text-orange-500" />{state.streakDays}</span>
      <span className={pill} title="Energy"><Zap className="h-3.5 w-3.5 text-amber-500" />{state.energy}</span>
      <span className={pill} title="Hearts"><Heart className="h-3.5 w-3.5 text-rose-500" />{state.hearts}</span>
      <Link href="/coin-shop" className={pill + ' hover:border-primary'} title="Open coin shop"><Coins className="h-3.5 w-3.5 text-yellow-500" />{state.studyCoins}</Link>
    </div>
  );
}

export function EquippedCosmetics() {
  const { setSelectedTheme } = useColorTheme();
  const setThemeRef = useRef(setSelectedTheme);
  setThemeRef.current = setSelectedTheme;
  useEffect(() => {
    let live = true;
    const apply = (state: GamificationState | null) => {
      if (!live) return;
      const themeItem = state?.inventory.find((i) => i.kind === 'theme' && i.equipped)?.item_id;
      const savedTheme = localStorage.getItem('aether-selected-theme');
      if (themeItem && (!savedTheme || savedTheme.startsWith('coin-'))) {
        const theme = getThemeById(COIN_THEME_IDS[themeItem] ?? '');
        if (theme && theme.id !== savedTheme) setThemeRef.current(theme);
      } else if (!themeItem && savedTheme?.startsWith('coin-')) {
        const theme = getThemeById('aether');
        if (theme) setThemeRef.current(theme);
      }
      const font = state?.inventory.find((i) => i.kind === 'font' && i.equipped)?.item_id;
      const border = state?.inventory.find((i) => i.kind === 'border' && i.equipped)?.item_id;
      const fonts: Record<string, string> = {
        'font:inter': '',
        'font:serif': 'Georgia, Cambria, serif',
        'font:mono': 'ui-monospace, SFMono-Regular, Consolas, monospace',
      };
      if (font && fonts[font]) document.body.style.fontFamily = fonts[font];
      else document.body.style.removeProperty('font-family');
      if (border) document.documentElement.dataset.coinBorder = border.split(':')[1];
      else delete document.documentElement.dataset.coinBorder;
    };
    void getGamificationState().then(apply);
    const changed = (event: Event) => {
      const next = (event as CustomEvent<GamificationState>).detail;
      if (next?.inventory) apply(next);
      else void getGamificationState().then(apply);
    };
    window.addEventListener(ECONOMY_CHANGED, changed);
    return () => {
      live = false;
      window.removeEventListener(ECONOMY_CHANGED, changed);
      document.body.style.removeProperty('font-family');
      delete document.documentElement.dataset.coinBorder;
    };
  }, []);
  return null;
}
