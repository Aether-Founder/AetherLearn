# Security and database review

## Release risks

| Priority | Finding | Evidence and acceptance test |
|---|---|---|
| P0 | Historical credential exposure | Git history for `.env_for_vercel` includes nonempty service-role, admin-password and other secret-named variables in commits `33733bab` and `28161948`. Values were deliberately not printed. [Config:7](../../next.config.js#L7) also records the issue. Treat as compromised until the owner confirms rotation. Revoke and rotate affected credentials, inspect access logs, remove retained copies under the repository's incident procedure and enable secret scanning. Ignoring the file today cannot revoke old credentials. |
| P0 | Tenant isolation not proven in deployment | The API uses a service-role client that bypasses RLS [api-auth:27](../../lib/api-auth.ts#L27). Verify every privileged query and RPC against two users, anonymous access and public/private transitions. Block release on any cross-account read or write. |
| P1 | Public diagnostic metadata | [debug API:16](../../app/api/debug-env/route.ts#L16) returns environment, project URL, key prefix and service-key presence without an auth check. Remove or restrict both it and [debug page:10](../../app/debug-env/page.tsx#L10). Verify 404 for anonymous production requests. The handler does not return the service key itself. |
| P1 | Forged scores and bounded reward farming | [Scores:34](../../app/api/game-scores/route.ts#L34) accepts a client score up to one billion and sends it to the score RPC at line 44. [Economy:38](../../app/api/economy/route.ts#L38) accepts a bounded client score. [Migration 059:130](../../supabase/migrations/059_server_economy.sql#L130) limits rewards by elapsed time. A signed-in client can submit implausible scores. Use server-verifiable events or keep unverified scores private and exclude them from competitive rewards. Test replay and concurrent sessions. |
| P1 | Browser cache isolation | [Service worker:83](../../public/sw.js#L83) caches successful navigations and serves cached pages on failure without an account partition at line 102. Verify whether authenticated HTML includes private data. Cache only explicitly public resources, honor no-store and purge user data on logout. Test shared-device account switching offline. |
| P1 | Abuse controls depend on configuration | [Limiter:4](../../lib/rate-limit.ts#L4) becomes null without Redis and [line 27](../../lib/rate-limit.ts#L27) allows requests. [Middleware:25](../../middleware.ts#L25) uses forwarded IP. Verify trusted proxy handling, distributed per-account budgets, upload limits and provider quotas. Fail safely for costly endpoints when the limiter is down. |
| P1 | Upload resource exhaustion | [Admin upload:28](../../app/api/admin/bronnen/route.ts#L28) parses multipart before the size check and buffers the file at line 47. The extension check at line 42 does not inspect content. Verify platform limits, enforce streaming limits and quarantine/scan untrusted files before processing. This route requires an admin session at line 19. |
| P1 | Admin authentication concentration | [Admin auth:12](../../app/api/admin/auth/route.ts#L12) uses a shared environment credential and issues a cookie at line 28. [Session validation:5](../../lib/admin-auth.ts#L5) derives a deterministic token from the email and password without a server-side expiry. A stolen token can be replayed until credentials change. Replace it with revocable, expiring sessions and named accounts with MFA. Middleware checks cookie presence only at [middleware](../../middleware.ts#L96). Protected handlers must validate independently. |
| P1 | Potential content visibility bypass | [LLM text route:42](../../app/api/llm/[page]/route.ts#L42) resolves a local file and returns text with wildcard CORS at line 66. A path allowlist does not prove publication authorization. Test draft/private content against this route and the public-content routes. Enforce the same visibility predicate everywhere. |
| P2 | HTML trust boundary | [Book card:64](../../components/books/BookCard.tsx#L64) renders raw HTML. Establish trusted provenance or sanitize with an allowlist before rendering. Test stored HTML, SVG and unsafe links. Review all other raw HTML sinks. |
| P2 | Webhook replay and verification | [Stripe verification:117](../../lib/billing/stripe.ts#L117) checks HMAC and a five-minute window, but `Object.fromEntries` drops repeated `v1` entries. Use a maintained verifier and persist event IDs for idempotent handling. [Artisan webhook:19](../../app/api/artisan/webhook/route.ts#L19) checks a bearer secret. Add constant-time comparison, replay protection and bounded requests. |

These are ten review priorities, with confirmed code behaviors and conditional impact identified above. They are not ten proven exploitable vulnerabilities.

An additional abuse surface is [the error collector:6](../../app/api/errors/route.ts#L6). It accepts anonymous reports and inserts client-provided context with a service-role client at line 16. The context has no explicit size bound, and the insert result is not checked. Bound request bodies and context, redact personal data, apply ingestion quotas and test failed writes.

The [project roadmap page](../../app/project-roadmap/page.tsx#L1) is tracked despite its entry in [.gitignore](../../.gitignore#L45). [Middleware](../../middleware.ts#L95) allows ordinary pages to remain public. Confirm whether the roadmap is intended for public release. Remove it from the deployed route tree or add real authorization if it is internal.

## Other controls

- [API authentication:22](../../lib/api-auth.ts#L22) validates tokens with Supabase. [Middleware:42](../../middleware.ts#L42) returns early if environment settings are missing. Fail deployment health checks when required configuration is absent. Middleware session presence alone must never authorize data access.
- [Game frame:91](../../components/games/GameFrame.tsx#L91) validates origin, schema, source string and iframe window. The same-origin iframe is still not an authority for scores. Review sandbox capabilities and use an isolated origin for untrusted games.
- [Lobby API:19](../../app/api/lobbies/route.ts#L19) checks membership before reading. Join attempts have a limiter at line 58. Test expired PINs, enumeration, host-only actions and concurrent joins against [migration 061:100](../../supabase/migrations/061_arcade_lobbies_scores.sql#L100).
- [Privacy migration:115](../../supabase/migrations/058_privacy_and_reports.sql#L115) revokes public execution on account functions. Check grants on every `SECURITY DEFINER` function, including later replacements, and verify fixed search paths. [Migration 061:95](../../supabase/migrations/061_arcade_lobbies_scores.sql#L95) restricts score writes to the service role.
- SQL query builders reduce injection exposure. Dynamic SQL in [migration 058:108](../../supabase/migrations/058_privacy_and_reports.sql#L108) quotes identifiers and binds the account ID. Review other RPC bodies and grants separately.
- Verify actual production response headers with an HTTP client. Establish CSP with a nonce or hashes, `frame-ancestors`, HSTS on HTTPS, MIME sniffing protection and a restrictive referrer policy. Test game embedding and OAuth. Review CSRF for cookie-authenticated mutations and explicit allowed origins for CORS.

## Database release procedure

1. Compare deployed migration history with [the migration index](04-migration-index.md). The status board marks 051–056, 058, 059 and 061 as requiring application or verification.
2. Export `pg_policies`, `pg_class.relrowsecurity`, table grants, function privileges and indexes for every exposed schema. Inventory tables without RLS and explain any intentional public access.
3. Use disposable staging accounts A and B plus anonymous and service roles. Exercise select, insert, update, delete, RPC and storage operations for each table. Test ownership changes and membership removal.
4. Review migration order and destructive operations, especially [060](../../supabase/migrations/060_drop_dead_tables.sql#L1). Test a fresh install and upgrade from the deployed version. Verify backups and point-in-time recovery before applying destructive changes.
5. Run representative `EXPLAIN ANALYZE` on staging for due reviews, public search, lobby membership and pagination. Add indexes based on actual plans. SQL files alone cannot prove reversibility or live index coverage.

## Disclosure

Begin with a private security contact and a published safe-harbor policy. Define owned domains, test accounts, rate limits, prohibited disruption and a response SLA. Consider a private invitation program after the gates pass. A public bounty is premature while credential rotation and tenant isolation remain unverified.
