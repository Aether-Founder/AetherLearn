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

---

## Category B2 — 1v1 Arena & Versus Games (all multiplayer-first)

*(User ideas, 2026-12-27. Every game here is **1v1 multiplayer** — the versus
format is the product. Upgrades are earned **only with Study Coins** — the
full "mod menu" of stats is fair-game because studying is what fills the
wallet. Later: expand lobbies to 3–5 players where noted.)*

### Shared upgrade economy rules (B2)

- Every stat a "mod menu" would give is a **coin purchase**: damage, speed,
  projectile velocity, health, cooldowns, cosmetics, animations.
- One free/default loadout so new players aren't locked out; everything
  else costs coins earned by studying.
- Paid plans never sell raw stats — coins, cosmetics, extra loadout slots,
  queue priority only.
- Each game exposes the same inventory API: `GET /api/games/inventory`,
  `POST /api/games/upgrade` — one backend serves all B2 titles.

---

### B9. Knockout Brawl *(Brawl Stars-style)*

- **Mode:** 1v1 elimination arena (walls, bushes/cover, knockback). Later:
  1v1v1 and up to 5-player free-for-all rooms.
- **Upgrades (coin-earned):** character select (multiple fighters), ammo
  capacity, weapon damage, projectile speed, move speed, dash cooldown,
  skin/color customization, gear slots.
- **Study link:** coins → unlock fighters + stats → win 1v1s → rank up.

### B10. Clash Royale-style Deck Battler

- **Mode:** 1v1 lane-pushing card battler — deploy troop/spell cards on a
  shared arena, destroy the enemy tower.
- **Upgrades:** card unlocks and card levels bought with coins; deck slots;
  tower skins; emotes.
- **Study link:** coins → card pack openings → stronger deck → ladder rank.

### B11. Neon Strike *(3D shooter, CS2/Fortnite-lite)*

- **Mode:** 1v1 round-based 3D arena shooter — aim, cover, abilities
  (jump-pad/dash/grenade). Best-of-5 rounds.
- **Upgrades:** weapon classes (rifle/shotgun/sniper), attachments
  (scope, magazine, muzzle), armor, utility items, agent skins, finishers.
- **Study link:** study → coins → buy loadout pieces → win aim duels.
- **Tech note:** hardest B2 build (3D netcode). Start as hitscan arena with
  simple hit detection; dedicated server or Supabase Realtime state-sync
  for beta.

### B12. Turbo League *(Rocket League clone)*

- **Mode:** 1v1 (later 2v2) car-soccer — drive, jump, boost into a big ball,
  score on the enemy goal. ~3 min matches.
- **Upgrades:** car models, engine classes, top speed, acceleration,
  handling/grip, turbo capacity, turbo power, jump power, body colors,
  car wraps/decals, trail effects, goal-explosion animations.
- **Study link:** coins → faster car + bigger turbo → win tournaments.

### B13. Smash Arena *(Super Smash Bros-style platform fighter)*

- **Mode:** 1v1 (later 2v2/4-player FFA) — platform stages, knock opponents
  off-screen with attacks/specials. Single stock or timed.
- **Upgrades:** character roster unlocks (one default free, rest coins),
  character height/size, attack strength/damage %, projectile speed,
  movement speed, jump height, color themes, custom animation trails.
- **Study link:** coins → main your main → beat friends' mains → rank.
- **Note:** needs a solid platform-fighter core (hitboxes, knockback
  physics) — biggest single-game engineering lift in the whole spec.

### B14. Ping Pong Duel

- **Mode:** 1v1 table-tennis — paddle vs ball physics, spin maybe-lite,
  first-to-11.
- **Upgrades:** paddle skins, ball trail colors, paddle size, spin power,
  court themes, victory celebrations.
- **Study link:** coins → flashier gear → win streaks → leaderboard.

### B15. Head Ballers *(head soccer / head basketball)*

- **Mode:** 1v1 — players are just heads; kick heads to score goals
  (soccer) or shoot hoops (basketball variant). One engine, two rulesets.
- **Upgrades:** head skins, body-less gear visuals, kick power, jump height,
  ball trails, court/arena themes.
- **Study link:** coins → trick-shot gear → win trick-shot battles.

### B16. Cops & Run *(police vs thief)*

- **Mode:** 1v1 asymmetric chase — thief steals coins/vault, cop must
  catch; timed rounds, multiple maps.
- **Upgrades:** thief = speed, stamina, decoy items, escape tools;
  cop = catch radius, stamina, radar ping, speed. Role swap each round.
- **Study link:** coins → better thief OR cop loadout → win chases.

### B17. Kickboxing Arena *(3D fighting, Fight Night-lite)*

- **Mode:** 1v1 third-person/2.5D boxing-kickboxing — punch/kick combos,
  block, stamina meter, best-of-3 rounds.
- **Upgrades:** fighter select, glove/shorts colors, punch power,
  kick power, speed, stamina regen, reach, entrance animations.
- **Study link:** coins → train stats → win fight nights → title belts.

---

## Category B2 priority order

1. **Knockout Brawl** — simplest real-time 1v1, best "mod menu" upgrade
   showcase, scales to 3–5 players later
2. **Turbo League** — huge audience, simple ball-physics core, upgrade
   catalog (cars/turbo) is very legible
3. **Ping Pong Duel / Head Ballers** — smallest builds, quick wins to
   validate the 1v1 netcode + inventory API
4. **Clash Royale-style** — needs card/battle sim depth
5. **Cops & Run** — asymmetric design, medium complexity
6. **Kickboxing Arena** — needs animation/physics care
7. **Neon Strike** — hardest (3D netcode); **Smash Arena** — hardest
   overall (platform fighter); both last

## Backend needed for B2 (build once, all games share)

- `player_inventory` — owned upgrades per game per user
- `player_stats` — ELO/rank per game
- `matches` — result records (server-validated)
- `upgrade_catalog` — what each upgrade costs (coins) per game
- `lobbies`/`lobby_players` (already specced for Category A lobbies —
  reuse for B2 1v1 rooms)

---

## Unified Coin Economy (one wallet, every game + the app itself)

*(User decision, 2026-12-27: coins are universal — earn in any game, spend
anywhere. AI-powered features are explicitly OUT of scope for now: no API
keys, no per-use cost exposure.)*

### How it already works

- `users.study_coins` is ONE balance — Study Runner, study modes, future
  B2 multiplayer games all credit/debit the same wallet.
- `endGameSession(score)` already awards coins per run; study answers award
  XP. All sinks go through `updateUser({ study_coins })`.

### Earn sources (all feed the same wallet)

- Study answers (correct → XP; coins via session/game rewards)
- Category A arcade games (score-scaled 10–60 coins/run)
- Category B/B2 multiplayer wins (small win bonus, never the main source)
- Daily streaks, achievements, leaderboard milestones (future grants)
- Events/seasons (future)

### Spend sinks (everything coins can buy)

**App customization (new sink category):**
- Color themes / palettes beyond the standard set
- Font choices for study content
- Profile cosmetics: avatar borders, titles, profile themes
- Study-set card themes (flashcard fronts/backs styling)
- App icon / accent-color packs (mobile)

**Gameplay:**
- Heart refills (+1 = 100 coins, full = 400) — exists today
- Category B/B2 upgrades: players, cars, weapons, characters, stats —
  the entire "mod menu" catalogs
- Card packs, loot boxes, cosmetic bundles
- Ranked cup entry fees, tournament buy-ins (optional)
- Lobby slots / friend-lobby hosting perks

**Convenience (later, carefully priced):**
- Extra energy refills (alternative to waiting for regen)
- Second-chance continues in games
- Profile showcases / pinned favorites

### Design rules

- **Coins are earned, never sold** — real money never buys coins directly
  (avoids pay-to-win + keeps the study→earn loop sacred). Paid plans sell
  *convenience & exclusives* (unlimited energy/hearts, exclusive cosmetics,
  AI features IF ever added with a real provider).
- **Sink > source** long-term: total earn rate should be slightly below
  total desirable spend so wallets stay meaningful but not trivial.
- **New sink = new `coin_cost` config**, never hardcoded — one
  `lib/coins.ts` price list keeps balance tunable without code changes.
- Every purchase shows price before confirm; every earn shows +N feedback.

### What this means for build order

1. `lib/coins.ts` — unified price/spend helper (extend `lib/gamification.ts`)
2. Themes/skins shop UI — first non-game sink, cheap to build, high
   visible value (ties into existing theme system in Settings)
3. B2 `upgrade_catalog` tables — game sinks once multiplayer exists
