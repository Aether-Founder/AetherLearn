# AetherLearn production readiness

Assessment date 2026-12-30. Decision **hold public launch** pending the release gates below. This is a repository assessment. A deployed environment, production database, real devices and customer research were not available for verification.

## Reports

1. [Readiness and verdict](01-readiness.md)
2. [API inventory](02-api-inventory.md)
3. [Page inventory](03-page-inventory.md)
4. [Migration index](04-migration-index.md)
5. [Security and database](05-security.md)
6. [Privacy, compliance and accessibility](06-compliance.md)
7. [Engineering and verification](07-engineering.md)
8. [Journey and friction review](08-journeys.md)
9. [Competitor comparison](09-competition.md)
10. [Product blueprint](10-blueprint.md)
11. [Launch and growth plan](11-launch-growth.md)
12. [Table and RLS declaration index](12-table-rls-index.md)
13. [Source quality signals](13-source-quality.md)

## Evidence and scope

File references link to the local repository and line numbers. Static signals identify review targets and do not establish exploitability. Scores are judgment calls on a 1–10 scale. The indexes include filesystem pages, even if ignored by Git. API signals are lexical and need handler-level verification. No production penetration test, live account test or deployed schema inspection was performed. No application fixes were made during this documentation audit.

Regenerate the indexes with `python scripts/audit-inventory.py`. Re-run checks and update the findings after changes. Existing [status board](../STATUS_BOARD.md) records earlier scope decisions and manual deployment work.
