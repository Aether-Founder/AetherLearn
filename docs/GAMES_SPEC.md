# Game Roster — Detailed Spec (all powered by one shared chapter JSON)

> Status: **design spec — games to be built externally, then integrated by Devin.**
> Every game consumes the same `chapter_content` JSON (see `NEXT_PHASE_PLAN.md §D`):
> `concepts[]` → flashcard prompts, `mcqs[]` → A/B/C/D gates, `true_false[]` → T/F gates.
> Shared rules: game start costs **20 Energy** (free tier), wrong answers/damage cost
> **1 Heart**, finishing/scores award **Coins + XP** to the unified wallet.

---

## 1. Study Runner *(endless-runner style clone)*

- **Description:** 3-lane endless runner. The player sprints automatically; obstacles
  and answer-gates approach from ahead.
- **Core loop:** Steer left/right/jump/slide. Approaching a **gate** triggers
  **Bullet-Time** (20% slow-mo + background blur, ~3s): a question appears at top,
  lanes show A/B/C or True/False. Correct lane choice → speed boost; wrong →
  −1 shield (or −1 heart if shields empty) + correct answer flashes green.
- **Study integration:** Questions drawn from `mcqs[]` + `true_false[]` of the
  selected chapter. Speed scales with consecutive correct answers.
- **Economy:** 20 energy/start, ~40–60 coins per run scaled by distance+accuracy,
  XP per correct gate. Skins purchasable with coins.
- **Solo only** (multiplayer later via lobbies).

## 2. Term Sniper *(Shell Shockers-style arena shooter)*

- **Description:** 2D top-down arena shooter. Player moves with WASD/arrows,
  aims with mouse, fires at targets.
- **Core loop:** Targets pop up showing a term/definition — shoot the correct
  one. Ammo is limited: answering a flashcard (term→definition or reverse)
  **reloads ammo**. Wrong target hit = damage; 3 hits = round over.
- **Study integration:** Targets built from `concepts[]` pairs; reload prompts
  are flashcard-style (front→back recall).
- **Economy:** 20 energy/start, coins per kill streak, hearts on round loss.
- **Tech note:** canvas-based, no 3D needed. Good first game to build —
  simplest real-time loop of the roster.

## 3. Brain Pong 1v1 *(Pong + quiz)*

- **Description:** Real-time Pong for two players over a shareable link
  (WhatsApp-friendly URL).
- **Core loop:** Ball moves toward you → a quick 2-option prompt appears;
  answering correctly lets you hit the ball as a **double-speed fireball**.
  First to 7 points wins.
- **Study integration:** Prompts alternate between players, drawn from both
  players' selected chapter sets (or shared chapter in lobby mode).
- **Multiplayer:** needs lobby infra (§I in NEXT_PHASE_PLAN) — Supabase Realtime
  presence + broadcast; free tier sufficient for 1v1/rooms.
- **Economy:** winner bonus coins, XP per correct answer.

## 4. Fact Blast *(Block Blast / 1010!-style grid)*

- **Description:** 8×8 grid puzzle. Place falling blocks to clear lines.
- **Core loop:** Every ~3 blocks placed triggers a **rapid-fire question**
  (True/False or definition match, ~4s timer). Correct → earn a rare piece or
  defuse a bomb block; wrong → bomb block arms (clears 3×3 if it detonates).
- **Study integration:** `true_false[]` + term/definition pairs from chapter JSON.
- **Economy:** coins per cleared line + question streaks; no energy cost mid-game
  (energy charged at start only).

## 5. Beat Recall *(Piano Tiles / rhythm)*

- **Description:** Tiles scroll toward a hit line in rhythm.
- **Core loop:** Tap tiles on the beat. Every 8th tile enters a **slowdown
  window** revealing an A/B/C/D answer tile — hit the correct one to keep the
  combo; miss = combo reset + small score penalty.
- **Study integration:** Answer tiles cycle through chapter `mcqs[]` options;
  non-answer tiles are pure rhythm.
- **Economy:** coins per 50-combo milestone, XP per correct answer tile.
- **Audio:** needs a backing track — generate a simple loop procedurally
  (WebAudio) or ship one CC0 track.

## 6. Study Kart *(Mario Kart-style racer)*

- **Description:** Top-down/behind-view kart racer on themed tracks
  (e.g., "Cell Biology Grand Prix").
- **Core loop:** Drive with arrow keys/WASD. **Fuel strips** trigger
  Bullet-Time questions — correct answer = nitro boost; wrong = brief slowdown.
  **Item boxes** give power-ups gated by True/False answers (correct = rocket,
  wrong = banana).
- **Study integration:** questions from chapter `mcqs[]`/`true_false[]`;
  tracks could be themed per subject.
- **Economy:** coins per race position, unlockable kart skins.
- **Tech note:** hardest of the solo games (physics + AI racers). Build last
  among solo titles, or scope to time-trial only first.

## 7. Brain Crush *(Candy Crush-style match-3)*

- **Description:** Match-3 board with study-themed pieces (mitochondria,
  formulas, vocabulary tiles).
- **Core loop:** Swap adjacent pieces to match 3+. Every N moves a
  **study question** pops: correct → **+5 moves** or a bomb power-up;
  wrong → no bonus (board keeps state, no fail state).
- **Study integration:** questions from `concepts[]`/`mcqs[]`; pieces can be
  skinned per subject.
- **Economy:** coins per level cleared; lives/energy only at level start.
- **Tech note:** pure logic puzzle — easiest multiplayer-free game after
  Term Sniper; good second build.

## 8. Knowledge Kitchen *(Pizza-Ready-style infinite tycoon)*

- **Description:** Idle/incremental restaurant builder funded entirely by
  Study Coins.
- **Core loop:** Earn coins per served customer → buy ovens, floors,
  decorations → income grows exponentially. **VIP customers** ask study
  questions — correct answer = **5× tip**. New floors/major upgrades unlock
  via a **5-question quiz gate** (must answer ≥4 correctly).
- **Study integration:** quizzes drawn from whichever chapter the player
  "serves" (they pick a subject/book to specialize the restaurant).
- **Economy:** the coin sink — coins earned in ANY game buy upgrades here;
  this is the retention loop (students return to grow the restaurant).
- **Tech note:** no real-time pressure; state syncs via Supabase per user
  (save = JSON blob). Can be built as pure UI + timers.

## 9. Live Classroom & Friend Host *(Kahoot / Blooket-style)*

- **Description:** Host a 6-digit PIN/QR lobby from any chapter — zero prep.
- **Core loop:** Host picks chapter → lobby opens → players join via PIN/link
  → questions fire on host's screen, answers on players' devices with live
  leaderboard. Modes: **classic speed-quiz** (points for speed+accuracy) or
  **Blooket-style** (chests, points-stealing rounds).
- **Study integration:** full `chapter_content` JSON (mcqs, true_false,
  concepts); teacher can also pick "all chapters of book X" for review sessions.
- **Multiplayer:** Supabase Realtime — `lobbies` table (PIN, host, chapter ref,
  state) + per-lobby Realtime channel for question/answer/score sync.
  Free tier OK for classrooms (~30 concurrent).
- **Economy:** hosting friend lobbies = Plus feature; large classroom lobbies
  = Pro; players earn small coin participation rewards.
- **Tech note:** mostly UI + Realtime wiring; the quiz engine already exists
  in the learning platform (MCQ/test modes) — reuse its question components.

---

## Build order suggestion (solo dev friendly)

1. **Term Sniper** — simplest real-time loop, proves game↔economy wiring
2. **Brain Crush** — pure logic, no timers/physics
3. **Fact Blast** — grid puzzle + question overlay
4. **Study Runner** — lane runner, bullet-time is the signature mechanic
5. **Beat Recall** — needs audio timing care
6. **Knowledge Kitchen** — idle game, separate vibe, high retention value
7. **Brain Pong 1v1** — needs lobby infra first
8. **Study Kart** — hardest solo (physics/AI)
9. **Live Classroom** — needs lobby infra + host UI

## Integration contract (what Devin needs from each game)

Each game exposes a thin bridge so the app can supply data + read results:

```ts
interface GameBridge {
  start(context: { chapterJson: ChapterContent; playerId: string }): void;
  onAnswer(result: { correct: boolean; questionId: string; latencyMs?: number }): void;
  onEnd(result: { score: number; correct: number; total: number; died?: boolean }): void;
}
```

- App → game: chapter JSON + settings (energy cost already deducted by shell)
- Game → app: answer events (drive hearts/XP) + final score (drive coins via `endGameSession`)

---

# Category B — Meta-Progression Multiplayer Games (study → earn → upgrade → win)

*(User idea, expanded 2026-12-27. These games contain **zero study questions
inside gameplay** — they are pure fun. Studying is the meta-progression engine:
it earns the coins that make your team better than the opponent's.)*

## The core loop (applies to every game in this category)

```
STUDY (flashcards/tests/arcade) → earn Study Coins → spend on team/players/upgrades
→ play multiplayer match → WIN → earn XP + bonus coins + rank → study more → repeat
```

Why this design is powerful:

- **Games stay pure fun.** No quiz overlays slowing down a football match or a
  card battle — production quality can be high because mechanics are simple.
- **Studying is the only real power source.** You cannot buy wins with money
  (pay-to-win protection): coins come from study, so the *product's core
  activity literally builds your gaming progression*.
- **Social competition drives retention.** "My squad is better because I
  studied more" is a status flex — students recruit friends, form leagues,
  and the platform gains a competitive scene around it.
- **Collection mechanics** (Ultimate Team / Hearthstone) are proven addiction
  loops: packs, pulls, upgrades, transfer market.

### Economy rules for this category

- **Coins:** study activities grant the bulk (same `endGameSession`/study
  rewards). Matches grant a *small* win bonus (~10–30 coins) + XP — never the
  main source, so grinding matches can't replace studying.
- **Coin sinks:** player packs, upgrades, cosmetics, entry fees for ranked
  cups. Sinks must exceed sources or inflation kills the loop.
- **Anti-pay-to-win:** paid plans sell *cosmetics, extra pack slots, queue
  skips* — never raw power. Earned coins buy all competitive power.
- **Anti-cheat:** match results validated server-side (API route), ratings/ELO
  stored in Supabase, suspicious stat patterns flagged.
- **Seasons:** monthly leagues with promotion/relegation keep lobbies active.

---

## B1. Study FC *(FIFA / eFootball-style football)*

- **Gameplay:** 5-a-side or 7-a-side arcade football — simple controls
  (move/pass/shoot), fast matches (~3 min). Multiplayer only.
- **Team building (Ultimate Team model):** squad of player cards with ratings
  (PAC/SHO/DRI-style stats), positions, chemistry bonuses. Buy player packs
  with coins, level up players with duplicate cards, set formation/tactics.
- **Modes:** 1v1 duel, 2v2, 5v5 private friend lobby, 7v7 public match,
  weekly cup tournament.
- **Progression:** coins → packs → better players → win more → rank up
  divisions (Bronze→Champion) → season rewards.
- **Why it retains:** football is the world's biggest sport; Ultimate Team
  economics are proven; "I grinded biology flashcards to afford Mbappé-card"
  is a story students tell.

## B2. Card Clash *(Hearthstone / collectible card battler)*

- **Gameplay:** turn-based 1v1 card battles — energy/mana, minions, spells.
- **The killer tie-in:** cards are generated **from the player's own study
  sets** — terms/concepts become unit cards with stats scaled to mastery.
  Studied material literally becomes your deck. (Light study link: deck
  *building* uses your sets; matches themselves have no questions.)
- **Progression:** match wins → card packs → new cards from your studied
  subjects → deck upgrades → ranked ladder.
- **Why it retains:** collection + deck theorycrafting + ranked ladder;
  the "my biology deck is meta" flex.

## B3. Territory Wars *(Risk / strategy-lite)*

- **Gameplay:** turn-based or real-time-lite territory control on a world
  map — attack/defend nodes with unit cards bought via coins.
- **Progression:** coins → units/upgrades/generals → win battles → capture
  regions → guild/club wars weekly.
- **Why it retains:** long-form strategy + alliance politics; study coins
  fund war campaigns — cramming session = war chest.

## B4. Arena Squad *(top-down team shooter, Shell Shockers-style but teams)*

- **Gameplay:** 4v4 arena shooter — pure aim/positioning, no questions.
- **Progression:** coins → weapons, character classes, gear, ability unlocks.
  Win matches → rank → unlock cosmetics.
- **Why it retains:** skill-based competition; study sessions = loadout
  upgrades before queueing.

## B5. Velocity League *(Study Kart multiplayer)*

- **Gameplay:** the kart racer from Category A, but multiplayer-focused —
  cups, time trials vs ghosts, 4-player races.
- **Progression:** coins → karts, engines, tires, cosmetics; ranked cups.
- **Note:** shares engine with single-player Study Kart — build once.

## B6. Tower Dominion *(co-op/async tower defense)*

- **Gameplay:** wave-defense maps; solo or 2-player co-op; async leaderboard
  races (same seed, compare scores).
- **Progression:** coins → tower types, upgrades, heroes; win waves → stars →
  unlock harder maps.
- **Why it retains:** low-session-length fun + async competition needs no
  realtime infra.

## B7. Puzzle Royale *(async puzzle battles)*

- **Gameplay:** columns/blocks/tetris-style puzzles; you play your board,
  opponent plays theirs — highest score/cleared lines wins the "battle".
- **Progression:** coins → board skins, power-ups (undo, peek), battle pass.
- **Why it retains:** zero realtime needed (async = free infra), viral
  "I beat you" share cards.

## B8. Guild Championship *(meta-layer tying it together)*

- Not a game itself — a **club/guild system** across all Category B games:
  create/join a study club, pooled coin vault, weekly inter-guild tournaments
  across whichever games members play, shared leaderboard.
- **Why it matters:** social accountability — "my guild needs my study coins"
  is the strongest retention hook of all. Maps to existing `/groups` feature.

---

## Priority recommendation

1. **Study FC** first — biggest audience pull, proven Ultimate Team loop,
   and football needs no study-content pipeline (pure skill + collection).
2. **Card Clash** second — unique because decks derive from study sets,
   creating the deepest product tie-in without in-game questions.
3. **Guild Championship** as the meta-layer once 2+ Category B games exist.
4. Arena Squad / Velocity League / Tower Dominion / Puzzle Royale after —
   each reuses patterns from Category A games.

## Tech notes for Category B

- Realtime: Supabase Realtime channels per match/lobby (free tier ~200
  concurrent connections per project — enough for beta; upgrade path:
  dedicated game server or PartyKit when needed).
- Authoritative economy: all coin/pack/upgrade mutations via API routes with
  server validation (ties into the pending "server-side validation" todo).
- Matchmaking: ELO stored in `users`/new `player_stats` table; bots fill
  empty queues so lobbies never wait.
