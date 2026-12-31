# Readiness and verdict

## Decision

**Public launch score 4/10, provisional.** The repository contains meaningful study, account, game and billing infrastructure. Release confidence is low because deployment state, end-to-end flows and data isolation have not been independently demonstrated. The status board explicitly leaves migrations and live verification open [status board:10](../STATUS_BOARD.md#L10), [status board:19](../STATUS_BOARD.md#L19), [status board:46](../STATUS_BOARD.md#L46). The score is a risk assessment, not a measured completion percentage.

| Area | Score | Evidence and rationale |
|---|---:|---|
| Core learning | 6 | FSRS adapter and study-set persistence are documented in [status board:25](../STATUS_BOARD.md#L25). Migration verification remains open at line 29. |
| Security | 4 | User validation exists in [api-auth:10](../../lib/api-auth.ts#L10). Public diagnostics and score integrity need attention in [debug API:16](../../app/api/debug-env/route.ts#L16) and [scores:34](../../app/api/game-scores/route.ts#L34). |
| Data and compliance | 4 | Export and deletion handlers exist at [export:4](../../app/api/account/export/route.ts#L4) and [delete:5](../../app/api/account/delete/route.ts#L5). Live migration and legal validation remain open. |
| UX and accessibility | 5 | Navigation and modes exist in the [page inventory](03-page-inventory.md). Keyboard and screen-reader journeys remain untested. |
| Engineering | 5 | Strict TypeScript and test scripts exist in [package.json:6](../../package.json#L6) and [tsconfig:10](../../tsconfig.json#L10). See actual check outcomes in [engineering](07-engineering.md). |
| AI and content | 3 | The status board says no LLM provider is configured [status board:100](../STATUS_BOARD.md#L100). A daemon pipeline is not proof of instant, accurate generation. |
| Growth and retention | 3 | Study and game entry points exist, but no measured cohort outcomes were supplied. Analytics initialization is disabled per [status board:87](../STATUS_BOARD.md#L87). |
| Monetization | 4 | Billing hooks exist but checkout UI and dashboard setup remain pending [status board:91](../STATUS_BOARD.md#L91), [status board:94](../STATUS_BOARD.md#L94). |

No defensible percentage of production-ready code can be inferred from file counts. For planning, treat the core as partially implemented and the public release as unverified. Estimate completion only after a weighted acceptance checklist has passed.

## Top five before real users

1. Verify the deployed schema and two-user isolation, including RPC grants and storage.
2. Remove public diagnostics and review all tracked historical credentials for rotation.
3. Correct the password-recovery route and prove signup, recovery, study, sync, export and deletion with real test accounts.
4. Protect sensitive browser caches and treat client scores as untrusted.
5. Establish release monitoring, incident response, backup recovery and a tested rollback.

## Top five opportunities

1. Turn a learner's own source into editable, cited practice quickly.
2. Make a short daily review useful for both exam preparation and professional study.
3. Import existing decks and provide reliable export so switching is reversible.
4. Provide trustworthy course sharing with permissions and moderation.
5. Prove quality and time saved in a focused pilot before expanding markets.

## Will it succeed?

Possible, with substantial uncertainty. The main risks are crowded alternatives, weak differentiation, content quality and acquisition costs. There is no defensible numerical probability without activation, retention, cost and willingness-to-pay data. Use the pilot gates in [launch and growth](11-launch-growth.md) to update the decision.

## Founder summary

Keep the current study-set foundation, verify the release risks, and focus the first launch on a narrow learner segment. A reliable source-to-review workflow with easy migration and a helpful daily plan can earn repeat use. Expand only when observed learning outcomes and voluntary retention support the investment.
