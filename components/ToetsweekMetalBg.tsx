'use client';

import type { ReactNode } from 'react';
import MoltenMetal from './MoltenMetal';

export function ToetsweekMetalBg({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-0">
        <MoltenMetal
          colors={['#0A1633', '#1D4ED8', '#38BDF8']}
          coreColor="#DBEAFE"
          backgroundColor="transparent"
          speed={0.35}
          scale={4}
          detail={3}
          glow={1.6}
          thickness={1}
          haze={0.75}
          mouseInteraction={false}
          flareOnClick={false}
          lightMode={false}
          swirl={1}
          turbulence={0.2}
          brightness={1.3}
          colorMode="molten"
          rotation={0}
          offsetX={0}
          offsetY={0}
          drift={0}
          grain={0.05}
          opacity={1}
          intro
          mouseStrength={0}
          paused={false}
        />
      </div>
      <div className="relative z-10">{children}</div>
    </>
  );
}
