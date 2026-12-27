'use client';


import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';


/**
 * SubwaySurfGame — drop-in React / Next.js (App Router) wrapper for the
 * standalone Three.js runner in `subway-surf-v2.html`.
 *
 * Setup:
 *   1. Copy `subway-surf-v2.html` into your app's `public/` folder.
 *   2. Copy this component into your components folder (it needs "use client").
 *   3. Render it inside a container that has a height (for example 100dvh).
 *
 * Callbacks:
 *   onReady()
 *   onScore(score, coins)
 *   onStateChange(state)                     state: 'menu' | 'playing' | 'paused' | 'over'
 *   onPowerup(power, active)                 power: 'magnet' | 'double' | 'sneakers' | 'rocket'
 *   onGameOver({ score, coins, best, newBest })
 *
 * Ref methods:
 *   start(), pause(), resume(), restart(), home(), mute(), unmute()
 */
const SubwaySurfGame = forwardRef(function SubwaySurfGame(
  {
    src = '/subway-surf-v2.html',
    title = 'Subway Surf 3D',
    className,
    style,
    onReady,
    onScore,
    onStateChange,
    onPowerup,
    onGameOver,
  },
  ref
) {
  const iframeRef = useRef(null);
  const callbacks = useRef({});
  callbacks.current = { onReady, onScore, onStateChange, onPowerup, onGameOver };


  const send = (action) => {
    const target = iframeRef.current && iframeRef.current.contentWindow;
    if (target) target.postMessage({ source: 'subway-surf-host', action }, '*');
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
  }), []);


  useEffect(() => {
    const handleMessage = (event) => {
      const data = event.data;
      if (!data || data.source !== 'subway-surf') return;
      const frame = iframeRef.current;
      if (frame && event.source !== frame.contentWindow) return;


      const cb = callbacks.current;
      switch (data.type) {
        case 'ready':
          if (cb.onReady) cb.onReady();
          break;
        case 'score':
          if (cb.onScore) cb.onScore(data.score, data.coins);
          break;
        case 'state':
          if (cb.onStateChange) cb.onStateChange(data.state);
          break;
        case 'powerup':
          if (cb.onPowerup) cb.onPowerup(data.power, data.active);
          break;
        case 'gameover':
          if (cb.onGameOver) {
            cb.onGameOver({
              score: data.score,
              coins: data.coins,
              best: data.best,
              newBest: data.newBest,
            });
          }
          break;
        default:
          break;
      }
    };


    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);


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


export default SubwaySurfGame;