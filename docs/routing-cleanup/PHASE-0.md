# Phase 0 — Safety Net

**Status:** done (commit `a855e9a`, tag `checkpoint/pre-routing-cleanup`)
**Risk:** none — no code changes.

## What was changed

- Created branch `feature/routing-cleanup` off `main`.
- Tagged the pre-cleanup state: `git tag checkpoint/pre-routing-cleanup`.
- Wrote `docs/ROUTING_CLEANUP_PLAN.md` (master plan) and this phase-file set.

## Why

All routing work happens on a feature branch so `main` remains a known-good
state until every phase is verified. Tags give point-in-time recovery for
each phase boundary.

## What was there before

- `main` at `af41683`, clean tree, 8 unpushed commits.
- No routing-cleanup branch, no checkpoint tags.

## Revert

Nothing to revert — this phase only adds docs/branch/tag.
