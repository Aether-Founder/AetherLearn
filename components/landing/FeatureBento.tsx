'use client';

import { useEffect, useRef } from 'react';
import {
  Clock3,
  Layers,
  LineChart,
  PenLine,
  Cloud,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from '@/lib/useTranslation';

interface BentoItem {
  key: string;
  icon: LucideIcon;
  colSpan?: number;
  rowSpan?: number;
  visual?: 'chart';
}

const ITEMS: BentoItem[] = [
  { key: 'landing_feature_4', icon: LineChart, colSpan: 2, rowSpan: 2, visual: 'chart' },
  { key: 'landing_feature_1', icon: Clock3 },
  { key: 'landing_feature_2', icon: Layers },
  { key: 'landing_feature_5', icon: PenLine },
  { key: 'landing_feature_7', icon: Cloud },
];

const BARS = [42, 58, 49, 71, 63, 88, 76, 95];

function ChartVisual() {
  return (
    <div className="bento-chart">
      <div className="bento-chart-plot">
        {BARS.map((h, i) => (
          <span
            key={i}
            className="bento-bar"
            data-peak={h === Math.max(...BARS) ? '' : undefined}
            style={{ ['--h' as string]: h / 100, ['--i' as string]: i }}
          />
        ))}
      </div>
      <div className="bento-chart-labels">
        <span className="bento-figure-value">+38%</span>
        <span className="bento-figure-note">retention</span>
      </div>
    </div>
  );
}

export function FeatureBento() {
  const { t } = useTranslation();
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll<HTMLElement>('.bento-card'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Staggered intro once the grid scrolls into view
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          cards.forEach((card, i) => {
            card.style.transitionDelay = `${i * 70}ms`;
            card.dataset.state = 'in';
          });
        }
      },
      { threshold: 0.15 }
    );
    io.observe(grid);

    if (reduced) return () => io.disconnect();

    // Cursor spotlight + border glow + click wave
    const onMove = (e: PointerEvent) => {
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        const inside =
          e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (inside) {
          card.style.setProperty('--bx', `${e.clientX - r.left}px`);
          card.style.setProperty('--by', `${e.clientY - r.top}px`);
          card.dataset.active = '';
        } else {
          delete card.dataset.active;
        }
      }
    };
    const onLeave = () => cards.forEach((c) => delete c.dataset.active);
    const onClick = (e: MouseEvent) => {
      const card = (e.target as HTMLElement).closest('.bento-card') as HTMLElement | null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--wx', `${e.clientX - r.left}px`);
      card.style.setProperty('--wy', `${e.clientY - r.top}px`);
      card.dataset.wave = '';
      window.setTimeout(() => delete card.dataset.wave, 900);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerout', onLeave);
    grid.addEventListener('click', onClick);
    return () => {
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerout', onLeave);
      grid.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <>
      <style>{`
        .feature-bento {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          grid-auto-rows: 180px;
          gap: 12px;
        }
        @media (max-width: 900px) {
          .feature-bento { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 560px) {
          .feature-bento { grid-template-columns: 1fr; grid-auto-rows: auto; }
          .bento-card { min-height: 150px; }
        }

        .bento-cell { min-width: 0; min-height: 0; }
        .bento-card {
          position: relative;
          display: flex;
          flex-direction: column;
          width: 100%;
          height: 100%;
          padding: 20px;
          border-radius: 20px;
          background: var(--card);
          border: 1px solid var(--border);
          box-shadow: 0 1px 2px rgba(24, 24, 27, 0.04), 0 8px 24px -12px rgba(24, 24, 27, 0.08);
          overflow: hidden;
          isolation: isolate;
          opacity: 0;
          transform: translateY(16px) scale(0.98);
          transition: opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1),
                      transform 0.7s cubic-bezier(0.34, 1.4, 0.64, 1);
        }
        .bento-card[data-state='in'] { opacity: 1; transform: none; }

        /* cursor spotlight */
        .bento-card::before {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 0;
          background: radial-gradient(
            340px circle at var(--bx, -999px) var(--by, -999px),
            color-mix(in oklab, var(--primary) 7%, transparent) 0%,
            transparent 70%
          );
          opacity: 0;
          transition: opacity 0.25s ease;
          pointer-events: none;
        }
        .bento-card[data-active]::before { opacity: 1; }

        /* cursor-tracking border glow */
        .bento-card::after {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 3;
          border-radius: inherit;
          padding: 1px;
          background: radial-gradient(
            220px circle at var(--bx, -999px) var(--by, -999px),
            color-mix(in oklab, var(--primary) 55%, transparent) 0%,
            transparent 75%
          );
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
          opacity: 0;
          transition: opacity 0.25s ease;
          pointer-events: none;
        }
        .bento-card[data-active]::after { opacity: 1; }

        /* click wave */
        .bento-card .bento-wave {
          position: absolute;
          left: var(--wx, 50%);
          top: var(--wy, 50%);
          width: 12px;
          height: 12px;
          margin: -6px 0 0 -6px;
          border-radius: 50%;
          border: 1.5px solid color-mix(in oklab, var(--primary) 60%, transparent);
          opacity: 0;
          pointer-events: none;
        }
        .bento-card[data-wave] .bento-wave {
          animation: bento-wave 0.85s cubic-bezier(0.2, 0.7, 0.3, 1);
        }
        @keyframes bento-wave {
          0% { opacity: 0.9; transform: scale(0.4); }
          100% { opacity: 0; transform: scale(16); }
        }

        .bento-card > * { position: relative; z-index: 2; }
        .bento-head {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--muted-foreground);
          font-size: 12px;
          font-weight: 500;
        }
        .bento-icon {
          display: grid;
          width: 26px;
          height: 26px;
          place-items: center;
          border-radius: 8px;
          background: var(--secondary);
          color: var(--foreground);
        }
        .bento-visual { flex: 1; display: flex; flex-direction: column; justify-content: center; min-height: 0; }
        .bento-title {
          margin: 0;
          font-size: 15px;
          font-weight: 600;
          letter-spacing: -0.01em;
          color: var(--foreground);
        }
        .bento-desc {
          margin: 4px 0 0;
          font-size: 13px;
          line-height: 1.45;
          color: var(--muted-foreground);
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .bento-chart { display: flex; flex-direction: column; gap: 10px; }
        .bento-chart-plot {
          display: flex;
          align-items: flex-end;
          gap: 6px;
          flex: 1;
          min-height: 0;
        }
        .bento-bar {
          flex: 1;
          height: calc(var(--h) * 100%);
          min-height: 4px;
          border-radius: 4px 4px 2px 2px;
          background: color-mix(in oklab, var(--primary) 22%, transparent);
          transform-origin: 50% 100%;
          animation: bento-grow 0.8s cubic-bezier(0.34, 1.4, 0.64, 1) calc(var(--i) * 60ms + 0.3s) both paused;
        }
        .bento-card[data-state='in'] .bento-bar { animation-play-state: running; }
        .bento-bar[data-peak] { background: var(--primary); }
        @keyframes bento-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
        .bento-chart-labels { display: flex; align-items: baseline; gap: 8px; }
        .bento-figure-value { font-size: 20px; font-weight: 700; color: var(--foreground); letter-spacing: -0.02em; }
        .bento-figure-note { font-size: 12px; color: var(--muted-foreground); }

        @media (prefers-reduced-motion: reduce) {
          .bento-card { opacity: 1; transform: none; transition: none; }
          .bento-bar { animation: none; }
          .bento-card[data-wave] .bento-wave { animation: none; }
        }
      `}</style>

      <div ref={gridRef} className="feature-bento">
        {ITEMS.map((item, index) => {
          const Icon = item.icon;
          return (
            <div
              key={item.key}
              className="bento-cell"
              style={{
                gridColumn: item.colSpan ? `span ${item.colSpan}` : undefined,
                gridRow: item.rowSpan ? `span ${item.rowSpan}` : undefined,
              }}
            >
              <div className="bento-card">
                <span className="bento-wave" aria-hidden="true" />
                <div className="bento-head">
                  <span className="bento-icon">
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </span>
                </div>
                {item.visual === 'chart' && (
                  <div className="bento-visual">
                    <ChartVisual />
                  </div>
                )}
                <div>
                  <h3 className="bento-title">{t(item.key)}</h3>
                  <p className="bento-desc">{t(`${item.key}_desc`, '')}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
