'use client';

import MoltenMetal from '@/components/MoltenMetal';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function MoltenMetalPage() {
  return (
    <div style={{ position: 'fixed', inset: 0, touchAction: 'none' }}>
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
  );
}
