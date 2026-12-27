/**
 * Arcade game registry — the standalone HTML games built outside the app
 * (see docs/GAMES_SPEC.md and game-prototypes/ for sources).
 *
 * Each entry maps a route id to a self-contained HTML file in /public/games/
 * plus the postMessage source strings that game uses.
 */
export interface ArcadeGameDefinition {
  id: string;
  title: string;
  tagline: string;
  description: string;
  /** Path under /public, e.g. '/games/subway-surfers.html' */
  src: string;
  /** Emoji shown on the card + player header */
  emoji: string;
  /** postMessage `data.source` emitted by the game */
  messageSource: string;
  /** postMessage `data.source` the game listens for */
  commandSource: string;
  /** Energy cost per session (matches ENERGY_GAME_COST in lib/gamification) */
  energyCost: number;
  /** true = playable now; false = coming soon card */
  available: boolean;
}

export const ARCADE_GAMES: ArcadeGameDefinition[] = [
  {
    id: 'study-runner',
    title: 'Study Runner',
    tagline: 'Endless rail runner',
    description:
      'Sprint down endless rails, dodge trains and barriers, grab coins and ride power-ups — including the Jetpack. The faster you go, the more Study Coins you bank.',
    src: '/games/study-runner.html',
    emoji: '🏃',
    messageSource: 'study-runner',
    commandSource: 'study-runner-host',
    energyCost: 20,
    available: true,
  },
  // Remaining roster from docs/GAMES_SPEC.md gets appended here as the
  // standalone HTML prototypes arrive (term-sniper, brain-crush, fact-blast,
  // beat-recall, knowledge-kitchen, brain-pong, study-kart, live-classroom).
];

export function getArcadeGame(id: string): ArcadeGameDefinition | undefined {
  return ARCADE_GAMES.find((g) => g.id === id);
}
