'use client';

import { useParams, useRouter } from 'next/navigation';
import ArcadeGameView from '@/components/games/ArcadeGameView';
import { getArcadeGame } from '@/lib/arcade-games';
import Link from 'next/link';

export default function ArcadeGamePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const game = getArcadeGame(params.id);

  if (!game) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-background">
        <p className="text-muted-foreground">Game not found.</p>
        <Link href="/games" className="text-primary underline">Back to games</Link>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full bg-[#03050f]">
      <ArcadeGameView game={game} onQuit={() => router.push('/games')} />
    </div>
  );
}
