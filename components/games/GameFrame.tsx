'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { gameMessageSchema, parseGateAnswer, type GateAnswer } from '@/lib/game-bridge';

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
  sendCommand: (action: string, payload?: unknown) => void;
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
  onQuestion?: () => void;
  onAnswer?: (answer: GateAnswer) => void;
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
    onQuestion,
    onAnswer,
    onReady,
    onScore,
    onStateChange,
    onPowerup,
    onGameOver,
  },
  ref
) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const callbacks = useRef({ onReady, onScore, onStateChange, onPowerup, onGameOver, onQuestion, onAnswer });
  callbacks.current = { onReady, onScore, onStateChange, onPowerup, onGameOver, onQuestion, onAnswer };

  const send = (action: string, payload?: unknown) => {
    const target = iframeRef.current?.contentWindow;
    if (target) target.postMessage({ source: commandSource, action, payload }, window.location.origin);
  };

  useImperativeHandle(ref, () => ({
    sendCommand: send,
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
      if (event.origin !== window.location.origin) return;
      const parsed = gameMessageSchema.safeParse(event.data);
      if (!parsed.success || parsed.data.source !== messageSource) return;
      const data = parsed.data;
      const frame = iframeRef.current;
      if (frame && event.source !== frame.contentWindow) return;

      const cb = callbacks.current;
      switch (data.type) {
        case 'question':
          cb.onQuestion?.();
          break;
        case 'answer': {
          const answer = parseGateAnswer(data.payload);
          if (answer) cb.onAnswer?.(answer);
          break;
        }
        case 'ready':
          cb.onReady?.();
          break;
        case 'score':
          if (data.score !== undefined) cb.onScore?.(data.score, data.coins);
          break;
        case 'state':
          if (data.state) cb.onStateChange?.(data.state);
          break;
        case 'powerup':
          if (data.power && data.active !== undefined) cb.onPowerup?.(data.power, data.active);
          break;
        case 'gameover':
          cb.onGameOver?.({
            score: data.score ?? 0,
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
