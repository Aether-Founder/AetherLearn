'use client';

import { useParams, useRouter } from 'next/navigation';
import ArcadeGameView from '@/components/games/ArcadeGameView';
import { getArcadeGame } from '@/lib/arcade-games';
import Link from 'next/link';
import { GameSetSelect } from '@/components/games/GameSetSelect';
import { useState } from 'react';

export default function ArcadeGamePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const game = getArcadeGame(params.id);
  const [studySetId, setStudySetId] = useState('');

  if (!game || !game.available) {
    return (
      <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-background">
        <p className="text-muted-foreground">This game is awaiting its prototype.</p>
        <Link href="/games" className="text-primary underline">Back to games</Link>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full flex-col bg-[#03050f]">
      <GameSetSelect value={studySetId} onChange={setStudySetId} />
      <div className="min-h-0 flex-1">
        <ArcadeGameView game={game} studySetId={studySetId || undefined} onQuit={() => router.push('/games')} />
      </div>
    </div>
  );
}
