export type CosmeticKind = 'theme' | 'font' | 'border';

export interface CoinItem {
  id: string;
  kind: CosmeticKind;
  name: string;
  price: number;
  preview: string;
}

export const COIN_ITEMS: readonly CoinItem[] = [
  { id: 'theme:aurora', kind: 'theme', name: 'Aurora palette', price: 180, preview: '#42e6ad' },
  { id: 'theme:after-dark', kind: 'theme', name: 'After Dark palette', price: 180, preview: '#fca6d1' },
  { id: 'theme:blueberry', kind: 'theme', name: 'Blueberry palette', price: 180, preview: '#add7ff' },
  { id: 'font:inter', kind: 'font', name: 'Inter', price: 120, preview: 'Inter' },
  { id: 'font:serif', kind: 'font', name: 'Classic serif', price: 120, preview: 'Georgia' },
  { id: 'font:mono', kind: 'font', name: 'Monospace', price: 120, preview: 'monospace' },
  { id: 'border:mint', kind: 'border', name: 'Mint border', price: 150, preview: '#34d399' },
  { id: 'border:gold', kind: 'border', name: 'Gold border', price: 150, preview: '#eab308' },
  { id: 'border:violet', kind: 'border', name: 'Violet border', price: 150, preview: '#a78bfa' },
];

export const HEART_PRICES = { heart: 100, full: 400 } as const;

export function getCoinItem(id: string): CoinItem | undefined {
  return COIN_ITEMS.find((item) => item.id === id);
}

export function getSpendPrice(sink: string): number | null {
  if (sink === 'heart') return HEART_PRICES.heart;
  if (sink === 'full') return HEART_PRICES.full;
  return getCoinItem(sink)?.price ?? null;
}


export const COIN_THEME_IDS: Record<string, string> = {
  'theme:aurora': 'coin-aurora',
  'theme:after-dark': 'coin-after-dark',
  'theme:blueberry': 'coin-blueberry',
};
