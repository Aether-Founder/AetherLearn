'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

/**
 * GameFrame — generic iframe host for standalone HTML games that speak the
 * postMessage bridge protocol:
 *
 *   Host → game:  { source: '<commandSource>', action: 'start'|'pause'|'resume'|
 *                   'restart'|'home'|'mute'|'unmute'|'ready' }
 *   Game → host:  { source: '<messageSource>', type: 'ready'|'state'|'score'|
 *                   'powerup'|'gameover', ...payload }
 *
 * Each game hardcodes its own source strings inside its HTML — pass them via
 * `messageSource` / `commandSource` props (defaults match subway-surfers).
 */
export interface GameFrameHandle {
  start: () => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  home: () => void;
  mute: () => void;
  unmute: () => void;
  iframe: HTMLIFrameElement | null;
}

export interface GameFrameProps {
  src: string;
  title?: string;
  className?: string;
  style?: React.CSSProperties;
  /** Value of `data.source` emitted by the game (e.g. 'study-runner'). */
  messageSource?: string;
  /** Value of `data.source` the game listens for (e.g. 'study-runner-host'). */
  commandSource?: string;
  onReady?: () => void;
  onScore?: (score: number, coins?: number) => void;
  onStateChange?: (state: string) => void;
  onPowerup?: (power: string, active: boolean) => void;
  onGameOver?: (result: { score: number; coins?: number; best?: number; newBest?: boolean }) => void;
}

const GameFrame = forwardRef<GameFrameHandle, GameFrameProps>(function GameFrame(
  {
    src,
    title = 'Game',
    className,
    style,
    messageSource = 'study-runner',
    commandSource = 'study-runner-host',
    onReady,
    onScore,
    onStateChange,
    onPowerup,
    onGameOver,
  },
  ref
) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const callbacks = useRef({ onReady, onScore, onStateChange, onPowerup, onGameOver });
  callbacks.current = { onReady, onScore, onStateChange, onPowerup, onGameOver };

  const send = (action: string) => {
    const target = iframeRef.current?.contentWindow;
    if (target) target.postMessage({ source: commandSource, action }, '*');
  };

  useImperativeHandle(ref, () => ({
    start: () => send('start'),
    pause: () => send('pause'),
    resume: () => send('resume'),
    restart: () => send('restart'),
    home: () => send('home'),
    mute: () => send('mute'),
    unmute: () => send('unmute'),
    get iframe() {
      return iframeRef.current;
    },
  }), [commandSource]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== messageSource) return;
      const frame = iframeRef.current;
      if (frame && event.source !== frame.contentWindow) return;

      const cb = callbacks.current;
      switch (data.type) {
        case 'ready':
          cb.onReady?.();
          break;
        case 'score':
          cb.onScore?.(data.score, data.coins);
          break;
        case 'state':
          cb.onStateChange?.(data.state);
          break;
        case 'powerup':
          cb.onPowerup?.(data.power, data.active);
          break;
        case 'gameover':
          cb.onGameOver?.({
            score: data.score,
            coins: data.coins,
            best: data.best,
            newBest: data.newBest,
          });
          break;
        default:
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [messageSource]);

  return (
    <iframe
      ref={iframeRef}
      src={src}
      title={title}
      className={className}
      allow="autoplay; fullscreen"
      onLoad={() => send('ready')}
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        border: 0,
        background: '#03050f',
        ...style,
      }}
    />
  );
});

export default GameFrame;
