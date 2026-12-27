import { describe, expect, it } from 'vitest';
import { COIN_ITEMS, COIN_THEME_IDS, getCoinItem, getSpendPrice } from '../coins';
import { getThemeById } from '../themes';

describe('coin catalog', () => {
  it('has unique IDs and positive integer prices', () => {
    expect(new Set(COIN_ITEMS.map((item) => item.id)).size).toBe(COIN_ITEMS.length);
    for (const item of COIN_ITEMS) {
      expect(Number.isInteger(item.price) && item.price > 0).toBe(true);
      expect(getCoinItem(item.id)).toEqual(item);
      expect(getSpendPrice(item.id)).toBe(item.price);
    }
  });

  it('resolves every purchased palette and rejects unknown sinks', () => {
    for (const item of COIN_ITEMS.filter((entry) => entry.kind === 'theme')) {
      expect(getThemeById(COIN_THEME_IDS[item.id])).toBeDefined();
    }
    expect(getSpendPrice('heart')).toBe(100);
    expect(getSpendPrice('full')).toBe(400);
    expect(getSpendPrice('unknown')).toBeNull();
  });
});
