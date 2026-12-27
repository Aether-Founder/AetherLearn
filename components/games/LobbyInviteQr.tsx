'use client';

import { useMemo } from 'react';
import { inviteQr } from '@/lib/invite-qr';

export function LobbyInviteQr({ url }: { url: string }) {
  const matrix = useMemo(() => inviteQr(url), [url]);
  if (!matrix) return <p className="text-sm text-muted-foreground">Invite URL is too long for a QR code. Share the PIN instead.</p>;
  const path = matrix.flatMap((row, y) => row.flatMap((dark, x) => dark ? ['M' + (x + 4) + ',' + (y + 4) + 'h1v1h-1z'] : [])).join('');
  return <svg role="img" aria-label="Scan to join the lobby" viewBox="0 0 45 45" className="h-36 w-36 rounded-lg bg-white" shapeRendering="crispEdges">
    <rect width="45" height="45" fill="white" /><path d={path} fill="black" />
  </svg>;
}
