# Economy deployment checks

Apply migrations in order, including 059_server_economy.sql, in the target Supabase project. Configure SUPABASE_SERVICE_ROLE_KEY on the server only.

- Sign in and confirm the header displays streak, energy, hearts and coins after enabling gamification or starting a game.
- Start a game and confirm energy decreases by 20 for Basis. Finish a positive-score run after five seconds and verify coins, XP and the study streak update once.
- Check Plus/Pro unlimited energy and hearts and the Pro coin multiplier.
- Submit a written or multiple-choice answer on a synced flashcard. Check the server evaluates the answer, and repeating the card on the same UTC day does not award more XP.
- Attempt direct authenticated REST updates to protected economy and plan columns. Confirm they fail while ordinary profile edits still work.
- Buy a cosmetic, equip and remove it, then reload on another device. Verify balance and inventory persist.
- Create a study set and verify the Builder achievement appears. Check the remaining achievements against their documented activity requirements.
- Test simultaneous purchases and repeated game-finish requests. Verify balances never go negative and a session cannot be rewarded twice.

Game scores remain client-reported. The server bounds rewards by elapsed time and consumes each session once. Independent gameplay verification would require server-authoritative game simulation or replay validation. Achievement criteria that depend on study sessions or test results require those records to be synced.
