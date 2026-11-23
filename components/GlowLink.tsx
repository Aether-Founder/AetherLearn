'use client';

import Link from 'next/link';
import type { MouseEvent, MouseEventHandler, ReactNode } from 'react';

type GlowLinkProps = {
  href: string;
  className?: string;
  children: ReactNode;
  onContextMenu?: MouseEventHandler<HTMLAnchorElement>;
};

/**
 * Card-style link with a radial hover glow that follows the mouse cursor.
 * The glow position is written to --mx/--my CSS vars (no re-render).
 */
export function GlowLink({ href, className, children, onContextMenu }: GlowLinkProps) {
  const handleMouseMove = (e: MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <Link
      href={href}
      onMouseMove={handleMouseMove}
      onContextMenu={onContextMenu}
      className={`glow-card ${className ?? ''}`}
    >
      {children}
    </Link>
  );
}
