# Category A game bridge

All hosted games run from same-origin HTML under /games/. Register the file in
lib/arcade-games.ts and set available only after the actual prototype is tested.
Study Runner is the reference implementation. The remaining registry entries
are placeholders until their HTML files are supplied.

## Messages

The iframe sends window.parent.postMessage({ source, type, payload }, location.origin).
The host verifies both origin and iframe window. The registered messageSource
and commandSource must match the game.

- ready, state, score, powerup and gameover retain the existing bridge fields.
- question requests a question from the selected synced study set. Optional
  payload fields such as q and a are hints only and are never trusted.
- The host sends { source: commandSource, action: 'question', payload:
  { id, prompt, options, expiresAt } }. The signed id identifies the question.
- A game with its own in-world controls can emit { type: 'answer', payload:
  { questionId: id, choiceIndex } }. The host also provides accessible answer
  buttons. The host checks the answer on the server and sends answer-result
  with { questionId, correct }. The economy applies the daily card limit.
- time-scale carries { scale: 0.2, durationMs: 3000 }. The host overlays the
  question and pauses the game after three seconds until an answer is chosen.
  Games must implement time scaling and pause/resume.
- enable-questions carries { enabled }; gates run only with a selected synced
  set. Existing start, restart, home, mute, unmute, pause and resume commands
  continue to work.

Questions require at least two distinct answers in a set. A failed request
leaves the game running. Scores are client-reported and are not independently
verified gameplay results.

## Lobbies and scores

Apply migrations through 061 in order. Enable Supabase Realtime for
lobby_events and configure the server service-role key. The migration adds
membership-scoped SELECT policies and the publication entry when available.
The /games/lobby page supports private PIN links and locally generated QR codes, host-led questions, scoring,
and a throttled Pong position signal. The full Pong and classroom game
prototypes remain pending. Join rate limiting uses the existing Upstash
configuration. Without it, production needs an equivalent edge limit.

Verify with two signed-in accounts in a staging project. Check PIN joining,
room capacity, question expiry, duplicate answers, host-only controls,
Realtime updates and score persistence after reload. Check nonmembers cannot
read lobby events or private answers. Confirm migration 061 and Realtime are
applied before marking production verification complete.
