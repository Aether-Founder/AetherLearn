# Subway Surf 3D — v2


A single-file, fully 3D endless runner built with Three.js (no build step, no bundler, no images). The game is written as small, readable components so the same engine is easy to host in a React / Next.js app.


## Files


| File | Purpose |
| --- | --- |
| `subway-surf-v2.html` | The complete standalone game: 3D engine, HUD, menus, CSS, sounds. |
| `SubwaySurfGame.jsx` | Drop-in React/Next.js client component that embeds the HTML via an iframe and bridges events + commands. |
| `README-v2.md` | This guide. |


## Run the standalone file


Open `subway-surf-v2.html` in a modern browser. It loads Three.js `0.160.0` from jsDelivr, so the first load needs internet access (you can self-host `three.module.js` and change the single import URL to go offline).


- Desktop: `←/→` or `A/D` change lane, `↑/W/Space` jumps, `↓/S` rolls/bends down, `P/Esc` pauses, `Enter/Space` starts.
- Mobile: swipe left/right to change lane, up to jump, down to roll/fast-fall. The stage fills the screen vertically in portrait and sits in a 16:9 frame on wide screens.


## What changed in v2


- **Real 3D game world** — Three.js renderer with shadows, fog, tone mapping, 3D trains, gates, barriers, coins, power-ups and an articulated 3D runner. No 2D canvas rendering.
- **Real character animation** — the runner is a jointed rig (hips, torso, head, shoulders, elbows, hips, knees, ankles). Running, jumping (tuck on the way up, spread on the way down), rolling (somersault with tucked limbs), lane lean and crash topple are pose-blended joint animations, not scaling tricks.
- **Closer, field-focused camera** — the camera is a tight chase view pitched down so the sky/horizon is almost gone; the portrait profile keeps all three lanes visible on tall phones.
- **Four power-ups**:
  - **Magnet** — coins fly to you.
  - **2× Score** — double points from distance and coins.
  - **Super Sneakers** — very high, floatier jumps that can clear trains and gates.
  - **Rocket Shoes** — 1.45× run speed, faster lane changes, flames, particles, FOV kick and a continuous engine rumble.
- **Bottom timer bar** — each active power-up shows only its own icon and an animated horizontal bar; no numbers or text. When the bar empties the chip fades away together with the power-up.
- **Sound effects** — synthesized in-browser: coin pickups (combo pitch), jump, super jump, roll, lane change, landing, power-up, power-down, crash, game-over jingle, UI click, and a rocket boost rumble.
- **Clean reusable components** — `SoundManager`, `InputController`, `HudController`, `AssetLibrary`, `RunnerRig`, `ParticlePool`, `SpawnDirector`, `Environment`, `SubwaySurfGame`. Shared geometries/materials/textures are cached; spawning never leaks GPU memory.


## Use in React / Next.js (App Router)


1. Copy `subway-surf-v2.html` into `public/subway-surf-v2.html`.
2. Copy `SubwaySurfGame.jsx` into your components folder.
3. Render it inside a sized wrapper. Example `app/page.jsx`:


```jsx
'use client';


import { useRef, useState } from 'react';
import SubwaySurfGame from '../components/SubwaySurfGame';


export default function Page() {
  const gameRef = useRef(null);
  const [score, setScore] = useState(0);


  return (
    <main style={{ width: '100vw', height: '100dvh', background: '#03050f' }}>
      <SubwaySurfGame
        ref={gameRef}
        src="/subway-surf-v2.html"
        onScore={(nextScore) => setScore(nextScore)}
        onGameOver={({ score, coins, newBest }) => {
          console.log('Run finished', { score, coins, newBest });
        }}
      />
      {/* Optional external controls */}
      {/* <button onClick={() => gameRef.current?.restart()}>Restart</button> */}
    </main>
  );
}
```


The iframe wrapper is intentional: it isolates CSS, WebGL context, keyboard handling and audio between the game and the host app. Keeping the game mounted in the same iframe preserves the WebGL context; do not change `src` while a run is active.


### Wrapper API


Props: `src`, `title`, `className`, `style`, plus callbacks `onReady`, `onScore(score, coins)`, `onStateChange(state)`, `onPowerup(power, active)`, `onGameOver(result)`.


Ref methods: `start()`, `pause()`, `resume()`, `restart()`, `home()`, `mute()`, `unmute()`. They post commands to the game via `postMessage`.


### Host events without React


The page listens for commands and emits events in two ways:


```js
// Control the game from the parent page / other script
iframe.contentWindow.postMessage({ source: 'subway-surf-host', action: 'restart' }, '*');


// Events arrive as postMessage (inside an iframe) and as DOM CustomEvents
window.addEventListener('message', (event) => {
  if (event.data?.source !== 'subway-surf') return;
  // event.data.type: 'ready' | 'state' | 'score' | 'powerup' | 'gameover'
});
```


When mounting directly in the same document, `window.SubwaySurf.mount('#game-root')` returns the instance and events are dispatched on the container as `subway-surf:state`, `subway-surf:score`, `subway-surf:powerup`, `subway-surf:gameover`. Calling `instance.destroy()` removes listeners, pauses the loop and frees GPU resources.


## Changing the game


All tunable gameplay values live at the top of the script in `CONFIG` (`subway-surf-v2.html` → `// 1. CONFIG`):


- lanes, speeds, ramp, gravity, jump/super-jump velocity, roll duration, rocket multiplier
- power-up durations and labels
- player hitbox dimensions
- `localStorage` keys


Obstacle patterns are plain functions inside `SpawnDirector.spawnPattern()`. Each one places trains, barriers, gates, coin rows and power-ups using forward offsets and returns its reach, so adding a new pattern is just adding one `else if` branch and returning `band`.


To reuse the engine inside a bundler instead of the iframe wrapper, copy the inline `<script type="module">` body into `subwaySurfEngine.js`, change the top `import * as THREE from 'three'` and add `export { SubwaySurfGame, CONFIG, POWER_ICONS }`, then mount it against the same DOM structure and CSS from the HTML file.


## Controls quick reference


| Action | Keyboard | Touch |
| --- | --- | --- |
| Change lane | `←` / `→` or `A` / `D` | Swipe left / right |
| Jump | `↑` / `W` / `Space` | Swipe up |
| Roll / bend down | `↓` / `S` | Swipe down |
| Pause | `P` / `Esc` | Pause button |
| Start / retry | `Enter` / `Space` | Play buttons |
| Mute | Sound button | Sound button |