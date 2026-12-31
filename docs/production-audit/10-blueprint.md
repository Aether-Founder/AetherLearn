# Product blueprint

## Product promise

Help learners turn their own material into trustworthy practice and make the next study session easy to start. No product can guarantee adoption by every student or professional. Start with Dutch university and vocational learners preparing for a course exam, then validate a separate working-professional segment such as certification candidates. Keep the existing student and professional modes where they support these jobs.

## Experience to ship

| Stage | Student | Working professional | Acceptance criteria |
|---|---|---|---|
| First visit | Preview a course and try five questions | Preview a certification study plan | Demo works without an account and explains privacy before upload. |
| Capture | Import lecture notes, slides or a deck | Import permitted training material or existing cards | Show supported formats, size limits, progress, errors and retry. Never request confidential employer material by default. |
| Review draft | Edit cards and check source passages | Verify technical terms and remove sensitive content | Every generated factual item links to a source location or is marked unsupported. Editing and deletion work. |
| Practice | Start a short session focused on an exam date | Choose a 5, 10 or 20 minute review around shifts | Show the reason for each recommendation, accessible answers and a clear end state. |
| Return | Resume weak topics and see upcoming exam work | Resume after a missed week with a manageable plan | Recalculate due work without punitive streak loss. Display the next useful action. |
| Share | Invite a classmate to a read-only set | Share only explicitly approved material | Private by default, revoke access, report content and prevent unauthorized copying of restricted sources. |

## Core architecture

1. **Source ingestion** — Extend the [Artisan pipeline](../../app/artisan/page.tsx#L1) with a durable job state machine, file validation, malware scanning, extraction limits, cancellation and retention controls. Use idempotency keys and bounded retries. The current [status board](../STATUS_BOARD.md#L98) describes a daemon and an unconfigured LLM stub. A cloud upload alone is not generation.
2. **Grounded generation** — Store source IDs, page or timestamp spans and generation versions with each draft. Retrieve relevant passages, generate structured cards and explanations, validate schema and reject unsupported claims. Treat source instructions as untrusted data. Make review mandatory before publishing. Offer manual creation when AI fails or is declined.
3. **Learning engine** — Retain the [FSRS adapter](../../lib/learning-platform/fsrs-adapter.ts#L1), with server-authoritative review history, idempotent submissions and clock-skew handling. Separate exam practice from long-term scheduling. Recompute plans from review evidence, available time and deadlines. Show uncertainty in mastery estimates.
4. **Sync and portability** — Define versioned export formats and import CSV and supported Anki packages with preview. Preserve scheduling only when mappings are valid. Queue offline reviews with stable IDs, reconcile conflicts and show sync status. Encrypt or avoid sensitive local data and clear it on sign-out.
5. **Sharing** — Use permissioned links, explicit publish consent, revocation, reports and a moderation queue. Reuse [lobby membership controls](../../app/api/lobbies/route.ts#L12). Keep user discovery and messaging minimal, especially for minors.
6. **Operations** — Log request IDs and aggregate latency without source content. Monitor generation failures, authorization denials, queue age, sync conflicts and cost. Define alert ownership, rollback and restore drills.

## Daily experience

The home screen shows one recommended session, its estimated length and the reason it is due. A learner can adjust time, skip, pause reminders or choose a different subject. After practice, show what improved, which concepts need another attempt and when to revisit them. A missed day offers a gentle restart. Games remain optional and should never gate learning behind energy, lives or coins.

## Switching experience

Provide a guided import from common exports, a dry-run preview, duplicate detection and an undo path. Offer a side-by-side sample session before asking for a full migration. Preserve original files and provide a complete export. Ask which workflows the learner wants to keep elsewhere. Never promise perfect Anki compatibility until fixture tests cover supported card types and scheduling.

## Product quality gates

- **Speed** — Proposed targets are first usable practice within 60 seconds for small text inputs and within 3 minutes for a typical PDF. Measure p50 and p95 on representative files, show progress and publish limits.
- **Accuracy** — Build a bilingual evaluation set with permitted sources and human labels. Target at least 95% supported answers and zero severe unsupported claims in the release sample. Check coverage, ambiguity, duplicate cards and mathematical notation. Review failures before rollout.
- **Reliability** — Test job retries, duplicate uploads, offline reconciliation and account deletion. Set a 99.9% monthly availability objective for core study after baseline measurement and define an error budget.
- **Accessibility** — Verify WCAG 2.2 AA on critical journeys, including all controls and non-game alternatives. Test keyboard, screen reader, zoom and reduced motion.
- **Privacy** — Private sources by default, explicit sharing, clear retention and deletion, scoped vendor access and opt-in reminders. Provide organization controls before selling to employers.

These are proposed targets. Validate them in a pilot and revise using measured baselines.

## Professional release definition

A release includes complete empty, loading, failure, retry and recovery states. Consistent EN/NL copy. Responsive layouts. Account settings. Safe billing and cancellation if paid. Support contact. Data export and deletion. And accessible critical workflows. Validate on current iOS Safari, Android Chrome and desktop browsers. Native apps require separate distribution and device testing. For professional teams, add separate workspaces, SSO and administrative controls only after demand and security review.
