# Engineering and verification

**Score 5/10.** The project has strict TypeScript, unit tests and a build pipeline. Passing local checks does not establish a deployed release.

## Checks run

| Check | Result | Interpretation |
|---|---|---|
| `npm test` | Pass, 16 files and 134 tests | Vitest covered scheduling, grading, imports, progress, game bridge, coins and the economy handler. See [test configuration](../../vitest.config.ts#L1). No live database or browser test was demonstrated. |
| `npm run typecheck` | Pass on second run | The first run overlapped the build and reported TS6053 for disappearing `.next/types` files. Running after the build exited passed. [tsconfig](../../tsconfig.json#L27) includes generated types. |
| `npm run lint` | Fail, 1 error and 96 warnings | Unused `NextResponse` import at [errors route:1](../../app/api/errors/route.ts#L1). Review hook dependency warnings, including [GameFrame:87](../../components/games/GameFrame.tsx#L87). |
| `npm run build` | Fail after successful compilation | Next stopped at lint/type validation on the same unused import. The local environment reported a missing service-role key. Full page generation and post-build asset repair were not reached. |
| `npm audit --json` | Unavailable | Registry lookup failed with `ENOTFOUND registry.npmjs.org`. No vulnerability count can be established. Run in network-enabled CI and triage both production and development dependencies. |

## Maintainability and performance

- [TypeScript config](../../tsconfig.json#L10) enables strict mode and includes broad TS/TSX patterns. Review exclusions for archived code and stale generated types. Measure `any`, suppression and large-file trends in CI, prioritizing API boundaries.
- [Build scripts](../../package.json#L6) include a pre-build book copy and post-build asset repair. Verify deterministic output and prevent private drafts from entering public assets. [Config:49](../../next.config.js#L49) includes content in output tracing. Review the public copy and tracing rules together.
- [Status board:120](../STATUS_BOARD.md#L120) reports approximately 413 MB of Binas content in public storage and line 121 notes unpaginated queries. Measure actual deployed transfer sizes and query plans. Use pagination, lazy loading and cache policy appropriate to each resource.
- [FSRS:11](../../lib/fsrs.ts#L11) uses `ts-fsrs`. Test time zones, scheduling migrations, duplicate reviews and multi-device conflicts. Keep a single authoritative scheduling implementation.
- [Registration:119](../../app/%28auth%29/register/page.tsx#L119) and [middleware:111](../../middleware.ts#L111) illustrate user-facing text and routing surfaces to test in both languages. Inventory locale keys, missing translations and rendered hardcoded strings. No coverage percentage is claimed without a complete extraction and browser pass.
- [Sentry dependency](../../package.json#L41) and configuration files exist. The [status board](../STATUS_BOARD.md#L112) says initialization is disabled. Verify telemetry in staging using a synthetic error and check redaction. Collect latency, failure and queue metrics with privacy review.

## Build recovery

Remove the unused import, review the hook warnings, and run build and typecheck sequentially. The successful typecheck does not verify production credentials or database connectivity. Build output included warnings about large webpack cache strings.

## CI release gates

Run typecheck, lint, unit tests, dependency and secret scans on each pull request. Build in a clean environment with production-like configuration. Add browser tests for core journeys and integration tests against an isolated Supabase instance. Require migration compatibility and RLS tests. Keep performance budgets for initial route transfer, LCP and API p95, and monitor regressions on representative mobile networks.
