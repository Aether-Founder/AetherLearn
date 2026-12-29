# App UX, Pages & Button Blueprint (PLANNING — not implemented)

> Status: **proposal**. Nothing below is built yet. Each section lists what
> exists today vs. what would need to change. Awaiting approval before work.

Core rule: **Time-to-Value within 15 seconds** + **Lazy Registration**
(users can search, read a chapter summary, and try ~3 questions before being
asked to sign up via Google/Apple/Email).

Zero-friction details:
- **No cookie pop-ups** — functional session cookies only.
- **No theme prompt** — auto-detect device theme.
- **No forced subject/role selection** — Settings remains the only place
  these live (already true after Phase 1–2).

## 1. Global Top Header (always visible)

- Left: app logo → Search Home
- Right: compact status pills
  - `🔥 streak` · `⚡ energy x/100` (tap → "+1 in mm:ss" tooltip) ·
    `❤️ hearts x/5` (tap → coin-refill / upgrade sheet) · `🪙 coins`
- Today: hearts/energy/coins/XP/streak exist in `lib/gamification.ts` +
  migration 051 columns, shown only inside the Games picker HUD.
  Needed: a shared header pill component fed by `getGamificationState()`.

## 2. Navigation (4 large buttons)

Mobile bottom nav / desktop left sidebar, exactly 4 items:

| Button | Content |
|---|---|
| 🔍 Search (Home) | Hero search bar, quick filter pills `[All][VO][HBO/Uni][Non-Fiction&Work]`; VO → Level (VMBO/HAVO/VWO) + Year (1–6) dropdowns; "Continue Learning" horizontal cards (last 3 opened) |
| 📚 My Library | Tabs: Saved Books / My Custom Sets / Offline Downloads; big `+ Create from Photo/PDF/Text` |
| 🎮 Games & Live | Hero "Host or Join Live Lobby (PIN)" button; game grid cards showing ⚡20 cost + high score; click → pick chapter |
| 👤 Profile | XP level bar, plan badge, theme switcher, Prof/Student mode toggle, PWA install |

Today: navbar is mode-filtered dynamic (`useNavbarPreferences`), mobile dock
max-6. Would need restructuring to the fixed 4-button model + new Library
and Games hub pages.

## 3. The 3-Click Chapter Hub

book → chapter → 4 large tabs:

1. **Facts & Summary** — 10–15 hard facts, 3-min read + audio button
2. **Study List & Flashcards** — term/definition list + big Practice button
3. **Practice Test** — AI exam questions, instant green/red + explanations
4. **Play Game** — launch any arcade game on that chapter's terms/MCQs

Today: `/study-sets/[id]` has a mode grid (flashcards/learning/writing/
MCQ/test/games) — close, but no Facts/Summary tab, no audio, no per-chapter
book→chapter IA (content pages exist under `/[page]`).

## 4. Games & unified economy (v1 scope)

- Hearts 5/day free: −1 wrong answer/game fail; +1 = 100 coins, full = 400;
  auto-reset midnight; unlimited on Plus/Pro
- Energy 100 cap: −20/game, +1/6min lazy regen via `last_energy_updated_at`
- One wallet: coins+XP shared across all modes/games (already true in
  `lib/gamification.ts`); badges deferred to v2

Game roster (all fed by one shared chapter JSON):
Exam Runner, Term Sniper, Fact Blast,
Study Kart, Brain Crush, Knowledge Kitchen, Live Classroom & Friend Host
(PIN/QR lobby). Beat Recall removed (no music in games); Brain Pong 1v1
post-launch (multiplayer, needs lobby infra).

**Bullet-Time Gate Mechanic** (shared across action games): approaching a
gate/enemy triggers 20% slow-motion + background blur for ~3s while a
question appears at top with answers in-world (lanes A/B/C, targets,
fuel strips, item boxes). Correct → speed boost; wrong → −1 shield/heart +
correct answer highlighted green.

**Unified economy detail**: every correct answer in ANY mode or game awards
coins + XP to one wallet; coins buy hearts, skins (Exam Runner/Study Kart),
Knowledge Kitchen upgrades. Avg game run earns ~40–60 coins.

Today: `GameShell` + games modes exist inside the learning platform
(flashcards/learning/writing/MCQ/test/games picker). The 9 named arcade
games and live lobbies do **not** exist — this is a full game-dev epic.

## Competitor wins to implement (see `docs/COMPETITOR_WINS.md`)
