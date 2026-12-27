import { describe, expect, it } from 'vitest';
import { inviteQr } from '@/lib/invite-qr';

describe('invite QR', () => {
  it('renders a fixed-size code and rejects oversized links', () => {
    const grid = inviteQr('http://localhost:4422/games/lobby?pin=123456');
    expect(grid?.length).toBe(37);
    expect(grid?.every((row) => row.length === 37)).toBe(true);
    expect(inviteQr('x'.repeat(107))).toBeNull();
  });
});
